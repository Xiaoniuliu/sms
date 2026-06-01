package com.cargoair.sms.report.application.command;

import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.event.application.EventApplicationService;
import com.cargoair.sms.report.api.ReportController;
import com.cargoair.sms.report.domain.ReportDisposalEntity;
import com.cargoair.sms.report.domain.ReportEntity;
import com.cargoair.sms.report.domain.ReportStatus;
import com.cargoair.sms.report.domain.ReportType;
import com.cargoair.sms.report.repository.ReportDisposalRepository;
import com.cargoair.sms.report.repository.ReportRepository;
import com.cargoair.sms.risk.application.RiskApplicationService;
import com.cargoair.sms.risk.application.RiskSourceCommand;
import com.cargoair.sms.risk.application.RiskSummary;
import com.cargoair.sms.shared.flow.BusinessFlowType;
import com.cargoair.sms.shared.relation.BusinessRelationService;
import com.cargoair.sms.support.api.AttachmentStage;
import com.cargoair.sms.support.application.AttachmentCommandService;
import com.cargoair.sms.support.application.NumberSequenceService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityManager;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReportReviewService {

    private static final String REPORT_CENTER_ASSIGN_DEPARTMENT = "sms:report-center:assign-responsibility";
    private static final String REPORT_CENTER_ASSIGN_DEPARTMENT_LEGACY = "sms:report-center:assign-department";

    private final ReportRepository reportRepository;
    private final ReportDisposalRepository reportDisposalRepository;
    private final UserRepository userRepository;
    private final AccessControlService accessControlService;
    private final AttachmentCommandService attachmentCommandService;
    private final EntityManager entityManager;
    private final NumberSequenceService numberSequenceService;
    private final ObjectMapper objectMapper;
    private final RiskApplicationService riskApplicationService;
    private final EventApplicationService eventApplicationService;
    private final BusinessRelationService businessRelationService;

    public ReportReviewService(ReportRepository reportRepository,
                               ReportDisposalRepository reportDisposalRepository,
                               UserRepository userRepository,
                               AccessControlService accessControlService,
                               AttachmentCommandService attachmentCommandService,
                               EntityManager entityManager,
                               NumberSequenceService numberSequenceService,
                               ObjectMapper objectMapper,
                               RiskApplicationService riskApplicationService,
                               EventApplicationService eventApplicationService,
                               BusinessRelationService businessRelationService) {
        this.reportRepository = reportRepository;
        this.reportDisposalRepository = reportDisposalRepository;
        this.userRepository = userRepository;
        this.accessControlService = accessControlService;
        this.attachmentCommandService = attachmentCommandService;
        this.entityManager = entityManager;
        this.numberSequenceService = numberSequenceService;
        this.objectMapper = objectMapper;
        this.riskApplicationService = riskApplicationService;
        this.eventApplicationService = eventApplicationService;
        this.businessRelationService = businessRelationService;
    }

    @Transactional
    public Map<String, Object> review(String reportNo, ReportController.ReviewReportRequest request) {
        ReportEntity report = load(reportNo);
        ReportStatus before = report.getReportStatus();
        requireStatus(report, ReportStatus.SUBMITTED);
        requireAssignedOperator(report.getCurrentAssigneeId(), parseLong(request.reviewer()), "当前报告未流转到该信息管理员");
        String decision = request.decision() == null ? "" : request.decision().trim().toUpperCase();
        if (!List.of("APPROVE", "REJECT").contains(decision)) {
            throw new IllegalArgumentException("初审决策必须为 APPROVE 或 REJECT");
        }
        Long reviewerId = parseLong(request.reviewer());
        UserEntity reviewer = loadActiveUser(reviewerId, "初审人不存在或已停用");
        if ("REJECT".equals(decision)) {
            requireText(request.comment(), "无效关闭必须填写原因");
            report.setReportStatus(ReportStatus.VOIDED);
            report.setCurrentAssigneeId(null);
            reportRepository.save(report);
            ReportDisposalEntity disposal = createDisposal(
                    report.getId(),
                    "REVIEW_REJECT",
                    "REJECT",
                    before.name(),
                    ReportStatus.VOIDED.name(),
                    reviewerId,
                    null,
                    null,
                    request.comment()
            );
            confirmReviewAttachments(report, disposal, reviewerId, request.attachmentNos());
            return Map.of(
                    "reportNo", reportNo,
                    "decision", decision,
                    "reviewer", request.reviewer(),
                    "nextStatus", ReportStatus.VOIDED.name()
            );
        }

        boolean startMandatory = Boolean.TRUE.equals(request.startMandatoryReport());
        boolean startRisk = Boolean.TRUE.equals(request.startRiskAssessment());
        boolean startEvent = Boolean.TRUE.equals(request.startEventInvestigation());
        if (startMandatory || startRisk || startEvent) {
            Map<String, Object> downstream = new LinkedHashMap<>();
            if (startMandatory) {
                ReportEntity mandatoryReport = createMandatoryReport(report, reviewer);
                downstream.put("mandatoryReportNo", mandatoryReport.getReportNo());
                businessRelationService.link(
                        BusinessFlowType.REPORT,
                        report.getReportNo(),
                        BusinessFlowType.REPORT,
                        mandatoryReport.getReportNo(),
                        "START_MANDATORY_REPORT",
                        reviewerId
                );
            }
            String reviewerUsername = reviewer.getUsername();
            if (startRisk) {
                RiskSummary risk = riskApplicationService.createRiskFromReport(
                        reviewerUsername,
                        report.getReportNo(),
                        toRiskSourceCommand(request.riskAssessment(), report)
                );
                downstream.put("riskNo", risk.riskNo());
                businessRelationService.link(
                        BusinessFlowType.REPORT,
                        report.getReportNo(),
                        BusinessFlowType.RISK,
                        risk.riskNo(),
                        "START_RISK_ASSESSMENT",
                        reviewerId
                );
            }
            if (startEvent) {
                EventApplicationService.EventSummary event = eventApplicationService.createEvent(
                        reviewerUsername,
                        toEventCreateCommand(request.eventInvestigation(), report)
                );
                downstream.put("eventNo", event.eventNo());
                businessRelationService.link(
                        BusinessFlowType.REPORT,
                        report.getReportNo(),
                        BusinessFlowType.EVENT,
                        event.eventNo(),
                        "START_EVENT_INVESTIGATION",
                        reviewerId
                );
            }
            report.setReportStatus(ReportStatus.CLOSED);
            report.setCurrentAssigneeId(null);
            reportRepository.save(report);
            ReportDisposalEntity disposal = createDisposal(
                    report.getId(),
                    "REVIEW_TRANSFER",
                    "SUCCESS",
                    before.name(),
                    ReportStatus.CLOSED.name(),
                    reviewerId,
                    null,
                    null,
                    request.comment()
            );
            confirmReviewAttachments(report, disposal, reviewerId, request.attachmentNos());
            downstream.put("reportNo", reportNo);
            downstream.put("decision", decision);
            downstream.put("reviewer", request.reviewer());
            downstream.put("nextStatus", ReportStatus.CLOSED.name());
            return downstream;
        }

        ReportStatus after = ReportStatus.UNDER_REVIEW;
        UserEntity nextAssignee = resolveDepartmentAssignmentOwner(reviewerId);
        report.setReportStatus(after);
        report.setCurrentAssigneeId(nextAssignee.getId());
        report.setCurrentOrgId(nextAssignee.getOrgId());
        reportRepository.save(report);
        ReportDisposalEntity disposal = createDisposal(
                report.getId(),
                "REVIEW_APPROVE",
                decision,
                before.name(),
                after.name(),
                reviewerId,
                nextAssignee == null ? null : nextAssignee.getOrgId(),
                nextAssignee == null ? null : nextAssignee.getId(),
                request.comment()
        );
        confirmReviewAttachments(report, disposal, reviewerId, request.attachmentNos());
        return Map.of(
                "reportNo", reportNo,
                "decision", decision,
                "reviewer", request.reviewer(),
                "nextStatus", after.name()
        );
    }

    @Transactional
    public Map<String, Object> completeMandatoryForm(String reportNo, ReportController.MandatoryFormCompletionRequest request) {
        ReportEntity report = load(reportNo);
        requireStatus(report, ReportStatus.MANDATORY_FORM_PENDING);
        if (report.getReportType() != ReportType.MANDATORY) {
            throw new IllegalStateException("只有关联强制报告可以补齐强制报告表单");
        }
        Long operatorId = parseLong(request.operatorId());
        requireAssignedOperator(report.getCurrentAssigneeId(), operatorId, "当前强制报告未流转到该信息管理员");
        validateMandatoryForm(request.mandatoryForm());
        ReportStatus before = report.getReportStatus();
        report.setReportMeta(writeMandatoryFormMeta(request.mandatoryForm()));
        report.setReportStatus(ReportStatus.SUBMITTED);
        reportRepository.save(report);
        ReportDisposalEntity disposal = createDisposal(
                report.getId(),
                "COMPLETE_MANDATORY_FORM",
                "SUCCESS",
                before.name(),
                ReportStatus.SUBMITTED.name(),
                operatorId,
                report.getCurrentOrgId(),
                report.getCurrentAssigneeId(),
                request.comment()
        );
        attachmentCommandService.confirmDrafts(
                "REPORT",
                report.getReportNo(),
                AttachmentStage.REPORT_SUPPLEMENT.name(),
                "RD-" + disposalId(disposal),
                operatorId,
                request.attachmentNos()
        );
        return Map.of(
                "reportNo", reportNo,
                "nextStatus", ReportStatus.SUBMITTED.name()
        );
    }

    private ReportEntity load(String reportNo) {
        return reportRepository.findByReportNo(reportNo).orElseThrow();
    }

    private void requireStatus(ReportEntity report, ReportStatus expected) {
        if (report.getReportStatus() != expected) {
            throw new IllegalStateException("报告 " + report.getReportNo() + " 的状态必须为 " + expected + "，当前为 " + report.getReportStatus());
        }
    }

    private void requireAssignedOperator(Long expectedUserId, Long actualUserId, String message) {
        if (expectedUserId == null || actualUserId == null || !expectedUserId.equals(actualUserId)) {
            throw new AccessDeniedException(message);
        }
    }

    private void requireText(String value, String message) {
        if (value == null || value.trim().isBlank()) {
            throw new IllegalArgumentException(message);
        }
    }

    private Long parseLong(String value) {
        try {
            return Long.parseLong(value);
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private UserEntity resolveDepartmentAssignmentOwner(Long reviewerId) {
        UserEntity reviewer = reviewerId == null ? null : userRepository.findById(reviewerId).orElse(null);
        if (reviewer != null
                && "A".equalsIgnoreCase(reviewer.getStatus())
                && (accessControlService.hasPermission(reviewer.getUsername(), REPORT_CENTER_ASSIGN_DEPARTMENT)
                || accessControlService.hasPermission(reviewer.getUsername(), REPORT_CENTER_ASSIGN_DEPARTMENT_LEGACY))) {
            return reviewer;
        }
        return userRepository.findAllByOrderByIdAsc().stream()
                .filter(user -> "A".equalsIgnoreCase(user.getStatus()))
                .filter(user -> accessControlService.hasPermission(user.getUsername(), REPORT_CENTER_ASSIGN_DEPARTMENT)
                        || accessControlService.hasPermission(user.getUsername(), REPORT_CENTER_ASSIGN_DEPARTMENT_LEGACY))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("未配置可执行责任部门分派的处理人"));
    }

    private UserEntity loadActiveUser(Long userId, String message) {
        UserEntity user = userId == null ? null : userRepository.findById(userId).orElse(null);
        if (user == null || !"A".equalsIgnoreCase(user.getStatus())) {
            throw new IllegalArgumentException(message);
        }
        return user;
    }

    private ReportEntity createMandatoryReport(ReportEntity source, UserEntity reviewer) {
        ReportEntity mandatory = new ReportEntity();
        mandatory.setReportNo(numberSequenceService.next("SR"));
        mandatory.setReportType(ReportType.MANDATORY);
        mandatory.setReportStatus(ReportStatus.MANDATORY_FORM_PENDING);
        mandatory.setTitle(source.getTitle() + " - 关联强制报告");
        mandatory.setDescription(source.getDescription());
        mandatory.setOccurrenceTime(source.getOccurrenceTime());
        mandatory.setOccurrenceLocation(source.getOccurrenceLocation());
        mandatory.setFlightNo(source.getFlightNo());
        mandatory.setAircraftNo(source.getAircraftNo());
        mandatory.setCargoType(source.getCargoType());
        mandatory.setDangerousGoodsClass(source.getDangerousGoodsClass());
        mandatory.setSubmitChannel(source.getSubmitChannel());
        mandatory.setSubmitterId(source.getSubmitterId());
        mandatory.setAnonymousFlag(0);
        mandatory.setPriorityLevel(source.getPriorityLevel());
        mandatory.setCurrentOrgId(reviewer.getOrgId());
        mandatory.setCurrentAssigneeId(reviewer.getId());
        mandatory.setReportMeta(writeMeta(Map.of("sourceReportNo", source.getReportNo())));
        reportRepository.save(mandatory);
        createDisposal(
                mandatory.getId(),
                "CREATE_MANDATORY_FROM_VOLUNTARY",
                "SUCCESS",
                "DRAFT",
                ReportStatus.MANDATORY_FORM_PENDING.name(),
                reviewer.getId(),
                reviewer.getOrgId(),
                reviewer.getId(),
                "自愿报告初审启动强制报告"
        );
        return mandatory;
    }

    private RiskSourceCommand toRiskSourceCommand(Map<String, Object> payload, ReportEntity report) {
        return new RiskSourceCommand(
                text(payload, "hazardNo"),
                text(payload, "departmentCode"),
                text(payload, "officeCode"),
                text(payload, "ownerUsername"),
                text(payload, "managerUsername"),
                defaultText(text(payload, "description"), report.getDescription())
        );
    }

    private EventApplicationService.EventCreateCommand toEventCreateCommand(Map<String, Object> payload, ReportEntity report) {
        return new EventApplicationService.EventCreateCommand(
                report.getReportNo(),
                defaultText(text(payload, "eventTitle"), report.getTitle()),
                defaultText(text(payload, "eventLevel"), "GENERAL"),
                defaultText(text(payload, "eventCategory"), "REPORT_INVESTIGATION"),
                defaultText(text(payload, "description"), report.getDescription()),
                text(payload, "departmentCode"),
                text(payload, "officeCode")
        );
    }

    private String text(Map<String, Object> payload, String key) {
        if (payload == null || !payload.containsKey(key) || payload.get(key) == null) {
            return "";
        }
        return String.valueOf(payload.get(key)).trim();
    }

    private String defaultText(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }

    private void validateMandatoryForm(Map<String, Object> form) {
        if (form == null || form.isEmpty()) {
            throw new IllegalArgumentException("强制报告补齐必须提交完整表单");
        }
        requireMandatoryText(form, "aircraftTypeSeries", "机型及系列");
        requireMandatoryText(form, "registration", "注册号");
        requireMandatoryText(form, "operator", "运营人");
        requireMandatoryText(form, "dateOfOccurrence", "事件日期");
        requireMandatoryText(form, "fromAirport", "起点");
        requireMandatoryText(form, "toAirport", "终点");
        requireMandatoryList(form, "flightPhases", "飞行阶段");
        requireMandatoryList(form, "natureOfFlight", "飞行性质");
        requireMandatoryText(form, "occurrenceDescription", "事件描述");
        requireMandatoryText(form, "reportKind", "报告类型");
        requireMandatoryText(form, "investigationStatus", "调查状态");
        requireMandatoryText(form, "reporterName", "报告人姓名");
        requireMandatoryText(form, "reporterPosition", "报告人职务");
        requireMandatoryText(form, "employerName", "雇主名称");
        requireMandatoryText(form, "reportDate", "签署日期");
    }

    private void requireMandatoryText(Map<String, Object> form, String key, String label) {
        Object value = form.get(key);
        if (value == null || String.valueOf(value).trim().isBlank()) {
            throw new IllegalArgumentException("强制报告缺少必填项：" + label);
        }
    }

    private void requireMandatoryList(Map<String, Object> form, String key, String label) {
        Object value = form.get(key);
        if (!(value instanceof List<?> items) || items.isEmpty()) {
            throw new IllegalArgumentException("强制报告缺少必填项：" + label);
        }
    }

    private String writeMandatoryFormMeta(Map<String, Object> mandatoryForm) {
        Map<String, Object> meta = new LinkedHashMap<>();
        meta.put("mandatoryForm", mandatoryForm);
        return writeMeta(meta);
    }

    private String writeMeta(Map<String, Object> meta) {
        try {
            return objectMapper.writeValueAsString(meta);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Failed to serialize report metadata", ex);
        }
    }

    private void confirmReviewAttachments(ReportEntity report, ReportDisposalEntity disposal, Long reviewerId, List<String> attachmentNos) {
        attachmentCommandService.confirmDrafts(
                "REPORT",
                report.getReportNo(),
                AttachmentStage.REPORT_REVIEW.name(),
                "RD-" + disposalId(disposal),
                reviewerId,
                attachmentNos
        );
    }

    private ReportDisposalEntity createDisposal(Long reportId,
                                                String actionCode,
                                                String actionResult,
                                                String fromStatus,
                                                String toStatus,
                                                Long operatorId,
                                                Long targetOrgId,
                                                Long targetUserId,
                                                String comment) {
        ReportDisposalEntity disposal = new ReportDisposalEntity();
        disposal.setReportId(reportId);
        disposal.setActionCode(actionCode);
        disposal.setActionResult(actionResult);
        disposal.setFromStatus(fromStatus);
        disposal.setToStatus(toStatus);
        disposal.setOperatorId(operatorId);
        disposal.setTargetOrgId(targetOrgId);
        disposal.setTargetUserId(targetUserId);
        disposal.setActionComment(comment);
        return reportDisposalRepository.save(disposal);
    }

    private Long disposalId(ReportDisposalEntity disposal) {
        return (Long) entityManager.getEntityManagerFactory()
                .getPersistenceUnitUtil()
                .getIdentifier(disposal);
    }
}

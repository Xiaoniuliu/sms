package com.cargoair.sms.report.application;

import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.OrganizationRepository;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.rectification.repository.RectificationTaskRepository;
import com.cargoair.sms.report.api.ReportController;
import com.cargoair.sms.report.domain.ReportAttachmentEntity;
import com.cargoair.sms.report.domain.ReportDisposalEntity;
import com.cargoair.sms.report.domain.ReportEntity;
import com.cargoair.sms.report.domain.ReportStatus;
import com.cargoair.sms.report.domain.ReportType;
import com.cargoair.sms.report.repository.ReportAttachmentRepository;
import com.cargoair.sms.report.repository.ReportDisposalRepository;
import com.cargoair.sms.report.repository.ReportRepository;
import com.cargoair.sms.support.api.FileStorageService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReportApplicationService {

    private final ReportRepository reportRepository;
    private final ReportAttachmentRepository reportAttachmentRepository;
    private final ReportDisposalRepository reportDisposalRepository;
    private final OrganizationRepository organizationRepository;
    private final RectificationTaskRepository rectificationTaskRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;
    private final ObjectMapper objectMapper;

    public ReportApplicationService(ReportRepository reportRepository,
                                    ReportAttachmentRepository reportAttachmentRepository,
                                    ReportDisposalRepository reportDisposalRepository,
                                    OrganizationRepository organizationRepository,
                                    RectificationTaskRepository rectificationTaskRepository,
                                    UserRepository userRepository,
                                    FileStorageService fileStorageService,
                                    ObjectMapper objectMapper) {
        this.reportRepository = reportRepository;
        this.reportAttachmentRepository = reportAttachmentRepository;
        this.reportDisposalRepository = reportDisposalRepository;
        this.organizationRepository = organizationRepository;
        this.rectificationTaskRepository = rectificationTaskRepository;
        this.userRepository = userRepository;
        this.fileStorageService = fileStorageService;
        this.objectMapper = objectMapper;
    }

    public List<Map<String, Object>> list(String status, String type, String username, boolean onlyMine) {
        Long submitterId = null;
        if (onlyMine) {
            submitterId = userRepository.findByUsername(username).map(UserEntity::getId).orElse(null);
            if (submitterId == null) {
                return List.of();
            }
        }
        List<ReportEntity> reports;
        if (onlyMine) {
            reports = reportRepository.findByDeletedFlagAndSubmitterIdOrderByCreatedAtDesc(0, submitterId);
            if (status != null && !status.isBlank()) {
                ReportStatus reportStatus = ReportStatus.valueOf(status);
                reports = reports.stream().filter(report -> report.getReportStatus() == reportStatus).toList();
            }
            if (type != null && !type.isBlank()) {
                ReportType reportType = ReportType.valueOf(type);
                reports = reports.stream().filter(report -> report.getReportType() == reportType).toList();
            }
        } else if (status != null && !status.isBlank() && type != null && !type.isBlank()) {
            reports = reportRepository.findByDeletedFlagAndReportStatusAndReportTypeOrderByCreatedAtDesc(0, ReportStatus.valueOf(status), ReportType.valueOf(type));
        } else if (status != null && !status.isBlank()) {
            reports = reportRepository.findByDeletedFlagAndReportStatusOrderByCreatedAtDesc(0, ReportStatus.valueOf(status));
        } else if (type != null && !type.isBlank()) {
            reports = reportRepository.findByDeletedFlagAndReportTypeOrderByCreatedAtDesc(0, ReportType.valueOf(type));
        } else {
            reports = reportRepository.findByDeletedFlagOrderByCreatedAtDesc(0);
        }
        return reports.stream().map(this::toListView).toList();
    }

    public Map<String, Object> detail(String reportNo) {
        ReportEntity report = load(reportNo);
        return buildDetail(report);
    }

    public Map<String, Object> detailForReporter(String reportNo, String username) {
        ReportEntity report = load(reportNo);
        Long userId = userRepository.findByUsername(username).map(UserEntity::getId).orElse(null);
        if (userId == null || report.getSubmitterId() == null || !report.getSubmitterId().equals(userId)) {
            throw new AccessDeniedException("当前用户无权查看该报告");
        }
        return buildDetail(report);
    }

    private Map<String, Object> buildDetail(ReportEntity report) {
        RectificationTaskEntity task = rectificationTaskRepository
                .findBySourceTypeAndSourceNoAndDeletedFlag("REPORT", report.getReportNo(), 0)
                .orElse(null);
        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("reportNo", report.getReportNo());
        detail.put("status", report.getReportStatus());
        detail.put("type", report.getReportType());
        detail.put("title", report.getTitle());
        detail.put("description", report.getDescription());
        detail.put("reportMeta", parseReportMeta(report.getReportMeta()));
        detail.put("currentStage", resolveCurrentStage(report, task));
        detail.put("currentOrgId", report.getCurrentOrgId() == null ? "" : report.getCurrentOrgId());
        detail.put("currentAssigneeId", report.getCurrentAssigneeId() == null ? "" : report.getCurrentAssigneeId());
        detail.put("departmentContactId", report.getDepartmentContactId() == null ? "" : report.getDepartmentContactId());
        detail.put("departmentApproverId", report.getDepartmentApproverId() == null ? "" : report.getDepartmentApproverId());
        detail.put("latestPlanSummary", task == null || task.getPlanContent() == null ? "" : task.getPlanContent());
        detail.put("rectificationTaskNo", task == null ? "" : task.getTaskNo());
        detail.put("timeline", reportDisposalRepository.findByReportIdOrderByCreatedAtAsc(report.getId()).stream().map(item -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("actionCode", item.getActionCode());
            row.put("actionResult", item.getActionResult());
            row.put("fromStatus", item.getFromStatus());
            row.put("toStatus", item.getToStatus());
            row.put("operatorId", item.getOperatorId());
            row.put("targetOrgId", item.getTargetOrgId());
            row.put("targetUserId", item.getTargetUserId());
            row.put("comment", item.getActionComment());
            row.put("createdAt", item.getCreatedAt());
            return row;
        }).toList());
        detail.put("allowedTransitions", allowedTransitions(report.getReportStatus()));
        return detail;
    }

    @Transactional
    public Map<String, Object> submit(ReportController.SubmitReportRequest request, String username) {
        UserEntity submitter = resolveSubmitter(username, request.type());
        ReportEntity entity = new ReportEntity();
        entity.setReportNo(nextReportNo());
        entity.setReportType(request.type());
        entity.setReportStatus(ReportStatus.SUBMITTED);
        entity.setTitle(request.title());
        entity.setDescription(request.description());
        entity.setOccurrenceTime(parseDateTime(request.occurrenceTime()));
        entity.setOccurrenceLocation(request.occurrenceLocation());
        entity.setFlightNo(request.flightNo());
        entity.setAircraftNo(request.aircraftNo());
        entity.setCargoType(request.cargoType());
        entity.setDangerousGoodsClass(request.dangerousGoodsClass());
        entity.setReportMeta(buildReportMeta(request));
        entity.setSubmitChannel(request.channel());
        entity.setSubmitterId(submitter == null ? null : submitter.getId());
        entity.setAnonymousFlag(request.type() == ReportType.ANONYMOUS ? 1 : 0);
        entity.setPriorityLevel("MEDIUM");
        entity.setCurrentOrgId(1L);
        entity.setCurrentAssigneeId(10001L);
        reportRepository.save(entity);

        createDisposal(entity.getId(), "SUBMIT", "SUCCESS", "DRAFT", ReportStatus.SUBMITTED.name(), entity.getSubmitterId(), 1L, 10001L, "提交安全报告");
        finalizeDraftAttachments(request.attachmentDraftNo(), entity, submitter);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("reportNo", entity.getReportNo());
        result.put("status", entity.getReportStatus());
        result.put("type", entity.getReportType());
        result.put("channel", entity.getSubmitChannel());
        result.put("anonymous", entity.getAnonymousFlag() == 1);
        return result;
    }

    @Transactional
    public Map<String, Object> review(String reportNo, ReportController.ReviewReportRequest request) {
        ReportEntity report = load(reportNo);
        ReportStatus before = report.getReportStatus();
        requireStatus(report, ReportStatus.SUBMITTED);
        ReportStatus after = "APPROVE".equalsIgnoreCase(request.decision()) ? ReportStatus.UNDER_REVIEW : ReportStatus.VOIDED;
        report.setReportStatus(after);
        reportRepository.save(report);
        createDisposal(report.getId(), "REVIEW", request.decision(), before.name(), after.name(), parseLong(request.reviewer()), null, null, request.comment());
        return Map.of(
                "reportNo", reportNo,
                "decision", request.decision(),
                "reviewer", request.reviewer(),
                "nextStatus", after
        );
    }

    @Transactional
    public Map<String, Object> assignDepartment(String reportNo, ReportController.AssignReportRequest request, Long operatorId) {
        ReportEntity report = load(reportNo);
        requireStatus(report, ReportStatus.UNDER_REVIEW);
        ReportStatus before = report.getReportStatus();
        Long orgId = organizationRepository.findByOrgCode(request.assignedOrgCode()).map(org -> org.getId()).orElse(null);
        Long contactId = parseLong(request.departmentContactUserId());
        Long approverId = parseLong(request.departmentApproverUserId());
        report.setCurrentOrgId(orgId);
        report.setCurrentAssigneeId(contactId);
        report.setDepartmentContactId(contactId);
        report.setDepartmentApproverId(approverId);
        report.setReportStatus(ReportStatus.DEPT_ASSIGNED);
        reportRepository.save(report);
        RectificationTaskEntity task = rectificationTaskRepository
                .findBySourceTypeAndSourceNoAndDeletedFlag("REPORT", reportNo, 0)
                .orElseGet(() -> {
                    RectificationTaskEntity entity = new RectificationTaskEntity();
                    entity.setTaskNo(nextTaskNo());
                    entity.setSourceType("REPORT");
                    entity.setSourceNo(reportNo);
                    entity.setTaskStatus("PENDING_ACCEPT");
                    entity.setResponsibleOrgId(orgId == null ? 1L : orgId);
                    entity.setDepartmentContactId(contactId);
                    entity.setDepartmentApproverId(approverId);
                    entity.setDueDate(LocalDateTime.now().plusDays(3));
                    entity.setMeasure(request.comment() == null || request.comment().isBlank() ? "请落实整改并提交证据。" : request.comment());
                    return rectificationTaskRepository.save(entity);
                });
        task.setDepartmentContactId(contactId);
        task.setDepartmentApproverId(approverId);
        task.setResponsibleOrgId(orgId == null ? task.getResponsibleOrgId() : orgId);
        task.setTaskStatus("PENDING_ACCEPT");
        rectificationTaskRepository.save(task);
        createDisposal(report.getId(), "ASSIGN_TO_DEPT", "SUCCESS", before.name(), ReportStatus.DEPT_ASSIGNED.name(), operatorId, report.getCurrentOrgId(), contactId, request.comment());
        return Map.of(
                "reportNo", reportNo,
                "assignedOrgCode", request.assignedOrgCode(),
                "departmentContactUserId", request.departmentContactUserId(),
                "departmentApproverUserId", request.departmentApproverUserId(),
                "nextStatus", ReportStatus.DEPT_ASSIGNED,
                "rectificationTaskNo", task.getTaskNo()
        );
    }

    @Transactional
    public Map<String, Object> internalAssign(String reportNo, ReportController.InternalAssignRequest request) {
        ReportEntity report = load(reportNo);
        RectificationTaskEntity task = rectificationTaskRepository
                .findBySourceTypeAndSourceNoAndDeletedFlag("REPORT", reportNo, 0)
                .orElseThrow();
        if (!List.of("PENDING_INTERNAL_ASSIGN", "PENDING_ACCEPT").contains(task.getTaskStatus())) {
            throw new IllegalStateException("整改任务 " + task.getTaskNo() + " 当前不允许内部分发，状态为 " + task.getTaskStatus());
        }
        if (task.getTaskStatus().equals("PENDING_ACCEPT")) {
            markDepartmentAccepted(reportNo, parseLong(request.operatorId()), request.comment());
        }
        Long assigneeId = parseLong(request.assigneeUserId());
        Long approverId = parseLong(request.departmentApproverUserId());
        task.setAssigneeId(assigneeId);
        task.setDepartmentApproverId(approverId);
        task.setTaskStatus("PENDING_PLAN_SUBMIT");
        rectificationTaskRepository.save(task);
        report.setCurrentAssigneeId(assigneeId);
        report.setDepartmentApproverId(approverId);
        report.setReportStatus(ReportStatus.INTERNAL_DISPATCHED);
        reportRepository.save(report);
        createDisposal(report.getId(), "INTERNAL_ASSIGN", "SUCCESS", ReportStatus.INTERNAL_DISPATCHED.name(), ReportStatus.INTERNAL_DISPATCHED.name(), parseLong(request.operatorId()), report.getCurrentOrgId(), assigneeId, request.comment());
        return Map.of(
                "reportNo", reportNo,
                "taskNo", task.getTaskNo(),
                "assignedUserId", request.assigneeUserId(),
                "departmentApproverUserId", request.departmentApproverUserId(),
                "nextStatus", ReportStatus.INTERNAL_DISPATCHED
        );
    }

    @Transactional
    public void markDepartmentAccepted(String reportNo, Long operatorId, String comment) {
        ReportEntity report = load(reportNo);
        requireStatus(report, ReportStatus.DEPT_ASSIGNED);
        ReportStatus before = report.getReportStatus();
        report.setReportStatus(ReportStatus.INTERNAL_DISPATCHED);
        reportRepository.save(report);
        createDisposal(report.getId(), "DEPT_ACCEPT", "SUCCESS", before.name(), ReportStatus.INTERNAL_DISPATCHED.name(), operatorId, report.getCurrentOrgId(), report.getDepartmentContactId(), comment);
    }

    @Transactional
    public void markPlanSubmitted(String reportNo, Long operatorId, String comment) {
        ReportEntity report = load(reportNo);
        requireStatus(report, ReportStatus.INTERNAL_DISPATCHED);
        ReportStatus before = report.getReportStatus();
        report.setReportStatus(ReportStatus.PLAN_PENDING_APPROVAL);
        reportRepository.save(report);
        createDisposal(report.getId(), "SUBMIT_PLAN", "SUCCESS", before.name(), ReportStatus.PLAN_PENDING_APPROVAL.name(), operatorId, report.getCurrentOrgId(), report.getCurrentAssigneeId(), comment);
    }

    @Transactional
    public void markPlanApproved(String reportNo, Long operatorId, boolean approved, String comment) {
        ReportEntity report = load(reportNo);
        requireStatus(report, ReportStatus.PLAN_PENDING_APPROVAL);
        ReportStatus before = report.getReportStatus();
        ReportStatus after = approved ? ReportStatus.IMPLEMENTING : ReportStatus.INTERNAL_DISPATCHED;
        report.setReportStatus(after);
        reportRepository.save(report);
        createDisposal(report.getId(), approved ? "APPROVE_PLAN" : "REJECT_PLAN", approved ? "SUCCESS" : "REJECT", before.name(), after.name(), operatorId, report.getCurrentOrgId(), report.getDepartmentApproverId(), comment);
    }

    @Transactional
    public void markResultSubmitted(String reportNo, Long operatorId, String comment) {
        ReportEntity report = load(reportNo);
        if (!List.of(ReportStatus.IMPLEMENTING, ReportStatus.RECTIFYING, ReportStatus.ASSIGNED).contains(report.getReportStatus())) {
            throw new IllegalStateException("报告 " + report.getReportNo() + " 当前不允许提交整改结果，状态为 " + report.getReportStatus());
        }
        ReportStatus before = report.getReportStatus();
        report.setReportStatus(ReportStatus.COMPLETION_PENDING_APPROVAL);
        reportRepository.save(report);
        createDisposal(report.getId(), "SUBMIT_RESULT", "SUCCESS", before.name(), ReportStatus.COMPLETION_PENDING_APPROVAL.name(), operatorId, report.getCurrentOrgId(), report.getCurrentAssigneeId(), comment);
    }

    @Transactional
    public void markCompletionApproved(String reportNo, Long operatorId, boolean approved, String comment) {
        ReportEntity report = load(reportNo);
        requireStatus(report, ReportStatus.COMPLETION_PENDING_APPROVAL);
        ReportStatus before = report.getReportStatus();
        ReportStatus after = approved ? ReportStatus.PENDING_VERIFICATION : ReportStatus.IMPLEMENTING;
        report.setReportStatus(after);
        reportRepository.save(report);
        createDisposal(report.getId(), approved ? "APPROVE_COMPLETION" : "REJECT_COMPLETION", approved ? "SUCCESS" : "REJECT", before.name(), after.name(), operatorId, report.getCurrentOrgId(), report.getDepartmentApproverId(), comment);
    }

    @Transactional
    public void markVerified(String reportNo, Long operatorId, boolean passed, String comment) {
        ReportEntity report = load(reportNo);
        requireStatus(report, ReportStatus.PENDING_VERIFICATION);
        ReportStatus before = report.getReportStatus();
        ReportStatus after = passed ? ReportStatus.CLOSED : ReportStatus.IMPLEMENTING;
        report.setReportStatus(after);
        reportRepository.save(report);
        createDisposal(report.getId(), passed ? "VERIFY_PASS" : "VERIFY_REJECT", passed ? "SUCCESS" : "REJECT", before.name(), after.name(), operatorId, report.getCurrentOrgId(), report.getCurrentAssigneeId(), comment);
    }

    private ReportEntity load(String reportNo) {
        return reportRepository.findByReportNo(reportNo).orElseThrow();
    }

    private Map<String, Object> toListView(ReportEntity report) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("reportNo", report.getReportNo());
        row.put("title", report.getTitle());
        row.put("type", report.getReportType());
        row.put("status", report.getReportStatus());
        row.put("currentStage", resolveCurrentStage(report, null));
        row.put("source", report.getSubmitChannel());
        row.put("submitterId", report.getSubmitterId() == null ? "" : report.getSubmitterId());
        row.put("currentAssigneeId", report.getCurrentAssigneeId() == null ? "" : report.getCurrentAssigneeId());
        row.put("departmentContactId", report.getDepartmentContactId() == null ? "" : report.getDepartmentContactId());
        row.put("departmentApproverId", report.getDepartmentApproverId() == null ? "" : report.getDepartmentApproverId());
        row.put("createdAt", report.getCreatedAt());
        return row;
    }

    private String resolveCurrentStage(ReportEntity report, RectificationTaskEntity task) {
        if (task != null && task.getTaskStatus() != null && !task.getTaskStatus().isBlank()) {
            return task.getTaskStatus();
        }
        return report.getReportStatus().name();
    }

    private List<String> allowedTransitions(ReportStatus status) {
        return switch (status) {
            case SUBMITTED -> List.of("REVIEW_APPROVE", "REVIEW_REJECT");
            case UNDER_REVIEW -> List.of("ASSIGN_TO_DEPT");
            case DEPT_ASSIGNED -> List.of("DEPT_ACCEPT");
            case INTERNAL_DISPATCHED -> List.of("INTERNAL_ASSIGN", "SUBMIT_PLAN");
            case PLAN_PENDING_APPROVAL -> List.of("APPROVE_PLAN", "REJECT_PLAN");
            case IMPLEMENTING, RECTIFYING, ASSIGNED -> List.of("SUBMIT_RESULT");
            case COMPLETION_PENDING_APPROVAL -> List.of("APPROVE_COMPLETION", "REJECT_COMPLETION");
            case PENDING_VERIFICATION -> List.of("VERIFY_PASS", "VERIFY_REJECT");
            default -> List.of();
        };
    }

    private void createDisposal(Long reportId,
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
        reportDisposalRepository.save(disposal);
    }

    private String nextReportNo() {
        long next = reportRepository.count() + 1;
        return "SR-" + OffsetDateTime.now().getYear() + String.format("%02d", OffsetDateTime.now().getMonthValue()) + "-" + String.format("%04d", next);
    }

    private LocalDateTime parseDateTime(String value) {
        try {
            return OffsetDateTime.parse(value).toLocalDateTime();
        } catch (DateTimeParseException ex) {
            return LocalDateTime.now();
        }
    }

    private Long parseLong(String value) {
        try {
            return Long.parseLong(value);
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private void requireStatus(ReportEntity report, ReportStatus expected) {
        if (report.getReportStatus() != expected) {
            throw new IllegalStateException("报告 " + report.getReportNo() + " 的状态必须为 " + expected + "，当前为 " + report.getReportStatus());
        }
    }

    private UserEntity resolveSubmitter(String username, ReportType reportType) {
        if (reportType == ReportType.ANONYMOUS && (username == null || username.isBlank())) {
            return null;
        }
        if (username == null || username.isBlank()) {
            return userRepository.findByUsername("sms.admin").orElse(null);
        }
        return userRepository.findByUsername(username).orElse(null);
    }

    private String buildReportMeta(ReportController.SubmitReportRequest request) {
        if (request.mandatoryForm() == null || request.mandatoryForm().isEmpty()) {
            return null;
        }
        Map<String, Object> meta = new LinkedHashMap<>();
        meta.put("mandatoryForm", request.mandatoryForm());
        try {
            return objectMapper.writeValueAsString(meta);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Failed to serialize report metadata", ex);
        }
    }

    private Map<String, Object> parseReportMeta(String reportMeta) {
        if (reportMeta == null || reportMeta.isBlank()) {
            return Map.of();
        }
        try {
            return objectMapper.readValue(reportMeta, new TypeReference<>() {
            });
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Failed to parse report metadata", ex);
        }
    }

    private String nextTaskNo() {
        long next = rectificationTaskRepository.count() + 1;
        return "RT-" + OffsetDateTime.now().getYear() + String.format("%02d", OffsetDateTime.now().getMonthValue()) + "-" + String.format("%04d", next);
    }

    private void finalizeDraftAttachments(String attachmentDraftNo, ReportEntity report, UserEntity submitter) {
        if (attachmentDraftNo == null || attachmentDraftNo.isBlank()) {
            return;
        }
        try {
            List<Map<String, Object>> movedFiles = fileStorageService.moveBusinessFiles(
                    "report-draft",
                    attachmentDraftNo.trim(),
                    "report",
                    report.getReportNo(),
                    submitter == null ? "system" : submitter.getUsername()
            );
            for (Map<String, Object> file : movedFiles) {
                ReportAttachmentEntity attachment = new ReportAttachmentEntity();
                attachment.setReportId(report.getId());
                attachment.setFileName(String.valueOf(file.get("fileName")));
                attachment.setFileKey(String.valueOf(file.get("fileKey")));
                attachment.setContentType(String.valueOf(file.get("contentType")));
                attachment.setUploadedBy(submitter == null ? null : submitter.getId());
                Object sizeValue = file.get("size");
                if (sizeValue instanceof Number number) {
                    attachment.setFileSize(number.longValue());
                }
                reportAttachmentRepository.save(attachment);
            }
        } catch (Exception ex) {
            throw new IllegalStateException("报告已创建，但附件迁移失败，请检查附件目录配置。", ex);
        }
    }
}

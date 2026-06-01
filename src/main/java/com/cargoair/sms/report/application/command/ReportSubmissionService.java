package com.cargoair.sms.report.application.command;

import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.identity.application.AuthenticationRequiredException;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.UserRepository;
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
import com.cargoair.sms.support.application.AttachmentCommandService;
import com.cargoair.sms.support.application.NumberSequenceService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReportSubmissionService {

    private final ReportRepository reportRepository;
    private final ReportAttachmentRepository reportAttachmentRepository;
    private final ReportDisposalRepository reportDisposalRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;
    private final AttachmentCommandService attachmentCommandService;
    private final NumberSequenceService numberSequenceService;
    private final ObjectMapper objectMapper;
    private final AccessControlService accessControlService;

    public ReportSubmissionService(ReportRepository reportRepository,
                                   ReportAttachmentRepository reportAttachmentRepository,
                                   ReportDisposalRepository reportDisposalRepository,
                                   UserRepository userRepository,
                                   FileStorageService fileStorageService,
                                   AttachmentCommandService attachmentCommandService,
                                   NumberSequenceService numberSequenceService,
                                   ObjectMapper objectMapper,
                                   AccessControlService accessControlService) {
        this.reportRepository = reportRepository;
        this.reportAttachmentRepository = reportAttachmentRepository;
        this.reportDisposalRepository = reportDisposalRepository;
        this.userRepository = userRepository;
        this.fileStorageService = fileStorageService;
        this.attachmentCommandService = attachmentCommandService;
        this.numberSequenceService = numberSequenceService;
        this.objectMapper = objectMapper;
        this.accessControlService = accessControlService;
    }

    @Transactional
    public Map<String, Object> submit(ReportController.SubmitReportRequest request, String username) {
        UserEntity submitter = resolveSubmitter(username, request.type());
        validateMandatoryReport(request);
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
        UserEntity initialReviewer = resolveInitialSafetyReviewer();
        entity.setCurrentOrgId(initialReviewer.getOrgId());
        entity.setCurrentAssigneeId(initialReviewer.getId());
        reportRepository.save(entity);

        createDisposal(entity.getId(), "SUBMIT", "SUCCESS", "DRAFT", ReportStatus.SUBMITTED.name(), entity.getSubmitterId(), initialReviewer.getOrgId(), initialReviewer.getId(), "提交安全报告");
        finalizeDraftAttachments(request.attachmentDraftNo(), entity, submitter);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("reportNo", entity.getReportNo());
        result.put("status", entity.getReportStatus());
        result.put("type", entity.getReportType());
        result.put("channel", entity.getSubmitChannel());
        result.put("anonymous", entity.getAnonymousFlag() == 1);
        return result;
    }

    private UserEntity resolveSubmitter(String username, ReportType reportType) {
        if (reportType == ReportType.ANONYMOUS && (username == null || username.isBlank())) {
            return null;
        }
        if (username == null || username.isBlank()) {
            throw new AuthenticationRequiredException("非匿名报告必须登录后提交");
        }
        return userRepository.findByUsername(username).orElse(null);
    }

    private void validateMandatoryReport(ReportController.SubmitReportRequest request) {
        if (request.type() != ReportType.MANDATORY) {
            return;
        }
        Map<String, Object> form = request.mandatoryForm();
        if (form == null || form.isEmpty()) {
            throw new IllegalArgumentException("强制报告必须提交完整表单");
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

    private UserEntity resolveInitialSafetyReviewer() {
        return userRepository.findAllByOrderByIdAsc().stream()
                .filter(user -> "A".equalsIgnoreCase(user.getStatus()))
                .filter(user -> accessControlService.hasPermission(user.getUsername(), "sms:report-center:review-initial")
                        || accessControlService.hasPermission(user.getUsername(), "sms:report-center:review"))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("未配置可接收报告初审的信息管理员"));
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

    private LocalDateTime parseDateTime(String value) {
        try {
            return OffsetDateTime.parse(value).toLocalDateTime();
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("时间格式必须为 ISO-8601 带时区格式");
        }
    }

    private String nextReportNo() {
        return numberSequenceService.next("SR");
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

    private void finalizeDraftAttachments(String attachmentDraftNo, ReportEntity report, UserEntity submitter) {
        if (attachmentDraftNo == null || attachmentDraftNo.isBlank()) {
            return;
        }
        if (submitter == null) {
            throw new IllegalArgumentException("匿名报告不支持提交认证用户未提交附件");
        }
        String normalizedDraftNo = attachmentDraftNo.trim();
        String expectedPrefix = "u" + submitter.getId() + "-";
        if (!normalizedDraftNo.startsWith(expectedPrefix)) {
            throw new IllegalArgumentException("未提交附件不属于当前提交人");
        }
        attachmentCommandService.validateReportDraftsReady(normalizedDraftNo, report.getReportNo(), submitter.getId());
        boolean moveAttempted = false;
        try {
            moveAttempted = true;
            List<Map<String, Object>> movedFiles = fileStorageService.moveBusinessFiles(
                    "report-draft",
                    normalizedDraftNo,
                    "report",
                    report.getReportNo(),
                    submitter.getUsername()
            );
            for (Map<String, Object> file : movedFiles) {
                ReportAttachmentEntity attachment = new ReportAttachmentEntity();
                attachment.setReportId(report.getId());
                attachment.setFileName(String.valueOf(file.get("fileName")));
                attachment.setFileKey(String.valueOf(file.get("fileKey")));
                attachment.setContentType(String.valueOf(file.get("contentType")));
                attachment.setUploadedBy(submitter.getId());
                Object sizeValue = file.get("size");
                if (sizeValue instanceof Number number) {
                    attachment.setFileSize(number.longValue());
                }
                reportAttachmentRepository.save(attachment);
            }
            attachmentCommandService.confirmReportDrafts(normalizedDraftNo, report.getReportNo(), submitter.getId());
        } catch (Exception ex) {
            if (moveAttempted) {
                try {
                    fileStorageService.moveBusinessFiles(
                            "report",
                            report.getReportNo(),
                            "report-draft",
                            normalizedDraftNo,
                            submitter.getUsername()
                    );
                } catch (Exception cleanupFailure) {
                    ex.addSuppressed(cleanupFailure);
                }
            }
            throw new IllegalStateException("报告已创建，但附件迁移失败，请检查附件目录配置。", ex);
        }
    }
}

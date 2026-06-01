package com.cargoair.sms.rectification.application.query;

import com.cargoair.sms.audit.domain.AuditFindingEntity;
import com.cargoair.sms.audit.repository.AuditFindingRepository;
import com.cargoair.sms.event.domain.EventActionEntity;
import com.cargoair.sms.event.domain.EventCaseEntity;
import com.cargoair.sms.event.repository.EventActionRepository;
import com.cargoair.sms.event.repository.EventCaseRepository;
import com.cargoair.sms.identity.domain.OrganizationEntity;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.rectification.application.RectificationReadAccessPolicy;
import com.cargoair.sms.rectification.application.policy.RectificationSourcePolicy;
import com.cargoair.sms.rectification.domain.RectificationFeedbackEntity;
import com.cargoair.sms.rectification.domain.RectificationFlowActionEntity;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.rectification.domain.RectificationVerifyEntity;
import com.cargoair.sms.rectification.repository.RectificationFeedbackRepository;
import com.cargoair.sms.rectification.repository.RectificationFlowActionRepository;
import com.cargoair.sms.rectification.repository.RectificationTaskRepository;
import com.cargoair.sms.rectification.repository.RectificationVerifyRepository;
import com.cargoair.sms.report.domain.ReportEntity;
import com.cargoair.sms.report.repository.ReportRepository;
import com.cargoair.sms.risk.domain.RiskActionEntity;
import com.cargoair.sms.risk.repository.RiskActionRepository;
import com.cargoair.sms.support.api.AttachmentStage;
import com.cargoair.sms.support.domain.AttachmentEntity;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class RectificationQueryService {

    private final RectificationTaskRepository taskRepository;
    private final RectificationFeedbackRepository feedbackRepository;
    private final RectificationVerifyRepository verifyRepository;
    private final RectificationFlowActionRepository flowActionRepository;
    private final ReportRepository reportRepository;
    private final AuditFindingRepository auditFindingRepository;
    private final EventActionRepository eventActionRepository;
    private final EventCaseRepository eventCaseRepository;
    private final RiskActionRepository riskActionRepository;
    private final UserRepository userRepository;
    private final RectificationSourcePolicy rectificationSourcePolicy;
    private final EntityManager entityManager;
    private final ObjectMapper objectMapper;

    public RectificationQueryService(RectificationTaskRepository taskRepository,
                                     RectificationFeedbackRepository feedbackRepository,
                                     RectificationVerifyRepository verifyRepository,
                                     RectificationFlowActionRepository flowActionRepository,
                                     ReportRepository reportRepository,
                                     AuditFindingRepository auditFindingRepository,
                                     EventActionRepository eventActionRepository,
                                     EventCaseRepository eventCaseRepository,
                                     RiskActionRepository riskActionRepository,
                                     UserRepository userRepository,
                                     RectificationSourcePolicy rectificationSourcePolicy,
                                     EntityManager entityManager,
                                     ObjectMapper objectMapper) {
        this.taskRepository = taskRepository;
        this.feedbackRepository = feedbackRepository;
        this.verifyRepository = verifyRepository;
        this.flowActionRepository = flowActionRepository;
        this.reportRepository = reportRepository;
        this.auditFindingRepository = auditFindingRepository;
        this.eventActionRepository = eventActionRepository;
        this.eventCaseRepository = eventCaseRepository;
        this.riskActionRepository = riskActionRepository;
        this.userRepository = userRepository;
        this.rectificationSourcePolicy = rectificationSourcePolicy;
        this.entityManager = entityManager;
        this.objectMapper = objectMapper;
    }

    public List<Map<String, Object>> list(String status) {
        List<RectificationTaskEntity> tasks = (status == null || status.isBlank())
                ? taskRepository.findByDeletedFlagOrderByCreatedAtDesc(0)
                : taskRepository.findByDeletedFlagAndTaskStatusOrderByCreatedAtDesc(0, status);
        Map<String, ReportEntity> reportMap = loadReportMap(tasks);
        Map<String, AuditFindingEntity> findingMap = loadFindingMap(tasks);
        Map<String, EventActionEntity> actionMap = loadActionMap(tasks);
        Map<String, RiskActionEntity> riskActionMap = loadRiskActionMap(tasks);
        Map<Long, EventCaseEntity> eventMap = loadEventMap(actionMap);
        Map<Long, UserEntity> userMap = loadTaskUserMap(tasks);
        return tasks.stream()
                .map(task -> {
                    Long verificationAssigneeId = resolveVerificationAssigneeId(task);
                    Long currentHandlerId = resolveCurrentHandlerId(task, verificationAssigneeId);
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("taskNo", task.getTaskNo());
                    row.put("sourceNo", task.getSourceNo());
                    row.put("reportTitle", rectificationSourcePolicy.resolveListTitle(task, reportMap, findingMap, actionMap, riskActionMap, eventMap));
                    row.put("reportType", rectificationSourcePolicy.resolveListType(task, reportMap, findingMap, actionMap, riskActionMap));
                    row.put("status", task.getTaskStatus());
                    row.put("currentStage", task.getTaskStatus());
                    row.put("assignee", task.getAssigneeId() == null ? "" : String.valueOf(task.getAssigneeId()));
                    row.put("departmentContactId", task.getDepartmentContactId() == null ? "" : task.getDepartmentContactId());
                    row.put("departmentContactName", displayName(userMap, task.getDepartmentContactId()));
                    row.put("departmentApproverId", task.getDepartmentApproverId() == null ? "" : task.getDepartmentApproverId());
                    row.put("departmentApproverName", displayName(userMap, task.getDepartmentApproverId()));
                    row.put("safetyContactId", task.getSafetyContactId() == null ? "" : task.getSafetyContactId());
                    row.put("safetyContactName", displayName(userMap, task.getSafetyContactId()));
                    row.put("safetyAuditorId", task.getSafetyAuditorId() == null ? "" : task.getSafetyAuditorId());
                    row.put("safetyAuditorName", displayName(userMap, task.getSafetyAuditorId()));
                    row.put("safetySystemOwnerId", resolveSafetySystemOwnerId(task) == null ? "" : resolveSafetySystemOwnerId(task));
                    row.put("safetySystemOwnerName", displayName(userMap, resolveSafetySystemOwnerId(task)));
                    row.put("assigneeId", task.getAssigneeId() == null ? "" : task.getAssigneeId());
                    row.put("assigneeName", displayName(userMap, task.getAssigneeId()));
                    row.put("verificationAssigneeId", verificationAssigneeId);
                    row.put("verificationAssigneeName", displayName(userMap, verificationAssigneeId));
                    row.put("currentHandlerId", currentHandlerId == null ? "" : currentHandlerId);
                    row.put("currentHandlerName", displayName(userMap, currentHandlerId));
                    row.put("allowedTransitions", allowedTransitions(task.getTaskStatus()));
                    row.put("dueDate", task.getDueDate());
                    row.put("createdAt", task.getCreatedAt());
                    return row;
                })
                .toList();
    }

    public Map<String, Object> detail(String taskNo) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        ReportEntity report = reportRepository.findByReportNo(task.getSourceNo()).orElse(null);
        AuditFindingEntity finding = RectificationSourcePolicy.SOURCE_AUDIT_FINDING.equals(task.getSourceType())
                ? rectificationSourcePolicy.loadFinding(task.getSourceNo())
                : null;
        EventActionEntity action = RectificationSourcePolicy.SOURCE_EVENT_ACTION.equals(task.getSourceType())
                ? rectificationSourcePolicy.loadAction(task.getSourceNo())
                : null;
        RiskActionEntity riskAction = RectificationSourcePolicy.SOURCE_RISK_ACTION.equals(task.getSourceType())
                ? rectificationSourcePolicy.loadRiskAction(task.getSourceNo())
                : null;
        EventCaseEntity event = action == null ? null : rectificationSourcePolicy.loadEvent(action.getEventId());
        Long verificationAssigneeId = resolveVerificationAssigneeId(task);
        Long currentHandlerId = resolveCurrentHandlerId(task, verificationAssigneeId);
        List<RectificationFlowActionEntity> flowActions = flowActionRepository.findByTaskIdOrderByCreatedAtAscIdAsc(task.getId());
        Map<Long, UserEntity> userMap = loadDetailUserMap(task, verificationAssigneeId, flowActions);

        List<Map<String, Object>> feedbackHistory = feedbackRepository.findByTaskIdOrderBySubmittedAtAsc(task.getId()).stream()
                .map(feedback -> toFeedbackRow(feedback, userMap))
                .toList();
        List<Map<String, Object>> approvalHistory = verifyRepository.findByTaskIdOrderByVerifiedAtAsc(task.getId()).stream()
                .map(verify -> toApprovalRow(verify, userMap))
                .toList();
        Map<String, List<Map<String, Object>>> attachmentsByActionNo = confirmedRectificationAttachmentsByActionNo(task);
        List<Map<String, Object>> flowHistory = flowActions.stream()
                .map(flowAction -> toFlowActionRow(flowAction, userMap, attachmentsByActionNo))
                .toList();

        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("taskNo", task.getTaskNo());
        detail.put("sourceNo", task.getSourceNo());
        detail.put("reportTitle", rectificationSourcePolicy.resolveDetailTitle(task, report, finding, action, riskAction, event));
        detail.put("reportType", rectificationSourcePolicy.resolveDetailType(task, report, finding, action, riskAction));
        detail.put("sourceReportTitle", report == null ? "" : report.getTitle());
        detail.put("sourceReportDescription", report == null ? "" : report.getDescription());
        detail.put("sourceOccurrenceTime", report == null ? null : report.getOccurrenceTime());
        detail.put("sourceOccurrenceLocation", report == null || report.getOccurrenceLocation() == null ? "" : report.getOccurrenceLocation());
        detail.put("sourceFlightNo", report == null || report.getFlightNo() == null ? "" : report.getFlightNo());
        detail.put("sourceAircraftNo", report == null || report.getAircraftNo() == null ? "" : report.getAircraftNo());
        detail.put("sourceCargoType", report == null || report.getCargoType() == null ? "" : report.getCargoType());
        detail.put("sourceDangerousGoodsClass", report == null || report.getDangerousGoodsClass() == null ? "" : report.getDangerousGoodsClass());
        detail.put("status", task.getTaskStatus());
        detail.put("currentStage", task.getTaskStatus());
        detail.put("departmentContactId", task.getDepartmentContactId() == null ? "" : task.getDepartmentContactId());
        detail.put("departmentContactName", displayName(userMap, task.getDepartmentContactId()));
        detail.put("departmentApproverId", task.getDepartmentApproverId() == null ? "" : task.getDepartmentApproverId());
        detail.put("departmentApproverName", displayName(userMap, task.getDepartmentApproverId()));
        detail.put("safetyContactId", task.getSafetyContactId() == null ? "" : task.getSafetyContactId());
        detail.put("safetyContactName", displayName(userMap, task.getSafetyContactId()));
        detail.put("safetyAuditorId", task.getSafetyAuditorId() == null ? "" : task.getSafetyAuditorId());
        detail.put("safetyAuditorName", displayName(userMap, task.getSafetyAuditorId()));
        detail.put("safetySystemOwnerId", resolveSafetySystemOwnerId(task) == null ? "" : resolveSafetySystemOwnerId(task));
        detail.put("safetySystemOwnerName", displayName(userMap, resolveSafetySystemOwnerId(task)));
        detail.put("assigneeId", task.getAssigneeId() == null ? "" : task.getAssigneeId());
        detail.put("assigneeName", displayName(userMap, task.getAssigneeId()));
        detail.put("verificationAssigneeId", verificationAssigneeId);
        detail.put("verificationAssigneeName", displayName(userMap, verificationAssigneeId));
        detail.put("currentHandlerId", currentHandlerId == null ? "" : currentHandlerId);
        detail.put("currentHandlerName", displayName(userMap, currentHandlerId));
        detail.put("measure", task.getMeasure() == null ? "" : task.getMeasure());
        detail.put("causeAnalysis", task.getCauseAnalysis() == null ? "" : task.getCauseAnalysis());
        detail.put("planContent", task.getPlanContent() == null ? "" : task.getPlanContent());
        detail.put("planDueDate", task.getPlanDueDate());
        detail.put("completionSummary", task.getCompletionSummary() == null ? "" : task.getCompletionSummary());
        detail.put("allowedTransitions", allowedTransitions(task.getTaskStatus()));
        detail.put("sourceReportAttachments", sourceReportAttachments(task));
        detail.put("flowAttachments", rectificationFlowAttachments(task));
        detail.put("flowHistory", flowHistory);
        detail.put("feedbackHistory", feedbackHistory);
        detail.put("approvalHistory", approvalHistory);
        return detail;
    }

    public boolean canAccessTaskAttachment(String taskNo,
                                           Long currentUserId,
                                           boolean hasDepartmentWorkbenchView,
                                           boolean hasSafetyVerificationView) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        Long verificationAssigneeId = resolveVerificationAssigneeId(task);
        Long currentHandlerId = resolveCurrentHandlerId(task, verificationAssigneeId);
        if (hasDepartmentWorkbenchView
                && RectificationReadAccessPolicy.canDepartmentWorkbenchRead(
                        currentUserId,
                        task.getAssigneeId(),
                        task.getDepartmentContactId(),
                        task.getDepartmentApproverId())) {
            return true;
        }
        if (hasDepartmentWorkbenchView
                && (matchesUser(currentHandlerId, currentUserId)
                || ("PENDING_SAFETY_OFFICE_PLAN_APPROVAL".equals(task.getTaskStatus()) && currentHandlerId == null))) {
            return true;
        }
        if (hasSafetyVerificationView
                && ("PENDING_SAFETY_AUDITOR_ASSIGNMENT".equals(task.getTaskStatus())
                || matchesUser(currentHandlerId, currentUserId))) {
            return true;
        }
        return hasSafetyVerificationView
                && RectificationReadAccessPolicy.canSafetyVerificationRead(
                        currentUserId,
                        verificationAssigneeId,
                        task.getTaskStatus());
    }

    private boolean matchesUser(Object value, Long currentUserId) {
        return currentUserId != null
                && value != null
                && !String.valueOf(value).isBlank()
                && Objects.equals(String.valueOf(value), String.valueOf(currentUserId));
    }

    private Long resolveVerificationAssigneeId(RectificationTaskEntity task) {
        if (task == null) {
            return null;
        }
        if (task.getSafetyAuditorId() != null
                && List.of(
                        "PENDING_SAFETY_AUDITOR_CERTIFICATION",
                        "PENDING_OFFICE_LEADER_FINAL_APPROVAL",
                        "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL",
                        "CLOSED"
                ).contains(task.getTaskStatus())) {
            return task.getSafetyAuditorId();
        }
        if ("CLOSED".equals(task.getTaskStatus())) {
            Long recordedVerifierId = verifyRepository.findByTaskIdOrderByVerifiedAtAsc(task.getId()).stream()
                    .filter(verify -> "SAFETY_AUDITOR_CERTIFICATION".equals(verify.getApprovalStage()))
                    .map(RectificationVerifyEntity::getVerifierId)
                    .filter(Objects::nonNull)
                    .reduce((first, second) -> second)
                    .orElse(null);
            if (recordedVerifierId != null) {
                return recordedVerifierId;
            }
        }
        return rectificationSourcePolicy.resolveVerificationAssigneeId(task);
    }

    private Map<String, Object> toFeedbackRow(RectificationFeedbackEntity feedback, Map<Long, UserEntity> userMap) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("feedbackNo", feedback.getFeedbackNo());
        row.put("feedbackType", feedback.getFeedbackType());
        row.put("result", feedback.getFeedbackResult());
        row.put("fromStatus", feedback.getFromStatus());
        row.put("toStatus", feedback.getToStatus());
        row.put("submittedBy", feedback.getFeedbackUserId());
        row.put("submittedByName", displayName(userMap, feedback.getFeedbackUserId()));
        row.put("submittedAt", feedback.getSubmittedAt());
        row.put("evidenceKey", feedback.getEvidenceKey() == null ? "" : feedback.getEvidenceKey());
        row.put("attachments", confirmedAttachments(feedback));
        return row;
    }

    private List<Map<String, Object>> confirmedAttachments(RectificationFeedbackEntity feedback) {
        if (feedback.getFeedbackNo() == null || feedback.getFeedbackNo().isBlank()) {
            return List.of();
        }
        String expectedStage = switch (feedback.getFeedbackType()) {
            case "PLAN" -> AttachmentStage.RECTIFICATION_PLAN.name();
            case "RESULT" -> AttachmentStage.RECTIFICATION_RESULT.name();
            default -> "";
        };
        if (expectedStage.isBlank()) {
            return List.of();
        }
        return entityManager.createQuery("""
                        select attachment
                        from AttachmentEntity attachment
                        where attachment.ownerType = 'RECTIFICATION'
                          and attachment.actionNo = :feedbackNo
                          and attachment.stage = :stage
                          and attachment.status = 'CONFIRMED'
                          and attachment.deletedFlag = 0
                        order by attachment.uploadedAt asc
                        """, AttachmentEntity.class)
                .setParameter("feedbackNo", feedback.getFeedbackNo())
                .setParameter("stage", expectedStage)
                .getResultList()
                .stream()
                .map(this::toAttachmentRow)
                .toList();
    }

    private List<Map<String, Object>> sourceReportAttachments(RectificationTaskEntity task) {
        if (!RectificationSourcePolicy.SOURCE_REPORT.equals(task.getSourceType())
                || task.getSourceNo() == null
                || task.getSourceNo().isBlank()) {
            return List.of();
        }
        return entityManager.createQuery("""
                        select attachment
                        from AttachmentEntity attachment
                        where attachment.ownerType = 'REPORT'
                          and attachment.ownerNo = :reportNo
                          and attachment.status = 'CONFIRMED'
                          and attachment.deletedFlag = 0
                        order by attachment.uploadedAt asc
                        """, AttachmentEntity.class)
                .setParameter("reportNo", task.getSourceNo())
                .getResultList()
                .stream()
                .map(this::toAttachmentRow)
                .toList();
    }

    private List<Map<String, Object>> rectificationFlowAttachments(RectificationTaskEntity task) {
        return entityManager.createQuery("""
                        select attachment
                        from AttachmentEntity attachment
                        where attachment.ownerType = 'RECTIFICATION'
                          and attachment.ownerNo = :taskNo
                          and attachment.status = 'CONFIRMED'
                          and attachment.deletedFlag = 0
                        order by attachment.uploadedAt asc
                        """, AttachmentEntity.class)
                .setParameter("taskNo", task.getTaskNo())
                .getResultList()
                .stream()
                .map(this::toAttachmentRow)
                .toList();
    }

    private Map<String, Object> toAttachmentRow(AttachmentEntity attachment) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("attachmentNo", attachment.getAttachmentNo());
        row.put("fileKey", attachment.getFileKey());
        row.put("fileName", attachment.getFileName());
        row.put("contentType", attachment.getContentType());
        row.put("size", attachment.getFileSize());
        row.put("stage", attachment.getStage());
        row.put("actionNo", attachment.getActionNo());
        row.put("status", attachment.getStatus());
        row.put("uploadedBy", attachment.getUploadedBy());
        row.put("uploadedByName", displayAttachmentUploader(attachment));
        row.put("uploadedAt", attachment.getUploadedAt());
        row.put("downloadUrl", "/api/files/download?fileKey=" + URLEncoder.encode(attachment.getFileKey(), StandardCharsets.UTF_8));
        return row;
    }

    private String displayAttachmentUploader(AttachmentEntity attachment) {
        Long uploadedBy = attachment.getUploadedBy();
        if (uploadedBy != null) {
            return userRepository.findById(uploadedBy)
                    .map(user -> {
                        if (user.getDisplayName() != null && !user.getDisplayName().isBlank()) {
                            return user.getDisplayName();
                        }
                        return user.getUsername() == null ? "" : user.getUsername();
                    })
                    .orElse("");
        }
        return attachment.getUploadedUsername() == null ? "" : attachment.getUploadedUsername();
    }

    private Map<String, Object> toApprovalRow(RectificationVerifyEntity verify, Map<Long, UserEntity> userMap) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("approvalStage", verify.getApprovalStage());
        row.put("result", verify.getVerifyResult());
        row.put("comment", verify.getVerifyComment());
        row.put("fromStatus", verify.getFromStatus());
        row.put("toStatus", verify.getToStatus());
        row.put("operatorId", verify.getVerifierId());
        row.put("operatorName", displayName(userMap, verify.getVerifierId()));
        row.put("createdAt", verify.getVerifiedAt());
        return row;
    }

    private Map<String, Object> toFlowActionRow(RectificationFlowActionEntity action,
                                                Map<Long, UserEntity> userMap,
                                                Map<String, List<Map<String, Object>>> attachmentsByActionNo) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("actionNo", action.getActionNo());
        row.put("actionCode", action.getActionCode());
        row.put("result", action.getActionResult());
        row.put("fromStatus", action.getFromStatus());
        row.put("toStatus", action.getToStatus());
        row.put("operatorId", action.getOperatorId());
        row.put("operatorName", displayName(userMap, action.getOperatorId()));
        row.put("comment", action.getCommentText() == null ? "" : action.getCommentText());
        row.put("content", action.getContentText() == null ? "" : action.getContentText());
        Map<String, Object> payload = new LinkedHashMap<>(parsePayload(action.getPayloadJson()));
        appendPayloadUserName(payload, "assigneeUserId", "assigneeName", userMap);
        appendPayloadUserName(payload, "auditorUserId", "auditorName", userMap);
        appendPayloadUserName(payload, "departmentApproverUserId", "departmentApproverName", userMap);
        row.put("payload", payload);
        row.put("attachments", attachmentsByActionNo.getOrDefault(action.getActionNo(), List.of()));
        row.put("createdAt", action.getCreatedAt());
        return row;
    }

    private Map<String, Object> parsePayload(String payloadJson) {
        if (payloadJson == null || payloadJson.isBlank()) {
            return Map.of();
        }
        try {
            return objectMapper.readValue(payloadJson, new TypeReference<>() {
            });
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Failed to parse rectification flow action payload", ex);
        }
    }

    private void appendPayloadUserName(Map<String, Object> payload,
                                       String idKey,
                                       String nameKey,
                                       Map<Long, UserEntity> userMap) {
        Long userId = payloadUserId(payload.get(idKey));
        String userName = displayName(userMap, userId);
        if (!userName.isBlank()) {
            payload.put(nameKey, userName);
        }
    }

    private Long payloadUserId(Object value) {
        if (value instanceof Number number) {
            return number.longValue();
        }
        if (value instanceof String text && !text.isBlank()) {
            try {
                return Long.parseLong(text);
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    private Map<String, List<Map<String, Object>>> confirmedRectificationAttachmentsByActionNo(RectificationTaskEntity task) {
        return entityManager.createQuery("""
                        select attachment
                        from AttachmentEntity attachment
                        where attachment.ownerType = 'RECTIFICATION'
                          and attachment.ownerNo = :taskNo
                          and attachment.status = 'CONFIRMED'
                          and attachment.deletedFlag = 0
                          and attachment.actionNo is not null
                        order by attachment.uploadedAt asc
                        """, AttachmentEntity.class)
                .setParameter("taskNo", task.getTaskNo())
                .getResultList()
                .stream()
                .map(this::toAttachmentRow)
                .collect(Collectors.groupingBy(
                        row -> String.valueOf(row.get("actionNo")),
                        LinkedHashMap::new,
                        Collectors.toList()));
    }

    private Map<Long, UserEntity> loadTaskUserMap(List<RectificationTaskEntity> tasks) {
        Set<Long> ids = new HashSet<>();
        tasks.forEach(task -> {
            addUserId(ids, task.getDepartmentContactId());
            addUserId(ids, task.getDepartmentApproverId());
            addUserId(ids, task.getSafetyContactId());
            addUserId(ids, task.getSafetyAuditorId());
            addUserId(ids, resolveSafetySystemOwnerId(task));
            addUserId(ids, task.getAssigneeId());
            Long verificationAssigneeId = resolveVerificationAssigneeId(task);
            addUserId(ids, verificationAssigneeId);
            addUserId(ids, resolveCurrentHandlerId(task, verificationAssigneeId));
        });
        return loadUserMap(ids);
    }

    private Map<Long, UserEntity> loadDetailUserMap(RectificationTaskEntity task,
                                                    Long verificationAssigneeId,
                                                    List<RectificationFlowActionEntity> flowActions) {
        Set<Long> ids = new HashSet<>();
        addUserId(ids, task.getDepartmentContactId());
        addUserId(ids, task.getDepartmentApproverId());
        addUserId(ids, task.getSafetyContactId());
        addUserId(ids, task.getSafetyAuditorId());
        addUserId(ids, resolveSafetySystemOwnerId(task));
        addUserId(ids, task.getAssigneeId());
        addUserId(ids, verificationAssigneeId);
        addUserId(ids, resolveCurrentHandlerId(task, verificationAssigneeId));
        feedbackRepository.findByTaskIdOrderBySubmittedAtAsc(task.getId())
                .forEach(feedback -> addUserId(ids, feedback.getFeedbackUserId()));
        verifyRepository.findByTaskIdOrderByVerifiedAtAsc(task.getId())
                .forEach(verify -> addUserId(ids, verify.getVerifierId()));
        flowActions.forEach(action -> addUserId(ids, action.getOperatorId()));
        return loadUserMap(ids);
    }

    private void addUserId(Set<Long> ids, Long userId) {
        if (userId != null) {
            ids.add(userId);
        }
    }

    private Map<Long, UserEntity> loadUserMap(Set<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return userRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(UserEntity::getId, Function.identity()));
    }

    private String displayName(Map<Long, UserEntity> userMap, Long userId) {
        UserEntity user = userId == null ? null : userMap.get(userId);
        if (user == null) {
            return "";
        }
        if (user.getDisplayName() != null && !user.getDisplayName().isBlank()) {
            return user.getDisplayName();
        }
        return user.getUsername() == null ? "" : user.getUsername();
    }

    private Long resolveCurrentHandlerId(RectificationTaskEntity task, Long verificationAssigneeId) {
        return switch (task.getTaskStatus()) {
            case "PENDING_ACCEPT",
                    "PENDING_INTERNAL_ASSIGN",
                    "PENDING_DEPARTMENT_JUDGMENT" -> task.getDepartmentContactId();
            case "PENDING_PLAN_SUBMIT",
                    "IMPLEMENTING",
                    "RECTIFYING",
                    "REJECTED_TO_IMPLEMENT" -> task.getAssigneeId();
            case "PENDING_PLAN_APPROVAL",
                    "PENDING_COMPLETION_APPROVAL",
                    "PENDING_OFFICE_LEADER_FINAL_APPROVAL" -> task.getDepartmentApproverId();
            case "PENDING_SAFETY_AUDITOR_ASSIGNMENT" -> task.getSafetyContactId();
            case "PENDING_SAFETY_AUDITOR_CERTIFICATION",
                    "PENDING_VERIFICATION" -> verificationAssigneeId;
            case "PENDING_DEPARTMENT_OWNER_APPROVAL" -> resolveSystemOwnerId(task);
            case "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL" -> resolveSafetySystemOwnerId(task);
            default -> null;
        };
    }

    private Long resolveSafetySystemOwnerId(RectificationTaskEntity task) {
        return task.getSafetySystemOwnerId();
    }

    private Long resolveSystemOwnerId(RectificationTaskEntity task) {
        OrganizationEntity responsibleOrg = task.getResponsibleOrgId() == null
                ? null
                : entityManager.find(OrganizationEntity.class, task.getResponsibleOrgId());
        if (responsibleOrg == null) {
            return null;
        }
        if (responsibleOrg.getDepartmentLeaderUserId() != null) {
            return responsibleOrg.getDepartmentLeaderUserId();
        }
        if (responsibleOrg.getParentId() == null) {
            return null;
        }
        OrganizationEntity department = entityManager.find(OrganizationEntity.class, responsibleOrg.getParentId());
        return department == null ? null : department.getDepartmentLeaderUserId();
    }

    private Map<String, ReportEntity> loadReportMap(List<RectificationTaskEntity> tasks) {
        List<String> reportNos = tasks.stream()
                .filter(task -> RectificationSourcePolicy.SOURCE_REPORT.equals(task.getSourceType()))
                .map(RectificationTaskEntity::getSourceNo)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        if (reportNos.isEmpty()) {
            return Map.of();
        }
        return reportRepository.findByReportNoIn(reportNos).stream()
                .collect(Collectors.toMap(ReportEntity::getReportNo, Function.identity()));
    }

    private Map<String, AuditFindingEntity> loadFindingMap(List<RectificationTaskEntity> tasks) {
        List<String> findingNos = tasks.stream()
                .filter(task -> RectificationSourcePolicy.SOURCE_AUDIT_FINDING.equals(task.getSourceType()))
                .map(RectificationTaskEntity::getSourceNo)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        if (findingNos.isEmpty()) {
            return Map.of();
        }
        return auditFindingRepository.findByFindingNoIn(findingNos).stream()
                .collect(Collectors.toMap(AuditFindingEntity::getFindingNo, Function.identity()));
    }

    private Map<String, EventActionEntity> loadActionMap(List<RectificationTaskEntity> tasks) {
        List<String> actionNos = tasks.stream()
                .filter(task -> RectificationSourcePolicy.SOURCE_EVENT_ACTION.equals(task.getSourceType()))
                .map(RectificationTaskEntity::getSourceNo)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        if (actionNos.isEmpty()) {
            return Map.of();
        }
        return eventActionRepository.findByActionNoIn(actionNos).stream()
                .collect(Collectors.toMap(EventActionEntity::getActionNo, Function.identity()));
    }

    private Map<String, RiskActionEntity> loadRiskActionMap(List<RectificationTaskEntity> tasks) {
        List<String> actionNos = tasks.stream()
                .filter(task -> RectificationSourcePolicy.SOURCE_RISK_ACTION.equals(task.getSourceType()))
                .map(RectificationTaskEntity::getSourceNo)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        if (actionNos.isEmpty()) {
            return Map.of();
        }
        return riskActionRepository.findByActionNoIn(actionNos).stream()
                .collect(Collectors.toMap(RiskActionEntity::getActionNo, Function.identity()));
    }

    private Map<Long, EventCaseEntity> loadEventMap(Map<String, EventActionEntity> actionMap) {
        List<Long> eventIds = actionMap.values().stream()
                .map(EventActionEntity::getEventId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        if (eventIds.isEmpty()) {
            return Map.of();
        }
        return eventCaseRepository.findByIdIn(eventIds).stream()
                .collect(Collectors.toMap(EventCaseEntity::getId, Function.identity()));
    }

    private List<String> allowedTransitions(String status) {
        return switch (status) {
            case "PENDING_ACCEPT" -> List.of("DEPT_ACCEPT");
            case "RETURNED_TO_ASSIGNMENT" -> List.of();
            case "PENDING_INTERNAL_ASSIGN" -> List.of("INTERNAL_ASSIGN");
            case "PENDING_PLAN_SUBMIT" -> List.of("SUBMIT_PLAN");
            case "PENDING_PLAN_APPROVAL" -> List.of("APPROVE_PLAN", "REJECT_PLAN");
            case "PENDING_SAFETY_OFFICE_PLAN_APPROVAL" -> List.of("SAFETY_OFFICE_PLAN_APPROVE", "SAFETY_OFFICE_PLAN_REJECT");
            case "IMPLEMENTING", "REJECTED_TO_IMPLEMENT", "RECTIFYING" -> List.of("SUBMIT_RESULT");
            case "PENDING_COMPLETION_APPROVAL" -> List.of("APPROVE_COMPLETION", "REJECT_COMPLETION");
            case "PENDING_DEPARTMENT_JUDGMENT" -> List.of("DEPARTMENT_JUDGMENT_PASS", "DEPARTMENT_JUDGMENT_REJECT");
            case "PENDING_DEPARTMENT_OWNER_APPROVAL" -> List.of("SYSTEM_OWNER_APPROVE", "SYSTEM_OWNER_REJECT");
            case "PENDING_SAFETY_AUDITOR_ASSIGNMENT" -> List.of("ASSIGN_SAFETY_AUDITOR");
            case "PENDING_SAFETY_AUDITOR_CERTIFICATION" -> List.of("AUDITOR_CERTIFY_PASS", "AUDITOR_CERTIFY_REJECT");
            case "PENDING_OFFICE_LEADER_FINAL_APPROVAL" -> List.of("OFFICE_LEADER_FINAL_APPROVE", "OFFICE_LEADER_FINAL_REJECT");
            case "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL" -> List.of("SYSTEM_OWNER_CLOSE_APPROVE", "SYSTEM_OWNER_CLOSE_REJECT");
            default -> List.of();
        };
    }
}

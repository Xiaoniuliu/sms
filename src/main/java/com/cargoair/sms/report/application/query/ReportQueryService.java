package com.cargoair.sms.report.application.query;

import com.cargoair.sms.report.application.transition.ReportTransitionPolicy;
import com.cargoair.sms.report.domain.ReportDisposalEntity;
import com.cargoair.sms.report.domain.ReportEntity;
import com.cargoair.sms.report.domain.ReportStatus;
import com.cargoair.sms.report.domain.ReportType;
import com.cargoair.sms.report.repository.ReportDisposalRepository;
import com.cargoair.sms.report.repository.ReportRepository;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.rectification.repository.RectificationTaskRepository;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.support.application.AttachmentQueryService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityManager;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ReportQueryService {

    private final ReportRepository reportRepository;
    private final ReportDisposalRepository reportDisposalRepository;
    private final RectificationTaskRepository rectificationTaskRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;
    private final ReportTransitionPolicy reportTransitionPolicy;
    private final AttachmentQueryService attachmentQueryService;
    private final EntityManager entityManager;

    public ReportQueryService(ReportRepository reportRepository,
                              ReportDisposalRepository reportDisposalRepository,
                              RectificationTaskRepository rectificationTaskRepository,
                              UserRepository userRepository,
                              ObjectMapper objectMapper,
                              ReportTransitionPolicy reportTransitionPolicy,
                              AttachmentQueryService attachmentQueryService,
                              EntityManager entityManager) {
        this.reportRepository = reportRepository;
        this.reportDisposalRepository = reportDisposalRepository;
        this.rectificationTaskRepository = rectificationTaskRepository;
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
        this.reportTransitionPolicy = reportTransitionPolicy;
        this.attachmentQueryService = attachmentQueryService;
        this.entityManager = entityManager;
    }

    public List<Map<String, Object>> list(String status, String type, String username, boolean onlyMine) {
        return list(status, type, username, onlyMine, false);
    }

    public List<Map<String, Object>> list(String status, String type, String username, boolean onlyMine, boolean anonymizeNonOwned) {
        Long submitterId = null;
        if (onlyMine || anonymizeNonOwned) {
            submitterId = userRepository.findByUsername(username).map(UserEntity::getId).orElse(null);
            if (submitterId == null && onlyMine) {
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
        Map<Long, UserEntity> userMap = loadReportUserMap(reports);
        Long currentUserId = submitterId;
        return reports.stream().map(report -> toListView(report, userMap, anonymizeNonOwned && !isOwnedBy(report, currentUserId))).toList();
    }

    public Map<String, Object> detail(String reportNo) {
        return buildDetail(load(reportNo));
    }

    public Map<String, Object> detailForViewer(String reportNo, String username, boolean canViewSubmitterIdentity) {
        ReportEntity report = load(reportNo);
        Long userId = userRepository.findByUsername(username).map(UserEntity::getId).orElse(null);
        return buildDetail(report, !canViewSubmitterIdentity && !isOwnedBy(report, userId));
    }

    public Map<String, Object> detailForReporter(String reportNo, String username) {
        ReportEntity report = load(reportNo);
        Long userId = userRepository.findByUsername(username).map(UserEntity::getId).orElse(null);
        if (userId == null || report.getSubmitterId() == null || !report.getSubmitterId().equals(userId)) {
            throw new AccessDeniedException("当前用户无权查看该报告");
        }
        return buildDetail(report);
    }

    public Map<String, Object> detailForVoluntaryViewer(String reportNo, String username) {
        ReportEntity report = load(reportNo);
        Long userId = userRepository.findByUsername(username).map(UserEntity::getId).orElse(null);
        if (isOwnedBy(report, userId)) {
            return buildDetail(report);
        }
        if (report.getReportType() != ReportType.VOLUNTARY) {
            throw new AccessDeniedException("当前用户无权查看该报告");
        }
        return buildDetail(report, !isOwnedBy(report, userId));
    }

    private ReportEntity load(String reportNo) {
        return reportRepository.findByReportNo(reportNo).orElseThrow();
    }

    private Map<String, Object> buildDetail(ReportEntity report) {
        return buildDetail(report, false);
    }

    private Map<String, Object> buildDetail(ReportEntity report, boolean anonymizeSubmitter) {
        RectificationTaskEntity task = rectificationTaskRepository
                .findBySourceTypeAndSourceNoAndDeletedFlag("REPORT", report.getReportNo(), 0)
                .orElse(null);
        List<ReportDisposalEntity> disposals = reportDisposalRepository.findByReportIdOrderByCreatedAtAsc(report.getId());
        Map<Long, UserEntity> userMap = loadDetailUserMap(report, disposals);
        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("reportNo", report.getReportNo());
        detail.put("status", report.getReportStatus());
        detail.put("type", report.getReportType());
        detail.put("title", report.getTitle());
        detail.put("description", report.getDescription());
        detail.put("occurrenceTime", report.getOccurrenceTime());
        detail.put("occurrenceLocation", report.getOccurrenceLocation() == null ? "" : report.getOccurrenceLocation());
        detail.put("flightNo", report.getFlightNo() == null ? "" : report.getFlightNo());
        detail.put("aircraftNo", report.getAircraftNo() == null ? "" : report.getAircraftNo());
        detail.put("cargoType", report.getCargoType() == null ? "" : report.getCargoType());
        detail.put("dangerousGoodsClass", report.getDangerousGoodsClass() == null ? "" : report.getDangerousGoodsClass());
        detail.put("reportMeta", parseReportMeta(report.getReportMeta()));
        detail.put("currentStage", resolveCurrentStage(report, task));
        detail.put("currentOrgId", report.getCurrentOrgId() == null ? "" : report.getCurrentOrgId());
        detail.put("currentAssigneeId", report.getCurrentAssigneeId() == null ? "" : report.getCurrentAssigneeId());
        detail.put("currentAssigneeName", displayName(userMap, report.getCurrentAssigneeId()));
        detail.put("departmentContactId", report.getDepartmentContactId() == null ? "" : report.getDepartmentContactId());
        detail.put("departmentContactName", displayName(userMap, report.getDepartmentContactId()));
        detail.put("departmentApproverId", report.getDepartmentApproverId() == null ? "" : report.getDepartmentApproverId());
        detail.put("departmentApproverName", displayName(userMap, report.getDepartmentApproverId()));
        detail.put("latestCauseAnalysis", task == null || task.getCauseAnalysis() == null ? "" : task.getCauseAnalysis());
        detail.put("latestPlanSummary", task == null || task.getPlanContent() == null ? "" : task.getPlanContent());
        detail.put("latestPlanDueDate", task == null ? null : task.getPlanDueDate());
        detail.put("rectificationTaskNo", task == null ? "" : task.getTaskNo());
        Map<String, List<Map<String, Object>>> attachmentsByActionNo = attachmentQueryService
                .list("REPORT", report.getReportNo(), null)
                .stream()
                .filter(row -> row.get("actionNo") != null && !String.valueOf(row.get("actionNo")).isBlank())
                .collect(Collectors.groupingBy(row -> String.valueOf(row.get("actionNo")), LinkedHashMap::new, Collectors.toList()));
        detail.put("submitterIdentityVisible", !anonymizeSubmitter);
        detail.put("timeline", disposals.stream()
                .map(item -> toTimelineRow(item, report, attachmentsByActionNo, userMap, anonymizeSubmitter))
                .toList());
        detail.put("allowedTransitions", reportTransitionPolicy.allowedTransitions(report.getReportStatus()));
        detail.put("allowedNextFlows", List.copyOf(reportTransitionPolicy.allowedNextFlows(report.getReportStatus())));
        return detail;
    }

    private Map<String, Object> toListView(ReportEntity report, Map<Long, UserEntity> userMap) {
        return toListView(report, userMap, false);
    }

    private Map<String, Object> toListView(ReportEntity report, Map<Long, UserEntity> userMap, boolean anonymizeSubmitter) {
        RectificationTaskEntity task = rectificationTaskRepository
                .findBySourceTypeAndSourceNoAndDeletedFlag("REPORT", report.getReportNo(), 0)
                .orElse(null);
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("reportNo", report.getReportNo());
        row.put("title", report.getTitle());
        row.put("type", report.getReportType());
        row.put("status", report.getReportStatus());
        row.put("currentStage", resolveCurrentStage(report, task));
        row.put("latestPlanDueDate", task == null ? null : task.getPlanDueDate());
        row.put("source", report.getSubmitChannel());
        row.put("submitterId", anonymizeSubmitter || report.getSubmitterId() == null ? "" : report.getSubmitterId());
        row.put("submitterName", anonymizeSubmitter ? "" : displayName(userMap, report.getSubmitterId()));
        row.put("submitterIdentityVisible", !anonymizeSubmitter);
        row.put("currentAssigneeId", report.getCurrentAssigneeId() == null ? "" : report.getCurrentAssigneeId());
        row.put("currentAssigneeName", displayName(userMap, report.getCurrentAssigneeId()));
        row.put("departmentContactId", report.getDepartmentContactId() == null ? "" : report.getDepartmentContactId());
        row.put("departmentContactName", displayName(userMap, report.getDepartmentContactId()));
        row.put("departmentApproverId", report.getDepartmentApproverId() == null ? "" : report.getDepartmentApproverId());
        row.put("departmentApproverName", displayName(userMap, report.getDepartmentApproverId()));
        row.put("createdAt", report.getCreatedAt());
        return row;
    }

    private Map<String, Object> toTimelineRow(ReportDisposalEntity item,
                                              ReportEntity report,
                                              Map<String, List<Map<String, Object>>> attachmentsByActionNo,
                                              Map<Long, UserEntity> userMap,
                                              boolean anonymizeSubmitter) {
        Map<String, Object> row = new LinkedHashMap<>();
        String actionNo = "RD-" + disposalId(item);
        boolean submitAction = "SUBMIT".equals(item.getActionCode());
        boolean hideSubmitter = anonymizeSubmitter && submitAction && Objects.equals(item.getOperatorId(), report.getSubmitterId());
        row.put("actionNo", actionNo);
        row.put("actionCode", item.getActionCode());
        row.put("actionResult", item.getActionResult());
        row.put("fromStatus", item.getFromStatus());
        row.put("toStatus", item.getToStatus());
        row.put("operatorId", hideSubmitter ? "" : item.getOperatorId());
        row.put("targetOrgId", item.getTargetOrgId());
        row.put("targetUserId", item.getTargetUserId());
        row.put("comment", item.getActionComment());
        row.put("createdAt", item.getCreatedAt());
        row.put("operatorName", hideSubmitter ? "" : displayName(userMap, item.getOperatorId()));
        row.put("targetUserName", displayName(userMap, item.getTargetUserId()));
        List<Map<String, Object>> rowAttachments = attachmentsByActionNo.getOrDefault(actionNo, List.of());
        if (submitAction && report.getReportNo() != null && !report.getReportNo().isBlank()) {
            rowAttachments = attachmentsByActionNo.getOrDefault(report.getReportNo(), rowAttachments);
        }
        if (hideSubmitter) {
            rowAttachments = rowAttachments.stream().map(this::anonymizeAttachmentUploader).toList();
        }
        row.put("attachments", rowAttachments);
        return row;
    }

    private Map<String, Object> anonymizeAttachmentUploader(Map<String, Object> attachment) {
        Map<String, Object> row = new LinkedHashMap<>(attachment);
        row.put("uploadedBy", "");
        row.put("uploadedByName", "");
        return row;
    }

    private boolean isOwnedBy(ReportEntity report, Long userId) {
        return userId != null && report.getSubmitterId() != null && report.getSubmitterId().equals(userId);
    }

    private Map<Long, UserEntity> loadReportUserMap(List<ReportEntity> reports) {
        Set<Long> userIds = new HashSet<>();
        reports.forEach(report -> {
            addUserId(userIds, report.getSubmitterId());
            addUserId(userIds, report.getCurrentAssigneeId());
            addUserId(userIds, report.getDepartmentContactId());
            addUserId(userIds, report.getDepartmentApproverId());
        });
        return loadUserMap(userIds);
    }

    private Map<Long, UserEntity> loadDetailUserMap(ReportEntity report, List<ReportDisposalEntity> disposals) {
        Set<Long> userIds = new HashSet<>();
        addUserId(userIds, report.getSubmitterId());
        addUserId(userIds, report.getCurrentAssigneeId());
        addUserId(userIds, report.getDepartmentContactId());
        addUserId(userIds, report.getDepartmentApproverId());
        disposals.forEach(item -> {
            addUserId(userIds, item.getOperatorId());
            addUserId(userIds, item.getTargetUserId());
        });
        return loadUserMap(userIds);
    }

    private Map<Long, UserEntity> loadUserMap(Set<Long> userIds) {
        if (userIds.isEmpty()) {
            return Map.of();
        }
        return userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(UserEntity::getId, Function.identity(), (left, right) -> left));
    }

    private void addUserId(Set<Long> userIds, Long userId) {
        if (userId != null) {
            userIds.add(userId);
        }
    }

    private String displayName(Map<Long, UserEntity> userMap, Long userId) {
        if (userId == null) {
            return "";
        }
        UserEntity user = userMap.get(userId);
        if (user == null) {
            return "";
        }
        return List.of(user.getDisplayName(), user.getUsername()).stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .findFirst()
                .orElse("");
    }

    private Long disposalId(ReportDisposalEntity disposal) {
        return (Long) entityManager.getEntityManagerFactory()
                .getPersistenceUnitUtil()
                .getIdentifier(disposal);
    }

    private String resolveCurrentStage(ReportEntity report, RectificationTaskEntity task) {
        if (task != null && task.getTaskStatus() != null && !task.getTaskStatus().isBlank()) {
            return task.getTaskStatus();
        }
        return report.getReportStatus().name();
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
}

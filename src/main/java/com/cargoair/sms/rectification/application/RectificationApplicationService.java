package com.cargoair.sms.rectification.application;

import com.cargoair.sms.report.application.ReportApplicationService;
import com.cargoair.sms.report.domain.ReportEntity;
import com.cargoair.sms.rectification.api.RectificationController;
import com.cargoair.sms.rectification.domain.RectificationFeedbackEntity;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.rectification.domain.RectificationVerifyEntity;
import com.cargoair.sms.rectification.repository.RectificationFeedbackRepository;
import com.cargoair.sms.rectification.repository.RectificationTaskRepository;
import com.cargoair.sms.rectification.repository.RectificationVerifyRepository;
import com.cargoair.sms.report.repository.ReportRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class RectificationApplicationService {

    private final RectificationTaskRepository taskRepository;
    private final RectificationFeedbackRepository feedbackRepository;
    private final RectificationVerifyRepository verifyRepository;
    private final ReportApplicationService reportApplicationService;
    private final ReportRepository reportRepository;

    public RectificationApplicationService(RectificationTaskRepository taskRepository,
                                           RectificationFeedbackRepository feedbackRepository,
                                           RectificationVerifyRepository verifyRepository,
                                           ReportApplicationService reportApplicationService,
                                           ReportRepository reportRepository) {
        this.taskRepository = taskRepository;
        this.feedbackRepository = feedbackRepository;
        this.verifyRepository = verifyRepository;
        this.reportApplicationService = reportApplicationService;
        this.reportRepository = reportRepository;
    }

    public List<Map<String, Object>> list(String status) {
        List<RectificationTaskEntity> tasks = (status == null || status.isBlank())
                ? taskRepository.findByDeletedFlagOrderByCreatedAtDesc(0)
                : taskRepository.findByDeletedFlagAndTaskStatusOrderByCreatedAtDesc(0, status);
        Map<String, ReportEntity> reportMap = loadReportMap(tasks);
        return tasks.stream()
                .map(task -> {
                    ReportEntity report = reportMap.get(task.getSourceNo());
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("taskNo", task.getTaskNo());
                    row.put("sourceNo", task.getSourceNo());
                    row.put("reportTitle", report == null ? "" : report.getTitle());
                    row.put("reportType", report == null || report.getReportType() == null ? "" : report.getReportType());
                    row.put("status", task.getTaskStatus());
                    row.put("currentStage", task.getTaskStatus());
                    row.put("assignee", task.getAssigneeId() == null ? "" : String.valueOf(task.getAssigneeId()));
                    row.put("departmentContactId", task.getDepartmentContactId() == null ? "" : task.getDepartmentContactId());
                    row.put("departmentApproverId", task.getDepartmentApproverId() == null ? "" : task.getDepartmentApproverId());
                    row.put("assigneeId", task.getAssigneeId() == null ? "" : task.getAssigneeId());
                    row.put("dueDate", task.getDueDate());
                    row.put("createdAt", task.getCreatedAt());
                    return row;
                })
                .toList();
    }

    public Map<String, Object> detail(String taskNo) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        ReportEntity report = reportRepository.findByReportNo(task.getSourceNo()).orElse(null);
        List<Map<String, Object>> feedbackHistory = feedbackRepository.findByTaskIdOrderBySubmittedAtAsc(task.getId()).stream()
                .map(feedback -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("feedbackNo", feedback.getFeedbackNo());
                    row.put("feedbackType", feedback.getFeedbackType());
                    row.put("result", feedback.getFeedbackResult());
                    row.put("fromStatus", feedback.getFromStatus());
                    row.put("toStatus", feedback.getToStatus());
                    row.put("submittedBy", feedback.getFeedbackUserId());
                    row.put("submittedAt", feedback.getSubmittedAt());
                    row.put("evidenceKey", feedback.getEvidenceKey() == null ? "" : feedback.getEvidenceKey());
                    return row;
                })
                .toList();
        List<Map<String, Object>> approvalHistory = verifyRepository.findByTaskIdOrderByVerifiedAtAsc(task.getId()).stream()
                .map(verify -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("approvalStage", verify.getApprovalStage());
                    row.put("result", verify.getVerifyResult());
                    row.put("comment", verify.getVerifyComment());
                    row.put("fromStatus", verify.getFromStatus());
                    row.put("toStatus", verify.getToStatus());
                    row.put("operatorId", verify.getVerifierId());
                    row.put("createdAt", verify.getVerifiedAt());
                    return row;
                })
                .toList();
        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("taskNo", task.getTaskNo());
        detail.put("sourceNo", task.getSourceNo());
        detail.put("reportTitle", report == null ? "" : report.getTitle());
        detail.put("reportType", report == null || report.getReportType() == null ? "" : report.getReportType());
        detail.put("status", task.getTaskStatus());
        detail.put("currentStage", task.getTaskStatus());
        detail.put("departmentContactId", task.getDepartmentContactId() == null ? "" : task.getDepartmentContactId());
        detail.put("departmentApproverId", task.getDepartmentApproverId() == null ? "" : task.getDepartmentApproverId());
        detail.put("assigneeId", task.getAssigneeId() == null ? "" : task.getAssigneeId());
        detail.put("planContent", task.getPlanContent() == null ? "" : task.getPlanContent());
        detail.put("planDueDate", task.getPlanDueDate());
        detail.put("completionSummary", task.getCompletionSummary() == null ? "" : task.getCompletionSummary());
        detail.put("allowedTransitions", allowedTransitions(task.getTaskStatus()));
        detail.put("feedbackHistory", feedbackHistory);
        detail.put("approvalHistory", approvalHistory);
        return detail;
    }

    private Map<String, ReportEntity> loadReportMap(List<RectificationTaskEntity> tasks) {
        List<String> reportNos = tasks.stream()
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

    @Transactional
    public Map<String, Object> create(String reportNo, RectificationController.CreateRectificationTaskRequest request) {
        RectificationTaskEntity task = taskRepository.findBySourceTypeAndSourceNoAndDeletedFlag("REPORT", reportNo, 0)
                .orElseGet(() -> {
                    RectificationTaskEntity entity = new RectificationTaskEntity();
                    entity.setTaskNo(nextTaskNo());
                    entity.setSourceType("REPORT");
                    entity.setSourceNo(reportNo);
                    entity.setTaskStatus("IMPLEMENTING");
                    entity.setResponsibleOrgId(3L);
                    entity.setAssigneeId(parseLong(request.assignee()));
                    entity.setDueDate(parseDateTime(request.dueDate()));
                    entity.setMeasure(request.measure());
                    return taskRepository.save(entity);
                });
        return Map.of(
                "taskNo", task.getTaskNo(),
                "reportNo", reportNo,
                "assignee", request.assignee(),
                "dueDate", request.dueDate()
        );
    }

    @Transactional
    public Map<String, Object> accept(String taskNo, RectificationController.AcceptRequest request) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        requireTaskStatus(task, "PENDING_ACCEPT");
        String before = task.getTaskStatus();
        task.setTaskStatus("PENDING_INTERNAL_ASSIGN");
        taskRepository.save(task);
        if ("REPORT".equals(task.getSourceType())) {
            reportApplicationService.markDepartmentAccepted(task.getSourceNo(), parseLong(request.operatorId()), request.comment());
        }
        return Map.of(
                "taskNo", taskNo,
                "fromStatus", before,
                "nextStatus", task.getTaskStatus()
        );
    }

    @Transactional
    public Map<String, Object> submitPlan(String taskNo, RectificationController.PlanRequest request) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        requireTaskStatus(task, "PENDING_PLAN_SUBMIT");
        RectificationFeedbackEntity feedback = new RectificationFeedbackEntity();
        feedback.setTaskId(task.getId());
        feedback.setFeedbackNo(nextFeedbackNo());
        feedback.setFeedbackType("PLAN");
        feedback.setFeedbackResult(request.planContent());
        feedback.setEvidenceKey(request.evidenceKey());
        feedback.setFromStatus(task.getTaskStatus());
        feedback.setToStatus("PENDING_PLAN_APPROVAL");
        feedback.setFeedbackUserId(parseLong(request.submittedBy()));
        feedbackRepository.save(feedback);
        task.setPlanContent(request.planContent());
        task.setPlanDueDate(parseDateTime(request.planDueDate()));
        task.setPlanSubmittedBy(parseLong(request.submittedBy()));
        task.setTaskStatus("PENDING_PLAN_APPROVAL");
        taskRepository.save(task);
        if ("REPORT".equals(task.getSourceType())) {
            reportApplicationService.markPlanSubmitted(task.getSourceNo(), parseLong(request.submittedBy()), "整改计划：" + feedback.getFeedbackNo());
        }
        return Map.of(
                "taskNo", taskNo,
                "result", request.planContent(),
                "submittedBy", request.submittedBy(),
                "nextStatus", task.getTaskStatus()
        );
    }

    @Transactional
    public Map<String, Object> approvePlan(String taskNo, RectificationController.ApprovalRequest request) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        requireTaskStatus(task, "PENDING_PLAN_APPROVAL");
        RectificationVerifyEntity verify = new RectificationVerifyEntity();
        verify.setTaskId(task.getId());
        verify.setApprovalStage("PLAN");
        verify.setVerifyResult(request.approved() ? "APPROVED" : "REJECTED");
        verify.setVerifyComment(request.comment());
        verify.setVerifierId(parseLong(request.approver()));
        verify.setFromStatus(task.getTaskStatus());
        verify.setToStatus(request.approved() ? "IMPLEMENTING" : "PENDING_PLAN_SUBMIT");
        verifyRepository.save(verify);
        task.setTaskStatus(request.approved() ? "IMPLEMENTING" : "PENDING_PLAN_SUBMIT");
        task.setLastRejectedStage(request.approved() ? null : "PLAN");
        taskRepository.save(task);
        if ("REPORT".equals(task.getSourceType())) {
            reportApplicationService.markPlanApproved(task.getSourceNo(), parseLong(request.approver()), request.approved(), request.comment());
        }
        return Map.of(
                "taskNo", taskNo,
                "approved", request.approved(),
                "nextStatus", task.getTaskStatus()
        );
    }

    @Transactional
    public Map<String, Object> submitResult(String taskNo, RectificationController.ResultRequest request) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        if (!List.of("IMPLEMENTING", "REJECTED_TO_IMPLEMENT", "RECTIFYING").contains(task.getTaskStatus())) {
            throw new IllegalStateException("整改任务 " + task.getTaskNo() + " 当前不允许提交整改结果，状态为 " + task.getTaskStatus());
        }
        RectificationFeedbackEntity feedback = new RectificationFeedbackEntity();
        feedback.setTaskId(task.getId());
        feedback.setFeedbackNo(nextFeedbackNo());
        feedback.setFeedbackType("RESULT");
        feedback.setFeedbackResult(request.result());
        feedback.setEvidenceKey(request.evidenceKey());
        feedback.setFromStatus(task.getTaskStatus());
        feedback.setToStatus("PENDING_COMPLETION_APPROVAL");
        feedback.setFeedbackUserId(parseLong(request.submittedBy()));
        feedbackRepository.save(feedback);
        task.setCompletionSummary(request.result());
        task.setResultSubmittedBy(parseLong(request.submittedBy()));
        task.setTaskStatus("PENDING_COMPLETION_APPROVAL");
        taskRepository.save(task);
        if ("REPORT".equals(task.getSourceType())) {
            reportApplicationService.markResultSubmitted(task.getSourceNo(), parseLong(request.submittedBy()), "整改结果：" + feedback.getFeedbackNo());
        }
        return Map.of(
                "taskNo", taskNo,
                "result", request.result(),
                "submittedBy", request.submittedBy(),
                "nextStatus", task.getTaskStatus()
        );
    }

    @Transactional
    public Map<String, Object> approveCompletion(String taskNo, RectificationController.ApprovalRequest request) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        requireTaskStatus(task, "PENDING_COMPLETION_APPROVAL");
        RectificationVerifyEntity verify = new RectificationVerifyEntity();
        verify.setTaskId(task.getId());
        verify.setApprovalStage("COMPLETION");
        verify.setVerifyResult(request.approved() ? "APPROVED" : "REJECTED");
        verify.setVerifyComment(request.comment());
        verify.setVerifierId(parseLong(request.approver()));
        verify.setFromStatus(task.getTaskStatus());
        verify.setToStatus(request.approved() ? "PENDING_VERIFICATION" : "IMPLEMENTING");
        verifyRepository.save(verify);
        task.setTaskStatus(request.approved() ? "PENDING_VERIFICATION" : "IMPLEMENTING");
        task.setLastRejectedStage(request.approved() ? null : "COMPLETION");
        taskRepository.save(task);
        if ("REPORT".equals(task.getSourceType())) {
            reportApplicationService.markCompletionApproved(task.getSourceNo(), parseLong(request.approver()), request.approved(), request.comment());
        }
        return Map.of(
                "taskNo", taskNo,
                "approved", request.approved(),
                "nextStatus", task.getTaskStatus()
        );
    }

    @Transactional
    public Map<String, Object> verify(String taskNo, RectificationController.VerifyRequest request) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        requireTaskStatus(task, "PENDING_VERIFICATION");
        RectificationVerifyEntity verify = new RectificationVerifyEntity();
        verify.setTaskId(task.getId());
        verify.setApprovalStage("SAFETY");
        verify.setVerifyResult(request.passed() ? "PASSED" : "REJECTED");
        verify.setVerifyComment(request.comment());
        verify.setVerifierId(parseLong(request.verifier()));
        verify.setFromStatus(task.getTaskStatus());
        verify.setToStatus(request.passed() ? "CLOSED" : "REJECTED_TO_IMPLEMENT");
        verifyRepository.save(verify);
        task.setTaskStatus(request.passed() ? "CLOSED" : "REJECTED_TO_IMPLEMENT");
        task.setLastRejectedStage(request.passed() ? null : "SAFETY");
        task.setVerifiedFlag(request.passed() ? 1 : 0);
        taskRepository.save(task);
        if ("REPORT".equals(task.getSourceType())) {
            reportApplicationService.markVerified(task.getSourceNo(), parseLong(request.verifier()), request.passed(), request.comment());
        }
        return Map.of(
                "taskNo", taskNo,
                "passed", request.passed(),
                "verifier", request.verifier()
        );
    }

    private List<String> allowedTransitions(String status) {
        return switch (status) {
            case "PENDING_ACCEPT" -> List.of("DEPT_ACCEPT");
            case "PENDING_INTERNAL_ASSIGN" -> List.of("INTERNAL_ASSIGN");
            case "PENDING_PLAN_SUBMIT" -> List.of("SUBMIT_PLAN");
            case "PENDING_PLAN_APPROVAL" -> List.of("APPROVE_PLAN", "REJECT_PLAN");
            case "IMPLEMENTING", "REJECTED_TO_IMPLEMENT", "RECTIFYING" -> List.of("SUBMIT_RESULT");
            case "PENDING_COMPLETION_APPROVAL" -> List.of("APPROVE_COMPLETION", "REJECT_COMPLETION");
            case "PENDING_VERIFICATION" -> List.of("VERIFY_PASS", "VERIFY_REJECT");
            default -> List.of();
        };
    }

    private String nextTaskNo() {
        long next = taskRepository.count() + 1;
        return "RT-" + OffsetDateTime.now().getYear() + String.format("%02d", OffsetDateTime.now().getMonthValue()) + "-" + String.format("%04d", next);
    }

    private String nextFeedbackNo() {
        long next = feedbackRepository.count() + 1;
        return "RF-" + OffsetDateTime.now().getYear() + String.format("%02d", OffsetDateTime.now().getMonthValue()) + "-" + String.format("%04d", next);
    }

    private Long parseLong(String value) {
        try {
            return Long.parseLong(value);
        } catch (NumberFormatException ex) {
            return 10001L;
        }
    }

    private LocalDateTime parseDateTime(String value) {
        try {
            return OffsetDateTime.parse(value).toLocalDateTime();
        } catch (DateTimeParseException ex) {
            return LocalDateTime.now().plusDays(3);
        }
    }

    private void requireTaskStatus(RectificationTaskEntity task, String expected) {
        if (!expected.equals(task.getTaskStatus())) {
            throw new IllegalStateException("整改任务 " + task.getTaskNo() + " 的状态必须为 " + expected + "，当前为 " + task.getTaskStatus());
        }
    }
}

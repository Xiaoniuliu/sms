package com.cargoair.sms.rectification.api;

import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.rectification.application.RectificationAcceptCommand;
import com.cargoair.sms.rectification.application.RectificationApprovalCommand;
import com.cargoair.sms.rectification.application.RectificationInternalAssignCommand;
import com.cargoair.sms.rectification.application.RectificationIssueCreateCommand;
import com.cargoair.sms.rectification.application.RectificationApplicationService;
import com.cargoair.sms.rectification.application.RectificationCreateCommand;
import com.cargoair.sms.rectification.application.RectificationPlanCommand;
import com.cargoair.sms.rectification.application.RectificationJudgmentCommand;
import com.cargoair.sms.rectification.application.RectificationResultCommand;
import com.cargoair.sms.rectification.application.RectificationSafetyAuditorAssignmentCommand;
import com.cargoair.sms.rectification.application.RectificationSourceCreateCommand;
import com.cargoair.sms.rectification.application.RectificationVerifyCommand;
import com.cargoair.sms.shared.api.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/rectifications")
public class RectificationController {

    private static final String RECTIFICATION_TASK_VIEW = "sms:rectification-task:view";
    private static final String DEPARTMENT_WORKBENCH_VIEW = "sms:department-workbench:view";
    private static final String SAFETY_VERIFICATION_VIEW = "sms:safety-verification:view";
    private static final String DEPARTMENT_WORKBENCH_ACCEPT = "sms:rectification:accept";
    private static final String DEPARTMENT_WORKBENCH_ACCEPT_LEGACY = "sms:department-workbench:accept";
    private static final String DEPARTMENT_WORKBENCH_INTERNAL_ASSIGN = "sms:rectification:internal-dispatch";
    private static final String DEPARTMENT_WORKBENCH_INTERNAL_ASSIGN_LEGACY = "sms:department-workbench:internal-assign";
    private static final String RECTIFICATION_TASK_SUBMIT_PLAN = "sms:rectification:submit-plan";
    private static final String RECTIFICATION_TASK_SUBMIT_PLAN_LEGACY = "sms:rectification-task:submit-plan";
    private static final String DEPARTMENT_WORKBENCH_APPROVE_PLAN = "sms:rectification:approve-plan";
    private static final String DEPARTMENT_WORKBENCH_APPROVE_PLAN_LEGACY = "sms:department-workbench:approve-plan";
    private static final String RECTIFICATION_SAFETY_OFFICE_APPROVE_PLAN = "sms:rectification:safety-office-approve-plan";
    private static final String RECTIFICATION_TASK_SUBMIT_RESULT = "sms:rectification:submit-result";
    private static final String RECTIFICATION_TASK_SUBMIT_RESULT_LEGACY = "sms:rectification-task:submit-result";
    private static final String DEPARTMENT_WORKBENCH_APPROVE_COMPLETION = "sms:rectification:approve-completion";
    private static final String DEPARTMENT_WORKBENCH_APPROVE_COMPLETION_LEGACY = "sms:department-workbench:approve-completion";
    private static final String RECTIFICATION_SYSTEM_JUDGE = "sms:rectification:system-judge";
    private static final String RECTIFICATION_SYSTEM_OWNER_APPROVE = "sms:rectification:system-owner-approve";
    private static final String RECTIFICATION_ASSIGN_AUDITOR = "sms:rectification:assign-auditor";
    private static final String RECTIFICATION_AUDITOR_CERTIFY = "sms:rectification:auditor-certify";
    private static final String RECTIFICATION_OFFICE_LEADER_FINAL_APPROVE = "sms:rectification:office-leader-final-approve";
    private static final String RECTIFICATION_SYSTEM_OWNER_CLOSE_APPROVE = "sms:rectification:system-owner-close-approve";
    private static final String REPORT_CENTER_ASSIGN_DEPARTMENT = "sms:report-center:assign-department";
    private static final String RECTIFICATION_CREATE_SOURCE = "sms:rectification:create-source";
    private static final String RECTIFICATION_ISSUE_VIEW = "sms:rectification-issue:view";
    private static final String RECTIFICATION_ISSUE_EDIT = "sms:rectification-issue:edit";

    private final RectificationApplicationService rectificationApplicationService;
    private final AccessControlService accessControlService;

    public RectificationController(RectificationApplicationService rectificationApplicationService,
                                   AccessControlService accessControlService) {
        this.rectificationApplicationService = rectificationApplicationService;
        this.accessControlService = accessControlService;
    }

    @GetMapping
    public ApiResponse<List<Map<String, Object>>> list(@RequestParam(required = false) String status,
                                                       HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        accessControlService.requireAnyPermission(
                username,
                RECTIFICATION_TASK_VIEW,
                DEPARTMENT_WORKBENCH_VIEW,
                SAFETY_VERIFICATION_VIEW
        );
        List<Map<String, Object>> rows = rectificationApplicationService.list(status);
        if (!accessControlService.hasPermission(username, RECTIFICATION_TASK_VIEW)) {
            Long currentUserId = accessControlService.resolveUserId(username);
            boolean hasDepartmentWorkbenchView = accessControlService.hasPermission(username, DEPARTMENT_WORKBENCH_VIEW);
            boolean hasSafetyVerificationView = accessControlService.hasPermission(username, SAFETY_VERIFICATION_VIEW);
            rows = rows.stream()
                    .filter(row -> rectificationApplicationService.canAccessTaskAttachment(
                            String.valueOf(row.get("taskNo")),
                            currentUserId,
                            hasDepartmentWorkbenchView,
                            hasSafetyVerificationView))
                    .toList();
        }
        return ApiResponse.success(rows);
    }

    @GetMapping("/{taskNo}")
    public ApiResponse<Map<String, Object>> detail(@PathVariable String taskNo,
                                                   HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        accessControlService.requireAnyPermission(
                username,
                RECTIFICATION_TASK_VIEW,
                DEPARTMENT_WORKBENCH_VIEW,
                SAFETY_VERIFICATION_VIEW
        );
        Map<String, Object> detail = rectificationApplicationService.detail(taskNo);
        Long currentUserId = accessControlService.resolveUserId(username);
        boolean hasDepartmentWorkbenchView = accessControlService.hasPermission(username, DEPARTMENT_WORKBENCH_VIEW);
        boolean hasSafetyVerificationView = accessControlService.hasPermission(username, SAFETY_VERIFICATION_VIEW);
        if (!accessControlService.hasPermission(username, RECTIFICATION_TASK_VIEW)
                && !rectificationApplicationService.canAccessTaskAttachment(taskNo, currentUserId, hasDepartmentWorkbenchView, hasSafetyVerificationView)) {
            throw new AccessDeniedException("无权查看该整改任务");
        }
        return ApiResponse.success(detail);
    }

    @GetMapping("/{taskNo}/assignee-candidates")
    public ApiResponse<List<Map<String, Object>>> assigneeCandidates(@PathVariable String taskNo,
                                                                     HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        accessControlService.requirePermission(username, DEPARTMENT_WORKBENCH_INTERNAL_ASSIGN);
        Long currentUserId = accessControlService.resolveUserId(username);
        return ApiResponse.success(rectificationApplicationService.internalAssignCandidates(taskNo, currentUserId));
    }

    @GetMapping("/{taskNo}/safety-auditor-candidates")
    public ApiResponse<List<Map<String, Object>>> safetyAuditorCandidates(@PathVariable String taskNo,
                                                                          HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        accessControlService.requirePermission(username, RECTIFICATION_ASSIGN_AUDITOR);
        return ApiResponse.success(rectificationApplicationService.safetyAuditorCandidates(taskNo));
    }

    @GetMapping("/issues")
    public ApiResponse<List<Map<String, Object>>> issues(HttpServletRequest request) {
        String username = accessControlService.resolveUsername(request);
        accessControlService.requireAnyPermission(username, RECTIFICATION_ISSUE_VIEW, RECTIFICATION_TASK_VIEW, DEPARTMENT_WORKBENCH_VIEW, SAFETY_VERIFICATION_VIEW);
        return ApiResponse.success(rectificationApplicationService.listIssues());
    }

    @PostMapping("/issues")
    public ApiResponse<Map<String, Object>> createIssue(@Valid @RequestBody RectificationIssueRequest request,
                                                        HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requirePermission(username, RECTIFICATION_ISSUE_EDIT);
        return ApiResponse.success(rectificationApplicationService.createIssue(username, request.toCommand()));
    }

    @PostMapping("/issues/{issueNo}/rectification")
    public ApiResponse<Map<String, Object>> startIssueRectification(@PathVariable String issueNo,
                                                                    @Valid @RequestBody RectificationIssueRequest request,
                                                                    HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requirePermission(username, RECTIFICATION_ISSUE_EDIT);
        return ApiResponse.success(rectificationApplicationService.startIssueRectification(username, issueNo, request.toCommand()));
    }

    // Compatibility wrapper retained for older report-driven flows.
    @Deprecated(since = "2026-05", forRemoval = false)
    @PostMapping("/from-report/{reportNo}")
    public ApiResponse<Map<String, Object>> createTaskCompatibility(@PathVariable String reportNo,
                                                                     @Valid @RequestBody CreateRectificationTaskRequest request,
                                                                     HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requirePermission(username, REPORT_CENTER_ASSIGN_DEPARTMENT);
        return ApiResponse.success(rectificationApplicationService.createFromReportCompatibility(
                reportNo,
                new RectificationCreateCommand(request.assignee(), request.dueDate(), request.measure())
        ));
    }

    @PostMapping("/sources")
    public ApiResponse<Map<String, Object>> createSource(@Valid @RequestBody RectificationSourceCreateRequest request,
                                                         HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requirePermission(username, RECTIFICATION_CREATE_SOURCE);
        if (request.createdBy() != null && !request.createdBy().isBlank() && !username.equals(request.createdBy())) {
            throw new AccessDeniedException("请求创建人与当前登录用户不一致");
        }
        return ApiResponse.success(rectificationApplicationService.createSource(new RectificationSourceCreateCommand(
                request.sourceType(),
                request.sourceNo(),
                request.sourceTitle(),
                request.systemContactUsername(),
                request.officeLeaderUsername(),
                username,
                request.description()
        )));
    }

    @PostMapping("/{taskNo}/accept")
    public ApiResponse<Map<String, Object>> accept(@PathVariable String taskNo,
                                                   @Valid @RequestBody AcceptRequest request,
                                                   HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requireAnyPermission(username, DEPARTMENT_WORKBENCH_ACCEPT, DEPARTMENT_WORKBENCH_ACCEPT_LEGACY);
        requireCurrentActor(username, request.operatorId());
        return ApiResponse.success(rectificationApplicationService.accept(
                taskNo,
                new RectificationAcceptCommand(request.operatorId(), request.accepted(), request.comment(), request.attachmentNos())
        ));
    }

    @PostMapping("/{taskNo}/plan")
    public ApiResponse<Map<String, Object>> submitPlan(@PathVariable String taskNo,
                                                       @Valid @RequestBody PlanRequest request,
                                                       HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requireAnyPermission(username, RECTIFICATION_TASK_SUBMIT_PLAN, RECTIFICATION_TASK_SUBMIT_PLAN_LEGACY);
        requireCurrentActor(username, request.submittedBy());
        return ApiResponse.success(rectificationApplicationService.submitPlan(
                taskNo,
                new RectificationPlanCommand(
                        request.submittedBy(),
                        request.causeAnalysis(),
                        request.planContent(),
                        request.planDueDate(),
                        request.evidenceKey(),
                        request.attachmentNos())
        ));
    }

    @PostMapping("/{taskNo}/internal-assign")
    public ApiResponse<Map<String, Object>> internalAssign(@PathVariable String taskNo,
                                                           @Valid @RequestBody InternalAssignRequest request,
                                                           HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requireAnyPermission(username, DEPARTMENT_WORKBENCH_INTERNAL_ASSIGN, DEPARTMENT_WORKBENCH_INTERNAL_ASSIGN_LEGACY);
        requireCurrentActor(username, request.operatorId());
        return ApiResponse.success(rectificationApplicationService.internalAssign(
                taskNo,
                new RectificationInternalAssignCommand(request.operatorId(), request.assigneeUserId(), request.comment(), request.attachmentNos())
        ));
    }

    @PostMapping("/{taskNo}/plan-approval")
    public ApiResponse<Map<String, Object>> planApproval(@PathVariable String taskNo,
                                                         @Valid @RequestBody ApprovalRequest request,
                                                         HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requireAnyPermission(username, DEPARTMENT_WORKBENCH_APPROVE_PLAN, DEPARTMENT_WORKBENCH_APPROVE_PLAN_LEGACY);
        requireCurrentActor(username, request.approver());
        return ApiResponse.success(rectificationApplicationService.approvePlan(
                taskNo,
                new RectificationApprovalCommand(request.approver(), request.approved(), request.comment(), request.attachmentNos())
        ));
    }

    @PostMapping("/{taskNo}/safety-office-plan-approval")
    public ApiResponse<Map<String, Object>> safetyOfficePlanApproval(@PathVariable String taskNo,
                                                                     @Valid @RequestBody ApprovalRequest request,
                                                                     HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requirePermission(username, RECTIFICATION_SAFETY_OFFICE_APPROVE_PLAN);
        requireCurrentActor(username, request.approver());
        return ApiResponse.success(rectificationApplicationService.approveSafetyOfficePlan(
                taskNo,
                new RectificationApprovalCommand(request.approver(), request.approved(), request.comment(), request.attachmentNos())
        ));
    }

    @PostMapping("/{taskNo}/result")
    public ApiResponse<Map<String, Object>> submitResult(@PathVariable String taskNo,
                                                         @Valid @RequestBody ResultRequest request,
                                                         HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requireAnyPermission(username, RECTIFICATION_TASK_SUBMIT_RESULT, RECTIFICATION_TASK_SUBMIT_RESULT_LEGACY);
        requireCurrentActor(username, request.submittedBy());
        return ApiResponse.success("Rectification result submitted", rectificationApplicationService.submitResult(
                taskNo,
                new RectificationResultCommand(
                        request.submittedBy(),
                        request.result(),
                        request.evidenceKey(),
                        request.attachmentNos())
        ));
    }

    // Compatibility alias retained for older clients; prefer /{taskNo}/result.
    @Deprecated(since = "2026-05", forRemoval = false)
    @PostMapping("/{taskNo}/feedback")
    public ApiResponse<Map<String, Object>> submitFeedbackCompatibility(@PathVariable String taskNo,
                                                                          @Valid @RequestBody FeedbackRequest request,
                                                                          HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requireAnyPermission(username, RECTIFICATION_TASK_SUBMIT_RESULT, RECTIFICATION_TASK_SUBMIT_RESULT_LEGACY);
        requireCurrentActor(username, request.submittedBy());
        return ApiResponse.success("Rectification result submitted", rectificationApplicationService.submitResult(
                taskNo,
                new RectificationResultCommand(
                        request.submittedBy(),
                        request.result(),
                        request.evidenceKey(),
                        request.attachmentNos())
        ));
    }

    @PostMapping("/{taskNo}/completion-approval")
    public ApiResponse<Map<String, Object>> completionApproval(@PathVariable String taskNo,
                                                               @Valid @RequestBody ApprovalRequest request,
                                                               HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requireAnyPermission(username, DEPARTMENT_WORKBENCH_APPROVE_COMPLETION, DEPARTMENT_WORKBENCH_APPROVE_COMPLETION_LEGACY);
        requireCurrentActor(username, request.approver());
        return ApiResponse.success(rectificationApplicationService.approveCompletion(
                taskNo,
                new RectificationApprovalCommand(request.approver(), request.approved(), request.comment(), request.attachmentNos())
        ));
    }

    @PostMapping("/{taskNo}/department-judgment")
    public ApiResponse<Map<String, Object>> departmentJudgment(@PathVariable String taskNo,
                                                               @Valid @RequestBody JudgmentRequest request,
                                                               HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requirePermission(username, RECTIFICATION_SYSTEM_JUDGE);
        requireCurrentActor(username, request.operatorId());
        return ApiResponse.success(rectificationApplicationService.judgeDepartment(
                taskNo,
                new RectificationJudgmentCommand(request.operatorId(), request.passed(), request.comment(), request.attachmentNos())
        ));
    }

    @PostMapping("/{taskNo}/system-owner-approval")
    public ApiResponse<Map<String, Object>> systemOwnerApproval(@PathVariable String taskNo,
                                                                @Valid @RequestBody ApprovalRequest request,
                                                                HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requirePermission(username, RECTIFICATION_SYSTEM_OWNER_APPROVE);
        requireCurrentActor(username, request.approver());
        return ApiResponse.success(rectificationApplicationService.approveSystemOwner(
                taskNo,
                new RectificationApprovalCommand(request.approver(), request.approved(), request.comment(), request.attachmentNos())
        ));
    }

    @PostMapping("/{taskNo}/safety-auditor-assignment")
    public ApiResponse<Map<String, Object>> safetyAuditorAssignment(@PathVariable String taskNo,
                                                                    @Valid @RequestBody SafetyAuditorAssignmentRequest request,
                                                                    HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requirePermission(username, RECTIFICATION_ASSIGN_AUDITOR);
        requireCurrentActor(username, request.operatorId());
        return ApiResponse.success(rectificationApplicationService.assignSafetyAuditor(
                taskNo,
                new RectificationSafetyAuditorAssignmentCommand(request.operatorId(), request.auditorUserId(), request.comment(), request.attachmentNos())
        ));
    }

    @PostMapping("/{taskNo}/verify")
    public ApiResponse<Map<String, Object>> verify(@PathVariable String taskNo,
                                                   @Valid @RequestBody VerifyRequest request,
                                                   HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requirePermission(username, RECTIFICATION_AUDITOR_CERTIFY);
        requireCurrentActor(username, request.verifier());
        return ApiResponse.success("Rectification verification completed", rectificationApplicationService.verify(
                taskNo,
                new RectificationVerifyCommand(request.verifier(), request.passed(), request.comment(), request.attachmentNos())
        ));
    }

    @PostMapping("/{taskNo}/office-leader-final-approval")
    public ApiResponse<Map<String, Object>> officeLeaderFinalApproval(@PathVariable String taskNo,
                                                                      @Valid @RequestBody ApprovalRequest request,
                                                                      HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requirePermission(username, RECTIFICATION_OFFICE_LEADER_FINAL_APPROVE);
        requireCurrentActor(username, request.approver());
        return ApiResponse.success(rectificationApplicationService.approveOfficeLeaderFinal(
                taskNo,
                new RectificationApprovalCommand(request.approver(), request.approved(), request.comment(), request.attachmentNos())
        ));
    }

    @PostMapping("/{taskNo}/system-owner-close-approval")
    public ApiResponse<Map<String, Object>> systemOwnerCloseApproval(@PathVariable String taskNo,
                                                                     @Valid @RequestBody ApprovalRequest request,
                                                                     HttpServletRequest httpRequest) {
        String username = accessControlService.resolveUsername(httpRequest);
        accessControlService.requirePermission(username, RECTIFICATION_SYSTEM_OWNER_CLOSE_APPROVE);
        requireCurrentActor(username, request.approver());
        return ApiResponse.success(rectificationApplicationService.approveSystemOwnerClose(
                taskNo,
                new RectificationApprovalCommand(request.approver(), request.approved(), request.comment(), request.attachmentNos())
        ));
    }

    private void requireCurrentActor(String username, String actorId) {
        Long currentUserId = accessControlService.resolveUserId(username);
        if (!String.valueOf(currentUserId).equals(actorId)) {
            throw new org.springframework.security.access.AccessDeniedException("请求操作者与当前登录用户不一致");
        }
    }

    public record CreateRectificationTaskRequest(@NotBlank String assignee, @NotBlank String dueDate, String measure) {
    }

    public record RectificationSourceCreateRequest(@NotBlank String sourceType,
                                                   @NotBlank String sourceNo,
                                                   String sourceTitle,
                                                   @NotBlank String systemContactUsername,
                                                   @NotBlank String officeLeaderUsername,
                                                   @NotBlank String createdBy,
                                                   String description) {
    }

    public record RectificationIssueRequest(@NotBlank String issueTitle,
                                            String issueDescription,
                                            String sourceType,
                                            String sourceNo,
                                            String systemContactUsername,
                                            String officeLeaderUsername) {
        RectificationIssueCreateCommand toCommand() {
            return new RectificationIssueCreateCommand(issueTitle, issueDescription, sourceType, sourceNo, systemContactUsername, officeLeaderUsername);
        }
    }

    public record AcceptRequest(@NotBlank String operatorId, Boolean accepted, String comment, List<String> attachmentNos) {
    }

    public record PlanRequest(@NotBlank String submittedBy,
                              @NotBlank String causeAnalysis,
                              @NotBlank String planContent,
                              @NotBlank String planDueDate,
                              String evidenceKey,
                              List<String> attachmentNos) {
    }

    public record InternalAssignRequest(@NotBlank String operatorId, @NotBlank String assigneeUserId, String comment, List<String> attachmentNos) {
    }

    public record ApprovalRequest(@NotBlank String approver, boolean approved, String comment, List<String> attachmentNos) {
    }

    public record JudgmentRequest(@NotBlank String operatorId, boolean passed, String comment, List<String> attachmentNos) {
    }

    public record SafetyAuditorAssignmentRequest(@NotBlank String operatorId,
                                                 @NotBlank String auditorUserId,
                                                 String comment,
                                                 List<String> attachmentNos) {
    }

    public record ResultRequest(@NotBlank String submittedBy,
                                @NotBlank String result,
                                String evidenceKey,
                                List<String> attachmentNos) {
    }

    public record FeedbackRequest(@NotBlank String submittedBy,
                                  @NotBlank String result,
                                  String evidenceKey,
                                  List<String> attachmentNos) {
    }

    public record VerifyRequest(@NotBlank String verifier, boolean passed, String comment, List<String> attachmentNos) {
    }
}

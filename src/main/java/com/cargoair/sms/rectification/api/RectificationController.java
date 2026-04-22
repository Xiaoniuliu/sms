package com.cargoair.sms.rectification.api;

import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.rectification.application.RectificationApplicationService;
import com.cargoair.sms.shared.api.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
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
    private static final String DEPARTMENT_WORKBENCH_ACCEPT = "sms:department-workbench:accept";
    private static final String RECTIFICATION_TASK_SUBMIT_PLAN = "sms:rectification-task:submit-plan";
    private static final String DEPARTMENT_WORKBENCH_APPROVE_PLAN = "sms:department-workbench:approve-plan";
    private static final String RECTIFICATION_TASK_SUBMIT_RESULT = "sms:rectification-task:submit-result";
    private static final String DEPARTMENT_WORKBENCH_APPROVE_COMPLETION = "sms:department-workbench:approve-completion";
    private static final String SAFETY_VERIFICATION_VERIFY = "sms:safety-verification:verify";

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
        accessControlService.requireAnyPermission(
                accessControlService.resolveUsername(request),
                RECTIFICATION_TASK_VIEW,
                DEPARTMENT_WORKBENCH_VIEW,
                SAFETY_VERIFICATION_VIEW
        );
        return ApiResponse.success(rectificationApplicationService.list(status));
    }

    @GetMapping("/{taskNo}")
    public ApiResponse<Map<String, Object>> detail(@PathVariable String taskNo,
                                                   HttpServletRequest request) {
        accessControlService.requireAnyPermission(
                accessControlService.resolveUsername(request),
                RECTIFICATION_TASK_VIEW,
                DEPARTMENT_WORKBENCH_VIEW,
                SAFETY_VERIFICATION_VIEW
        );
        return ApiResponse.success(rectificationApplicationService.detail(taskNo));
    }

    @PostMapping("/from-report/{reportNo}")
    public ApiResponse<Map<String, Object>> createTask(@PathVariable String reportNo,
                                                       @Valid @RequestBody CreateRectificationTaskRequest request) {
        return ApiResponse.success("Rectification task placeholder ready", rectificationApplicationService.create(reportNo, request));
    }

    @PostMapping("/{taskNo}/accept")
    public ApiResponse<Map<String, Object>> accept(@PathVariable String taskNo,
                                                   @Valid @RequestBody AcceptRequest request,
                                                   HttpServletRequest httpRequest) {
        accessControlService.requirePermission(accessControlService.resolveUsername(httpRequest), DEPARTMENT_WORKBENCH_ACCEPT);
        return ApiResponse.success(rectificationApplicationService.accept(taskNo, request));
    }

    @PostMapping("/{taskNo}/plan")
    public ApiResponse<Map<String, Object>> submitPlan(@PathVariable String taskNo,
                                                       @Valid @RequestBody PlanRequest request,
                                                       HttpServletRequest httpRequest) {
        accessControlService.requirePermission(accessControlService.resolveUsername(httpRequest), RECTIFICATION_TASK_SUBMIT_PLAN);
        return ApiResponse.success(rectificationApplicationService.submitPlan(taskNo, request));
    }

    @PostMapping("/{taskNo}/plan-approval")
    public ApiResponse<Map<String, Object>> planApproval(@PathVariable String taskNo,
                                                         @Valid @RequestBody ApprovalRequest request,
                                                         HttpServletRequest httpRequest) {
        accessControlService.requirePermission(accessControlService.resolveUsername(httpRequest), DEPARTMENT_WORKBENCH_APPROVE_PLAN);
        return ApiResponse.success(rectificationApplicationService.approvePlan(taskNo, request));
    }

    @PostMapping("/{taskNo}/result")
    public ApiResponse<Map<String, Object>> submitResult(@PathVariable String taskNo,
                                                         @Valid @RequestBody ResultRequest request,
                                                         HttpServletRequest httpRequest) {
        accessControlService.requirePermission(accessControlService.resolveUsername(httpRequest), RECTIFICATION_TASK_SUBMIT_RESULT);
        return ApiResponse.success(rectificationApplicationService.submitResult(taskNo, request));
    }

    @PostMapping("/{taskNo}/feedback")
    public ApiResponse<Map<String, Object>> submitFeedback(@PathVariable String taskNo,
                                                           @Valid @RequestBody FeedbackRequest request,
                                                           HttpServletRequest httpRequest) {
        accessControlService.requirePermission(accessControlService.resolveUsername(httpRequest), RECTIFICATION_TASK_SUBMIT_RESULT);
        return ApiResponse.success("Rectification feedback placeholder ready", rectificationApplicationService.submitResult(taskNo, new ResultRequest(request.submittedBy(), request.result(), request.evidenceKey())));
    }

    @PostMapping("/{taskNo}/completion-approval")
    public ApiResponse<Map<String, Object>> completionApproval(@PathVariable String taskNo,
                                                               @Valid @RequestBody ApprovalRequest request,
                                                               HttpServletRequest httpRequest) {
        accessControlService.requirePermission(accessControlService.resolveUsername(httpRequest), DEPARTMENT_WORKBENCH_APPROVE_COMPLETION);
        return ApiResponse.success(rectificationApplicationService.approveCompletion(taskNo, request));
    }

    @PostMapping("/{taskNo}/verify")
    public ApiResponse<Map<String, Object>> verify(@PathVariable String taskNo,
                                                   @Valid @RequestBody VerifyRequest request,
                                                   HttpServletRequest httpRequest) {
        accessControlService.requirePermission(accessControlService.resolveUsername(httpRequest), SAFETY_VERIFICATION_VERIFY);
        return ApiResponse.success("Rectification verification placeholder ready", rectificationApplicationService.verify(taskNo, request));
    }

    public record CreateRectificationTaskRequest(@NotBlank String assignee, @NotBlank String dueDate, String measure) {
    }

    public record AcceptRequest(@NotBlank String operatorId, String comment) {
    }

    public record PlanRequest(@NotBlank String submittedBy, @NotBlank String planContent, @NotBlank String planDueDate, String evidenceKey) {
    }

    public record ApprovalRequest(@NotBlank String approver, boolean approved, String comment) {
    }

    public record ResultRequest(@NotBlank String submittedBy, @NotBlank String result, String evidenceKey) {
    }

    public record FeedbackRequest(@NotBlank String submittedBy, @NotBlank String result, String evidenceKey) {
    }

    public record VerifyRequest(@NotBlank String verifier, boolean passed, String comment) {
    }
}

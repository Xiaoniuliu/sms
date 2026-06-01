package com.cargoair.sms.rectification.application;

import com.cargoair.sms.rectification.application.command.RectificationAcceptService;
import com.cargoair.sms.rectification.application.command.RectificationCreateService;
import com.cargoair.sms.rectification.application.command.RectificationIssueService;
import com.cargoair.sms.rectification.application.command.RectificationPlanService;
import com.cargoair.sms.rectification.application.command.RectificationPostCompletionService;
import com.cargoair.sms.rectification.application.command.RectificationResultService;
import com.cargoair.sms.rectification.application.command.RectificationVerificationService;
import com.cargoair.sms.rectification.application.query.RectificationQueryService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
public class RectificationApplicationService implements RectificationReportPort {

    private final RectificationQueryService rectificationQueryService;
    private final RectificationCreateService rectificationCreateService;
    private final RectificationAcceptService rectificationAcceptService;
    private final RectificationPlanService rectificationPlanService;
    private final RectificationResultService rectificationResultService;
    private final RectificationVerificationService rectificationVerificationService;
    private final RectificationPostCompletionService rectificationPostCompletionService;
    private final RectificationIssueService rectificationIssueService;

    public RectificationApplicationService(RectificationQueryService rectificationQueryService,
                                           RectificationCreateService rectificationCreateService,
                                           RectificationAcceptService rectificationAcceptService,
                                           RectificationPlanService rectificationPlanService,
                                           RectificationResultService rectificationResultService,
                                           RectificationVerificationService rectificationVerificationService,
                                           RectificationPostCompletionService rectificationPostCompletionService,
                                           RectificationIssueService rectificationIssueService) {
        this.rectificationQueryService = rectificationQueryService;
        this.rectificationCreateService = rectificationCreateService;
        this.rectificationAcceptService = rectificationAcceptService;
        this.rectificationPlanService = rectificationPlanService;
        this.rectificationResultService = rectificationResultService;
        this.rectificationVerificationService = rectificationVerificationService;
        this.rectificationPostCompletionService = rectificationPostCompletionService;
        this.rectificationIssueService = rectificationIssueService;
    }

    public List<Map<String, Object>> list(String status) {
        return rectificationQueryService.list(status);
    }

    public Map<String, Object> detail(String taskNo) {
        return rectificationQueryService.detail(taskNo);
    }

    public List<Map<String, Object>> listIssues() {
        return rectificationIssueService.list();
    }

    @Transactional
    public Map<String, Object> createIssue(String username, RectificationIssueCreateCommand command) {
        return rectificationIssueService.create(username, command);
    }

    @Transactional
    public Map<String, Object> startIssueRectification(String username, String issueNo, RectificationIssueCreateCommand command) {
        return rectificationIssueService.startRectification(username, issueNo, command);
    }

    public List<Map<String, Object>> internalAssignCandidates(String taskNo, Long operatorId) {
        return rectificationAcceptService.internalAssignCandidates(taskNo, operatorId);
    }

    public List<Map<String, Object>> safetyAuditorCandidates(String taskNo) {
        return rectificationAcceptService.safetyAuditorCandidates(taskNo);
    }

    @Transactional
    public Map<String, Object> createFromReportCompatibility(String reportNo, RectificationCreateCommand request) {
        return rectificationCreateService.createFromReportCompatibility(reportNo, request);
    }

    @Transactional
    public Map<String, Object> createSource(RectificationSourceCreateCommand request) {
        return rectificationCreateService.createSource(request);
    }

    @Transactional
    public Map<String, Object> accept(String taskNo, RectificationAcceptCommand request) {
        return rectificationAcceptService.accept(taskNo, request);
    }

    @Transactional
    public Map<String, Object> submitPlan(String taskNo, RectificationPlanCommand request) {
        return rectificationPlanService.submitPlan(taskNo, request);
    }

    @Override
    @Transactional
    public Map<String, Object> internalAssignForReport(String reportNo, RectificationInternalAssignCommand request) {
        return rectificationAcceptService.internalAssignForReport(reportNo, request);
    }

    @Transactional
    public Map<String, Object> internalAssign(String taskNo, RectificationInternalAssignCommand request) {
        return rectificationAcceptService.internalAssign(taskNo, request);
    }

    @Transactional
    public Map<String, Object> approvePlan(String taskNo, RectificationApprovalCommand request) {
        return rectificationPlanService.approvePlan(taskNo, request);
    }

    @Transactional
    public Map<String, Object> approveSafetyOfficePlan(String taskNo, RectificationApprovalCommand request) {
        return rectificationPlanService.approveSafetyOfficePlan(taskNo, request);
    }

    @Transactional
    public Map<String, Object> submitResult(String taskNo, RectificationResultCommand request) {
        return rectificationResultService.submitResult(taskNo, request);
    }

    @Transactional
    public Map<String, Object> approveCompletion(String taskNo, RectificationApprovalCommand request) {
        return rectificationResultService.approveCompletion(taskNo, request);
    }

    @Transactional
    public Map<String, Object> judgeDepartment(String taskNo, RectificationJudgmentCommand request) {
        return rectificationPostCompletionService.judgeDepartment(taskNo, request);
    }

    @Transactional
    public Map<String, Object> approveSystemOwner(String taskNo, RectificationApprovalCommand request) {
        return rectificationPostCompletionService.approveSystemOwner(taskNo, request);
    }

    @Transactional
    public Map<String, Object> assignSafetyAuditor(String taskNo, RectificationSafetyAuditorAssignmentCommand request) {
        return rectificationPostCompletionService.assignSafetyAuditor(taskNo, request);
    }

    @Transactional
    public Map<String, Object> approveOfficeLeaderFinal(String taskNo, RectificationApprovalCommand request) {
        return rectificationPostCompletionService.approveOfficeLeaderFinal(taskNo, request);
    }

    @Transactional
    public Map<String, Object> approveSystemOwnerClose(String taskNo, RectificationApprovalCommand request) {
        return rectificationPostCompletionService.approveSystemOwnerClose(taskNo, request);
    }

    public boolean canAccessTaskAttachment(String taskNo,
                                           Long currentUserId,
                                           boolean hasDepartmentWorkbenchView,
                                           boolean hasSafetyVerificationView) {
        return rectificationQueryService.canAccessTaskAttachment(
                taskNo,
                currentUserId,
                hasDepartmentWorkbenchView,
                hasSafetyVerificationView
        );
    }

    @Transactional
    public Map<String, Object> verify(String taskNo, RectificationVerifyCommand request) {
        return rectificationVerificationService.verify(taskNo, request);
    }
}

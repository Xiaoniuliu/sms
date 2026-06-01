package com.cargoair.sms.rectification.application.command;

import com.cargoair.sms.rectification.application.RectificationApprovalCommand;
import com.cargoair.sms.rectification.application.RectificationResultCommand;
import com.cargoair.sms.rectification.application.policy.RectificationSourcePolicy;
import com.cargoair.sms.rectification.domain.RectificationFeedbackEntity;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.rectification.domain.RectificationVerifyEntity;
import com.cargoair.sms.rectification.repository.RectificationFeedbackRepository;
import com.cargoair.sms.rectification.repository.RectificationTaskRepository;
import com.cargoair.sms.rectification.repository.RectificationVerifyRepository;
import com.cargoair.sms.support.api.AttachmentStage;
import com.cargoair.sms.support.application.AttachmentCommandService;
import com.cargoair.sms.support.application.NumberSequenceService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
public class RectificationResultService {

    private final RectificationTaskRepository taskRepository;
    private final RectificationFeedbackRepository feedbackRepository;
    private final RectificationVerifyRepository verifyRepository;
    private final NumberSequenceService numberSequenceService;
    private final RectificationSourcePolicy rectificationSourcePolicy;
    private final AttachmentCommandService attachmentCommandService;
    private final RectificationFlowActionService flowActionService;

    public RectificationResultService(RectificationTaskRepository taskRepository,
                                      RectificationFeedbackRepository feedbackRepository,
                                      RectificationVerifyRepository verifyRepository,
                                      NumberSequenceService numberSequenceService,
                                      RectificationSourcePolicy rectificationSourcePolicy,
                                      AttachmentCommandService attachmentCommandService,
                                      RectificationFlowActionService flowActionService) {
        this.taskRepository = taskRepository;
        this.feedbackRepository = feedbackRepository;
        this.verifyRepository = verifyRepository;
        this.numberSequenceService = numberSequenceService;
        this.rectificationSourcePolicy = rectificationSourcePolicy;
        this.attachmentCommandService = attachmentCommandService;
        this.flowActionService = flowActionService;
    }

    @Transactional
    public Map<String, Object> submitResult(String taskNo, RectificationResultCommand request) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        if (!List.of("IMPLEMENTING", "REJECTED_TO_IMPLEMENT", "RECTIFYING").contains(task.getTaskStatus())) {
            throw new IllegalStateException("整改任务 " + task.getTaskNo() + " 当前不允许提交整改结果，状态为 " + task.getTaskStatus());
        }
        Long submittedBy = RectificationCommandSupport.parseLong(request.submittedBy());
        RectificationCommandSupport.requireAssignedUser(task.getAssigneeId(), submittedBy, "当前整改任务未流转到该整改责任人");

        RectificationFeedbackEntity feedback = new RectificationFeedbackEntity();
        feedback.setTaskId(task.getId());
        feedback.setFeedbackNo(nextFeedbackNo());
        feedback.setFeedbackType("RESULT");
        feedback.setFeedbackResult(request.result());
        feedback.setEvidenceKey(request.evidenceKey());
        feedback.setFromStatus(task.getTaskStatus());
        feedback.setToStatus("PENDING_COMPLETION_APPROVAL");
        feedback.setFeedbackUserId(submittedBy);
        feedbackRepository.save(feedback);
        flowActionService.recordWithActionNo(
                feedback.getFeedbackNo(),
                task,
                AttachmentStage.RECTIFICATION_RESULT.name(),
                "SUBMITTED",
                feedback.getFromStatus(),
                feedback.getToStatus(),
                submittedBy,
                null,
                request.result(),
                Map.of());
        attachmentCommandService.confirmDrafts(
                "RECTIFICATION",
                task.getTaskNo(),
                AttachmentStage.RECTIFICATION_RESULT.name(),
                feedback.getFeedbackNo(),
                submittedBy,
                request.attachmentNos());

        task.setCompletionSummary(request.result());
        task.setResultSubmittedBy(submittedBy);
        task.setTaskStatus("PENDING_COMPLETION_APPROVAL");
        taskRepository.save(task);
        rectificationSourcePolicy.afterResultSubmitted(task, submittedBy, feedback.getFeedbackNo());

        return Map.of(
                "taskNo", taskNo,
                "result", request.result(),
                "submittedBy", request.submittedBy(),
                "nextStatus", task.getTaskStatus()
        );
    }

    @Transactional
    public Map<String, Object> approveCompletion(String taskNo, RectificationApprovalCommand request) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        RectificationCommandSupport.requireTaskStatus(task, "PENDING_COMPLETION_APPROVAL");
        Long approverId = RectificationCommandSupport.parseLong(request.approver());
        RectificationCommandSupport.requireAssignedUser(task.getDepartmentApproverId(), approverId, "当前整改任务未流转到该审批负责人");
        RectificationCommandSupport.requireApprovalComment(request.comment());
        RectificationCommandSupport.requireNoApprovalAttachments(request.attachmentNos());
        String fromStatus = task.getTaskStatus();
        String nextStatus = request.approved() ? "PENDING_DEPARTMENT_JUDGMENT" : "IMPLEMENTING";

        RectificationVerifyEntity verify = new RectificationVerifyEntity();
        verify.setTaskId(task.getId());
        verify.setApprovalStage("COMPLETION");
        verify.setVerifyResult(request.approved() ? "APPROVED" : "REJECTED");
        verify.setVerifyComment(request.comment());
        verify.setVerifierId(approverId);
        verify.setFromStatus(fromStatus);
        verify.setToStatus(nextStatus);
        verifyRepository.save(verify);
        flowActionService.record(
                task,
                AttachmentStage.RECTIFICATION_COMPLETION_APPROVAL.name(),
                verify.getVerifyResult(),
                fromStatus,
                nextStatus,
                approverId,
                request.comment(),
                null,
                Map.of("approved", request.approved()));

        task.setTaskStatus(nextStatus);
        task.setLastRejectedStage(request.approved() ? null : "COMPLETION");
        taskRepository.save(task);
        rectificationSourcePolicy.afterCompletionApproval(task, approverId, request.approved(), request.comment());

        return Map.of(
                "taskNo", taskNo,
                "approved", request.approved(),
                "nextStatus", task.getTaskStatus()
        );
    }

    private String nextFeedbackNo() {
        return numberSequenceService.next("RF");
    }
}

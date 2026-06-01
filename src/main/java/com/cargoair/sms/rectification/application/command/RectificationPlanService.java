package com.cargoair.sms.rectification.application.command;

import com.cargoair.sms.rectification.application.RectificationApprovalCommand;
import com.cargoair.sms.rectification.application.RectificationPlanCommand;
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

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.Map;

@Service
public class RectificationPlanService {

    private final RectificationTaskRepository taskRepository;
    private final RectificationFeedbackRepository feedbackRepository;
    private final RectificationVerifyRepository verifyRepository;
    private final NumberSequenceService numberSequenceService;
    private final RectificationSourcePolicy rectificationSourcePolicy;
    private final AttachmentCommandService attachmentCommandService;
    private final RectificationFlowActionService flowActionService;

    public RectificationPlanService(RectificationTaskRepository taskRepository,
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
    public Map<String, Object> submitPlan(String taskNo, RectificationPlanCommand request) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        RectificationCommandSupport.requireTaskStatus(task, "PENDING_PLAN_SUBMIT");
        Long submittedBy = RectificationCommandSupport.parseLong(request.submittedBy());
        RectificationCommandSupport.requireAssignedUser(task.getAssigneeId(), submittedBy, "当前整改任务未流转到该整改责任人");

        RectificationFeedbackEntity feedback = new RectificationFeedbackEntity();
        feedback.setTaskId(task.getId());
        feedback.setFeedbackNo(nextFeedbackNo());
        feedback.setFeedbackType("PLAN");
        feedback.setFeedbackResult(request.planContent());
        feedback.setEvidenceKey(request.evidenceKey());
        feedback.setFromStatus(task.getTaskStatus());
        feedback.setToStatus("PENDING_PLAN_APPROVAL");
        feedback.setFeedbackUserId(submittedBy);
        feedbackRepository.save(feedback);
        flowActionService.recordWithActionNo(
                feedback.getFeedbackNo(),
                task,
                AttachmentStage.RECTIFICATION_PLAN.name(),
                "SUBMITTED",
                feedback.getFromStatus(),
                feedback.getToStatus(),
                submittedBy,
                null,
                request.planContent(),
                Map.of(
                        "causeAnalysis", request.causeAnalysis(),
                        "planDueDate", request.planDueDate()
                ));
        attachmentCommandService.confirmDrafts(
                "RECTIFICATION",
                task.getTaskNo(),
                AttachmentStage.RECTIFICATION_PLAN.name(),
                feedback.getFeedbackNo(),
                submittedBy,
                request.attachmentNos());

        task.setPlanContent(request.planContent());
        task.setCauseAnalysis(request.causeAnalysis());
        task.setPlanDueDate(parseDateTime(request.planDueDate()));
        task.setPlanSubmittedBy(submittedBy);
        task.setTaskStatus("PENDING_PLAN_APPROVAL");
        taskRepository.save(task);
        rectificationSourcePolicy.afterPlanSubmitted(task, submittedBy, feedback.getFeedbackNo());

        return Map.of(
                "taskNo", taskNo,
                "result", request.planContent(),
                "causeAnalysis", request.causeAnalysis(),
                "submittedBy", request.submittedBy(),
                "nextStatus", task.getTaskStatus()
        );
    }

    @Transactional
    public Map<String, Object> approvePlan(String taskNo, RectificationApprovalCommand request) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        RectificationCommandSupport.requireTaskStatus(task, "PENDING_PLAN_APPROVAL");
        Long approverId = RectificationCommandSupport.parseLong(request.approver());
        RectificationCommandSupport.requireAssignedUser(task.getDepartmentApproverId(), approverId, "当前整改任务未流转到该审批负责人");
        RectificationCommandSupport.requireApprovalComment(request.comment());
        RectificationCommandSupport.requireNoApprovalAttachments(request.attachmentNos());
        String nextStatus = request.approved() ? "PENDING_SAFETY_OFFICE_PLAN_APPROVAL" : "PENDING_PLAN_SUBMIT";
        String fromStatus = task.getTaskStatus();

        RectificationVerifyEntity verify = new RectificationVerifyEntity();
        verify.setTaskId(task.getId());
        verify.setApprovalStage("PLAN");
        verify.setVerifyResult(request.approved() ? "APPROVED" : "REJECTED");
        verify.setVerifyComment(request.comment());
        verify.setVerifierId(approverId);
        verify.setFromStatus(fromStatus);
        verify.setToStatus(nextStatus);
        verifyRepository.save(verify);
        flowActionService.record(
                task,
                AttachmentStage.RECTIFICATION_PLAN_APPROVAL.name(),
                verify.getVerifyResult(),
                fromStatus,
                nextStatus,
                approverId,
                request.comment(),
                null,
                Map.of("approved", request.approved()));

        task.setTaskStatus(nextStatus);
        task.setLastRejectedStage(request.approved() ? null : "PLAN");
        taskRepository.save(task);
        rectificationSourcePolicy.afterPlanApproval(task, approverId, request.approved(), request.comment());

        return Map.of(
                "taskNo", taskNo,
                "approved", request.approved(),
                "nextStatus", task.getTaskStatus()
        );
    }

    @Transactional
    public Map<String, Object> approveSafetyOfficePlan(String taskNo, RectificationApprovalCommand request) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        RectificationCommandSupport.requireTaskStatus(task, "PENDING_SAFETY_OFFICE_PLAN_APPROVAL");
        Long approverId = RectificationCommandSupport.parseLong(request.approver());
        RectificationCommandSupport.requireApprovalComment(request.comment());
        RectificationCommandSupport.requireNoApprovalAttachments(request.attachmentNos());
        String nextStatus = request.approved() ? "IMPLEMENTING" : "PENDING_PLAN_SUBMIT";
        String fromStatus = task.getTaskStatus();

        RectificationVerifyEntity verify = new RectificationVerifyEntity();
        verify.setTaskId(task.getId());
        verify.setApprovalStage("SAFETY_OFFICE_PLAN");
        verify.setVerifyResult(request.approved() ? "APPROVED" : "REJECTED");
        verify.setVerifyComment(request.comment());
        verify.setVerifierId(approverId);
        verify.setFromStatus(fromStatus);
        verify.setToStatus(nextStatus);
        verifyRepository.save(verify);
        flowActionService.record(
                task,
                AttachmentStage.RECTIFICATION_SAFETY_OFFICE_PLAN.name(),
                verify.getVerifyResult(),
                fromStatus,
                nextStatus,
                approverId,
                request.comment(),
                null,
                Map.of("approved", request.approved()));

        task.setTaskStatus(nextStatus);
        task.setLastRejectedStage(request.approved() ? null : "SAFETY_OFFICE_PLAN");
        taskRepository.save(task);
        rectificationSourcePolicy.afterStatusChanged(
                task,
                approverId,
                "SAFETY_OFFICE_PLAN_APPROVAL",
                request.approved() ? "SUCCESS" : "REJECT",
                request.comment());

        return Map.of(
                "taskNo", taskNo,
                "approved", request.approved(),
                "nextStatus", task.getTaskStatus()
        );
    }

    private String nextFeedbackNo() {
        return numberSequenceService.next("RF");
    }

    private LocalDateTime parseDateTime(String value) {
        try {
            return OffsetDateTime.parse(value).toLocalDateTime();
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("计划截止时间格式必须为 ISO-8601 带时区格式");
        }
    }
}

package com.cargoair.sms.rectification.application.command;

import com.cargoair.sms.rectification.application.AuditRectificationRecheckPort;
import com.cargoair.sms.rectification.application.AuditRectificationVerificationPort;
import com.cargoair.sms.rectification.application.RectificationTaskStatusHandle;
import com.cargoair.sms.rectification.application.RectificationVerifyCommand;
import com.cargoair.sms.rectification.application.policy.RectificationSourcePolicy;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.rectification.domain.RectificationVerifyEntity;
import com.cargoair.sms.rectification.repository.RectificationTaskRepository;
import com.cargoair.sms.rectification.repository.RectificationVerifyRepository;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.support.api.AttachmentStage;
import com.cargoair.sms.support.application.AttachmentCommandService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Service
public class RectificationVerificationService implements AuditRectificationRecheckPort, AuditRectificationVerificationPort {

    private final RectificationTaskRepository taskRepository;
    private final RectificationVerifyRepository verifyRepository;
    private final RectificationSourcePolicy rectificationSourcePolicy;
    private final AttachmentCommandService attachmentCommandService;
    private final RectificationFlowActionService flowActionService;
    private final UserRepository userRepository;

    public RectificationVerificationService(RectificationTaskRepository taskRepository,
                                            RectificationVerifyRepository verifyRepository,
                                            RectificationSourcePolicy rectificationSourcePolicy,
                                            AttachmentCommandService attachmentCommandService,
                                            RectificationFlowActionService flowActionService,
                                            UserRepository userRepository) {
        this.taskRepository = taskRepository;
        this.verifyRepository = verifyRepository;
        this.rectificationSourcePolicy = rectificationSourcePolicy;
        this.attachmentCommandService = attachmentCommandService;
        this.flowActionService = flowActionService;
        this.userRepository = userRepository;
    }

    @Override
    public RectificationTaskStatusHandle loadTaskStatus(String taskNo) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        return new RectificationTaskStatusHandle(task.getTaskNo(), task.getTaskStatus());
    }

    @Override
    @Transactional
    public Map<String, Object> verify(String taskNo, RectificationVerifyCommand request) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        RectificationCommandSupport.requireTaskStatus(task, "PENDING_SAFETY_AUDITOR_CERTIFICATION");
        Long verifierId = RectificationCommandSupport.parseLong(request.verifier());
        RectificationCommandSupport.requireAssignedUser(task.getSafetyAuditorId(), verifierId, "当前整改任务未流转到该安全审计员");
        String fromStatus = task.getTaskStatus();
        String nextStatus = request.passed() ? "PENDING_OFFICE_LEADER_FINAL_APPROVAL" : "PENDING_DEPARTMENT_JUDGMENT";

        RectificationVerifyEntity verify = new RectificationVerifyEntity();
        verify.setTaskId(task.getId());
        verify.setApprovalStage("SAFETY_AUDITOR_CERTIFICATION");
        verify.setVerifyResult(request.passed() ? "PASSED" : "REJECTED");
        verify.setVerifyComment(request.comment());
        verify.setVerifierId(verifierId);
        verify.setFromStatus(fromStatus);
        verify.setToStatus(nextStatus);
        verifyRepository.save(verify);
        String actionNo = flowActionService.record(
                task,
                AttachmentStage.RECTIFICATION_VERIFY.name(),
                verify.getVerifyResult(),
                fromStatus,
                nextStatus,
                verifierId,
                request.comment(),
                null,
                Map.of("passed", request.passed()));
        attachmentCommandService.confirmDrafts(
                "RECTIFICATION",
                task.getTaskNo(),
                AttachmentStage.RECTIFICATION_VERIFY.name(),
                actionNo,
                verifierId,
                request.attachmentNos());

        if (request.passed()) {
            task.setDepartmentApproverId(resolveActiveUserId("safety.officelead"));
            task.setSafetySystemOwnerId(resolveActiveUserId("safety.owner"));
        }
        task.setTaskStatus(nextStatus);
        task.setLastRejectedStage(request.passed() ? null : "SAFETY_AUDITOR_CERTIFICATION");
        task.setVerifiedFlag(0);
        taskRepository.save(task);
        rectificationSourcePolicy.afterStatusChanged(
                task,
                verifierId,
                "SAFETY_AUDITOR_CERTIFICATION",
                request.passed() ? "SUCCESS" : "REJECT",
                request.comment());

        return Map.of(
                "taskNo", taskNo,
                "passed", request.passed(),
                "verifier", request.verifier(),
                "nextStatus", task.getTaskStatus()
        );
    }

    private Long resolveActiveUserId(String username) {
        return userRepository.findByUsername(username)
                .filter(user -> "A".equalsIgnoreCase(user.getStatus()))
                .map(user -> user.getId())
                .orElseThrow(() -> new IllegalStateException("Required workflow user is missing or inactive: " + username));
    }

    @Override
    @Transactional
    public RectificationTaskStatusHandle reopenForAuditRecheck(String taskNo) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        task.setTaskStatus("REJECTED_TO_IMPLEMENT");
        task.setVerifiedFlag(0);
        taskRepository.save(task);
        return new RectificationTaskStatusHandle(task.getTaskNo(), task.getTaskStatus());
    }
}

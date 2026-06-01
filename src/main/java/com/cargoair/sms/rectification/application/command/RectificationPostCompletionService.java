package com.cargoair.sms.rectification.application.command;

import com.cargoair.sms.identity.domain.OrganizationEntity;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.OrganizationRepository;
import com.cargoair.sms.identity.repository.UserRepository;
import com.cargoair.sms.rectification.application.RectificationApprovalCommand;
import com.cargoair.sms.rectification.application.RectificationJudgmentCommand;
import com.cargoair.sms.rectification.application.RectificationSafetyAuditorAssignmentCommand;
import com.cargoair.sms.rectification.application.policy.RectificationSourcePolicy;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.rectification.domain.RectificationVerifyEntity;
import com.cargoair.sms.rectification.repository.RectificationTaskRepository;
import com.cargoair.sms.rectification.repository.RectificationVerifyRepository;
import com.cargoair.sms.support.api.AttachmentStage;
import com.cargoair.sms.support.application.AttachmentCommandService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Service
public class RectificationPostCompletionService {

    private final RectificationTaskRepository taskRepository;
    private final RectificationVerifyRepository verifyRepository;
    private final OrganizationRepository organizationRepository;
    private final UserRepository userRepository;
    private final RectificationSourcePolicy rectificationSourcePolicy;
    private final AttachmentCommandService attachmentCommandService;
    private final RectificationFlowActionService flowActionService;

    public RectificationPostCompletionService(RectificationTaskRepository taskRepository,
                                              RectificationVerifyRepository verifyRepository,
                                              OrganizationRepository organizationRepository,
                                              UserRepository userRepository,
                                              RectificationSourcePolicy rectificationSourcePolicy,
                                              AttachmentCommandService attachmentCommandService,
                                              RectificationFlowActionService flowActionService) {
        this.taskRepository = taskRepository;
        this.verifyRepository = verifyRepository;
        this.organizationRepository = organizationRepository;
        this.userRepository = userRepository;
        this.rectificationSourcePolicy = rectificationSourcePolicy;
        this.attachmentCommandService = attachmentCommandService;
        this.flowActionService = flowActionService;
    }

    @Transactional
    public Map<String, Object> judgeDepartment(String taskNo, RectificationJudgmentCommand request) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        RectificationCommandSupport.requireTaskStatus(task, "PENDING_DEPARTMENT_JUDGMENT");
        Long operatorId = RectificationCommandSupport.parseLong(request.operatorId());
        RectificationCommandSupport.requireAssignedUser(task.getDepartmentContactId(), operatorId, "当前整改任务未流转到该系统接口人");
        String nextStatus = request.passed() ? "PENDING_DEPARTMENT_OWNER_APPROVAL" : "PENDING_COMPLETION_APPROVAL";

        recordApproval(task, "DEPARTMENT_JUDGMENT", request.passed() ? "PASSED" : "REJECTED", request.comment(), operatorId, nextStatus);
        String actionNo = recordFlowAction(task, AttachmentStage.RECTIFICATION_SYSTEM_JUDGMENT.name(), request.passed() ? "PASSED" : "REJECTED", request.comment(), operatorId, nextStatus, Map.of("passed", request.passed()));
        confirmActionAttachments(task, AttachmentStage.RECTIFICATION_SYSTEM_JUDGMENT.name(), actionNo, operatorId, request.attachmentNos());
        task.setTaskStatus(nextStatus);
        task.setLastRejectedStage(request.passed() ? null : "DEPARTMENT_JUDGMENT");
        taskRepository.save(task);
        rectificationSourcePolicy.afterStatusChanged(
                task,
                operatorId,
                "DEPARTMENT_JUDGMENT",
                request.passed() ? "SUCCESS" : "REJECT",
                request.comment());

        return result(task, "passed", request.passed());
    }

    @Transactional
    public Map<String, Object> approveSystemOwner(String taskNo, RectificationApprovalCommand request) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        RectificationCommandSupport.requireTaskStatus(task, "PENDING_DEPARTMENT_OWNER_APPROVAL");
        Long approverId = RectificationCommandSupport.parseLong(request.approver());
        RectificationCommandSupport.requireAssignedUser(resolveSystemOwnerId(task), approverId, "当前整改任务未流转到该系统负责人");
        RectificationCommandSupport.requireApprovalComment(request.comment());
        RectificationCommandSupport.requireNoApprovalAttachments(request.attachmentNos());
        String nextStatus = request.approved() ? "PENDING_SAFETY_AUDITOR_ASSIGNMENT" : "IMPLEMENTING";

        recordApproval(task, "DEPARTMENT_OWNER_APPROVAL", request.approved() ? "APPROVED" : "REJECTED", request.comment(), approverId, nextStatus);
        recordFlowAction(task, AttachmentStage.RECTIFICATION_SYSTEM_OWNER_APPROVAL.name(), request.approved() ? "APPROVED" : "REJECTED", request.comment(), approverId, nextStatus, Map.of("approved", request.approved()));
        task.setTaskStatus(nextStatus);
        task.setLastRejectedStage(request.approved() ? null : "DEPARTMENT_OWNER_APPROVAL");
        taskRepository.save(task);
        rectificationSourcePolicy.afterStatusChanged(
                task,
                approverId,
                "DEPARTMENT_OWNER_APPROVAL",
                request.approved() ? "SUCCESS" : "REJECT",
                request.comment());

        return result(task, "approved", request.approved());
    }

    @Transactional
    public Map<String, Object> assignSafetyAuditor(String taskNo, RectificationSafetyAuditorAssignmentCommand request) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        RectificationCommandSupport.requireTaskStatus(task, "PENDING_SAFETY_AUDITOR_ASSIGNMENT");
        Long operatorId = RectificationCommandSupport.parseLong(request.operatorId());
        Long auditorId = RectificationCommandSupport.parseLong(request.auditorUserId());
        UserEntity auditor = userRepository.findById(auditorId).orElseThrow(() -> new IllegalArgumentException("安全审计员不存在"));
        if (!"A".equals(auditor.getStatus())) {
            throw new IllegalArgumentException("安全审计员不存在或已停用");
        }

        recordApproval(task, "SAFETY_AUDITOR_ASSIGNMENT", "ASSIGNED", request.comment(), operatorId, "PENDING_SAFETY_AUDITOR_CERTIFICATION");
        String actionNo = recordFlowAction(
                task,
                AttachmentStage.RECTIFICATION_SAFETY_AUDITOR_ASSIGNMENT.name(),
                "ASSIGNED",
                request.comment(),
                operatorId,
                "PENDING_SAFETY_AUDITOR_CERTIFICATION",
                Map.of("auditorUserId", auditorId));
        confirmActionAttachments(task, AttachmentStage.RECTIFICATION_SAFETY_AUDITOR_ASSIGNMENT.name(), actionNo, operatorId, request.attachmentNos());
        task.setSafetyContactId(operatorId);
        task.setSafetyAuditorId(auditorId);
        task.setSafetySystemOwnerId(resolveSafetySystemOwnerId());
        task.setTaskStatus("PENDING_SAFETY_AUDITOR_CERTIFICATION");
        task.setLastRejectedStage(null);
        taskRepository.save(task);
        rectificationSourcePolicy.afterStatusChanged(
                task,
                operatorId,
                "SAFETY_AUDITOR_ASSIGNMENT",
                "SUCCESS",
                request.comment());

        return Map.of(
                "taskNo", taskNo,
                "safetyContactId", operatorId,
                "safetyAuditorId", auditorId,
                "nextStatus", task.getTaskStatus()
        );
    }

    @Transactional
    public Map<String, Object> approveOfficeLeaderFinal(String taskNo, RectificationApprovalCommand request) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        RectificationCommandSupport.requireTaskStatus(task, "PENDING_OFFICE_LEADER_FINAL_APPROVAL");
        Long approverId = RectificationCommandSupport.parseLong(request.approver());
        RectificationCommandSupport.requireAssignedUser(task.getDepartmentApproverId(), approverId, "当前整改任务未流转到该处室负责人");
        RectificationCommandSupport.requireApprovalComment(request.comment());
        RectificationCommandSupport.requireNoApprovalAttachments(request.attachmentNos());
        String nextStatus = request.approved() ? "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL" : "PENDING_SAFETY_AUDITOR_CERTIFICATION";

        recordApproval(task, "OFFICE_LEADER_FINAL_APPROVAL", request.approved() ? "APPROVED" : "REJECTED", request.comment(), approverId, nextStatus);
        recordFlowAction(task, AttachmentStage.RECTIFICATION_OFFICE_LEADER_FINAL_APPROVAL.name(), request.approved() ? "APPROVED" : "REJECTED", request.comment(), approverId, nextStatus, Map.of("approved", request.approved()));
        task.setTaskStatus(nextStatus);
        task.setLastRejectedStage(request.approved() ? null : "OFFICE_LEADER_FINAL_APPROVAL");
        taskRepository.save(task);
        rectificationSourcePolicy.afterStatusChanged(
                task,
                approverId,
                "OFFICE_LEADER_FINAL_APPROVAL",
                request.approved() ? "SUCCESS" : "REJECT",
                request.comment());

        return result(task, "approved", request.approved());
    }

    @Transactional
    public Map<String, Object> approveSystemOwnerClose(String taskNo, RectificationApprovalCommand request) {
        RectificationTaskEntity task = taskRepository.findByTaskNo(taskNo).orElseThrow();
        RectificationCommandSupport.requireTaskStatus(task, "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL");
        Long approverId = RectificationCommandSupport.parseLong(request.approver());
        RectificationCommandSupport.requireAssignedUser(resolveSystemOwnerId(task), approverId, "当前整改任务未流转到该系统负责人");
        RectificationCommandSupport.requireApprovalComment(request.comment());
        RectificationCommandSupport.requireNoApprovalAttachments(request.attachmentNos());
        String nextStatus = request.approved() ? "CLOSED" : "PENDING_SAFETY_AUDITOR_CERTIFICATION";

        recordApproval(task, "SYSTEM_OWNER_CLOSE_APPROVAL", request.approved() ? "APPROVED" : "REJECTED", request.comment(), approverId, nextStatus);
        recordFlowAction(task, AttachmentStage.RECTIFICATION_SYSTEM_OWNER_CLOSE_APPROVAL.name(), request.approved() ? "APPROVED" : "REJECTED", request.comment(), approverId, nextStatus, Map.of("approved", request.approved()));
        task.setTaskStatus(nextStatus);
        task.setVerifiedFlag(request.approved() ? 1 : 0);
        task.setLastRejectedStage(request.approved() ? null : "SYSTEM_OWNER_CLOSE_APPROVAL");
        taskRepository.save(task);
        rectificationSourcePolicy.afterStatusChanged(
                task,
                approverId,
                "SYSTEM_OWNER_CLOSE_APPROVAL",
                request.approved() ? "SUCCESS" : "REJECT",
                request.comment());

        return result(task, "approved", request.approved());
    }

    private void recordApproval(RectificationTaskEntity task,
                                String stage,
                                String result,
                                String comment,
                                Long operatorId,
                                String nextStatus) {
        RectificationVerifyEntity verify = new RectificationVerifyEntity();
        verify.setTaskId(task.getId());
        verify.setApprovalStage(stage);
        verify.setVerifyResult(result);
        verify.setVerifyComment(comment);
        verify.setVerifierId(operatorId);
        verify.setFromStatus(task.getTaskStatus());
        verify.setToStatus(nextStatus);
        verifyRepository.save(verify);
    }

    private Map<String, Object> result(RectificationTaskEntity task, String flagName, boolean flagValue) {
        return Map.of(
                "taskNo", task.getTaskNo(),
                flagName, flagValue,
                "nextStatus", task.getTaskStatus()
        );
    }

    private String recordFlowAction(RectificationTaskEntity task,
                                    String actionCode,
                                    String actionResult,
                                    String comment,
                                    Long operatorId,
                                    String nextStatus,
                                    Map<String, Object> payload) {
        return flowActionService.record(
                task,
                actionCode,
                actionResult,
                task.getTaskStatus(),
                nextStatus,
                operatorId,
                comment,
                null,
                payload);
    }

    private void confirmActionAttachments(RectificationTaskEntity task, String stage, String actionNo, Long operatorId, java.util.List<String> attachmentNos) {
        attachmentCommandService.confirmDrafts(
                "RECTIFICATION",
                task.getTaskNo(),
                stage,
                actionNo,
                operatorId,
                attachmentNos);
    }

    private Long resolveSystemOwnerId(RectificationTaskEntity task) {
        if ("PENDING_SYSTEM_OWNER_CLOSE_APPROVAL".equals(task.getTaskStatus())) {
            return resolveAssignedSafetySystemOwnerId(task);
        }
        OrganizationEntity responsibleOrg = organizationRepository.findById(task.getResponsibleOrgId()).orElse(null);
        if (responsibleOrg == null) {
            return null;
        }
        if (responsibleOrg.getDepartmentLeaderUserId() != null) {
            return responsibleOrg.getDepartmentLeaderUserId();
        }
        if (responsibleOrg.getParentId() == null) {
            return null;
        }
        return organizationRepository.findById(responsibleOrg.getParentId())
                .map(OrganizationEntity::getDepartmentLeaderUserId)
                .orElse(null);
    }

    private Long resolveAssignedSafetySystemOwnerId(RectificationTaskEntity task) {
        if (task.getSafetySystemOwnerId() != null) {
            return task.getSafetySystemOwnerId();
        }
        return resolveSafetySystemOwnerId();
    }

    private Long resolveSafetySystemOwnerId() {
        return resolveActiveUserId("safety.owner");
    }

    private Long resolveSafetyOfficeLeaderId() {
        return resolveActiveUserId("safety.officelead");
    }

    private Long resolveActiveUserId(String username) {
        return userRepository.findByUsername(username)
                .filter(user -> "A".equalsIgnoreCase(user.getStatus()))
                .map(UserEntity::getId)
                .orElseThrow(() -> new IllegalStateException("Required workflow user is missing or inactive: " + username));
    }
}

package com.cargoair.sms.rectification.application;

import com.cargoair.sms.rectification.application.policy.RectificationSourcePolicy;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.report.application.ReportRectificationSyncPort;
import com.cargoair.sms.identity.domain.OrganizationEntity;
import com.cargoair.sms.identity.repository.OrganizationRepository;
import org.springframework.stereotype.Service;

@Service
public class ReportRectificationSourceSyncService implements RectificationSourceSyncPort {

    private final ReportRectificationSyncPort reportRectificationSyncPort;
    private final OrganizationRepository organizationRepository;

    public ReportRectificationSourceSyncService(ReportRectificationSyncPort reportRectificationSyncPort,
                                                OrganizationRepository organizationRepository) {
        this.reportRectificationSyncPort = reportRectificationSyncPort;
        this.organizationRepository = organizationRepository;
    }

    @Override
    public String sourceType() {
        return RectificationSourcePolicy.SOURCE_REPORT;
    }

    @Override
    public void afterAccepted(RectificationTaskEntity task, Long operatorId, String comment) {
        reportRectificationSyncPort.markDepartmentAccepted(task.getSourceNo(), operatorId, comment);
    }

    @Override
    public void afterResponsibilityReturned(RectificationTaskEntity task, Long operatorId, String comment) {
        reportRectificationSyncPort.markResponsibilityReturned(task.getSourceNo(), operatorId, comment);
    }

    @Override
    public void afterInternalAssigned(RectificationTaskEntity task,
                                      Long operatorId,
                                      Long assigneeId,
                                      Long approverId,
                                      String comment,
                                      boolean acceptedDuringAssign) {
        if (acceptedDuringAssign) {
            reportRectificationSyncPort.markDepartmentAccepted(task.getSourceNo(), operatorId, comment);
        }
        reportRectificationSyncPort.markInternalAssigned(task.getSourceNo(), operatorId, assigneeId, approverId, comment);
    }

    @Override
    public void afterPlanSubmitted(RectificationTaskEntity task, Long submittedBy, String feedbackNo) {
        reportRectificationSyncPort.markPlanSubmitted(task.getSourceNo(), submittedBy, "整改计划：" + feedbackNo);
    }

    @Override
    public void afterPlanApproval(RectificationTaskEntity task, Long approverId, boolean approved, String comment) {
        reportRectificationSyncPort.markPlanApproved(task.getSourceNo(), approverId, approved, comment);
    }

    @Override
    public void afterResultSubmitted(RectificationTaskEntity task, Long submittedBy, String feedbackNo) {
        reportRectificationSyncPort.markResultSubmitted(task.getSourceNo(), submittedBy, "整改结果：" + feedbackNo);
    }

    @Override
    public void afterCompletionApproval(RectificationTaskEntity task, Long approverId, boolean approved, String comment) {
        reportRectificationSyncPort.markCompletionApproved(task.getSourceNo(), approverId, approved, comment);
    }

    @Override
    public void afterVerification(RectificationTaskEntity task, Long verifierId, boolean passed, String comment) {
        reportRectificationSyncPort.markVerified(task.getSourceNo(), verifierId, passed, comment);
    }

    @Override
    public void afterStatusChanged(RectificationTaskEntity task,
                                   Long operatorId,
                                   String actionCode,
                                   String actionResult,
                                   String comment) {
        reportRectificationSyncPort.mirrorRectificationStatus(
                task.getSourceNo(),
                operatorId,
                resolveTargetUserId(task, operatorId),
                task.getTaskStatus(),
                actionCode,
                actionResult,
                comment);
    }

    private Long resolveTargetUserId(RectificationTaskEntity task, Long fallbackUserId) {
        return switch (task.getTaskStatus()) {
            case "PENDING_DEPARTMENT_JUDGMENT" -> task.getDepartmentContactId();
            case "PENDING_DEPARTMENT_OWNER_APPROVAL" -> resolveSystemOwnerId(task);
            case "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL" -> task.getSafetySystemOwnerId();
            case "PENDING_SAFETY_AUDITOR_CERTIFICATION" -> task.getSafetyAuditorId();
            case "PENDING_OFFICE_LEADER_FINAL_APPROVAL" -> task.getDepartmentApproverId();
            case "PENDING_COMPLETION_APPROVAL" -> task.getDepartmentApproverId();
            case "PENDING_PLAN_SUBMIT", "IMPLEMENTING", "REJECTED_TO_IMPLEMENT" -> task.getAssigneeId();
            case "CLOSED" -> fallbackUserId;
            default -> fallbackUserId;
        };
    }

    private Long resolveSystemOwnerId(RectificationTaskEntity task) {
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
}

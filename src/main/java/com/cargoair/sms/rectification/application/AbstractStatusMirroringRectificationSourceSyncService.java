package com.cargoair.sms.rectification.application;

import com.cargoair.sms.rectification.domain.RectificationTaskEntity;

public abstract class AbstractStatusMirroringRectificationSourceSyncService implements RectificationSourceSyncPort {

    @Override
    public void afterAccepted(RectificationTaskEntity task, Long operatorId, String comment) {
        synchronizeTaskStatus(task);
    }

    @Override
    public void afterInternalAssigned(RectificationTaskEntity task,
                                      Long operatorId,
                                      Long assigneeId,
                                      Long approverId,
                                      String comment,
                                      boolean acceptedDuringAssign) {
        synchronizeTaskStatus(task);
    }

    @Override
    public void afterPlanSubmitted(RectificationTaskEntity task, Long submittedBy, String feedbackNo) {
        synchronizeTaskStatus(task);
    }

    @Override
    public void afterPlanApproval(RectificationTaskEntity task, Long approverId, boolean approved, String comment) {
        synchronizeTaskStatus(task);
    }

    @Override
    public void afterResultSubmitted(RectificationTaskEntity task, Long submittedBy, String feedbackNo) {
        synchronizeTaskStatus(task);
    }

    @Override
    public void afterCompletionApproval(RectificationTaskEntity task, Long approverId, boolean approved, String comment) {
        synchronizeTaskStatus(task);
    }

    @Override
    public void afterStatusChanged(RectificationTaskEntity task,
                                   Long operatorId,
                                   String actionCode,
                                   String actionResult,
                                   String comment) {
        synchronizeTaskStatus(task);
    }

    protected abstract void synchronizeTaskStatus(RectificationTaskEntity task);
}

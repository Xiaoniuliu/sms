package com.cargoair.sms.rectification.application;

import com.cargoair.sms.rectification.domain.RectificationTaskEntity;

public interface RectificationSourceSyncPort {

    String sourceType();

    void afterAccepted(RectificationTaskEntity task, Long operatorId, String comment);

    default void afterResponsibilityReturned(RectificationTaskEntity task, Long operatorId, String comment) {
        afterStatusChanged(task, operatorId, "DEPARTMENT_RESPONSIBILITY_REJECT", "REJECT", comment);
    }

    void afterInternalAssigned(RectificationTaskEntity task,
                               Long operatorId,
                               Long assigneeId,
                               Long approverId,
                               String comment,
                               boolean acceptedDuringAssign);

    void afterPlanSubmitted(RectificationTaskEntity task, Long submittedBy, String feedbackNo);

    void afterPlanApproval(RectificationTaskEntity task, Long approverId, boolean approved, String comment);

    void afterResultSubmitted(RectificationTaskEntity task, Long submittedBy, String feedbackNo);

    void afterCompletionApproval(RectificationTaskEntity task, Long approverId, boolean approved, String comment);

    void afterVerification(RectificationTaskEntity task, Long verifierId, boolean passed, String comment);

    void afterStatusChanged(RectificationTaskEntity task,
                            Long operatorId,
                            String actionCode,
                            String actionResult,
                            String comment);
}

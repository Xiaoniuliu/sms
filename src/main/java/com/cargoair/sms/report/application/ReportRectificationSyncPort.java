package com.cargoair.sms.report.application;

public interface ReportRectificationSyncPort {

    void markInternalAssigned(String reportNo, Long operatorId, Long assigneeId, Long approverId, String comment);

    void markDepartmentAccepted(String reportNo, Long operatorId, String comment);

    void markResponsibilityReturned(String reportNo, Long operatorId, String comment);

    void markPlanSubmitted(String reportNo, Long operatorId, String comment);

    void markPlanApproved(String reportNo, Long operatorId, boolean approved, String comment);

    void markResultSubmitted(String reportNo, Long operatorId, String comment);

    void markCompletionApproved(String reportNo, Long operatorId, boolean approved, String comment);

    void markVerified(String reportNo, Long operatorId, boolean passed, String comment);

    void mirrorRectificationStatus(String reportNo,
                                   Long operatorId,
                                   Long targetUserId,
                                   String taskStatus,
                                   String actionCode,
                                   String actionResult,
                                   String comment);
}

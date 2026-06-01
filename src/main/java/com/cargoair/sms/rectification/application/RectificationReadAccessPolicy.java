package com.cargoair.sms.rectification.application;

import java.util.Objects;

public final class RectificationReadAccessPolicy {

    private RectificationReadAccessPolicy() {
    }

    public static boolean canDepartmentWorkbenchRead(Long currentUserId,
                                                     Object assigneeId,
                                                     Object departmentContactId,
                                                     Object departmentApproverId) {
        return matchesUser(assigneeId, currentUserId)
                || matchesUser(departmentContactId, currentUserId)
                || matchesUser(departmentApproverId, currentUserId);
    }

    public static boolean canSafetyVerificationRead(Long currentUserId,
                                                    Object verificationAssigneeId,
                                                    Object status) {
        return matchesUser(verificationAssigneeId, currentUserId)
                && isVerificationReadableStatus(status);
    }

    public static boolean isVerificationReadableStatus(Object status) {
        String currentStatus = status == null ? "" : String.valueOf(status);
        return "PENDING_VERIFICATION".equals(currentStatus)
                || "PENDING_SAFETY_AUDITOR_ASSIGNMENT".equals(currentStatus)
                || "PENDING_SAFETY_AUDITOR_CERTIFICATION".equals(currentStatus)
                || "PENDING_OFFICE_LEADER_FINAL_APPROVAL".equals(currentStatus)
                || "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL".equals(currentStatus)
                || "CLOSED".equals(currentStatus);
    }

    private static boolean matchesUser(Object value, Long currentUserId) {
        return currentUserId != null
                && value != null
                && !String.valueOf(value).isBlank()
                && Objects.equals(String.valueOf(value), String.valueOf(currentUserId));
    }
}

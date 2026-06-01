package com.cargoair.sms.rectification.application.command;

import com.cargoair.sms.rectification.domain.RectificationTaskEntity;

final class RectificationCommandSupport {

    private RectificationCommandSupport() {
    }

    static Long parseLong(String value) {
        try {
            return Long.parseLong(value);
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException("用户标识必须为数字：" + value);
        }
    }

    static void requireTaskStatus(RectificationTaskEntity task, String expected) {
        if (!expected.equals(task.getTaskStatus())) {
            throw new IllegalStateException("整改任务 " + task.getTaskNo() + " 的状态必须为 " + expected + "，当前为 " + task.getTaskStatus());
        }
    }

    static void requireAssignedUser(Long expectedUserId, Long actualUserId, String message) {
        if (expectedUserId == null || actualUserId == null || !expectedUserId.equals(actualUserId)) {
            throw new IllegalStateException(message);
        }
    }

    static void requireApprovalComment(String comment) {
        if (comment == null || comment.trim().isBlank()) {
            throw new IllegalArgumentException("请填写审批意见。");
        }
    }
    static void requireNoApprovalAttachments(java.util.List<String> attachmentNos) {
        if (attachmentNos != null && !attachmentNos.isEmpty()) {
            throw new IllegalArgumentException("Approval nodes do not accept attachments.");
        }
    }
}

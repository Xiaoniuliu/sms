package com.cargoair.sms.rectification.application;

import java.util.List;

public record RectificationApprovalCommand(String approver, boolean approved, String comment, List<String> attachmentNos) {
}

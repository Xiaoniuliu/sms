package com.cargoair.sms.rectification.application;

import java.util.List;

public record RectificationSafetyAuditorAssignmentCommand(String operatorId, String auditorUserId, String comment, List<String> attachmentNos) {
}

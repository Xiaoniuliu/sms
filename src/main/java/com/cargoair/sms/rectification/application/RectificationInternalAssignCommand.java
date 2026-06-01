package com.cargoair.sms.rectification.application;

import java.util.List;

public record RectificationInternalAssignCommand(String operatorId,
                                                 String assigneeUserId,
                                                 String comment,
                                                 List<String> attachmentNos) {
}

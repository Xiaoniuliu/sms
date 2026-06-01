package com.cargoair.sms.rectification.application;

import java.time.LocalDateTime;

public record AuditFindingRectificationTaskCreateCommand(String findingNo,
                                                         Long responsibleOrgId,
                                                         Long departmentContactId,
                                                         Long assigneeId,
                                                         Long departmentApproverId,
                                                         String measure,
                                                         LocalDateTime dueDate) {
}

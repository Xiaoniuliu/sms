package com.cargoair.sms.rectification.application;

import java.time.LocalDateTime;

public record ReportRectificationTaskCreateCommand(String reportNo,
                                                   Long responsibleOrgId,
                                                   Long departmentContactId,
                                                   String measure,
                                                   LocalDateTime dueDate) {
}

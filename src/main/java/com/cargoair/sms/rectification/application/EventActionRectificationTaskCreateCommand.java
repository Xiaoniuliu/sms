package com.cargoair.sms.rectification.application;

import java.time.LocalDateTime;

public record EventActionRectificationTaskCreateCommand(String actionNo,
                                                        Long responsibleOrgId,
                                                        Long departmentContactId,
                                                        String measure,
                                                        LocalDateTime dueDate) {
}

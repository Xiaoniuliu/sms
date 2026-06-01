package com.cargoair.sms.audit.application;

import java.time.LocalDateTime;
import java.util.List;

public record AuditTemplateSummary(String templateNo,
                                   String templateName,
                                   String templateType,
                                   String applicableScope,
                                   String templateStatus,
                                   String description,
                                   int itemCount,
                                   List<AuditTemplateItemSummary> items,
                                   LocalDateTime createdAt) {
}

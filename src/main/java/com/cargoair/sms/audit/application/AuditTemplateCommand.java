package com.cargoair.sms.audit.application;

import java.util.List;

public record AuditTemplateCommand(String templateName,
                                   String templateType,
                                   String applicableScope,
                                   String description,
                                   List<TemplateItemCommand> items) {
}

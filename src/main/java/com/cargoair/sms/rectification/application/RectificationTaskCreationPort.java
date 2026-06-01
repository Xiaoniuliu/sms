package com.cargoair.sms.rectification.application;

public interface RectificationTaskCreationPort {

    RectificationTaskHandle assignReportTask(ReportRectificationTaskCreateCommand command);

    RectificationTaskHandle createAuditFindingTask(AuditFindingRectificationTaskCreateCommand command);

    RectificationTaskHandle createEventActionTask(EventActionRectificationTaskCreateCommand command);
}

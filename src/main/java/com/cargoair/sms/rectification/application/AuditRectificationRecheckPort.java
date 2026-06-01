package com.cargoair.sms.rectification.application;

public interface AuditRectificationRecheckPort {

    RectificationTaskStatusHandle reopenForAuditRecheck(String taskNo);
}

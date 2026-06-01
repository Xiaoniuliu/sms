package com.cargoair.sms.rectification.application;

import java.util.Map;

public interface AuditRectificationVerificationPort {

    RectificationTaskStatusHandle loadTaskStatus(String taskNo);

    Map<String, Object> verify(String taskNo, RectificationVerifyCommand request);
}

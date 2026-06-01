package com.cargoair.sms.rectification.application;

import java.util.Map;

public interface RectificationReportPort {

    Map<String, Object> internalAssignForReport(String reportNo, RectificationInternalAssignCommand command);
}

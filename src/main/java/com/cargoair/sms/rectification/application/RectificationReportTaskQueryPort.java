package com.cargoair.sms.rectification.application;

public interface RectificationReportTaskQueryPort {

    Long findAssigneeIdForReport(String reportNo);
}

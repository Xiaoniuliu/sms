package com.cargoair.sms.audit.application;

import java.time.LocalDateTime;

public record AuditExecutionSummary(String executionNo,
                                    String planNo,
                                    String planTitle,
                                    String templateNo,
                                    String templateName,
                                    String executionTitle,
                                    String executionStatus,
                                    LocalDateTime startedAt,
                                    LocalDateTime completedAt,
                                    int findingCount,
                                    LocalDateTime createdAt) {
}

package com.cargoair.sms.audit.application;

import java.time.LocalDateTime;
import java.util.List;

public record AuditExecutionDetail(String executionNo,
                                   String planNo,
                                   String planTitle,
                                   String templateNo,
                                   String templateName,
                                   String executionTitle,
                                   String executionStatus,
                                   LocalDateTime startedAt,
                                   LocalDateTime completedAt,
                                   int findingCount,
                                   LocalDateTime createdAt,
                                   List<AuditExecutionItemSummary> items,
                                   List<AuditFindingSummary> findings) {
}

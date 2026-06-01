package com.cargoair.sms.audit.application;

import java.time.LocalDateTime;

public record AuditPlanSummary(String planNo,
                               String planTitle,
                               String planType,
                               String planStatus,
                               String templateNo,
                               String templateName,
                               String departmentCode,
                               String officeCode,
                               String ownerUsername,
                               String ownerDisplayName,
                               int executionCount,
                               LocalDateTime createdAt) {
}

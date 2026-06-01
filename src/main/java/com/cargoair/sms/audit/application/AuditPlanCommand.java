package com.cargoair.sms.audit.application;

public record AuditPlanCommand(String planTitle,
                               String planType,
                               String templateNo,
                               String departmentCode,
                               String officeCode,
                               String ownerUsername,
                               String description) {
}

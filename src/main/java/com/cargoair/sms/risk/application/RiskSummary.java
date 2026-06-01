package com.cargoair.sms.risk.application;

import java.time.LocalDateTime;

public record RiskSummary(String riskNo,
                          String riskTitle,
                          String riskStatus,
                          String sourceType,
                          String sourceNo,
                          String sourceTitle,
                          String hazardNo,
                          String companyCode,
                          String departmentCode,
                          String officeCode,
                          String ownerUsername,
                          String ownerDisplayName,
                          String managerUsername,
                          String managerDisplayName,
                          String riskLevel,
                          LocalDateTime createdAt) {
}

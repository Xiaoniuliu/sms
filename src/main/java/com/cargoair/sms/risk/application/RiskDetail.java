package com.cargoair.sms.risk.application;

import java.time.LocalDateTime;
import java.util.List;

public record RiskDetail(String riskNo,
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
                         Integer severityScore,
                         Integer likelihoodScore,
                         String description,
                         LocalDateTime createdAt,
                         List<RiskAssessmentSummary> assessments,
                         List<RiskActionSummary> actions,
                         List<RiskReviewSummary> reviews) {
}

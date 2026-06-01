package com.cargoair.sms.risk.application;

import java.time.LocalDateTime;

public record RiskReviewSummary(String reviewNo,
                                String riskNo,
                                String riskTitle,
                                Integer residualSeverityScore,
                                Integer residualLikelihoodScore,
                                String residualRiskLevel,
                                String reviewConclusion,
                                boolean archiveRecommended,
                                Long reviewedBy,
                                LocalDateTime createdAt) {
}

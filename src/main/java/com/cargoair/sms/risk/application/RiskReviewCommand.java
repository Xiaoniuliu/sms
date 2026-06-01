package com.cargoair.sms.risk.application;

public record RiskReviewCommand(Integer residualSeverityScore,
                                Integer residualLikelihoodScore,
                                String reviewConclusion,
                                boolean archiveRecommended) {
}

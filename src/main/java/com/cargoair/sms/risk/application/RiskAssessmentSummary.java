package com.cargoair.sms.risk.application;

import java.time.LocalDateTime;

public record RiskAssessmentSummary(String assessmentNo,
                                    Integer severityScore,
                                    Integer likelihoodScore,
                                    String riskLevel,
                                    String assessmentComment,
                                    Long assessedBy,
                                    LocalDateTime createdAt) {
}

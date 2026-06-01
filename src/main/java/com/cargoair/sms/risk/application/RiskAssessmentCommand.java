package com.cargoair.sms.risk.application;

public record RiskAssessmentCommand(Integer severityScore,
                                    Integer likelihoodScore,
                                    String assessmentComment) {
}

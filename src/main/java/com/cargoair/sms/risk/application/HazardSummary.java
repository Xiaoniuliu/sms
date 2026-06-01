package com.cargoair.sms.risk.application;

import java.time.LocalDateTime;

public record HazardSummary(String hazardNo,
                            String hazardName,
                            String hazardCategory,
                            String hazardScene,
                            String hazardDescription,
                            LocalDateTime discoveryDate,
                            String possibleConsequences,
                            Integer preProbability,
                            Integer preSeverity,
                            Integer preRiskScore,
                            String preRiskLevel,
                            String controlMeasures,
                            Integer postProbability,
                            Integer postSeverity,
                            Integer postRiskScore,
                            String postRiskLevel,
                            LocalDateTime completionDate,
                            String source,
                            String responsibleSystem,
                            LocalDateTime nextReview,
                            String implementationStatus,
                            String responsiblePerson,
                            String companyCode,
                            String departmentCode,
                            String officeCode,
                            String status,
                            String description,
                            LocalDateTime createdAt) {
}

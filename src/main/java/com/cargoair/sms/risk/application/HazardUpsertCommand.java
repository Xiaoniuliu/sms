package com.cargoair.sms.risk.application;

public record HazardUpsertCommand(String hazardName,
                                  String hazardCategory,
                                  String hazardScene,
                                  String hazardDescription,
                                  String discoveryDate,
                                  String possibleConsequences,
                                  Integer preProbability,
                                  Integer preSeverity,
                                  String controlMeasures,
                                  Integer postProbability,
                                  Integer postSeverity,
                                  String completionDate,
                                  String source,
                                  String responsibleSystem,
                                  String nextReview,
                                  String implementationStatus,
                                  String responsiblePerson,
                                  String departmentCode,
                                  String officeCode,
                                  String description,
                                  String status) {
}

package com.cargoair.sms.audit.application;

public record FindingCreateCommand(String itemNo,
                                   String findingTitle,
                                   String findingLevel,
                                   String departmentCode,
                                   String officeCode,
                                   String responsibleUsername,
                                   String managerUsername,
                                   String description) {
}

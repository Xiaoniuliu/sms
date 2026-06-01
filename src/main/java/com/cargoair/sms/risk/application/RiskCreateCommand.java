package com.cargoair.sms.risk.application;

public record RiskCreateCommand(String riskTitle,
                                String description,
                                String hazardNo,
                                String departmentCode,
                                String officeCode,
                                String ownerUsername,
                                String managerUsername) {
}

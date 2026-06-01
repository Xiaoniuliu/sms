package com.cargoair.sms.risk.application;

public record RiskSourceCommand(String hazardNo,
                                String departmentCode,
                                String officeCode,
                                String ownerUsername,
                                String managerUsername,
                                String description) {
}

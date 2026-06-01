package com.cargoair.sms.risk.application;

public record RiskApprovalCommand(boolean approved, String comment) {
}

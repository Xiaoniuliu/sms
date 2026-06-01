package com.cargoair.sms.risk.application;

public record RiskActionVerifyCommand(boolean approved, String comment) {
}

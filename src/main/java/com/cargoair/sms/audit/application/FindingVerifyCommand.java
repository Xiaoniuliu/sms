package com.cargoair.sms.audit.application;

public record FindingVerifyCommand(boolean passed, String comment) {
}

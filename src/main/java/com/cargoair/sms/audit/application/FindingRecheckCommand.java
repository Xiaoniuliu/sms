package com.cargoair.sms.audit.application;

public record FindingRecheckCommand(boolean passed, String comment) {
}

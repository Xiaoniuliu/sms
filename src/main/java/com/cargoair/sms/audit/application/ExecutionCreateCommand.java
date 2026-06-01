package com.cargoair.sms.audit.application;

public record ExecutionCreateCommand(String planNo, String templateNo, String executionTitle) {
}

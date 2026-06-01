package com.cargoair.sms.audit.application;

public record ExecutionItemCommand(String checkResult, String remark, String evidenceKey) {
}

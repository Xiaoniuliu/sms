package com.cargoair.sms.audit.application;

public record AuditExecutionItemSummary(String itemNo,
                                        String itemTitle,
                                        String itemRequirement,
                                        String checkResult,
                                        String remark,
                                        String evidenceKey,
                                        boolean findingCreated) {
}

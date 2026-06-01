package com.cargoair.sms.audit.application;

import java.time.LocalDateTime;
import java.util.List;

public record AuditFindingDetail(String findingNo,
                                 String planNo,
                                 String findingTitle,
                                 String findingLevel,
                                 String findingStatus,
                                 String executionNo,
                                 String executionItemNo,
                                 String departmentCode,
                                 String officeCode,
                                 String responsibleUsername,
                                 String responsibleDisplayName,
                                 String managerUsername,
                                 String managerDisplayName,
                                 String description,
                                 String rectificationTaskNo,
                                 String rectificationStatus,
                                 LocalDateTime createdAt,
                                 List<AuditRecheckSummary> rechecks) {
}

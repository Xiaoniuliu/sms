package com.cargoair.sms.audit.application;

import java.time.LocalDateTime;

public record AuditFindingSummary(String findingNo,
                                  String planNo,
                                  String findingTitle,
                                  String findingLevel,
                                  String findingStatus,
                                  String departmentCode,
                                  String officeCode,
                                  String responsibleUsername,
                                  String responsibleDisplayName,
                                  String managerUsername,
                                  String managerDisplayName,
                                  String rectificationTaskNo,
                                  String rectificationStatus,
                                  LocalDateTime createdAt) {
}

package com.cargoair.sms.audit.application;

import java.time.LocalDateTime;

public record AuditRecheckSummary(String recheckNo,
                                  String recheckResult,
                                  String recheckComment,
                                  String reopenedTaskNo,
                                  String checkedByDisplayName,
                                  LocalDateTime createdAt) {
}

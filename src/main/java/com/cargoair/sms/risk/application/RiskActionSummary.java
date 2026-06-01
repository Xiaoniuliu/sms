package com.cargoair.sms.risk.application;

import java.time.LocalDateTime;

public record RiskActionSummary(String actionNo,
                                String riskNo,
                                String riskTitle,
                                String actionTitle,
                                String actionStatus,
                                String responsibleUsername,
                                String responsibleDisplayName,
                                String verifierUsername,
                                String verifierDisplayName,
                                LocalDateTime dueDate,
                                String resultSummary,
                                String evidenceKey,
                                LocalDateTime createdAt) {
}

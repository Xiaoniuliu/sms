package com.cargoair.sms.risk.application;

public record RiskActionCreateCommand(String actionTitle,
                                      String actionPlan,
                                      String responsibleUsername,
                                      String verifierUsername,
                                      String dueDate) {
}

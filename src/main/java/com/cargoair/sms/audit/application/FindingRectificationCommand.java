package com.cargoair.sms.audit.application;

public record FindingRectificationCommand(String measure,
                                          String responsibleUsername,
                                          String managerUsername,
                                          String dueDate) {
}

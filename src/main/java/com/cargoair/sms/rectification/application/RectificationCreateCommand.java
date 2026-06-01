package com.cargoair.sms.rectification.application;

public record RectificationCreateCommand(String assignee, String dueDate, String measure) {
}

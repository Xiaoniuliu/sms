package com.cargoair.sms.rectification.application;

public record RectificationSourceCreateCommand(String sourceType,
                                               String sourceNo,
                                               String sourceTitle,
                                               String systemContactUsername,
                                               String officeLeaderUsername,
                                               String createdBy,
                                               String description) {
}

package com.cargoair.sms.rectification.application;

public record RectificationIssueCreateCommand(String issueTitle,
                                              String issueDescription,
                                              String sourceType,
                                              String sourceNo,
                                              String systemContactUsername,
                                              String officeLeaderUsername) {
}

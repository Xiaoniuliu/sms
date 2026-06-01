package com.cargoair.sms.feedback.application;

public record FeedbackCreateCommand(String eventNo,
                                    String feedbackTitle,
                                    String feedbackContent,
                                    String editorUsername,
                                    String reviewerUsername,
                                    String targetType,
                                    String targetNo,
                                    String nextFlowType,
                                    String flowInstanceNo) {
}

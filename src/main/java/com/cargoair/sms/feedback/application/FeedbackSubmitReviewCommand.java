package com.cargoair.sms.feedback.application;

public record FeedbackSubmitReviewCommand(String reviewerUsername, String comment) {
}

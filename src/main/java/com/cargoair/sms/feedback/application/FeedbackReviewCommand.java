package com.cargoair.sms.feedback.application;

public record FeedbackReviewCommand(String reviewerUsername, Boolean approved, String comment) {
}

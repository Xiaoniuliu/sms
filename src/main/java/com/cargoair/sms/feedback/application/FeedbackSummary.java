package com.cargoair.sms.feedback.application;

import java.time.LocalDateTime;
import java.util.List;

public record FeedbackSummary(String feedbackNo,
                              String sourceEventNo,
                              String eventTitle,
                              String feedbackTitle,
                              String feedbackContent,
                              String feedbackStatus,
                              String editorUsername,
                              String editorDisplayName,
                              String reviewerUsername,
                              String reviewerDisplayName,
                              String reviewComment,
                              Long publisherUserId,
                              String publisherUsername,
                              String publisherDisplayName,
                              String publishedByUsername,
                              String publishedByDisplayName,
                              String publishComment,
                              LocalDateTime publishedAt,
                              String targetType,
                              String targetNo,
                              String nextFlowType,
                              String flowInstanceNo,
                              List<String> allowedNextFlows,
                              LocalDateTime reviewSubmittedAt,
                              LocalDateTime archivedAt,
                              String archiveComment,
                              LocalDateTime createdAt) {
}

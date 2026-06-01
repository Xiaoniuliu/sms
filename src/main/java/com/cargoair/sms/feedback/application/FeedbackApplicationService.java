package com.cargoair.sms.feedback.application;

import com.cargoair.sms.feedback.application.command.FeedbackDraftCommandService;
import com.cargoair.sms.feedback.application.command.FeedbackReviewCommandService;
import com.cargoair.sms.feedback.application.query.FeedbackQueryService;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class FeedbackApplicationService {

    private final FeedbackDraftCommandService feedbackDraftCommandService;
    private final FeedbackReviewCommandService feedbackReviewCommandService;
    private final FeedbackQueryService feedbackQueryService;

    public FeedbackApplicationService(FeedbackDraftCommandService feedbackDraftCommandService,
                                      FeedbackReviewCommandService feedbackReviewCommandService,
                                      FeedbackQueryService feedbackQueryService) {
        this.feedbackDraftCommandService = feedbackDraftCommandService;
        this.feedbackReviewCommandService = feedbackReviewCommandService;
        this.feedbackQueryService = feedbackQueryService;
    }

    public List<FeedbackSummary> listFeedbacks(String username) {
        return feedbackQueryService.listFeedbacks(username);
    }

    public FeedbackSummary createFeedback(String username, FeedbackCreateCommand command) {
        return feedbackDraftCommandService.createFeedback(username, command);
    }

    public FeedbackSummary createFeedbackFromEvent(String username, String eventNo, FeedbackCreateCommand command) {
        return feedbackDraftCommandService.createFeedbackFromEvent(username, eventNo, command);
    }

    public FeedbackSummary updateFeedback(String username, String feedbackNo, FeedbackUpdateCommand command) {
        return feedbackDraftCommandService.updateFeedback(username, feedbackNo, command);
    }

    public FeedbackSummary submitFeedbackReview(String username, String feedbackNo, FeedbackSubmitReviewCommand command) {
        return feedbackDraftCommandService.submitFeedbackReview(username, feedbackNo, command);
    }

    public FeedbackSummary reviewFeedback(String username, String feedbackNo, FeedbackReviewCommand command) {
        return feedbackReviewCommandService.reviewFeedback(username, feedbackNo, command);
    }

    public FeedbackSummary publishFeedback(String username, String feedbackNo, FeedbackPublishCommand command) {
        return feedbackReviewCommandService.publishFeedback(username, feedbackNo, command);
    }

    public FeedbackSummary archiveFeedback(String username, String feedbackNo, FeedbackArchiveCommand command) {
        return feedbackReviewCommandService.archiveFeedback(username, feedbackNo, command);
    }
}

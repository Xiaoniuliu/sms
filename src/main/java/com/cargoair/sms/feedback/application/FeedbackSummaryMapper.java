package com.cargoair.sms.feedback.application;

import com.cargoair.sms.event.domain.EventCaseEntity;
import com.cargoair.sms.feedback.application.transition.FeedbackHandoffPolicy;
import com.cargoair.sms.feedback.domain.FeedbackItemEntity;
import com.cargoair.sms.identity.domain.UserEntity;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
public class FeedbackSummaryMapper {

    private final FeedbackDomainSupport feedbackDomainSupport;
    private final FeedbackHandoffPolicy feedbackHandoffPolicy;

    public FeedbackSummaryMapper(FeedbackDomainSupport feedbackDomainSupport,
                                 FeedbackHandoffPolicy feedbackHandoffPolicy) {
        this.feedbackDomainSupport = feedbackDomainSupport;
        this.feedbackHandoffPolicy = feedbackHandoffPolicy;
    }

    public FeedbackSummary toSummary(FeedbackItemEntity feedback,
                                     Map<Long, EventCaseEntity> eventMap,
                                     Map<Long, UserEntity> userMap) {
        EventCaseEntity event = eventMap.get(feedback.getEventId());
        return new FeedbackSummary(
                feedback.getFeedbackNo(),
                feedbackDomainSupport.valueOrEmpty(feedback.getSourceEventNo()),
                event == null ? feedbackDomainSupport.valueOrEmpty(feedback.getSourceEventNo()) : event.getEventTitle(),
                feedback.getFeedbackTitle(),
                feedback.getFeedbackContent(),
                feedback.getFeedbackStatus(),
                feedbackDomainSupport.username(userMap, feedback.getEditorUserId()),
                feedbackDomainSupport.displayName(userMap, feedback.getEditorUserId()),
                feedbackDomainSupport.username(userMap, feedback.getReviewerUserId()),
                feedbackDomainSupport.displayName(userMap, feedback.getReviewerUserId()),
                feedbackDomainSupport.valueOrEmpty(feedback.getReviewComment()),
                feedback.getPublisherUserId(),
                feedbackDomainSupport.username(userMap, feedback.getPublisherUserId()),
                feedbackDomainSupport.displayName(userMap, feedback.getPublisherUserId()),
                feedbackDomainSupport.username(userMap, feedback.getPublishedBy()),
                feedbackDomainSupport.displayName(userMap, feedback.getPublishedBy()),
                feedbackDomainSupport.valueOrEmpty(feedback.getPublishComment()),
                feedback.getPublishedAt(),
                feedbackDomainSupport.valueOrEmpty(feedback.getTargetType()),
                feedbackDomainSupport.valueOrEmpty(feedback.getTargetNo()),
                feedbackDomainSupport.valueOrEmpty(feedback.getNextFlowType()),
                feedbackDomainSupport.valueOrEmpty(feedback.getFlowInstanceNo()),
                List.copyOf(feedbackHandoffPolicy.allowedNextFlows(feedback.getFeedbackStatus())),
                feedback.getReviewSubmittedAt(),
                feedback.getArchivedAt(),
                feedbackDomainSupport.valueOrEmpty(feedback.getArchiveComment()),
                feedback.getCreatedAt()
        );
    }
}

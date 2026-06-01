package com.cargoair.sms.feedback.application.query;

import com.cargoair.sms.feedback.application.FeedbackDomainSupport;
import com.cargoair.sms.feedback.application.FeedbackSummary;
import com.cargoair.sms.feedback.application.FeedbackSummaryMapper;
import com.cargoair.sms.feedback.domain.FeedbackItemEntity;
import com.cargoair.sms.feedback.repository.FeedbackItemRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class FeedbackQueryService {

    private final FeedbackItemRepository feedbackItemRepository;
    private final FeedbackDomainSupport feedbackDomainSupport;
    private final FeedbackSummaryMapper feedbackSummaryMapper;

    public FeedbackQueryService(FeedbackItemRepository feedbackItemRepository,
                                FeedbackDomainSupport feedbackDomainSupport,
                                FeedbackSummaryMapper feedbackSummaryMapper) {
        this.feedbackItemRepository = feedbackItemRepository;
        this.feedbackDomainSupport = feedbackDomainSupport;
        this.feedbackSummaryMapper = feedbackSummaryMapper;
    }

    public List<FeedbackSummary> listFeedbacks(String username) {
        feedbackDomainSupport.requirePermission(username, FeedbackDomainSupport.PERMISSION_FEEDBACK_VIEW);
        return feedbackItemRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .map(this::toSummary)
                .toList();
    }

    public FeedbackSummary toSummary(FeedbackItemEntity feedback) {
        return feedbackSummaryMapper.toSummary(
                feedback,
                feedbackDomainSupport.loadEventMap(),
                feedbackDomainSupport.loadUserMap()
        );
    }
}

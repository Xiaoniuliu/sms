package com.cargoair.sms.feedback.application.command;

import com.cargoair.sms.event.domain.EventCaseEntity;
import com.cargoair.sms.event.repository.EventCaseRepository;
import com.cargoair.sms.feedback.application.FeedbackArchiveCommand;
import com.cargoair.sms.feedback.application.FeedbackDomainSupport;
import com.cargoair.sms.feedback.application.FeedbackPublishCommand;
import com.cargoair.sms.feedback.application.FeedbackReviewCommand;
import com.cargoair.sms.feedback.application.FeedbackSummary;
import com.cargoair.sms.feedback.application.FeedbackSummaryMapper;
import com.cargoair.sms.feedback.domain.FeedbackItemEntity;
import com.cargoair.sms.feedback.repository.FeedbackItemRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class FeedbackReviewCommandService {

    private final FeedbackItemRepository feedbackItemRepository;
    private final EventCaseRepository eventCaseRepository;
    private final FeedbackDomainSupport feedbackDomainSupport;
    private final FeedbackSummaryMapper feedbackSummaryMapper;

    public FeedbackReviewCommandService(FeedbackItemRepository feedbackItemRepository,
                                        EventCaseRepository eventCaseRepository,
                                        FeedbackDomainSupport feedbackDomainSupport,
                                        FeedbackSummaryMapper feedbackSummaryMapper) {
        this.feedbackItemRepository = feedbackItemRepository;
        this.eventCaseRepository = eventCaseRepository;
        this.feedbackDomainSupport = feedbackDomainSupport;
        this.feedbackSummaryMapper = feedbackSummaryMapper;
    }

    @Transactional
    public FeedbackSummary reviewFeedback(String username, String feedbackNo, FeedbackReviewCommand command) {
        feedbackDomainSupport.requirePermission(username, FeedbackDomainSupport.PERMISSION_FEEDBACK_REVIEW);
        FeedbackItemEntity feedback = feedbackItemRepository.findByFeedbackNo(feedbackNo).orElseThrow();
        Long currentUserId = feedbackDomainSupport.resolveUserId(username);
        if (!"REVIEW_PENDING".equals(feedback.getFeedbackStatus())) {
            throw new IllegalStateException("当前经验反馈不在待审核状态");
        }
        if (!java.util.Objects.equals(feedback.getReviewerUserId(), currentUserId)) {
            throw new AccessDeniedException("当前用户不是该经验反馈的审核人");
        }
        if (command.approved() == null) {
            throw new IllegalArgumentException("经验反馈审核必须明确通过或退回");
        }
        feedback.setReviewComment(feedbackDomainSupport.trimToNull(command.comment()));
        feedback.setFeedbackStatus(command.approved() ? "REVIEW_APPROVED" : "REJECTED");
        feedbackItemRepository.save(feedback);
        return feedbackSummaryMapper.toSummary(
                feedback,
                feedbackDomainSupport.loadEventMap(),
                feedbackDomainSupport.loadUserMap()
        );
    }

    @Transactional
    public FeedbackSummary publishFeedback(String username, String feedbackNo, FeedbackPublishCommand command) {
        feedbackDomainSupport.requireFeedbackPublisher(username);
        FeedbackItemEntity feedback = feedbackItemRepository.findByFeedbackNo(feedbackNo).orElseThrow();
        if (!"REVIEW_APPROVED".equals(feedback.getFeedbackStatus())) {
            throw new IllegalStateException("当前经验反馈尚未审核通过");
        }
        feedback.setFeedbackStatus("PUBLISHED");
        Long publisherId = feedbackDomainSupport.resolveUserId(username);
        feedback.setPublisherUserId(publisherId);
        feedback.setPublishedBy(publisherId);
        feedback.setPublishComment(feedbackDomainSupport.trimToNull(command.comment()));
        feedback.setPublishedAt(LocalDateTime.now());
        feedbackItemRepository.save(feedback);

        EventCaseEntity event = eventCaseRepository.findById(feedback.getEventId()).orElseThrow();
        event.setFeedbackNo(feedback.getFeedbackNo());
        event.setEventStatus("CLOSED");
        eventCaseRepository.save(event);
        return feedbackSummaryMapper.toSummary(
                feedback,
                feedbackDomainSupport.loadEventMap(),
                feedbackDomainSupport.loadUserMap()
        );
    }

    @Transactional
    public FeedbackSummary archiveFeedback(String username, String feedbackNo, FeedbackArchiveCommand command) {
        feedbackDomainSupport.requireFeedbackPublisher(username);
        FeedbackItemEntity feedback = feedbackItemRepository.findByFeedbackNo(feedbackNo).orElseThrow();
        if (!"PUBLISHED".equals(feedback.getFeedbackStatus())) {
            throw new IllegalStateException("当前经验反馈只有在已发布后才能归档");
        }
        feedback.setFeedbackStatus("ARCHIVED");
        feedback.setArchiveComment(feedbackDomainSupport.trimToNull(command.comment()));
        feedback.setArchivedAt(LocalDateTime.now());
        feedbackItemRepository.save(feedback);

        EventCaseEntity event = eventCaseRepository.findById(feedback.getEventId()).orElseThrow();
        event.setEventStatus("CLOSED");
        eventCaseRepository.save(event);
        return feedbackSummaryMapper.toSummary(
                feedback,
                feedbackDomainSupport.loadEventMap(),
                feedbackDomainSupport.loadUserMap()
        );
    }
}

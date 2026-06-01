package com.cargoair.sms.feedback.application.command;

import com.cargoair.sms.event.application.transition.EventFeedbackEligibilityService;
import com.cargoair.sms.event.domain.EventCaseEntity;
import com.cargoair.sms.event.repository.EventCaseRepository;
import com.cargoair.sms.feedback.application.FeedbackCreateCommand;
import com.cargoair.sms.feedback.application.FeedbackDomainSupport;
import com.cargoair.sms.feedback.application.FeedbackSubmitReviewCommand;
import com.cargoair.sms.feedback.application.FeedbackSummary;
import com.cargoair.sms.feedback.application.FeedbackSummaryMapper;
import com.cargoair.sms.feedback.application.FeedbackUpdateCommand;
import com.cargoair.sms.feedback.domain.FeedbackItemEntity;
import com.cargoair.sms.feedback.repository.FeedbackItemRepository;
import com.cargoair.sms.support.application.NumberSequenceService;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Objects;

@Service
public class FeedbackDraftCommandService {

    private final FeedbackItemRepository feedbackItemRepository;
    private final EventCaseRepository eventCaseRepository;
    private final EventFeedbackEligibilityService eventFeedbackEligibilityService;
    private final FeedbackDomainSupport feedbackDomainSupport;
    private final FeedbackSummaryMapper feedbackSummaryMapper;
    private final NumberSequenceService numberSequenceService;

    public FeedbackDraftCommandService(FeedbackItemRepository feedbackItemRepository,
                                       EventCaseRepository eventCaseRepository,
                                       EventFeedbackEligibilityService eventFeedbackEligibilityService,
                                       FeedbackDomainSupport feedbackDomainSupport,
                                       FeedbackSummaryMapper feedbackSummaryMapper,
                                       NumberSequenceService numberSequenceService) {
        this.feedbackItemRepository = feedbackItemRepository;
        this.eventCaseRepository = eventCaseRepository;
        this.eventFeedbackEligibilityService = eventFeedbackEligibilityService;
        this.feedbackDomainSupport = feedbackDomainSupport;
        this.feedbackSummaryMapper = feedbackSummaryMapper;
        this.numberSequenceService = numberSequenceService;
    }

    @Transactional
    public FeedbackSummary createFeedback(String username, FeedbackCreateCommand command) {
        feedbackDomainSupport.requirePermission(username, FeedbackDomainSupport.PERMISSION_FEEDBACK_VIEW);
        if (!feedbackDomainSupport.isEventManager(username)) {
            throw new AccessDeniedException("创建经验反馈必须具备事件管理员角色");
        }
        EventCaseEntity event = feedbackDomainSupport.loadEvent(command.eventNo());
        boolean eligible = eventFeedbackEligibilityService.canGenerateFeedback(command.eventNo());
        event = eventCaseRepository.findById(event.getId()).orElseThrow();
        if (!eligible) {
            if (!"FEEDBACK_PENDING".equals(event.getEventStatus())) {
                throw new IllegalStateException("当前事件尚未进入经验反馈阶段");
            }
            throw new IllegalStateException("当前事件已创建经验反馈，请直接继续审核或发布");
        }

        FeedbackItemEntity feedback = new FeedbackItemEntity();
        feedback.setFeedbackNo(numberSequenceService.next("FB"));
        feedback.setEventId(event.getId());
        feedback.setSourceEventNo(event.getEventNo());
        feedback.setFeedbackTitle(feedbackDomainSupport.defaultIfBlank(command.feedbackTitle(), event.getEventTitle() + " 经验反馈"));
        feedback.setFeedbackContent(feedbackDomainSupport.defaultIfBlank(command.feedbackContent(), feedbackDomainSupport.defaultFeedbackContent(event)));
        feedback.setEditorUserId(feedbackDomainSupport.resolveRequestedOrCurrentUserId(username, command.editorUsername()));
        feedback.setReviewerUserId(feedbackDomainSupport.resolveFeedbackReviewer(username, command.reviewerUsername()).getId());
        feedback.setTargetType(feedbackDomainSupport.trimToNull(command.targetType()));
        feedback.setTargetNo(feedbackDomainSupport.trimToNull(command.targetNo()));
        feedback.setNextFlowType(feedbackDomainSupport.trimToNull(command.nextFlowType()));
        feedback.setFlowInstanceNo(feedbackDomainSupport.trimToNull(command.flowInstanceNo()));
        feedback.setFeedbackStatus("DRAFT");
        feedbackItemRepository.save(feedback);

        event.setFeedbackNo(feedback.getFeedbackNo());
        event.setEventStatus("FEEDBACK_PENDING");
        eventCaseRepository.save(event);
        return feedbackSummaryMapper.toSummary(
                feedback,
                Map.of(event.getId(), event),
                feedbackDomainSupport.loadUserMap()
        );
    }

    @Transactional
    public FeedbackSummary createFeedbackFromEvent(String username, String eventNo, FeedbackCreateCommand command) {
        return createFeedback(username, new FeedbackCreateCommand(
                eventNo,
                command.feedbackTitle(),
                command.feedbackContent(),
                command.editorUsername(),
                command.reviewerUsername(),
                command.targetType(),
                command.targetNo(),
                command.nextFlowType(),
                command.flowInstanceNo()
        ));
    }

    @Transactional
    public FeedbackSummary updateFeedback(String username, String feedbackNo, FeedbackUpdateCommand command) {
        FeedbackItemEntity feedback = feedbackItemRepository.findByFeedbackNo(feedbackNo).orElseThrow();
        Long currentUserId = feedbackDomainSupport.loadUser(username).getId();
        if (!java.util.List.of("DRAFT", "REJECTED").contains(feedback.getFeedbackStatus())) {
            throw new IllegalStateException("当前经验反馈不在可编辑状态");
        }
        boolean editor = Objects.equals(feedback.getEditorUserId(), currentUserId);
        boolean eventManager = feedbackDomainSupport.isEventManager(username);
        String feedbackTitle = feedbackDomainSupport.trimToNull(command.feedbackTitle());
        String feedbackContent = feedbackDomainSupport.trimToNull(command.feedbackContent());
        boolean contentRequested = feedbackTitle != null || feedbackContent != null;
        boolean routingRequested = command.hasRoutingRequest();
        if (contentRequested && !editor) {
            throw new AccessDeniedException("当前用户不是该经验反馈的编辑人，不能维护标题或正文");
        }
        if (!editor && (!routingRequested || !eventManager)) {
            throw new AccessDeniedException("当前用户不是该经验反馈的编辑人或事件管理员");
        }
        if (feedbackTitle != null) {
            feedback.setFeedbackTitle(feedbackTitle);
        }
        if (feedbackContent != null) {
            feedback.setFeedbackContent(feedbackContent);
        }
        feedbackDomainSupport.applyRoutingField(command.targetType(), feedback::setTargetType);
        feedbackDomainSupport.applyRoutingField(command.targetNo(), feedback::setTargetNo);
        feedbackDomainSupport.applyRoutingField(command.nextFlowType(), feedback::setNextFlowType);
        feedbackDomainSupport.applyRoutingField(command.flowInstanceNo(), feedback::setFlowInstanceNo);
        feedbackItemRepository.save(feedback);
        return feedbackSummaryMapper.toSummary(
                feedback,
                feedbackDomainSupport.loadEventMap(),
                feedbackDomainSupport.loadUserMap()
        );
    }

    @Transactional
    public FeedbackSummary submitFeedbackReview(String username, String feedbackNo, FeedbackSubmitReviewCommand command) {
        FeedbackItemEntity feedback = feedbackItemRepository.findByFeedbackNo(feedbackNo).orElseThrow();
        Long currentUserId = feedbackDomainSupport.resolveUserId(username);
        if (!Objects.equals(feedback.getEditorUserId(), currentUserId)) {
            throw new AccessDeniedException("当前用户不是该经验反馈的编辑人");
        }
        if (!java.util.List.of("DRAFT", "REJECTED").contains(feedback.getFeedbackStatus())) {
            throw new IllegalStateException("当前经验反馈不在可提交审核状态");
        }
        if (feedbackDomainSupport.trimToNull(command.reviewerUsername()) != null) {
            feedback.setReviewerUserId(feedbackDomainSupport.resolveFeedbackReviewer(username, command.reviewerUsername()).getId());
        }
        if (feedback.getReviewerUserId() == null) {
            feedback.setReviewerUserId(currentUserId);
        }
        feedbackDomainSupport.requireFeedbackReviewer(feedback.getReviewerUserId());
        feedback.setFeedbackStatus("REVIEW_PENDING");
        feedback.setReviewSubmittedAt(LocalDateTime.now());
        feedback.setReviewComment(null);
        feedbackItemRepository.save(feedback);
        return feedbackSummaryMapper.toSummary(
                feedback,
                feedbackDomainSupport.loadEventMap(),
                feedbackDomainSupport.loadUserMap()
        );
    }
}

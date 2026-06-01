package com.cargoair.sms.feedback.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "sms_feedback_item")
public class FeedbackItemEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "feedback_no", nullable = false, unique = true)
    private String feedbackNo;

    @Column(name = "source_event_no", nullable = false)
    private String sourceEventNo;

    @Column(name = "event_id")
    private Long eventId;

    @Column(name = "feedback_title", nullable = false)
    private String feedbackTitle;

    @Column(name = "feedback_content", nullable = false, columnDefinition = "TEXT")
    private String feedbackContent;

    @Column(name = "feedback_status", nullable = false)
    private String feedbackStatus;

    @Column(name = "editor_user_id")
    private Long editorUserId;

    @Column(name = "reviewer_user_id")
    private Long reviewerUserId;

    @Column(name = "review_submitted_at")
    private LocalDateTime reviewSubmittedAt;

    @Column(name = "review_comment", columnDefinition = "TEXT")
    private String reviewComment;

    @Column(name = "publisher_user_id")
    private Long publisherUserId;

    @Column(name = "published_by")
    private Long publishedBy;

    @Column(name = "publish_comment", columnDefinition = "TEXT")
    private String publishComment;

    @Column(name = "published_at")
    private LocalDateTime publishedAt;

    @Column(name = "target_type")
    private String targetType;

    @Column(name = "target_no")
    private String targetNo;

    @Column(name = "next_flow_type")
    private String nextFlowType;

    @Column(name = "flow_instance_no")
    private String flowInstanceNo;

    @Column(name = "archived_at")
    private LocalDateTime archivedAt;

    @Column(name = "archive_comment", columnDefinition = "TEXT")
    private String archiveComment;

    @Column(name = "deleted_flag", nullable = false)
    private Integer deletedFlag;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
        if (deletedFlag == null) {
            deletedFlag = 0;
        }
        if (feedbackStatus == null || feedbackStatus.isBlank()) {
            feedbackStatus = "DRAFT";
        }
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public String getFeedbackNo() {
        return feedbackNo;
    }

    public void setFeedbackNo(String feedbackNo) {
        this.feedbackNo = feedbackNo;
    }

    public String getSourceEventNo() {
        return sourceEventNo;
    }

    public void setSourceEventNo(String sourceEventNo) {
        this.sourceEventNo = sourceEventNo;
    }

    public Long getEventId() {
        return eventId;
    }

    public void setEventId(Long eventId) {
        this.eventId = eventId;
    }

    public String getFeedbackTitle() {
        return feedbackTitle;
    }

    public void setFeedbackTitle(String feedbackTitle) {
        this.feedbackTitle = feedbackTitle;
    }

    public String getFeedbackContent() {
        return feedbackContent;
    }

    public void setFeedbackContent(String feedbackContent) {
        this.feedbackContent = feedbackContent;
    }

    public String getFeedbackStatus() {
        return feedbackStatus;
    }

    public void setFeedbackStatus(String feedbackStatus) {
        this.feedbackStatus = feedbackStatus;
    }

    public Long getEditorUserId() {
        return editorUserId;
    }

    public void setEditorUserId(Long editorUserId) {
        this.editorUserId = editorUserId;
    }

    public Long getReviewerUserId() {
        return reviewerUserId;
    }

    public void setReviewerUserId(Long reviewerUserId) {
        this.reviewerUserId = reviewerUserId;
    }

    public LocalDateTime getReviewSubmittedAt() {
        return reviewSubmittedAt;
    }

    public void setReviewSubmittedAt(LocalDateTime reviewSubmittedAt) {
        this.reviewSubmittedAt = reviewSubmittedAt;
    }

    public String getReviewComment() {
        return reviewComment;
    }

    public void setReviewComment(String reviewComment) {
        this.reviewComment = reviewComment;
    }

    public Long getPublisherUserId() {
        return publisherUserId;
    }

    public void setPublisherUserId(Long publisherUserId) {
        this.publisherUserId = publisherUserId;
    }

    public Long getPublishedBy() {
        return publishedBy;
    }

    public void setPublishedBy(Long publishedBy) {
        this.publishedBy = publishedBy;
    }

    public String getPublishComment() {
        return publishComment;
    }

    public void setPublishComment(String publishComment) {
        this.publishComment = publishComment;
    }

    public LocalDateTime getPublishedAt() {
        return publishedAt;
    }

    public void setPublishedAt(LocalDateTime publishedAt) {
        this.publishedAt = publishedAt;
    }

    public String getTargetType() {
        return targetType;
    }

    public void setTargetType(String targetType) {
        this.targetType = targetType;
    }

    public String getTargetNo() {
        return targetNo;
    }

    public void setTargetNo(String targetNo) {
        this.targetNo = targetNo;
    }

    public String getNextFlowType() {
        return nextFlowType;
    }

    public void setNextFlowType(String nextFlowType) {
        this.nextFlowType = nextFlowType;
    }

    public String getFlowInstanceNo() {
        return flowInstanceNo;
    }

    public void setFlowInstanceNo(String flowInstanceNo) {
        this.flowInstanceNo = flowInstanceNo;
    }

    public LocalDateTime getArchivedAt() {
        return archivedAt;
    }

    public void setArchivedAt(LocalDateTime archivedAt) {
        this.archivedAt = archivedAt;
    }

    public String getArchiveComment() {
        return archiveComment;
    }

    public void setArchiveComment(String archiveComment) {
        this.archiveComment = archiveComment;
    }

    public Integer getDeletedFlag() {
        return deletedFlag;
    }

    public void setDeletedFlag(Integer deletedFlag) {
        this.deletedFlag = deletedFlag;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}

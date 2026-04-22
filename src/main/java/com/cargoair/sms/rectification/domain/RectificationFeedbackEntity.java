package com.cargoair.sms.rectification.domain;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "sms_rectification_feedback")
public class RectificationFeedbackEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "task_id", nullable = false)
    private Long taskId;

    @Column(name = "feedback_no", nullable = false, unique = true)
    private String feedbackNo;

    @Column(name = "feedback_result", nullable = false, columnDefinition = "TEXT")
    private String feedbackResult;

    @Column(name = "feedback_type", nullable = false)
    private String feedbackType;

    @Column(name = "evidence_key")
    private String evidenceKey;

    @Column(name = "from_status")
    private String fromStatus;

    @Column(name = "to_status")
    private String toStatus;

    @Column(name = "feedback_user_id", nullable = false)
    private Long feedbackUserId;

    @Column(name = "submitted_at", nullable = false)
    private LocalDateTime submittedAt;

    @PrePersist
    void prePersist() {
        submittedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public String getFeedbackNo() { return feedbackNo; }
    public String getFeedbackResult() { return feedbackResult; }
    public String getFeedbackType() { return feedbackType; }
    public String getEvidenceKey() { return evidenceKey; }
    public String getFromStatus() { return fromStatus; }
    public String getToStatus() { return toStatus; }
    public Long getFeedbackUserId() { return feedbackUserId; }
    public LocalDateTime getSubmittedAt() { return submittedAt; }
    public void setTaskId(Long taskId) { this.taskId = taskId; }
    public void setFeedbackNo(String feedbackNo) { this.feedbackNo = feedbackNo; }
    public void setFeedbackResult(String feedbackResult) { this.feedbackResult = feedbackResult; }
    public void setFeedbackType(String feedbackType) { this.feedbackType = feedbackType; }
    public void setEvidenceKey(String evidenceKey) { this.evidenceKey = evidenceKey; }
    public void setFromStatus(String fromStatus) { this.fromStatus = fromStatus; }
    public void setToStatus(String toStatus) { this.toStatus = toStatus; }
    public void setFeedbackUserId(Long feedbackUserId) { this.feedbackUserId = feedbackUserId; }
}

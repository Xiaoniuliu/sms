package com.cargoair.sms.rectification.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "sms_rectification_flow_action")
public class RectificationFlowActionEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "action_no", nullable = false, unique = true)
    private String actionNo;

    @Column(name = "task_id", nullable = false)
    private Long taskId;

    @Column(name = "action_code", nullable = false)
    private String actionCode;

    @Column(name = "action_result", nullable = false)
    private String actionResult;

    @Column(name = "from_status")
    private String fromStatus;

    @Column(name = "to_status")
    private String toStatus;

    @Column(name = "operator_id", nullable = false)
    private Long operatorId;

    @Column(name = "comment_text", columnDefinition = "TEXT")
    private String commentText;

    @Column(name = "content_text", columnDefinition = "TEXT")
    private String contentText;

    @Column(name = "payload_json", columnDefinition = "TEXT")
    private String payloadJson;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void prePersist() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    public Long getId() { return id; }
    public String getActionNo() { return actionNo; }
    public Long getTaskId() { return taskId; }
    public String getActionCode() { return actionCode; }
    public String getActionResult() { return actionResult; }
    public String getFromStatus() { return fromStatus; }
    public String getToStatus() { return toStatus; }
    public Long getOperatorId() { return operatorId; }
    public String getCommentText() { return commentText; }
    public String getContentText() { return contentText; }
    public String getPayloadJson() { return payloadJson; }
    public LocalDateTime getCreatedAt() { return createdAt; }

    public void setActionNo(String actionNo) { this.actionNo = actionNo; }
    public void setTaskId(Long taskId) { this.taskId = taskId; }
    public void setActionCode(String actionCode) { this.actionCode = actionCode; }
    public void setActionResult(String actionResult) { this.actionResult = actionResult; }
    public void setFromStatus(String fromStatus) { this.fromStatus = fromStatus; }
    public void setToStatus(String toStatus) { this.toStatus = toStatus; }
    public void setOperatorId(Long operatorId) { this.operatorId = operatorId; }
    public void setCommentText(String commentText) { this.commentText = commentText; }
    public void setContentText(String contentText) { this.contentText = contentText; }
    public void setPayloadJson(String payloadJson) { this.payloadJson = payloadJson; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}

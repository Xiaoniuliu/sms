package com.cargoair.sms.rectification.domain;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "sms_rectification_verify")
public class RectificationVerifyEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "task_id", nullable = false)
    private Long taskId;

    @Column(name = "verify_result", nullable = false)
    private String verifyResult;

    @Column(name = "approval_stage", nullable = false)
    private String approvalStage;

    @Column(name = "from_status")
    private String fromStatus;

    @Column(name = "to_status")
    private String toStatus;

    @Column(name = "verify_comment")
    private String verifyComment;

    @Column(name = "verifier_id", nullable = false)
    private Long verifierId;

    @Column(name = "verified_at", nullable = false)
    private LocalDateTime verifiedAt;

    @PrePersist
    void prePersist() {
        verifiedAt = LocalDateTime.now();
    }

    public String getApprovalStage() { return approvalStage; }
    public String getVerifyResult() { return verifyResult; }
    public String getVerifyComment() { return verifyComment; }
    public Long getVerifierId() { return verifierId; }
    public String getFromStatus() { return fromStatus; }
    public String getToStatus() { return toStatus; }
    public LocalDateTime getVerifiedAt() { return verifiedAt; }
    public void setTaskId(Long taskId) { this.taskId = taskId; }
    public void setApprovalStage(String approvalStage) { this.approvalStage = approvalStage; }
    public void setVerifyResult(String verifyResult) { this.verifyResult = verifyResult; }
    public void setVerifyComment(String verifyComment) { this.verifyComment = verifyComment; }
    public void setVerifierId(Long verifierId) { this.verifierId = verifierId; }
    public void setFromStatus(String fromStatus) { this.fromStatus = fromStatus; }
    public void setToStatus(String toStatus) { this.toStatus = toStatus; }
}

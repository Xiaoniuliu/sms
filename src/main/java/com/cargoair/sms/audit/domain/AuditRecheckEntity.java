package com.cargoair.sms.audit.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "sms_audit_recheck")
public class AuditRecheckEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "recheck_no", nullable = false, unique = true)
    private String recheckNo;

    @Column(name = "finding_id", nullable = false)
    private Long findingId;

    @Column(name = "recheck_result", nullable = false)
    private String recheckResult;

    @Column(name = "recheck_comment", columnDefinition = "TEXT")
    private String recheckComment;

    @Column(name = "reopened_task_no")
    private String reopenedTaskNo;

    @Column(name = "checked_by", nullable = false)
    private Long checkedBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void prePersist() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    public Long getId() {
        return id;
    }

    public String getRecheckNo() {
        return recheckNo;
    }

    public void setRecheckNo(String recheckNo) {
        this.recheckNo = recheckNo;
    }

    public Long getFindingId() {
        return findingId;
    }

    public void setFindingId(Long findingId) {
        this.findingId = findingId;
    }

    public String getRecheckResult() {
        return recheckResult;
    }

    public void setRecheckResult(String recheckResult) {
        this.recheckResult = recheckResult;
    }

    public String getRecheckComment() {
        return recheckComment;
    }

    public void setRecheckComment(String recheckComment) {
        this.recheckComment = recheckComment;
    }

    public String getReopenedTaskNo() {
        return reopenedTaskNo;
    }

    public void setReopenedTaskNo(String reopenedTaskNo) {
        this.reopenedTaskNo = reopenedTaskNo;
    }

    public Long getCheckedBy() {
        return checkedBy;
    }

    public void setCheckedBy(Long checkedBy) {
        this.checkedBy = checkedBy;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}

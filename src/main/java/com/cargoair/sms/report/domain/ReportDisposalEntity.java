package com.cargoair.sms.report.domain;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "sms_report_disposal")
public class ReportDisposalEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "report_id", nullable = false)
    private Long reportId;

    @Column(name = "action_code", nullable = false)
    private String actionCode;

    @Column(name = "action_result", nullable = false)
    private String actionResult;

    @Column(name = "from_status")
    private String fromStatus;

    @Column(name = "to_status")
    private String toStatus;

    @Column(name = "operator_id")
    private Long operatorId;

    @Column(name = "target_org_id")
    private Long targetOrgId;

    @Column(name = "target_user_id")
    private Long targetUserId;

    @Column(name = "action_comment")
    private String actionComment;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void prePersist() {
        createdAt = LocalDateTime.now();
    }

    public void setReportId(Long reportId) { this.reportId = reportId; }
    public void setActionCode(String actionCode) { this.actionCode = actionCode; }
    public void setActionResult(String actionResult) { this.actionResult = actionResult; }
    public void setFromStatus(String fromStatus) { this.fromStatus = fromStatus; }
    public void setToStatus(String toStatus) { this.toStatus = toStatus; }
    public void setOperatorId(Long operatorId) { this.operatorId = operatorId; }
    public void setTargetOrgId(Long targetOrgId) { this.targetOrgId = targetOrgId; }
    public void setTargetUserId(Long targetUserId) { this.targetUserId = targetUserId; }
    public void setActionComment(String actionComment) { this.actionComment = actionComment; }
    public String getActionCode() { return actionCode; }
    public String getActionResult() { return actionResult; }
    public String getFromStatus() { return fromStatus; }
    public String getToStatus() { return toStatus; }
    public Long getOperatorId() { return operatorId; }
    public Long getTargetOrgId() { return targetOrgId; }
    public Long getTargetUserId() { return targetUserId; }
    public String getActionComment() { return actionComment; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}

package com.cargoair.sms.rectification.domain;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "sms_rectification_task")
public class RectificationTaskEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "task_no", nullable = false, unique = true)
    private String taskNo;

    @Column(name = "source_type", nullable = false)
    private String sourceType;

    @Column(name = "source_no", nullable = false)
    private String sourceNo;

    @Column(name = "task_status", nullable = false)
    private String taskStatus;

    @Column(name = "responsible_org_id", nullable = false)
    private Long responsibleOrgId;

    @Column(name = "department_contact_id")
    private Long departmentContactId;

    @Column(name = "department_approver_id")
    private Long departmentApproverId;

    @Column(name = "safety_contact_id")
    private Long safetyContactId;

    @Column(name = "safety_auditor_id")
    private Long safetyAuditorId;

    @Column(name = "safety_system_owner_id")
    private Long safetySystemOwnerId;

    @Column(name = "assignee_id")
    private Long assigneeId;

    @Column(name = "due_date")
    private LocalDateTime dueDate;

    @Column(name = "measure", columnDefinition = "TEXT")
    private String measure;

    @Column(name = "plan_content", columnDefinition = "TEXT")
    private String planContent;

    @Column(name = "cause_analysis", columnDefinition = "TEXT")
    private String causeAnalysis;

    @Column(name = "plan_due_date")
    private LocalDateTime planDueDate;

    @Column(name = "plan_submitted_by")
    private Long planSubmittedBy;

    @Column(name = "completion_summary", columnDefinition = "TEXT")
    private String completionSummary;

    @Column(name = "result_submitted_by")
    private Long resultSubmittedBy;

    @Column(name = "last_rejected_stage")
    private String lastRejectedStage;

    @Column(name = "verified_flag", nullable = false)
    private Integer verifiedFlag;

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
        if (verifiedFlag == null) verifiedFlag = 0;
        if (deletedFlag == null) deletedFlag = 0;
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public String getTaskNo() { return taskNo; }
    public void setTaskNo(String taskNo) { this.taskNo = taskNo; }
    public String getSourceType() { return sourceType; }
    public void setSourceType(String sourceType) { this.sourceType = sourceType; }
    public String getSourceNo() { return sourceNo; }
    public void setSourceNo(String sourceNo) { this.sourceNo = sourceNo; }
    public String getTaskStatus() { return taskStatus; }
    public void setTaskStatus(String taskStatus) { this.taskStatus = taskStatus; }
    public Long getResponsibleOrgId() { return responsibleOrgId; }
    public void setResponsibleOrgId(Long responsibleOrgId) { this.responsibleOrgId = responsibleOrgId; }
    public Long getDepartmentContactId() { return departmentContactId; }
    public void setDepartmentContactId(Long departmentContactId) { this.departmentContactId = departmentContactId; }
    public Long getDepartmentApproverId() { return departmentApproverId; }
    public void setDepartmentApproverId(Long departmentApproverId) { this.departmentApproverId = departmentApproverId; }
    public Long getSafetyContactId() { return safetyContactId; }
    public void setSafetyContactId(Long safetyContactId) { this.safetyContactId = safetyContactId; }
    public Long getSafetyAuditorId() { return safetyAuditorId; }
    public void setSafetyAuditorId(Long safetyAuditorId) { this.safetyAuditorId = safetyAuditorId; }
    public Long getSafetySystemOwnerId() { return safetySystemOwnerId; }
    public void setSafetySystemOwnerId(Long safetySystemOwnerId) { this.safetySystemOwnerId = safetySystemOwnerId; }
    public Long getAssigneeId() { return assigneeId; }
    public void setAssigneeId(Long assigneeId) { this.assigneeId = assigneeId; }
    public LocalDateTime getDueDate() { return dueDate; }
    public void setDueDate(LocalDateTime dueDate) { this.dueDate = dueDate; }
    public String getMeasure() { return measure; }
    public void setMeasure(String measure) { this.measure = measure; }
    public String getPlanContent() { return planContent; }
    public void setPlanContent(String planContent) { this.planContent = planContent; }
    public String getCauseAnalysis() { return causeAnalysis; }
    public void setCauseAnalysis(String causeAnalysis) { this.causeAnalysis = causeAnalysis; }
    public LocalDateTime getPlanDueDate() { return planDueDate; }
    public void setPlanDueDate(LocalDateTime planDueDate) { this.planDueDate = planDueDate; }
    public Long getPlanSubmittedBy() { return planSubmittedBy; }
    public void setPlanSubmittedBy(Long planSubmittedBy) { this.planSubmittedBy = planSubmittedBy; }
    public String getCompletionSummary() { return completionSummary; }
    public void setCompletionSummary(String completionSummary) { this.completionSummary = completionSummary; }
    public Long getResultSubmittedBy() { return resultSubmittedBy; }
    public void setResultSubmittedBy(Long resultSubmittedBy) { this.resultSubmittedBy = resultSubmittedBy; }
    public String getLastRejectedStage() { return lastRejectedStage; }
    public void setLastRejectedStage(String lastRejectedStage) { this.lastRejectedStage = lastRejectedStage; }
    public Integer getVerifiedFlag() { return verifiedFlag; }
    public void setVerifiedFlag(Integer verifiedFlag) { this.verifiedFlag = verifiedFlag; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}

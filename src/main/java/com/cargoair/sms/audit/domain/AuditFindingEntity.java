package com.cargoair.sms.audit.domain;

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
@Table(name = "sms_audit_finding")
public class AuditFindingEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "finding_no", nullable = false, unique = true)
    private String findingNo;

    @Column(name = "execution_id", nullable = false)
    private Long executionId;

    @Column(name = "execution_item_id", nullable = false)
    private Long executionItemId;

    @Column(name = "plan_no", nullable = false)
    private String planNo;

    @Column(name = "finding_title", nullable = false)
    private String findingTitle;

    @Column(name = "finding_level", nullable = false)
    private String findingLevel;

    @Column(name = "finding_status", nullable = false)
    private String findingStatus;

    @Column(name = "department_code")
    private String departmentCode;

    @Column(name = "office_code")
    private String officeCode;

    @Column(name = "responsible_user_id")
    private Long responsibleUserId;

    @Column(name = "manager_user_id")
    private Long managerUserId;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "rectification_task_no")
    private String rectificationTaskNo;

    @Column(name = "rectification_status")
    private String rectificationStatus;

    @Column(name = "last_recheck_result")
    private String lastRecheckResult;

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
        if (findingStatus == null || findingStatus.isBlank()) {
            findingStatus = "OPEN";
        }
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public String getFindingNo() {
        return findingNo;
    }

    public void setFindingNo(String findingNo) {
        this.findingNo = findingNo;
    }

    public Long getExecutionId() {
        return executionId;
    }

    public void setExecutionId(Long executionId) {
        this.executionId = executionId;
    }

    public Long getExecutionItemId() {
        return executionItemId;
    }

    public void setExecutionItemId(Long executionItemId) {
        this.executionItemId = executionItemId;
    }

    public String getPlanNo() {
        return planNo;
    }

    public void setPlanNo(String planNo) {
        this.planNo = planNo;
    }

    public String getFindingTitle() {
        return findingTitle;
    }

    public void setFindingTitle(String findingTitle) {
        this.findingTitle = findingTitle;
    }

    public String getFindingLevel() {
        return findingLevel;
    }

    public void setFindingLevel(String findingLevel) {
        this.findingLevel = findingLevel;
    }

    public String getFindingStatus() {
        return findingStatus;
    }

    public void setFindingStatus(String findingStatus) {
        this.findingStatus = findingStatus;
    }

    public String getDepartmentCode() {
        return departmentCode;
    }

    public void setDepartmentCode(String departmentCode) {
        this.departmentCode = departmentCode;
    }

    public String getOfficeCode() {
        return officeCode;
    }

    public void setOfficeCode(String officeCode) {
        this.officeCode = officeCode;
    }

    public Long getResponsibleUserId() {
        return responsibleUserId;
    }

    public void setResponsibleUserId(Long responsibleUserId) {
        this.responsibleUserId = responsibleUserId;
    }

    public Long getManagerUserId() {
        return managerUserId;
    }

    public void setManagerUserId(Long managerUserId) {
        this.managerUserId = managerUserId;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getRectificationTaskNo() {
        return rectificationTaskNo;
    }

    public void setRectificationTaskNo(String rectificationTaskNo) {
        this.rectificationTaskNo = rectificationTaskNo;
    }

    public String getRectificationStatus() {
        return rectificationStatus;
    }

    public void setRectificationStatus(String rectificationStatus) {
        this.rectificationStatus = rectificationStatus;
    }

    public String getLastRecheckResult() {
        return lastRecheckResult;
    }

    public void setLastRecheckResult(String lastRecheckResult) {
        this.lastRecheckResult = lastRecheckResult;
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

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
@Table(name = "sms_audit_execution_item")
public class AuditExecutionItemEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "execution_id", nullable = false)
    private Long executionId;

    @Column(name = "template_item_id")
    private Long templateItemId;

    @Column(name = "item_no", nullable = false)
    private String itemNo;

    @Column(name = "item_title", nullable = false)
    private String itemTitle;

    @Column(name = "item_requirement", columnDefinition = "TEXT")
    private String itemRequirement;

    @Column(name = "check_result", nullable = false)
    private String checkResult;

    @Column(name = "remark", columnDefinition = "TEXT")
    private String remark;

    @Column(name = "evidence_key")
    private String evidenceKey;

    @Column(name = "finding_created_flag", nullable = false)
    private Integer findingCreatedFlag;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
        if (checkResult == null || checkResult.isBlank()) {
            checkResult = "PENDING";
        }
        if (findingCreatedFlag == null) {
            findingCreatedFlag = 0;
        }
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public Long getExecutionId() {
        return executionId;
    }

    public void setExecutionId(Long executionId) {
        this.executionId = executionId;
    }

    public Long getTemplateItemId() {
        return templateItemId;
    }

    public void setTemplateItemId(Long templateItemId) {
        this.templateItemId = templateItemId;
    }

    public String getItemNo() {
        return itemNo;
    }

    public void setItemNo(String itemNo) {
        this.itemNo = itemNo;
    }

    public String getItemTitle() {
        return itemTitle;
    }

    public void setItemTitle(String itemTitle) {
        this.itemTitle = itemTitle;
    }

    public String getItemRequirement() {
        return itemRequirement;
    }

    public void setItemRequirement(String itemRequirement) {
        this.itemRequirement = itemRequirement;
    }

    public String getCheckResult() {
        return checkResult;
    }

    public void setCheckResult(String checkResult) {
        this.checkResult = checkResult;
    }

    public String getRemark() {
        return remark;
    }

    public void setRemark(String remark) {
        this.remark = remark;
    }

    public String getEvidenceKey() {
        return evidenceKey;
    }

    public void setEvidenceKey(String evidenceKey) {
        this.evidenceKey = evidenceKey;
    }

    public Integer getFindingCreatedFlag() {
        return findingCreatedFlag;
    }

    public void setFindingCreatedFlag(Integer findingCreatedFlag) {
        this.findingCreatedFlag = findingCreatedFlag;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}

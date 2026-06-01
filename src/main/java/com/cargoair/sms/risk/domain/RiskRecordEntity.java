package com.cargoair.sms.risk.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.LocalDateTime;

@Entity
@Table(name = "sms_risk_record",
        uniqueConstraints = @UniqueConstraint(name = "uk_risk_source_active", columnNames = {"source_type", "source_no", "deleted_flag"}))
public class RiskRecordEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "risk_no", nullable = false, unique = true)
    private String riskNo;

    @Column(name = "risk_title", nullable = false)
    private String riskTitle;

    @Column(name = "risk_status", nullable = false)
    private String riskStatus;

    @Column(name = "source_type", nullable = false)
    private String sourceType;

    @Column(name = "source_no")
    private String sourceNo;

    @Column(name = "source_title")
    private String sourceTitle;

    @Column(name = "hazard_no")
    private String hazardNo;

    @Column(name = "company_code", nullable = false)
    private String companyCode;

    @Column(name = "department_code")
    private String departmentCode;

    @Column(name = "office_code")
    private String officeCode;

    @Column(name = "owner_user_id")
    private Long ownerUserId;

    @Column(name = "manager_user_id")
    private Long managerUserId;

    @Column(name = "severity_score")
    private Integer severityScore;

    @Column(name = "likelihood_score")
    private Integer likelihoodScore;

    @Column(name = "risk_level")
    private String riskLevel;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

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
        if (riskStatus == null || riskStatus.isBlank()) {
            riskStatus = "IDENTIFIED";
        }
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public String getRiskNo() {
        return riskNo;
    }

    public void setRiskNo(String riskNo) {
        this.riskNo = riskNo;
    }

    public String getRiskTitle() {
        return riskTitle;
    }

    public void setRiskTitle(String riskTitle) {
        this.riskTitle = riskTitle;
    }

    public String getRiskStatus() {
        return riskStatus;
    }

    public void setRiskStatus(String riskStatus) {
        this.riskStatus = riskStatus;
    }

    public String getSourceType() {
        return sourceType;
    }

    public void setSourceType(String sourceType) {
        this.sourceType = sourceType;
    }

    public String getSourceNo() {
        return sourceNo;
    }

    public void setSourceNo(String sourceNo) {
        this.sourceNo = sourceNo;
    }

    public String getSourceTitle() {
        return sourceTitle;
    }

    public void setSourceTitle(String sourceTitle) {
        this.sourceTitle = sourceTitle;
    }

    public String getHazardNo() {
        return hazardNo;
    }

    public void setHazardNo(String hazardNo) {
        this.hazardNo = hazardNo;
    }

    public String getCompanyCode() {
        return companyCode;
    }

    public void setCompanyCode(String companyCode) {
        this.companyCode = companyCode;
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

    public Long getOwnerUserId() {
        return ownerUserId;
    }

    public void setOwnerUserId(Long ownerUserId) {
        this.ownerUserId = ownerUserId;
    }

    public Long getManagerUserId() {
        return managerUserId;
    }

    public void setManagerUserId(Long managerUserId) {
        this.managerUserId = managerUserId;
    }

    public Integer getSeverityScore() {
        return severityScore;
    }

    public void setSeverityScore(Integer severityScore) {
        this.severityScore = severityScore;
    }

    public Integer getLikelihoodScore() {
        return likelihoodScore;
    }

    public void setLikelihoodScore(Integer likelihoodScore) {
        this.likelihoodScore = likelihoodScore;
    }

    public String getRiskLevel() {
        return riskLevel;
    }

    public void setRiskLevel(String riskLevel) {
        this.riskLevel = riskLevel;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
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

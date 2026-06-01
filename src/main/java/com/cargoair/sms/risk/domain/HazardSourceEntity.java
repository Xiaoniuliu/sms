package com.cargoair.sms.risk.domain;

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
@Table(name = "sms_hazard_source")
public class HazardSourceEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "hazard_no", nullable = false, unique = true)
    private String hazardNo;

    @Column(name = "hazard_name", nullable = false)
    private String hazardName;

    @Column(name = "hazard_category", nullable = false)
    private String hazardCategory;

    @Column(name = "hazard_scene", nullable = false)
    private String hazardScene;

    @Column(name = "hazard_description", columnDefinition = "TEXT")
    private String hazardDescription;

    @Column(name = "discovery_date")
    private LocalDateTime discoveryDate;

    @Column(name = "possible_consequences", columnDefinition = "TEXT")
    private String possibleConsequences;

    @Column(name = "pre_probability")
    private Integer preProbability;

    @Column(name = "pre_severity")
    private Integer preSeverity;

    @Column(name = "pre_risk_score")
    private Integer preRiskScore;

    @Column(name = "pre_risk_level")
    private String preRiskLevel;

    @Column(name = "control_measures", columnDefinition = "TEXT")
    private String controlMeasures;

    @Column(name = "post_probability")
    private Integer postProbability;

    @Column(name = "post_severity")
    private Integer postSeverity;

    @Column(name = "post_risk_score")
    private Integer postRiskScore;

    @Column(name = "post_risk_level")
    private String postRiskLevel;

    @Column(name = "completion_date")
    private LocalDateTime completionDate;

    @Column(name = "source")
    private String source;

    @Column(name = "responsible_system")
    private String responsibleSystem;

    @Column(name = "next_review")
    private LocalDateTime nextReview;

    @Column(name = "implementation_status")
    private String implementationStatus;

    @Column(name = "responsible_person")
    private String responsiblePerson;

    @Column(name = "company_code", nullable = false)
    private String companyCode;

    @Column(name = "department_code")
    private String departmentCode;

    @Column(name = "office_code")
    private String officeCode;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "status", nullable = false)
    private String status;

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
        if (status == null || status.isBlank()) {
            status = "ACTIVE";
        }
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public String getHazardNo() {
        return hazardNo;
    }

    public void setHazardNo(String hazardNo) {
        this.hazardNo = hazardNo;
    }

    public String getHazardName() {
        return hazardName;
    }

    public void setHazardName(String hazardName) {
        this.hazardName = hazardName;
    }

    public String getHazardCategory() {
        return hazardCategory;
    }

    public void setHazardCategory(String hazardCategory) {
        this.hazardCategory = hazardCategory;
    }

    public String getHazardScene() {
        return hazardScene;
    }

    public void setHazardScene(String hazardScene) {
        this.hazardScene = hazardScene;
    }

    public String getHazardDescription() { return hazardDescription; }
    public void setHazardDescription(String hazardDescription) { this.hazardDescription = hazardDescription; }
    public LocalDateTime getDiscoveryDate() { return discoveryDate; }
    public void setDiscoveryDate(LocalDateTime discoveryDate) { this.discoveryDate = discoveryDate; }
    public String getPossibleConsequences() { return possibleConsequences; }
    public void setPossibleConsequences(String possibleConsequences) { this.possibleConsequences = possibleConsequences; }
    public Integer getPreProbability() { return preProbability; }
    public void setPreProbability(Integer preProbability) { this.preProbability = preProbability; }
    public Integer getPreSeverity() { return preSeverity; }
    public void setPreSeverity(Integer preSeverity) { this.preSeverity = preSeverity; }
    public Integer getPreRiskScore() { return preRiskScore; }
    public void setPreRiskScore(Integer preRiskScore) { this.preRiskScore = preRiskScore; }
    public String getPreRiskLevel() { return preRiskLevel; }
    public void setPreRiskLevel(String preRiskLevel) { this.preRiskLevel = preRiskLevel; }
    public String getControlMeasures() { return controlMeasures; }
    public void setControlMeasures(String controlMeasures) { this.controlMeasures = controlMeasures; }
    public Integer getPostProbability() { return postProbability; }
    public void setPostProbability(Integer postProbability) { this.postProbability = postProbability; }
    public Integer getPostSeverity() { return postSeverity; }
    public void setPostSeverity(Integer postSeverity) { this.postSeverity = postSeverity; }
    public Integer getPostRiskScore() { return postRiskScore; }
    public void setPostRiskScore(Integer postRiskScore) { this.postRiskScore = postRiskScore; }
    public String getPostRiskLevel() { return postRiskLevel; }
    public void setPostRiskLevel(String postRiskLevel) { this.postRiskLevel = postRiskLevel; }
    public LocalDateTime getCompletionDate() { return completionDate; }
    public void setCompletionDate(LocalDateTime completionDate) { this.completionDate = completionDate; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getResponsibleSystem() { return responsibleSystem; }
    public void setResponsibleSystem(String responsibleSystem) { this.responsibleSystem = responsibleSystem; }
    public LocalDateTime getNextReview() { return nextReview; }
    public void setNextReview(LocalDateTime nextReview) { this.nextReview = nextReview; }
    public String getImplementationStatus() { return implementationStatus; }
    public void setImplementationStatus(String implementationStatus) { this.implementationStatus = implementationStatus; }
    public String getResponsiblePerson() { return responsiblePerson; }
    public void setResponsiblePerson(String responsiblePerson) { this.responsiblePerson = responsiblePerson; }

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

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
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

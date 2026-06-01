package com.cargoair.sms.risk.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "sms_risk_assessment")
public class RiskAssessmentEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "assessment_no", nullable = false, unique = true)
    private String assessmentNo;

    @Column(name = "risk_id", nullable = false)
    private Long riskId;

    @Column(name = "severity_score", nullable = false)
    private Integer severityScore;

    @Column(name = "likelihood_score", nullable = false)
    private Integer likelihoodScore;

    @Column(name = "risk_level", nullable = false)
    private String riskLevel;

    @Column(name = "assessment_comment", columnDefinition = "TEXT")
    private String assessmentComment;

    @Column(name = "assessed_by", nullable = false)
    private Long assessedBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void prePersist() {
        createdAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public String getAssessmentNo() {
        return assessmentNo;
    }

    public void setAssessmentNo(String assessmentNo) {
        this.assessmentNo = assessmentNo;
    }

    public Long getRiskId() {
        return riskId;
    }

    public void setRiskId(Long riskId) {
        this.riskId = riskId;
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

    public String getAssessmentComment() {
        return assessmentComment;
    }

    public void setAssessmentComment(String assessmentComment) {
        this.assessmentComment = assessmentComment;
    }

    public Long getAssessedBy() {
        return assessedBy;
    }

    public void setAssessedBy(Long assessedBy) {
        this.assessedBy = assessedBy;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}

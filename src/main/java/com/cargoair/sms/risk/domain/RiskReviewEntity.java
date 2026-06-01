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
@Table(name = "sms_risk_review")
public class RiskReviewEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "review_no", nullable = false, unique = true)
    private String reviewNo;

    @Column(name = "risk_id", nullable = false)
    private Long riskId;

    @Column(name = "residual_severity_score", nullable = false)
    private Integer residualSeverityScore;

    @Column(name = "residual_likelihood_score", nullable = false)
    private Integer residualLikelihoodScore;

    @Column(name = "residual_risk_level", nullable = false)
    private String residualRiskLevel;

    @Column(name = "review_conclusion", columnDefinition = "TEXT")
    private String reviewConclusion;

    @Column(name = "archive_recommended_flag", nullable = false)
    private Integer archiveRecommendedFlag;

    @Column(name = "reviewed_by", nullable = false)
    private Long reviewedBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void prePersist() {
        createdAt = LocalDateTime.now();
        if (archiveRecommendedFlag == null) {
            archiveRecommendedFlag = 0;
        }
    }

    public Long getId() {
        return id;
    }

    public String getReviewNo() {
        return reviewNo;
    }

    public void setReviewNo(String reviewNo) {
        this.reviewNo = reviewNo;
    }

    public Long getRiskId() {
        return riskId;
    }

    public void setRiskId(Long riskId) {
        this.riskId = riskId;
    }

    public Integer getResidualSeverityScore() {
        return residualSeverityScore;
    }

    public void setResidualSeverityScore(Integer residualSeverityScore) {
        this.residualSeverityScore = residualSeverityScore;
    }

    public Integer getResidualLikelihoodScore() {
        return residualLikelihoodScore;
    }

    public void setResidualLikelihoodScore(Integer residualLikelihoodScore) {
        this.residualLikelihoodScore = residualLikelihoodScore;
    }

    public String getResidualRiskLevel() {
        return residualRiskLevel;
    }

    public void setResidualRiskLevel(String residualRiskLevel) {
        this.residualRiskLevel = residualRiskLevel;
    }

    public String getReviewConclusion() {
        return reviewConclusion;
    }

    public void setReviewConclusion(String reviewConclusion) {
        this.reviewConclusion = reviewConclusion;
    }

    public Integer getArchiveRecommendedFlag() {
        return archiveRecommendedFlag;
    }

    public void setArchiveRecommendedFlag(Integer archiveRecommendedFlag) {
        this.archiveRecommendedFlag = archiveRecommendedFlag;
    }

    public Long getReviewedBy() {
        return reviewedBy;
    }

    public void setReviewedBy(Long reviewedBy) {
        this.reviewedBy = reviewedBy;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}

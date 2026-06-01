package com.cargoair.sms.risk.application;

import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.risk.domain.HazardSourceEntity;
import com.cargoair.sms.risk.domain.RiskActionEntity;
import com.cargoair.sms.risk.domain.RiskAssessmentEntity;
import com.cargoair.sms.risk.domain.RiskRecordEntity;
import com.cargoair.sms.risk.domain.RiskReviewEntity;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
public class RiskViewAssembler {

    public HazardSummary toHazardSummary(HazardSourceEntity entity) {
        return new HazardSummary(
                entity.getHazardNo(),
                entity.getHazardName(),
                entity.getHazardCategory(),
                entity.getHazardScene(),
                defaultString(entity.getHazardDescription()),
                entity.getDiscoveryDate(),
                defaultString(entity.getPossibleConsequences()),
                entity.getPreProbability(),
                entity.getPreSeverity(),
                entity.getPreRiskScore(),
                defaultString(entity.getPreRiskLevel()),
                defaultString(entity.getControlMeasures()),
                entity.getPostProbability(),
                entity.getPostSeverity(),
                entity.getPostRiskScore(),
                defaultString(entity.getPostRiskLevel()),
                entity.getCompletionDate(),
                defaultString(entity.getSource()),
                defaultString(entity.getResponsibleSystem()),
                entity.getNextReview(),
                defaultString(entity.getImplementationStatus()),
                defaultString(entity.getResponsiblePerson()),
                entity.getCompanyCode(),
                defaultString(entity.getDepartmentCode()),
                defaultString(entity.getOfficeCode()),
                entity.getStatus(),
                defaultString(entity.getDescription()),
                entity.getCreatedAt()
        );
    }

    public RiskSummary toRiskSummaryResponse(RiskRecordEntity risk, Map<Long, UserEntity> userMap) {
        UserEntity owner = userMap.get(risk.getOwnerUserId());
        UserEntity manager = userMap.get(risk.getManagerUserId());
        return new RiskSummary(
                risk.getRiskNo(),
                risk.getRiskTitle(),
                risk.getRiskStatus(),
                risk.getSourceType(),
                defaultString(risk.getSourceNo()),
                defaultString(risk.getSourceTitle()),
                defaultString(risk.getHazardNo()),
                defaultString(risk.getCompanyCode()),
                defaultString(risk.getDepartmentCode()),
                defaultString(risk.getOfficeCode()),
                owner == null ? "" : owner.getUsername(),
                owner == null ? "" : owner.getDisplayName(),
                manager == null ? "" : manager.getUsername(),
                manager == null ? "" : manager.getDisplayName(),
                defaultString(risk.getRiskLevel()),
                risk.getCreatedAt()
        );
    }

    public RiskAssessmentSummary toAssessmentSummary(RiskAssessmentEntity entity) {
        return new RiskAssessmentSummary(
                entity.getAssessmentNo(),
                entity.getSeverityScore(),
                entity.getLikelihoodScore(),
                entity.getRiskLevel(),
                defaultString(entity.getAssessmentComment()),
                entity.getAssessedBy(),
                entity.getCreatedAt()
        );
    }

    public RiskActionSummary toActionSummaryResponse(RiskActionEntity action,
                                                     Map<Long, RiskRecordEntity> riskMap,
                                                     Map<Long, UserEntity> userMap) {
        RiskRecordEntity risk = riskMap.get(action.getRiskId());
        UserEntity responsible = userMap.get(action.getResponsibleUserId());
        UserEntity verifier = userMap.get(action.getVerifierUserId());
        return new RiskActionSummary(
                action.getActionNo(),
                risk == null ? "" : risk.getRiskNo(),
                risk == null ? "" : risk.getRiskTitle(),
                action.getActionTitle(),
                action.getActionStatus(),
                responsible == null ? "" : responsible.getUsername(),
                responsible == null ? "" : responsible.getDisplayName(),
                verifier == null ? "" : verifier.getUsername(),
                verifier == null ? "" : verifier.getDisplayName(),
                action.getDueDate(),
                defaultString(action.getResultSummary()),
                defaultString(action.getEvidenceKey()),
                action.getCreatedAt()
        );
    }

    public RiskReviewSummary toReviewSummaryResponse(RiskReviewEntity review,
                                                     Map<Long, RiskRecordEntity> riskMap) {
        RiskRecordEntity risk = riskMap.get(review.getRiskId());
        return new RiskReviewSummary(
                review.getReviewNo(),
                risk == null ? "" : risk.getRiskNo(),
                risk == null ? "" : risk.getRiskTitle(),
                review.getResidualSeverityScore(),
                review.getResidualLikelihoodScore(),
                review.getResidualRiskLevel(),
                defaultString(review.getReviewConclusion()),
                review.getArchiveRecommendedFlag() == 1,
                review.getReviewedBy(),
                review.getCreatedAt()
        );
    }

    public RiskDetail buildRiskDetail(RiskRecordEntity risk,
                                     List<RiskAssessmentEntity> assessments,
                                     List<RiskActionEntity> actions,
                                     List<RiskReviewEntity> reviews,
                                     Map<Long, UserEntity> userMap) {
        Map<Long, RiskRecordEntity> riskMap = Map.of(risk.getId(), risk);
        List<RiskAssessmentSummary> assessmentSummaries = assessments.stream()
                .map(this::toAssessmentSummary)
                .toList();
        List<RiskActionSummary> actionSummaries = actions.stream()
                .map(action -> toActionSummaryResponse(action, riskMap, userMap))
                .toList();
        List<RiskReviewSummary> reviewSummaries = reviews.stream()
                .map(review -> toReviewSummaryResponse(review, riskMap))
                .toList();
        UserEntity owner = userMap.get(risk.getOwnerUserId());
        UserEntity manager = userMap.get(risk.getManagerUserId());
        return new RiskDetail(
                risk.getRiskNo(),
                risk.getRiskTitle(),
                risk.getRiskStatus(),
                risk.getSourceType(),
                defaultString(risk.getSourceNo()),
                defaultString(risk.getSourceTitle()),
                defaultString(risk.getHazardNo()),
                defaultString(risk.getCompanyCode()),
                defaultString(risk.getDepartmentCode()),
                defaultString(risk.getOfficeCode()),
                owner == null ? "" : owner.getUsername(),
                owner == null ? "" : owner.getDisplayName(),
                manager == null ? "" : manager.getUsername(),
                manager == null ? "" : manager.getDisplayName(),
                defaultString(risk.getRiskLevel()),
                risk.getSeverityScore(),
                risk.getLikelihoodScore(),
                defaultString(risk.getDescription()),
                risk.getCreatedAt(),
                assessmentSummaries,
                actionSummaries,
                reviewSummaries
        );
    }

    private static String defaultString(String value) {
        return value == null ? "" : value;
    }
}

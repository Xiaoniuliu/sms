package com.cargoair.sms.risk.application.command;

import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.risk.application.RiskCommandSupport;
import com.cargoair.sms.risk.application.ArchiveRiskCommand;
import com.cargoair.sms.risk.application.RiskPermissions;
import com.cargoair.sms.risk.application.RiskDetail;
import com.cargoair.sms.risk.application.RiskReviewCommand;
import com.cargoair.sms.risk.application.RiskReviewSummary;
import com.cargoair.sms.risk.application.RiskViewAssembler;
import com.cargoair.sms.risk.application.RiskViewSupport;
import com.cargoair.sms.risk.domain.RiskAssessmentEntity;
import com.cargoair.sms.risk.domain.RiskActionEntity;
import com.cargoair.sms.risk.domain.RiskRecordEntity;
import com.cargoair.sms.risk.domain.RiskReviewEntity;
import com.cargoair.sms.risk.repository.RiskActionRepository;
import com.cargoair.sms.risk.repository.RiskAssessmentRepository;
import com.cargoair.sms.risk.repository.RiskRecordRepository;
import com.cargoair.sms.risk.repository.RiskReviewRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
public class RiskReviewCommandService {

    private final RiskRecordRepository riskRecordRepository;
    private final RiskReviewRepository riskReviewRepository;
    private final RiskAssessmentRepository riskAssessmentRepository;
    private final RiskActionRepository riskActionRepository;
    private final AccessControlService accessControlService;
    private final RiskCommandSupport support;
    private final RiskViewAssembler viewAssembler;
    private final RiskViewSupport viewSupport;

    public RiskReviewCommandService(RiskRecordRepository riskRecordRepository,
                                    RiskReviewRepository riskReviewRepository,
                                    RiskAssessmentRepository riskAssessmentRepository,
                                    RiskActionRepository riskActionRepository,
                                    AccessControlService accessControlService,
                                    RiskCommandSupport support,
                                    RiskViewAssembler viewAssembler,
                                    RiskViewSupport viewSupport) {
        this.riskRecordRepository = riskRecordRepository;
        this.riskReviewRepository = riskReviewRepository;
        this.riskAssessmentRepository = riskAssessmentRepository;
        this.riskActionRepository = riskActionRepository;
        this.accessControlService = accessControlService;
        this.support = support;
        this.viewAssembler = viewAssembler;
        this.viewSupport = viewSupport;
    }

    @Transactional
    public RiskReviewSummary createReview(String username,
                                          String riskNo,
                                          RiskReviewCommand command) {
        accessControlService.requirePermission(username, RiskPermissions.PERMISSION_REVIEW_CREATE);
        RiskRecordEntity risk = riskRecordRepository.findByRiskNo(riskNo).orElseThrow();
        if (!"REASSESSING".equals(risk.getRiskStatus())) {
            throw new IllegalStateException("当前风险不在风险复评阶段");
        }
        RiskReviewEntity review = new RiskReviewEntity();
        review.setReviewNo(support.nextNo("RR"));
        review.setRiskId(risk.getId());
        review.setResidualSeverityScore(command.residualSeverityScore());
        review.setResidualLikelihoodScore(command.residualLikelihoodScore());
        review.setResidualRiskLevel(support.resolveRiskLevel(command.residualSeverityScore(), command.residualLikelihoodScore()));
        review.setReviewConclusion(command.reviewConclusion());
        review.setArchiveRecommendedFlag(command.archiveRecommended() ? 1 : 0);
        review.setReviewedBy(accessControlService.resolveUserId(username));
        riskReviewRepository.save(review);
        risk.setRiskStatus(command.archiveRecommended() && !"HIGH".equals(review.getResidualRiskLevel()) ? "REASSESSING" : "ACTION_PENDING");
        riskRecordRepository.save(risk);
        return viewAssembler.toReviewSummaryResponse(review, Map.of(risk.getId(), risk));
    }

    @Transactional
    public RiskDetail archiveRisk(String username,
                                  String riskNo,
                                  ArchiveRiskCommand command) {
        accessControlService.requireAnyPermission(username, RiskPermissions.PERMISSION_RISK_ARCHIVE, RiskPermissions.PERMISSION_REVIEW_ARCHIVE);
        RiskRecordEntity risk = riskRecordRepository.findByRiskNo(riskNo).orElseThrow();
        if (!"REASSESSING".equals(risk.getRiskStatus())) {
            throw new IllegalStateException("当前风险不允许归档");
        }
        RiskReviewEntity latestReview = riskReviewRepository.findByRiskIdOrderByCreatedAtAsc(risk.getId()).stream()
                .reduce((left, right) -> right)
                .orElseThrow(() -> new IllegalStateException("风险归档前必须先完成复评"));
        if (latestReview.getArchiveRecommendedFlag() != 1 || "HIGH".equals(latestReview.getResidualRiskLevel())) {
            throw new IllegalStateException("当前复评结论不允许归档风险");
        }
        risk.setRiskStatus("ARCHIVED");
        if (command.comment() != null && !command.comment().isBlank()) {
            risk.setDescription((risk.getDescription() == null ? "" : risk.getDescription() + System.lineSeparator()) + "归档说明：" + command.comment().trim());
        }
        riskRecordRepository.save(risk);
        return buildRiskDetail(risk);
    }

    private RiskDetail buildRiskDetail(RiskRecordEntity risk) {
        List<RiskAssessmentEntity> assessments = riskAssessmentRepository.findByRiskIdOrderByCreatedAtAsc(risk.getId());
        List<RiskActionEntity> actions = riskActionRepository.findByRiskIdOrderByCreatedAtAsc(risk.getId());
        List<RiskReviewEntity> reviews = riskReviewRepository.findByRiskIdOrderByCreatedAtAsc(risk.getId());
        return viewAssembler.buildRiskDetail(risk, assessments, actions, reviews, viewSupport.loadUserMap());
    }
}


package com.cargoair.sms.risk.application.command;

import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.risk.application.RiskCommandSupport;
import com.cargoair.sms.risk.application.RiskPermissions;
import com.cargoair.sms.risk.application.RiskAssessmentCommand;
import com.cargoair.sms.risk.application.RiskApprovalCommand;
import com.cargoair.sms.risk.application.RiskDetail;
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
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

@Service
public class RiskAssessmentCommandService {

    private final RiskRecordRepository riskRecordRepository;
    private final RiskAssessmentRepository riskAssessmentRepository;
    private final RiskActionRepository riskActionRepository;
    private final RiskReviewRepository riskReviewRepository;
    private final AccessControlService accessControlService;
    private final RiskCommandSupport support;
    private final RiskViewAssembler viewAssembler;
    private final RiskViewSupport viewSupport;

    public RiskAssessmentCommandService(RiskRecordRepository riskRecordRepository,
                                        RiskAssessmentRepository riskAssessmentRepository,
                                        RiskActionRepository riskActionRepository,
                                        RiskReviewRepository riskReviewRepository,
                                        AccessControlService accessControlService,
                                        RiskCommandSupport support,
                                        RiskViewAssembler viewAssembler,
                                        RiskViewSupport viewSupport) {
        this.riskRecordRepository = riskRecordRepository;
        this.riskAssessmentRepository = riskAssessmentRepository;
        this.riskActionRepository = riskActionRepository;
        this.riskReviewRepository = riskReviewRepository;
        this.accessControlService = accessControlService;
        this.support = support;
        this.viewAssembler = viewAssembler;
        this.viewSupport = viewSupport;
    }

    @Transactional
    public RiskDetail submitAssessment(String username,
                                       String riskNo,
                                       RiskAssessmentCommand command) {
        accessControlService.requirePermission(username, RiskPermissions.PERMISSION_RISK_ASSESS);
        RiskRecordEntity risk = riskRecordRepository.findByRiskNo(riskNo).orElseThrow();
        if (risk.getRiskStatus() != null && !List.of("IDENTIFIED", "ASSESSING", "CREATED").contains(risk.getRiskStatus())) {
            throw new IllegalStateException("当前风险不在评估阶段");
        }
        RiskAssessmentEntity entity = new RiskAssessmentEntity();
        entity.setAssessmentNo(support.nextNo("RA"));
        entity.setRiskId(risk.getId());
        entity.setSeverityScore(command.severityScore());
        entity.setLikelihoodScore(command.likelihoodScore());
        entity.setRiskLevel(support.resolveRiskLevel(command.severityScore(), command.likelihoodScore()));
        entity.setAssessmentComment(command.assessmentComment());
        entity.setAssessedBy(accessControlService.resolveUserId(username));
        riskAssessmentRepository.save(entity);
        risk.setSeverityScore(command.severityScore());
        risk.setLikelihoodScore(command.likelihoodScore());
        risk.setRiskLevel(entity.getRiskLevel());
        risk.setRiskStatus("HIGH".equals(entity.getRiskLevel()) ? "APPROVAL_PENDING" : "ACTION_PENDING");
        riskRecordRepository.save(risk);
        return buildRiskDetail(risk);
    }

    @Transactional
    public RiskDetail approveRisk(String username,
                                  String riskNo,
                                  RiskApprovalCommand command) {
        accessControlService.requirePermission(username, RiskPermissions.PERMISSION_RISK_APPROVE);
        RiskRecordEntity risk = riskRecordRepository.findByRiskNo(riskNo).orElseThrow();
        if (!"APPROVAL_PENDING".equals(risk.getRiskStatus())) {
            throw new IllegalStateException("当前风险不在高风险审批阶段");
        }
        Long currentUserId = accessControlService.resolveUserId(username);
        if (!Objects.equals(risk.getManagerUserId(), currentUserId)) {
            throw new AccessDeniedException("当前用户不是该风险的审批负责人");
        }
        risk.setRiskStatus(command.approved() ? "ACTION_PENDING" : "ASSESSING");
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


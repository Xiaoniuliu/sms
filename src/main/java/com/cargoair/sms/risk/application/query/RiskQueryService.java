package com.cargoair.sms.risk.application.query;

import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.identity.application.IdentityQueryService;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.risk.application.HazardSummary;
import com.cargoair.sms.risk.application.RiskActionSummary;
import com.cargoair.sms.risk.application.RiskDetail;
import com.cargoair.sms.risk.application.RiskPermissions;
import com.cargoair.sms.risk.application.RiskReviewSummary;
import com.cargoair.sms.risk.application.RiskSummary;
import com.cargoair.sms.risk.application.RiskViewAssembler;
import com.cargoair.sms.risk.application.RiskViewSupport;
import com.cargoair.sms.risk.domain.HazardSourceEntity;
import com.cargoair.sms.risk.domain.RiskActionEntity;
import com.cargoair.sms.risk.domain.RiskAssessmentEntity;
import com.cargoair.sms.risk.domain.RiskRecordEntity;
import com.cargoair.sms.risk.domain.RiskReviewEntity;
import com.cargoair.sms.risk.repository.HazardSourceRepository;
import com.cargoair.sms.risk.repository.RiskActionRepository;
import com.cargoair.sms.risk.repository.RiskAssessmentRepository;
import com.cargoair.sms.risk.repository.RiskRecordRepository;
import com.cargoair.sms.risk.repository.RiskReviewRepository;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class RiskQueryService {

    private final HazardSourceRepository hazardSourceRepository;
    private final RiskRecordRepository riskRecordRepository;
    private final RiskActionRepository riskActionRepository;
    private final RiskAssessmentRepository riskAssessmentRepository;
    private final RiskReviewRepository riskReviewRepository;
    private final AccessControlService accessControlService;
    private final IdentityQueryService identityQueryService;
    private final RiskViewAssembler viewAssembler;
    private final RiskViewSupport viewSupport;

    public RiskQueryService(HazardSourceRepository hazardSourceRepository,
                            RiskRecordRepository riskRecordRepository,
                            RiskActionRepository riskActionRepository,
                            RiskAssessmentRepository riskAssessmentRepository,
                            RiskReviewRepository riskReviewRepository,
                            AccessControlService accessControlService,
                            IdentityQueryService identityQueryService,
                            RiskViewAssembler viewAssembler,
                            RiskViewSupport viewSupport) {
        this.hazardSourceRepository = hazardSourceRepository;
        this.riskRecordRepository = riskRecordRepository;
        this.riskActionRepository = riskActionRepository;
        this.riskAssessmentRepository = riskAssessmentRepository;
        this.riskReviewRepository = riskReviewRepository;
        this.accessControlService = accessControlService;
        this.identityQueryService = identityQueryService;
        this.viewAssembler = viewAssembler;
        this.viewSupport = viewSupport;
    }

    public List<HazardSummary> listHazards(String username) {
        accessControlService.requirePermission(username, RiskPermissions.PERMISSION_HAZARD_VIEW);
        return hazardSourceRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .map(viewAssembler::toHazardSummary)
                .toList();
    }

    public List<RiskSummary> listRisks(String username) {
        accessControlService.requirePermission(username, RiskPermissions.PERMISSION_RISK_VIEW);
        Map<Long, UserEntity> userMap = viewSupport.loadUserMap();
        return riskRecordRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .map(risk -> viewAssembler.toRiskSummaryResponse(risk, userMap))
                .toList();
    }

    public RiskDetail detail(String username, String riskNo) {
        accessControlService.requirePermission(username, RiskPermissions.PERMISSION_RISK_VIEW);
        return loadRiskDetail(riskNo);
    }

    public RiskDetail loadRiskDetail(String riskNo) {
        RiskRecordEntity risk = riskRecordRepository.findByRiskNo(riskNo).orElseThrow();
        Map<Long, UserEntity> userMap = viewSupport.loadUserMap();
        List<RiskAssessmentEntity> assessments = riskAssessmentRepository.findByRiskIdOrderByCreatedAtAsc(risk.getId());
        List<RiskActionEntity> actions = riskActionRepository.findByRiskIdOrderByCreatedAtAsc(risk.getId());
        List<RiskReviewEntity> reviews = riskReviewRepository.findByRiskIdOrderByCreatedAtAsc(risk.getId());
        return viewAssembler.buildRiskDetail(risk, assessments, actions, reviews, userMap);
    }

    public List<RiskActionSummary> listActions(String username) {
        accessControlService.requirePermission(username, RiskPermissions.PERMISSION_ACTION_VIEW);
        Long currentUserId = accessControlService.resolveUserId(username);
        Set<String> permissions = identityQueryService.permissionCodes(username);
        List<RiskActionEntity> visibleActions = riskActionRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .filter(action -> canViewAction(action, currentUserId, permissions))
                .toList();
        if (visibleActions.isEmpty()) {
            return List.of();
        }
        Map<Long, RiskRecordEntity> riskMap = viewSupport.loadRiskMap();
        Map<Long, UserEntity> userMap = viewSupport.loadUserMap();
        return visibleActions.stream()
                .map(action -> viewAssembler.toActionSummaryResponse(action, riskMap, userMap))
                .toList();
    }

    public List<RiskReviewSummary> listReviews(String username) {
        accessControlService.requirePermission(username, RiskPermissions.PERMISSION_REVIEW_VIEW);
        Map<Long, RiskRecordEntity> riskMap = viewSupport.loadRiskMap();
        return riskReviewRepository.findAll().stream()
                .sorted(Comparator.comparing(RiskReviewEntity::getCreatedAt).reversed())
                .map(review -> viewAssembler.toReviewSummaryResponse(review, riskMap))
                .toList();
    }

    private boolean canViewAction(com.cargoair.sms.risk.domain.RiskActionEntity action,
                                  Long currentUserId,
                                  Set<String> permissions) {
        if (permissions.contains(RiskPermissions.PERMISSION_RISK_VIEW)
                || permissions.contains(RiskPermissions.PERMISSION_ACTION_CREATE)) {
            return true;
        }
        return java.util.Objects.equals(action.getResponsibleUserId(), currentUserId)
                || java.util.Objects.equals(action.getVerifierUserId(), currentUserId);
    }
}


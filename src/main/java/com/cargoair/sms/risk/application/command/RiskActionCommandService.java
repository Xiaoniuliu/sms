package com.cargoair.sms.risk.application.command;

import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.risk.application.RiskCommandSupport;
import com.cargoair.sms.risk.application.RiskActionCreateCommand;
import com.cargoair.sms.risk.application.RiskActionResultCommand;
import com.cargoair.sms.risk.application.RiskActionSummary;
import com.cargoair.sms.risk.application.RiskActionVerifyCommand;
import com.cargoair.sms.risk.application.RiskPermissions;
import com.cargoair.sms.risk.application.RiskViewAssembler;
import com.cargoair.sms.risk.application.RiskViewSupport;
import com.cargoair.sms.risk.domain.RiskActionEntity;
import com.cargoair.sms.risk.domain.RiskRecordEntity;
import com.cargoair.sms.risk.repository.RiskActionRepository;
import com.cargoair.sms.risk.repository.RiskRecordRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
public class RiskActionCommandService {

    private final RiskRecordRepository riskRecordRepository;
    private final RiskActionRepository riskActionRepository;
    private final AccessControlService accessControlService;
    private final RiskCommandSupport support;
    private final RiskViewSupport viewSupport;
    private final RiskViewAssembler viewAssembler;

    public RiskActionCommandService(RiskRecordRepository riskRecordRepository,
                                    RiskActionRepository riskActionRepository,
                                    AccessControlService accessControlService,
                                    RiskCommandSupport support,
                                    RiskViewSupport viewSupport,
                                    RiskViewAssembler viewAssembler) {
        this.riskRecordRepository = riskRecordRepository;
        this.riskActionRepository = riskActionRepository;
        this.accessControlService = accessControlService;
        this.support = support;
        this.viewSupport = viewSupport;
        this.viewAssembler = viewAssembler;
    }

    @Transactional
    public RiskActionSummary createAction(String username,
                                          String riskNo,
                                          RiskActionCreateCommand command) {
        accessControlService.requirePermission(username, RiskPermissions.PERMISSION_ACTION_CREATE);
        RiskRecordEntity risk = riskRecordRepository.findByRiskNo(riskNo).orElseThrow();
        if (!List.of("ACTION_PENDING", "ACTION_IN_PROGRESS").contains(risk.getRiskStatus())) {
            throw new IllegalStateException("当前风险不允许下发控制措施");
        }
        RiskActionEntity action = new RiskActionEntity();
        action.setActionNo(support.nextNo("RM"));
        action.setRiskId(risk.getId());
        action.setActionTitle(command.actionTitle());
        action.setActionPlan(command.actionPlan());
        action.setResponsibleUserId(support.loadUser(command.responsibleUsername()).getId());
        action.setVerifierUserId(support.loadUser(command.verifierUsername()).getId());
        action.setDueDate(support.parseDateTime(command.dueDate()));
        action.setActionStatus("PENDING");
        riskActionRepository.save(action);
        risk.setRiskStatus("ACTION_IN_PROGRESS");
        riskRecordRepository.save(risk);
        Map<Long, UserEntity> userMap = viewSupport.loadUserMap();
        return viewAssembler.toActionSummaryResponse(action, Map.of(risk.getId(), risk), userMap);
    }

    @Transactional
    public RiskActionSummary submitActionResult(String username,
                                                String actionNo,
                                                RiskActionResultCommand command) {
        accessControlService.requirePermission(username, RiskPermissions.PERMISSION_ACTION_RESULT);
        RiskActionEntity action = riskActionRepository.findByActionNo(actionNo).orElseThrow();
        Long currentUserId = accessControlService.resolveUserId(username);
        if (!Objects.equals(action.getResponsibleUserId(), currentUserId)) {
            throw new AccessDeniedException("当前用户不是该控制措施的责任人");
        }
        if (!List.of("PENDING", "IN_PROGRESS", "REJECTED").contains(action.getActionStatus())) {
            throw new IllegalStateException("当前控制措施不允许提交执行结果");
        }
        action.setResultSummary(command.resultSummary());
        action.setEvidenceKey(command.evidenceKey());
        action.setResultSubmittedBy(currentUserId);
        action.setActionStatus("RESULT_SUBMITTED");
        riskActionRepository.save(action);
        RiskRecordEntity risk = riskRecordRepository.findById(action.getRiskId()).orElseThrow();
        risk.setRiskStatus("VERIFY_PENDING");
        riskRecordRepository.save(risk);
        Map<Long, UserEntity> userMap = viewSupport.loadUserMap();
        return viewAssembler.toActionSummaryResponse(action, Map.of(risk.getId(), risk), userMap);
    }

    @Transactional
    public RiskActionSummary verifyAction(String username,
                                          String actionNo,
                                          RiskActionVerifyCommand command) {
        accessControlService.requirePermission(username, RiskPermissions.PERMISSION_ACTION_VERIFY);
        RiskActionEntity action = riskActionRepository.findByActionNo(actionNo).orElseThrow();
        Long currentUserId = accessControlService.resolveUserId(username);
        if (!Objects.equals(action.getVerifierUserId(), currentUserId)) {
            throw new AccessDeniedException("当前用户不是该控制措施的验证人");
        }
        if (!"RESULT_SUBMITTED".equals(action.getActionStatus())) {
            throw new IllegalStateException("当前控制措施不在待验证状态");
        }
        RiskRecordEntity risk = riskRecordRepository.findById(action.getRiskId()).orElseThrow();
        if (command.approved()) {
            action.setActionStatus("VERIFIED");
            boolean allActionsVerified = riskActionRepository.findByRiskIdOrderByCreatedAtAsc(risk.getId()).stream()
                    .filter(item -> !Objects.equals(item.getId(), action.getId()))
                    .allMatch(item -> "VERIFIED".equals(item.getActionStatus()));
            risk.setRiskStatus(allActionsVerified ? "REASSESSING" : "ACTION_IN_PROGRESS");
        } else {
            action.setActionStatus("REJECTED");
            risk.setRiskStatus("ACTION_IN_PROGRESS");
        }
        action.setLastVerifyComment(command.comment());
        riskActionRepository.save(action);
        riskRecordRepository.save(risk);
        Map<Long, UserEntity> userMap = viewSupport.loadUserMap();
        return viewAssembler.toActionSummaryResponse(action, Map.of(risk.getId(), risk), userMap);
    }
}


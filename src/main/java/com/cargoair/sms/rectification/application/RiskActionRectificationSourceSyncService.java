package com.cargoair.sms.rectification.application;

import com.cargoair.sms.rectification.application.policy.RectificationSourcePolicy;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.risk.domain.RiskActionEntity;
import com.cargoair.sms.risk.domain.RiskRecordEntity;
import com.cargoair.sms.risk.repository.RiskActionRepository;
import com.cargoair.sms.risk.repository.RiskRecordRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class RiskActionRectificationSourceSyncService extends AbstractStatusMirroringRectificationSourceSyncService {

    private static final String STATUS_CLOSED = "CLOSED";
    private static final String RISK_STATUS_ACTION_IN_PROGRESS = "ACTION_IN_PROGRESS";
    private static final String RISK_STATUS_REASSESSING = "REASSESSING";
    private static final String RISK_ACTION_VERIFIED = "VERIFIED";

    private final RiskActionRepository riskActionRepository;
    private final RiskRecordRepository riskRecordRepository;

    public RiskActionRectificationSourceSyncService(RiskActionRepository riskActionRepository,
                                                    RiskRecordRepository riskRecordRepository) {
        this.riskActionRepository = riskActionRepository;
        this.riskRecordRepository = riskRecordRepository;
    }

    @Override
    public String sourceType() {
        return RectificationSourcePolicy.SOURCE_RISK_ACTION;
    }

    @Override
    public void afterVerification(RectificationTaskEntity task, Long verifierId, boolean passed, String comment) {
        synchronizeTaskStatus(task);
    }

    @Override
    protected void synchronizeTaskStatus(RectificationTaskEntity task) {
        if (task == null || task.getSourceNo() == null || task.getSourceNo().isBlank()) {
            return;
        }
        RiskActionEntity action = riskActionRepository.findByActionNo(task.getSourceNo()).orElse(null);
        if (action == null) {
            return;
        }
        String targetActionStatus = STATUS_CLOSED.equals(task.getTaskStatus())
                ? RISK_ACTION_VERIFIED
                : task.getTaskStatus();
        if (!targetActionStatus.equals(action.getActionStatus())) {
            action.setActionStatus(targetActionStatus);
            riskActionRepository.save(action);
        }
        synchronizeRiskStatus(action);
    }

    private void synchronizeRiskStatus(RiskActionEntity action) {
        RiskRecordEntity risk = riskRecordRepository.findById(action.getRiskId()).orElse(null);
        if (risk == null || isTerminalRiskStatus(risk.getRiskStatus())) {
            return;
        }
        String targetRiskStatus = RISK_ACTION_VERIFIED.equals(action.getActionStatus()) && allActionsVerified(action.getRiskId())
                ? RISK_STATUS_REASSESSING
                : RISK_STATUS_ACTION_IN_PROGRESS;
        if (!targetRiskStatus.equals(risk.getRiskStatus())) {
            risk.setRiskStatus(targetRiskStatus);
            riskRecordRepository.save(risk);
        }
    }

    private boolean allActionsVerified(Long riskId) {
        List<RiskActionEntity> actions = riskActionRepository.findByRiskIdOrderByCreatedAtAsc(riskId);
        return !actions.isEmpty()
                && actions.stream()
                .filter(action -> action.getDeletedFlag() == null || action.getDeletedFlag() == 0)
                .allMatch(action -> RISK_ACTION_VERIFIED.equals(action.getActionStatus()));
    }

    private boolean isTerminalRiskStatus(String status) {
        return "ARCHIVED".equals(status) || "VOIDED".equals(status);
    }
}

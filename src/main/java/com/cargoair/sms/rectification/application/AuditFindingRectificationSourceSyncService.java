package com.cargoair.sms.rectification.application;

import com.cargoair.sms.rectification.application.policy.RectificationSourcePolicy;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import org.springframework.stereotype.Service;

@Service
public class AuditFindingRectificationSourceSyncService extends AbstractStatusMirroringRectificationSourceSyncService {

    private final AuditFindingRectificationStatusSyncService auditFindingStatusSyncService;

    public AuditFindingRectificationSourceSyncService(AuditFindingRectificationStatusSyncService auditFindingStatusSyncService) {
        this.auditFindingStatusSyncService = auditFindingStatusSyncService;
    }

    @Override
    public String sourceType() {
        return RectificationSourcePolicy.SOURCE_AUDIT_FINDING;
    }

    @Override
    public void afterVerification(RectificationTaskEntity task, Long verifierId, boolean passed, String comment) {
        synchronizeTaskStatus(task);
    }

    @Override
    protected void synchronizeTaskStatus(RectificationTaskEntity task) {
        auditFindingStatusSyncService.synchronizeByFindingNo(task.getSourceNo(), task.getTaskStatus());
    }
}

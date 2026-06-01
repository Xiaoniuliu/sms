package com.cargoair.sms.rectification.application;

import com.cargoair.sms.audit.domain.AuditExecutionEntity;
import com.cargoair.sms.audit.domain.AuditFindingEntity;
import com.cargoair.sms.audit.domain.AuditPlanEntity;
import com.cargoair.sms.audit.repository.AuditExecutionRepository;
import com.cargoair.sms.audit.repository.AuditFindingRepository;
import com.cargoair.sms.audit.repository.AuditPlanRepository;
import org.springframework.stereotype.Service;

@Service
public class AuditFindingVerificationResolver {

    private final AuditFindingRepository auditFindingRepository;
    private final AuditExecutionRepository auditExecutionRepository;
    private final AuditPlanRepository auditPlanRepository;

    public AuditFindingVerificationResolver(AuditFindingRepository auditFindingRepository,
                                            AuditExecutionRepository auditExecutionRepository,
                                            AuditPlanRepository auditPlanRepository) {
        this.auditFindingRepository = auditFindingRepository;
        this.auditExecutionRepository = auditExecutionRepository;
        this.auditPlanRepository = auditPlanRepository;
    }

    public Long resolveVerifierId(String findingNo) {
        AuditFindingEntity finding = auditFindingRepository.findByFindingNo(findingNo).orElse(null);
        if (finding == null) {
            return null;
        }
        AuditExecutionEntity execution = auditExecutionRepository.findById(finding.getExecutionId()).orElse(null);
        if (execution != null && execution.getStartedBy() != null) {
            return execution.getStartedBy();
        }
        return auditPlanRepository.findByPlanNo(finding.getPlanNo())
                .map(AuditPlanEntity::getOwnerUserId)
                .orElse(null);
    }
}

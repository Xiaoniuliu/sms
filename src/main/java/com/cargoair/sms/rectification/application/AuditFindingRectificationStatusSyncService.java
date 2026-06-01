package com.cargoair.sms.rectification.application;

import com.cargoair.sms.audit.domain.AuditFindingEntity;
import com.cargoair.sms.audit.repository.AuditFindingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Objects;

@Service
public class AuditFindingRectificationStatusSyncService {

    private final AuditFindingRepository auditFindingRepository;

    public AuditFindingRectificationStatusSyncService(AuditFindingRepository auditFindingRepository) {
        this.auditFindingRepository = auditFindingRepository;
    }

    @Transactional
    public void synchronizeByFindingNo(String findingNo, String taskStatus) {
        AuditFindingEntity finding = auditFindingRepository.findByFindingNo(findingNo).orElse(null);
        synchronize(finding, taskStatus);
    }

    @Transactional
    public void synchronize(AuditFindingEntity finding, String taskStatus) {
        if (finding == null || isTerminal(finding)) {
            return;
        }
        String nextStatus = deriveFindingStatus(taskStatus, finding.getFindingStatus());
        if (!Objects.equals(nextStatus, finding.getFindingStatus())
                || !Objects.equals(taskStatus, finding.getRectificationStatus())) {
            finding.setFindingStatus(nextStatus);
            finding.setRectificationStatus(taskStatus);
            auditFindingRepository.save(finding);
        }
    }

    private boolean isTerminal(AuditFindingEntity finding) {
        return "CLOSED".equals(finding.getFindingStatus()) || "VOIDED".equals(finding.getFindingStatus());
    }

    private String deriveFindingStatus(String taskStatus, String currentFindingStatus) {
        return switch (taskStatus) {
            case "CLOSED" -> "RECHECK_PENDING";
            case "PENDING_PLAN_SUBMIT",
                    "PENDING_PLAN_APPROVAL",
                    "PENDING_SAFETY_OFFICE_PLAN_APPROVAL",
                    "IMPLEMENTING",
                    "REJECTED_TO_IMPLEMENT",
                    "PENDING_COMPLETION_APPROVAL",
                    "PENDING_DEPARTMENT_JUDGMENT",
                    "PENDING_DEPARTMENT_OWNER_APPROVAL",
                    "PENDING_SAFETY_AUDITOR_ASSIGNMENT",
                    "PENDING_SAFETY_AUDITOR_CERTIFICATION",
                    "PENDING_OFFICE_LEADER_FINAL_APPROVAL",
                    "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL",
                    "PENDING_VERIFICATION",
                    "PENDING_ACCEPT",
                    "PENDING_INTERNAL_ASSIGN",
                    "RETURNED_TO_ASSIGNMENT" -> "ACTION_IN_PROGRESS";
            default -> currentFindingStatus;
        };
    }
}

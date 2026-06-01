package com.cargoair.sms.workbench.projection;

import com.cargoair.sms.audit.repository.AuditFindingRepository;
import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.rectification.application.AuditFindingVerificationResolver;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;

@Service
public class AuditTodoProjectionService {

    private static final String PERMISSION_AUDIT_FINDING_RECHECK = "sms:audit-finding:recheck";

    private final AuditFindingRepository auditFindingRepository;
    private final AuditFindingVerificationResolver auditFindingVerificationResolver;

    public AuditTodoProjectionService(AuditFindingRepository auditFindingRepository,
                                      AuditFindingVerificationResolver auditFindingVerificationResolver) {
        this.auditFindingRepository = auditFindingRepository;
        this.auditFindingVerificationResolver = auditFindingVerificationResolver;
    }

    public List<TodoProjectionRow> project(UserEntity currentUser, Set<String> permissions) {
        if (!permissions.contains(PERMISSION_AUDIT_FINDING_RECHECK)) {
            return List.of();
        }
        String currentUserId = String.valueOf(currentUser.getId());
        return auditFindingRepository.findByDeletedFlagOrderByCreatedAtDesc(0).stream()
                .filter(finding -> "RECHECK_PENDING".equals(finding.getFindingStatus()))
                .filter(finding -> currentUserId.equals(String.valueOf(auditFindingVerificationResolver.resolveVerifierId(finding.getFindingNo()))))
                .map(finding -> new TodoProjectionRow(
                        "AUDIT_FINDING",
                        "AUDIT_FINDING",
                        finding.getFindingNo(),
                        finding.getFindingTitle(),
                        "AUDIT_FINDING",
                        finding.getFindingNo(),
                        finding.getRectificationTaskNo() == null ? "" : finding.getRectificationTaskNo(),
                        finding.getFindingStatus(),
                        finding.getFindingStatus(),
                        "审核问题待复核",
                        finding.getCreatedAt(),
                        "/audit/rechecks"
                ))
                .toList();
    }
}

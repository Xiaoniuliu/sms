package com.cargoair.sms.audit.application.transition;

import org.springframework.stereotype.Service;

import java.util.LinkedHashSet;
import java.util.Set;

@Service
public class AuditFindingTransitionOrchestrator {

    public Set<String> allowedNextFlows(String findingStatus) {
        if (findingStatus == null || findingStatus.isBlank()) {
            return Set.of();
        }
        return switch (findingStatus.trim().toUpperCase()) {
            case "OPEN", "VERIFIED" -> {
                LinkedHashSet<String> flows = new LinkedHashSet<>();
                flows.add("RECTIFICATION");
                flows.add("RISK");
                yield flows;
            }
            default -> Set.of();
        };
    }

    public void requireFlowAllowed(String findingStatus, String nextFlow) {
        if (!allowedNextFlows(findingStatus).contains(nextFlow)) {
            throw new IllegalStateException("当前审核问题状态不允许流转到 " + nextFlow);
        }
    }
}

package com.cargoair.sms.report.application.transition;

import com.cargoair.sms.report.domain.ReportStatus;
import org.springframework.stereotype.Service;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
public class ReportTransitionPolicy {

    public List<String> allowedTransitions(ReportStatus status) {
        return switch (status) {
            case SUBMITTED -> List.of("REVIEW_APPROVE", "REVIEW_REJECT");
            case MANDATORY_FORM_PENDING -> List.of("COMPLETE_MANDATORY_FORM");
            case UNDER_REVIEW -> List.of("ASSIGN_TO_DEPT");
            case DEPT_ASSIGNED -> List.of("DEPT_ACCEPT");
            case INTERNAL_DISPATCHED -> List.of("INTERNAL_ASSIGN", "SUBMIT_PLAN");
            case PLAN_PENDING_APPROVAL -> List.of("APPROVE_PLAN", "REJECT_PLAN");
            case IMPLEMENTING, RECTIFYING, ASSIGNED -> List.of("SUBMIT_RESULT");
            case COMPLETION_PENDING_APPROVAL -> List.of("APPROVE_COMPLETION", "REJECT_COMPLETION");
            case PENDING_VERIFICATION -> List.of("VERIFY_PASS", "VERIFY_REJECT");
            default -> List.of();
        };
    }

    public Set<String> allowedNextFlows(String reportStatus) {
        if (reportStatus == null || reportStatus.isBlank()) {
            return Set.of();
        }
        try {
            return allowedNextFlows(ReportStatus.valueOf(reportStatus.trim().toUpperCase()));
        } catch (IllegalArgumentException ex) {
            return Set.of();
        }
    }

    public Set<String> allowedNextFlows(ReportStatus status) {
        LinkedHashSet<String> flows = new LinkedHashSet<>();
        if (status == ReportStatus.UNDER_REVIEW) {
            flows.add("RECTIFICATION");
            flows.add("RISK");
            return flows;
        }
        if (status == ReportStatus.DEPT_ASSIGNED
                || status == ReportStatus.INTERNAL_DISPATCHED
                || status == ReportStatus.PLAN_PENDING_APPROVAL
                || status == ReportStatus.PENDING_SAFETY_OFFICE_PLAN_APPROVAL
                || status == ReportStatus.IMPLEMENTING
                || status == ReportStatus.COMPLETION_PENDING_APPROVAL
                || status == ReportStatus.PENDING_DEPARTMENT_JUDGMENT
                || status == ReportStatus.PENDING_DEPARTMENT_OWNER_APPROVAL
                || status == ReportStatus.PENDING_SAFETY_AUDITOR_ASSIGNMENT
                || status == ReportStatus.PENDING_SAFETY_AUDITOR_CERTIFICATION
                || status == ReportStatus.PENDING_OFFICE_LEADER_FINAL_APPROVAL
                || status == ReportStatus.PENDING_SYSTEM_OWNER_CLOSE_APPROVAL
                || status == ReportStatus.PENDING_VERIFICATION
                || status == ReportStatus.CLOSED) {
            flows.add("RECTIFICATION");
        }
        return flows;
    }
}

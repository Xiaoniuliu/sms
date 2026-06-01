package com.cargoair.sms.report.application.transition;

import com.cargoair.sms.report.application.ReportRectificationSyncPort;
import com.cargoair.sms.report.domain.ReportDisposalEntity;
import com.cargoair.sms.report.domain.ReportEntity;
import com.cargoair.sms.report.domain.ReportStatus;
import com.cargoair.sms.report.repository.ReportDisposalRepository;
import com.cargoair.sms.report.repository.ReportRepository;
import com.cargoair.sms.rectification.application.RectificationReportTaskQueryPort;
import com.cargoair.sms.shared.bizlog.BusinessActionLogService;
import com.cargoair.sms.shared.flow.BusinessFlowType;
import com.cargoair.sms.shared.relation.BusinessRelationService;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

@Service
public class ReportTransitionOrchestrator implements ReportRectificationSyncPort {

    private final ReportRepository reportRepository;
    private final ReportDisposalRepository reportDisposalRepository;
    private final RectificationReportTaskQueryPort rectificationReportTaskQueryPort;
    private final BusinessRelationService businessRelationService;
    private final BusinessActionLogService businessActionLogService;

    public ReportTransitionOrchestrator(ReportRepository reportRepository,
                                        ReportDisposalRepository reportDisposalRepository,
                                        RectificationReportTaskQueryPort rectificationReportTaskQueryPort,
                                        BusinessRelationService businessRelationService,
                                        BusinessActionLogService businessActionLogService) {
        this.reportRepository = reportRepository;
        this.reportDisposalRepository = reportDisposalRepository;
        this.rectificationReportTaskQueryPort = rectificationReportTaskQueryPort;
        this.businessRelationService = businessRelationService;
        this.businessActionLogService = businessActionLogService;
    }

    @Transactional
    public void registerRectificationTransition(String reportNo,
                                                String taskNo,
                                                Long operatorId,
                                                Long targetUserId,
                                                String fromStatus,
                                                String toStatus,
                                                String comment) {
        if (taskNo == null || taskNo.isBlank()) {
            return;
        }
        businessRelationService.link(
                BusinessFlowType.REPORT,
                reportNo,
                BusinessFlowType.RECTIFICATION,
                taskNo,
                "RECTIFICATION_SOURCE",
                operatorId
        );
        businessActionLogService.record(
                BusinessFlowType.REPORT,
                reportNo,
                taskNo,
                "HANDOFF_TO_RECTIFICATION",
                fromStatus,
                toStatus,
                operatorId,
                targetUserId,
                comment
        );
    }

    @Transactional
    public void registerRiskConversion(String reportNo, String riskNo, Long operatorUserId) {
        businessRelationService.link(
                BusinessFlowType.REPORT,
                reportNo,
                BusinessFlowType.RISK,
                riskNo,
                "REPORT_TO_RISK",
                operatorUserId
        );
        businessActionLogService.record(
                BusinessFlowType.REPORT,
                reportNo,
                riskNo,
                "CONVERT_TO_RISK",
                ReportStatus.UNDER_REVIEW.name(),
                "RISK_CREATED",
                operatorUserId,
                null,
                "converted report to risk"
        );
    }

    @Transactional
    @Override
    public void markInternalAssigned(String reportNo, Long operatorId, Long assigneeId, Long approverId, String comment) {
        ReportEntity report = load(reportNo);
        requireStatus(report, ReportStatus.INTERNAL_DISPATCHED);
        report.setCurrentAssigneeId(assigneeId);
        report.setDepartmentApproverId(approverId);
        report.setReportStatus(ReportStatus.INTERNAL_DISPATCHED);
        reportRepository.save(report);
        createDisposal(report.getId(), "INTERNAL_ASSIGN", "SUCCESS", ReportStatus.INTERNAL_DISPATCHED.name(), ReportStatus.INTERNAL_DISPATCHED.name(), operatorId, report.getCurrentOrgId(), assigneeId, comment);
    }

    @Transactional
    @Override
    public void markDepartmentAccepted(String reportNo, Long operatorId, String comment) {
        ReportEntity report = load(reportNo);
        requireStatus(report, ReportStatus.DEPT_ASSIGNED);
        requireAssignedOperator(report.getDepartmentContactId(), operatorId, "当前报告未流转到该系统接口人");
        ReportStatus before = report.getReportStatus();
        report.setReportStatus(ReportStatus.INTERNAL_DISPATCHED);
        reportRepository.save(report);
        createDisposal(report.getId(), "DEPT_ACCEPT", "SUCCESS", before.name(), ReportStatus.INTERNAL_DISPATCHED.name(), operatorId, report.getCurrentOrgId(), report.getDepartmentContactId(), comment);
    }

    @Transactional
    @Override
    public void markResponsibilityReturned(String reportNo, Long operatorId, String comment) {
        ReportEntity report = load(reportNo);
        requireStatus(report, ReportStatus.DEPT_ASSIGNED);
        requireAssignedOperator(report.getDepartmentContactId(), operatorId, "当前报告未流转到该系统接口人");
        ReportStatus before = report.getReportStatus();
        Long reassignmentUserId = findLatestAssignmentOperator(report);
        report.setReportStatus(ReportStatus.UNDER_REVIEW);
        report.setCurrentAssigneeId(reassignmentUserId);
        report.setDepartmentContactId(null);
        report.setDepartmentApproverId(null);
        reportRepository.save(report);
        createDisposal(
                report.getId(),
                "DEPARTMENT_RESPONSIBILITY_REJECT",
                "REJECT",
                before.name(),
                ReportStatus.UNDER_REVIEW.name(),
                operatorId,
                report.getCurrentOrgId(),
                reassignmentUserId,
                comment);
    }

    @Transactional
    @Override
    public void markPlanSubmitted(String reportNo, Long operatorId, String comment) {
        ReportEntity report = load(reportNo);
        requireStatus(report, ReportStatus.INTERNAL_DISPATCHED);
        requireAssignedOperator(report.getCurrentAssigneeId(), operatorId, "当前报告未流转到该整改责任人");
        ReportStatus before = report.getReportStatus();
        report.setReportStatus(ReportStatus.PLAN_PENDING_APPROVAL);
        report.setCurrentAssigneeId(report.getDepartmentApproverId());
        reportRepository.save(report);
        createDisposal(report.getId(), "SUBMIT_PLAN", "SUCCESS", before.name(), ReportStatus.PLAN_PENDING_APPROVAL.name(), operatorId, report.getCurrentOrgId(), report.getDepartmentApproverId(), comment);
    }

    @Transactional
    @Override
    public void markPlanApproved(String reportNo, Long operatorId, boolean approved, String comment) {
        ReportEntity report = load(reportNo);
        requireStatus(report, ReportStatus.PLAN_PENDING_APPROVAL);
        requireAssignedOperator(report.getDepartmentApproverId(), operatorId, "当前报告未流转到该审批负责人");
        ReportStatus before = report.getReportStatus();
        ReportStatus after = approved ? ReportStatus.PENDING_SAFETY_OFFICE_PLAN_APPROVAL : ReportStatus.INTERNAL_DISPATCHED;
        report.setReportStatus(after);
        report.setCurrentAssigneeId(findRectificationAssignee(reportNo));
        reportRepository.save(report);
        createDisposal(report.getId(), approved ? "APPROVE_PLAN" : "REJECT_PLAN", approved ? "SUCCESS" : "REJECT", before.name(), after.name(), operatorId, report.getCurrentOrgId(), report.getDepartmentApproverId(), comment);
    }

    @Transactional
    @Override
    public void markResultSubmitted(String reportNo, Long operatorId, String comment) {
        ReportEntity report = load(reportNo);
        if (!List.of(ReportStatus.IMPLEMENTING, ReportStatus.RECTIFYING, ReportStatus.ASSIGNED).contains(report.getReportStatus())) {
            throw new IllegalStateException("报告 " + report.getReportNo() + " 当前不允许提交整改结果，状态为 " + report.getReportStatus());
        }
        requireAssignedOperator(report.getCurrentAssigneeId(), operatorId, "当前报告未流转到该整改责任人");
        ReportStatus before = report.getReportStatus();
        report.setReportStatus(ReportStatus.COMPLETION_PENDING_APPROVAL);
        report.setCurrentAssigneeId(report.getDepartmentApproverId());
        reportRepository.save(report);
        createDisposal(report.getId(), "SUBMIT_RESULT", "SUCCESS", before.name(), ReportStatus.COMPLETION_PENDING_APPROVAL.name(), operatorId, report.getCurrentOrgId(), report.getDepartmentApproverId(), comment);
    }

    @Transactional
    @Override
    public void markCompletionApproved(String reportNo, Long operatorId, boolean approved, String comment) {
        ReportEntity report = load(reportNo);
        requireStatus(report, ReportStatus.COMPLETION_PENDING_APPROVAL);
        requireAssignedOperator(report.getDepartmentApproverId(), operatorId, "当前报告未流转到该审批负责人");
        ReportStatus before = report.getReportStatus();
        ReportStatus after = approved ? ReportStatus.PENDING_DEPARTMENT_JUDGMENT : ReportStatus.IMPLEMENTING;
        report.setReportStatus(after);
        report.setCurrentAssigneeId(approved ? report.getDepartmentContactId() : findRectificationAssignee(reportNo));
        reportRepository.save(report);
        createDisposal(report.getId(), approved ? "APPROVE_COMPLETION" : "REJECT_COMPLETION", approved ? "SUCCESS" : "REJECT", before.name(), after.name(), operatorId, report.getCurrentOrgId(), report.getDepartmentApproverId(), comment);
    }

    @Transactional
    @Override
    public void mirrorRectificationStatus(String reportNo,
                                          Long operatorId,
                                          Long targetUserId,
                                          String taskStatus,
                                          String actionCode,
                                          String actionResult,
                                          String comment) {
        ReportEntity report = load(reportNo);
        ReportStatus before = report.getReportStatus();
        ReportStatus after = toReportStatus(taskStatus);
        report.setReportStatus(after);
        report.setCurrentAssigneeId(targetUserId);
        reportRepository.save(report);
        createDisposal(report.getId(), actionCode, actionResult, before.name(), after.name(), operatorId, report.getCurrentOrgId(), targetUserId, comment);
    }

    private ReportStatus toReportStatus(String rectificationStatus) {
        return switch (rectificationStatus) {
            case "PENDING_PLAN_SUBMIT" -> ReportStatus.INTERNAL_DISPATCHED;
            case "PENDING_PLAN_APPROVAL" -> ReportStatus.PLAN_PENDING_APPROVAL;
            case "PENDING_COMPLETION_APPROVAL" -> ReportStatus.COMPLETION_PENDING_APPROVAL;
            case "REJECTED_TO_IMPLEMENT" -> ReportStatus.IMPLEMENTING;
            default -> ReportStatus.valueOf(rectificationStatus);
        };
    }

    @Transactional
    @Override
    public void markVerified(String reportNo, Long operatorId, boolean passed, String comment) {
        ReportEntity report = load(reportNo);
        requireStatus(report, ReportStatus.PENDING_VERIFICATION);
        requireAssignedOperator(report.getCurrentAssigneeId(), operatorId, "当前报告未流转到该安全审计员");
        ReportStatus before = report.getReportStatus();
        ReportStatus after = passed ? ReportStatus.CLOSED : ReportStatus.IMPLEMENTING;
        report.setReportStatus(after);
        report.setCurrentAssigneeId(passed ? operatorId : findRectificationAssignee(reportNo));
        reportRepository.save(report);
        createDisposal(report.getId(), passed ? "VERIFY_PASS" : "VERIFY_REJECT", passed ? "SUCCESS" : "REJECT", before.name(), after.name(), operatorId, report.getCurrentOrgId(), report.getCurrentAssigneeId(), comment);
    }

    private ReportEntity load(String reportNo) {
        return reportRepository.findByReportNo(reportNo).orElseThrow();
    }

    private void createDisposal(Long reportId,
                                String actionCode,
                                String actionResult,
                                String fromStatus,
                                String toStatus,
                                Long operatorId,
                                Long targetOrgId,
                                Long targetUserId,
                                String comment) {
        ReportDisposalEntity disposal = new ReportDisposalEntity();
        disposal.setReportId(reportId);
        disposal.setActionCode(actionCode);
        disposal.setActionResult(actionResult);
        disposal.setFromStatus(fromStatus);
        disposal.setToStatus(toStatus);
        disposal.setOperatorId(operatorId);
        disposal.setTargetOrgId(targetOrgId);
        disposal.setTargetUserId(targetUserId);
        disposal.setActionComment(comment);
        reportDisposalRepository.save(disposal);
    }

    private void requireAssignedOperator(Long expectedUserId, Long actualUserId, String message) {
        if (expectedUserId == null || actualUserId == null || !expectedUserId.equals(actualUserId)) {
            throw new AccessDeniedException(message);
        }
    }

    private Long findRectificationAssignee(String reportNo) {
        return rectificationReportTaskQueryPort.findAssigneeIdForReport(reportNo);
    }

    private Long findSafetyVerifier(ReportEntity report) {
        return reportDisposalRepository.findByReportIdOrderByCreatedAtAsc(report.getId()).stream()
                .filter(disposal -> "ASSIGN_TO_DEPT".equals(disposal.getActionCode()))
                .map(ReportDisposalEntity::getOperatorId)
                .filter(Objects::nonNull)
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("报告缺少安全审计员，不能进入再认证"));
    }

    private Long findLatestAssignmentOperator(ReportEntity report) {
        return reportDisposalRepository.findByReportIdOrderByCreatedAtAsc(report.getId()).stream()
                .filter(disposal -> "ASSIGN_TO_DEPT".equals(disposal.getActionCode()))
                .map(ReportDisposalEntity::getOperatorId)
                .filter(Objects::nonNull)
                .reduce((previous, current) -> current)
                .orElseThrow(() -> new IllegalStateException("报告缺少责任分发记录，不能退回重新分发"));
    }

    private void requireStatus(ReportEntity report, ReportStatus expected) {
        if (report.getReportStatus() != expected) {
            throw new IllegalStateException("报告 " + report.getReportNo() + " 的状态必须为 " + expected + "，当前为 " + report.getReportStatus());
        }
    }
}

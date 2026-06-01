package com.cargoair.sms.report.application;

import com.cargoair.sms.report.api.ReportController;
import com.cargoair.sms.report.application.command.ReportAssignmentService;
import com.cargoair.sms.report.application.command.ReportReviewService;
import com.cargoair.sms.report.application.command.ReportSubmissionService;
import com.cargoair.sms.report.application.query.ReportQueryService;
import com.cargoair.sms.report.application.transition.ReportTransitionOrchestrator;
import com.cargoair.sms.report.domain.ReportDisposalEntity;
import com.cargoair.sms.report.domain.ReportEntity;
import com.cargoair.sms.report.repository.ReportDisposalRepository;
import com.cargoair.sms.report.repository.ReportRepository;
import com.cargoair.sms.rectification.application.RectificationInternalAssignCommand;
import com.cargoair.sms.rectification.application.RectificationReportPort;
import com.cargoair.sms.support.api.AttachmentStage;
import com.cargoair.sms.support.application.AttachmentCommandService;
import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
public class ReportApplicationService {

    private final ReportQueryService reportQueryService;
    private final ReportSubmissionService reportSubmissionService;
    private final ReportReviewService reportReviewService;
    private final ReportAssignmentService reportAssignmentService;
    private final ReportTransitionOrchestrator reportTransitionOrchestrator;
    private final RectificationReportPort rectificationReportPort;
    private final ReportRepository reportRepository;
    private final ReportDisposalRepository reportDisposalRepository;
    private final AttachmentCommandService attachmentCommandService;
    private final EntityManager entityManager;

    public ReportApplicationService(ReportQueryService reportQueryService,
                                    ReportSubmissionService reportSubmissionService,
                                    ReportReviewService reportReviewService,
                                    ReportAssignmentService reportAssignmentService,
                                    ReportTransitionOrchestrator reportTransitionOrchestrator,
                                    RectificationReportPort rectificationReportPort,
                                    ReportRepository reportRepository,
                                    ReportDisposalRepository reportDisposalRepository,
                                    AttachmentCommandService attachmentCommandService,
                                    EntityManager entityManager) {
        this.reportQueryService = reportQueryService;
        this.reportSubmissionService = reportSubmissionService;
        this.reportReviewService = reportReviewService;
        this.reportAssignmentService = reportAssignmentService;
        this.reportTransitionOrchestrator = reportTransitionOrchestrator;
        this.rectificationReportPort = rectificationReportPort;
        this.reportRepository = reportRepository;
        this.reportDisposalRepository = reportDisposalRepository;
        this.attachmentCommandService = attachmentCommandService;
        this.entityManager = entityManager;
    }

    public List<Map<String, Object>> list(String status, String type, String username, boolean onlyMine) {
        return reportQueryService.list(status, type, username, onlyMine);
    }

    public List<Map<String, Object>> list(String status, String type, String username, boolean onlyMine, boolean anonymizeNonOwned) {
        return reportQueryService.list(status, type, username, onlyMine, anonymizeNonOwned);
    }

    public Map<String, Object> detail(String reportNo) {
        return reportQueryService.detail(reportNo);
    }

    public Map<String, Object> detailForViewer(String reportNo, String username, boolean canViewSubmitterIdentity) {
        return reportQueryService.detailForViewer(reportNo, username, canViewSubmitterIdentity);
    }

    public Map<String, Object> detailForReporter(String reportNo, String username) {
        return reportQueryService.detailForReporter(reportNo, username);
    }

    public Map<String, Object> detailForVoluntaryViewer(String reportNo, String username) {
        return reportQueryService.detailForVoluntaryViewer(reportNo, username);
    }

    public Map<String, Object> submit(ReportController.SubmitReportRequest request, String username) {
        return reportSubmissionService.submit(request, username);
    }

    public Map<String, Object> review(String reportNo, ReportController.ReviewReportRequest request) {
        return reportReviewService.review(reportNo, request);
    }

    public Map<String, Object> completeMandatoryForm(String reportNo, ReportController.MandatoryFormCompletionRequest request) {
        return reportReviewService.completeMandatoryForm(reportNo, request);
    }

    public Map<String, Object> assignDepartment(String reportNo, ReportController.AssignReportRequest request, Long operatorId) {
        return reportAssignmentService.assignDepartment(reportNo, request, operatorId);
    }

    @Transactional
    public Map<String, Object> internalAssign(String reportNo, ReportController.InternalAssignRequest request) {
        Map<String, Object> rectificationResult = rectificationReportPort.internalAssignForReport(
                reportNo,
                new RectificationInternalAssignCommand(request.operatorId(), request.assigneeUserId(), request.comment(), List.of())
        );
        confirmInternalAssignAttachments(reportNo, request);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("reportNo", reportNo);
        result.putAll(rectificationResult);
        return result;
    }

    public void markInternalAssigned(String reportNo, Long operatorId, Long assigneeId, Long approverId, String comment) {
        reportTransitionOrchestrator.markInternalAssigned(reportNo, operatorId, assigneeId, approverId, comment);
    }

    public void markDepartmentAccepted(String reportNo, Long operatorId, String comment) {
        reportTransitionOrchestrator.markDepartmentAccepted(reportNo, operatorId, comment);
    }

    public void markPlanSubmitted(String reportNo, Long operatorId, String comment) {
        reportTransitionOrchestrator.markPlanSubmitted(reportNo, operatorId, comment);
    }

    public void markPlanApproved(String reportNo, Long operatorId, boolean approved, String comment) {
        reportTransitionOrchestrator.markPlanApproved(reportNo, operatorId, approved, comment);
    }

    public void markResultSubmitted(String reportNo, Long operatorId, String comment) {
        reportTransitionOrchestrator.markResultSubmitted(reportNo, operatorId, comment);
    }

    public void markCompletionApproved(String reportNo, Long operatorId, boolean approved, String comment) {
        reportTransitionOrchestrator.markCompletionApproved(reportNo, operatorId, approved, comment);
    }

    public void markVerified(String reportNo, Long operatorId, boolean passed, String comment) {
        reportTransitionOrchestrator.markVerified(reportNo, operatorId, passed, comment);
    }

    private void confirmInternalAssignAttachments(String reportNo, ReportController.InternalAssignRequest request) {
        if (request.attachmentNos() == null || request.attachmentNos().isEmpty()) {
            return;
        }
        Long operatorId = Long.parseLong(request.operatorId());
        Long assigneeId = Long.parseLong(request.assigneeUserId());
        ReportEntity report = reportRepository.findByReportNo(reportNo).orElseThrow();
        ReportDisposalEntity disposal = reportDisposalRepository.findByReportIdOrderByCreatedAtAsc(report.getId()).stream()
                .filter(item -> "INTERNAL_ASSIGN".equals(item.getActionCode()))
                .filter(item -> Objects.equals(item.getOperatorId(), operatorId))
                .filter(item -> Objects.equals(item.getTargetUserId(), assigneeId))
                .max(Comparator.comparing(this::disposalId))
                .orElseThrow(() -> new IllegalStateException("报告缺少内部分派流转记录，不能确认附件"));
        attachmentCommandService.confirmDrafts(
                "REPORT",
                reportNo,
                AttachmentStage.REPORT_INTERNAL_ASSIGN.name(),
                "RD-" + disposalId(disposal),
                operatorId,
                request.attachmentNos()
        );
    }

    private Long disposalId(ReportDisposalEntity disposal) {
        return (Long) entityManager.getEntityManagerFactory()
                .getPersistenceUnitUtil()
                .getIdentifier(disposal);
    }
}

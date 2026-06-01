package com.cargoair.sms.architecture;

import com.cargoair.sms.audit.domain.AuditExecutionEntity;
import com.cargoair.sms.audit.domain.AuditFindingEntity;
import com.cargoair.sms.audit.domain.AuditPlanEntity;
import com.cargoair.sms.audit.repository.AuditExecutionRepository;
import com.cargoair.sms.audit.repository.AuditFindingRepository;
import com.cargoair.sms.audit.repository.AuditPlanRepository;
import com.cargoair.sms.event.domain.EventActionEntity;
import com.cargoair.sms.event.domain.EventCaseEntity;
import com.cargoair.sms.event.repository.EventActionRepository;
import com.cargoair.sms.event.repository.EventCaseRepository;
import com.cargoair.sms.rectification.application.policy.RectificationSourcePolicy;
import com.cargoair.sms.rectification.application.query.RectificationQueryService;
import com.cargoair.sms.rectification.domain.RectificationFeedbackEntity;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.rectification.domain.RectificationVerifyEntity;
import com.cargoair.sms.rectification.repository.RectificationFeedbackRepository;
import com.cargoair.sms.rectification.repository.RectificationTaskRepository;
import com.cargoair.sms.rectification.repository.RectificationVerifyRepository;
import com.cargoair.sms.report.domain.ReportEntity;
import com.cargoair.sms.report.domain.ReportStatus;
import com.cargoair.sms.report.domain.ReportType;
import com.cargoair.sms.report.repository.ReportRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Transactional
class RectificationEngineSourceTypeIntegrationTests {

    @Autowired
    private RectificationQueryService rectificationQueryService;

    @Autowired
    private RectificationTaskRepository rectificationTaskRepository;

    @Autowired
    private RectificationFeedbackRepository rectificationFeedbackRepository;

    @Autowired
    private RectificationVerifyRepository rectificationVerifyRepository;

    @Autowired
    private ReportRepository reportRepository;

    @Autowired
    private AuditPlanRepository auditPlanRepository;

    @Autowired
    private AuditExecutionRepository auditExecutionRepository;

    @Autowired
    private AuditFindingRepository auditFindingRepository;

    @Autowired
    private EventCaseRepository eventCaseRepository;

    @Autowired
    private EventActionRepository eventActionRepository;

    @Autowired
    private RectificationSourcePolicy rectificationSourcePolicy;

    @Test
    void shouldExposeExplicitSharedEngineSourceTypesContract() {
        assertThat(rectificationSourcePolicy.supportedSourceTypes())
                .containsExactly(
                        RectificationSourcePolicy.SOURCE_REPORT,
                        RectificationSourcePolicy.SOURCE_AUDIT_FINDING,
                        RectificationSourcePolicy.SOURCE_EVENT_ACTION
                );
    }

    @Test
    void shouldResolveRectificationRowsAcrossSharedEngineSourceTypes() {
        RectificationTaskEntity reportTask = saveReportTask();
        RectificationTaskEntity auditTask = saveAuditFindingTask();
        RectificationTaskEntity eventTask = saveEventActionTask();

        List<Map<String, Object>> rows = rectificationQueryService.list(null);

        assertListRow(rows, reportTask.getTaskNo(), "货运隐患报告", "HAZARD", "10001");
        assertListRow(rows, auditTask.getTaskNo(), "叉车警示灯管理不到位", "AUDIT_FINDING", "10001");
        assertListRow(rows, eventTask.getTaskNo(), "事件调查样例 / 完善交接班复核机制", "EVENT_ACTION", "10001");
    }

    @Test
    void shouldBuildRectificationDetailWithHistoryAndTransitionsFromQueryService() {
        RectificationTaskEntity task = saveReportTask();
        task.setTaskStatus("PENDING_PLAN_APPROVAL");
        task.setPlanContent("更新检查单并完成岗位培训");
        task.setPlanDueDate(LocalDateTime.of(2026, 5, 20, 18, 0));
        rectificationTaskRepository.save(task);

        RectificationFeedbackEntity feedback = new RectificationFeedbackEntity();
        feedback.setTaskId(task.getId());
        feedback.setFeedbackNo("RF-QRY-001");
        feedback.setFeedbackType("PLAN");
        feedback.setFeedbackResult("更新检查单并完成岗位培训");
        feedback.setEvidenceKey("plan-proof");
        feedback.setFromStatus("PENDING_PLAN_SUBMIT");
        feedback.setToStatus("PENDING_PLAN_APPROVAL");
        feedback.setFeedbackUserId(10002L);
        rectificationFeedbackRepository.save(feedback);

        RectificationVerifyEntity verify = new RectificationVerifyEntity();
        verify.setTaskId(task.getId());
        verify.setApprovalStage("PLAN");
        verify.setVerifyResult("APPROVED");
        verify.setVerifyComment("计划合理");
        verify.setVerifierId(10005L);
        verify.setFromStatus("PENDING_PLAN_APPROVAL");
        verify.setToStatus("IMPLEMENTING");
        rectificationVerifyRepository.save(verify);

        Map<String, Object> detail = rectificationQueryService.detail(task.getTaskNo());

        assertThat(detail.get("reportTitle")).isEqualTo("货运隐患报告");
        assertThat(detail.get("reportType")).isEqualTo("HAZARD");
        assertThat(detail.get("currentStage")).isEqualTo("PENDING_PLAN_APPROVAL");
        assertThat(detail.get("verificationAssigneeId")).isEqualTo(10001L);
        assertThat(detail.get("allowedTransitions")).isEqualTo(List.of("APPROVE_PLAN", "REJECT_PLAN"));
        assertThat(detail.get("planContent")).isEqualTo("更新检查单并完成岗位培训");

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> feedbackHistory = (List<Map<String, Object>>) detail.get("feedbackHistory");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> approvalHistory = (List<Map<String, Object>>) detail.get("approvalHistory");

        assertThat(feedbackHistory)
                .singleElement()
                .satisfies(entry -> assertThat(entry)
                        .containsEntry("feedbackNo", "RF-QRY-001")
                        .containsEntry("feedbackType", "PLAN")
                        .containsEntry("toStatus", "PENDING_PLAN_APPROVAL"));
        assertThat(approvalHistory)
                .singleElement()
                .satisfies(entry -> assertThat(entry)
                        .containsEntry("approvalStage", "PLAN")
                        .containsEntry("result", "APPROVED")
                        .containsEntry("toStatus", "IMPLEMENTING"));
    }

    @Test
    void auditFindingHooksShouldSynchronizeSharedEngineStatuses() {
        RectificationTaskEntity task = saveAuditFindingTask();
        AuditFindingEntity finding = auditFindingRepository.findByFindingNo(task.getSourceNo()).orElseThrow();
        finding.setFindingStatus("ACTION_PENDING");
        finding.setRectificationStatus("PENDING_ACCEPT");
        auditFindingRepository.save(finding);

        task.setTaskStatus("IMPLEMENTING");
        rectificationTaskRepository.save(task);
        rectificationSourcePolicy.afterPlanApproval(task, 10004L, true, "计划通过");

        AuditFindingEntity implementingFinding = auditFindingRepository.findByFindingNo(task.getSourceNo()).orElseThrow();
        assertThat(implementingFinding.getFindingStatus()).isEqualTo("ACTION_IN_PROGRESS");
        assertThat(implementingFinding.getRectificationStatus()).isEqualTo("IMPLEMENTING");

        task.setTaskStatus("CLOSED");
        rectificationTaskRepository.save(task);
        rectificationSourcePolicy.afterVerification(task, 10001L, true, "验证通过");

        AuditFindingEntity verifiedFinding = auditFindingRepository.findByFindingNo(task.getSourceNo()).orElseThrow();
        assertThat(verifiedFinding.getFindingStatus()).isEqualTo("RECHECK_PENDING");
        assertThat(verifiedFinding.getRectificationStatus()).isEqualTo("CLOSED");
    }

    private void assertListRow(List<Map<String, Object>> rows,
                               String taskNo,
                               String expectedTitle,
                               String expectedType,
                               String expectedVerificationAssigneeId) {
        Map<String, Object> row = rows.stream()
                .filter(candidate -> taskNo.equals(candidate.get("taskNo")))
                .findFirst()
                .orElseThrow();

        assertThat(row.get("reportTitle")).isEqualTo(expectedTitle);
        assertThat(row.get("reportType")).isEqualTo(expectedType);
        assertThat(String.valueOf(row.get("verificationAssigneeId"))).isEqualTo(expectedVerificationAssigneeId);
    }

    private RectificationTaskEntity saveReportTask() {
        ReportEntity report = new ReportEntity();
        report.setReportNo("RPT-QRY-001");
        report.setReportType(ReportType.HAZARD);
        report.setReportStatus(ReportStatus.PENDING_VERIFICATION);
        report.setTitle("货运隐患报告");
        report.setDescription("用于验证整改查询拆分后的报告来源读取。");
        report.setSubmitChannel("WEB");
        report.setCurrentAssigneeId(10001L);
        reportRepository.save(report);

        RectificationTaskEntity task = new RectificationTaskEntity();
        task.setTaskNo("RT-QRY-REPORT-001");
        task.setSourceType("REPORT");
        task.setSourceNo(report.getReportNo());
        task.setTaskStatus("PENDING_VERIFICATION");
        task.setResponsibleOrgId(2001L);
        task.setDepartmentContactId(10003L);
        task.setDepartmentApproverId(10005L);
        task.setAssigneeId(10002L);
        task.setDueDate(LocalDateTime.of(2026, 5, 20, 18, 0));
        return rectificationTaskRepository.save(task);
    }

    private RectificationTaskEntity saveAuditFindingTask() {
        AuditPlanEntity plan = new AuditPlanEntity();
        plan.setPlanNo("AP-QRY-001");
        plan.setPlanTitle("查询拆分审核计划");
        plan.setPlanType("专项");
        plan.setCompanyCode("CARGO-AIR");
        plan.setOwnerUserId(10001L);
        auditPlanRepository.save(plan);

        AuditExecutionEntity execution = new AuditExecutionEntity();
        execution.setExecutionNo("AE-QRY-001");
        execution.setPlanId(plan.getId());
        execution.setTemplateId(1L);
        execution.setExecutionTitle("查询拆分审核执行");
        execution.setStartedBy(10001L);
        auditExecutionRepository.save(execution);

        AuditFindingEntity finding = new AuditFindingEntity();
        finding.setFindingNo("AF-QRY-001");
        finding.setExecutionId(execution.getId());
        finding.setExecutionItemId(1L);
        finding.setPlanNo(plan.getPlanNo());
        finding.setFindingTitle("叉车警示灯管理不到位");
        finding.setFindingLevel("MINOR");
        finding.setFindingStatus("PENDING_VERIFICATION");
        finding.setResponsibleUserId(10002L);
        finding.setManagerUserId(10004L);
        auditFindingRepository.save(finding);

        RectificationTaskEntity task = new RectificationTaskEntity();
        task.setTaskNo("RT-QRY-AUDIT-001");
        task.setSourceType("AUDIT_FINDING");
        task.setSourceNo(finding.getFindingNo());
        task.setTaskStatus("PENDING_VERIFICATION");
        task.setResponsibleOrgId(2002L);
        task.setDepartmentApproverId(10004L);
        task.setAssigneeId(10002L);
        task.setDueDate(LocalDateTime.of(2026, 5, 21, 18, 0));
        return rectificationTaskRepository.save(task);
    }

    private RectificationTaskEntity saveEventActionTask() {
        EventCaseEntity event = new EventCaseEntity();
        event.setEventNo("EV-QRY-001");
        event.setEventTitle("事件调查样例");
        event.setEventCategory("地面运行");
        event.setDescription("用于验证整改查询拆分后的事件措施来源读取。");
        eventCaseRepository.save(event);

        EventActionEntity action = new EventActionEntity();
        action.setActionNo("EA-QRY-001");
        action.setEventId(event.getId());
        action.setActionTitle("完善交接班复核机制");
        action.setActionDescription("补充留痕和抽查要求。");
        action.setResponsibleUserId(10002L);
        action.setManagerUserId(10005L);
        action.setVerificationAssigneeId(10001L);
        action.setActionStatus("PENDING_VERIFICATION");
        eventActionRepository.save(action);

        RectificationTaskEntity task = new RectificationTaskEntity();
        task.setTaskNo("RT-QRY-EVENT-001");
        task.setSourceType("EVENT_ACTION");
        task.setSourceNo(action.getActionNo());
        task.setTaskStatus("PENDING_VERIFICATION");
        task.setResponsibleOrgId(2003L);
        task.setDepartmentContactId(10003L);
        task.setDepartmentApproverId(10005L);
        task.setAssigneeId(10002L);
        task.setDueDate(LocalDateTime.of(2026, 5, 22, 18, 0));
        return rectificationTaskRepository.save(task);
    }
}

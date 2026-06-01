package com.cargoair.sms;

import com.cargoair.sms.audit.application.transition.AuditFindingTransitionOrchestrator;
import com.cargoair.sms.audit.domain.AuditFindingEntity;
import com.cargoair.sms.audit.repository.AuditFindingRepository;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.rectification.repository.RectificationTaskRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(properties = "sms.auth.dev-header-enabled=true")
@AutoConfigureMockMvc
class AuditManagementIntegrationTests {

    private static final String USERNAME_HEADER = "X-Username";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AuditFindingTransitionOrchestrator auditFindingTransitionOrchestrator;

    @Autowired
    private AuditFindingRepository auditFindingRepository;

    @Autowired
    private RectificationTaskRepository rectificationTaskRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void auditFindingShouldSupportRectificationAndRiskTransitionsThroughDedicatedTransitionLogic() {
        assertThat(auditFindingTransitionOrchestrator.allowedNextFlows("OPEN"))
                .contains("RECTIFICATION", "RISK");
    }

    @Test
    void shouldManageAuditPlanAndTemplateLifecycle() throws Exception {
        String templateNo = readDataField(mockMvc.perform(post("/api/audits/templates")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "templateName": "一期审核模板样例",
                                  "templateType": "专项检查",
                                  "applicableScope": "货站运行",
                                  "description": "用于验证检查模板创建、复制和启停流程。",
                                  "items": [
                                    {
                                      "itemTitle": "检查作业现场警示线",
                                      "itemRequirement": "警示线和隔离区标识清晰可见"
                                    },
                                    {
                                      "itemTitle": "检查人员资质交底",
                                      "itemRequirement": "关键岗位已完成班前安全交底"
                                    }
                                  ]
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.templateNo").value(Matchers.startsWith("AT-")))
                .andExpect(jsonPath("$.data.itemCount").value(2))
                .andReturn(), "templateNo");

        mockMvc.perform(put("/api/audits/templates/{templateNo}", templateNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "templateName": "一期审核模板样例（已更新）",
                                  "templateType": "专项检查",
                                  "applicableScope": "货站运行",
                                  "description": "用于验证检查模板编辑流程。",
                                  "items": [
                                    {
                                      "itemTitle": "检查作业现场警示线",
                                      "itemRequirement": "警示线和隔离区标识完整"
                                    }
                                  ]
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.templateName").value("一期审核模板样例（已更新）"))
                .andExpect(jsonPath("$.data.itemCount").value(1));

        String copiedTemplateNo = readDataField(mockMvc.perform(post("/api/audits/templates/{templateNo}/copy", templateNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "templateName": "一期审核模板复制件"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.templateName").value("一期审核模板复制件"))
                .andReturn(), "templateNo");

        mockMvc.perform(post("/api/audits/templates/{templateNo}/disable", copiedTemplateNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.templateStatus").value("DISABLED"));

        mockMvc.perform(post("/api/audits/templates/{templateNo}/enable", copiedTemplateNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.templateStatus").value("ACTIVE"));

        String planNo = readDataField(mockMvc.perform(post("/api/audits/plans")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "planTitle": "一期审核计划样例",
                                  "planType": "专项",
                                  "templateNo": "%s",
                                  "departmentCode": "CARGO-HANDLING",
                                  "officeCode": "",
                                  "ownerUsername": "sms.admin",
                                  "description": "用于验证审核计划创建与发布流程。"
                                }
                                """.formatted(templateNo)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.planNo").value(Matchers.startsWith("AP-")))
                .andExpect(jsonPath("$.data.planStatus").value("DRAFT"))
                .andReturn(), "planNo");

        mockMvc.perform(post("/api/audits/plans/{planNo}/release", planNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "comment": "审核计划已准备就绪，进入发布状态。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.planStatus").value("RELEASED"));

        mockMvc.perform(get("/api/audits/plans")
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].planNo", Matchers.hasItem(planNo)));
    }

    @Test
    void shouldExecuteAuditAndGenerateFinding() throws Exception {
        String templateNo = readDataField(mockMvc.perform(post("/api/audits/templates")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "templateName": "现场检查模板样例",
                                  "templateType": "现场检查",
                                  "applicableScope": "货站保障",
                                  "description": "用于验证现场检查执行。",
                                  "items": [
                                    {
                                      "itemTitle": "检查叉车警示灯",
                                      "itemRequirement": "叉车警示灯正常"
                                    }
                                  ]
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn(), "templateNo");

        String planNo = readDataField(mockMvc.perform(post("/api/audits/plans")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "planTitle": "现场检查计划样例",
                                  "planType": "临时",
                                  "templateNo": "%s",
                                  "departmentCode": "CARGO-HANDLING",
                                  "ownerUsername": "sms.admin",
                                  "description": "用于验证现场检查执行与问题生成。"
                                }
                                """.formatted(templateNo)))
                .andExpect(status().isOk())
                .andReturn(), "planNo");

        mockMvc.perform(post("/api/audits/plans/{planNo}/release", planNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"comment\":\"发布执行\"}"))
                .andExpect(status().isOk());

        String executionNo = readDataField(mockMvc.perform(post("/api/audits/executions")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "planNo": "%s",
                                  "templateNo": "%s",
                                  "executionTitle": "货站夜间现场检查"
                                }
                                """.formatted(planNo, templateNo)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.executionStatus").value("NOT_STARTED"))
                .andReturn(), "executionNo");

        mockMvc.perform(post("/api/audits/executions/{executionNo}/start", executionNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.executionStatus").value("IN_PROGRESS"));

        String itemNo = readFirstExecutionItemNo(executionNo);

        mockMvc.perform(post("/api/audits/executions/{executionNo}/items/{itemNo}", executionNo, itemNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "checkResult": "NON_CONFORMING",
                                  "remark": "警示灯部分时段未开启。",
                                  "evidenceKey": "audit-evidence-1"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[0].checkResult").value("NON_CONFORMING"));

        String findingNo = readDataField(mockMvc.perform(post("/api/audits/executions/{executionNo}/findings", executionNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "itemNo": "%s",
                                  "findingTitle": "叉车警示灯管理不到位",
                                  "findingLevel": "MINOR",
                                  "departmentCode": "CARGO-HANDLING",
                                  "officeCode": "",
                                  "responsibleUsername": "cargo.supervisor",
                                  "managerUsername": "cargo.manager",
                                  "description": "现场检查发现叉车警示灯执行不到位。"
                                }
                                """.formatted(itemNo)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.findingStatus").value("OPEN"))
                .andReturn(), "findingNo");

        mockMvc.perform(post("/api/audits/executions/{executionNo}/finish", executionNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.executionStatus").value("FINISHED"))
                .andExpect(jsonPath("$.data.findings[0].findingNo").value(findingNo));

        mockMvc.perform(get("/api/audits/findings")
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].findingNo", Matchers.hasItem(findingNo)));
    }

    @Test
    void shouldLaunchRectificationAndRecheckAuditFinding() throws Exception {
        String templateNo = readDataField(mockMvc.perform(post("/api/audits/templates")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "templateName": "整改联动模板样例",
                                  "templateType": "专项检查",
                                  "applicableScope": "货站保障",
                                  "description": "用于验证审核问题整改联动。",
                                  "items": [
                                    {
                                      "itemTitle": "检查防撞设施",
                                      "itemRequirement": "防撞设施完好可用"
                                    }
                                  ]
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn(), "templateNo");

        String planNo = readDataField(mockMvc.perform(post("/api/audits/plans")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "planTitle": "整改联动审核计划",
                                  "planType": "专项",
                                  "templateNo": "%s",
                                  "departmentCode": "CARGO-HANDLING",
                                  "ownerUsername": "sms.admin",
                                  "description": "用于验证审核问题整改联动与复核关闭。"
                                }
                                """.formatted(templateNo)))
                .andExpect(status().isOk())
                .andReturn(), "planNo");

        mockMvc.perform(post("/api/audits/plans/{planNo}/release", planNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"comment\":\"发布整改联动审核计划\"}"))
                .andExpect(status().isOk());

        String executionNo = readDataField(mockMvc.perform(post("/api/audits/executions")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "planNo": "%s",
                                  "templateNo": "%s",
                                  "executionTitle": "整改联动现场检查"
                                }
                                """.formatted(planNo, templateNo)))
                .andExpect(status().isOk())
                .andReturn(), "executionNo");

        mockMvc.perform(post("/api/audits/executions/{executionNo}/start", executionNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk());

        String itemNo = readFirstExecutionItemNo(executionNo);

        mockMvc.perform(post("/api/audits/executions/{executionNo}/items/{itemNo}", executionNo, itemNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "checkResult": "NON_CONFORMING",
                                  "remark": "防撞设施磨损严重。",
                                  "evidenceKey": "audit-evidence-2"
                                }
                                """))
                .andExpect(status().isOk());

        String findingNo = readDataField(mockMvc.perform(post("/api/audits/executions/{executionNo}/findings", executionNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "itemNo": "%s",
                                  "findingTitle": "防撞设施维护不到位",
                                  "findingLevel": "MAJOR",
                                  "departmentCode": "CARGO-HANDLING",
                                  "officeCode": "",
                                  "responsibleUsername": "cargo.supervisor",
                                  "managerUsername": "cargo.manager",
                                  "description": "检查发现关键防撞设施磨损严重。"
                                }
                                """.formatted(itemNo)))
                .andExpect(status().isOk())
                .andReturn(), "findingNo");

        String taskNo = readDataField(mockMvc.perform(post("/api/audits/findings/{findingNo}/rectification", findingNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "measure": "更换损坏的防撞设施，并完成现场复核。",
                                  "responsibleUsername": "cargo.supervisor",
                                  "managerUsername": "cargo.manager",
                                  "dueDate": "2026-05-20T18:00:00+08:00"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.findingStatus").value("ACTION_PENDING"))
                .andReturn(), "rectificationTaskNo");

        mockMvc.perform(post("/api/rectifications/{taskNo}/plan", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "submittedBy": "10002",
                                  "causeAnalysis": "防撞设施维护检查不到位。",
                                  "planContent": "先完成防撞设施更换，再进行现场复核。",
                                  "planDueDate": "2026-05-10T18:00:00+08:00",
                                  "evidenceKey": "audit-plan-proof"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_PLAN_APPROVAL"));

        mockMvc.perform(post("/api/rectifications/{taskNo}/plan-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "approver": "10005",
                                  "approved": true,
                                  "comment": "整改计划通过。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_SAFETY_OFFICE_PLAN_APPROVAL"));

        approveSafetyOfficePlan(taskNo);

        mockMvc.perform(post("/api/rectifications/{taskNo}/result", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "submittedBy": "10002",
                                  "result": "已更换设施并完成现场确认。",
                                  "evidenceKey": "audit-result-proof"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_COMPLETION_APPROVAL"));

        mockMvc.perform(post("/api/rectifications/{taskNo}/completion-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "approver": "10005",
                                  "approved": true,
                                  "comment": "整改完成。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_DEPARTMENT_JUDGMENT"));

        mockMvc.perform(get("/api/rectifications/{taskNo}", taskNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.reportType").value("AUDIT_FINDING"))
                .andExpect(jsonPath("$.data.reportTitle").value("防撞设施维护不到位"))
                .andExpect(jsonPath("$.data.currentStage").value("PENDING_DEPARTMENT_JUDGMENT"))
                .andExpect(jsonPath("$.data.verificationAssigneeId").value(10001));

        mockMvc.perform(post("/api/audits/findings/{findingNo}/recheck", findingNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "passed": true,
                                  "comment": "未完成审核验证前不能抽查复核。"
                                }
                                """))
                .andExpect(status().isBadRequest());

        completePostCompletionChain(taskNo, "cargo.officelead");

        mockMvc.perform(get("/api/audits/findings/{findingNo}", findingNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.rectificationStatus").value("CLOSED"))
                .andExpect(jsonPath("$.data.findingStatus").value("RECHECK_PENDING"));

        mockMvc.perform(post("/api/audits/findings/{findingNo}/recheck", findingNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "passed": true,
                                  "comment": "现场复核通过，问题关闭。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.findingStatus").value("CLOSED"))
                .andExpect(jsonPath("$.data.rechecks[0].recheckResult").value("PASSED"));
    }

    @Test
    void rejectedAuditRecheckShouldReopenRectificationThroughRectificationBoundary() throws Exception {
        String templateNo = readDataField(mockMvc.perform(post("/api/audits/templates")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "templateName": "复核驳回联动模板",
                                  "templateType": "专项检查",
                                  "applicableScope": "货站保障",
                                  "description": "用于验证审核复核驳回会通过整改边界重新打开整改任务。",
                                  "items": [
                                    {
                                      "itemTitle": "检查防撞设施",
                                      "itemRequirement": "防撞设施完好可用"
                                    }
                                  ]
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn(), "templateNo");

        String planNo = readDataField(mockMvc.perform(post("/api/audits/plans")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "planTitle": "复核驳回审核计划",
                                  "planType": "专项",
                                  "templateNo": "%s",
                                  "departmentCode": "CARGO-HANDLING",
                                  "ownerUsername": "sms.admin",
                                  "description": "用于验证审核复核驳回后的整改回退。"
                                }
                                """.formatted(templateNo)))
                .andExpect(status().isOk())
                .andReturn(), "planNo");

        mockMvc.perform(post("/api/audits/plans/{planNo}/release", planNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"comment\":\"发布复核驳回审核计划\"}"))
                .andExpect(status().isOk());

        String executionNo = readDataField(mockMvc.perform(post("/api/audits/executions")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "planNo": "%s",
                                  "templateNo": "%s",
                                  "executionTitle": "复核驳回现场检查"
                                }
                                """.formatted(planNo, templateNo)))
                .andExpect(status().isOk())
                .andReturn(), "executionNo");

        mockMvc.perform(post("/api/audits/executions/{executionNo}/start", executionNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk());

        String itemNo = readFirstExecutionItemNo(executionNo);

        mockMvc.perform(post("/api/audits/executions/{executionNo}/items/{itemNo}", executionNo, itemNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "checkResult": "NON_CONFORMING",
                                  "remark": "需要验证复核驳回回退整改。",
                                  "evidenceKey": "audit-evidence-reopen"
                                }
                                """))
                .andExpect(status().isOk());

        String findingNo = readDataField(mockMvc.perform(post("/api/audits/executions/{executionNo}/findings", executionNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "itemNo": "%s",
                                  "findingTitle": "复核驳回后需重做整改",
                                  "findingLevel": "MAJOR",
                                  "departmentCode": "CARGO-HANDLING",
                                  "officeCode": "",
                                  "responsibleUsername": "cargo.supervisor",
                                  "managerUsername": "cargo.manager",
                                  "description": "用于验证审核复核驳回会通过整改边界重新打开整改任务。"
                                }
                                """.formatted(itemNo)))
                .andExpect(status().isOk())
                .andReturn(), "findingNo");

        String taskNo = readDataField(mockMvc.perform(post("/api/audits/findings/{findingNo}/rectification", findingNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "measure": "先完成整改再验证复核驳回回退。",
                                  "responsibleUsername": "cargo.supervisor",
                                  "managerUsername": "cargo.manager",
                                  "dueDate": "2026-05-20T18:00:00+08:00"
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn(), "rectificationTaskNo");

        mockMvc.perform(post("/api/rectifications/{taskNo}/plan", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "submittedBy": "10002",
                                  "causeAnalysis": "现场复核机制未形成闭环。",
                                  "planContent": "先提交计划，再进入复核驳回场景。",
                                  "planDueDate": "2026-05-10T18:00:00+08:00",
                                  "evidenceKey": "audit-plan-reopen-proof"
                                }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/rectifications/{taskNo}/plan-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "approver": "10005",
                                  "approved": true,
                                  "comment": "整改计划通过。"
                                }
                                """))
                .andExpect(status().isOk());

        approveSafetyOfficePlan(taskNo);

        mockMvc.perform(post("/api/rectifications/{taskNo}/result", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "submittedBy": "10002",
                                  "result": "已完成第一轮整改。",
                                  "evidenceKey": "audit-result-reopen-proof"
                                }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/rectifications/{taskNo}/completion-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "approver": "10005",
                                  "approved": true,
                                  "comment": "先进入待验证。"
                                }
                                """))
                .andExpect(status().isOk());

        completePostCompletionChain(taskNo, "cargo.officelead");

        mockMvc.perform(post("/api/audits/findings/{findingNo}/recheck", findingNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "passed": false,
                                  "comment": "抽查发现整改证据不足，退回重新实施。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.findingStatus").value("ACTION_IN_PROGRESS"))
                .andExpect(jsonPath("$.data.rectificationStatus").value("REJECTED_TO_IMPLEMENT"))
                .andExpect(jsonPath("$.data.rechecks[0].recheckResult").value("REJECTED"))
                .andExpect(jsonPath("$.data.rechecks[0].reopenedTaskNo").value(taskNo));

        RectificationTaskEntity reopenedTask = rectificationTaskRepository.findByTaskNo(taskNo).orElseThrow();
        assertThat(reopenedTask.getTaskStatus()).isEqualTo("REJECTED_TO_IMPLEMENT");
        assertThat(reopenedTask.getVerifiedFlag()).isZero();
    }

    @Test
    void findingReadEndpointsShouldNotSynchronizePersistedStatus() throws Exception {
        ReadOnlyQueryRegressionContext context = createFindingForReadOnlyQueryRegression();
        String taskNo = readDataField(mockMvc.perform(post("/api/audits/findings/{findingNo}/rectification", context.findingNo())
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "measure": "通过回归测试验证查询接口只读。",
                                  "responsibleUsername": "cargo.supervisor",
                                  "managerUsername": "cargo.manager",
                                  "dueDate": "2026-05-20T18:00:00+08:00"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.findingStatus").value("ACTION_PENDING"))
                .andReturn(), "rectificationTaskNo");

        RectificationTaskEntity task = rectificationTaskRepository.findByTaskNo(taskNo).orElseThrow();
        task.setTaskStatus("CLOSED");
        rectificationTaskRepository.save(task);

        mockMvc.perform(get("/api/audits/findings")
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.findingNo=='%s')].findingStatus".formatted(context.findingNo())).value(Matchers.contains("ACTION_PENDING")))
                .andExpect(jsonPath("$.data[?(@.findingNo=='%s')].rectificationStatus".formatted(context.findingNo())).value(Matchers.contains("PENDING_PLAN_SUBMIT")));

        mockMvc.perform(get("/api/audits/executions/{executionNo}", context.executionNo())
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.findings[?(@.findingNo=='%s')].findingStatus".formatted(context.findingNo())).value(Matchers.contains("ACTION_PENDING")))
                .andExpect(jsonPath("$.data.findings[?(@.findingNo=='%s')].rectificationStatus".formatted(context.findingNo())).value(Matchers.contains("PENDING_PLAN_SUBMIT")));

        mockMvc.perform(get("/api/audits/findings/{findingNo}", context.findingNo())
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.findingStatus").value("ACTION_PENDING"))
                .andExpect(jsonPath("$.data.rectificationStatus").value("PENDING_PLAN_SUBMIT"));

        AuditFindingEntity finding = auditFindingRepository.findByFindingNo(context.findingNo()).orElseThrow();
        assertThat(finding.getFindingStatus()).isEqualTo("ACTION_PENDING");
        assertThat(finding.getRectificationStatus()).isEqualTo("PENDING_PLAN_SUBMIT");
    }

    private String readDataField(MvcResult mvcResult, String fieldName) throws Exception {
        JsonNode root = objectMapper.readTree(mvcResult.getResponse().getContentAsString());
        return root.path("data").path(fieldName).asText();
    }

    private void approveSafetyOfficePlan(String taskNo) throws Exception {
        String safetyOfficeLeadId = String.valueOf(userId("safety.officelead"));
        mockMvc.perform(post("/api/rectifications/{taskNo}/safety-office-plan-approval", taskNo)
                        .header(USERNAME_HEADER, "safety.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"安全处室负责人审批计划通过。"}
                                """.formatted(safetyOfficeLeadId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("IMPLEMENTING"));
    }

    private void completePostCompletionChain(String taskNo, String departmentApproverUsername) throws Exception {
        String departmentContactId = String.valueOf(userId("cargo.contact"));
        String systemOwnerId = String.valueOf(userId("cargo.manager"));
        String safetyContactId = String.valueOf(userId("safety.contact"));
        String safetyAuditorId = String.valueOf(userId("safety.auditor"));
        String departmentApproverId = String.valueOf(userId(departmentApproverUsername));
        String safetyOfficeLeadId = String.valueOf(userId("safety.officelead"));
        String safetySystemOwnerId = String.valueOf(userId("safety.owner"));

        mockMvc.perform(post("/api/rectifications/{taskNo}/department-judgment", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"%s","passed":true,"comment":"系统接口人判断通过。"}
                                """.formatted(departmentContactId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_DEPARTMENT_OWNER_APPROVAL"));

        mockMvc.perform(post("/api/rectifications/{taskNo}/system-owner-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.manager")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"系统负责人审批通过。"}
                                """.formatted(systemOwnerId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_SAFETY_AUDITOR_ASSIGNMENT"));

        mockMvc.perform(post("/api/rectifications/{taskNo}/safety-auditor-assignment", taskNo)
                        .header(USERNAME_HEADER, "safety.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"%s","auditorUserId":"%s","comment":"分发指派安全审计员。"}
                                """.formatted(safetyContactId, safetyAuditorId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_SAFETY_AUDITOR_CERTIFICATION"));

        mockMvc.perform(post("/api/rectifications/{taskNo}/verify", taskNo)
                        .header(USERNAME_HEADER, "safety.auditor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"verifier":"%s","passed":true,"comment":"安全审计员再认证通过。"}
                                """.formatted(safetyAuditorId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_OFFICE_LEADER_FINAL_APPROVAL"));

        mockMvc.perform(post("/api/rectifications/{taskNo}/office-leader-final-approval", taskNo)
                        .header(USERNAME_HEADER, "safety.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"关闭前审批通过。"}
                                """.formatted(safetyOfficeLeadId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_SYSTEM_OWNER_CLOSE_APPROVAL"));

        mockMvc.perform(post("/api/rectifications/{taskNo}/system-owner-close-approval", taskNo)
                        .header(USERNAME_HEADER, "safety.owner")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"系统负责人关闭审批通过。"}
                                """.formatted(safetySystemOwnerId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("CLOSED"));
    }

    private long userId(String username) {
        return jdbcTemplate.queryForObject("select id from sys_user where username = ?", Long.class, username);
    }

    private ReadOnlyQueryRegressionContext createFindingForReadOnlyQueryRegression() throws Exception {
        String templateNo = readDataField(mockMvc.perform(post("/api/audits/templates")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "templateName": "查询只读回归模板",
                                  "templateType": "专项检查",
                                  "applicableScope": "货站保障",
                                  "description": "用于验证审核查询接口不再写入状态。",
                                  "items": [
                                    {
                                      "itemTitle": "检查作业记录",
                                      "itemRequirement": "作业记录完整"
                                    }
                                  ]
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn(), "templateNo");

        String planNo = readDataField(mockMvc.perform(post("/api/audits/plans")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "planTitle": "查询只读回归计划",
                                  "planType": "专项",
                                  "templateNo": "%s",
                                  "departmentCode": "CARGO-HANDLING",
                                  "ownerUsername": "sms.admin",
                                  "description": "用于验证审核查询接口不再写入状态。"
                                }
                                """.formatted(templateNo)))
                .andExpect(status().isOk())
                .andReturn(), "planNo");

        mockMvc.perform(post("/api/audits/plans/{planNo}/release", planNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"comment\":\"发布查询只读回归计划\"}"))
                .andExpect(status().isOk());

        String executionNo = readDataField(mockMvc.perform(post("/api/audits/executions")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "planNo": "%s",
                                  "templateNo": "%s",
                                  "executionTitle": "查询只读回归执行"
                                }
                                """.formatted(planNo, templateNo)))
                .andExpect(status().isOk())
                .andReturn(), "executionNo");

        mockMvc.perform(post("/api/audits/executions/{executionNo}/start", executionNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk());

        String itemNo = readFirstExecutionItemNo(executionNo);

        mockMvc.perform(post("/api/audits/executions/{executionNo}/items/{itemNo}", executionNo, itemNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "checkResult": "NON_CONFORMING",
                                  "remark": "用于查询只读回归。",
                                  "evidenceKey": "audit-evidence-readonly"
                                }
                                """))
                .andExpect(status().isOk());

        String findingNo = readDataField(mockMvc.perform(post("/api/audits/executions/{executionNo}/findings", executionNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "itemNo": "%s",
                                  "findingTitle": "查询接口不应同步状态",
                                  "findingLevel": "MINOR",
                                  "departmentCode": "CARGO-HANDLING",
                                  "officeCode": "",
                                  "responsibleUsername": "cargo.supervisor",
                                  "managerUsername": "cargo.manager",
                                  "description": "用于验证 GET 不再写入审核问题状态。"
                                }
                                """.formatted(itemNo)))
                .andExpect(status().isOk())
                .andReturn(), "findingNo");
        return new ReadOnlyQueryRegressionContext(executionNo, findingNo);
    }

    private record ReadOnlyQueryRegressionContext(String executionNo, String findingNo) {
    }

    private String readFirstExecutionItemNo(String executionNo) throws Exception {
        MvcResult result = mockMvc.perform(get("/api/audits/executions/{executionNo}", executionNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        return root.path("data").path("items").get(0).path("itemNo").asText();
    }
}

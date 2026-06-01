package com.cargoair.sms;

import com.cargoair.sms.risk.application.RiskSourceCommand;
import com.cargoair.sms.risk.application.RiskSummary;
import com.cargoair.sms.identity.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "sms.auth.dev-header-enabled=true")
@AutoConfigureMockMvc
class RiskManagementIntegrationTests {

    private static final String USERNAME_HEADER = "X-Username";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Test
    void shouldManageHazardLibraryLifecycle() throws Exception {
        String hazardNo = readDataField(mockMvc.perform(post("/api/risks/hazards")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "hazardName": "货站叉车盲区风险",
                                  "hazardCategory": "地面运行",
                                  "hazardScene": "货站装卸现场",
                                  "departmentCode": "CARGO-HANDLING",
                                  "officeCode": "",
                                  "description": "用于验证危险源新增、编辑、停用流程。",
                                  "status": "ACTIVE"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.hazardNo").value(Matchers.startsWith("HZ-")))
                .andExpect(jsonPath("$.data.status").value("ACTIVE"))
                .andReturn(), "hazardNo");

        mockMvc.perform(put("/api/risks/hazards/{hazardNo}", hazardNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "hazardName": "货站叉车盲区风险（已修订）",
                                  "hazardCategory": "地面运行",
                                  "hazardScene": "货站装卸现场",
                                  "departmentCode": "CARGO-HANDLING",
                                  "officeCode": "",
                                  "description": "用于验证危险源编辑流程。",
                                  "status": "ACTIVE"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.hazardName").value("货站叉车盲区风险（已修订）"));

        mockMvc.perform(post("/api/risks/hazards/{hazardNo}/disable", hazardNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("DISABLED"));

        mockMvc.perform(get("/api/risks/hazards")
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].hazardNo", Matchers.hasItem(hazardNo)));
    }

    @Test
    void shouldCreateRiskFromManualReportAndAuditSources() throws Exception {
        String reportNo = readDataField(mockMvc.perform(post("/api/reports")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "type": "VOLUNTARY",
                                  "title": "风险转化测试报告",
                                  "description": "用于验证安全报告转风险。",
                                  "occurrenceTime": "2026-04-23T08:30:00+08:00",
                                  "occurrenceLocation": "货站现场",
                                  "flightNo": "CK3001",
                                  "aircraftNo": "B-3301",
                                  "cargoType": "普通货物",
                                  "dangerousGoodsClass": "",
                                  "channel": "WEB"
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn(), "reportNo");

        String riskNo = readDataField(mockMvc.perform(post("/api/risks")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "riskTitle": "手工创建风险样例",
                                  "description": "用于验证手工新建风险。",
                                  "hazardNo": "",
                                  "departmentCode": "CARGO-HANDLING",
                                  "officeCode": "",
                                  "ownerUsername": "cargo.supervisor",
                                  "managerUsername": "cargo.manager"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sourceType").value("MANUAL"))
                .andReturn(), "riskNo");

        mockMvc.perform(post("/api/risks/from-report/{reportNo}", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "departmentCode": "CARGO-HANDLING",
                                  "ownerUsername": "cargo.supervisor",
                                  "managerUsername": "cargo.manager",
                                  "description": "由安全报告转为风险项。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sourceType").value("REPORT"))
                .andExpect(jsonPath("$.data.sourceNo").value(reportNo));

        mockMvc.perform(post("/api/risks/from-audit-finding/AF-DOES-NOT-EXIST")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "departmentCode": "HQ-SAFETY",
                                  "officeCode": "HQ-SAFETY-RISK",
                                  "ownerUsername": "sms.admin",
                                  "managerUsername": "sms.admin",
                                  "description": "由审核问题预留接口转风险。"
                                }
                                """))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/risks")
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].sourceType", Matchers.hasItems("MANUAL", "REPORT")));
    }

    @Test
    void reportAndAuditFindingShouldCreateRisksThroughPublicApiFacade() throws Exception {
        String reportNo = createReport("风险转化专用报告", "用于验证专用风险登记命令处理报告来源。");
        String findingNo = createAuditFinding("风险转化专用审核问题", "用于验证专用风险登记命令处理审核问题来源。");

        String reportRiskNo = readDataField(mockMvc.perform(post("/api/risks/from-report/{reportNo}", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "departmentCode": "CARGO-HANDLING",
                                  "ownerUsername": "cargo.supervisor",
                                  "managerUsername": "cargo.manager",
                                  "description": "由报告通过公开接口转风险"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sourceType").value("REPORT"))
                .andExpect(jsonPath("$.data.sourceNo").value(reportNo))
                .andReturn(), "riskNo");

        String findingRiskNo = readDataField(mockMvc.perform(post("/api/risks/from-audit-finding/{findingNo}", findingNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "departmentCode": "CARGO-HANDLING",
                                  "ownerUsername": "cargo.supervisor",
                                  "managerUsername": "cargo.manager",
                                  "description": "由审核问题通过公开接口转风险"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sourceType").value("AUDIT_FINDING"))
                .andExpect(jsonPath("$.data.sourceNo").value(findingNo))
                .andReturn(), "riskNo");

        mockMvc.perform(get("/api/risks/{riskNo}", reportRiskNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sourceType").value("REPORT"))
                .andExpect(jsonPath("$.data.sourceNo").value(reportNo));

        mockMvc.perform(get("/api/risks/{riskNo}", findingRiskNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sourceType").value("AUDIT_FINDING"))
                .andExpect(jsonPath("$.data.sourceNo").value(findingNo));
    }

    @Test
    void shouldAssessApproveAndArchiveHighRiskLifecycle() throws Exception {
        String riskNo = readDataField(mockMvc.perform(post("/api/risks")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "riskTitle": "高风险审批链路样例",
                                  "description": "用于验证评估、审批、措施、复评和归档。",
                                  "departmentCode": "CARGO-HANDLING",
                                  "officeCode": "",
                                  "ownerUsername": "cargo.supervisor",
                                  "managerUsername": "cargo.manager"
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn(), "riskNo");

        mockMvc.perform(post("/api/risks/{riskNo}/assessments", riskNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "severityScore": 5,
                                  "likelihoodScore": 4,
                                  "assessmentComment": "高风险，需要先完成升级审批。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.riskStatus").value("APPROVAL_PENDING"))
                .andExpect(jsonPath("$.data.assessments[0].riskLevel").value("HIGH"));

        mockMvc.perform(post("/api/risks/{riskNo}/approve", riskNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "approved": true,
                                  "comment": "非审批负责人不应能审批。"
                                }
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/risks/{riskNo}/approve", riskNo)
                        .header(USERNAME_HEADER, "cargo.manager")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "approved": true,
                                  "comment": "同意进入控制措施执行。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.riskStatus").value("ACTION_PENDING"));

        String firstActionNo = readDataField(mockMvc.perform(post("/api/risks/{riskNo}/actions", riskNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "actionTitle": "优化叉车运行路线与监护点位",
                                  "actionPlan": "重新划定盲区警戒线并增加现场指挥。",
                                  "responsibleUsername": "cargo.supervisor",
                                  "verifierUsername": "sms.admin",
                                  "dueDate": "2026-05-10T18:00:00+08:00"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.actionStatus").value("PENDING"))
                .andReturn(), "actionNo");

        String secondActionNo = readDataField(mockMvc.perform(post("/api/risks/{riskNo}/actions", riskNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "actionTitle": "补充夜间作业复核清单",
                                  "actionPlan": "建立夜间作业前复核清单并纳入班前会。",
                                  "responsibleUsername": "cargo.supervisor",
                                  "verifierUsername": "sms.admin",
                                  "dueDate": "2026-05-12T18:00:00+08:00"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.actionStatus").value("PENDING"))
                .andReturn(), "actionNo");

        mockMvc.perform(post("/api/risks/actions/{actionNo}/result", firstActionNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "resultSummary": "已完成盲区线重新划设，并开展岗位交底。",
                                  "evidenceKey": "risk-action-proof-1"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.actionStatus").value("RESULT_SUBMITTED"));

        mockMvc.perform(post("/api/risks/actions/{actionNo}/verify", firstActionNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "approved": true,
                                  "comment": "控制措施有效，可以进入复评。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.actionStatus").value("VERIFIED"));

        mockMvc.perform(post("/api/risks/{riskNo}/reviews", riskNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "residualSeverityScore": 2,
                                  "residualLikelihoodScore": 2,
                                  "reviewConclusion": "仍有控制措施未验证，不能复评。",
                                  "archiveRecommended": true
                                }
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/risks/actions/{actionNo}/result", secondActionNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "resultSummary": "已建立夜间作业前复核清单。",
                                  "evidenceKey": "risk-action-proof-2"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.actionStatus").value("RESULT_SUBMITTED"));

        mockMvc.perform(post("/api/risks/actions/{actionNo}/verify", secondActionNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "approved": true,
                                  "comment": "补充控制措施有效，可以进入复评。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.actionStatus").value("VERIFIED"));

        mockMvc.perform(post("/api/risks/{riskNo}/reviews", riskNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "residualSeverityScore": 2,
                                  "residualLikelihoodScore": 2,
                                  "reviewConclusion": "残余风险可接受，建议归档。",
                                  "archiveRecommended": true
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.archiveRecommended").value(true))
                .andExpect(jsonPath("$.data.residualRiskLevel").value("LOW"));

        mockMvc.perform(post("/api/risks/{riskNo}/archive", riskNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "comment": "风险闭环完成，执行归档。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.riskStatus").value("ARCHIVED"));
    }

    @Test
    void riskActionShouldEnterUnifiedRectificationSourceAndCloseThroughFullChain() throws Exception {
        String riskNo = readDataField(mockMvc.perform(post("/api/risks")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "riskTitle": "风险措施统一整改来源样例",
                                  "description": "用于验证风险措施进入独立整改模块。",
                                  "departmentCode": "CARGO-HANDLING",
                                  "officeCode": "",
                                  "ownerUsername": "cargo.supervisor",
                                  "managerUsername": "cargo.manager"
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn(), "riskNo");

        mockMvc.perform(post("/api/risks/{riskNo}/assessments", riskNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "severityScore": 5,
                                  "likelihoodScore": 4,
                                  "assessmentComment": "高风险，需审批后进入措施闭环。"
                                }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/risks/{riskNo}/approve", riskNo)
                        .header(USERNAME_HEADER, "cargo.manager")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "approved": true,
                                  "comment": "同意进入控制措施执行。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.riskStatus").value("ACTION_PENDING"));

        String actionNo = readDataField(mockMvc.perform(post("/api/risks/{riskNo}/actions", riskNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "actionTitle": "风险措施进入统一整改模块",
                                  "actionPlan": "通过整改模块完成计划、实施、再认证与关闭审批。",
                                  "responsibleUsername": "cargo.supervisor",
                                  "verifierUsername": "safety.auditor",
                                  "dueDate": "2026-05-20T18:00:00+08:00"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.actionStatus").value("PENDING"))
                .andReturn(), "actionNo");

        String taskNo = readDataField(mockMvc.perform(post("/api/rectifications/sources")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "sourceType": "RISK_ACTION",
                                  "sourceNo": "%s",
                                  "sourceTitle": "风险措施进入统一整改模块",
                                  "systemContactUsername": "cargo.contact",
                                  "officeLeaderUsername": "cargo.officelead",
                                  "createdBy": "sms.admin",
                                  "description": "风险措施通过统一整改来源入口创建整改任务。"
                                }
                                """.formatted(actionNo)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_ACCEPT"))
                .andReturn(), "rectificationTaskNo");

        mockMvc.perform(get("/api/rectifications/{taskNo}", taskNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.reportType").value("RISK_ACTION"))
                .andExpect(jsonPath("$.data.reportTitle").value("风险措施进入统一整改模块"));

        acceptAndAssignRiskActionTask(taskNo);
        assertRiskActionStatus(riskNo, actionNo, "PENDING_PLAN_SUBMIT");
        submitRiskActionPlan(taskNo);
        approveRiskActionPlan(taskNo);
        approveRiskActionSafetyPlan(taskNo);
        submitRiskActionResult(taskNo);
        approveRiskActionCompletion(taskNo);
        passRiskActionDepartmentJudgment(taskNo);
        approveRiskActionSystemOwner(taskNo);
        assignRiskActionSafetyAuditor(taskNo);
        certifyRiskAction(taskNo);
        approveRiskActionOfficeLeaderFinal(taskNo);
        approveRiskActionSystemOwnerClose(taskNo);

        mockMvc.perform(get("/api/risks/{riskNo}", riskNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.riskStatus").value("REASSESSING"))
                .andExpect(jsonPath("$.data.actions[?(@.actionNo=='" + actionNo + "')].actionStatus",
                        Matchers.hasItem("VERIFIED")));
    }

    private String readDataField(MvcResult mvcResult, String fieldPath) throws Exception {
        JsonNode node = objectMapper.readTree(mvcResult.getResponse().getContentAsString()).path("data");
        for (String segment : fieldPath.split("\\.")) {
            node = segment.chars().allMatch(Character::isDigit) ? node.path(Integer.parseInt(segment)) : node.path(segment);
        }
        return node.asText();
    }

    private String createReport(String title, String description) throws Exception {
        return readDataField(mockMvc.perform(post("/api/reports")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "type": "VOLUNTARY",
                                  "title": "%s",
                                  "description": "%s",
                                  "occurrenceTime": "2026-04-23T08:30:00+08:00",
                                  "occurrenceLocation": "货站现场",
                                  "flightNo": "CK3001",
                                  "aircraftNo": "B-3301",
                                  "cargoType": "普通货物",
                                  "dangerousGoodsClass": "",
                                  "channel": "WEB"
                                }
                                """.formatted(title, description)))
                .andExpect(status().isOk())
                .andReturn(), "reportNo");
    }

    private String createAuditFinding(String findingTitle, String description) throws Exception {
        String templateNo = readDataField(mockMvc.perform(post("/api/audits/templates")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "templateName": "风险转化审核模板",
                                  "templateType": "专项检查",
                                  "applicableScope": "货站保障",
                                  "description": "用于生成审核问题后转风险。",
                                  "items": [
                                    {
                                      "itemTitle": "检查叉车运行管控",
                                      "itemRequirement": "运行管控措施落实到位"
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
                                  "planTitle": "风险转化审核计划",
                                  "planType": "专项",
                                  "templateNo": "%s",
                                  "departmentCode": "CARGO-HANDLING",
                                  "ownerUsername": "sms.admin",
                                  "description": "用于生成审核问题后转风险。"
                                }
                                """.formatted(templateNo)))
                .andExpect(status().isOk())
                .andReturn(), "planNo");

        mockMvc.perform(post("/api/audits/plans/{planNo}/release", planNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"comment\":\"发布风险转化审核计划\"}"))
                .andExpect(status().isOk());

        String executionNo = readDataField(mockMvc.perform(post("/api/audits/executions")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "planNo": "%s",
                                  "templateNo": "%s",
                                  "executionTitle": "风险转化审核执行"
                                }
                                """.formatted(planNo, templateNo)))
                .andExpect(status().isOk())
                .andReturn(), "executionNo");

        mockMvc.perform(post("/api/audits/executions/{executionNo}/start", executionNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk());

        String itemNo = readDataField(mockMvc.perform(get("/api/audits/executions/{executionNo}", executionNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andReturn(), "items.0.itemNo");

        mockMvc.perform(post("/api/audits/executions/{executionNo}/items/{itemNo}", executionNo, itemNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "checkResult": "NON_CONFORMING",
                                  "remark": "检查发现控制措施存在缺口。",
                                  "evidenceKey": "audit-risk-conversion"
                                }
                                """))
                .andExpect(status().isOk());

        return readDataField(mockMvc.perform(post("/api/audits/executions/{executionNo}/findings", executionNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "itemNo": "%s",
                                  "findingTitle": "%s",
                                  "findingLevel": "MAJOR",
                                  "departmentCode": "CARGO-HANDLING",
                                  "officeCode": "",
                                  "responsibleUsername": "cargo.supervisor",
                                  "managerUsername": "cargo.manager",
                                  "description": "%s"
                                }
                                """.formatted(itemNo, findingTitle, description)))
                .andExpect(status().isOk())
                .andReturn(), "findingNo");
    }

    private void acceptAndAssignRiskActionTask(String taskNo) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/accept", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"%s","accepted":true,"comment":"系统接口人确认属于本系统责任"}
                                """.formatted(userId("cargo.contact"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_INTERNAL_ASSIGN"));

        mockMvc.perform(post("/api/rectifications/{taskNo}/internal-assign", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"%s","assigneeUserId":"%s","comment":"分派给普通责任人"}
                                """.formatted(userId("cargo.contact"), userId("cargo.supervisor"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_PLAN_SUBMIT"));
    }

    private void submitRiskActionPlan(String taskNo) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/plan", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"submittedBy":"%s","causeAnalysis":"风险控制措施未形成闭环","planContent":"风险措施整改计划","planDueDate":"2026-05-21T18:00:00+08:00","evidenceKey":"risk-action-plan"}
                                """.formatted(userId("cargo.supervisor"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_PLAN_APPROVAL"));
    }

    private void approveRiskActionPlan(String taskNo) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/plan-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"计划审批通过"}
                                """.formatted(userId("cargo.officelead"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_SAFETY_OFFICE_PLAN_APPROVAL"));
    }

    private void approveRiskActionSafetyPlan(String taskNo) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/safety-office-plan-approval", taskNo)
                        .header(USERNAME_HEADER, "safety.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"安全处室负责人审批通过"}
                                """.formatted(userId("safety.officelead"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("IMPLEMENTING"));
    }

    private void submitRiskActionResult(String taskNo) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/result", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"submittedBy":"%s","result":"风险措施整改已完成","evidenceKey":"risk-action-result"}
                                """.formatted(userId("cargo.supervisor"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_COMPLETION_APPROVAL"));
    }

    private void approveRiskActionCompletion(String taskNo) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/completion-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"完工审批通过"}
                                """.formatted(userId("cargo.officelead"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_DEPARTMENT_JUDGMENT"));
    }

    private void passRiskActionDepartmentJudgment(String taskNo) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/department-judgment", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"%s","passed":true,"comment":"系统接口人判断通过"}
                                """.formatted(userId("cargo.contact"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_DEPARTMENT_OWNER_APPROVAL"));
    }

    private void approveRiskActionSystemOwner(String taskNo) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/system-owner-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.manager")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"系统负责人审批通过"}
                                """.formatted(userId("cargo.manager"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_SAFETY_AUDITOR_ASSIGNMENT"));
    }

    private void assignRiskActionSafetyAuditor(String taskNo) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/safety-auditor-assignment", taskNo)
                        .header(USERNAME_HEADER, "safety.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"%s","auditorUserId":"%s","comment":"指派安全审计员再认证"}
                                """.formatted(userId("safety.contact"), userId("safety.auditor"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_SAFETY_AUDITOR_CERTIFICATION"));
    }

    private void certifyRiskAction(String taskNo) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/verify", taskNo)
                        .header(USERNAME_HEADER, "safety.auditor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"verifier":"%s","passed":true,"comment":"安全审计员再认证通过"}
                                """.formatted(userId("safety.auditor"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_OFFICE_LEADER_FINAL_APPROVAL"));
    }

    private void approveRiskActionOfficeLeaderFinal(String taskNo) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/office-leader-final-approval", taskNo)
                        .header(USERNAME_HEADER, "safety.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"处室负责人关闭前审批通过"}
                                """.formatted(userId("safety.officelead"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_SYSTEM_OWNER_CLOSE_APPROVAL"));
    }

    private void approveRiskActionSystemOwnerClose(String taskNo) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/system-owner-close-approval", taskNo)
                        .header(USERNAME_HEADER, "safety.owner")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"系统负责人关闭审批通过"}
                                """.formatted(userId("safety.owner"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("CLOSED"));
    }

    private void assertRiskActionStatus(String riskNo, String actionNo, String status) throws Exception {
        mockMvc.perform(get("/api/risks/{riskNo}", riskNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.actions[?(@.actionNo=='" + actionNo + "')].actionStatus",
                        Matchers.hasItem(status)));
    }

    private Long userId(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalStateException("Missing user: " + username))
                .getId();
    }
}

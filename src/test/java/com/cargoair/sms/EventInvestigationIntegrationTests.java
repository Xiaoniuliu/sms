package com.cargoair.sms;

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

@SpringBootTest(properties = "sms.auth.dev-header-enabled=true")
@AutoConfigureMockMvc
class EventInvestigationIntegrationTests {

    private static final String USERNAME_HEADER = "X-Username";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void shouldRegisterAndTriageEventCase() throws Exception {
        String eventNo = readDataField(
                mockMvc.perform(post("/api/events")
                                .header(USERNAME_HEADER, "sms.admin")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {
                                          "eventTitle": "事件登记与分级样例",
                                          "eventLevel": "GENERAL",
                                          "eventCategory": "地面保障",
                                          "description": "用于验证事件登记、分级和指派调查组长。",
                                          "departmentCode": "CARGO-HANDLING",
                                          "officeCode": "CARGO-HANDLING-OFFICE"
                                        }
                                        """))
                        .andExpect(status().isOk())
                        .andExpect(jsonPath("$.data.eventNo").value(Matchers.startsWith("EV-")))
                        .andExpect(jsonPath("$.data.eventStatus").value("REGISTERED"))
                        .andReturn(),
                "eventNo"
        );

        mockMvc.perform(post("/api/events/{eventNo}/triage", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "eventLevel": "MAJOR",
                                  "teamLeaderUsername": "cargo.manager",
                                  "comment": "需要部门负责人牵头组织调查。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.eventStatus").value("TEAM_ASSIGNED"))
                .andExpect(jsonPath("$.data.eventLevel").value("MAJOR"))
                .andExpect(jsonPath("$.data.teamLeaderUsername").value("cargo.manager"))
                .andExpect(jsonPath("$.data.triageComment").value("需要部门负责人牵头组织调查。"));

        mockMvc.perform(get("/api/events/{eventNo}", eventNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.eventNo").value(eventNo))
                .andExpect(jsonPath("$.data.eventStatus").value("TEAM_ASSIGNED"))
                .andExpect(jsonPath("$.data.teamLeaderUsername").value("cargo.manager"));

        mockMvc.perform(get("/api/events")
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].eventNo", Matchers.hasItem(eventNo)));
    }

    @Test
    void shouldMaintainInvestigationContentAndApproveReport() throws Exception {
        String eventNo = createEvent("调查内容维护样例", "用于验证团队、证据、时间线、原因分析和调查报告审批。");

        mockMvc.perform(post("/api/events/{eventNo}/triage", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "eventLevel": "SERIOUS",
                                  "teamLeaderUsername": "sms.admin",
                                  "comment": "由安全管理员牵头开展专项调查。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.eventStatus").value("TEAM_ASSIGNED"));

        mockMvc.perform(post("/api/events/{eventNo}/team", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "cargo.contact",
                                  "memberRole": "MEMBER"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.teamMembers[0].memberRole").value("MEMBER"));

        mockMvc.perform(post("/api/events/{eventNo}/evidence", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fileName": "现场监控截图.png",
                                  "fileKey": "event-evidence-demo",
                                  "description": "保留现场截图作为初步证据。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.eventStatus").value("INVESTIGATING"))
                .andExpect(jsonPath("$.data.evidences[0].fileKey").value("event-evidence-demo"));

        mockMvc.perform(post("/api/events/{eventNo}/timeline", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "timelineStage": "现场核查",
                                  "timelineDescription": "完成现场人员访谈和设施核查。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.timelines[0].timelineStage").value("现场核查"));

        mockMvc.perform(post("/api/events/{eventNo}/causes", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "causeCategory": "直接原因",
                                  "causeDescription": "现场交接班未完整确认设备警示状态。",
                                  "correctiveProposal": "补强交接班检查项并增加复核点。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.causes[0].causeCategory").value("直接原因"));

        mockMvc.perform(post("/api/events/{eventNo}/report", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "reportSummary": "调查确认现场交接班管理存在缺口。",
                                  "analysisConclusion": "主要原因是交接班检查项不完整。",
                                  "actionRecommendation": "完善交接班清单并纳入抽查。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.eventStatus").value("REPORT_PENDING_APPROVAL"))
                .andExpect(jsonPath("$.data.reports[0].reportStatus").value("SUBMITTED"));

        mockMvc.perform(post("/api/events/{eventNo}/report-approval", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "approved": true,
                                  "comment": "调查结论清晰，同意转入经验反馈或后续措施阶段。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.reports[0].reportStatus").value("APPROVED"));

        mockMvc.perform(get("/api/events/{eventNo}", eventNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.teamMembers", Matchers.hasSize(1)))
                .andExpect(jsonPath("$.data.evidences", Matchers.hasSize(1)))
                .andExpect(jsonPath("$.data.timelines", Matchers.hasSize(1)))
                .andExpect(jsonPath("$.data.causes", Matchers.hasSize(1)))
                .andExpect(jsonPath("$.data.reports[0].reportStatus").value("APPROVED"))
                .andExpect(jsonPath("$.data.eventStatus").value("ACTION_TRACKING"));

        mockMvc.perform(post("/api/feedbacks/from-event/{eventNo}", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "feedbackTitle": "不应直接创建反馈",
                                  "feedbackContent": "有措施建议时必须先闭环调查措施。"
                                }
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldCreateActionDriveRectificationAndPublishFeedback() throws Exception {
        String eventNo = createEvent("事件整改与经验反馈样例", "用于验证调查措施、整改联动和经验反馈发布。");

        mockMvc.perform(post("/api/events/{eventNo}/triage", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "eventLevel": "MAJOR",
                                  "teamLeaderUsername": "sms.admin",
                                  "comment": "由安全管理员牵头推动后续整改。"
                                }
                                """))
                .andExpect(status().isOk());

        addInvestigationMaterial(eventNo);

        mockMvc.perform(post("/api/events/{eventNo}/report", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "reportSummary": "调查确认需要追加现场整改措施。",
                                  "analysisConclusion": "需要立刻补充防护与交接班要求。",
                                  "actionRecommendation": "生成整改任务并跟踪验证。"
                                }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/events/{eventNo}/report-approval", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "approved": true,
                                  "comment": "批准调查报告并转入措施执行。"
                                }
                                """))
                .andExpect(status().isOk());

        MvcResult actionResult = mockMvc.perform(post("/api/events/{eventNo}/actions", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "actionTitle": "完善交接班现场复核机制",
                                  "actionDescription": "新增班前复核表并要求留档。",
                                  "responsibleUsername": "cargo.supervisor",
                                  "managerUsername": "cargo.manager",
                                  "dueDate": "2026-05-20T18:00:00+08:00"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.eventStatus").value("ACTION_TRACKING"))
                .andExpect(jsonPath("$.data.currentNode").value("ACTION_DEPT_ACCEPT"))
                .andExpect(jsonPath("$.data.currentAssigneeId").value(10003))
                .andExpect(jsonPath("$.data.verificationAssigneeId").value(10001))
                .andExpect(jsonPath("$.data.actions[0].actionStatus").value("PENDING_ACCEPT"))
                .andReturn();

        JsonNode actionData = readData(actionResult);
        String taskNo = actionData.path("actions").get(0).path("rectificationTaskNo").asText();

        mockMvc.perform(get("/api/rectifications/{taskNo}", taskNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.taskNo").value(taskNo))
                .andExpect(jsonPath("$.data.currentStage").value("PENDING_ACCEPT"));

        mockMvc.perform(get("/api/rectifications")
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.taskNo=='" + taskNo + "')]", Matchers.hasSize(1)));

        mockMvc.perform(get("/api/files")
                        .header(USERNAME_HEADER, "sms.admin")
                        .param("businessType", "rectification")
                        .param("businessNo", taskNo))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/rectifications/{taskNo}/accept", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "operatorId": "10003",
                                  "comment": "部门接口人已接收事件调查措施整改任务。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_INTERNAL_ASSIGN"));

        mockMvc.perform(post("/api/rectifications/{taskNo}/internal-assign", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "operatorId": "10003",
                                  "assigneeUserId": "10002",
                                  "comment": "分派给货站主管实施。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_PLAN_SUBMIT"))
                .andExpect(jsonPath("$.data.departmentApproverUserId").value("10005"));

        mockMvc.perform(post("/api/rectifications/{taskNo}/plan", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "submittedBy": "10002",
                                  "causeAnalysis": "交接班复核机制未完整覆盖异常场景。",
                                  "planContent": "先补齐复核表，再组织岗位交底和抽查。",
                                  "planDueDate": "2026-05-10T18:00:00+08:00",
                                  "evidenceKey": "event-plan-proof"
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
                                  "comment": "整改计划可执行。"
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
                                  "result": "已完成复核表上线和岗位交底。",
                                  "evidenceKey": "event-result-proof"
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
                                  "comment": "部门已确认整改完成。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_DEPARTMENT_JUDGMENT"));

        mockMvc.perform(get("/api/rectifications/{taskNo}", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.reportType").value("EVENT_ACTION"))
                .andExpect(jsonPath("$.data.reportTitle").value("事件整改与经验反馈样例 / 完善交接班现场复核机制"))
                .andExpect(jsonPath("$.data.currentStage").value("PENDING_DEPARTMENT_JUDGMENT"))
                .andExpect(jsonPath("$.data.verificationAssigneeId").value(10001));

        mockMvc.perform(get("/api/files")
                        .header(USERNAME_HEADER, "sms.admin")
                        .param("businessType", "rectification")
                        .param("businessNo", taskNo))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/events/{eventNo}", eventNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.eventStatus").value("ACTION_TRACKING"))
                .andExpect(jsonPath("$.data.currentAssigneeId").value(10003))
                .andExpect(jsonPath("$.data.verificationAssigneeId").value(10001))
                .andExpect(jsonPath("$.data.actions[0].actionStatus").value("PENDING_DEPARTMENT_JUDGMENT"));

        mockMvc.perform(get("/api/workbench/todos")
                        .header(USERNAME_HEADER, "cargo.contact"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.bizNo=='" + taskNo + "' && @.roleHint=='系统接口人待判断完工归属')]",
                        Matchers.hasSize(1)));

        mockMvc.perform(post("/api/feedbacks/from-event/{eventNo}", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "feedbackTitle": "验证前不应创建反馈",
                                  "feedbackContent": "调查措施未安全验证通过前不能进入经验反馈。"
                                }
                                """))
                .andExpect(status().isBadRequest());

        advanceToSafetyAuditorCertification(taskNo);
        rejectSafetyAuditor(taskNo);

        mockMvc.perform(get("/api/events/{eventNo}", eventNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.eventStatus").value("ACTION_TRACKING"))
                .andExpect(jsonPath("$.data.currentAssigneeId").value(10003))
                .andExpect(jsonPath("$.data.actions[0].actionStatus").value("PENDING_DEPARTMENT_JUDGMENT"))
                .andExpect(jsonPath("$.data.actions[0].rectificationTaskNo").value(taskNo));

        mockMvc.perform(post("/api/feedbacks/from-event/{eventNo}", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "feedbackTitle": "验证通过前仍不应创建反馈",
                                  "feedbackContent": "二次安全验证通过前不能进入经验反馈。"
                                }
                                """))
                .andExpect(status().isBadRequest());

        advanceToSafetyAuditorCertification(taskNo);
        closeFromSafetyAuditorCertification(taskNo, "cargo.officelead");

        mockMvc.perform(get("/api/events/{eventNo}", eventNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.eventStatus").value("FEEDBACK_PENDING"))
                .andExpect(jsonPath("$.data.actions[0].actionStatus").value("CLOSED"))
                .andExpect(jsonPath("$.data.actions[0].rectificationTaskNo").value(taskNo));

        String feedbackNo = readDataField(
                mockMvc.perform(post("/api/feedbacks/from-event/{eventNo}", eventNo)
                                .header(USERNAME_HEADER, "sms.admin")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {
                                          "feedbackTitle": "事件整改经验反馈样例",
                                          "feedbackContent": "请结合整改经验完善班前复核与岗位交底。",
                                          "editorUsername": "cargo.supervisor",
                                          "reviewerUsername": "sms.admin",
                                          "flowInstanceNo": "FLOW-FB-0001"
                                        }
                                        """))
                        .andExpect(status().isOk())
                        .andExpect(jsonPath("$.data.feedbackStatus").value("DRAFT"))
                        .andExpect(jsonPath("$.data.editorUsername").value("cargo.supervisor"))
                        .andExpect(jsonPath("$.data.editorDisplayName").value("普通责任人"))
                        .andExpect(jsonPath("$.data.reviewerUsername").value("sms.admin"))
                        .andExpect(jsonPath("$.data.flowInstanceNo").value("FLOW-FB-0001"))
                        .andReturn(),
                "feedbackNo"
        );

        mockMvc.perform(post("/api/feedbacks/from-event/{eventNo}", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "feedbackTitle": "同一事件重复反馈",
                                  "feedbackContent": "同一事件只能创建一条经验反馈。",
                                  "editorUsername": "cargo.supervisor",
                                  "reviewerUsername": "sms.admin"
                                }
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/feedbacks/{feedbackNo}/review", feedbackNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "comment": "旧审核接口不能再兼做提交审核。"
                                }
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/feedbacks/{feedbackNo}", feedbackNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "targetType": "NOTICE",
                                  "targetNo": "NTC-2026-0001",
                                  "nextFlowType": "NOTICE_FLOW",
                                  "flowInstanceNo": "FLOW-FB-0002"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.feedbackStatus").value("DRAFT"))
                .andExpect(jsonPath("$.data.feedbackTitle").value("事件整改经验反馈样例"))
                .andExpect(jsonPath("$.data.targetType").value("NOTICE"))
                .andExpect(jsonPath("$.data.targetNo").value("NTC-2026-0001"))
                .andExpect(jsonPath("$.data.nextFlowType").value("NOTICE_FLOW"))
                .andExpect(jsonPath("$.data.flowInstanceNo").value("FLOW-FB-0002"));

        mockMvc.perform(put("/api/feedbacks/{feedbackNo}", feedbackNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "flowInstanceNo": "FLOW-FB-ROUTE-ONLY"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.targetType").value("NOTICE"))
                .andExpect(jsonPath("$.data.targetNo").value("NTC-2026-0001"))
                .andExpect(jsonPath("$.data.nextFlowType").value("NOTICE_FLOW"))
                .andExpect(jsonPath("$.data.flowInstanceNo").value("FLOW-FB-ROUTE-ONLY"));

        mockMvc.perform(put("/api/feedbacks/{feedbackNo}", feedbackNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "targetNo": ""
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.targetType").value("NOTICE"))
                .andExpect(jsonPath("$.data.targetNo").value(""))
                .andExpect(jsonPath("$.data.nextFlowType").value("NOTICE_FLOW"))
                .andExpect(jsonPath("$.data.flowInstanceNo").value("FLOW-FB-ROUTE-ONLY"));

        mockMvc.perform(put("/api/feedbacks/{feedbackNo}", feedbackNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "feedbackTitle": "事件管理员不应改正文标题"
                                }
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/feedbacks/{feedbackNo}", feedbackNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "targetType": "TEAM",
                                  "targetNo": "DENIED",
                                  "nextFlowType": "DENIED",
                                  "flowInstanceNo": "DENIED"
                                }
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/feedbacks/{feedbackNo}", feedbackNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "feedbackTitle": "事件整改经验反馈更新稿",
                                  "feedbackContent": "请将复核表上线、岗位交底和抽查要求纳入班组经验反馈。",
                                  "targetType": "TRAINING",
                                  "targetNo": "TRN-2026-0001",
                                  "nextFlowType": "NONE",
                                  "flowInstanceNo": "FLOW-FB-0003"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.feedbackStatus").value("DRAFT"))
                .andExpect(jsonPath("$.data.feedbackTitle").value("事件整改经验反馈更新稿"))
                .andExpect(jsonPath("$.data.feedbackContent").value("请将复核表上线、岗位交底和抽查要求纳入班组经验反馈。"))
                .andExpect(jsonPath("$.data.targetType").value("TRAINING"))
                .andExpect(jsonPath("$.data.targetNo").value("TRN-2026-0001"))
                .andExpect(jsonPath("$.data.nextFlowType").value("NONE"))
                .andExpect(jsonPath("$.data.flowInstanceNo").value("FLOW-FB-0003"));

        mockMvc.perform(post("/api/feedbacks/{feedbackNo}/submit-review", feedbackNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "comment": "非编辑人不能提交审核。"
                                }
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/feedbacks/{feedbackNo}/submit-review", feedbackNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "reviewerUsername": "cargo.supervisor",
                                  "comment": "不能指派无审核权限的审核人。"
                                }
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/feedbacks/{feedbackNo}/submit-review", feedbackNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "comment": "提交安全管理员审核。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.feedbackStatus").value("REVIEW_PENDING"))
                .andExpect(jsonPath("$.data.reviewSubmittedAt").isNotEmpty());

        grantOfficeLeaderFeedbackPermission(74);
        grantOfficeLeaderFeedbackPermission(75);

        mockMvc.perform(post("/api/feedbacks/{feedbackNo}/review", feedbackNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "approved": true,
                                  "comment": "有审核权限但不是指定审核人。"
                                }
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/feedbacks/{feedbackNo}/publish", feedbackNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "comment": "未完成审核前不允许发布。"
                                }
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/feedbacks/{feedbackNo}/review", feedbackNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "approved": false,
                                  "comment": "请补充具体流出对象。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.feedbackStatus").value("REJECTED"))
                .andExpect(jsonPath("$.data.reviewComment").value("请补充具体流出对象。"));

        mockMvc.perform(put("/api/feedbacks/{feedbackNo}", feedbackNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "feedbackTitle": "事件整改经验反馈最终稿",
                                  "feedbackContent": "面向货站班组发布班前复核表、岗位交底和抽查留痕要求。",
                                  "targetType": "TEAM",
                                  "targetNo": "CARGO-HANDLING-OPS",
                                  "nextFlowType": "TRAINING_NOTICE",
                                  "flowInstanceNo": "FLOW-FB-0004"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.feedbackStatus").value("REJECTED"))
                .andExpect(jsonPath("$.data.feedbackTitle").value("事件整改经验反馈最终稿"))
                .andExpect(jsonPath("$.data.targetType").value("TEAM"))
                .andExpect(jsonPath("$.data.targetNo").value("CARGO-HANDLING-OPS"))
                .andExpect(jsonPath("$.data.nextFlowType").value("TRAINING_NOTICE"))
                .andExpect(jsonPath("$.data.flowInstanceNo").value("FLOW-FB-0004"));

        mockMvc.perform(post("/api/feedbacks/{feedbackNo}/submit-review", feedbackNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "comment": "已补充流出对象，再次提交审核。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.feedbackStatus").value("REVIEW_PENDING"))
                .andExpect(jsonPath("$.data.reviewSubmittedAt").isNotEmpty());

        mockMvc.perform(post("/api/feedbacks/{feedbackNo}/review", feedbackNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "approved": true,
                                  "comment": "反馈内容完整，可以发布。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.feedbackStatus").value("REVIEW_APPROVED"));

        mockMvc.perform(post("/api/feedbacks/{feedbackNo}/publish", feedbackNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "comment": "有发布权限但不是事件管理员。"
                                }
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/feedbacks/{feedbackNo}/archive", feedbackNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "comment": "发布前不能归档。"
                                }
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/feedbacks/{feedbackNo}/publish", feedbackNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "comment": "面向相关岗位发布经验反馈。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.feedbackStatus").value("PUBLISHED"))
                .andExpect(jsonPath("$.data.publisherUserId").value(10001))
                .andExpect(jsonPath("$.data.publisherUsername").value("sms.admin"))
                .andExpect(jsonPath("$.data.publishedByUsername").value("sms.admin"))
                .andExpect(jsonPath("$.data.allowedNextFlows[0]").value("TRAINING"))
                .andExpect(jsonPath("$.data.allowedNextFlows[1]").value("KNOWLEDGE"))
                .andExpect(jsonPath("$.data.allowedNextFlows[2]").value("BULLETIN"));

        mockMvc.perform(post("/api/feedbacks/{feedbackNo}/archive", feedbackNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "comment": "有归档权限但不是事件管理员。"
                                }
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/feedbacks/{feedbackNo}/archive", feedbackNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "comment": "反馈发布完成，归档留痕。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.feedbackStatus").value("ARCHIVED"))
                .andExpect(jsonPath("$.data.archivedAt").isNotEmpty());

        mockMvc.perform(get("/api/feedbacks")
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].feedbackNo", Matchers.hasItem(feedbackNo)));

        mockMvc.perform(get("/api/events/{eventNo}", eventNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.eventStatus").value("CLOSED"))
                .andExpect(jsonPath("$.data.feedback.feedbackNo").value(feedbackNo))
                .andExpect(jsonPath("$.data.feedback.feedbackStatus").value("ARCHIVED"))
                .andExpect(jsonPath("$.data.feedback.targetType").value("TEAM"))
                .andExpect(jsonPath("$.data.feedback.targetNo").value("CARGO-HANDLING-OPS"))
                .andExpect(jsonPath("$.data.feedback.nextFlowType").value("TRAINING_NOTICE"))
                .andExpect(jsonPath("$.data.feedback.flowInstanceNo").value("FLOW-FB-0004"));
    }

    private String createEvent(String title, String description) throws Exception {
        return readDataField(
                mockMvc.perform(post("/api/events")
                                .header(USERNAME_HEADER, "sms.admin")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {
                                          "eventTitle": "%s",
                                          "eventLevel": "GENERAL",
                                          "eventCategory": "地面运行",
                                          "description": "%s",
                                          "departmentCode": "CARGO-HANDLING",
                                          "officeCode": "CARGO-HANDLING-OFFICE"
                                        }
                                        """.formatted(title, description)))
                        .andExpect(status().isOk())
                        .andReturn(),
                "eventNo"
        );
    }

    private void addInvestigationMaterial(String eventNo) throws Exception {
        mockMvc.perform(post("/api/events/{eventNo}/evidence", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fileName": "事件整改证据.png",
                                  "fileKey": "event-action-evidence-demo",
                                  "description": "措施闭环测试的调查证据。"
                                }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/events/{eventNo}/timeline", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "timelineStage": "调查核查",
                                  "timelineDescription": "确认现场整改事项和责任边界。"
                                }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/events/{eventNo}/causes", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "causeCategory": "管理原因",
                                  "causeDescription": "交接班复核机制未形成闭环。",
                                  "correctiveProposal": "纳入一期整改任务跟踪。"
                                }
                                """))
                .andExpect(status().isOk());
    }

    private void grantOfficeLeaderFeedbackPermission(long permissionId) {
        jdbcTemplate.update("""
                insert into sys_role_permission (role_id, permission_id, created_at)
                select 10, ?, current_timestamp
                where not exists (
                    select 1 from sys_role_permission where role_id = 10 and permission_id = ?
                )
                """, permissionId, permissionId);
    }

    private String readDataField(MvcResult mvcResult, String fieldName) throws Exception {
        return readData(mvcResult).path(fieldName).asText();
    }

    private JsonNode readData(MvcResult mvcResult) throws Exception {
        JsonNode root = objectMapper.readTree(mvcResult.getResponse().getContentAsString());
        return root.path("data");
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

    private void advanceToSafetyAuditorCertification(String taskNo) throws Exception {
        String departmentContactId = String.valueOf(userId("cargo.contact"));
        String systemOwnerId = String.valueOf(userId("cargo.manager"));
        String safetyContactId = String.valueOf(userId("safety.contact"));
        String safetyAuditorId = String.valueOf(userId("safety.auditor"));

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
    }

    private void rejectSafetyAuditor(String taskNo) throws Exception {
        String safetyAuditorId = String.valueOf(userId("safety.auditor"));
        mockMvc.perform(post("/api/rectifications/{taskNo}/verify", taskNo)
                        .header(USERNAME_HEADER, "safety.auditor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"verifier":"%s","passed":false,"comment":"安全审计员再认证驳回。"}
                                """.formatted(safetyAuditorId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_DEPARTMENT_JUDGMENT"));
    }

    private void closeFromSafetyAuditorCertification(String taskNo, String departmentApproverUsername) throws Exception {
        String safetyAuditorId = String.valueOf(userId("safety.auditor"));
        String departmentApproverId = String.valueOf(userId(departmentApproverUsername));
        String safetyOfficeLeadId = String.valueOf(userId("safety.officelead"));
        String safetySystemOwnerId = String.valueOf(userId("safety.owner"));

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
}

package com.cargoair.sms.event;

import com.cargoair.sms.event.application.EventApplicationService;
import com.cargoair.sms.event.application.transition.EventFeedbackEligibilityService;
import com.cargoair.sms.feedback.application.FeedbackApplicationService;
import com.cargoair.sms.feedback.application.transition.FeedbackHandoffPolicy;
import com.cargoair.sms.feedback.repository.FeedbackItemRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.lang.reflect.Method;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "sms.auth.dev-header-enabled=true")
@AutoConfigureMockMvc
class EventFeedbackFlowIntegrationTests {

    private static final String USERNAME_HEADER = "X-Username";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private EventFeedbackEligibilityService eventFeedbackEligibilityService;

    @Autowired
    private FeedbackHandoffPolicy feedbackHandoffPolicy;

    @Autowired
    private FeedbackApplicationService feedbackApplicationService;

    @Autowired
    private FeedbackItemRepository feedbackItemRepository;

    @Test
    void eventShouldNotBeEligibleForFeedbackUntilAllEventActionsAreVerifiedClosed() throws Exception {
        String eventNo = createEvent("反馈准入校验事件");

        triageEvent(eventNo);
        addInvestigationMaterial(eventNo);
        submitAndApproveReport(eventNo);

        String taskNo = createAction(eventNo);
        assertThat(eventFeedbackEligibilityService.canGenerateFeedback(eventNo)).isFalse();

        progressRectificationToPendingVerification(taskNo);
        assertThat(eventFeedbackEligibilityService.canGenerateFeedback(eventNo)).isFalse();

        verifyRectification(taskNo, true, "安全验证通过，可以进入经验反馈。");
        assertThat(eventFeedbackEligibilityService.canGenerateFeedback(eventNo)).isTrue();
    }

    @Test
    void publishedFeedbackShouldExposeFutureDownstreamHandoffTargets() {
        assertThat(feedbackHandoffPolicy.allowedNextFlows("PUBLISHED"))
                .containsExactly("TRAINING", "KNOWLEDGE", "BULLETIN");
        assertThat(feedbackHandoffPolicy.allowedNextFlows("ARCHIVED")).isEmpty();
    }

    @Test
    void feedbackExtractionShouldOwnItsContractsAndPersistenceOutsideEventApplicationService() {
        Set<String> eventMethods = java.util.Arrays.stream(EventApplicationService.class.getDeclaredMethods())
                .map(Method::getName)
                .collect(java.util.stream.Collectors.toSet());
        assertThat(eventMethods)
                .doesNotContain("listFeedbacks", "createFeedback", "createFeedbackFromEvent",
                        "updateFeedback", "submitFeedbackReview", "reviewFeedback",
                        "publishFeedback", "archiveFeedback");
        assertThat(java.util.Arrays.stream(EventApplicationService.class.getDeclaredClasses())
                .map(Class::getSimpleName)
                .toList())
                .doesNotContain("FeedbackCreateCommand", "FeedbackUpdateCommand", "FeedbackSubmitReviewCommand",
                        "FeedbackReviewCommand", "FeedbackPublishCommand", "FeedbackArchiveCommand", "FeedbackSummary", "RoutingField");
        assertThat(feedbackApplicationService.getClass().getPackageName())
                .isEqualTo("com.cargoair.sms.feedback.application");
        assertThat(FeedbackItemRepository.class.getPackageName())
                .isEqualTo("com.cargoair.sms.feedback.repository");
    }

    private String createEvent(String title) throws Exception {
        return readDataField(
                mockMvc.perform(post("/api/events")
                                .header(USERNAME_HEADER, "sms.admin")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {
                                          "eventTitle": "%s",
                                          "eventLevel": "GENERAL",
                                          "eventCategory": "地面运行",
                                          "description": "用于反馈准入规则验证。",
                                          "departmentCode": "CARGO-HANDLING",
                                          "officeCode": "CARGO-HANDLING-OFFICE"
                                        }
                                        """.formatted(title)))
                        .andExpect(status().isOk())
                        .andReturn(),
                "eventNo"
        );
    }

    private void triageEvent(String eventNo) throws Exception {
        mockMvc.perform(post("/api/events/{eventNo}/triage", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "eventLevel": "MAJOR",
                                  "teamLeaderUsername": "sms.admin",
                                  "comment": "由安全管理员牵头调查。"
                                }
                                """))
                .andExpect(status().isOk());
    }

    private void addInvestigationMaterial(String eventNo) throws Exception {
        mockMvc.perform(post("/api/events/{eventNo}/evidence", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fileName": "event-feedback-eligibility.png",
                                  "fileKey": "event-feedback-eligibility",
                                  "description": "反馈准入测试证据。"
                                }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/events/{eventNo}/timeline", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "timelineStage": "调查核查",
                                  "timelineDescription": "完成现场核查和责任界面确认。"
                                }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/events/{eventNo}/causes", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "causeCategory": "管理原因",
                                  "causeDescription": "整改闭环前不得提前启动经验反馈。",
                                  "correctiveProposal": "验证完成后再开放反馈。"
                                }
                                """))
                .andExpect(status().isOk());
    }

    private void submitAndApproveReport(String eventNo) throws Exception {
        mockMvc.perform(post("/api/events/{eventNo}/report", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "reportSummary": "调查确认需要生成整改措施。",
                                  "analysisConclusion": "必须先完成措施验证。",
                                  "actionRecommendation": "生成整改任务并完成验证。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.eventStatus").value("REPORT_PENDING_APPROVAL"));

        mockMvc.perform(post("/api/events/{eventNo}/report-approval", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "approved": true,
                                  "comment": "批准并转入措施执行。"
                                }
                                """))
                .andExpect(status().isOk());
    }

    private String createAction(String eventNo) throws Exception {
        MvcResult actionResult = mockMvc.perform(post("/api/events/{eventNo}/actions", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "actionTitle": "完成反馈前闭环验证",
                                  "actionDescription": "补齐现场复核并完成安全验证。",
                                  "responsibleUsername": "cargo.supervisor",
                                  "managerUsername": "cargo.manager",
                                  "dueDate": "2026-05-20T18:00:00+08:00"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.actions[0].actionStatus").value("PENDING_ACCEPT"))
                .andReturn();
        return readData(actionResult).path("actions").get(0).path("rectificationTaskNo").asText();
    }

    private void progressRectificationToPendingVerification(String taskNo) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/accept", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "operatorId": "10003",
                                  "comment": "部门接口人接收任务。"
                                }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/rectifications/{taskNo}/internal-assign", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "operatorId": "10003",
                                  "assigneeUserId": "10002",
                                  "comment": "分派给货站主管。"
                                }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/rectifications/{taskNo}/plan", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "submittedBy": "10002",
                                  "causeAnalysis": "整改闭环前缺少岗位复核记录。",
                                  "planContent": "实施复核和岗位交底。",
                                  "planDueDate": "2026-05-18T18:00:00+08:00",
                                  "evidenceKey": "fb-eligibility-plan"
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
                                  "comment": "计划通过。"
                                }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/rectifications/{taskNo}/result", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "submittedBy": "10002",
                                  "result": "已完成整改实施。",
                                  "evidenceKey": "fb-eligibility-result"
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
                                  "comment": "完成结果通过。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_VERIFICATION"));
    }

    private void verifyRectification(String taskNo, boolean passed, String comment) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/verify", taskNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "verifier": "10001",
                                  "passed": %s,
                                  "comment": "%s"
                                }
                                """.formatted(Boolean.toString(passed), comment)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.passed").value(passed));
    }

    private String readDataField(MvcResult mvcResult, String fieldName) throws Exception {
        return readData(mvcResult).path(fieldName).asText();
    }

    private JsonNode readData(MvcResult mvcResult) throws Exception {
        JsonNode root = objectMapper.readTree(mvcResult.getResponse().getContentAsString());
        return root.path("data");
    }
}

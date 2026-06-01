package com.cargoair.sms.report;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.cargoair.sms.report.application.ReportApplicationService;
import com.cargoair.sms.report.application.transition.ReportTransitionOrchestrator;
import com.cargoair.sms.report.application.transition.ReportTransitionPolicy;
import com.cargoair.sms.rectification.api.RectificationController;
import com.cargoair.sms.rectification.application.RectificationInternalAssignCommand;
import com.cargoair.sms.rectification.application.RectificationApplicationService;
import com.cargoair.sms.rectification.repository.RectificationTaskRepository;
import com.cargoair.sms.report.domain.ReportStatus;
import com.cargoair.sms.report.domain.ReportType;
import com.cargoair.sms.report.repository.ReportRepository;
import com.cargoair.sms.shared.relation.BusinessRelationRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.SpyBean;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.times;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "sms.auth.dev-header-enabled=true",
        "sms.dingtalk.mock-enabled=true"
})
@AutoConfigureMockMvc
class ReportTransitionIntegrationTests {

    private static final String USERNAME_HEADER = "X-Username";

    @Autowired
    private ReportTransitionPolicy reportTransitionPolicy;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private RectificationTaskRepository rectificationTaskRepository;

    @Autowired
    private ReportRepository reportRepository;

    @Autowired
    private BusinessRelationRepository businessRelationRepository;

    @SpyBean
    private RectificationApplicationService rectificationApplicationService;

    @Test
    void reportUnderReviewShouldAllowRectificationAndRiskTransitions() {
        assertThat(reportTransitionPolicy.allowedNextFlows("UNDER_REVIEW"))
                .containsExactlyInAnyOrder("RECTIFICATION", "RISK");
    }

    @Test
    void reportAndRectificationApplicationServicesShouldNotDependOnEachOtherDirectly() {
        assertThat(ReportApplicationService.class.getDeclaredFields())
                .extracting(field -> field.getType().getName())
                .doesNotContain(
                        RectificationApplicationService.class.getName(),
                        RectificationTaskRepository.class.getName()
                );

        assertThat(ReportTransitionOrchestrator.class.getDeclaredFields())
                .extracting(field -> field.getType().getName())
                .doesNotContain(
                        RectificationTaskRepository.class.getName()
                );

        assertThat(RectificationApplicationService.class.getDeclaredFields())
                .extracting(field -> field.getType().getName())
                .doesNotContain(
                        ReportApplicationService.class.getName(),
                        ReportRepository.class.getName(),
                        RectificationTaskRepository.class.getName()
                );

        assertThat(RectificationApplicationService.class.getDeclaredMethods())
                .filteredOn(method -> !method.isSynthetic())
                .flatExtracting(method -> java.util.Arrays.stream(method.getParameterTypes()).toList())
                .extracting(Class::getName)
                .doesNotContain(
                        RectificationController.AcceptRequest.class.getName(),
                        RectificationController.PlanRequest.class.getName(),
                        RectificationController.ApprovalRequest.class.getName(),
                        RectificationController.ResultRequest.class.getName(),
                        RectificationController.VerifyRequest.class.getName(),
                        RectificationController.InternalAssignRequest.class.getName(),
                        RectificationController.CreateRectificationTaskRequest.class.getName()
                );
    }

    @Test
    void reportAssignDepartmentEndpointShouldDelegateToRectificationWorkflow() throws Exception {
        String reportNo = mockMvc.perform(post("/api/reports")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "type": "HAZARD",
                                  "title": "兼容分派入口",
                                  "description": "验证报告内部指派入口仅作为整改流程兼容代理。",
                                  "occurrenceTime": "2026-04-21T09:30:00+08:00",
                                  "occurrenceLocation": "浦东货站",
                                  "flightNo": "CK9983",
                                  "aircraftNo": "B-2203",
                                  "cargoType": "普货",
                                  "dangerousGoodsClass": "",
                                  "channel": "WEB"
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString()
                .replaceAll("(?s).*\"reportNo\":\"([^\"]+)\".*", "$1");

        mockMvc.perform(post("/api/reports/{reportNo}/review", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reviewer":"10001","decision":"APPROVE","comment":"进入责任部门分派"}
                                """))
                .andExpect(status().isOk());

        String assignResponse = mockMvc.perform(post("/api/reports/{reportNo}/assign-department", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"assignedOrgCode":"CARGO-HANDLING-OPS","departmentContactUserId":"10003","comment":"请三日内完成整改"}
                                """))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        String taskNo = assignResponse.replaceAll("(?s).*\"rectificationTaskNo\":\"([^\"]+)\".*", "$1");

        mockMvc.perform(post("/api/rectifications/{taskNo}/accept", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"10003","comment":"部门已接收"}
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/reports/{reportNo}/internal-assign", reportNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"10003","assigneeUserId":"10002","comment":"兼容入口转派给货运主管"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.reportNo").value(reportNo))
                .andExpect(jsonPath("$.data.taskNo").value(taskNo))
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_PLAN_SUBMIT"));

        verify(rectificationApplicationService).internalAssignForReport(eq(reportNo), any(RectificationInternalAssignCommand.class));
    }

    @Test
    void reportReviewShouldStartMandatoryFlowCloseOriginalAndNotCreateRectification() throws Exception {
        String reportNo = submitVoluntaryReport("初审启动强制报告");

        String response = mockMvc.perform(post("/api/reports/{reportNo}/review", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "reviewer":"10001",
                                  "decision":"APPROVE",
                                  "comment":"启动强制报告，原自愿报告归档。",
                                  "startMandatoryReport":true,
                                  "startRiskAssessment":false,
                                  "startEventInvestigation":false
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("CLOSED"))
                .andExpect(jsonPath("$.data.mandatoryReportNo").isNotEmpty())
                .andReturn()
                .getResponse()
                .getContentAsString();

        String mandatoryReportNo = response.replaceAll("(?s).*\"mandatoryReportNo\":\"([^\"]+)\".*", "$1");
        assertThat(reportRepository.findByReportNo(reportNo)).get()
                .extracting(report -> report.getReportStatus())
                .isEqualTo(ReportStatus.CLOSED);
        assertThat(reportRepository.findByReportNo(mandatoryReportNo)).get()
                .satisfies(report -> {
                    assertThat(report.getReportType()).isEqualTo(ReportType.MANDATORY);
                    assertThat(report.getReportStatus()).isEqualTo(ReportStatus.MANDATORY_FORM_PENDING);
                });
        assertThat(rectificationTaskRepository.findBySourceTypeAndSourceNoAndDeletedFlag("REPORT", reportNo, 0))
                .isEmpty();
        assertThat(businessRelationRepository.findByFromBizTypeAndFromBizNoAndToBizTypeAndToBizNoAndRelationType(
                "REPORT", reportNo, "REPORT", mandatoryReportNo, "START_MANDATORY_REPORT"
        )).isPresent();
    }

    @Test
    void reportReviewShouldStartRiskAssessmentCloseOriginalAndNotCreateRectification() throws Exception {
        String reportNo = submitVoluntaryReport("初审启动风险评估");

        String response = mockMvc.perform(post("/api/reports/{reportNo}/review", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "reviewer":"10001",
                                  "decision":"APPROVE",
                                  "comment":"启动风险评估，原自愿报告归档。",
                                  "startMandatoryReport":false,
                                  "startRiskAssessment":true,
                                  "startEventInvestigation":false,
                                  "riskAssessment":{
                                    "hazardTitle":"初审启动风险评估",
                                    "description":"由安全信息报告初审分流启动风险评估。",
                                    "riskLevel":"MEDIUM",
                                    "riskOwner":"cargo.supervisor"
                                  }
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("CLOSED"))
                .andExpect(jsonPath("$.data.riskNo").isNotEmpty())
                .andReturn()
                .getResponse()
                .getContentAsString();

        String riskNo = response.replaceAll("(?s).*\"riskNo\":\"([^\"]+)\".*", "$1");
        assertThat(reportRepository.findByReportNo(reportNo)).get()
                .extracting(report -> report.getReportStatus())
                .isEqualTo(ReportStatus.CLOSED);
        assertThat(rectificationTaskRepository.findBySourceTypeAndSourceNoAndDeletedFlag("REPORT", reportNo, 0))
                .isEmpty();
        assertThat(businessRelationRepository.findByFromBizTypeAndFromBizNoAndToBizTypeAndToBizNoAndRelationType(
                "REPORT", reportNo, "RISK", riskNo, "START_RISK_ASSESSMENT"
        )).isPresent();
    }

    @Test
    void reportReviewShouldStartEventInvestigationCloseOriginalAndNotCreateRectification() throws Exception {
        String reportNo = submitVoluntaryReport("初审启动事件调查");

        String response = mockMvc.perform(post("/api/reports/{reportNo}/review", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "reviewer":"10001",
                                  "decision":"APPROVE",
                                  "comment":"启动事件调查，原自愿报告归档。",
                                  "startMandatoryReport":false,
                                  "startRiskAssessment":false,
                                  "startEventInvestigation":true,
                                  "eventInvestigation":{
                                    "eventTitle":"初审启动事件调查",
                                    "eventLevel":"GENERAL",
                                    "description":"由安全信息报告初审分流启动事件调查。",
                                    "occurredAt":"2026-04-21T09:30:00+08:00",
                                    "location":"浦东货站"
                                  }
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("CLOSED"))
                .andExpect(jsonPath("$.data.eventNo").isNotEmpty())
                .andReturn()
                .getResponse()
                .getContentAsString();

        String eventNo = response.replaceAll("(?s).*\"eventNo\":\"([^\"]+)\".*", "$1");
        assertThat(reportRepository.findByReportNo(reportNo)).get()
                .extracting(report -> report.getReportStatus())
                .isEqualTo(ReportStatus.CLOSED);
        assertThat(rectificationTaskRepository.findBySourceTypeAndSourceNoAndDeletedFlag("REPORT", reportNo, 0))
                .isEmpty();
        assertThat(businessRelationRepository.findByFromBizTypeAndFromBizNoAndToBizTypeAndToBizNoAndRelationType(
                "REPORT", reportNo, "EVENT", eventNo, "START_EVENT_INVESTIGATION"
        )).isPresent();
    }

    @Test
    void reportReviewRejectShouldRequireCommentAndCloseWhenProvided() throws Exception {
        String reportNo = submitVoluntaryReport("初审无效关闭");

        mockMvc.perform(post("/api/reports/{reportNo}/review", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reviewer":"10001","decision":"REJECT","comment":""}
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/reports/{reportNo}/review", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reviewer":"10001","decision":"REJECT","comment":"重复报告，关闭归档。"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("VOIDED"));
    }

    @Test
    void rectificationAcceptReturnShouldRequireReason() throws Exception {
        String reportNo = submitReviewedAndAssignedReport("接收退回原因必填");
        String assignResponse = mockMvc.perform(post("/api/reports/{reportNo}/assign-department", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"assignedOrgCode":"CARGO-HANDLING-OPS","departmentContactUserId":"10003","comment":"请判断责任归属"}
                                """))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String taskNo = assignResponse.replaceAll("(?s).*\"rectificationTaskNo\":\"([^\"]+)\".*", "$1");

        mockMvc.perform(post("/api/rectifications/{taskNo}/accept", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"10003","accepted":false,"comment":""}
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/rectifications/{taskNo}/accept", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"10003","accepted":false,"comment":"不属于本系统责任，退回重新分发。"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("RETURNED_TO_ASSIGNMENT"));
    }

    @Test
    void unifiedRectificationSourceEndpointShouldCreatePendingAcceptTask() throws Exception {
        String reportNo = submitVoluntaryReport("统一整改来源入口");

        String response = mockMvc.perform(post("/api/rectifications/sources")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "sourceType":"REPORT",
                                  "sourceNo":"%s",
                                  "sourceTitle":"统一整改来源入口",
                                  "systemContactUsername":"cargo.contact",
                                  "officeLeaderUsername":"cargo.officelead",
                                  "createdBy":"sms.admin",
                                  "description":"由统一来源入口创建整改任务。"
                                }
                                """.formatted(reportNo)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_ACCEPT"))
                .andExpect(jsonPath("$.data.rectificationTaskNo").isNotEmpty())
                .andReturn()
                .getResponse()
                .getContentAsString();

        String taskNo = response.replaceAll("(?s).*\"rectificationTaskNo\":\"([^\"]+)\".*", "$1");
        assertThat(rectificationTaskRepository.findBySourceTypeAndSourceNoAndDeletedFlag("REPORT", reportNo, 0))
                .get()
                .satisfies(task -> {
                    assertThat(task.getTaskNo()).isEqualTo(taskNo);
                    assertThat(task.getTaskStatus()).isEqualTo("PENDING_ACCEPT");
                    assertThat(task.getDepartmentContactId()).isEqualTo(10003L);
                    assertThat(task.getDepartmentApproverId()).isEqualTo(10005L);
                });
    }

    @Test
    void legacyRectificationFromReportEndpointShouldBehaveAsCompatibilityWrapper() throws Exception {
        String reportNo = mockMvc.perform(post("/api/reports")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "type": "HAZARD",
                                  "title": "兼容整改入口",
                                  "description": "验证遗留整改创建入口只是兼容包装，不是独立创建器。",
                                  "occurrenceTime": "2026-04-21T09:30:00+08:00",
                                  "occurrenceLocation": "浦东货站",
                                  "flightNo": "CK9984",
                                  "aircraftNo": "B-2204",
                                  "cargoType": "普货",
                                  "dangerousGoodsClass": "",
                                  "channel": "WEB"
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString()
                .replaceAll("(?s).*\"reportNo\":\"([^\"]+)\".*", "$1");

        mockMvc.perform(post("/api/reports/{reportNo}/review", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reviewer":"10001","decision":"APPROVE","comment":"进入责任部门分派"}
                                """))
                .andExpect(status().isOk());

        String assignResponse = mockMvc.perform(post("/api/reports/{reportNo}/assign-department", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"assignedOrgCode":"CARGO-HANDLING-OPS","departmentContactUserId":"10003","comment":"请三日内完成整改"}
                                """))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        String taskNo = assignResponse.replaceAll("(?s).*\"rectificationTaskNo\":\"([^\"]+)\".*", "$1");

        mockMvc.perform(post("/api/rectifications/from-report/{reportNo}", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"assignee":"10002","dueDate":"2026-05-20T18:00:00+08:00","measure":"不应独立创建新任务"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.taskNo").value(taskNo))
                .andExpect(jsonPath("$.data.reportNo").value(reportNo));

        assertThat(rectificationTaskRepository.findBySourceTypeAndSourceNoAndDeletedFlag("REPORT", reportNo, 0))
                .get()
                .extracting(task -> task.getTaskNo())
                .isEqualTo(taskNo);

        verify(rectificationApplicationService, times(1))
                .createFromReportCompatibility(eq(reportNo), any());
    }

    @Test
    void voluntaryReporterShouldSeeOwnReportFullyAndOtherVoluntaryReportsWithoutSubmitterIdentity() throws Exception {
        String ownDraftNo = uploadReportSubmitDraft("cargo.supervisor", 10002L, "own-submit.txt");
        String otherDraftNo = uploadReportSubmitDraft("cargo.officelead", 10005L, "other-submit.txt");
        String ownTitle = "voluntary-own-visible-" + System.nanoTime();
        String otherTitle = "voluntary-other-anonymized-" + System.nanoTime();
        String ownReportNo = submitVoluntaryReportWithDraft(ownTitle, "cargo.supervisor", ownDraftNo);
        String otherReportNo = submitVoluntaryReportWithDraft(otherTitle, "cargo.officelead", otherDraftNo);

        String listResponse = mockMvc.perform(get("/api/reports")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .param("type", "VOLUNTARY"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        List<Map<String, Object>> reports = castRows(responseData(listResponse));
        Map<String, Object> ownRow = rowByReportNo(reports, ownReportNo);
        Map<String, Object> otherRow = rowByReportNo(reports, otherReportNo);

        assertThat(ownRow.get("submitterIdentityVisible")).isEqualTo(true);
        assertThat(String.valueOf(ownRow.get("submitterId"))).isEqualTo("10002");
        assertThat(String.valueOf(ownRow.get("submitterName"))).isNotBlank();
        assertThat(otherRow.get("submitterIdentityVisible")).isEqualTo(false);
        assertThat(otherRow.get("submitterId")).isEqualTo("");
        assertThat(otherRow.get("submitterName")).isEqualTo("");

        Map<String, Object> ownDetail = castMap(responseData(mockMvc.perform(get("/api/reports/{reportNo}", ownReportNo)
                        .header(USERNAME_HEADER, "cargo.supervisor"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString()));
        assertThat(ownDetail.get("title")).isEqualTo(ownTitle);
        assertThat(ownDetail.get("description")).isEqualTo("voluntary report detail " + ownTitle);
        assertThat(ownDetail.get("occurrenceLocation")).isEqualTo("PVG acceptance desk");
        assertThat(ownDetail.get("submitterIdentityVisible")).isEqualTo(true);
        Map<String, Object> ownSubmit = timelineRow(castRows(ownDetail.get("timeline")), "SUBMIT");
        assertThat(String.valueOf(ownSubmit.get("operatorName"))).isNotBlank();
        assertThat(castRows(ownSubmit.get("attachments")))
                .extracting(row -> row.get("uploadedByName"))
                .allSatisfy(value -> assertThat(String.valueOf(value)).isNotBlank());

        Map<String, Object> otherDetail = castMap(responseData(mockMvc.perform(get("/api/reports/{reportNo}", otherReportNo)
                        .header(USERNAME_HEADER, "cargo.supervisor"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString()));
        assertThat(otherDetail.get("title")).isEqualTo(otherTitle);
        assertThat(otherDetail.get("description")).isEqualTo("voluntary report detail " + otherTitle);
        assertThat(otherDetail.get("occurrenceTime")).isNotNull();
        assertThat(otherDetail.get("occurrenceLocation")).isEqualTo("PVG acceptance desk");
        assertThat(otherDetail.get("flightNo")).isEqualTo("CK9985");
        assertThat(otherDetail.get("aircraftNo")).isEqualTo("B-2205");
        assertThat(otherDetail.get("cargoType")).isEqualTo("general cargo");
        assertThat(otherDetail.get("dangerousGoodsClass")).isEqualTo("");
        assertThat(otherDetail.get("submitterIdentityVisible")).isEqualTo(false);
        Map<String, Object> otherSubmit = timelineRow(castRows(otherDetail.get("timeline")), "SUBMIT");
        assertThat(otherSubmit.get("operatorId")).isEqualTo("");
        assertThat(otherSubmit.get("operatorName")).isEqualTo("");
        assertThat(castRows(otherSubmit.get("attachments")))
                .extracting(row -> row.get("uploadedByName"))
                .containsOnly("");

        String fileListResponse = mockMvc.perform(get("/api/files")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .param("businessType", "report")
                        .param("businessNo", otherReportNo))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        assertThat(castRows(responseData(fileListResponse)))
                .isNotEmpty()
                .extracting(row -> row.get("uploadedByName"))
                .containsOnly("");
    }

    private String submitReviewedAndAssignedReport(String title) throws Exception {
        String reportNo = submitVoluntaryReport(title);
        mockMvc.perform(post("/api/reports/{reportNo}/review", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reviewer":"10001","decision":"APPROVE","comment":"三项均否，进入责任分发。"}
                                """))
                .andExpect(status().isOk());
        return reportNo;
    }

    private String submitVoluntaryReportWithDraft(String title, String username, String attachmentDraftNo) throws Exception {
        return mockMvc.perform(post("/api/reports")
                        .header(USERNAME_HEADER, username)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "type": "VOLUNTARY",
                                  "title": "%s",
                                  "description": "voluntary report detail %s",
                                  "occurrenceTime": "2026-04-21T09:30:00+08:00",
                                  "occurrenceLocation": "PVG acceptance desk",
                                  "flightNo": "CK9985",
                                  "aircraftNo": "B-2205",
                                  "cargoType": "general cargo",
                                  "dangerousGoodsClass": "",
                                  "channel": "WEB",
                                  "attachmentDraftNo": "%s"
                                }
                                """.formatted(title, title, attachmentDraftNo == null ? "" : attachmentDraftNo)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString()
                .replaceAll("(?s).*\"reportNo\":\"([^\"]+)\".*", "$1");
    }

    private String uploadReportSubmitDraft(String username, long userId, String fileName) throws Exception {
        String draftNo = "u" + userId + "-voluntary-view-" + System.nanoTime();
        MockMultipartFile file = new MockMultipartFile(
                "file",
                fileName,
                "text/plain",
                ("attachment " + fileName).getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/files/upload")
                        .file(file)
                        .header(USERNAME_HEADER, username)
                        .param("businessType", "report-draft")
                        .param("businessNo", draftNo)
                        .param("stage", "REPORT_SUBMIT"))
                .andExpect(status().isOk());
        return draftNo;
    }

    private Object responseData(String response) throws Exception {
        Map<String, Object> root = objectMapper.readValue(response, new TypeReference<Map<String, Object>>() {
        });
        return root.get("data");
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> castMap(Object value) {
        return (Map<String, Object>) value;
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> castRows(Object value) {
        return (List<Map<String, Object>>) value;
    }

    private Map<String, Object> rowByReportNo(List<Map<String, Object>> rows, String reportNo) {
        return rows.stream()
                .filter(row -> reportNo.equals(row.get("reportNo")))
                .findFirst()
                .orElseThrow();
    }

    private Map<String, Object> timelineRow(List<Map<String, Object>> rows, String actionCode) {
        return rows.stream()
                .filter(row -> actionCode.equals(row.get("actionCode")))
                .findFirst()
                .orElseThrow();
    }

    private String submitVoluntaryReport(String title) throws Exception {
        return mockMvc.perform(post("/api/reports")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "type": "VOLUNTARY",
                                  "title": "%s",
                                  "description": "用于安全信息报告分流与独立整改闭环测试。",
                                  "occurrenceTime": "2026-04-21T09:30:00+08:00",
                                  "occurrenceLocation": "浦东货站",
                                  "flightNo": "CK9985",
                                  "aircraftNo": "B-2205",
                                  "cargoType": "普货",
                                  "dangerousGoodsClass": "",
                                  "channel": "WEB"
                                }
                                """.formatted(title)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString()
                .replaceAll("(?s).*\"reportNo\":\"([^\"]+)\".*", "$1");
    }
}

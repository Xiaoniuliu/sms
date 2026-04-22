package com.cargoair.sms;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class SmsWorkflowIntegrationTests {

    private static final String USERNAME_HEADER = "X-Username";

    @Autowired
    private MockMvc mockMvc;

    @Test
    void shouldSupportMockDingTalkLogin() throws Exception {
        mockMvc.perform(get("/api/auth/dingtalk/options"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.enabled").value(true))
                .andExpect(jsonPath("$.data.mockEnabled").value(true))
                .andExpect(jsonPath("$.data.mockAccounts[0].authCode").value("mock:dt_sms_admin"));

        mockMvc.perform(post("/api/auth/dingtalk")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "authCode": "mock:dt_sms_admin"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.username").value("sms.admin"))
                .andExpect(jsonPath("$.data.loginType").value("dingtalk"))
                .andExpect(jsonPath("$.data.mockMode").value(true));
    }

    @Test
    void shouldSubmitMandatoryReportWithStructuredMetadata() throws Exception {
        String response = mockMvc.perform(post("/api/reports")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "type": "MANDATORY",
                                  "title": "Mandatory cargo occurrence",
                                  "description": "Ground team found a cargo label mismatch before release.",
                                  "occurrenceTime": "2026-04-21T09:30:00+08:00",
                                  "occurrenceLocation": "MFM cargo station",
                                  "flightNo": "CK2021",
                                  "aircraftNo": "B-2208",
                                  "cargoType": "Dangerous Goods",
                                  "dangerousGoodsClass": "CLASS9",
                                  "channel": "WEB",
                                  "mandatoryForm": {
                                    "aircraftTypeSeries": "B737-800BCF",
                                    "registration": "B-2208",
                                    "operator": "CargoAir",
                                    "dateOfOccurrence": "2026-04-21",
                                    "fromAirport": "MFM",
                                    "toAirport": "PVG",
                                    "flightPhases": ["Parked"],
                                    "natureOfFlight": ["Sch Freight"],
                                    "occurrenceType": {
                                      "flightOpsRelated": ["Flight Operations Procedures"],
                                      "otherText": ""
                                    },
                                    "occurrenceDescription": "Ground team found a cargo label mismatch before release.",
                                    "reportKind": "Original",
                                    "investigationStatus": "Open",
                                    "reporterName": "Cargo Supervisor",
                                    "reporterPosition": "Cargo Supervisor",
                                    "employerName": "CargoAir",
                                    "reportDate": "2026-04-21"
                                  }
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.type").value("MANDATORY"))
                .andReturn()
                .getResponse()
                .getContentAsString();

        String reportNo = response.replaceAll("(?s).*\"reportNo\":\"([^\"]+)\".*", "$1");

        mockMvc.perform(get("/api/reports/{reportNo}", reportNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.type").value("MANDATORY"))
                .andExpect(jsonPath("$.data.reportMeta.mandatoryForm.aircraftTypeSeries").value("B737-800BCF"))
                .andExpect(jsonPath("$.data.reportMeta.mandatoryForm.flightPhases[0]").value("Parked"));
    }

    @Test
    void shouldSubmitAnonymousReportWithoutExplicitUsernameHeader() throws Exception {
        mockMvc.perform(post("/api/reports")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "type": "ANONYMOUS",
                                  "title": "Anonymous report",
                                  "description": "A risk point was found in the ground operation area.",
                                  "occurrenceTime": "2026-04-21T10:00:00+08:00",
                                  "occurrenceLocation": "anonymous-channel",
                                  "flightNo": "",
                                  "aircraftNo": "",
                                  "cargoType": "",
                                  "dangerousGoodsClass": "",
                                  "channel": "WEB"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.type").value("ANONYMOUS"))
                .andExpect(jsonPath("$.data.anonymous").value(true));
    }

    @Test
    void shouldRunCoreWorkflowFromSubmitToClose() throws Exception {
        String submitBody = """
                {
                  "type": "HAZARD",
                  "title": "装卸链网挂碰",
                  "description": "货板拖车转弯时链网挂碰，需要排查现场流程。",
                  "occurrenceTime": "2026-04-21T09:30:00+08:00",
                  "occurrenceLocation": "浦东货站",
                  "flightNo": "CK9981",
                  "aircraftNo": "B-2201",
                  "cargoType": "普货",
                  "dangerousGoodsClass": "",
                  "channel": "WEB"
                }
                """;

        String reportNo = mockMvc.perform(post("/api/reports")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(submitBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.status").value("SUBMITTED"))
                .andReturn()
                .getResponse()
                .getContentAsString()
                .replaceAll("(?s).*\"reportNo\":\"([^\"]+)\".*", "$1");

        mockMvc.perform(get("/api/reports/{reportNo}", reportNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.allowedTransitions[0]").value("REVIEW_APPROVE"))
                .andExpect(jsonPath("$.data.allowedTransitions[1]").value("REVIEW_REJECT"));

        mockMvc.perform(post("/api/reports/{reportNo}/review", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reviewer":"10001","decision":"APPROVE","comment":"受理并进入初审"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("UNDER_REVIEW"));

        mockMvc.perform(get("/api/reports/{reportNo}", reportNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.allowedTransitions[0]").value("ASSIGN_TO_DEPT"));

        String assignResponse = mockMvc.perform(post("/api/reports/{reportNo}/assign", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"assignedOrgCode":"CARGO-HANDLING","departmentContactUserId":"10003","departmentApproverUserId":"10004","comment":"请三日内完成整改"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("DEPT_ASSIGNED"))
                .andExpect(jsonPath("$.data.rectificationTaskNo").exists())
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
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_INTERNAL_ASSIGN"));

        mockMvc.perform(post("/api/reports/{reportNo}/internal-assign", reportNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"10003","assigneeUserId":"10002","departmentApproverUserId":"10004","comment":"分派给货运主管"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("INTERNAL_DISPATCHED"));

        mockMvc.perform(post("/api/rectifications/{taskNo}/plan", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"submittedBy":"10002","planContent":"先更新检查单并组织班前培训","planDueDate":"2026-04-25T18:00:00+08:00","evidenceKey":"plan-evidence-1"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_PLAN_APPROVAL"));

        mockMvc.perform(post("/api/rectifications/{taskNo}/plan-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.manager")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"10004","approved":true,"comment":"计划可执行"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("IMPLEMENTING"));

        mockMvc.perform(post("/api/rectifications/{taskNo}/result", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"submittedBy":"10002","result":"已完成整改并补充现场照片","evidenceKey":"evidence-1"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_COMPLETION_APPROVAL"));

        mockMvc.perform(post("/api/rectifications/{taskNo}/completion-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.manager")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"10004","approved":true,"comment":"整改结果通过"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_VERIFICATION"));

        mockMvc.perform(post("/api/rectifications/{taskNo}/verify", taskNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"verifier":"10001","passed":true,"comment":"验证通过"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.passed").value(true));

        mockMvc.perform(get("/api/reports/{reportNo}", reportNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CLOSED"))
                .andExpect(jsonPath("$.data.rectificationTaskNo").value(taskNo))
                .andExpect(jsonPath("$.data.timeline.length()").value(10));
    }
}

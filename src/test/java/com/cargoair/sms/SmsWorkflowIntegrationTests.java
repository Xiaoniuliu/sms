package com.cargoair.sms;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.hamcrest.Matchers;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "sms.auth.dev-header-enabled=true",
        "sms.dingtalk.mock-enabled=true"
})
@AutoConfigureMockMvc
class SmsWorkflowIntegrationTests {

    private static final String USERNAME_HEADER = "X-Username";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void shouldSupportMockDingTalkLogin() throws Exception {
        mockMvc.perform(get("/api/auth/dingtalk/options"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.enabled").value(true))
                .andExpect(jsonPath("$.data.mockEnabled").value(true))
                .andExpect(jsonPath("$.data.mockAccounts").isArray())
                .andExpect(jsonPath("$.data.mockAccounts.length()").value(0));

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
    void shouldReturnVoluntaryReportForResponsibilityRedistributionWhenNotOwnedBySystem() throws Exception {
        String reportNo = submitHazardReport("redistribution-not-owned-system");
        String taskNo = createRectificationTaskFromReport(reportNo);

        mockMvc.perform(post("/api/rectifications/{taskNo}/accept", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"10003","accepted":false,"comment":"not owned by cargo handling"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("RETURNED_TO_ASSIGNMENT"));

        mockMvc.perform(get("/api/reports/{reportNo}", reportNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("UNDER_REVIEW"))
                .andExpect(jsonPath("$.data.currentAssigneeName").value("信息管理员"));
    }
    @Test
    void shouldRunCoreWorkflowFromSubmitToClose() throws Exception {
        String reportNo = submitHazardReport("core-workflow-close");
        String taskNo = createRectificationTaskFromReport(reportNo);

        acceptAndAssignToSupervisor(taskNo);
        submitPlan(taskNo, "core rectification plan", "core cause analysis");
        approvePlan(taskNo);
        approveSafetyOfficePlan(taskNo);
        submitResult(taskNo, "core rectification result");
        approveCompletion(taskNo);
        passDepartmentJudgment(taskNo);
        approveSystemOwner(taskNo);
        assignSafetyAuditor(taskNo);
        passSafetyAuditorCertification(taskNo);

        String safetyOwnerId = String.valueOf(userId("safety.owner"));
        mockMvc.perform(post("/api/rectifications/{taskNo}/system-owner-close-approval", taskNo)
                        .header(USERNAME_HEADER, "safety.owner")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"close before safety office final approval"}
                                """.formatted(safetyOwnerId)))
                .andExpect(status().isBadRequest());

        approveOfficeLeaderFinal(taskNo);
        approveSystemOwnerClose(taskNo);

        mockMvc.perform(get("/api/reports/{reportNo}", reportNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CLOSED"))
                .andExpect(jsonPath("$.data.rectificationTaskNo").value(taskNo));
    }
    @Test
    void shouldRequireSafetyOfficePlanApprovalAfterOfficeLeaderApprovesPlan() throws Exception {
        String reportNo = submitHazardReport("safety-office-plan-required");
        String taskNo = createRectificationTaskFromReport(reportNo);

        acceptAndAssignToSupervisor(taskNo);
        submitPlan(taskNo, "plan requiring safety office approval");
        approvePlan(taskNo);

        mockMvc.perform(get("/api/rectifications/{taskNo}", taskNo)
                        .header(USERNAME_HEADER, "safety.officelead"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("PENDING_SAFETY_OFFICE_PLAN_APPROVAL"));

        mockMvc.perform(post("/api/rectifications/{taskNo}/result", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"submittedBy":"10002","result":"cannot submit result before safety plan approval"}
                                """))
                .andExpect(status().isBadRequest());

        approveSafetyOfficePlan(taskNo);
        submitResult(taskNo, "result after safety office plan approval");
    }
    @Test
    void shouldKeepClosedRectificationVisibleToSafetyVerifierEvenIfReportAssigneeDrifts() throws Exception {
        String reportNo = submitHazardReport("closed-visible-to-safety-verifier");
        String taskNo = createRectificationTaskFromReport(reportNo);

        acceptAndAssignToSupervisor(taskNo);
        submitPlan(taskNo, "visible rectification plan");
        approvePlan(taskNo);
        approveSafetyOfficePlan(taskNo);
        submitResult(taskNo, "visible rectification result");
        approveCompletion(taskNo);
        passDepartmentJudgment(taskNo);
        approveSystemOwner(taskNo);
        assignSafetyAuditor(taskNo);
        passSafetyAuditorCertification(taskNo);
        approveOfficeLeaderFinal(taskNo);
        approveSystemOwnerClose(taskNo);

        jdbcTemplate.update("update sms_report set current_assignee_id = ? where report_no = ?", userId("sms.admin"), reportNo);

        mockMvc.perform(get("/api/rectifications/{taskNo}", taskNo)
                        .header(USERNAME_HEADER, "safety.auditor"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CLOSED"))
                .andExpect(jsonPath("$.data.safetyAuditorName").value("安全审计员"));
    }
    @Test
    void shouldCoverSafetyOfficeAndPostCompletionRejectPathsBeforeSystemOwnerCanClose() throws Exception {
        String reportNo = submitHazardReport("workflow-reject-route-sample");
        String taskNo = createRectificationTaskFromReport(reportNo);
        acceptAndAssignToSupervisor(taskNo);
        submitPlan(taskNo, "initial plan", "initial cause analysis");
        mockMvc.perform(get("/api/rectifications/{taskNo}", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.causeAnalysis").value("initial cause analysis"));
        approvePlan(taskNo);

        String safetyOfficeLeadId = String.valueOf(userId("safety.officelead"));
        mockMvc.perform(post("/api/rectifications/{taskNo}/safety-office-plan-approval", taskNo)
                        .header(USERNAME_HEADER, "safety.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":false,"comment":"safety office rejects plan"}
                                """.formatted(safetyOfficeLeadId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_PLAN_SUBMIT"));

        submitPlan(taskNo, "plan after safety office reject", "cause after safety office reject");
        mockMvc.perform(get("/api/rectifications/{taskNo}", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.causeAnalysis").value("cause after safety office reject"));
        approvePlan(taskNo);
        approveSafetyOfficePlan(taskNo);
        submitResult(taskNo, "first completion result");

        mockMvc.perform(post("/api/rectifications/{taskNo}/completion-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"10005","approved":false,"comment":"completion approval rejected"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("IMPLEMENTING"));

        submitResult(taskNo, "completion result after rejection");
        approveCompletion(taskNo);

        mockMvc.perform(post("/api/rectifications/{taskNo}/department-judgment", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"10003","passed":false,"comment":"department judgment rejected"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_COMPLETION_APPROVAL"));

        approveCompletion(taskNo);
        passDepartmentJudgment(taskNo);

        String systemOwnerId = String.valueOf(userId("cargo.manager"));
        mockMvc.perform(post("/api/rectifications/{taskNo}/system-owner-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.manager")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":false,"comment":"system owner rejects implementation"}
                                """.formatted(systemOwnerId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("IMPLEMENTING"));

        submitResult(taskNo, "result after system owner reject");
        approveCompletion(taskNo);
        passDepartmentJudgment(taskNo);
        approveSystemOwner(taskNo);
        assignSafetyAuditor(taskNo);

        String safetyAuditorId = String.valueOf(userId("safety.auditor"));
        mockMvc.perform(post("/api/rectifications/{taskNo}/verify", taskNo)
                        .header(USERNAME_HEADER, "safety.auditor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"verifier":"%s","passed":false,"comment":"safety auditor certification rejected"}
                                """.formatted(safetyAuditorId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_DEPARTMENT_JUDGMENT"));

        passDepartmentJudgment(taskNo);
        approveSystemOwner(taskNo);
        assignSafetyAuditor(taskNo);
        passSafetyAuditorCertification(taskNo);

        mockMvc.perform(post("/api/rectifications/{taskNo}/system-owner-close-approval", taskNo)
                        .header(USERNAME_HEADER, "safety.owner")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"close before final approval rejected by status"}
                                """.formatted(userId("safety.owner"))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/rectifications/{taskNo}/office-leader-final-approval", taskNo)
                        .header(USERNAME_HEADER, "safety.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":false,"comment":"final office approval rejected"}
                                """.formatted(userId("safety.officelead"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_SAFETY_AUDITOR_CERTIFICATION"));

        passSafetyAuditorCertification(taskNo);
        approveOfficeLeaderFinal(taskNo);

        mockMvc.perform(get("/api/rectifications/{taskNo}", taskNo)
                        .header(USERNAME_HEADER, "safety.owner"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.currentStage").value("PENDING_SYSTEM_OWNER_CLOSE_APPROVAL"));

        mockMvc.perform(post("/api/rectifications/{taskNo}/system-owner-close-approval", taskNo)
                        .header(USERNAME_HEADER, "safety.owner")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":false,"comment":"safety system owner close rejected"}
                                """.formatted(userId("safety.owner"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_SAFETY_AUDITOR_CERTIFICATION"));

        passSafetyAuditorCertification(taskNo);
        approveOfficeLeaderFinal(taskNo);
        approveSystemOwnerClose(taskNo);

        mockMvc.perform(get("/api/rectifications/{taskNo}", taskNo)
                        .header(USERNAME_HEADER, "cargo.manager"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.currentStage").value("CLOSED"));

        mockMvc.perform(get("/api/reports/{reportNo}", reportNo)
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CLOSED"));
    }

    @Test
    void shouldExposeSubmittedReportAndRectificationContentInRectificationDetail() throws Exception {
        String reportNo = submitHazardReportWithDetails(
                "Visual detail source report",
                "Description visible in rectification drawer",
                "2026-04-21T11:15:00+08:00",
                "PVG ramp bay A",
                "CK7711",
                "B-7711",
                "General cargo",
                "CLASS9"
        );
        String taskNo = createRectificationTaskFromReport(reportNo, "Initial corrective measure from assignment");
        acceptAndAssignToSupervisor(taskNo);
        submitPlan(taskNo, "Plan content visible to approvers", "Root cause visible to approvers");
        approvePlan(taskNo);
        approveSafetyOfficePlan(taskNo);
        submitResult(taskNo, "Completion summary visible to approvers");

        mockMvc.perform(get("/api/rectifications/{taskNo}", taskNo)
                        .header(USERNAME_HEADER, "cargo.officelead"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sourceReportTitle").value("Visual detail source report"))
                .andExpect(jsonPath("$.data.sourceReportDescription").value("Description visible in rectification drawer"))
                .andExpect(jsonPath("$.data.sourceOccurrenceTime").value("2026-04-21T11:15:00"))
                .andExpect(jsonPath("$.data.sourceOccurrenceLocation").value("PVG ramp bay A"))
                .andExpect(jsonPath("$.data.sourceFlightNo").value("CK7711"))
                .andExpect(jsonPath("$.data.sourceAircraftNo").value("B-7711"))
                .andExpect(jsonPath("$.data.sourceCargoType").value("General cargo"))
                .andExpect(jsonPath("$.data.sourceDangerousGoodsClass").value("CLASS9"))
                .andExpect(jsonPath("$.data.measure").value("Initial corrective measure from assignment"))
                .andExpect(jsonPath("$.data.causeAnalysis").value("Root cause visible to approvers"))
                .andExpect(jsonPath("$.data.planContent").value("Plan content visible to approvers"))
                .andExpect(jsonPath("$.data.completionSummary").value("Completion summary visible to approvers"));
    }

    @Test
    void shouldRequireCommentsForResponsibleApprovalNodes() throws Exception {
        String reportNo = submitHazardReport("Approval comment required sample");
        String taskNo = createRectificationTaskFromReport(reportNo);
        acceptAndAssignToSupervisor(taskNo);
        submitPlan(taskNo, "Plan awaiting office leader approval");

        mockMvc.perform(post("/api/rectifications/{taskNo}/plan-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"10005","approved":true,"comment":"   "}
                                """))
                .andExpect(status().isBadRequest());
        approvePlan(taskNo);

        String safetyOfficeLeadId = String.valueOf(userId("safety.officelead"));
        mockMvc.perform(post("/api/rectifications/{taskNo}/safety-office-plan-approval", taskNo)
                        .header(USERNAME_HEADER, "safety.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":""}
                                """.formatted(safetyOfficeLeadId)))
                .andExpect(status().isBadRequest());
        approveSafetyOfficePlan(taskNo);

        submitResult(taskNo, "Result awaiting completion approval");
        mockMvc.perform(post("/api/rectifications/{taskNo}/completion-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"10005","approved":true,"comment":"   "}
                                """))
                .andExpect(status().isBadRequest());
        approveCompletion(taskNo);

        passDepartmentJudgment(taskNo);
        String systemOwnerId = String.valueOf(userId("cargo.manager"));
        mockMvc.perform(post("/api/rectifications/{taskNo}/system-owner-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.manager")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":""}
                                """.formatted(systemOwnerId)))
                .andExpect(status().isBadRequest());
        approveSystemOwner(taskNo);

        assignSafetyAuditor(taskNo);
        passSafetyAuditorCertification(taskNo);
        mockMvc.perform(post("/api/rectifications/{taskNo}/office-leader-final-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"10005","approved":true,"comment":"   "}
                                """))
                .andExpect(status().isBadRequest());
        approveOfficeLeaderFinal(taskNo);

        mockMvc.perform(post("/api/rectifications/{taskNo}/system-owner-close-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.manager")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":""}
                                """.formatted(systemOwnerId)))
                .andExpect(status().isBadRequest());
        approveSystemOwnerClose(taskNo);
    }

    @Test
    void shouldRouteApprovedReportToDifferentDepartmentAssignerWhenPermissionsAreSplit() throws Exception {
        String reportNo = submitHazardReport("split-permission-routing");

        mockMvc.perform(post("/api/reports/{reportNo}/review", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reviewer":"10001","decision":"APPROVE","comment":"review approved for split permission routing"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("UNDER_REVIEW"));

        mockMvc.perform(post("/api/reports/{reportNo}/assign-department", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"assignedOrgCode":"CARGO-HANDLING-OPS","departmentContactUserId":"10003","comment":"assign to cargo contact"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("DEPT_ASSIGNED"))
                .andExpect(jsonPath("$.data.assignedOrgCode").value("CARGO-HANDLING-OPS"))
                .andExpect(jsonPath("$.data.departmentContactUserId").value(10003));
    }
    private void grantRolePermission(long roleId, long permissionId) {
        removeRolePermission(roleId, permissionId);
        jdbcTemplate.update(
                "insert into sys_role_permission (role_id, permission_id, created_at) values (?, ?, current_timestamp)",
                roleId,
                permissionId
        );
    }

    private void removeRolePermission(long roleId, long permissionId) {
        jdbcTemplate.update("delete from sys_role_permission where role_id = ? and permission_id = ?",
                roleId,
                permissionId);
    }

    private void setRolePermission(long roleId, long permissionId, boolean enabled) {
        if (enabled) {
            grantRolePermission(roleId, permissionId);
        } else {
            removeRolePermission(roleId, permissionId);
        }
    }

    private boolean hasRolePermission(long roleId, long permissionId) {
        Integer count = jdbcTemplate.queryForObject(
                "select count(*) from sys_role_permission where role_id = ? and permission_id = ?",
                Integer.class,
                roleId,
                permissionId
        );
        return count != null && count > 0;
    }

    private String submitHazardReport(String title) throws Exception {
        return mockMvc.perform(post("/api/reports")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "type": "HAZARD",
                                  "title": "%s",
                                  "description": "MySQL workflow integration test description",
                                  "occurrenceTime": "2026-04-21T09:30:00+08:00",
                                  "occurrenceLocation": "PVG cargo station",
                                  "flightNo": "CK9988",
                                  "aircraftNo": "B-2208",
                                  "cargoType": "general cargo",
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

    private String submitHazardReportWithDetails(String title,
                                                 String description,
                                                 String occurrenceTime,
                                                 String occurrenceLocation,
                                                 String flightNo,
                                                 String aircraftNo,
                                                 String cargoType,
                                                 String dangerousGoodsClass) throws Exception {
        return mockMvc.perform(post("/api/reports")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "type": "HAZARD",
                                  "title": "%s",
                                  "description": "%s",
                                  "occurrenceTime": "%s",
                                  "occurrenceLocation": "%s",
                                  "flightNo": "%s",
                                  "aircraftNo": "%s",
                                  "cargoType": "%s",
                                  "dangerousGoodsClass": "%s",
                                  "channel": "WEB"
                                }
                                """.formatted(title, description, occurrenceTime, occurrenceLocation, flightNo, aircraftNo, cargoType, dangerousGoodsClass)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString()
                .replaceAll("(?s).*\"reportNo\":\"([^\"]+)\".*", "$1");
    }

    private String createRectificationTaskFromReport(String reportNo) throws Exception {
        mockMvc.perform(post("/api/reports/{reportNo}/review", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reviewer":"10001","decision":"APPROVE","comment":"review approved for rectification"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("UNDER_REVIEW"));

        return mockMvc.perform(post("/api/reports/{reportNo}/assign-department", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"assignedOrgCode":"CARGO-HANDLING-OPS","departmentContactUserId":"10003","comment":"assign to cargo handling"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("DEPT_ASSIGNED"))
                .andReturn()
                .getResponse()
                .getContentAsString()
                .replaceAll("(?s).*\"rectificationTaskNo\":\"([^\"]+)\".*", "$1");
    }

    private String createRectificationTaskFromReport(String reportNo, String measure) throws Exception {
        mockMvc.perform(post("/api/reports/{reportNo}/review", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reviewer":"10001","decision":"APPROVE","comment":"Review approved for rectification"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("UNDER_REVIEW"));

        return mockMvc.perform(post("/api/reports/{reportNo}/assign-department", reportNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"assignedOrgCode":"CARGO-HANDLING-OPS","departmentContactUserId":"10003","comment":"%s"}
                                """.formatted(measure)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("DEPT_ASSIGNED"))
                .andReturn()
                .getResponse()
                .getContentAsString()
                .replaceAll("(?s).*\"rectificationTaskNo\":\"([^\"]+)\".*", "$1");
    }

    private void acceptAndAssignToSupervisor(String taskNo) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/accept", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"10003","accepted":true,"comment":"department accepted"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_INTERNAL_ASSIGN"));

        mockMvc.perform(post("/api/rectifications/{taskNo}/internal-assign", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"10003","assigneeUserId":"10002","comment":"assign to supervisor"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_PLAN_SUBMIT"));
    }

    private void submitPlan(String taskNo, String content) throws Exception {
        submitPlan(taskNo, content, "default cause analysis");
    }

    private void submitPlan(String taskNo, String content, String causeAnalysis) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/plan", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"submittedBy":"10002","causeAnalysis":"%s","planContent":"%s","planDueDate":"2026-04-25T18:00:00+08:00","evidenceKey":"plan-evidence"}
                                """.formatted(causeAnalysis, content)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_PLAN_APPROVAL"));
    }

    private void approvePlan(String taskNo) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/plan-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"10005","approved":true,"comment":"plan approved"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_SAFETY_OFFICE_PLAN_APPROVAL"));
    }

    private void approveSafetyOfficePlan(String taskNo) throws Exception {
        String safetyOfficeLeadId = String.valueOf(userId("safety.officelead"));
        mockMvc.perform(post("/api/rectifications/{taskNo}/safety-office-plan-approval", taskNo)
                        .header(USERNAME_HEADER, "safety.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"safety office plan approved"}
                                """.formatted(safetyOfficeLeadId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("IMPLEMENTING"));
    }

    private void submitResult(String taskNo, String result) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/result", taskNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"submittedBy":"10002","result":"%s","evidenceKey":"result-evidence"}
                                """.formatted(result)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_COMPLETION_APPROVAL"));
    }

    private void approveCompletion(String taskNo) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/completion-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"10005","approved":true,"comment":"completion approved"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_DEPARTMENT_JUDGMENT"));
    }

    private void passDepartmentJudgment(String taskNo) throws Exception {
        mockMvc.perform(post("/api/rectifications/{taskNo}/department-judgment", taskNo)
                        .header(USERNAME_HEADER, "cargo.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"10003","passed":true,"comment":"department judgment passed"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_DEPARTMENT_OWNER_APPROVAL"));
    }

    private void approveSystemOwner(String taskNo) throws Exception {
        String systemOwnerId = String.valueOf(userId("cargo.manager"));
        mockMvc.perform(post("/api/rectifications/{taskNo}/system-owner-approval", taskNo)
                        .header(USERNAME_HEADER, "cargo.manager")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"system owner approved"}
                                """.formatted(systemOwnerId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_SAFETY_AUDITOR_ASSIGNMENT"));
    }

    private void assignSafetyAuditor(String taskNo) throws Exception {
        String safetyContactId = String.valueOf(userId("safety.contact"));
        String safetyAuditorId = String.valueOf(userId("safety.auditor"));
        mockMvc.perform(post("/api/rectifications/{taskNo}/safety-auditor-assignment", taskNo)
                        .header(USERNAME_HEADER, "safety.contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operatorId":"%s","auditorUserId":"%s","comment":"assign safety auditor"}
                                """.formatted(safetyContactId, safetyAuditorId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_SAFETY_AUDITOR_CERTIFICATION"));
    }

    private void passSafetyAuditorCertification(String taskNo) throws Exception {
        String safetyAuditorId = String.valueOf(userId("safety.auditor"));
        mockMvc.perform(post("/api/rectifications/{taskNo}/verify", taskNo)
                        .header(USERNAME_HEADER, "safety.auditor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"verifier":"%s","passed":true,"comment":"safety auditor certification passed"}
                                """.formatted(safetyAuditorId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_OFFICE_LEADER_FINAL_APPROVAL"));
    }

    private void approveOfficeLeaderFinal(String taskNo) throws Exception {
        String safetyOfficeLeadId = String.valueOf(userId("safety.officelead"));
        mockMvc.perform(post("/api/rectifications/{taskNo}/office-leader-final-approval", taskNo)
                        .header(USERNAME_HEADER, "safety.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"final office approval passed"}
                                """.formatted(safetyOfficeLeadId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("PENDING_SYSTEM_OWNER_CLOSE_APPROVAL"));
    }

    private void approveSystemOwnerClose(String taskNo) throws Exception {
        String systemOwnerId = String.valueOf(userId("safety.owner"));
        mockMvc.perform(post("/api/rectifications/{taskNo}/system-owner-close-approval", taskNo)
                        .header(USERNAME_HEADER, "safety.owner")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approver":"%s","approved":true,"comment":"safety system owner close approved"}
                                """.formatted(systemOwnerId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nextStatus").value("CLOSED"));
    }

    private long roleId(String roleCode) {
        Long roleId = jdbcTemplate.queryForObject("select id from sys_role where role_code = ?", Long.class, roleCode);
        if (roleId == null) {
            throw new IllegalStateException("Missing role: " + roleCode);
        }
        return roleId;
    }

    private long permissionId(String permissionCode) {
        Long permissionId = jdbcTemplate.queryForObject("select id from sys_permission where permission_code = ?", Long.class, permissionCode);
        if (permissionId == null) {
            throw new IllegalStateException("Missing permission: " + permissionCode);
        }
        return permissionId;
    }

    private long userId(String username) {
        Long userId = jdbcTemplate.queryForObject("select id from sys_user where username = ?", Long.class, username);
        if (userId == null) {
            throw new IllegalStateException("Missing user: " + username);
        }
        return userId;
    }
}

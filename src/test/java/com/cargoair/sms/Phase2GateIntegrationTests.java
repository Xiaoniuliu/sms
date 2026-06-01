package com.cargoair.sms;

import com.cargoair.sms.identity.application.query.CompanyStructureQueryService;
import com.cargoair.sms.identity.application.query.CurrentUserQueryService;
import com.cargoair.sms.identity.application.query.PermissionQueryService;
import com.cargoair.sms.identity.application.query.UserDirectoryQueryService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityManager;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "sms.auth.dev-header-enabled=true",
        "sms.auth.bootstrap-password=Sms@123456"
})
@AutoConfigureMockMvc
class Phase2GateIntegrationTests {

    private static final String USERNAME_HEADER = "X-Username";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private CurrentUserQueryService currentUserQueryService;

    @Autowired
    private PermissionQueryService permissionQueryService;

    @Autowired
    private CompanyStructureQueryService companyStructureQueryService;

    @Autowired
    private UserDirectoryQueryService userDirectoryQueryService;

    @Test
    void shouldExposeIdentityQueriesViaDedicatedServices() {
        Map<String, Object> currentUser = currentUserQueryService.currentUser("sms.admin");

        org.assertj.core.api.Assertions.assertThat(currentUser)
                .containsEntry("username", "sms.admin")
                .containsKeys("structuralPosts", "businessRoles", "permissions", "dataScopes");
        org.assertj.core.api.Assertions.assertThat(permissionQueryService.permissionCodes("sms.admin"))
                .contains("sms:user:view");
        org.assertj.core.api.Assertions.assertThat(companyStructureQueryService.organizationTree())
                .isNotEmpty();
        org.assertj.core.api.Assertions.assertThat(userDirectoryQueryService.users("HQ-SAFETY"))
                .anySatisfy(row -> org.assertj.core.api.Assertions.assertThat(row.get("username")).isEqualTo("sms.admin"));
    }

    @Test
    @Transactional
    void shouldPreserveCompanyStructureTreeFieldsAndLegacyTopLevelTypeInference() throws Exception {
        jdbcTemplate.update("""
                insert into sys_org (
                    org_code, org_name, parent_id, org_level, org_path, unit_type,
                    sync_source, external_sync_id, sort_no, status
                ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                "LEGACY-TOP", "Legacy Top Unit", null, 1, "/LEGACY-TOP", "",
                "MANUAL", null, 999, "A");

        mockMvc.perform(post("/api/departments")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "unitCode": "TREE-DEPT",
                                  "unitName": "Tree部门",
                                  "sortNo": 40
                                }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/offices")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "unitCode": "TREE-OFFICE",
                                  "unitName": "Tree处室",
                                  "departmentCode": "TREE-DEPT",
                                  "syncSource": "MANUAL",
                                  "externalSyncId": "",
                                  "sortNo": 41
                                }
                                """))
                .andExpect(status().isOk());

        JsonNode data = objectMapper.readTree(
                        mockMvc.perform(get("/api/company-structure/tree").header(USERNAME_HEADER, "sms.admin"))
                                .andExpect(status().isOk())
                                .andReturn()
                                .getResponse()
                                .getContentAsByteArray())
                .path("data");

        JsonNode legacyTop = findTreeNode(data, "LEGACY-TOP");
        org.assertj.core.api.Assertions.assertThat(legacyTop).isNotNull();
        org.assertj.core.api.Assertions.assertThat(legacyTop.path("unitType").asText()).isEqualTo("COMPANY");
        org.assertj.core.api.Assertions.assertThat(legacyTop.path("parentUnitName").asText()).isEmpty();

        JsonNode office = findTreeNode(data, "TREE-OFFICE");
        org.assertj.core.api.Assertions.assertThat(office).isNotNull();
        org.assertj.core.api.Assertions.assertThat(office.path("parentUnitCode").asText()).isEqualTo("TREE-DEPT");
        org.assertj.core.api.Assertions.assertThat(office.path("parentUnitName").asText()).isEqualTo("Tree部门");
    }

    @Test
    void shouldMaintainCompanyDepartmentOfficeStructure() throws Exception {
        mockMvc.perform(post("/api/departments")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "unitCode": "PW-GATE-DEPT",
                                  "unitName": "Playwright测试部门",
                                  "sortNo": 30
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unitCode").value("PW-GATE-DEPT"))
                .andExpect(jsonPath("$.data.unitType").value("DEPARTMENT"));

        mockMvc.perform(post("/api/offices")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "unitCode": "PW-GATE-OFFICE",
                                  "unitName": "Playwright测试处室",
                                  "departmentCode": "PW-GATE-DEPT",
                                  "syncSource": "MANUAL",
                                  "externalSyncId": "",
                                  "sortNo": 31
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unitCode").value("PW-GATE-OFFICE"))
                .andExpect(jsonPath("$.data.parentUnitCode").value("PW-GATE-DEPT"));

        mockMvc.perform(post("/api/departments/PW-GATE-DEPT/leader")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"cargo.manager"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.departmentLeaderUserId").value(10004));

        mockMvc.perform(post("/api/offices/PW-GATE-OFFICE/leader")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"cargo.officelead"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.officeLeaderUserId").value(10005));

        mockMvc.perform(post("/api/offices/PW-GATE-OFFICE/disable")
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("I"));

        mockMvc.perform(post("/api/offices/PW-GATE-OFFICE/enable")
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("A"));

        mockMvc.perform(get("/api/company-structure/tree")
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].unitType").value("COMPANY"))
                .andExpect(jsonPath("$.data..unitCode", Matchers.hasItems("PW-GATE-DEPT", "PW-GATE-OFFICE")));
    }

    @Test
    void shouldCreateUserWithDefaultRolesAndExposeAuthContext() throws Exception {
        mockMvc.perform(post("/api/users")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "phase2.employee",
                                  "displayName": "二期普通员工",
                                  "companyCode": "CARGO-AIR",
                                  "departmentCode": "HQ-SAFETY",
                                  "officeCode": "HQ-SAFETY-RISK",
                                  "employeeNo": "P20001",
                                  "mobile": "13800138000",
                                  "email": "phase2.employee@sms.local",
                                  "postName": "安全信息员",
                                  "password": "Sms@123456",
                                  "userSource": "LOCAL"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.username").value("phase2.employee"))
                .andExpect(jsonPath("$.data.status").value("A"));

        mockMvc.perform(get("/api/auth/me")
                        .header(USERNAME_HEADER, "phase2.employee"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.username").value("phase2.employee"))
                .andExpect(jsonPath("$.data.companyId").value("CARGO-AIR"))
                .andExpect(jsonPath("$.data.departmentId").value("HQ-SAFETY"))
                .andExpect(jsonPath("$.data.officeId").value("HQ-SAFETY-RISK"))
                .andExpect(jsonPath("$.data.structuralPosts", Matchers.contains("EMPLOYEE")))
                .andExpect(jsonPath("$.data.businessRoles", Matchers.contains("REPORTER", "RECTIFICATION_OWNER")))
                .andExpect(jsonPath("$.data.dataScopes", Matchers.hasItems("SELF", "PARTICIPATED")));

        mockMvc.perform(post("/api/users/phase2.employee/structural-post")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"roleCodes":["OFFICE_LEADER"]}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.structuralPosts[0]").value("OFFICE_LEADER"));

        mockMvc.perform(post("/api/users/phase2.employee/business-roles")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"roleCodes":["REPORTER","FLOW_OPERATOR"]}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.businessRoles", Matchers.hasItems("REPORTER", "FLOW_OPERATOR", "RECTIFICATION_OWNER")));

        mockMvc.perform(get("/api/auth/me")
                        .header(USERNAME_HEADER, "phase2.employee"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.structuralPosts", Matchers.contains("OFFICE_LEADER")))
                .andExpect(jsonPath("$.data.businessRoles", Matchers.hasItems("REPORTER", "FLOW_OPERATOR", "RECTIFICATION_OWNER")))
                .andExpect(jsonPath("$.data.dataScopes", Matchers.hasItems("OFFICE", "PARTICIPATED", "SELF")));
    }

    @Test
    @Transactional
    void shouldHandleNullRoleAssignmentsAndPreserveExistingDisabledRoles() throws Exception {
        mockMvc.perform(post("/api/users")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "phase2.null.roles",
                                  "displayName": "二期空角色用户",
                                  "companyCode": "CARGO-AIR",
                                  "departmentCode": "HQ-SAFETY",
                                  "officeCode": "HQ-SAFETY-RISK",
                                  "employeeNo": "P20003",
                                  "mobile": "13800138003",
                                  "email": "phase2.null.roles@sms.local",
                                  "postName": "空角色测试岗",
                                  "password": "Sms@123456",
                                  "userSource": "LOCAL"
                                }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/users/phase2.null.roles/business-roles")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"roleCodes":["FLOW_OPERATOR"]}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.businessRoles", Matchers.hasItems("REPORTER", "FLOW_OPERATOR", "RECTIFICATION_OWNER")));

        jdbcTemplate.update("update sys_role set status = 'I' where role_code = 'FLOW_OPERATOR'");
        entityManager.clear();

        mockMvc.perform(post("/api/users/phase2.null.roles/structural-post")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"roleCodes":null}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.structuralPosts", Matchers.contains("EMPLOYEE")));

        Integer disabledRoleMappings = jdbcTemplate.queryForObject("""
                select count(*)
                from sys_user_role ur
                join sys_user u on u.id = ur.user_id
                join sys_role r on r.id = ur.role_id
                where u.username = ?
                  and r.role_code = ?
                  and r.status = 'I'
                """, Integer.class, "phase2.null.roles", "FLOW_OPERATOR");
        org.assertj.core.api.Assertions.assertThat(disabledRoleMappings).isEqualTo(1);

        mockMvc.perform(post("/api/users/phase2.null.roles/business-roles")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"roleCodes":null}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.businessRoles", Matchers.contains("REPORTER", "RECTIFICATION_OWNER")));
    }

    @Test
    void shouldServeUnifiedWorkbenchSummaryAndTodos() throws Exception {
        mockMvc.perform(post("/api/reports")
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "type": "VOLUNTARY",
                                  "title": "二期待办测试报告",
                                  "description": "用于验证统一待办接口返回标题、编号和跳转目标。",
                                  "occurrenceTime": "2026-04-23T08:30:00+08:00",
                                  "occurrenceLocation": "货站现场",
                                  "flightNo": "CK2001",
                                  "aircraftNo": "B-2201",
                                  "cargoType": "普通货物",
                                  "dangerousGoodsClass": "",
                                  "channel": "WEB"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("SUBMITTED"));

        mockMvc.perform(get("/api/workbench/summary")
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.todoCount").isNumber())
                .andExpect(jsonPath("$.data.currentUserName").value("安全管理员"));

        mockMvc.perform(get("/api/workbench/todos")
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].todoType", Matchers.not(Matchers.empty())))
                .andExpect(jsonPath("$.data[*].bizType", Matchers.not(Matchers.empty())))
                .andExpect(jsonPath("$.data[*].bizNo", Matchers.not(Matchers.empty())))
                .andExpect(jsonPath("$.data[*].bizTitle", Matchers.hasItem("二期待办测试报告")))
                .andExpect(jsonPath("$.data[*].stage", Matchers.not(Matchers.empty())))
                .andExpect(jsonPath("$.data[*].status", Matchers.not(Matchers.empty())))
                .andExpect(jsonPath("$.data[*].roleHint", Matchers.not(Matchers.empty())))
                .andExpect(jsonPath("$.data[*].subTaskNo", Matchers.not(Matchers.empty())))
                .andExpect(jsonPath("$.data[*].sourceNo", Matchers.hasItem(Matchers.not(Matchers.blankOrNullString()))))
                .andExpect(jsonPath("$.data[*].actionTarget", Matchers.hasItem("/reports/center")));
    }

    @Test
    @Transactional
    void shouldRouteFeedbackTodosToActualActors() throws Exception {
        grantUserRole("cargo.officelead", "EVENT_MANAGER");

        String eventNo = createFeedbackReadyEvent("反馈待办路由测试");
        String feedbackNo = createFeedbackDraft(eventNo, "cargo.supervisor", "cargo.officelead");

        mockMvc.perform(get("/api/workbench/todos").header(USERNAME_HEADER, "cargo.supervisor"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.bizNo=='" + feedbackNo + "')]", Matchers.hasSize(0)));

        grantRolePermission("EMPLOYEE", "sms:feedback:view");
        entityManager.clear();

        mockMvc.perform(get("/api/workbench/todos").header(USERNAME_HEADER, "cargo.supervisor"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.bizNo=='" + feedbackNo + "' && @.roleHint=='待提交经验反馈审核')]", Matchers.hasSize(1)));

        mockMvc.perform(get("/api/workbench/todos").header(USERNAME_HEADER, "cargo.officelead"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.bizNo=='" + feedbackNo + "' && @.roleHint=='待提交经验反馈审核')]", Matchers.hasSize(0)));

        mockMvc.perform(post("/api/feedbacks/{feedbackNo}/submit-review", feedbackNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reviewerUsername":"cargo.officelead","comment":"提交审核"}
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/workbench/todos").header(USERNAME_HEADER, "cargo.officelead"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.bizNo=='" + feedbackNo + "' && @.roleHint=='待审核经验反馈')]", Matchers.hasSize(1)));

        mockMvc.perform(get("/api/workbench/todos").header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.bizNo=='" + feedbackNo + "' && @.roleHint=='待审核经验反馈')]", Matchers.hasSize(0)));

        mockMvc.perform(post("/api/feedbacks/{feedbackNo}/review", feedbackNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approved":false,"comment":"驳回补充"}
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/workbench/todos").header(USERNAME_HEADER, "cargo.supervisor"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.bizNo=='" + feedbackNo + "' && @.roleHint=='待提交经验反馈审核')]", Matchers.hasSize(1)));

        mockMvc.perform(post("/api/feedbacks/{feedbackNo}/submit-review", feedbackNo)
                        .header(USERNAME_HEADER, "cargo.supervisor")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reviewerUsername":"cargo.officelead","comment":"补充后重新提交审核"}
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/feedbacks/{feedbackNo}/review", feedbackNo)
                        .header(USERNAME_HEADER, "cargo.officelead")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approved":true,"comment":"审核通过"}
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/feedbacks/{feedbackNo}/publish", feedbackNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"comment":"发布"}
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/workbench/todos").header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.bizNo=='" + feedbackNo + "' && @.roleHint=='待归档经验反馈')]", Matchers.hasSize(1)));

        mockMvc.perform(get("/api/workbench/todos").header(USERNAME_HEADER, "cargo.supervisor"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.bizNo=='" + feedbackNo + "' && @.roleHint=='待归档经验反馈')]", Matchers.hasSize(0)));

        mockMvc.perform(get("/api/workbench/todos").header(USERNAME_HEADER, "cargo.officelead"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.bizNo=='" + feedbackNo + "' && @.roleHint=='待归档经验反馈')]", Matchers.hasSize(1)));

        jdbcTemplate.update("""
                update sms_feedback_item
                set publisher_user_id = null,
                    published_by = (select id from sys_user where username = ?),
                    updated_at = current_timestamp
                where feedback_no = ?
                """, "sms.admin", feedbackNo);
        entityManager.clear();

        mockMvc.perform(get("/api/workbench/todos").header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.bizNo=='" + feedbackNo + "' && @.roleHint=='待归档经验反馈')]", Matchers.hasSize(1)));
    }

    @Test
    @Transactional
    void shouldNotShowGenerateFeedbackTodoAfterDraftExists() throws Exception {
        grantUserRole("cargo.officelead", "EVENT_MANAGER");

        String eventNo = createFeedbackReadyEvent("反馈生成待办去重测试");

        mockMvc.perform(get("/api/workbench/todos").header(USERNAME_HEADER, "cargo.officelead"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.bizNo=='" + eventNo + "' && @.roleHint=='待生成经验反馈')]", Matchers.hasSize(1)));

        String feedbackNo = createFeedbackDraft(eventNo, "sms.admin", "cargo.officelead");

        entityManager.flush();
        jdbcTemplate.update("update sms_event_case set feedback_no = null where event_no = ?", eventNo);
        entityManager.clear();

        mockMvc.perform(get("/api/workbench/todos").header(USERNAME_HEADER, "cargo.officelead"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.bizNo=='" + eventNo + "' && @.roleHint=='待生成经验反馈')]", Matchers.hasSize(0)));

        mockMvc.perform(get("/api/workbench/todos").header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.bizNo=='" + feedbackNo + "')]", Matchers.hasSize(1)));
    }

    @Test
    void shouldSupportDingTalkSyncAndBinding() throws Exception {
        mockMvc.perform(post("/api/users")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "phase2.sync.user",
                                  "displayName": "二期同步用户",
                                  "companyCode": "CARGO-AIR",
                                  "departmentCode": "HQ-SAFETY",
                                  "officeCode": "HQ-SAFETY-RISK",
                                  "employeeNo": "P20002",
                                  "mobile": "13800138001",
                                  "email": "phase2.sync.user@sms.local",
                                  "postName": "同步测试岗",
                                  "password": "Sms@123456",
                                  "userSource": "DINGTALK"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.username").value("phase2.sync.user"));

        mockMvc.perform(post("/api/integrations/dingtalk/sync/full")
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.syncBatchNo").exists())
                .andExpect(jsonPath("$.data.departmentCount").isNumber())
                .andExpect(jsonPath("$.data.userCount").isNumber());

        mockMvc.perform(get("/api/integrations/dingtalk/sync/nodes")
                        .header(USERNAME_HEADER, "sms.admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].externalNodeId", Matchers.hasItem("USER:phase2.sync.user")))
                .andExpect(jsonPath("$.data[*].externalNodeId", Matchers.hasItem("ORG:HQ-SAFETY-RISK")));

        mockMvc.perform(post("/api/integrations/dingtalk/sync/bind-office")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "externalNodeId": "ORG:HQ-SAFETY-RISK",
                                  "officeCode": "HQ-SAFETY-RISK"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.mappedUnitCode").value("HQ-SAFETY-RISK"))
                .andExpect(jsonPath("$.data.mappingStatus").value("BOUND"));

        mockMvc.perform(post("/api/integrations/dingtalk/sync/bind-user")
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "externalNodeId": "USER:phase2.sync.user",
                                  "username": "phase2.sync.user"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.mappedUsername").value("phase2.sync.user"))
                .andExpect(jsonPath("$.data.mappingStatus").value("BOUND"));
    }

    private String createFeedbackReadyEvent(String title) throws Exception {
        String eventNo = readDataField(
                mockMvc.perform(post("/api/events")
                                .header(USERNAME_HEADER, "sms.admin")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {
                                          "eventTitle": "%s",
                                          "eventLevel": "GENERAL",
                                          "eventCategory": "地面运行",
                                          "description": "用于验证经验反馈待办按实际处理人展示。",
                                          "departmentCode": "CARGO-HANDLING",
                                          "officeCode": "CARGO-HANDLING-OFFICE"
                                        }
                                        """.formatted(title)))
                        .andExpect(status().isOk())
                        .andReturn(),
                "eventNo"
        );

        mockMvc.perform(post("/api/events/{eventNo}/triage", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "eventLevel": "GENERAL",
                                  "teamLeaderUsername": "sms.admin",
                                  "comment": "由安全管理员牵头完成反馈路由验证。"
                                }
                                """))
                .andExpect(status().isOk());

        addInvestigationMaterial(eventNo);

        mockMvc.perform(post("/api/events/{eventNo}/report", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "reportSummary": "调查确认无需生成纠正措施，直接进入经验反馈。",
                                  "analysisConclusion": "现场流程已恢复，需要沉淀经验。"
                                }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/events/{eventNo}/report-approval", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "approved": true,
                                  "comment": "批准调查报告并进入经验反馈。"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.eventStatus").value("FEEDBACK_PENDING"));

        return eventNo;
    }

    private void addInvestigationMaterial(String eventNo) throws Exception {
        mockMvc.perform(post("/api/events/{eventNo}/evidence", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fileName": "反馈路由证据.png",
                                  "fileKey": "feedback-routing-evidence",
                                  "description": "反馈路由测试的调查证据。"
                                }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/events/{eventNo}/timeline", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "timelineStage": "调查核查",
                                  "timelineDescription": "确认事件无需纠正措施即可进入反馈。"
                                }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/events/{eventNo}/causes", eventNo)
                        .header(USERNAME_HEADER, "sms.admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "causeCategory": "管理原因",
                                  "causeDescription": "交接信息沉淀不足。",
                                  "correctiveProposal": "通过经验反馈完善岗位提示。"
                                }
                                """))
                .andExpect(status().isOk());
    }

    private String createFeedbackDraft(String eventNo, String editorUsername, String reviewerUsername) throws Exception {
        return readDataField(
                mockMvc.perform(post("/api/feedbacks/from-event/{eventNo}", eventNo)
                                .header(USERNAME_HEADER, "sms.admin")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {
                                          "feedbackTitle": "反馈待办路由样例",
                                          "feedbackContent": "请将事件调查经验反馈给相关岗位。",
                                          "editorUsername": "%s",
                                          "reviewerUsername": "%s"
                                        }
                                        """.formatted(editorUsername, reviewerUsername)))
                        .andExpect(status().isOk())
                        .andExpect(jsonPath("$.data.feedbackStatus").value("DRAFT"))
                        .andReturn(),
                "feedbackNo"
        );
    }

    private void grantUserRole(String username, String roleCode) {
        jdbcTemplate.update("""
                insert into sys_user_role (id, user_id, role_id, created_at)
                select (select coalesce(max(id), 0) + 1 from sys_user_role),
                       u.id,
                       r.id,
                       current_timestamp
                from sys_user u
                cross join sys_role r
                where u.username = ?
                  and r.role_code = ?
                  and not exists (
                      select 1
                      from sys_user_role ur
                      where ur.user_id = u.id
                        and ur.role_id = r.id
                  )
                """, username, roleCode);
    }

    private void grantRolePermission(String roleCode, String permissionCode) {
        jdbcTemplate.update("""
                insert into sys_role_permission (id, role_id, permission_id, created_at)
                select (select coalesce(max(id), 0) + 1 from sys_role_permission),
                       r.id,
                       p.id,
                       current_timestamp
                from sys_role r
                cross join sys_permission p
                where r.role_code = ?
                  and p.permission_code = ?
                  and not exists (
                      select 1
                      from sys_role_permission rp
                      where rp.role_id = r.id
                        and rp.permission_id = p.id
                  )
                """, roleCode, permissionCode);
    }

    private String readDataField(MvcResult mvcResult, String fieldName) throws Exception {
        JsonNode root = objectMapper.readTree(mvcResult.getResponse().getContentAsString());
        return root.path("data").path(fieldName).asText();
    }

    private JsonNode findTreeNode(JsonNode nodes, String unitCode) {
        if (nodes == null || !nodes.isArray()) {
            return null;
        }
        for (JsonNode node : nodes) {
            if (unitCode.equals(node.path("unitCode").asText())) {
                return node;
            }
            JsonNode nested = findTreeNode(node.path("children"), unitCode);
            if (nested != null) {
                return nested;
            }
        }
        return null;
    }
}

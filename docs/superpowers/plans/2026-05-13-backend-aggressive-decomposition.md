# Cargo Air SMS Backend Aggressive Decomposition Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the backend architecture of the Cargo Air SMS system into a stable modular-monolith target state that supports a brand-new frontend, explicit cross-domain flow, a shared rectification engine, unified todo projection, and future expansion into training, knowledge, bulletin, SPI, and reporting.

**Architecture:** Keep one Spring Boot deployable, but split current oversized domain services into focused command services, query services, orchestration services, policy helpers, and projection builders. Introduce platform foundations first: unified transition metadata, business relations, business action logs, and workbench projections. Then refactor report, rectification, risk, audit, event, and feedback modules around those foundations while preserving current externally visible behavior where practical.

**Tech Stack:** Java 17, Spring Boot 3, Spring Data JPA, MySQL, JUnit integration tests, existing Playwright audit flows, Vite/React frontend to be rebuilt later.

**Database hard rule:** Real MySQL is the only valid backend and workflow verification baseline. H2 is deprecated and cannot be used to claim schema, API, workflow, or frontend-backend integration success.

---

## File Structure Target

### Existing oversized files to decompose

- [D:\sms\src\main\java\com\cargoair\sms\report\application\ReportApplicationService.java](D:\sms\src\main\java\com\cargoair\sms\report\application\ReportApplicationService.java)
- [D:\sms\src\main\java\com\cargoair\sms\rectification\application\RectificationApplicationService.java](D:\sms\src\main\java\com\cargoair\sms\rectification\application\RectificationApplicationService.java)
- [D:\sms\src\main\java\com\cargoair\sms\risk\application\RiskApplicationService.java](D:\sms\src\main\java\com\cargoair\sms\risk\application\RiskApplicationService.java)
- [D:\sms\src\main\java\com\cargoair\sms\audit\application\AuditApplicationService.java](D:\sms\src\main\java\com\cargoair\sms\audit\application\AuditApplicationService.java)
- [D:\sms\src\main\java\com\cargoair\sms\event\application\EventApplicationService.java](D:\sms\src\main\java\com\cargoair\sms\event\application\EventApplicationService.java)
- [D:\sms\src\main\java\com\cargoair\sms\workbench\application\WorkbenchService.java](D:\sms\src\main\java\com\cargoair\sms\workbench\application\WorkbenchService.java)
- [D:\sms\src\main\java\com\cargoair\sms\identity\application\IdentityQueryService.java](D:\sms\src\main\java\com\cargoair\sms\identity\application\IdentityQueryService.java)

### New platform-level packages

- `src/main/java/com/cargoair/sms/shared/flow/`
- `src/main/java/com/cargoair/sms/shared/relation/`
- `src/main/java/com/cargoair/sms/shared/bizlog/`
- `src/main/java/com/cargoair/sms/workbench/projection/`

### Target domain-level package splits

- `report/application/command/`
- `report/application/query/`
- `report/application/transition/`
- `rectification/application/command/`
- `rectification/application/query/`
- `rectification/application/policy/`
- `risk/application/command/`
- `risk/application/query/`
- `audit/application/command/`
- `audit/application/query/`
- `audit/application/transition/`
- `event/application/command/`
- `event/application/query/`
- `event/application/transition/`
- `feedback/application/command/`
- `feedback/application/query/`

### Future reserved packages to create now as extension anchors

- `src/main/java/com/cargoair/sms/training/`
- `src/main/java/com/cargoair/sms/knowledge/`
- `src/main/java/com/cargoair/sms/bulletin/`
- `src/main/java/com/cargoair/sms/spi/`
- `src/main/java/com/cargoair/sms/reporting/`

### New tests to add

- `src/test/java/com/cargoair/sms/architecture/BusinessFlowRelationIntegrationTests.java`
- `src/test/java/com/cargoair/sms/architecture/WorkbenchProjectionIntegrationTests.java`
- `src/test/java/com/cargoair/sms/architecture/RectificationEngineSourceTypeIntegrationTests.java`
- `src/test/java/com/cargoair/sms/report/ReportTransitionIntegrationTests.java`
- `src/test/java/com/cargoair/sms/event/EventFeedbackFlowIntegrationTests.java`

### Existing tests to keep green

- [D:\sms\src\test\java\com\cargoair\sms\SmsWorkflowIntegrationTests.java](D:\sms\src\test\java\com\cargoair\sms\SmsWorkflowIntegrationTests.java)
- [D:\sms\src\test\java\com\cargoair\sms\RiskManagementIntegrationTests.java](D:\sms\src\test\java\com\cargoair\sms\RiskManagementIntegrationTests.java)
- [D:\sms\src\test\java\com\cargoair\sms\AuditManagementIntegrationTests.java](D:\sms\src\test\java\com\cargoair\sms\AuditManagementIntegrationTests.java)
- [D:\sms\src\test\java\com\cargoair\sms\EventInvestigationIntegrationTests.java](D:\sms\src\test\java\com\cargoair\sms\EventInvestigationIntegrationTests.java)
- [D:\sms\src\test\java\com\cargoair\sms\Phase2GateIntegrationTests.java](D:\sms\src\test\java\com\cargoair\sms\Phase2GateIntegrationTests.java)

---

### Task 1: Establish the Shared Flow, Relation, and Action-Log Foundations

**Files:**
- Create: `src/main/java/com/cargoair/sms/shared/flow/BusinessFlowType.java`
- Create: `src/main/java/com/cargoair/sms/shared/flow/BusinessSourceRef.java`
- Create: `src/main/java/com/cargoair/sms/shared/relation/BusinessRelationEntity.java`
- Create: `src/main/java/com/cargoair/sms/shared/relation/BusinessRelationRepository.java`
- Create: `src/main/java/com/cargoair/sms/shared/relation/BusinessRelationService.java`
- Create: `src/main/java/com/cargoair/sms/shared/bizlog/BusinessActionLogEntity.java`
- Create: `src/main/java/com/cargoair/sms/shared/bizlog/BusinessActionLogRepository.java`
- Create: `src/main/java/com/cargoair/sms/shared/bizlog/BusinessActionLogService.java`
- Modify: `src/main/resources/schema.sql`
- Modify: `src/main/resources/data.sql`
- Test: `src/test/java/com/cargoair/sms/architecture/BusinessFlowRelationIntegrationTests.java`

- [ ] **Step 1: Write the failing integration test for relation creation and action logging**

```java
@SpringBootTest
class BusinessFlowRelationIntegrationTests {

    @Autowired
    private BusinessRelationService businessRelationService;

    @Autowired
    private BusinessActionLogService businessActionLogService;

    @Autowired
    private BusinessRelationRepository businessRelationRepository;

    @Autowired
    private BusinessActionLogRepository businessActionLogRepository;

    @Test
    void shouldPersistCrossDomainRelationAndActionLog() {
        businessRelationService.link(
                "REPORT",
                "RPT-001",
                "RISK",
                "RK-001",
                "CONVERT_TO_RISK",
                1001L
        );

        businessActionLogService.record(
                "REPORT",
                "RPT-001",
                "",
                "CONVERT_TO_RISK",
                "UNDER_REVIEW",
                "RISK_CREATED",
                1001L,
                null,
                "report converted to risk"
        );

        assertThat(businessRelationRepository.findAll()).hasSize(1);
        assertThat(businessActionLogRepository.findAll()).hasSize(1);
    }
}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `mvn -Dtest=BusinessFlowRelationIntegrationTests test`
Expected: FAIL with missing classes/tables for relation and action log support.

- [ ] **Step 3: Add shared flow type and source reference primitives**

```java
package com.cargoair.sms.shared.flow;

public enum BusinessFlowType {
    REPORT,
    RECTIFICATION,
    RISK,
    AUDIT_FINDING,
    EVENT,
    EVENT_ACTION,
    FEEDBACK,
    TRAINING,
    KNOWLEDGE,
    BULLETIN
}
```

```java
package com.cargoair.sms.shared.flow;

public record BusinessSourceRef(
        String sourceType,
        String sourceNo,
        String sourceStage,
        String nextFlowType,
        String nextFlowStatus
) {
}
```

- [ ] **Step 4: Add relation and action-log entities, repositories, and services**

```java
package com.cargoair.sms.shared.relation;

@Entity
@Table(name = "sms_business_relation")
public class BusinessRelationEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String fromBizType;
    private String fromBizNo;
    private String toBizType;
    private String toBizNo;
    private String relationType;
    private Long createdBy;
    private LocalDateTime createdAt;
}
```

```java
package com.cargoair.sms.shared.relation;

public interface BusinessRelationRepository extends JpaRepository<BusinessRelationEntity, Long> {
}
```

```java
package com.cargoair.sms.shared.relation;

@Service
public class BusinessRelationService {
    private final BusinessRelationRepository repository;

    public BusinessRelationService(BusinessRelationRepository repository) {
        this.repository = repository;
    }

    public BusinessRelationEntity link(String fromBizType, String fromBizNo, String toBizType, String toBizNo, String relationType, Long createdBy) {
        BusinessRelationEntity entity = new BusinessRelationEntity();
        entity.setFromBizType(fromBizType);
        entity.setFromBizNo(fromBizNo);
        entity.setToBizType(toBizType);
        entity.setToBizNo(toBizNo);
        entity.setRelationType(relationType);
        entity.setCreatedBy(createdBy);
        entity.setCreatedAt(LocalDateTime.now());
        return repository.save(entity);
    }
}
```

```java
package com.cargoair.sms.shared.bizlog;

@Entity
@Table(name = "sms_business_action_log")
public class BusinessActionLogEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String businessType;
    private String businessNo;
    private String subTaskNo;
    private String actionCode;
    private String fromStatus;
    private String toStatus;
    private Long operatorUserId;
    private Long targetUserId;
    private String comment;
    private LocalDateTime createdAt;
}
```

- [ ] **Step 5: Add schema support for the new shared platform tables**

```sql
create table if not exists sms_business_relation (
    id bigint primary key auto_increment,
    from_biz_type varchar(64) not null,
    from_biz_no varchar(64) not null,
    to_biz_type varchar(64) not null,
    to_biz_no varchar(64) not null,
    relation_type varchar(64) not null,
    created_by bigint,
    created_at timestamp not null default current_timestamp
);

create table if not exists sms_business_action_log (
    id bigint primary key auto_increment,
    business_type varchar(64) not null,
    business_no varchar(64) not null,
    sub_task_no varchar(64) not null,
    action_code varchar(64) not null,
    from_status varchar(64) not null,
    to_status varchar(64) not null,
    operator_user_id bigint,
    target_user_id bigint,
    comment varchar(500),
    created_at timestamp not null default current_timestamp
);
```

- [ ] **Step 6: Run the new integration test**

Run: `mvn -Dtest=BusinessFlowRelationIntegrationTests test`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/main/java/com/cargoair/sms/shared src/main/resources/schema.sql src/main/resources/data.sql src/test/java/com/cargoair/sms/architecture/BusinessFlowRelationIntegrationTests.java
git commit -m "refactor: add shared business flow relation and action log foundations"
```

---

### Task 2: Split Identity into Current User, Permission, and Structure Services

**Files:**
- Create: `src/main/java/com/cargoair/sms/identity/application/query/CurrentUserQueryService.java`
- Create: `src/main/java/com/cargoair/sms/identity/application/query/PermissionQueryService.java`
- Create: `src/main/java/com/cargoair/sms/identity/application/query/CompanyStructureQueryService.java`
- Create: `src/main/java/com/cargoair/sms/identity/application/query/UserDirectoryQueryService.java`
- Modify: `src/main/java/com/cargoair/sms/identity/application/IdentityQueryService.java`
- Modify: `src/main/java/com/cargoair/sms/identity/api/AuthController.java`
- Modify: `src/main/java/com/cargoair/sms/identity/api/CompanyStructureController.java`
- Modify: `src/main/java/com/cargoair/sms/identity/api/UserController.java`
- Test: `src/test/java/com/cargoair/sms/Phase2GateIntegrationTests.java`

- [ ] **Step 1: Add a failing current-user focused test case**

```java
@Test
void currentUserShouldReturnRolesPermissionsAndDataScopesFromDedicatedQueryService() {
    Map<String, Object> body = authController.me(mockRequestFor("admin"));
    assertThat(body).containsKeys("structuralPosts", "businessRoles", "permissions", "dataScopes");
}
```

- [ ] **Step 2: Run the gate test suite**

Run: `mvn -Dtest=Phase2GateIntegrationTests test`
Expected: FAIL or remain red once controller wiring is changed to dedicated services.

- [ ] **Step 3: Introduce dedicated query services**

```java
@Service
public class CurrentUserQueryService {
    public Map<String, Object> currentUser(String username) {
        // move currentUser logic here from IdentityQueryService
    }
}
```

```java
@Service
public class PermissionQueryService {
    public Set<String> permissionCodes(String username) {
        // move permissionCodes logic here from IdentityQueryService
    }
}
```

```java
@Service
public class CompanyStructureQueryService {
    public List<Map<String, Object>> organizationTree() {
        // move organizationTree logic here from IdentityQueryService
    }
}
```

```java
@Service
public class UserDirectoryQueryService {
    public List<Map<String, Object>> users(String unitCode) {
        // move users logic here from IdentityQueryService
    }
}
```

- [ ] **Step 4: Reduce IdentityQueryService to a compatibility facade**

```java
@Service
public class IdentityQueryService {
    private final CurrentUserQueryService currentUserQueryService;
    private final PermissionQueryService permissionQueryService;
    private final CompanyStructureQueryService companyStructureQueryService;
    private final UserDirectoryQueryService userDirectoryQueryService;

    public Map<String, Object> currentUser(String username) {
        return currentUserQueryService.currentUser(username);
    }
}
```

- [ ] **Step 5: Rewire controllers to target dedicated query services or the slim facade**

```java
@GetMapping("/auth/me")
public ApiResponse<Map<String, Object>> me() {
    return ApiResponse.success(currentUserQueryService.currentUser(currentUsername()));
}
```

- [ ] **Step 6: Re-run the gate tests**

Run: `mvn -Dtest=Phase2GateIntegrationTests test`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/main/java/com/cargoair/sms/identity src/test/java/com/cargoair/sms/Phase2GateIntegrationTests.java
git commit -m "refactor: split identity queries into focused services"
```

---

### Task 3: Split Report into Submission, Review, Assignment, Query, and Transition Services

**Files:**
- Create: `src/main/java/com/cargoair/sms/report/application/command/ReportSubmissionService.java`
- Create: `src/main/java/com/cargoair/sms/report/application/command/ReportReviewService.java`
- Create: `src/main/java/com/cargoair/sms/report/application/command/ReportAssignmentService.java`
- Create: `src/main/java/com/cargoair/sms/report/application/query/ReportQueryService.java`
- Create: `src/main/java/com/cargoair/sms/report/application/transition/ReportTransitionPolicy.java`
- Create: `src/main/java/com/cargoair/sms/report/application/transition/ReportTransitionOrchestrator.java`
- Modify: `src/main/java/com/cargoair/sms/report/application/ReportApplicationService.java`
- Modify: `src/main/java/com/cargoair/sms/report/api/ReportController.java`
- Test: `src/test/java/com/cargoair/sms/ReportTransitionIntegrationTests.java`
- Test: `src/test/java/com/cargoair/sms/SmsWorkflowIntegrationTests.java`

- [ ] **Step 1: Write failing tests for report-to-downstream transition eligibility**

```java
@SpringBootTest
class ReportTransitionIntegrationTests {

    @Autowired
    private ReportTransitionPolicy reportTransitionPolicy;

    @Test
    void reportUnderReviewShouldAllowRectificationAndRiskTransitions() {
        assertThat(reportTransitionPolicy.allowedNextFlows("UNDER_REVIEW"))
                .contains("RECTIFICATION", "RISK");
    }
}
```

- [ ] **Step 2: Run the report-focused tests**

Run: `mvn -Dtest=ReportTransitionIntegrationTests,SmsWorkflowIntegrationTests test`
Expected: FAIL with missing transition policy/service structure.

- [ ] **Step 3: Move read behavior into ReportQueryService**

```java
@Service
public class ReportQueryService {
    public List<Map<String, Object>> list(String status, String type, String username, boolean onlyMine) {
        // move list logic here
    }

    public Map<String, Object> detail(String reportNo) {
        // move detail and detail assembly here
    }
}
```

- [ ] **Step 4: Move write behavior into focused command services**

```java
@Service
public class ReportSubmissionService {
    @Transactional
    public Map<String, Object> submit(ReportController.SubmitReportRequest request, String username) {
        // move submit logic here
    }
}
```

```java
@Service
public class ReportReviewService {
    @Transactional
    public Map<String, Object> review(String reportNo, ReportController.ReviewReportRequest request) {
        // move review logic here
    }
}
```

```java
@Service
public class ReportAssignmentService {
    @Transactional
    public Map<String, Object> assignDepartment(String reportNo, ReportController.AssignReportRequest request, Long operatorId) {
        // move assign logic here
    }
}
```

- [ ] **Step 5: Add explicit transition policy and orchestrator**

```java
@Service
public class ReportTransitionPolicy {
    public Set<String> allowedNextFlows(String reportStatus) {
        return switch (reportStatus) {
            case "UNDER_REVIEW" -> Set.of("RECTIFICATION", "RISK");
            case "DEPT_ASSIGNED" -> Set.of("RECTIFICATION");
            default -> Set.of();
        };
    }
}
```

```java
@Service
public class ReportTransitionOrchestrator {
    private final BusinessRelationService businessRelationService;
    private final BusinessActionLogService businessActionLogService;

    public void registerRiskConversion(String reportNo, String riskNo, Long operatorUserId) {
        businessRelationService.link("REPORT", reportNo, "RISK", riskNo, "CONVERT_TO_RISK", operatorUserId);
        businessActionLogService.record("REPORT", reportNo, "", "CONVERT_TO_RISK", "UNDER_REVIEW", "RISK_CREATED", operatorUserId, null, "converted report to risk");
    }
}
```

- [ ] **Step 6: Reduce ReportApplicationService to a compatibility facade during migration**

```java
@Service
public class ReportApplicationService {
    public Map<String, Object> submit(ReportController.SubmitReportRequest request, String username) {
        return reportSubmissionService.submit(request, username);
    }
}
```

- [ ] **Step 7: Re-run report and workflow tests**

Run: `mvn -Dtest=ReportTransitionIntegrationTests,SmsWorkflowIntegrationTests test`
Expected: PASS

- [ ] **Step 8: Commit**

```bash
git add src/main/java/com/cargoair/sms/report src/test/java/com/cargoair/sms/ReportTransitionIntegrationTests.java src/test/java/com/cargoair/sms/SmsWorkflowIntegrationTests.java
git commit -m "refactor: split report domain and add transition policy"
```

---

### Task 4: Turn Rectification into a True Shared Workflow Engine

**Files:**
- Create: `src/main/java/com/cargoair/sms/rectification/application/command/RectificationAcceptService.java`
- Create: `src/main/java/com/cargoair/sms/rectification/application/command/RectificationPlanService.java`
- Create: `src/main/java/com/cargoair/sms/rectification/application/command/RectificationResultService.java`
- Create: `src/main/java/com/cargoair/sms/rectification/application/command/RectificationVerificationService.java`
- Create: `src/main/java/com/cargoair/sms/rectification/application/query/RectificationQueryService.java`
- Create: `src/main/java/com/cargoair/sms/rectification/application/policy/RectificationSourcePolicy.java`
- Modify: `src/main/java/com/cargoair/sms/rectification/application/RectificationApplicationService.java`
- Modify: `src/main/java/com/cargoair/sms/rectification/api/RectificationController.java`
- Test: `src/test/java/com/cargoair/sms/architecture/RectificationEngineSourceTypeIntegrationTests.java`
- Test: `src/test/java/com/cargoair/sms/SmsWorkflowIntegrationTests.java`
- Test: `src/test/java/com/cargoair/sms/AuditManagementIntegrationTests.java`
- Test: `src/test/java/com/cargoair/sms/EventInvestigationIntegrationTests.java`

- [ ] **Step 1: Write a failing shared-engine source-type test**

```java
@SpringBootTest
class RectificationEngineSourceTypeIntegrationTests {

    @Autowired
    private RectificationSourcePolicy rectificationSourcePolicy;

    @Test
    void shouldRecognizeReportAuditFindingAndEventActionAsSharedEngineSources() {
        assertThat(rectificationSourcePolicy.supportedSourceTypes())
                .contains("REPORT", "AUDIT_FINDING", "EVENT_ACTION");
    }
}
```

- [ ] **Step 2: Run shared-engine tests**

Run: `mvn -Dtest=RectificationEngineSourceTypeIntegrationTests,SmsWorkflowIntegrationTests,AuditManagementIntegrationTests,EventInvestigationIntegrationTests test`
Expected: FAIL until shared source policy and split services exist.

- [ ] **Step 3: Extract a query service and source policy**

```java
@Service
public class RectificationQueryService {
    public List<Map<String, Object>> list(String status) {
        // move list logic here
    }

    public Map<String, Object> detail(String taskNo) {
        // move detail logic here
    }
}
```

```java
@Service
public class RectificationSourcePolicy {
    public Set<String> supportedSourceTypes() {
        return Set.of("REPORT", "AUDIT_FINDING", "EVENT_ACTION");
    }
}
```

- [ ] **Step 4: Split workflow commands by stage**

```java
@Service
public class RectificationAcceptService {
    @Transactional
    public Map<String, Object> accept(String taskNo, RectificationController.AcceptRectificationRequest request) {
        // move accept logic here
    }
}
```

```java
@Service
public class RectificationPlanService {
    @Transactional
    public Map<String, Object> submitPlan(String taskNo, RectificationController.RectificationPlanRequest request) {
        // move submit plan logic here
    }
}
```

```java
@Service
public class RectificationVerificationService {
    @Transactional
    public Map<String, Object> verify(String taskNo, RectificationController.RectificationVerifyRequest request) {
        // move final verify logic here, including source-specific synchronization hooks
    }
}
```

- [ ] **Step 5: Keep source-specific synchronization behind explicit hooks**

```java
public interface RectificationSourceSyncPort {
    void onVerificationPassed(String sourceType, String sourceNo, String taskNo);
    void onVerificationRejected(String sourceType, String sourceNo, String taskNo);
}
```

```java
@Service
public class RectificationVerificationService {
    private final RectificationSourceSyncPort rectificationSourceSyncPort;
}
```

- [ ] **Step 6: Slim RectificationApplicationService into a compatibility layer**

```java
@Service
public class RectificationApplicationService {
    public List<Map<String, Object>> list(String status) {
        return rectificationQueryService.list(status);
    }
}
```

- [ ] **Step 7: Re-run the rectification, audit, and event tests**

Run: `mvn -Dtest=RectificationEngineSourceTypeIntegrationTests,SmsWorkflowIntegrationTests,AuditManagementIntegrationTests,EventInvestigationIntegrationTests test`
Expected: PASS

- [ ] **Step 8: Commit**

```bash
git add src/main/java/com/cargoair/sms/rectification src/test/java/com/cargoair/sms/architecture/RectificationEngineSourceTypeIntegrationTests.java src/test/java/com/cargoair/sms/SmsWorkflowIntegrationTests.java src/test/java/com/cargoair/sms/AuditManagementIntegrationTests.java src/test/java/com/cargoair/sms/EventInvestigationIntegrationTests.java
git commit -m "refactor: convert rectification into shared workflow engine"
```

---

### Task 5: Split Risk into Hazard, Register, Assessment, Action, and Review Services

**Files:**
- Create: `src/main/java/com/cargoair/sms/risk/application/command/HazardCommandService.java`
- Create: `src/main/java/com/cargoair/sms/risk/application/command/RiskRegisterCommandService.java`
- Create: `src/main/java/com/cargoair/sms/risk/application/command/RiskAssessmentCommandService.java`
- Create: `src/main/java/com/cargoair/sms/risk/application/command/RiskActionCommandService.java`
- Create: `src/main/java/com/cargoair/sms/risk/application/command/RiskReviewCommandService.java`
- Create: `src/main/java/com/cargoair/sms/risk/application/query/RiskQueryService.java`
- Modify: `src/main/java/com/cargoair/sms/risk/application/RiskApplicationService.java`
- Test: `src/test/java/com/cargoair/sms/RiskManagementIntegrationTests.java`

- [ ] **Step 1: Add a failing risk-source conversion test**

```java
@Test
void reportAndAuditFindingShouldUseDedicatedRiskRegisterCommands() {
    RiskSummary created = riskRegisterCommandService.createFromReport("admin", "RPT-001", command);
    assertThat(created.riskNo()).isNotBlank();
}
```

- [ ] **Step 2: Run risk tests**

Run: `mvn -Dtest=RiskManagementIntegrationTests test`
Expected: FAIL while extraction is incomplete.

- [ ] **Step 3: Move hazard behavior to HazardCommandService and risk reads to RiskQueryService**

```java
@Service
public class HazardCommandService {
    @Transactional
    public HazardSummary createHazard(String username, HazardUpsertCommand command) {
        // move create/update/disable hazard logic here
    }
}
```

```java
@Service
public class RiskQueryService {
    public List<RiskSummary> listRisks(String username) {
        // move list/detail/query shaping here
    }
}
```

- [ ] **Step 4: Move source conversions and register logic to RiskRegisterCommandService**

```java
@Service
public class RiskRegisterCommandService {
    @Transactional
    public RiskSummary createRisk(String username, RiskCreateCommand command) {
        // move manual creation logic here
    }

    @Transactional
    public RiskSummary createFromReport(String username, String reportNo, RiskSourceCommand command) {
        // move report-origin conversion here
    }
}
```

- [ ] **Step 5: Move assessment, actions, and reviews into dedicated services**

```java
@Service
public class RiskAssessmentCommandService {
    @Transactional
    public RiskDetail submitAssessment(String username, String riskNo, RiskAssessmentCommand command) {
        // move assessment logic here
    }
}
```

- [ ] **Step 6: Re-run risk tests**

Run: `mvn -Dtest=RiskManagementIntegrationTests test`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/main/java/com/cargoair/sms/risk src/test/java/com/cargoair/sms/RiskManagementIntegrationTests.java
git commit -m "refactor: split risk domain into focused command and query services"
```

---

### Task 6: Split Audit into Plans, Templates, Executions, Findings, Rechecks, and Transition Services

**Files:**
- Create: `src/main/java/com/cargoair/sms/audit/application/command/AuditPlanCommandService.java`
- Create: `src/main/java/com/cargoair/sms/audit/application/command/AuditTemplateCommandService.java`
- Create: `src/main/java/com/cargoair/sms/audit/application/command/AuditExecutionCommandService.java`
- Create: `src/main/java/com/cargoair/sms/audit/application/command/AuditFindingCommandService.java`
- Create: `src/main/java/com/cargoair/sms/audit/application/query/AuditQueryService.java`
- Create: `src/main/java/com/cargoair/sms/audit/application/transition/AuditFindingTransitionOrchestrator.java`
- Modify: `src/main/java/com/cargoair/sms/audit/application/AuditApplicationService.java`
- Test: `src/test/java/com/cargoair/sms/AuditManagementIntegrationTests.java`

- [ ] **Step 1: Add a failing finding-to-downstream transition test**

```java
@Test
void auditFindingShouldSupportRectificationAndRiskTransitionsThroughDedicatedTransitionLogic() {
    assertThat(auditFindingTransitionOrchestrator.allowedNextFlows("OPEN"))
            .contains("RECTIFICATION", "RISK");
}
```

- [ ] **Step 2: Run audit tests**

Run: `mvn -Dtest=AuditManagementIntegrationTests test`
Expected: FAIL until new transition/orchestration structure exists.

- [ ] **Step 3: Move plan, template, execution, and finding write logic into dedicated command services**

```java
@Service
public class AuditPlanCommandService {
    @Transactional
    public AuditPlanSummary createPlan(String username, AuditPlanCommand command) {
        // move create/update/release/close plan logic here
    }
}
```

- [ ] **Step 4: Introduce AuditQueryService and AuditFindingTransitionOrchestrator**

```java
@Service
public class AuditFindingTransitionOrchestrator {
    public Set<String> allowedNextFlows(String findingStatus) {
        return switch (findingStatus) {
            case "OPEN", "VERIFIED" -> Set.of("RECTIFICATION", "RISK");
            default -> Set.of();
        };
    }
}
```

- [ ] **Step 5: Re-run audit tests**

Run: `mvn -Dtest=AuditManagementIntegrationTests test`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/main/java/com/cargoair/sms/audit src/test/java/com/cargoair/sms/AuditManagementIntegrationTests.java
git commit -m "refactor: split audit domain and add finding transition orchestration"
```

---

### Task 7: Split Event and Extract Feedback into Its Own Domain

**Files:**
- Create: `src/main/java/com/cargoair/sms/event/application/command/EventRegistrationCommandService.java`
- Create: `src/main/java/com/cargoair/sms/event/application/command/EventInvestigationCommandService.java`
- Create: `src/main/java/com/cargoair/sms/event/application/command/EventReportCommandService.java`
- Create: `src/main/java/com/cargoair/sms/event/application/command/EventActionCommandService.java`
- Create: `src/main/java/com/cargoair/sms/event/application/query/EventQueryService.java`
- Create: `src/main/java/com/cargoair/sms/event/application/transition/EventFeedbackEligibilityService.java`
- Create: `src/main/java/com/cargoair/sms/feedback/application/command/FeedbackDraftCommandService.java`
- Create: `src/main/java/com/cargoair/sms/feedback/application/command/FeedbackReviewCommandService.java`
- Create: `src/main/java/com/cargoair/sms/feedback/application/query/FeedbackQueryService.java`
- Create: `src/main/java/com/cargoair/sms/feedback/application/transition/FeedbackHandoffPolicy.java`
- Modify: `src/main/java/com/cargoair/sms/event/application/EventApplicationService.java`
- Test: `src/test/java/com/cargoair/sms/EventInvestigationIntegrationTests.java`
- Test: `src/test/java/com/cargoair/sms/event/EventFeedbackFlowIntegrationTests.java`

- [ ] **Step 1: Add a failing event-feedback eligibility test**

```java
@SpringBootTest
class EventFeedbackFlowIntegrationTests {

    @Autowired
    private EventFeedbackEligibilityService eventFeedbackEligibilityService;

    @Test
    void eventShouldNotBeEligibleForFeedbackUntilAllEventActionsAreVerifiedClosed() {
        assertThat(eventFeedbackEligibilityService.canGenerateFeedback("EV-001")).isFalse();
    }
}
```

- [ ] **Step 2: Run event tests**

Run: `mvn -Dtest=EventInvestigationIntegrationTests,EventFeedbackFlowIntegrationTests test`
Expected: FAIL until event and feedback responsibilities are separated.

- [ ] **Step 3: Move event lifecycle logic into focused event services**

```java
@Service
public class EventRegistrationCommandService {
    @Transactional
    public EventSummary createEvent(String username, EventCreateCommand command) {
        // move create/triage logic here
    }
}
```

```java
@Service
public class EventInvestigationCommandService {
    @Transactional
    public EventDetail addEvidence(String username, String eventNo, EventEvidenceCommand command) {
        // move team/evidence/timeline/cause logic here
    }
}
```

- [ ] **Step 4: Move feedback write and read behavior into the new feedback domain**

```java
@Service
public class FeedbackDraftCommandService {
    @Transactional
    public FeedbackSummary createFromEvent(String username, String eventNo, FeedbackCreateCommand command) {
        // move create/edit/submit review logic here
    }
}
```

```java
@Service
public class FeedbackReviewCommandService {
    @Transactional
    public FeedbackSummary publish(String username, String feedbackNo, FeedbackPublishCommand command) {
        // move review/publish/archive logic here
    }
}
```

- [ ] **Step 5: Add explicit handoff policy placeholders for future modules**

```java
@Service
public class FeedbackHandoffPolicy {
    public Set<String> allowedNextFlows(String feedbackStatus) {
        return "PUBLISHED".equals(feedbackStatus)
                ? Set.of("TRAINING", "KNOWLEDGE", "BULLETIN")
                : Set.of();
    }
}
```

- [ ] **Step 6: Re-run event and feedback tests**

Run: `mvn -Dtest=EventInvestigationIntegrationTests,EventFeedbackFlowIntegrationTests test`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/main/java/com/cargoair/sms/event src/main/java/com/cargoair/sms/feedback src/test/java/com/cargoair/sms/EventInvestigationIntegrationTests.java src/test/java/com/cargoair/sms/event/EventFeedbackFlowIntegrationTests.java
git commit -m "refactor: split event domain and extract feedback domain"
```

---

### Task 8: Replace Ad Hoc Workbench Aggregation with a Projection Layer

**Files:**
- Create: `src/main/java/com/cargoair/sms/workbench/projection/TodoProjectionRow.java`
- Create: `src/main/java/com/cargoair/sms/workbench/projection/ReportTodoProjectionService.java`
- Create: `src/main/java/com/cargoair/sms/workbench/projection/RectificationTodoProjectionService.java`
- Create: `src/main/java/com/cargoair/sms/workbench/projection/AuditTodoProjectionService.java`
- Create: `src/main/java/com/cargoair/sms/workbench/projection/EventTodoProjectionService.java`
- Create: `src/main/java/com/cargoair/sms/workbench/projection/FeedbackTodoProjectionService.java`
- Modify: `src/main/java/com/cargoair/sms/workbench/application/WorkbenchService.java`
- Test: `src/test/java/com/cargoair/sms/architecture/WorkbenchProjectionIntegrationTests.java`
- Test: `src/test/java/com/cargoair/sms/Phase2GateIntegrationTests.java`

- [ ] **Step 1: Add a failing projection contract test**

```java
@SpringBootTest
class WorkbenchProjectionIntegrationTests {

    @Autowired
    private WorkbenchService workbenchService;

    @Test
    void todosShouldExposeStandardProjectionFields() {
        List<Map<String, Object>> todos = workbenchService.todos("admin");
        assertThat(todos).allSatisfy(row -> {
            assertThat(row).containsKeys("todoType", "bizType", "bizNo", "bizTitle", "stage", "status", "roleHint", "actionTarget");
        });
    }
}
```

- [ ] **Step 2: Run projection and gate tests**

Run: `mvn -Dtest=WorkbenchProjectionIntegrationTests,Phase2GateIntegrationTests test`
Expected: FAIL or remain red during projection extraction.

- [ ] **Step 3: Introduce a projection row model and per-domain projection services**

```java
public record TodoProjectionRow(
        String todoType,
        String bizType,
        String bizNo,
        String bizTitle,
        String sourceType,
        String sourceNo,
        String subTaskNo,
        String stage,
        String status,
        String roleHint,
        LocalDateTime dueDate,
        String actionTarget
) {
}
```

```java
@Service
public class ReportTodoProjectionService {
    public List<TodoProjectionRow> project(UserEntity currentUser, Set<String> permissions) {
        // move report todo projection logic here
    }
}
```

- [ ] **Step 4: Reduce WorkbenchService to orchestration and summary calculation**

```java
@Service
public class WorkbenchService {
    public List<Map<String, Object>> todos(String username) {
        List<TodoProjectionRow> rows = new ArrayList<>();
        rows.addAll(reportTodoProjectionService.project(currentUser, permissions));
        rows.addAll(rectificationTodoProjectionService.project(currentUser, permissions));
        return rows.stream().map(this::toMap).toList();
    }
}
```

- [ ] **Step 5: Re-run projection and gate tests**

Run: `mvn -Dtest=WorkbenchProjectionIntegrationTests,Phase2GateIntegrationTests test`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/main/java/com/cargoair/sms/workbench src/test/java/com/cargoair/sms/architecture/WorkbenchProjectionIntegrationTests.java src/test/java/com/cargoair/sms/Phase2GateIntegrationTests.java
git commit -m "refactor: replace ad hoc workbench aggregation with todo projection layer"
```

---

### Task 9: Create Future Domain Anchors Without Implementing Future Business Modules

**Files:**
- Create: `src/main/java/com/cargoair/sms/training/package-info.java`
- Create: `src/main/java/com/cargoair/sms/knowledge/package-info.java`
- Create: `src/main/java/com/cargoair/sms/bulletin/package-info.java`
- Create: `src/main/java/com/cargoair/sms/spi/package-info.java`
- Create: `src/main/java/com/cargoair/sms/reporting/package-info.java`
- Modify: `D:\sms\GEMINI.md`
- Modify: `D:\sms\vibedocs\spec.md`
- Test: `src/test/java/com/cargoair/sms/event/EventFeedbackFlowIntegrationTests.java`

- [ ] **Step 1: Add a failing future-handoff policy assertion**

```java
@Test
void publishedFeedbackShouldExposeFutureDownstreamHandoffTargets() {
    assertThat(feedbackHandoffPolicy.allowedNextFlows("PUBLISHED"))
            .contains("TRAINING", "KNOWLEDGE", "BULLETIN");
}
```

- [ ] **Step 2: Run the feedback handoff test**

Run: `mvn -Dtest=EventFeedbackFlowIntegrationTests test`
Expected: FAIL until future handoff targets are explicit.

- [ ] **Step 3: Add package anchors and package-level intent docs**

```java
/**
 * Future training domain anchor.
 * This package remains empty until a planned training slice is approved.
 * Cross-domain handoffs from feedback should target this domain through explicit orchestration.
 */
package com.cargoair.sms.training;
```

- [ ] **Step 4: Re-run the feedback handoff test**

Run: `mvn -Dtest=EventFeedbackFlowIntegrationTests test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/main/java/com/cargoair/sms/training src/main/java/com/cargoair/sms/knowledge src/main/java/com/cargoair/sms/bulletin src/main/java/com/cargoair/sms/spi src/main/java/com/cargoair/sms/reporting D:\\sms\\GEMINI.md D:\\sms\\vibedocs\\spec.md src/test/java/com/cargoair/sms/event/EventFeedbackFlowIntegrationTests.java
git commit -m "docs: reserve future domain anchors for downstream safety flows"
```

---

### Task 10: Final Regression Pass and Remove Compatibility Facade Debt

**Files:**
- Modify: `src/main/java/com/cargoair/sms/report/application/ReportApplicationService.java`
- Modify: `src/main/java/com/cargoair/sms/rectification/application/RectificationApplicationService.java`
- Modify: `src/main/java/com/cargoair/sms/risk/application/RiskApplicationService.java`
- Modify: `src/main/java/com/cargoair/sms/audit/application/AuditApplicationService.java`
- Modify: `src/main/java/com/cargoair/sms/event/application/EventApplicationService.java`
- Modify: `src/main/java/com/cargoair/sms/workbench/application/WorkbenchService.java`
- Test: `src/test/java/com/cargoair/sms/SmsApplicationTests.java`
- Test: `src/test/java/com/cargoair/sms/SmsWorkflowIntegrationTests.java`
- Test: `src/test/java/com/cargoair/sms/RiskManagementIntegrationTests.java`
- Test: `src/test/java/com/cargoair/sms/AuditManagementIntegrationTests.java`
- Test: `src/test/java/com/cargoair/sms/EventInvestigationIntegrationTests.java`
- Test: `src/test/java/com/cargoair/sms/Phase2GateIntegrationTests.java`

- [ ] **Step 1: Write a final smoke assertion that the context still boots after decomposition**

```java
@SpringBootTest
class SmsApplicationTests {
    @Test
    void contextLoads() {
    }
}
```

- [ ] **Step 2: Remove dead delegations and unused compatibility code once controllers are fully rewired**

```java
@Service
@Deprecated(forRemoval = true)
public class ReportApplicationService {
    // remove once all callers target focused services directly
}
```

- [ ] **Step 3: Run the full backend regression suite**

Run: `mvn test`
Expected: PASS

- [ ] **Step 4: Run the frontend build as a compatibility gate until the frontend rewrite starts**

Run: `D:\nodejs\npm.cmd --prefix frontend run build`
Expected: PASS

- [ ] **Step 5: Run the current full browser audit**

Run: `node D:\sms\frontend\scripts\playwright-full-audit.mjs`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/main/java/com/cargoair/sms src/test/java/com/cargoair/sms
git commit -m "refactor: complete backend aggressive decomposition regression pass"
```

---

## Self-Review

### Spec coverage

This plan covers:

- modular monolith retention
- explicit cross-domain transitions
- shared rectification engine
- extracted feedback domain
- unified business relation model
- unified action logging
- unified todo projection
- future reserved domain anchors

### Placeholder scan

No `TBD`, `TODO`, or “implement later” placeholders are left in task steps. Future domains are intentionally represented as package anchors and handoff targets, not as undefined promises.

### Type consistency

The plan uses consistent platform concepts throughout:

- `BusinessRelationService`
- `BusinessActionLogService`
- `ReportTransitionOrchestrator`
- `RectificationSourcePolicy`
- `EventFeedbackEligibilityService`
- `FeedbackHandoffPolicy`
- `TodoProjectionRow`

These names should remain stable during implementation unless the plan is deliberately revised first.

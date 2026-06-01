# Phase 1 And Phase 2 Workflow Closure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the remaining phase-1/phase-2 workflow gaps by aligning workbench todos with real assignees and updating phase-2 API docs to match the chosen rectification-engine reuse architecture.

**Architecture:** Keep the existing phase-1 rectification engine as the single source of truth for report, audit finding, and event action remediation. Do not add event-side parallel verification APIs. Tighten only the workbench projection layer so todos reflect current actors and no duplicate “generate feedback” todo appears after a feedback draft exists.

**Tech Stack:** Java 17, Spring Boot, JPA repositories, JUnit/MockMvc integration tests, Markdown docs.

---

## File Structure

- Modify `src/main/java/com/cargoair/sms/workbench/application/WorkbenchService.java`
  - Responsibility: project workflow state into user-specific workbench todos.
  - Change scope: feedback todo actor filtering and event feedback-generation todo suppression.
- Modify `src/test/java/com/cargoair/sms/Phase2GateIntegrationTests.java`
  - Responsibility: integration coverage for workbench/todo behavior and phase-2 gates.
  - Change scope: add tests proving feedback todos are shown only to the actual editor/reviewer/event manager and event feedback-generation todo disappears after feedback exists.
- Modify `docs/sms-phase2-api-design.md`
  - Responsibility: phase-2 API contract documentation.
  - Change scope: remove misleading event-side action verification endpoints and state that event actions reuse `/api/rectifications/{taskNo}/...`.
- Modify `docs/sms-phase2-role-flow-matrix.md`
  - Responsibility: phase-2 role/process matrix.
  - Change scope: clarify event action verification is triggered through the rectification verification endpoint and synchronized back to event state.

---

### Task 1: Workbench Feedback Todo Actor Filtering

**Files:**
- Modify: `src/main/java/com/cargoair/sms/workbench/application/WorkbenchService.java`
- Test: `src/test/java/com/cargoair/sms/Phase2GateIntegrationTests.java`

- [ ] **Step 1: Add failing tests for feedback todo ownership**

Add a test method to `Phase2GateIntegrationTests` that creates a feedback draft through the event flow and asserts:

```java
@Test
void shouldRouteFeedbackTodosToActualActors() throws Exception {
    String eventNo = createFeedbackReadyEvent("反馈待办路由测试");
    String feedbackNo = createFeedbackDraft(eventNo, "sms.admin", "event.manager");

    mockMvc.perform(get("/api/workbench/todos").header("X-User", "sms.admin"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data[?(@.bizNo=='" + feedbackNo + "' && @.roleHint=='待提交经验反馈审核')]").exists());

    mockMvc.perform(get("/api/workbench/todos").header("X-User", "event.manager"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data[?(@.bizNo=='" + feedbackNo + "' && @.roleHint=='待提交经验反馈审核')]").doesNotExist());

    mockMvc.perform(post("/api/feedbacks/{feedbackNo}/submit-review", feedbackNo)
                    .header("X-User", "sms.admin")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                            {"reviewerUsername":"event.manager","comment":"提交审核"}
                            """))
            .andExpect(status().isOk());

    mockMvc.perform(get("/api/workbench/todos").header("X-User", "event.manager"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data[?(@.bizNo=='" + feedbackNo + "' && @.roleHint=='待审核经验反馈')]").exists());

    mockMvc.perform(get("/api/workbench/todos").header("X-User", "sms.admin"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data[?(@.bizNo=='" + feedbackNo + "' && @.roleHint=='待审核经验反馈')]").doesNotExist());

    mockMvc.perform(post("/api/feedbacks/{feedbackNo}/review", feedbackNo)
                    .header("X-User", "event.manager")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                            {"approved":true,"comment":"审核通过"}
                            """))
            .andExpect(status().isOk());

    mockMvc.perform(post("/api/feedbacks/{feedbackNo}/publish", feedbackNo)
                    .header("X-User", "event.manager")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                            {"comment":"发布"}
                            """))
            .andExpect(status().isOk());

    mockMvc.perform(get("/api/workbench/todos").header("X-User", "event.manager"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data[?(@.bizNo=='" + feedbackNo + "' && @.roleHint=='待归档经验反馈')]").exists());

    mockMvc.perform(get("/api/workbench/todos").header("X-User", "sms.admin"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data[?(@.bizNo=='" + feedbackNo + "' && @.roleHint=='待归档经验反馈')]").doesNotExist());
}
```

If helpers already exist in the test class, reuse them. If not, add private helpers that drive the shortest existing event path to `FEEDBACK_PENDING` and return `feedbackNo`.

- [ ] **Step 2: Run the new test and verify it fails**

Run:

```powershell
mvn.cmd -Dtest=Phase2GateIntegrationTests#shouldRouteFeedbackTodosToActualActors test
```

Expected: FAIL because `WorkbenchService.resolveFeedbackRoleHint` currently checks permissions only and ignores `editorUserId`/`reviewerUserId`/event-manager role.

- [ ] **Step 3: Implement actor-aware feedback todo filtering**

Change `WorkbenchService`:

```java
private String resolveFeedbackRoleHint(FeedbackItemEntity feedback, UserEntity currentUser, Set<String> permissions) {
    String currentUserId = String.valueOf(currentUser.getId());
    if ("DRAFT".equals(feedback.getFeedbackStatus())
            && currentUserId.equals(String.valueOf(feedback.getEditorUserId()))) {
        return "待提交经验反馈审核";
    }
    if ("REVIEW_PENDING".equals(feedback.getFeedbackStatus())
            && permissions.contains(PERMISSION_FEEDBACK_REVIEW)
            && currentUserId.equals(String.valueOf(feedback.getReviewerUserId()))) {
        return "待审核经验反馈";
    }
    if ("PUBLISHED".equals(feedback.getFeedbackStatus())
            && permissions.contains(PERMISSION_FEEDBACK_PUBLISH)
            && hasRole(currentUser.getId(), "EVENT_MANAGER")) {
        return "待归档经验反馈";
    }
    return "";
}
```

Update the call site in `buildEventTodos`:

```java
String roleHint = resolveFeedbackRoleHint(feedback, currentUser, permissions);
```

If `WorkbenchService` does not already have a role helper, add:

```java
private boolean hasRole(Long userId, String roleCode) {
    if (userId == null) {
        return false;
    }
    return userRoleRepository.findByUserId(userId).stream()
            .map(UserRoleEntity::getRoleId)
            .map(roleRepository::findById)
            .flatMap(Optional::stream)
            .map(RoleEntity::getRoleCode)
            .anyMatch(roleCode::equals);
}
```

Add constructor dependencies for `UserRoleRepository` and `RoleRepository` only if they are not already present.

- [ ] **Step 4: Run the focused test**

Run:

```powershell
mvn.cmd -Dtest=Phase2GateIntegrationTests#shouldRouteFeedbackTodosToActualActors test
```

Expected: PASS.

---

### Task 2: Event Feedback Generation Todo Deduplication

**Files:**
- Modify: `src/main/java/com/cargoair/sms/workbench/application/WorkbenchService.java`
- Test: `src/test/java/com/cargoair/sms/Phase2GateIntegrationTests.java`

- [ ] **Step 1: Add failing test for duplicate event/feedback todo**

Add a test method:

```java
@Test
void shouldNotShowGenerateFeedbackTodoAfterDraftExists() throws Exception {
    String eventNo = createFeedbackReadyEvent("反馈生成待办去重测试");

    mockMvc.perform(get("/api/workbench/todos").header("X-User", "event.manager"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data[?(@.bizNo=='" + eventNo + "' && @.roleHint=='待生成经验反馈')]").exists());

    String feedbackNo = createFeedbackDraft(eventNo, "sms.admin", "event.manager");

    mockMvc.perform(get("/api/workbench/todos").header("X-User", "event.manager"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data[?(@.bizNo=='" + eventNo + "' && @.roleHint=='待生成经验反馈')]").doesNotExist())
            .andExpect(jsonPath("$.data[?(@.bizNo=='" + feedbackNo + "')]").exists());
}
```

- [ ] **Step 2: Run the new test and verify it fails**

Run:

```powershell
mvn.cmd -Dtest=Phase2GateIntegrationTests#shouldNotShowGenerateFeedbackTodoAfterDraftExists test
```

Expected: FAIL because `resolveEventRoleHint` returns “待生成经验反馈” for all `FEEDBACK_PENDING` events even after `event.feedbackNo` is set.

- [ ] **Step 3: Suppress stale event feedback-generation todo**

Change `WorkbenchService.resolveEventRoleHint`:

```java
if ("FEEDBACK_PENDING".equals(event.getEventStatus())
        && trimToNull(event.getFeedbackNo()) == null
        && permissions.contains(PERMISSION_FEEDBACK_VIEW)
        && hasRole(currentUser.getId(), "EVENT_MANAGER")) {
    return "待生成经验反馈";
}
```

If no `trimToNull` helper exists in `WorkbenchService`, add:

```java
private String trimToNull(String value) {
    return value == null || value.isBlank() ? null : value.trim();
}
```

- [ ] **Step 4: Run focused tests**

Run:

```powershell
mvn.cmd -Dtest=Phase2GateIntegrationTests#shouldNotShowGenerateFeedbackTodoAfterDraftExists,Phase2GateIntegrationTests#shouldRouteFeedbackTodosToActualActors test
```

Expected: PASS.

---

### Task 3: Phase-2 API And Role Docs Alignment

**Files:**
- Modify: `docs/sms-phase2-api-design.md`
- Modify: `docs/sms-phase2-role-flow-matrix.md`

- [ ] **Step 1: Update API design doc to remove event-side parallel verification endpoints**

In `docs/sms-phase2-api-design.md`, replace the event action rows around lines 166-181 with:

```markdown
| `/api/events/{eventNo}/actions` | `POST` | 生成调查措施并创建 `EVENT_ACTION` 来源整改任务 | `EVENT_MANAGER` | 调查台账 |
| `/api/rectifications/{taskNo}` | `GET` | 查看调查措施对应整改链状态，`sourceType=EVENT_ACTION` | `EVENT_MANAGER`, 临时措施处理人 | 调查台账/整改任务台 |
| `/api/rectifications/{taskNo}/accept` | `POST` | 系统接口人接收调查措施整改任务 | 系统接口人 | 部门处理台 |
| `/api/rectifications/{taskNo}/internal-assign` | `POST` | 系统接口人内部分派措施责任人和处室负责人 | 系统接口人 | 部门处理台 |
| `/api/rectifications/{taskNo}/plan` | `POST` | 措施责任人提交调查措施整改计划 | 措施责任人 | 整改任务台 |
| `/api/rectifications/{taskNo}/plan-approval` | `POST` | 默认由处室负责人审批调查措施整改计划；责任人兼任处室负责人时上抬到部门负责人 | 处室负责人/部门负责人 | 部门处理台 |
| `/api/rectifications/{taskNo}/result` | `POST` | 措施责任人提交调查措施整改结果 | 措施责任人 | 整改任务台 |
| `/api/rectifications/{taskNo}/completion-approval` | `POST` | 默认由处室负责人审批调查措施完工；责任人兼任处室负责人时上抬到部门负责人 | 处室负责人/部门负责人 | 部门处理台 |
| `/api/rectifications/{taskNo}/verify` | `POST` | 安全审计员再认证调查措施并同步后续关闭链路 | 安全审计员 | 调查台账/安全侧处理 |
```

Replace the supplemental notes with:

```markdown
- 调查措施整改链的接收、内部分派、计划提交、计划审批、结果提交、完工审批和最终验证全部复用一期整改接口，不为事件调查新建平行措施验证接口。
- 当整改任务 `sourceType=EVENT_ACTION` 时，`/api/rectifications/{taskNo}/verify` 会通过事件模块同步措施状态；验证通过后所有事件措施关闭才进入经验反馈阶段，验证驳回则回到措施实施阶段。
```

- [ ] **Step 2: Update role-flow matrix wording**

In `docs/sms-phase2-role-flow-matrix.md`, under the event investigation matrix supplemental rules, replace the verification wording with:

```markdown
- 事件措施验证关闭不提供独立事件侧验证接口；验证动作通过一期 `/api/rectifications/{taskNo}/verify` 完成，再由 `EVENT_ACTION` 来源同步事件措施状态和事件当前节点。
```

- [ ] **Step 3: Search docs for removed event action endpoints**

Run:

```powershell
rg -n "/api/events/actions/.*/verify|/api/events/actions/.*/rectification|events/actions" docs/sms-phase2-api-design.md docs/sms-phase2-role-flow-matrix.md 2026-04-20-sms-design.md 2026-04-22-sms-phase2-implementation-plan.md
```

Expected: no references to event-side parallel action verification/rectification endpoints remain. References to `EVENT_ACTION` as a source type are acceptable.

---

### Task 4: Final Regression And Review

**Files:**
- Validate only unless prior tasks reveal failures.

- [ ] **Step 1: Run phase-2 gate tests**

Run:

```powershell
mvn.cmd -Dtest=Phase2GateIntegrationTests test
```

Expected: PASS.

- [ ] **Step 2: Run event investigation workflow tests**

Run:

```powershell
mvn.cmd -Dtest=EventInvestigationIntegrationTests test
```

Expected: PASS.

- [ ] **Step 3: Run backend compile**

Run:

```powershell
mvn.cmd -q -DskipTests compile
```

Expected: exit 0.

- [ ] **Step 4: Run frontend type/build check**

Run:

```powershell
npm run build
```

Working directory: `frontend`

Expected: PASS. Chunk-size warnings are acceptable if build exits 0.

- [ ] **Step 5: Final review checklist**

Check:

```powershell
rg -n "待提交经验反馈审核|待审核经验反馈|待归档经验反馈|待生成经验反馈" src/main/java/com/cargoair/sms/workbench/application/WorkbenchService.java src/test/java/com/cargoair/sms/Phase2GateIntegrationTests.java
rg -n "/api/events/actions/.*/verify|/api/events/actions/.*/rectification|events/actions" docs/sms-phase2-api-design.md docs/sms-phase2-role-flow-matrix.md 2026-04-20-sms-design.md 2026-04-22-sms-phase2-implementation-plan.md
```

Expected:
- The first search shows actor-aware production logic and matching tests.
- The second search returns no misleading event-side parallel endpoint references.

---

## Self-Review

- Spec coverage: Finding 1 is covered by Task 1; Finding 2 is covered by Task 2; Finding 3 is covered by Task 3; final regression is covered by Task 4.
- Placeholder scan: no TBD/TODO/fill-in placeholders are required for implementation.
- Type consistency: method names match existing `WorkbenchService` conventions; test commands target existing Maven/JUnit setup; docs use current `/api/rectifications/{taskNo}/...` endpoints.

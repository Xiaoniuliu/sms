# Phase 2 Event And Feedback Approval Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade Phase 2 event investigation actions and feedback publishing to use explicit approval, rejection, reassignment, verification, and audit-friendly flow state like the Phase 1 safety information rectification chain.

**Architecture:** Reuse the existing rectification task engine for `EVENT_ACTION` instead of creating a parallel action workflow. Keep feedback as its own lightweight workflow with explicit editor, reviewer, publisher, status, and future flow-out fields.

**Tech Stack:** Spring Boot, JPA, MySQL SQL scripts, React/TypeScript, existing `smsApi`, existing integration tests and Playwright scripts.

**Database hard rule:** H2 is deprecated for this project. All schema changes, workflow closure checks, and frontend-backend acceptance checks must be verified on real MySQL.

---

### Task 1: Database And Domain Fields

**Files:**
- Modify: `src/main/resources/schema.sql`
- Modify: `sql/mysql/001_sms_phase1_init.sql`
- Modify: `ops/mysql/align-local-schema.sql`
- Modify: `src/main/java/com/cargoair/sms/event/domain/EventCaseEntity.java`
- Modify: `src/main/java/com/cargoair/sms/event/domain/FeedbackItemEntity.java`

- [ ] **Step 1: Add event current-flow fields to SQL**

Add these fields to `sms_event_case` in MySQL scripts:

```sql
current_node varchar(64),
current_assignee_id bigint,
verification_assignee_id bigint,
flow_instance_no varchar(64),
next_flow_type varchar(64)
```

Expected purpose:
- `current_node`: current event workflow node.
- `current_assignee_id`: current task owner for todo generation.
- `verification_assignee_id`: event/safety verifier after rectification completion.
- `flow_instance_no`: stable future extension hook.
- `next_flow_type`: future flow-out hook, for example `TRAINING`, `KNOWLEDGE`, `SAFETY_NOTICE`.

- [ ] **Step 2: Add feedback workflow fields to SQL**

Add these fields to `sms_feedback_item`:

```sql
editor_user_id bigint,
publisher_user_id bigint,
target_type varchar(64),
target_no varchar(64),
next_flow_type varchar(64),
flow_instance_no varchar(64),
review_submitted_at timestamp,
archived_at timestamp
```

Keep existing `reviewer_user_id` and `published_at`.

- [ ] **Step 3: Add entity properties**

Add matching Java fields, getters, and setters in:

```java
// EventCaseEntity
private String currentNode;
private Long currentAssigneeId;
private Long verificationAssigneeId;
private String flowInstanceNo;
private String nextFlowType;

// FeedbackItemEntity
private Long editorUserId;
private Long publisherUserId;
private String targetType;
private String targetNo;
private String nextFlowType;
private String flowInstanceNo;
private LocalDateTime reviewSubmittedAt;
private LocalDateTime archivedAt;
```

- [ ] **Step 4: Run schema compile check**

Run:

```powershell
mvn.cmd -q -DskipTests compile
```

Expected: build succeeds.

### Task 2: Event Action Uses Full Rectification Chain

**Files:**
- Modify: `src/main/java/com/cargoair/sms/event/application/EventApplicationService.java`
- Modify: `src/main/java/com/cargoair/sms/rectification/application/RectificationApplicationService.java`
- Modify: `src/main/java/com/cargoair/sms/support/api/FileController.java`
- Test: `src/test/java/com/cargoair/sms/EventInvestigationIntegrationTests.java`

- [ ] **Step 1: Write failing test for event action full chain**

Add a test that:
- creates and approves an investigation report,
- creates an event action,
- drives the linked rectification task through accept, internal assign, plan submit, plan approval, result submit, completion approval,
- verifies the event action,
- asserts the event becomes eligible for feedback only after verification.

Use existing Phase 1 rectification request JSON shapes already used in `SmsWorkflowIntegrationTests`.

- [ ] **Step 2: Require report approval before action creation**

In `EventApplicationService.createAction`, keep the existing guard:

```java
if (!"APPROVED".equals(report.getReportStatus())) {
    throw new IllegalStateException("调查报告审批通过后才能生成调查措施");
}
```

Also set:

```java
event.setCurrentNode("ACTION_RECTIFICATION");
event.setCurrentAssigneeId(responsibleUser.getId());
event.setVerificationAssigneeId(accessControlService.resolveUserId(username));
```

- [ ] **Step 3: Keep rectification source as EVENT_ACTION**

When creating the linked task, ensure:

```java
task.setSourceType("EVENT_ACTION");
task.setSourceNo(action.getActionNo());
task.setDepartmentApproverId(managerUser.getId());
task.setAssigneeId(responsibleUser.getId());
```

- [ ] **Step 4: Sync event action after rectification verify**

In `RectificationApplicationService.verify`, after successful `EVENT_ACTION` verification:

```java
if ("EVENT_ACTION".equals(task.getSourceType())) {
    eventApplicationService.markActionVerified(task.getSourceNo(), parseLong(request.verifier()), request.passed(), request.comment());
}
```

Avoid a circular constructor dependency by introducing a small event-side port/service if needed:

```java
public interface EventActionVerificationPort {
    void markActionVerified(String actionNo, Long verifierId, boolean passed, String comment);
}
```

- [ ] **Step 5: Implement event-side verification state**

When verification passes:
- set action status to `CLOSED`;
- if all event actions are closed, set event status to `FEEDBACK_PENDING`;
- set `currentNode` to `FEEDBACK_DRAFT`;
- clear `currentAssigneeId`.

When verification rejects:
- set action status to `REJECTED_TO_IMPLEMENT`;
- set event status to `ACTION_TRACKING`;
- set `currentNode` to `ACTION_RECTIFICATION`;
- set `currentAssigneeId` to action responsible user.

- [ ] **Step 6: Run targeted tests**

Run:

```powershell
mvn.cmd -Dtest=EventInvestigationIntegrationTests test
```

Expected: event action cannot skip rectification chain; feedback cannot be generated before action verification.

### Task 3: Feedback Workflow Split Submit And Review

**Files:**
- Modify: `src/main/java/com/cargoair/sms/event/application/EventApplicationService.java`
- Modify: `src/main/java/com/cargoair/sms/event/api/EventModuleController.java`
- Modify: `src/main/java/com/cargoair/sms/event/domain/FeedbackItemEntity.java`
- Test: `src/test/java/com/cargoair/sms/EventInvestigationIntegrationTests.java`

- [ ] **Step 1: Write failing test for feedback approval flow**

Add a test that asserts:
- feedback from event is rejected until all event actions are verified;
- generated feedback starts in `DRAFT`;
- editor can submit review;
- reviewer can reject to `REJECTED`;
- editor can resubmit;
- reviewer can approve to `REVIEW_APPROVED`;
- publish only works after approval;
- archive only works after publish.

- [ ] **Step 2: Add explicit feedback statuses**

Use these statuses:

```java
DRAFT
REVIEW_PENDING
REJECTED
REVIEW_APPROVED
PUBLISHED
ARCHIVED
```

- [ ] **Step 3: Split controller endpoints**

Add endpoint methods:

```java
@PutMapping("/feedbacks/{feedbackNo}")
public ApiResponse<?> updateFeedback(...)

@PostMapping("/feedbacks/{feedbackNo}/submit-review")
public ApiResponse<?> submitFeedbackReview(...)

@PostMapping("/feedbacks/{feedbackNo}/review")
public ApiResponse<?> decideFeedbackReview(...)

@PostMapping("/feedbacks/{feedbackNo}/archive")
public ApiResponse<?> archiveFeedback(...)
```

- [ ] **Step 4: Enforce actor checks**

Rules:
- only `editor_user_id` can edit draft/rejected feedback and submit review;
- only `reviewer_user_id` can approve/reject pending review;
- only `EVENT_MANAGER` can publish approved feedback;
- only `EVENT_MANAGER` can archive published feedback.

- [ ] **Step 5: Preserve future flow-out fields**

Allow editor or event manager to set:

```java
targetType
targetNo
nextFlowType
```

Do not call downstream modules in Phase 2.

- [ ] **Step 6: Run targeted tests**

Run:

```powershell
mvn.cmd -Dtest=EventInvestigationIntegrationTests test
```

Expected: feedback cannot publish without real reviewer approval.

### Task 4: Frontend Event And Feedback Pages

**Files:**
- Modify: `frontend/src/lib/sms-types.ts`
- Modify: `frontend/src/lib/sms-api.ts`
- Modify: `frontend/src/pages/EventInvestigationsPage.tsx`
- Modify: `frontend/src/pages/FeedbacksPage.tsx`

- [ ] **Step 1: Update TypeScript types**

Add fields to event and feedback types:

```ts
currentNode?: string;
currentAssigneeId?: string | number;
verificationAssigneeId?: string | number;
editorUserId?: string | number;
reviewerUserId?: string | number;
publisherUserId?: string | number;
targetType?: string;
targetNo?: string;
nextFlowType?: string;
```

- [ ] **Step 2: Update API client**

Add methods:

```ts
updateFeedback(feedbackNo, payload)
submitFeedbackReview(feedbackNo, payload)
reviewFeedback(feedbackNo, payload)
archiveFeedback(feedbackNo)
verifyEventAction(actionNo, payload)
```

- [ ] **Step 3: Disable event actions by backend status**

In `EventInvestigationsPage`, keep buttons disabled unless:
- investigation report is approved for action creation;
- event status is `ACTION_TRACKING` for action rectification operations;
- current user matches the temporary assignment or has the required manager permission.

- [ ] **Step 4: Show feedback workflow actions**

In `FeedbacksPage`, display exactly the actions allowed by status:
- `DRAFT` / `REJECTED`: edit and submit review for editor;
- `REVIEW_PENDING`: approve/reject for reviewer;
- `REVIEW_APPROVED`: publish for event manager;
- `PUBLISHED`: archive for event manager;
- `ARCHIVED`: read-only.

- [ ] **Step 5: Run frontend build**

Run:

```powershell
npm run build
```

from `frontend/`.

Expected: TypeScript and Vite build succeed.

### Task 5: Regression And Acceptance

**Files:**
- Modify: `frontend/scripts/event-investigation-report.mjs`
- Modify: `frontend/scripts/feedback-publish.mjs`
- Review: `docs/sms-phase2-playwright-acceptance.md`

- [ ] **Step 1: Extend event Playwright script**

Add assertions for:
- investigation report approval before action generation;
- action creates a linked rectification task;
- plan approval rejection returns to plan submit;
- completion rejection returns to implementation;
- event verification rejection returns to implementation;
- event becomes feedback eligible only after verification pass.

- [ ] **Step 2: Extend feedback Playwright script**

Add assertions for:
- feedback generation blocked before event action closure;
- feedback review rejection returns to edit;
- publish blocked before approval;
- archive blocked before publish;
- archived feedback is read-only.

- [ ] **Step 3: Run full verification**

Run:

```powershell
mvn.cmd -q -DskipTests compile
mvn.cmd -Dtest=EventInvestigationIntegrationTests,SmsWorkflowIntegrationTests test
cd frontend
npm run build
node scripts/event-investigation-report.mjs
node scripts/feedback-publish.mjs
```

Expected:
- backend compile succeeds;
- targeted integration tests pass;
- frontend build succeeds;
- event and feedback Playwright scripts pass.

---

## Self-Review

- Spec coverage: covers event investigation measures, feedback review/publish/archive, approval/rejection branches, future flow-out fields, frontend state, and tests.
- Placeholder scan: no incomplete task markers remain.
- Type consistency: event fields use `currentNode/currentAssigneeId/verificationAssigneeId`; feedback fields use `editorUserId/reviewerUserId/publisherUserId/nextFlowType`.

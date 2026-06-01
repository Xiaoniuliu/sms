# Attachment Flow Closure Roadmap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the attachment disappearance problem by making attachments follow workflow actions and, later, migrating all evidence-bearing modules into one auditable attachment model.

**Architecture:** Keep the current `sms_attachment` metadata table as the unified attachment ledger. Every upload starts as `DRAFT`; a business submit/review/assignment action confirms selected attachment numbers into `CONFIRMED` and binds them to the action record through `actionNo`. P0 fixes report-center action attachments and source evidence visibility without changing workflow status semantics; P1/P2 migrate risk, audit, event, and feedback evidence after the report/rectification path is stable.

**Tech Stack:** Java 17, Spring Boot 3, Spring Data JPA, MySQL 8 as the only acceptance baseline, React, TypeScript, existing `AttachmentCenter`, existing five persona integration accounts.

---

## Hard Boundaries

- Use real MySQL only. H2 is not valid for this plan's acceptance.
- Do not change workflow stage names, permission semantics, or the five persona baseline.
- Do not add unsupported pages, buttons, future workflow entries, or role-perspective text.
- Do not physically delete confirmed attachments.
- Do not copy files across modules unless explicitly required later; prefer source attachment references and read-only source evidence panels.
- Do not migrate risk, audit, event, or feedback in the P0 slice.
- If a task needs to alter `src/main/java/com/cargoair/sms/risk/**`, `src/main/java/com/cargoair/sms/audit/**`, `src/main/java/com/cargoair/sms/event/**`, or `src/main/java/com/cargoair/sms/feedback/**` before P1, stop and ask.

## Confirmed Current State

- `sms_attachment` exists in MySQL and tracks `owner_type`, `owner_no`, `stage`, `action_no`, `status`, and uploader metadata.
- `/api/files/upload` supports only `report-draft`, `report`, and `rectification`.
- Report submit confirms `REPORT_DRAFT / REPORT_SUBMIT`.
- Rectification plan/result submit confirms `RECTIFICATION_PLAN` and `RECTIFICATION_RESULT`.
- Report center review/assign/internal assign actions do not accept `attachmentNos`, so `REPORT_SUPPLEMENT` uploads can remain `DRAFT` after workflow actions.
- Report timeline rows come from `sms_report_disposal` and do not include action-bound attachments.
- Risk, audit, and event still use legacy `evidenceKey` or `fileKey` fields instead of the unified attachment ledger.

## Target Attachment Rule

```text
Upload in a drawer/form
  -> sms_attachment.status = DRAFT
  -> ownerType + ownerNo + stage + uploadedBy are fixed

Submit the enclosing workflow action
  -> backend validates attachmentNos belong to same owner/stage/uploader
  -> sms_attachment.status = CONFIRMED
  -> sms_attachment.actionNo = action record number

View later stages
  -> show confirmed attachments by source object and by action timeline
  -> show current user's own drafts only in the active upload area
```

---

## Batch P0: Report Center Attachment Flow Closure

### Task 1: Add Report Action Attachment Stages

**Files:**
- Modify: `src/main/java/com/cargoair/sms/support/api/AttachmentStage.java`
- Modify: `src/main/java/com/cargoair/sms/support/api/FileController.java`
- Test: `src/test/java/com/cargoair/sms/AttachmentEvidenceIntegrationTests.java`

- [ ] **Step 1: Add the minimal report action stages**

Add enum values:

```java
REPORT_REVIEW,
REPORT_ASSIGN_DEPARTMENT,
REPORT_INTERNAL_ASSIGN
```

- [ ] **Step 2: Restrict `report` uploads to known report stages**

In `FileController.requireUploadScope(...)`, keep the existing default:

```java
case "report" -> new AttachmentScope("REPORT", businessNo, requireReportStage(stage));
```

Add:

```java
private String requireReportStage(String requestedStage) {
    String normalizedStage = requestedStage == null || requestedStage.isBlank()
            ? AttachmentStage.REPORT_SUPPLEMENT.name()
            : requestedStage.trim();
    Set<String> allowedStages = Set.of(
            AttachmentStage.REPORT_SUPPLEMENT.name(),
            AttachmentStage.REPORT_REVIEW.name(),
            AttachmentStage.REPORT_ASSIGN_DEPARTMENT.name(),
            AttachmentStage.REPORT_INTERNAL_ASSIGN.name());
    if (!allowedStages.contains(normalizedStage)) {
        throw new IllegalArgumentException("报告附件阶段不匹配");
    }
    return normalizedStage;
}
```

- [ ] **Step 3: Add a focused MySQL test for stage validation**

Add a test that uploads one file to `businessType=report`, `stage=REPORT_REVIEW`, then asserts the metadata row is `DRAFT / REPORT / REPORT_REVIEW`.

- [ ] **Step 4: Run the focused test**

```powershell
mvn -Dtest=AttachmentEvidenceIntegrationTests#reportActionUploadShouldCreateDraftStageMetadata test "-Dspring.profiles.active=mysql"
```

Expected: test passes on MySQL.

### Task 2: Bind Report Review Attachments To Disposal Records

**Files:**
- Modify: `src/main/java/com/cargoair/sms/report/api/ReportController.java`
- Modify: `src/main/java/com/cargoair/sms/report/application/command/ReportReviewService.java`
- Test: `src/test/java/com/cargoair/sms/AttachmentEvidenceIntegrationTests.java`

- [ ] **Step 1: Extend the review request record**

Change:

```java
public record ReviewReportRequest(@NotBlank String reviewer,
                                  @NotBlank String decision,
                                  String comment,
                                  List<String> attachmentNos) {
}
```

- [ ] **Step 2: Make review disposal creation return the action id**

Change the private `createDisposal(...)` in `ReportReviewService` from `void` to `ReportDisposalEntity`, returning the saved disposal.

- [ ] **Step 3: Confirm review attachments after disposal is saved**

Inject `AttachmentCommandService` and call:

```java
attachmentCommandService.confirmDrafts(
        "REPORT",
        report.getReportNo(),
        AttachmentStage.REPORT_REVIEW.name(),
        "RD-" + disposal.getId(),
        reviewerId,
        request.attachmentNos()
);
```

Use `RD-{disposalId}` as the stable report-disposal action binding because `sms_report_disposal` currently has no business action number.

- [ ] **Step 4: Add a MySQL test**

Test flow:

1. Create or load a submitted report in `SUBMITTED`.
2. Upload `REPORT_REVIEW` draft as `sms.admin`.
3. Call `/api/reports/{reportNo}/review` with `attachmentNos`.
4. Assert the attachment is `CONFIRMED` and `actionNo` starts with `RD-`.

- [ ] **Step 5: Run the focused test**

```powershell
mvn -Dtest=AttachmentEvidenceIntegrationTests#reportReviewShouldConfirmActionAttachments test "-Dspring.profiles.active=mysql"
```

Expected: test passes on MySQL.

### Task 3: Bind Report Assignment Attachments To Disposal Records

**Files:**
- Modify: `src/main/java/com/cargoair/sms/report/api/ReportController.java`
- Modify: `src/main/java/com/cargoair/sms/report/application/command/ReportAssignmentService.java`
- Test: `src/test/java/com/cargoair/sms/AttachmentEvidenceIntegrationTests.java`

- [ ] **Step 1: Extend assignment request records**

Change:

```java
public record AssignReportRequest(@NotBlank String assignedOrgCode,
                                  @NotBlank String departmentContactUsername,
                                  String comment,
                                  List<String> attachmentNos) {
}

public record InternalAssignRequest(@NotBlank String operatorId,
                                    @NotBlank String assigneeUserId,
                                    String comment,
                                    List<String> attachmentNos) {
}
```

- [ ] **Step 2: Return saved disposal from assignment creation**

Change `ReportAssignmentService.createDisposal(...)` from `void` to `ReportDisposalEntity`.

- [ ] **Step 3: Confirm department assignment attachments**

After `ASSIGN_TO_DEPT` disposal is saved:

```java
attachmentCommandService.confirmDrafts(
        "REPORT",
        report.getReportNo(),
        AttachmentStage.REPORT_ASSIGN_DEPARTMENT.name(),
        "RD-" + disposal.getId(),
        operatorId,
        request.attachmentNos()
);
```

- [ ] **Step 4: Confirm internal assignment attachments**

After `INTERNAL_ASSIGN` disposal is saved:

```java
attachmentCommandService.confirmDrafts(
        "REPORT",
        report.getReportNo(),
        AttachmentStage.REPORT_INTERNAL_ASSIGN.name(),
        "RD-" + disposal.getId(),
        operatorId,
        request.attachmentNos()
);
```

- [ ] **Step 5: Add MySQL tests**

Add one test for department assignment attachment confirmation and one for internal assignment attachment confirmation.

- [ ] **Step 6: Run tests**

```powershell
mvn -Dtest=AttachmentEvidenceIntegrationTests#reportAssignmentShouldConfirmActionAttachments,AttachmentEvidenceIntegrationTests#reportInternalAssignShouldConfirmActionAttachments test "-Dspring.profiles.active=mysql"
```

Expected: both pass on MySQL.

### Task 4: Return Attachments In Report Timeline

**Files:**
- Modify: `src/main/java/com/cargoair/sms/support/repository/AttachmentRepository.java`
- Modify: `src/main/java/com/cargoair/sms/report/application/query/ReportQueryService.java`
- Test: `src/test/java/com/cargoair/sms/AttachmentEvidenceIntegrationTests.java`

- [ ] **Step 1: Add action lookup query**

Add repository method:

```java
List<AttachmentEntity> findByActionNoInAndStatusAndDeletedFlagOrderByUploadedAtAsc(
        Collection<String> actionNos,
        String status,
        int deletedFlag);
```

- [ ] **Step 2: Load timeline attachments in one query**

In `ReportQueryService.detail(...)`, load all disposals first, build `RD-{id}` action numbers, query confirmed attachments, group by `actionNo`, then pass grouped attachments into timeline row mapping.

- [ ] **Step 3: Add `attachments` to each timeline row**

Each row should contain:

```java
row.put("attachments", attachmentsForAction);
```

Each attachment row should include `attachmentNo`, `fileName`, `fileKey`, `contentType`, `size`, `stage`, `actionNo`, `uploadedAt`, and `downloadUrl`.

- [ ] **Step 4: Add a MySQL query test**

After confirming a review attachment, fetch `/api/reports/{reportNo}` and assert `timeline[*].attachments[0].attachmentNo` exists on the review row.

- [ ] **Step 5: Run test**

```powershell
mvn -Dtest=AttachmentEvidenceIntegrationTests#reportTimelineShouldReturnActionAttachments test "-Dspring.profiles.active=mysql"
```

Expected: test passes on MySQL.

### Task 5: Show Source Report Attachments In Rectification Detail

**Files:**
- Modify: `src/main/java/com/cargoair/sms/rectification/application/query/RectificationQueryService.java`
- Modify: `frontend/src/lib/sms-types.ts`
- Modify: `frontend/src/pages/RectificationsPage.tsx`
- Test: `src/test/java/com/cargoair/sms/AttachmentEvidenceIntegrationTests.java`

- [ ] **Step 1: Add `sourceAttachments` to rectification detail**

For `sourceType = REPORT`, query confirmed `REPORT` attachments by source report number and include:

```java
detail.put("sourceAttachments", sourceAttachments);
```

Do not copy records into `RECTIFICATION`.

- [ ] **Step 2: Keep rectification own attachments unchanged**

Do not change the existing `feedbackHistory[].attachments` behavior for `RECTIFICATION_PLAN` and `RECTIFICATION_RESULT`.

- [ ] **Step 3: Add frontend type**

Add to `RectificationDetail`:

```ts
sourceAttachments?: AttachmentFileSummary[];
```

- [ ] **Step 4: Render read-only source attachment table**

In `RectificationsPage.tsx`, display source attachments in the detail drawer below source/basic info and above rectification feedback history. Use existing attachment display components; do not add upload controls here.

- [ ] **Step 5: Add MySQL test**

Create a report with confirmed submit or review attachment, convert it to rectification, fetch rectification detail, and assert `sourceAttachments` includes the report attachment.

- [ ] **Step 6: Run backend and frontend checks**

```powershell
mvn -Dtest=AttachmentEvidenceIntegrationTests#rectificationDetailShouldExposeSourceReportAttachments test "-Dspring.profiles.active=mysql"
cd frontend
npm run build
```

Expected: both pass.

### Task 6: Frontend Report Action Attachment UX

**Files:**
- Modify: `frontend/src/lib/sms-types.ts`
- Modify: `frontend/src/lib/sms-api.ts`
- Modify: `frontend/src/pages/ReportsPage.tsx`
- Test: `frontend/scripts/playwright-smoke.mjs`

- [ ] **Step 1: Add `attachmentNos` to report action payloads**

Update review, assign department, and internal assign payload types and API calls to send `attachmentNos?: string[]`.

- [ ] **Step 2: Add action-stage upload areas**

In each report action drawer section:

- Review action uses `stage="REPORT_REVIEW"`.
- Assign department uses `stage="REPORT_ASSIGN_DEPARTMENT"`.
- Internal assign uses `stage="REPORT_INTERNAL_ASSIGN"`.

- [ ] **Step 3: Confirm draft attachments with action submit**

Before each action submit, collect current draft attachment numbers:

```ts
attachmentNos: draftAttachments.map((item) => item.attachmentNo).filter(Boolean) as string[]
```

- [ ] **Step 4: Show timeline attachments**

Render `timeline[].attachments` as read-only attachment rows under the matching timeline entry. Do not add a new persistent detail card.

- [ ] **Step 5: Build and smoke test**

```powershell
cd frontend
npm run build
node scripts/playwright-smoke.mjs
```

Expected: build passes and report center route renders without console red errors.

---

## Batch P1: Move Remaining Evidence Modules Into `sms_attachment`

Start P1 only after P0 is accepted by user testing.

### Task 7: Risk Action Evidence Migration

**Files:**
- Modify: `src/main/java/com/cargoair/sms/support/api/AttachmentStage.java`
- Modify: `src/main/java/com/cargoair/sms/support/api/FileController.java`
- Modify: `src/main/java/com/cargoair/sms/risk/api/RiskController.java`
- Modify: `src/main/java/com/cargoair/sms/risk/application/RiskActionResultCommand.java`
- Modify: `src/main/java/com/cargoair/sms/risk/application/command/RiskActionCommandService.java`
- Modify: `src/main/java/com/cargoair/sms/risk/application/query/RiskQueryService.java`
- Modify: `frontend/src/pages/RiskActionsPage.tsx`
- Test: `src/test/java/com/cargoair/sms/RiskWorkflowIntegrationTests.java`

- [ ] Add `RISK_ACTION_RESULT` stage.
- [ ] Allow `businessType=risk-action`.
- [ ] Add `attachmentNos` to submit action result.
- [ ] Confirm selected drafts with `actionNo = risk actionNo`.
- [ ] Return confirmed attachments in action summary/detail.
- [ ] Replace manual `证据标识` input with upload + confirmation.
- [ ] Verify with real MySQL using the responsible action persona.

### Task 8: Audit Execution Evidence Migration

**Files:**
- Modify: `src/main/java/com/cargoair/sms/support/api/AttachmentStage.java`
- Modify: `src/main/java/com/cargoair/sms/support/api/FileController.java`
- Modify: `src/main/java/com/cargoair/sms/audit/api/AuditModuleController.java`
- Modify: `src/main/java/com/cargoair/sms/audit/application/ExecutionItemCommand.java`
- Modify: `src/main/java/com/cargoair/sms/audit/application/command/AuditExecutionCommandService.java`
- Modify: `src/main/java/com/cargoair/sms/audit/application/query/AuditQueryService.java`
- Modify: `frontend/src/pages/AuditExecutionsPage.tsx`

- [ ] Add `AUDIT_EXECUTION_ITEM` stage.
- [ ] Allow `businessType=audit-execution-item`.
- [ ] Add `attachmentNos` to execution item update.
- [ ] Confirm selected drafts with `actionNo = itemNo`.
- [ ] Return attachments with execution item detail.
- [ ] Replace manual `证据标识` field.
- [ ] Verify audit issue creation still maps to rectification without status changes.

### Task 9: Event Evidence Migration

**Files:**
- Modify: `src/main/java/com/cargoair/sms/support/api/AttachmentStage.java`
- Modify: `src/main/java/com/cargoair/sms/support/api/FileController.java`
- Modify: `src/main/java/com/cargoair/sms/event/api/EventModuleController.java`
- Modify: `src/main/java/com/cargoair/sms/event/application/EventApplicationService.java`
- Modify: `src/main/java/com/cargoair/sms/event/application/EventDomainSupport.java`
- Modify: `frontend/src/pages/EventInvestigationsPage.tsx`

- [ ] Add `EVENT_EVIDENCE` stage.
- [ ] Allow `businessType=event`.
- [ ] Keep `sms_event_evidence` compatibility for existing records.
- [ ] New event evidence upload should use `sms_attachment`.
- [ ] Event timeline should display confirmed event evidence as downloadable attachments.
- [ ] Remove hand-typed file key from new evidence entry.
- [ ] Verify event action reused by rectification still shows event source evidence read-only.

### Task 10: Feedback Attachment Decision And Migration

**Files:**
- Modify only after confirming exact business requirement:
  - `src/main/java/com/cargoair/sms/feedback/**`
  - `frontend/src/pages/FeedbacksPage.tsx`

- [ ] Confirm whether feedback needs attachments at draft, review, publish, or archive stage.
- [ ] If yes, add only the confirmed stages to `AttachmentStage`.
- [ ] Use `businessType=feedback`.
- [ ] Confirm attachments on the selected action only.
- [ ] Show feedback attachments in detail drawer and downstream source views.
- [ ] Do not create training/knowledge/security bulletin features in this task.

---

## Batch P2: Cleanup And Consistency

### Task 11: Legacy Evidence Field Cleanup

**Files:**
- Review:
  - `src/main/resources/schema.sql`
  - `sql/mysql/001_sms_phase1_init.sql`
  - `src/main/java/com/cargoair/sms/**`
  - `frontend/src/**`

- [ ] Keep legacy columns for backward compatibility until data migration is approved.
- [ ] Stop writing new `evidenceKey` values from frontend.
- [ ] Read legacy `evidenceKey/fileKey` only as display fallback.
- [ ] Add migration notes for any future physical cleanup.

### Task 12: Unified Attachment UI Cleanup

**Files:**
- Modify: `frontend/src/components/AttachmentCenter.tsx`
- Modify or create: `frontend/src/components/sms/SmsAttachmentTable.tsx`

- [ ] Move list rendering toward table-first `SmsAttachmentTable`.
- [ ] Keep upload/drop behavior in `AttachmentCenter`.
- [ ] Show statuses consistently: 草稿, 已确认, 已撤回, 历史附件.
- [ ] Keep mobile drawer compatibility.
- [ ] Do not reintroduce card-wall layouts.

### Task 13: Cross-Flow Regression Matrix

**Files:**
- Create or modify: `docs/superpowers/specs/2026-05-21-attachment-flow-closure-acceptance.md`
- Test: MySQL + browser smoke

- [ ] Verify report submit attachment remains visible in report center and my reports.
- [ ] Verify report review/assignment attachments appear in report timeline.
- [ ] Verify report-to-rectification source attachments appear in rectification detail.
- [ ] Verify rectification plan/result attachments appear in later stages.
- [ ] Verify risk action result attachments after P1.
- [ ] Verify audit execution item attachments after P1.
- [ ] Verify event evidence after P1.
- [ ] Verify feedback attachments only if explicitly approved.

---

## Acceptance Checklist

- [ ] No attachment disappears after a submitted workflow action.
- [ ] Draft attachments remain visible only to the uploader until confirmed.
- [ ] Confirmed attachments remain visible in later authorized workflow stages.
- [ ] Report timeline includes action-bound attachments.
- [ ] Rectification detail shows source report attachments read-only.
- [ ] Risk/audit/event/feedback are migrated only in approved later batches.
- [ ] No new unsupported functionality appears in frontend.
- [ ] All workflow checks run on MySQL with the five personas.
- [ ] Frontend build passes.
- [ ] Browser smoke has no F12 red errors on touched routes.

## Recommended Execution Order

1. Execute Batch P0 Tasks 1-6.
2. Run real user flow: report submit -> review -> assign department -> internal assign -> rectification plan/result -> final verification.
3. Let business users test P0.
4. Execute P1 one module at a time: risk, then audit, then event, then feedback decision.
5. Execute P2 cleanup only after P1 is stable.

## Self-Review

- Scope coverage: P0 directly covers current report attachment disappearance and source evidence visibility. P1/P2 cover all remaining evidence modules without mixing them into the first fix.
- Placeholder scan: no placeholder markers. Feedback is explicitly gated because current docs and code do not yet prove exact attachment stages.
- Type consistency: backend request field uses `attachmentNos`; attachment identity uses `attachmentNo`; action binding uses existing `actionNo`.
- Boundary check: P0 does not touch risk, audit, event, or feedback implementation.

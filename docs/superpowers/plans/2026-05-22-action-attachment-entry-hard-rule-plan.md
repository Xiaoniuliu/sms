# Action Attachment Entry Hard Rule Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make workflow attachments unambiguous: each workflow action has one upload entry, submitted attachments are read-only, drafts never appear twice, and every action submit confirms the pending attachments before mutation.

**Architecture:** Keep the backend workflow semantics unchanged and use the existing attachment lifecycle (`DRAFT` -> submitted with `attachmentNos` -> confirmed action evidence). The frontend will enforce a hard UI rule: action panels own draft upload; detail/read-only panels only show submitted attachments. This plan first documents the rule, then tightens `AttachmentCenter` usage in the smallest touched pages, then verifies with real MySQL and real browser clicks.

**Tech Stack:** React + TypeScript + Vite frontend, existing SMS wrapper components under `frontend/src/components/sms/`, existing `/api/files` attachment endpoints, Spring Boot backend with MySQL profile for acceptance.

---

## Hard Boundary

- Do not add new workflow stages, actions, pages, endpoints, or role semantics.
- Do not change backend workflow state transitions from the frontend.
- Do not change attachment storage schema unless a blocking backend defect is proven; if that happens, stop and ask the user first.
- Do not modify unrelated modules only because they contain older UI; scan them and document later-batch work instead.
- Do not use H2 for acceptance. All workflow checks use the real MySQL profile and the five integration personas.
- Do not keep two upload entries for the same action/stage inside one drawer.
- Do not show `DRAFT` attachments in read-only summary panels.
- Do not allow draft withdrawal from read-only submitted attachment panels.

## New Hard Rule To Add

Add this rule to `AGENTS.md` after the display data rules:

```markdown
## Attachment Flow Rules

Workflow attachments must follow "action upload, read-only detail display".

Hard rules:

- Each workflow action form may have at most one upload entry.
- Action upload entries are for current-step drafts only and must use action-specific labels such as `初审附件`, `分派附件`, `整改计划附件`, `整改结果附件`, `审批附件`, or `验证附件`.
- Files uploaded before the action is submitted are `未提交附件` (`DRAFT`).
- Before submitting any action that includes an attachment draft area, show a confirmation modal listing the action name, draft count, and draft file names.
- After the action submit succeeds, those files become submitted evidence attached to that workflow action and must no longer show a draft withdrawal action.
- Detail, history, source, and summary attachment panels are read-only and may only display submitted attachments.
- A `DRAFT` attachment must never appear in both the current action area and the read-only submitted attachment area.
- If the user closes a drawer without submitting, the draft may remain in the action area until withdrawn or cleaned by the draft cleanup policy.
- Do not add a generic upload button to the bottom of workflow detail drawers.
```

## Files

- Modify: `D:\sms\AGENTS.md`
  - Add the hard rule above.
- Modify: `D:\sms\frontend\src\components\AttachmentCenter.tsx`
  - Keep the component generic, but make draft visibility explicit for read-only panels.
  - Do not create new endpoint calls.
- Modify: `D:\sms\frontend\src\pages\ReportsPage.tsx`
  - Ensure report review and assignment use one action upload entry each.
  - Ensure the bottom report attachment panel is read-only and excludes drafts.
  - Ensure initial review submit opens an attachment confirmation modal.
- Modify: `D:\sms\frontend\src\pages\RectificationsPage.tsx`
  - Ensure rectification plan/result action upload entries are the only draft upload entries.
  - Ensure generic rectification/source attachment panels are read-only and exclude drafts.
  - Ensure confirmation copy lists draft file names for action submit.
- Inspect only: `D:\sms\frontend\src\pages\ReportSubmissionPage.tsx`
  - Confirm the report submission attachment flow already matches the hard rule.
- Inspect only: all other `AttachmentCenter` call sites found by:
  - `rg -n "AttachmentCenter" frontend/src/pages frontend/src/components -g "*.tsx"`

## Task 0: Reconcile Interrupted Attachment Changes

**Files:**
- Inspect: `D:\sms\frontend\src\components\AttachmentCenter.tsx`
- Inspect: `D:\sms\frontend\src\pages\ReportsPage.tsx`

- [ ] **Step 0.1: Check current diff before editing**

Run:

```powershell
git diff -- frontend/src/components/AttachmentCenter.tsx frontend/src/pages/ReportsPage.tsx
```

Expected:

- If `AttachmentCenter` already has `showDrafts?: boolean`, keep it only if it matches Task 2.
- If `ReportsPage` already has a pending review confirmation modal, keep it only if it matches Task 3.
- Do not revert unrelated user work.

- [ ] **Step 0.2: Confirm no formal implementation starts before this plan is approved**

Run:

```powershell
git status --short
```

Expected:

- Worktree may already be dirty from previous approved work.
- Agent must note any already-touched attachment files before continuing.

## Task 1: Document Attachment Flow Hard Rule

**Files:**
- Modify: `D:\sms\AGENTS.md`

- [ ] **Step 1.1: Add attachment hard rule**

Add the markdown block from "New Hard Rule To Add" after the existing `## 4. Display Data Rules` section and before `## 5. Semi Design Usage`.

- [ ] **Step 1.2: Renumber later headings only if AGENTS.md style requires it**

If inserting a new heading changes numbering, update following headings consistently:

```text
## 5. Attachment Flow Rules
## 6. Semi Design Usage
## 7. Required SMS Wrapper Layer
...
```

Expected:

- No rule text should mention future unsupported modules.
- No rule should require backend schema changes.

## Task 2: Make AttachmentCenter Draft Visibility Explicit

**Files:**
- Modify: `D:\sms\frontend\src\components\AttachmentCenter.tsx`

- [ ] **Step 2.1: Add explicit draft visibility prop if missing**

Ensure props include:

```tsx
showDrafts?: boolean;
```

Ensure default value keeps backward compatibility:

```tsx
showDrafts = true,
```

- [ ] **Step 2.2: Filter read-only submitted panels**

Inside the attachment load success path, set display items with this exact behavior:

```tsx
const visibleAttachments = showDrafts
  ? fetchedAttachments
  : fetchedAttachments.filter((item) => item.status !== "DRAFT");
setAttachments(visibleAttachments);
```

Expected:

- `draftOnly` still shows drafts for current action upload areas.
- `showDrafts={false}` hides drafts in submitted/read-only panels.
- No endpoint URL, payload, or backend contract changes.

- [ ] **Step 2.3: Keep withdraw scoped to visible draft items**

Confirm the existing withdraw button remains guarded by:

```tsx
{item.status === "DRAFT" ? (
  ...
) : null}
```

Expected:

- Read-only panels with `showDrafts={false}` cannot display duplicate `撤回`.
- Action panels still allow withdrawing their own drafts.

## Task 3: Fix Report Center Attachment Entries

**Files:**
- Modify: `D:\sms\frontend\src\pages\ReportsPage.tsx`

- [ ] **Step 3.1: Keep one upload entry in initial review action area**

In the initial review section, the only upload-capable panel for review attachments must be:

```tsx
<AttachmentCenter
  businessType="REPORT"
  businessNo={selectedReport.reportNo}
  stage="REPORT_REVIEW"
  title="初审附件"
  description="上传初审补充材料，提交初审时统一确认到本次初审记录。"
  draftOnly
  onDraftChange={setReviewDraftAttachments}
/>
```

Expected:

- This panel only appears when the current drawer/action supports initial review.
- It is not duplicated elsewhere in the same drawer.

- [ ] **Step 3.2: Keep one upload entry in assignment action area**

In the department assignment section, the only upload-capable panel for assignment attachments must be:

```tsx
<AttachmentCenter
  businessType="REPORT"
  businessNo={selectedReport.reportNo}
  stage="REPORT_ASSIGN_DEPARTMENT"
  title="分派附件"
  description="上传分派补充材料，提交分派时统一确认到本次分派记录。"
  draftOnly
  onDraftChange={setAssignDraftAttachments}
/>
```

Expected:

- It only appears when the assignment action is available.
- It does not appear as a second generic upload area.

- [ ] **Step 3.3: Convert bottom report attachment panel to read-only submitted evidence**

Replace the bottom generic upload panel with:

```tsx
<AttachmentCenter
  businessType="REPORT"
  businessNo={selectedReport.reportNo}
  title="已提交附件"
  description="只读查看已随报告提交或流程动作确认的附件；本次初审、分派附件请在对应处理区上传。"
  allowUpload={false}
  showDrafts={false}
/>
```

Expected:

- No upload button in the bottom panel.
- No draft withdraw button in the bottom panel.
- Submitted report attachments remain visible.

- [ ] **Step 3.4: Add initial review submit confirmation**

Add state:

```tsx
const [pendingReviewDecision, setPendingReviewDecision] = useState<"approve" | "reject" | null>(null);
```

Change review action buttons to open confirmation first:

```tsx
<button type="button" className="btn-primary" onClick={() => setPendingReviewDecision("approve")}>
  初审通过
</button>
<button type="button" className="btn-secondary" onClick={() => setPendingReviewDecision("reject")}>
  驳回报告
</button>
```

Add modal:

```tsx
<SmsConfirmModal
  open={pendingReviewDecision !== null}
  title={pendingReviewDecision === "reject" ? "确认驳回报告" : "确认初审通过"}
  description={
    reviewDraftAttachments.length > 0
      ? `本次将一并提交 ${reviewDraftAttachments.length} 个初审附件：${reviewDraftAttachments
          .map((item) => item.fileName)
          .join("、")}。提交后附件会进入初审记录，不能再作为草稿撤回。`
      : "本次没有待提交的初审附件。确认继续提交初审处理？"
  }
  confirmText={pendingReviewDecision === "reject" ? "确认驳回" : "确认通过"}
  cancelText="返回检查"
  danger={pendingReviewDecision === "reject"}
  submitting={handling}
  onCancel={() => setPendingReviewDecision(null)}
  onConfirm={() => {
    if (!pendingReviewDecision) return;
    void handleReview(pendingReviewDecision);
    setPendingReviewDecision(null);
  }}
/>
```

Expected:

- No report review mutation runs before confirmation.
- Cancel preserves drawer state and draft attachments.
- Confirm submits existing `attachmentNos`.

## Task 4: Fix Rectification Attachment Entries

**Files:**
- Modify: `D:\sms\frontend\src\pages\RectificationsPage.tsx`

- [ ] **Step 4.1: Make generic rectification attachment panel read-only**

For the generic `title="整改附件"` panel, use read-only submitted mode:

```tsx
<AttachmentCenter
  businessType="RECTIFICATION"
  businessNo={selectedTask.taskNo}
  title="已提交整改附件"
  description="只读查看已随整改计划、整改结果和验证动作确认的附件；本次处理附件请在对应处理区上传。"
  allowUpload={false}
  showDrafts={false}
/>
```

Expected:

- No generic upload button in rectification detail.
- No duplicate `撤回`.

- [ ] **Step 4.2: Keep action upload entries for plan and result only where those actions are active**

Plan submit panel:

```tsx
<AttachmentCenter
  businessType="RECTIFICATION"
  businessNo={selectedTask.taskNo}
  stage="RECTIFICATION_PLAN"
  title="整改计划附件"
  description="上传整改计划材料，提交计划时统一确认到本次计划记录。"
  draftOnly
  onDraftChange={setPlanDraftAttachments}
/>
```

Result submit panel:

```tsx
<AttachmentCenter
  businessType="RECTIFICATION"
  businessNo={selectedTask.taskNo}
  stage="RECTIFICATION_RESULT"
  title="整改结果附件"
  description="上传整改结果和证据材料，提交结果时统一确认到本次结果记录。"
  draftOnly
  onDraftChange={setResultDraftAttachments}
/>
```

Expected:

- Plan drafts and result drafts are not mixed.
- Each current action has one upload entry.

- [ ] **Step 4.3: Make existing confirmation modals list file names**

Plan confirmation description must include names:

```tsx
planDraftAttachments.length > 0
  ? `本次将一并提交 ${planDraftAttachments.length} 个整改计划附件：${planDraftAttachments
      .map((item) => item.fileName)
      .join("、")}。提交后附件会进入整改计划记录，不能再作为草稿撤回。`
  : "本次没有待提交的整改计划附件。确认提交整改计划？"
```

Result confirmation description must include names:

```tsx
resultDraftAttachments.length > 0
  ? `本次将一并提交 ${resultDraftAttachments.length} 个整改结果附件：${resultDraftAttachments
      .map((item) => item.fileName)
      .join("、")}。提交后附件会进入整改结果记录，不能再作为草稿撤回。`
  : "本次没有待提交的整改结果附件。确认提交整改结果？"
```

Expected:

- User knows exactly which files will be attached to the action.
- Confirm copy uses `撤回`, not `撤回草稿`.

## Task 5: Scan All Attachment Entry Points Without Broad Refactor

**Files:**
- Inspect: `D:\sms\frontend\src\pages\*.tsx`
- Inspect: `D:\sms\frontend\src\components\*.tsx`

- [ ] **Step 5.1: Find all AttachmentCenter call sites**

Run:

```powershell
rg -n "AttachmentCenter" frontend/src/pages frontend/src/components -g "*.tsx"
```

Expected current priority call sites:

- `frontend/src/pages/ReportSubmissionPage.tsx`
- `frontend/src/pages/ReportsPage.tsx`
- `frontend/src/pages/RectificationsPage.tsx`

- [ ] **Step 5.2: Classify every call site**

For each call site, classify it as one of:

```text
ACTION_DRAFT_UPLOAD: current workflow step upload, must use draftOnly and action-specific title.
READONLY_SUBMITTED: detail/source/history summary, must use allowUpload={false} and showDrafts={false}.
REPORT_SUBMISSION_DRAFT: standalone report submission draft, may upload before final submit and must confirm on submit.
```

Expected:

- No code change for pages outside this list unless they already use `AttachmentCenter` and violate the hard rule.
- Any broader event/audit/risk attachment redesign becomes a later plan.

- [ ] **Step 5.3: Stop if a backend gap is discovered**

If a page needs confirmed action attachments but backend does not support `attachmentNos` for that action, stop and report:

```text
Blocked: [page/action] needs backend attachment confirmation support. A backend change would affect [endpoint/service/table]. Awaiting approval.
```

## Task 6: Build And MySQL Verification

**Files:**
- Verify only unless tests need a focused assertion update.

- [ ] **Step 6.1: Frontend build**

Run:

```powershell
cd frontend
npm run build
```

Expected:

- Build exits with code 0.
- Vite chunk warnings are acceptable only if unchanged from existing known warning.

- [ ] **Step 6.2: Backend attachment workflow tests on MySQL**

Run from repo root with the local MySQL credentials used by this project:

```powershell
$env:SMS_DB_USERNAME='root'
$env:SMS_DB_PASSWORD='admin123'
mvn "-Dtest=AttachmentEvidenceIntegrationTests,SmsWorkflowIntegrationTests#shouldRunCoreWorkflowFromSubmitToClose" test "-Dspring.profiles.active=mysql"
```

Expected:

- Tests pass against MySQL.
- Do not cite H2 as acceptance evidence.

## Task 7: Browser Acceptance With Real Clicks

**Files:**
- Verify app behavior in browser.

- [ ] **Step 7.1: Start or reuse local backend and frontend**

Use the current local dev setup:

```powershell
cd frontend
npm run dev -- --host 0.0.0.0
```

Expected:

- Frontend available at `http://localhost:5173/#/login` unless a different dev port is already active.
- Backend uses MySQL profile.

- [ ] **Step 7.2: Report center review attachment flow**

Use `sms.admin` with password `admin123`.

Verify:

- Open `报告中心`.
- Open a `待初审` report drawer.
- There is exactly one upload-capable `初审附件` area in the active review section.
- The bottom `已提交附件` area has no upload button.
- Draft attachments do not appear in the bottom `已提交附件` area.
- Click `初审通过`; a confirmation modal appears before submit.
- Modal lists draft file names when drafts exist.
- Click `返回检查`; drawer remains open and drafts remain in the `初审附件` area.
- Click `初审通过` again and confirm; submitted attachment appears as read-only evidence or timeline evidence and no duplicate `撤回` appears.

If browser automation cannot drive the OS file picker, seed the draft through the authenticated API, then use real browser clicks for refresh, cancel, confirm, and visibility checks.

- [ ] **Step 7.3: Rectification plan/result attachment flow**

Use the matching persona for the current task stage:

- `cargo.supervisor` for plan/result submission.
- `cargo.officelead` for default approval stages.
- `sms.admin` for final verification.

Verify:

- Current action section has one upload-capable action-specific panel.
- Generic submitted attachment panel is read-only.
- Submit opens confirmation before mutation.
- Confirmation lists current action draft file names.
- Submitted attachments remain visible in later stages as read-only evidence.
- No duplicate `撤回` appears after refresh.

- [ ] **Step 7.4: DevTools red check**

Open DevTools console/network during the browser flow.

Expected:

- No new red frontend console errors caused by these changes.
- No `/api/files/.../discard` 500 from read-only submitted panels.
- No duplicate upload/withdraw calls from one user click.

## Task 8: Final Review And Commit

**Files:**
- Review changed files only.

- [ ] **Step 8.1: Review diff for scope**

Run:

```powershell
git diff -- AGENTS.md frontend/src/components/AttachmentCenter.tsx frontend/src/pages/ReportsPage.tsx frontend/src/pages/RectificationsPage.tsx
```

Expected:

- No unrelated visual redesign.
- No unsupported action text.
- No direct backend workflow semantic change.

- [ ] **Step 8.2: Commit only this attachment hard-rule work if the user asks for a commit**

Run only after verification passes and the user approves committing:

```powershell
git add AGENTS.md frontend/src/components/AttachmentCenter.tsx frontend/src/pages/ReportsPage.tsx frontend/src/pages/RectificationsPage.tsx
git commit -m "fix: enforce action-scoped attachment uploads"
```

Expected:

- Commit contains only attachment hard-rule and directly related verification/test adjustments.

## Acceptance Checklist

- `AGENTS.md` contains the attachment hard rule.
- Report Center has no duplicate upload entry for review or assignment actions.
- Report Center bottom attachment panel is read-only and hides drafts.
- Initial review submit requires confirmation and lists draft file names.
- Rectification generic attachment panel is read-only and hides drafts.
- Rectification plan/result confirmation lists draft file names.
- No submitted/read-only panel shows `撤回`.
- No action draft appears simultaneously in an action area and bottom submitted panel.
- Frontend build passes.
- MySQL attachment workflow tests pass if backend or workflow DTO behavior is touched.
- Browser acceptance uses real clicks and the five-persona baseline where applicable.


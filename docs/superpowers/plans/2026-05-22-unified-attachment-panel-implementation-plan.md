# Unified Attachment Panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the inconsistent report/rectification attachment displays with one shared SMS attachment panel and stable test contract.

**Architecture:** Add `SmsAttachmentPanel` as the only visual renderer for workflow attachments. Keep `AttachmentCenter` as the existing remote data/upload wrapper, but make it delegate all rows, empty states, upload, withdraw, refresh, and download rendering to the new panel. Replace page-level hand-written attachment rows in report and rectification drawers with the shared panel.

**Tech Stack:** React 18, TypeScript, Vite, Tailwind utility classes, existing SMS wrapper components, local MySQL-backed API for acceptance.

---

## Scope And Stop Rules

- Do not modify backend DTOs, services, workflow states, permissions, Docker, deployment, or database scripts.
- Do not add upload areas to department accept, internal assignment, plan approval, completion approval, or final verification.
- Do not change existing API calls except where needed to preserve current `AttachmentCenter` behavior.
- If implementation requires files outside the file map below, stop and ask for approval.

## File Map

- Create: `frontend/src/components/sms/SmsAttachmentPanel.tsx`
  - Owns all attachment panel visuals.
  - Defines the view model and mapping helper.
  - Exposes stable `data-testid` attributes.

- Modify: `frontend/src/components/sms/index.ts`
  - Exports `SmsAttachmentPanel` and attachment view model types.

- Modify: `frontend/src/components/AttachmentCenter.tsx`
  - Keeps existing load/upload/discard/download behavior.
  - Delegates rendering to `SmsAttachmentPanel`.

- Modify: `frontend/src/pages/RectificationsPage.tsx`
  - Replaces hand-written "流程附件总览" and "来源报告附件" rows with `SmsAttachmentPanel`.
  - Keeps upload support only for整改计划 and整改结果 through `AttachmentCenter`.

- Modify: `frontend/src/pages/ReportsPage.tsx`
  - Replaces timeline attachment free-text formatting with attachment count only.
  - Keeps draft upload support for初审 and分派 through `AttachmentCenter`.
  - Leaves "已提交附件" as `AttachmentCenter`, now rendered through the panel.

- Modify: `frontend/src/pages/ReportSubmissionPage.tsx`
  - No layout redesign. Existing `AttachmentCenter` usages automatically become unified after `AttachmentCenter` delegates rendering.

## Task 1: Build The Shared Panel

**Files:**
- Create: `frontend/src/components/sms/SmsAttachmentPanel.tsx`
- Modify: `frontend/src/components/sms/index.ts`

- [x] **Step 1: Create `SmsAttachmentPanel.tsx`**

Create a component with:

- `mode`: `actionDraft | readonlyFlow | readonlyStage`
- `scope`: stable page/action scope for tests
- `items`: normalized view items
- panel header with title/description
- compact row layout
- upload/refresh panel actions
- download/withdraw row actions
- stable test attributes:
  - `data-testid="sms-attachment-panel"`
  - `data-attachment-mode`
  - `data-attachment-scope`
  - `data-testid="sms-attachment-row"`
  - `data-file-name`
  - `data-stage-label`
  - `data-status-label`

- [x] **Step 2: Add `toSmsAttachmentViewItem` helper**

The helper accepts an `AttachmentFileSummary` plus labels:

```ts
toSmsAttachmentViewItem(item, {
  sourceLabel,
  uploadedByLabel,
  keyPrefix,
})
```

It must compute:

- file name
- source label
- stage label
- status label
- upload time
- file size
- stable key

It must never expose `actionNo`, `attachmentNo`, `fileKey`, or `evidenceKey` as rendered text.

- [x] **Step 3: Export the panel**

Update `frontend/src/components/sms/index.ts` to export:

- `SmsAttachmentPanel`
- `toSmsAttachmentViewItem`
- `type SmsAttachmentPanelMode`
- `type SmsAttachmentViewItem`

## Task 2: Refactor AttachmentCenter Rendering

**Files:**
- Modify: `frontend/src/components/AttachmentCenter.tsx`

- [x] **Step 1: Keep existing data behavior**

Do not change:

- `smsApi.listAttachments`
- `smsApi.uploadAttachment`
- `smsApi.discardAttachment`
- `smsApi.downloadAttachment`
- `draftOnly`
- `showDrafts`
- `onDraftChange`

- [x] **Step 2: Map loaded attachments to panel rows**

Use `toSmsAttachmentViewItem` for every item.

Mapping rules:

- `draftOnly` -> `mode="actionDraft"`
- `allowUpload={false}` -> `mode="readonlyStage"`
- otherwise default to `mode="readonlyStage"` unless the caller explicitly uploads current-step drafts
- `sourceLabel` should be `getAttachmentStageLabel(item.stage)`
- `uploadedByLabel` should use `uploadedByName || "-"`

- [x] **Step 3: Delegate rendering**

Remove the local card/list rendering from `AttachmentCenter`.

Render only `SmsAttachmentPanel` with:

- `onRefresh={loadAttachments}`
- `onUploadFile={handleUploadFile}`
- `onDownload={handleDownload}`
- `onDiscard={handleDiscard}`

This keeps behavior stable while making all display consistent.

## Task 3: Replace Rectification Hand-Written Attachment Rows

**Files:**
- Modify: `frontend/src/pages/RectificationsPage.tsx`

- [x] **Step 1: Replace `renderFlowAttachmentOverview` internals**

Keep `collectFlowAttachments`.

Render `SmsAttachmentPanel` with:

- `mode="readonlyFlow"`
- `scope="rectification-flow-overview"`
- `items` mapped from `collectFlowAttachments(selectedTask)`
- `sourceLabel` from each collected item `flowLabel`
- `uploadedByLabel` from `resolveAttachmentUploader(...)`

- [x] **Step 2: Replace "来源报告附件" manual rows**

Render `SmsAttachmentPanel` with:

- `mode="readonlyFlow"`
- `scope="rectification-source-report"`
- `items` from `selectedTask.sourceReportAttachments`
- no upload
- no withdraw

- [x] **Step 3: Keep action upload restrictions**

Verify no `AttachmentCenter` upload exists for:

- 部门接收
- 内部分发
- 计划审批
- 完工审批
- 安全侧处理

Only整改计划 and整改结果 may have upload via existing `AttachmentCenter`.

## Task 4: Replace Report Timeline Attachment Text

**Files:**
- Modify: `frontend/src/pages/ReportsPage.tsx`

- [x] **Step 1: Remove attachment free-text list from timeline description**

Timeline rows should not render detailed attachment rows as text.

If `item.attachments.length > 0`, timeline description may show:

```text
附件：N 个
```

Detailed attachment display remains in the report "已提交附件" panel.

- [x] **Step 2: Confirm `AttachmentCenter` covers report detail submitted attachments**

No extra report attachment panel is needed.

The existing report detail `AttachmentCenter` should now render consistently through `SmsAttachmentPanel`.

## Task 5: Verification

**Files:**
- No code changes required unless verification finds an issue in scoped files.

- [x] **Step 1: Static scan**

Run:

```powershell
rg -n "动作号|附件号|fileKey|证据键" frontend/src/pages/ReportsPage.tsx frontend/src/pages/RectificationsPage.tsx frontend/src/components/AttachmentCenter.tsx frontend/src/components/sms/SmsAttachmentPanel.tsx
```

Expected:

- No user-facing text occurrences.
- Internal variable usage is allowed only when not rendered.

- [x] **Step 2: Build**

Run:

```powershell
cd D:\sms\frontend
npm run build
```

Expected:

- Build exits 0.

- [x] **Step 3: MySQL API workflow check**

Run the existing full-flow script pattern:

- create voluntary report with submit attachment
- add review attachment
- add assignment attachment
- accept and internally assign
- submit plan attachment
- approve plan
- submit result attachment
- approve completion
- verify close

Expected final counts:

```json
{
  "sourceCount": 3,
  "feedbackCount": 2,
  "total": 5
}
```

- [x] **Step 4: Playwright visual contract check**

Open:

- `/#/reports/center`
- `/#/rectification/department`
- `/#/rectification/tasks`

Assert:

- at least one `data-testid="sms-attachment-panel"` exists in opened drawers
- rows use `data-testid="sms-attachment-row"`
- report submit/review/assign files are visible in submitted/read-only panel
- plan/result files are visible in submitted/read-only panel after submission
- no panel text contains `动作号`, `附件号`, `fileKey`, or `证据键`

## Done Definition

- `SmsAttachmentPanel` is the shared renderer.
- `AttachmentCenter` delegates display to it.
- Report and rectification pages no longer hand-write attachment row layouts.
- No unsupported upload areas were introduced.
- Build passes.
- MySQL workflow and Playwright visual contract pass.

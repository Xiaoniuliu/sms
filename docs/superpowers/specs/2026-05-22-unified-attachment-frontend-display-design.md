# Unified Attachment Frontend Display Design

## Purpose

Unify attachment display across report and rectification workflows so users can verify attachments by the same visual and data rules on every page.

Current problem:

- Report pages, rectification pages, and the attachment center render attachments in different layouts.
- Some places show attachments as cards, some as hand-written rows, and some as timeline text.
- Draft attachments and submitted attachments can appear visually similar, which makes workflow testing hard.
- Technical identifiers such as action numbers, attachment numbers, file keys, and evidence keys have appeared in user-facing UI.

This design creates one frontend attachment display contract. It does not add unsupported backend capabilities.

## Scope

Included pages:

- Report submission page
- Report center detail drawer
- Rectification task drawer
- Department handling drawer
- Safety verification drawer where existing data is available

Included attachment cases:

- Report submit attachments
- Report review attachments
- Report department assignment attachments
- Rectification plan attachments
- Rectification result attachments
- Read-only flow attachment summary

Excluded from this design:

- Adding upload support to department accept, internal assignment, plan approval, completion approval, or final verification.
- Changing backend workflow semantics.
- Changing attachment persistence or cleanup behavior.
- Replacing the full table-workbench layout.

## Product Rules

Attachment UI must follow these rules:

- Each action form has at most one upload area.
- Action upload areas show current-step drafts only.
- Read-only areas show submitted attachments only.
- A draft attachment must not appear in a submitted/read-only area.
- A submitted attachment must not show a withdraw action.
- A draft attachment may show withdraw.
- No attachment UI may show `actionNo`, `attachmentNo`, `fileKey`, `evidenceKey`, database IDs, or storage paths.
- Every attachment row must show enough human-readable data to test:
  - file name
  - source or stage
  - status
  - uploader
  - upload time
  - allowed actions

## Component Architecture

Create a single project wrapper:

```text
frontend/src/components/sms/SmsAttachmentPanel.tsx
```

`SmsAttachmentPanel` is the only visual renderer for workflow attachments.

Existing `AttachmentCenter` can remain as the data-loading and upload wrapper during the first migration, but its visual output must be delegated to `SmsAttachmentPanel`.

Business pages must not hand-write attachment rows after this migration.

## Display Modes

`SmsAttachmentPanel` supports three modes.

`actionDraft`

- Used inside a supported action form.
- Shows only draft attachments for the current action stage.
- Allows upload when the caller supplies upload handling.
- Allows withdraw for draft attachments.
- Shows a short empty state: `当前还没有待提交附件。`
- Button label: `上传附件`

`readonlyFlow`

- Used for "流程附件总览".
- Shows only submitted attachments from report and rectification flow history.
- No upload button.
- No withdraw button.
- Allows download.
- Empty state: `暂无已提交附件。`

`readonlyStage`

- Used for stage-specific submitted attachments, such as "已提交计划附件" or "已提交结果附件".
- Shows only submitted attachments for one stage.
- No upload button.
- No withdraw button.
- Allows download.
- Empty state: `暂无该阶段已提交附件。`

## Unified Row Layout

Desktop row layout:

```text
附件名称 | 来源/阶段 | 状态/上传人 | 上传时间 | 操作
```

Mobile row layout:

```text
附件名称
来源/阶段
状态 / 上传人
上传时间
操作按钮
```

The order and labels must stay consistent across all modes.

Allowed actions:

- `下载`
- `撤回` for draft attachments only
- `刷新` at panel level when data is remote-loaded
- `上传附件` only in `actionDraft`

## Attachment View Model

Pages and wrappers should map backend attachment DTOs into a UI view model before rendering.

```ts
type SmsAttachmentViewItem = {
  key: string;
  fileName: string;
  sourceLabel: string;
  stageLabel: string;
  statusLabel: string;
  uploadedByLabel: string;
  uploadedAtLabel: string;
  raw: AttachmentFileSummary;
};
```

Rules:

- `key` may use internal IDs for React identity, but it must never be displayed.
- `sourceLabel` distinguishes where the attachment came from, for example:
  - `来源报告附件`
  - `初审附件`
  - `分派责任处室附件`
  - `整改计划附件`
  - `整改结果附件`
- `uploadedByLabel` must prefer display name, then username. It must not show only a numeric user ID.

## Page Mapping

Report submission page:

- Draft upload area uses `actionDraft`.
- Submitted attachments, if shown after submit, use `readonlyStage`.

Report center detail drawer:

- Initial review upload uses `actionDraft`.
- Department assignment upload uses `actionDraft`.
- "已提交附件" uses `readonlyFlow`.
- Timeline attachments must not be rendered as free text. Timeline rows may reference attachments by count, but attachment detail must use `SmsAttachmentPanel`.

Rectification action drawer:

- "流程附件总览" uses `readonlyFlow`.
- "整改计划附件" uses `actionDraft`.
- "已提交计划附件" uses `readonlyStage`.
- "整改结果附件" uses `actionDraft`.
- "已提交结果附件" uses `readonlyStage`.
- No upload area is added to department accept, internal assignment, approval, or final verification until backend DTOs support `attachmentNos`.

Rectification detail drawer:

- "来源报告附件" should use the same `readonlyFlow` or `readonlyStage` presentation.
- Feedback history may mention that attachments exist, but actual attachment rows must use `SmsAttachmentPanel`.

## Testing Contract

Every panel instance must expose stable test identifiers.

Panel:

```text
data-testid="sms-attachment-panel"
data-attachment-mode="actionDraft|readonlyFlow|readonlyStage"
data-attachment-scope="<stable page/action scope>"
```

Rows:

```text
data-testid="sms-attachment-row"
data-file-name="<file name>"
data-stage-label="<stage label>"
data-status-label="<status label>"
```

Acceptance tests must assert:

- Draft upload appears only in the current action area.
- Draft withdraw appears only before submit.
- Submitted attachments appear in read-only panels after action submit.
- Report submit, review, assignment, plan, and result attachments remain visible after rectification closure.
- No rendered attachment panel contains:
  - `动作号`
  - `附件号`
  - `fileKey`
  - `证据键`
  - storage path text

## Migration Order

1. Build `SmsAttachmentPanel` with view model mapping helpers.
2. Refactor `AttachmentCenter` to render through `SmsAttachmentPanel`.
3. Replace hand-written attachment rows in `RectificationsPage`.
4. Replace report timeline attachment text in `ReportsPage`.
5. Replace remaining report submission attachment display.
6. Add Playwright checks for the unified panel contract.

## Risks

Risk: changing visual output may affect existing tests that look for old free-text attachment strings.

Mitigation: keep user-visible file names, stage labels, status labels, uploader labels, and timestamps stable. Update tests to use `data-testid` and labels instead of DOM shape.

Risk: `AttachmentCenter` still combines loading/upload behavior with display behavior.

Mitigation: first keep its data-loading API intact and delegate only rendering. Later it can be split into `SmsAttachmentDataSource` or hooks if needed.

Risk: backend does not support upload for every workflow action.

Mitigation: only render upload areas where existing request DTOs accept attachment numbers. Missing action-upload support stays a separate backend/API task.

## Done Definition

The migration is done when:

- All report and rectification attachment areas render through `SmsAttachmentPanel`.
- Business pages no longer hand-write attachment row layouts.
- `AttachmentCenter` no longer defines its own card/list visual structure.
- Browser tests can verify attachment state by stable test IDs.
- The full MySQL workflow still proves five submitted attachments remain visible through closure:
  - report submit attachment
  - report review attachment
  - report assignment attachment
  - rectification plan attachment
  - rectification result attachment


# SMS Frontend Agent Rules

These rules are mandatory for all agents working on the frontend of this repository.

## 1. Product Boundary

This project is an aviation cargo SMS enterprise operations system. Frontend work must support real business processing, tracking, and review. It is not a marketing site, dashboard showcase, or card-based product demo.

Hard rules:

- Do not add frontend features that are not supported by existing backend endpoints or project documents.
- Do not invent workflow stages, buttons, pages, shortcuts, or future-module entries.
- Do not change backend workflow semantics from the frontend.
- Do not use roles as visible page perspectives, such as "处室负责人视角" or "信息管理员视角".
- Preserve the current nine business click roles as the frontend validation baseline. In this phase `cargo.supervisor` intentionally covers two business roles, so acceptance must record nine business roles across at least eight login identities:
  - `cargo.supervisor`: 报告提交人
  - `sms.admin`: 信息管理员
  - `cargo.contact`: 系统接口人
  - `cargo.supervisor`: 普通责任人
  - `cargo.officelead`: 处室负责人
  - `safety.officelead`: 安全处室负责人
  - `cargo.manager`: 系统负责人
  - `safety.contact`: 安全系统接口人
  - `safety.auditor`: 安全审计员

## 2. Rectification Flow Baseline

The default rectification approval chain is:

```text
系统接口人接收
系统接口人判断是否本系统责任问题
系统接口人内部分派责任人
普通责任人提交整改计划
处室负责人审批整改计划
安全处室负责人审批整改计划
普通责任人整改实施
普通责任人提交整改结果
处室负责人审批完工结果
系统接口人判断
系统负责人审批
安全系统接口人分发指派安全审计员
安全审计员再认证
处室负责人审批
系统负责人关闭审批
关闭归档
```

Return and rejection rules:

```text
非本系统责任 -> 回到信息管理员责任重新分发节点
处室负责人计划审批驳回 -> 普通责任人提交整改计划
安全处室负责人计划审批驳回 -> 普通责任人提交整改计划
处室负责人完工审批驳回 -> 普通责任人整改实施
系统接口人判断不通过 -> 处室负责人审批完工结果
系统负责人审批驳回 -> 普通责任人整改实施
安全审计员再认证驳回 -> 系统接口人判断
再认证后处室负责人审批驳回 -> 安全审计员再认证
系统负责人关闭审批驳回 -> 安全审计员再认证
```

Therefore:

- `cargo.officelead` is the default approval persona for plan approval and completion approval.
- `cargo.manager` is the system owner persona for system owner approval and system owner close approval; it must not replace the default office-leader plan or completion approval nodes.
- `safety.contact` only distributes and assigns the safety auditor; it must not make the recertification decision.
- `safety.auditor` performs recertification; passing recertification must continue to office-leader approval and system-owner close approval, not close the task directly.
- Frontend text, tests, empty states, and examples must not imply that system owner approval is the default plan or completion approval path.

## 3. Database Baseline

All backend development, frontend-backend integration, workflow verification, and acceptance checks must use the real MySQL database profile.

Hard rules:

- Do not use H2 as a valid development, debugging, regression, or acceptance baseline.
- Do not claim a backend or workflow issue is fixed based only on H2, mock database, or in-memory test results.
- Any schema change must include the real MySQL migration/update path and must be verified against the local MySQL database.
- Workflow closure checks must run against MySQL with the nine business click roles listed above.
- If a test suite still uses H2 for isolated unit speed, treat it only as a supplemental signal; it cannot replace MySQL verification.

## 4. Display Data Rules

Business pages and workflow records must show human-readable business data, not internal database identifiers.

Hard rules:

- Do not display `sys_user.id`, organization primary keys, database row IDs, or other internal technical IDs as user-facing names.
- User-facing people fields must prefer `displayName`; if needed, show `displayName / username`, but never show only the numeric user ID.
- Workflow timelines, approval records, feedback records, assignment records, and detail fields must display operator, submitter, assignee, approver, verifier, department contact, and similar people fields by name.
- Backend DTOs used by frontend pages must provide readable name fields such as `operatorName`, `submittedByName`, `assigneeName`, `departmentContactName`, `departmentApproverName`, or `verificationAssigneeName` whenever they expose the corresponding ID.
- Frontend code may keep ID fields for permission checks, routing, mutation payloads, and stable keys, but visual rendering must use the readable name field first and only fall back to ID when legacy data is genuinely missing.
- If a page has to fall back to an ID, treat it as a data/API gap and add a follow-up fix or test; do not consider the page visually accepted.

## 5. Attachment Flow Rules

Workflow attachments must follow "action upload, read-only detail display".

Hard rules:

- Each workflow action form may have at most one upload entry.
- Action upload entries are current-step drafts only and use action-specific labels such as 初审附件, 分派附件, 整改计划附件, 整改结果附件, 审批附件, 验证附件.
- Files uploaded before action submit are 未提交附件 (DRAFT).
- Before submitting any action that includes an attachment draft area, show a confirmation modal listing action name, draft count, and draft file names.
- After submit succeeds, files become submitted evidence attached to that workflow action and no longer show draft withdrawal.
- Detail/history/source/summary attachment panels are read-only and only display submitted attachments.
- A DRAFT attachment must never appear in both current action area and read-only submitted area.
- If drawer closes without submit, draft may remain in action area until withdrawn or cleanup.
- Do not add a generic upload button to the bottom of workflow detail drawers.

## 6. Semi Design Usage

Semi Design may be introduced as the component foundation for enterprise frontend work surfaces. Use Semi selectively through project-level wrappers.

Allowed Semi component categories:

- `Table`: ledgers, task benches, todo lists, user lists, role lists, configuration lists
- `Form`: long forms, submission forms, approval forms
- `Input`, `Select`, `DatePicker`, `TimePicker`: standardized field controls
- `Button`: primary, secondary, ghost, danger actions
- `Tag`, `Badge`: status, stage, priority, source type
- `Tabs`: same-page status or mode grouping
- `SideSheet` / `Drawer`: row detail, short handling flows, approval actions
- `Modal`: short confirmation only
- `Toast` / `Notification`: success, failure, API errors
- `Tree`: company structure and organization selection
- `Descriptions`: compact detail fields
- `Timeline`: processing, approval, feedback history
- `Pagination`: all long list paging

Do not use Semi or custom cards to recreate card-wall pages.

Hard rules:

- Business pages must not import Semi components directly once a project wrapper exists.
- Pages should use wrappers under `frontend/src/components/sms/`.
- Semi should be hidden behind project wrappers so visual and interaction rules stay consistent.
- Existing local UI components can remain during migration, but new table-workbench work must prefer the wrapper layer.

## 7. Required SMS Wrapper Layer

Introduce and reuse project wrappers before migrating pages broadly:

```text
frontend/src/components/sms/
  SmsPageHeader
  SmsFilterBar
  SmsTableToolbar
  SmsDataTable
  SmsStatusTag
  SmsStageTag
  SmsActionDrawer
  SmsConfirmModal
  SmsDetailSection
  SmsFieldGrid
  SmsTimeline
  SmsAttachmentTable
  SmsFormSection
  SmsSubmitRail
```

Wrappers must encode project rules:

- compact enterprise spacing
- table-first layout
- consistent button hierarchy
- consistent date and date-time display
- consistent drawer open/close behavior
- consistent status/stage tag language

## 8. Page Layout Rules

List pages must follow this structure:

```text
page title
filters
toolbar
full-width table
pagination
detail/handling drawer
```

Detail pages must follow this structure:

```text
page title
continuous detail body
right-side current action area
attachments table
approval/processing timeline
```

Long form pages must follow this structure:

```text
page title
grouped form
attachments
submit summary
submit rail or fixed action bar
```

Do not:

- place a persistent detail card below a list page
- put cards inside cards
- use a card for every section of a detail page
- add decorative explanation blocks to fill space
- use large gradient or hero sections inside authenticated pages

## 9. Interaction Rules

List pages:

- Single-clicking a row highlights/selects it only.
- `查看` opens the right drawer.
- `处理` opens the right handling drawer.
- Full detail pages are only for complex objects that need complete tracking.
- Closing a drawer must preserve filters, sorting, pagination, and row selection.

Drawers:

- Use for detail preview, assignment, approval, rejection, verification, and short comments.
- Must close by `X`, `Esc`, and overlay click unless a submitted mutation is in progress.
- Must use a fixed footer action area.
- Must refresh only the affected list/object after successful submit.
- Must not carry long forms.

Modals:

- Use only for short confirmation, destructive confirmation, or brief reason entry.
- Do not use modals for long approval forms or multi-section forms.

Standalone pages:

- Use for mandatory report, full object details, complex risk assessment, audit execution, and other long workflows already supported by backend/docs.

## 10. First Migration Samples

The first table-workbench migration must use these sample pages:

- 首页工作台
- 整改任务台
- 部门处理台

Already acceptable baseline pages:

- 报告中心
- 强制报告

Safety verification cannot be signed off visually until real verification-stage data exists.

## 11. Figma Reference

Use the Figma file `SMS Frontend Kraken Layout Spec` as a reference, not as a source of new functionality.

Reference nodes:

- `1:2` / `01 Kraken Enterprise Spec`: style direction and page work-surface principles
- `3:2` / `02 SMS Real Pages`: real SMS page samples
- `14:2` / `03 Interaction Patterns`: drawer, controls, filter bar, and dense form patterns

Only reuse what maps to existing frontend/backend functionality.

## 12. Refactor Stop Rules

These rules prevent agents from drawing new UI on top of the old card-style frontend.

When a page is selected for table-workbench migration, the migration must replace the old page structure instead of wrapping it with new visual styling.

Hard stop rules:

- Do not keep `Card` / card-list layouts as the main structure of a migrated list page.
- Do not put a new table inside an old large rounded card just to make the page look changed.
- Do not keep a persistent detail panel below a list page after the page has been migrated.
- Do not create new page-level surfaces with `rounded-2xl`, `rounded-[1.5rem]`, `rounded-[2rem]`, large shadows, gradient backgrounds, or decorative empty-state blocks.
- Do not add new page-level usage of `WorkSection` as a replacement for the old card surface.
- Do not hand-write new `<select>`, date, drawer, table, status tag, or toolbar patterns inside a migrated page once the matching SMS wrapper exists.
- Do not import Semi Design components directly from business pages after wrappers are available; update or create the wrapper instead.
- Do not preserve old role-perspective text such as "信息管理员视角", "处室负责人视角", or similar wording.
- Do not add actions that are not supported by backend endpoints and project documents.

Allowed temporary compatibility:

- A non-migrated page may keep its old local UI until its migration batch starts.
- A migrated page may keep existing API calls, state names, tests, and route names.
- A migrated page may keep small inline layout utilities only when they do not define reusable visual patterns.

Before a migrated page is considered done:

- It must use the table-first page structure defined above.
- It must remove old card-wall or card-list structure from the migrated work area.
- It must use project wrappers for table, filter, toolbar, status, drawer, and confirmation behavior where wrappers exist.
- It must pass build and browser smoke verification for the migrated route.
- It must not introduce unsupported workflow, role, or field text.

# Frontend Refactor Problem Matrix and Hard Gates

## 1. Purpose

This document records the current frontend problems before the Semi table-workbench refactor starts.

The goal is to prevent the refactor from becoming another visual layer painted on top of the old card-style frontend. The migration must replace page structure, component contracts, and interaction patterns where a page is selected for refactor.

## 2. Current Problem Summary

The current frontend has five levels of problems.

### 2.1 Component Foundation Problems

- Semi Design is not installed yet.
- The SMS wrapper layer is not built yet.
- `frontend/src/components/sms/work-surface.tsx` is still a card-like surface helper, not the target enterprise component layer.
- Date/time, select, drawer, table, status tag, filter bar, toolbar, and confirmation behavior are still scattered across pages.
- Business pages still depend on local `Card`, custom `Sheet`, manual `<select>`, and handcrafted rounded containers.

Impact:

- Every page can drift visually and behaviorally.
- New UI can easily be added on top of old UI instead of replacing it.
- Button hierarchy, drawer behavior, date/time controls, and status labels will remain inconsistent.

### 2.2 Page Structure Problems

The current page structure still leans toward card walls, split cards, and below-list detail panels.

Observed patterns:

- 首页工作台 still uses card-based home components.
- 整改任务台 and 部门处理台 still use card/list rows and a persistent below-list detail area.
- 风险、审核、事件、经验反馈、组织、用户、配置 pages still mostly use card/list layouts rather than table-first work surfaces.
- Settings-related pages are too large and mix many responsibilities in a single file.

Impact:

- The UI remains difficult to scan for high-frequency enterprise work.
- The user cannot quickly compare tasks, statuses, owners, due dates, and actions.
- The layout cannot scale to larger datasets or future workflow volume.

### 2.3 Business Consistency Problems

The frontend must avoid presenting role or workflow text that conflicts with backend and documents.

Confirmed current baseline:

- Integration personas and business click roles:
  - `cargo.supervisor`: 报告提交人
  - `sms.admin`: 信息管理员
  - `cargo.contact`: 系统接口人
  - `cargo.supervisor`: 普通责任人
  - `cargo.officelead`: 处室负责人
  - `safety.officelead`: 安全处室负责人
  - `cargo.manager`: 系统负责人
  - `safety.contact`: 安全系统接口人
  - `safety.auditor`: 安全审计员
- Default rectification chain:
  - 系统接口人接收并判断是否本系统责任
  - 系统接口人内部分派责任人
  - 普通责任人提交整改计划
  - 处室负责人审批整改计划
  - 安全处室负责人审批整改计划
  - 普通责任人提交整改结果
  - 处室负责人审批完工结果
  - 系统接口人判断
  - 系统负责人审批
  - 安全系统接口人分发安全审计员
  - 安全审计员再认证
  - 处室负责人关闭前审批
  - 系统负责人关闭审批

Impact:

- Frontend text must not imply that 系统负责人 replaces the default 处室负责人 plan/completion approval nodes.
- Frontend pages must not show role-perspective labels as user-facing page modes.
- Empty states and test data must not teach the wrong workflow.

### 2.4 Shell and Theme Problems

The authenticated application shell still carries the old card-style visual language.

Observed patterns:

- Left navigation uses large rounded card-like module blocks.
- Global page background still uses decorative purple gradients.
- Large radii and shadows are part of the current default surface language.

Impact:

- Even after page bodies are migrated, the product can still feel like the old card-style frontend.
- Global shell changes affect every route, so they must be made after the first migrated page pattern is proven.

### 2.5 Data Loading Problems

Past F12 errors show that some frontend flows can request data before the current account is allowed or before the user action requires it.

Target rule:

- List pages load only the minimum data required for the visible table.
- Detail, attachment, candidate, history, and transition-specific data load only after the matching drawer or detail view is opened.
- Optional data must not be eagerly loaded if it can cause unauthorized or irrelevant API errors.

Impact:

- This rule reduces red console/network errors.
- This rule keeps page transitions lighter.
- This rule keeps permission behavior closer to backend workflow boundaries.

## 3. Hard Refactor Gates

These gates apply to any page selected for migration.

### Gate A: Do Not Paint Over Old Structure

A migrated page must replace the old work area structure. It is not acceptable to:

- put a new table inside an old `Card`
- keep old card rows and add a table-like header above them
- keep a below-list persistent detail card
- keep old decorative summary blocks as the main page structure
- keep old rounded page containers and only adjust colors

### Gate B: Table-First Means Table-First

Migrated list pages must follow:

```text
Page title
Filter bar
Toolbar
Full-width table
Pagination
Detail / handling drawer
```

Required list fields should be selected from real DTO/API data only:

- business number
- title or subject
- source
- current stage
- status
- responsible object
- current processing account
- due time
- updated time
- operation

If a field is not available from existing DTO/API, do not invent it.

### Gate C: Wrappers Before Page-Specific Styling

New or migrated business pages should not hand-write reusable UI patterns.

Use or create wrappers under `frontend/src/components/sms/`:

- `SmsPageHeader`
- `SmsFilterBar`
- `SmsTableToolbar`
- `SmsDataTable`
- `SmsStatusTag`
- `SmsStageTag`
- `SmsActionDrawer`
- `SmsConfirmModal`
- `SmsDetailSection`
- `SmsFieldGrid`
- `SmsTimeline`
- `SmsAttachmentTable`
- `SmsFormSection`
- `SmsSubmitRail`

If a needed wrapper is missing, create or extend the wrapper first.

### Gate D: Semi Is Hidden Behind SMS Wrappers

After Semi Design is introduced:

- Business pages must not import Semi components directly when an SMS wrapper exists.
- Semi tables, forms, drawers, modals, date controls, selects, tags, and pagination should be reached through SMS wrappers.
- Existing local UI components can remain only on pages not yet selected for migration.

### Gate E: Interaction Contract

List page interaction must be stable:

- Single-click row: select/highlight only.
- `查看`: open detail drawer.
- `处理`: open handling drawer.
- Drawer close: `X`, `Esc`, and overlay.
- Drawer close must preserve filters, sorting, pagination, and selected row.
- Long workflows stay on standalone pages.
- Short assignment, approval, rejection, verification, and comments use drawers.
- Short destructive or final confirmations use modals.

### Gate F: Visual Contract

Migrated enterprise pages must avoid:

- card walls
- cards inside cards
- large rounded page containers
- page-level shadows as main layout
- decorative gradients inside authenticated work pages
- decorative explanation blocks that do not support work
- low-density empty space that pushes operational data below the fold

Allowed:

- compact status strips
- table surfaces
- split views for organization/config pages
- drawers for row detail and short actions
- fixed action rail for full detail or long form pages

### Gate G: Shell and Theme Closure

AppShell and global theme changes are required, but they must be sequenced correctly.

Rules:

- Do not start the refactor by rewriting `AppShell`.
- Do not let migrated pages keep depending on the old card-like shell as the final product frame.
- Refactor `AppShell` after P0 pages prove the target table-workbench pattern.
- Replace large rounded navigation cards with compact enterprise navigation groups.
- Keep route authorization, collapsed-state behavior, current user display, and logout behavior stable.
- Remove decorative authenticated-page gradients after the page/body pattern is stable.
- Brand color should remain an accent, not the dominant page atmosphere.

### Gate H: Persona Verification

Every migrated batch must be checked with the 9 business click roles. This release uses 8 login identities because `cargo.supervisor` is both 报告提交人 and 普通责任人:

- `cargo.supervisor`: 报告提交人
- `sms.admin`: 信息管理员
- `cargo.contact`: 系统接口人
- `cargo.supervisor`: 普通责任人
- `cargo.officelead`: 处室负责人
- `safety.officelead`: 安全处室负责人
- `cargo.manager`: 系统负责人
- `safety.contact`: 安全系统接口人
- `safety.auditor`: 安全审计员

Verification must confirm:

- menu visibility is appropriate
- list data loads without red console/network errors
- row detail/handling drawers do not request unauthorized data eagerly
- available actions match current backend transitions
- frontend wording does not describe a role as a page perspective

## 4. Current Page Problem Matrix

| Area | Current Problem | Target Direction | Priority |
| --- | --- | --- | --- |
| 首页工作台 | Still card-based through home components | Summary strip + todo/report tables + real quick actions only | P0 |
| 整改任务台 | Card/list rows and below-list detail panel | Full-width task table + action drawer | P0 |
| 部门处理台 | Same RectificationsPage structure issue | Full-width department task table + assignment/approval drawer | P0 |
| 安全侧处理 | Need safety-side data for visual signoff | Validate safety office approval, safety contact assignment, auditor certification and closing approvals with real data | P1 |
| 报告中心 | Already closer to table/drawer model | Align to wrappers without changing business fields | P1 |
| 强制报告 | Long form is directionally acceptable | Align controls and submit rail to wrappers | P1 |
| 风险台账 | Still card/list style | Table-first risk ledger + detail drawer/page | P2 |
| 审核问题/复核 | Card/detail split and manual controls | Table-first findings + drawer/standalone execution where needed | P2 |
| 事件调查 | Card/list and form-heavy mixed page | Ledger table + standalone investigation workflow | P2 |
| 经验反馈 | Card/list style | Feedback table + publish/archive drawer where supported | P2 |
| 用户管理 | Card rows and inline form | User table + create/edit drawer | P3 |
| 公司结构 | Not yet a standard split view | Organization tree/list + right detail/table | P3 |
| 系统配置 | Very large mixed file and many cards | Split by config domain; table-first management | P3 |
| AppShell / 左侧菜单 | Large rounded card-like module groups | Compact enterprise sidebar after P0 pattern is stable | P4 |
| 全局主题 | Decorative gradient background and old radius/shadow language | Neutral work background; brand as accent | P4 |

## 5. First Refactor Boundary

The first code batch should only establish the pattern and prove it on three pages:

- 首页工作台
- 整改任务台
- 部门处理台

Do not start with:

- Settings mega-page
- all risk/audit pages at once
- safety verification visual signoff without valid verification-stage data
- direct whole-app Semi conversion
- AppShell/global theme rewrite before P0 page structure is proven

## 6. Acceptance Criteria for Migrated Pages

A migrated page is accepted only when:

- It no longer uses card-wall or card-list structure in the migrated work area.
- It uses table-first list layout where the page is a ledger/task page.
- It uses drawer or modal behavior according to the interaction contract.
- It does not introduce unsupported fields, buttons, roles, or workflow states.
- It keeps existing route and API semantics unless separately approved.
- It builds successfully.
- Browser smoke testing shows no red console errors on the migrated route.
- Network errors are not caused by eager loading unauthorized data.
- The page remains usable with all five integration personas where applicable.
- It follows the shared data-loading rule: list first, detail/drawer data on demand.

## 7. Practical Review Checklist

Before implementing or reviewing a migrated page, check:

- Does this page still import `Card` for its main structure?
- Does this page still use `rounded-2xl`, `rounded-[1.5rem]`, or large shadows for the primary work area?
- Does this page still hand-write `<select>` or date/time controls that should be wrapper-controlled?
- Does this page still show detail below the list?
- Does this page show role-perspective wording to the user?
- Does this page add fields not present in the DTO/API?
- Does the page make unauthorized API calls before the user action requires them?
- Does row click preserve context and avoid full page refresh?
- Has the page been checked with all relevant fixed personas?
- If this is a shell/theme change, have P0 page patterns already stabilized?

If any answer is yes, the migration is not finished.

## 8. Figma Reuse Boundary

The existing Figma file is useful, but it must not be treated as a source of product scope.

Use:

- Node `14:2` for drawer, filter bar, button hierarchy, date/time control, and dense form interaction rules.
- Node `1:2` for global visual direction only.
- Node `3:2` for page structure references where the page maps to existing backend and documents.

Do not use:

- Figma-only buttons that do not map to existing backend transitions.
- Figma-only fields that are not present in current DTO/API data.
- Figma-only future modules as visible current functionality.
- Figma role labels as user-facing page modes.

Conflict rule:

- If Figma conflicts with backend code or project documents, backend code and project documents win.

## 9. Build Web Apps Skill Boundary

The Build Web Apps plugin is useful for quality control, but it must not take over product direction.

Use:

- `build-web-apps:react-best-practices` for React wrapper design, page refactor boundaries, render stability, and data-loading review.
- `build-web-apps:frontend-testing-debugging` for rendered route validation, browser console checks, network error checks, screenshots, and interaction proof.

Do not use:

- `build-web-apps:frontend-app-builder` as the primary workflow for this refactor.
- Image-generated concepts as a replacement for the existing backend/docs/Figma/Semi/Kraken constraints.
- New visual concepts that add unsupported pages, fields, actions, metrics, modules, or role perspectives.

This project is an existing enterprise workflow system, not a greenfield landing page or visual concept build.

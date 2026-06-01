# Phase 1/2 Flow Logic Sync Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Repair the current phase 1 and phase 2 frontend-backend mismatches for findings 1-7, using the new official flow diagrams and the current five active demo personas as the only supported review baseline.

**Architecture:** Keep the existing route and module structure, but centralize flow visibility and action rules around backend status, current assignee, and permission metadata. Fix contract mismatches in controllers, frontend DTO usage, and test harnesses before doing any UI restyle work. Treat the current five active personas as the only supported interaction matrix for this phase: `sms.admin`, `cargo.contact`, `cargo.supervisor`, `cargo.officelead`, `cargo.manager`.

**Tech Stack:** Spring Boot, React, TypeScript, Vite, Playwright, real local MySQL data, markdown docs under `docs/`.

**Database hard rule:** H2 is not a valid development, debugging, regression, or acceptance baseline for this project. All workflow closure verification must run against the real MySQL profile.

---

## File Map

### Backend

- Modify: `D:\sms\src\main\java\com\cargoair\sms\rectification\api\RectificationController.java`
  - Fix closed-task visibility and safety verification read rules.
- Modify: `D:\sms\src\main\java\com\cargoair\sms\report\api\ReportController.java`
  - Tighten request comments and role wording if frontend contract changes are needed.
- Modify: `D:\sms\src\main\java\com\cargoair\sms\report\application\command\ReportAssignmentService.java`
  - Clarify assigned office vs department semantics if validation and returned messages need to be made explicit.
- Modify: `D:\sms\src\main\java\com\cargoair\sms\rectification\application\command\RectificationAcceptService.java`
  - Keep office-leader / department-leader approver derivation explicit and testable.

### Frontend flow logic

- Modify: `D:\sms\frontend\src\lib\workflow-todos.ts`
  - Make report / rectification todo derivation share one rule source.
- Modify: `D:\sms\frontend\src\pages\ReportsPage.tsx`
  - Remove local flow-rule drift and align assignment wording with office-level routing.
- Modify: `D:\sms\frontend\src\pages\RectificationsPage.tsx`
  - Align mode filtering and action visibility with the same shared rule source.
- Modify: `D:\sms\frontend\src\components\AppShell.tsx`
  - Fix fail-open permission behavior and mobile section rendering.
- Modify: `D:\sms\frontend\src\pages\DashboardPage.tsx`
  - Reduce duplicated home routing logic and use shared view metadata.
- Modify: `D:\sms\frontend\src\lib\sms-access.ts`
  - Re-scope `flow-showcase` permission and make active-persona assumptions explicit.

### Flow tests / scripts

- Modify: `D:\sms\frontend\scripts\phase1-core-report-flow.mjs`
- Modify: `D:\sms\frontend\scripts\event-investigation-report.mjs`
- Modify: `D:\sms\frontend\scripts\feedback-publish.mjs`
- Modify: `D:\sms\frontend\scripts\playwright-full-audit.mjs`
  - Update password, frontend URL, office approver assumptions, and event timeline payload names.

### Docs

- Modify: `D:\sms\docs\superpowers\specs\2026-05-13-frontend-backend-doc-alignment.md`
- Modify: `D:\sms\docs\superpowers\specs\2026-05-13-frontend-enterprise-restyle-design.md`
  - State that the current active frontend/login review scope only supports five demo personas.

### Tests

- Add or modify backend tests near:
  - `D:\sms\src\test\java\com\cargoair\sms\...`
- Add or modify frontend smoke/audit scripts under:
  - `D:\sms\frontend\scripts\...`

---

### Task 1: Lock the current active persona baseline

**Files:**
- Modify: `D:\sms\docs\superpowers\specs\2026-05-13-frontend-backend-doc-alignment.md`
- Modify: `D:\sms\docs\superpowers\specs\2026-05-13-frontend-enterprise-restyle-design.md`

- [ ] **Step 1: Write down the current review baseline**

Document this exact scope:

- Active login and frontend review personas are only:
  - `sms.admin`
  - `cargo.contact`
  - `cargo.supervisor`
  - `cargo.officelead`
  - `cargo.manager`
- Other backend roles may remain in data and permission design, but are not current UX baselines for manual or automated frontend review.
- Report and event flow approvals must be validated against these five personas only.

- [ ] **Step 2: Add an explicit note to the alignment spec**

Add a section near the top:

```md
## 当前联调角色口径

当前前端、登录页、Playwright 流程回归和页面验收，统一按 9 个业务点击角色记录；本期 `cargo.supervisor` 固定兼任“报告提交人”和“普通责任人”，因此至少覆盖 8 个登录身份：

- `cargo.supervisor`：报告提交人
- `sms.admin`：信息管理员
- `cargo.contact`：系统接口人
- `cargo.supervisor`：普通责任人
- `cargo.officelead`：处室负责人
- `safety.officelead`：安全处室负责人
- `cargo.manager`：系统负责人
- `safety.contact`：安全系统接口人
- `safety.auditor`：安全审计员

说明：

- 后端仍可保留更多角色、岗位和权限配置，便于未来扩展。
- 本轮前后端对齐、页面行为校验、自动化脚本和展示口径，必须按 9 个业务点击角色收口。
- `cargo.supervisor` 的报告提交人动作和普通责任人动作需要分别记录。
```

- [ ] **Step 3: Add the same operating constraint to the enterprise restyle spec**

Add a section that says:

```md
## 当前角色展示边界

本轮企业级改造围绕 9 个业务点击角色展开，不以角色全量配置页作为页面设计基线：

- 报告提交人
- 信息管理员
- 系统接口人
- 普通责任人
- 处室负责人
- 安全处室负责人
- 系统负责人
- 安全系统接口人
- 安全审计员

角色权限页可以继续显示现存角色数据，但交互设计、流程入口、登录演示、首页待办与按钮显隐，必须优先服务这 9 个业务点击角色。
```

- [ ] **Step 4: Verify docs changed cleanly**

Run:

```powershell
Get-Content 'D:\sms\docs\superpowers\specs\2026-05-13-frontend-backend-doc-alignment.md' -TotalCount 80
Get-Content 'D:\sms\docs\superpowers\specs\2026-05-13-frontend-enterprise-restyle-design.md' -TotalCount 80
```

Expected:

- New 9-role business-click baseline appears near the top of both docs.

---

### Task 2: Fix closed rectification detail visibility for safety admins

**Files:**
- Modify: `D:\sms\src\main\java\com\cargoair\sms\rectification\api\RectificationController.java`
- Test: `D:\sms\src\test\java\com\cargoair\sms\...`

- [ ] **Step 1: Add or update a backend test for closed-task visibility**

Test requirement:

- A task that has already passed verification and moved to `CLOSED`
- still remains readable by the safety verification actor that verified it
- and by the safety admin demo persona currently used for review

- [ ] **Step 2: Run the test to confirm current failure**

Run a focused Maven test command for the rectification visibility scenario.

Expected:

- The test fails with `403` or access denial under the current controller rule.

- [ ] **Step 3: Make the minimal controller fix**

Update `canReadRow(...)` logic in [RectificationController.java](/D:/sms/src/main/java/com/cargoair/sms/rectification/api/RectificationController.java) so that:

- `SAFETY_VERIFICATION_VIEW` can still read:
  - `PENDING_VERIFICATION`
  - `CLOSED` if the same verification actor is the assigned verifier
- do not broaden read access for unrelated users

- [ ] **Step 4: Re-run the targeted backend test**

Expected:

- The new visibility test passes.

- [ ] **Step 5: Smoke-check by API**

Verify with a real flow-generated task:

- `sms.admin` can still read the closed rectification detail after verification
- unrelated users still cannot

---

### Task 3: Consolidate report and rectification action rules

**Files:**
- Modify: `D:\sms\frontend\src\lib\workflow-todos.ts`
- Modify: `D:\sms\frontend\src\pages\ReportsPage.tsx`
- Modify: `D:\sms\frontend\src\pages\RectificationsPage.tsx`
- Test: `D:\sms\frontend\scripts\phase1-core-report-flow.mjs`

- [ ] **Step 1: Inventory the current rule duplication in code comments or local notes**

Capture the duplicated logic currently spread across:

- [workflow-todos.ts](/D:/sms/frontend/src/lib/workflow-todos.ts)
- [ReportsPage.tsx](/D:/sms/frontend/src/pages/ReportsPage.tsx)
- [RectificationsPage.tsx](/D:/sms/frontend/src/pages/RectificationsPage.tsx)

Specifically identify:

- report actionable rows
- report hint labels
- rectification mode inclusion
- detail action button visibility

- [ ] **Step 2: Add a shared helper layer**

Create or refactor toward shared helpers in `workflow-todos.ts` or a nearby `flow-visibility` helper module that answer:

- can current user act on report row
- can current user view report progress as department contact
- can current user act on rectification row
- which action hint label to show

- [ ] **Step 3: Replace report page local branching with shared helpers**

Update `ReportsPage.tsx` so these use the shared rules:

- actionable sorting
- hint badge copy
- `canReview`
- `canAssign`
- related-record scope decisions where applicable

- [ ] **Step 4: Replace rectification page local branching with shared helpers**

Update `RectificationsPage.tsx` so mode filtering and button visibility use the same status/actor model as todos.

- [ ] **Step 5: Verify phase 1 page behavior**

Manual expectations for the five personas:

- `sms.admin` sees review / assign stages
- `cargo.contact` sees accept / internal assign stages
- `cargo.supervisor` sees plan / result stages
- `cargo.officelead` sees plan approval / completion approval on the default rectification path
- `cargo.manager` only sees approval when the assignee is also the office-level approver and the flow is escalated upward

---

### Task 4: Align report assignment semantics with office-level routing

**Files:**
- Modify: `D:\sms\frontend\src\pages\ReportsPage.tsx`
- Modify: `D:\sms\src\main\java\com\cargoair\sms\report\application\command\ReportAssignmentService.java`
- Test: `D:\sms\frontend\scripts\phase1-core-report-flow.mjs`

- [ ] **Step 1: Preserve the current backend rule explicitly**

Current backend behavior:

- `assignedOrgCode` is effectively validated against the contact user's actual org
- in the current demo data, the working path is office-level assignment like `CARGO-HANDLING-OPS`

Do not silently loosen this rule.

- [ ] **Step 2: Update frontend wording and selection logic**

In `ReportsPage.tsx`:

- label the selector as `责任处室`
- keep candidate filtering tied to selected office
- remove any copy implying the approver is entered manually
- make it explicit that the approver is auto-derived from office/dept structure

- [ ] **Step 3: Improve backend validation message if needed**

If the current exception text is too vague, refine it so the UI or logs clearly say:

- the contact user must belong to the selected office

- [ ] **Step 4: Re-run the happy-path assignment step**

Expected:

- selecting `CARGO-HANDLING-OPS` and `cargo.contact`
- succeeds without a 400

---

### Task 5: Fix automation scripts to match the current environment and approver rules

**Files:**
- Modify: `D:\sms\frontend\scripts\phase1-core-report-flow.mjs`
- Modify: `D:\sms\frontend\scripts\event-investigation-report.mjs`
- Modify: `D:\sms\frontend\scripts\feedback-publish.mjs`
- Modify: `D:\sms\frontend\scripts\playwright-full-audit.mjs`

- [ ] **Step 1: Update hardcoded environment values**

Replace stale values:

- frontend URL `http://localhost:5173` -> current active local frontend URL variable strategy
- default password `Sms@123456` -> `admin123`

Prefer one shared constant pattern per script.

- [ ] **Step 2: Update the phase 1 script approver path**

In `phase1-core-report-flow.mjs`:

- keep internal assignment to `cargo.supervisor`
- use `cargo.officelead / 10005` for plan approval and completion approval
- keep `sms.admin / 10001` for final verification

- [ ] **Step 3: Update the event investigation script payloads**

Fix request field names to current backend contract:

- `timelineStage`
- `timelineDescription`
- `causeCategory`
- `causeDescription`
- `correctiveProposal`

Also update approval actor assumptions:

- `cargo.officelead / 10005` for office-level approvals

- [ ] **Step 4: Update the feedback script to the same auth and approver baseline**

Keep feedback editor/reviewer flow inside the current five persona matrix.

- [ ] **Step 5: Re-run two representative scripts**

Run:

```powershell
& 'D:\nodejs\npm.cmd' --prefix frontend run audit:phase1:core
node D:\sms\frontend\scripts\event-investigation-report.mjs
```

Expected:

- both pass against `admin123`
- no hardcoded `5173` dependency remains for the local review baseline

---

### Task 6: Fix AppShell permission behavior and mobile bottom navigation

**Files:**
- Modify: `D:\sms\frontend\src\components\AppShell.tsx`
- Modify: `D:\sms\frontend\src\lib\sms-access.ts`

- [ ] **Step 1: Change permission filtering to fail-closed**

Update `visibleMenuSections` logic so:

- empty permission set means show no protected sections
- do not render the whole menu before user permissions are known

- [ ] **Step 2: Keep the current login/loading UX readable**

If needed:

- show skeletons or a neutral loading state
- but do not leak full navigation structure while permission state is unresolved

- [ ] **Step 3: Replace fixed mobile grid column count**

Current issue:

- [AppShell.tsx](/D:/sms/frontend/src/components/AppShell.tsx:295) is hardcoded to `grid-cols-5`

Refactor to:

- horizontally scrollable section rail, or
- dynamic grid sizing based on section count

Prefer the simplest option that keeps labels readable.

- [ ] **Step 4: Verify on small viewport**

Check:

- no clipped groups
- no wrapped unreadable icons/text
- no hidden last sections

---

### Task 7: Reduce navigation model drift and decouple flow-showcase permission

**Files:**
- Modify: `D:\sms\frontend\src\components\AppShell.tsx`
- Modify: `D:\sms\frontend\src\pages\DashboardPage.tsx`
- Modify: `D:\sms\frontend\src\lib\sms-access.ts`

- [ ] **Step 1: Normalize home alias handling**

Use one source of truth for:

- `workbench`
- `my-todos`
- `my-reports`

Do not keep separate hand-maintained section identity logic in both shell and dashboard.

- [ ] **Step 2: Re-scope flow-showcase permission**

Introduce a dedicated permission or map it to a more suitable existing non-audit-log permission for the current stage.

At minimum:

- stop coupling `流程展示` visibility to `操作日志查看`

- [ ] **Step 3: Verify route and menu behavior**

Check:

- home routes still open correctly
- breadcrumbs remain stable
- `flow-showcase` menu visibility is independent from operation log menu visibility

---

### Task 8: Final regression run for findings 1-7

**Files:**
- Verify only

- [ ] **Step 1: Run backend verification**

Run the relevant Maven tests that cover:

- rectification visibility
- report assignment
- internal assign approver derivation

- [ ] **Step 2: Run frontend build**

Run:

```powershell
& 'D:\nodejs\npm.cmd' --prefix frontend run build
```

Expected:

- build passes

- [ ] **Step 3: Run the two real flow checks again**

Re-run:

- phase 1 report + rectification closed loop
- event investigation + action rectification + feedback archive loop

Expected:

- both pass under the five active personas

- [ ] **Step 4: Capture updated review notes**

Write a short result note with:

- fixed findings
- remaining risks
- which issues were intentionally deferred to the separate layout restyle plan

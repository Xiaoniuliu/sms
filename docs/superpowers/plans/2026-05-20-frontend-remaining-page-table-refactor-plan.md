# Frontend Remaining Page Table Refactor Plan

> Scope for the next stage only. Do not use this plan to change backend workflows, DTOs, permissions, routing structure, or unsupported features.

## Current Closure Status

The previous table-workbench batches are considered closed for now:

- Batch 8 audit pages were migrated and smoke-tested:
  - `frontend/src/pages/AuditPlansPage.tsx`
  - `frontend/src/pages/AuditTemplatesPage.tsx`
  - `frontend/src/pages/AuditExecutionsPage.tsx`
- Batch 9 event entry and personal queues were migrated and smoke-tested:
  - `frontend/src/pages/EventRegisterPage.tsx`
  - `frontend/src/pages/MyTodosPage.tsx`
  - `frontend/src/pages/MyReportsPage.tsx`
  - route wiring in `frontend/src/App.tsx`
- Verification already run:
  - frontend production build passed
  - route smoke passed for audit/event/personal queue routes
  - drawer smoke passed for event creation and my-report detail
  - `git diff --check` passed, with only line-ending warnings
- Current screenshot evidence is under `D:\sms\target\`.

Do not reopen these pages unless a later browser test finds a regression or the user explicitly asks for a visual adjustment.

## Hard Boundaries

- Do not modify backend Java code, database migrations, DTOs, status enums, or API semantics in this UI pass.
- Do not add fields, actions, state transitions, filters, charts, buttons, role labels, or workflow explanations that are not backed by current code and docs.
- Do not rewrite `AppShell`, route maps, global auth flow, permission model, or current user loading during page-local batches.
  - Exception: after P0 and remaining visible pages are stable, a narrow shell polish batch may adjust authenticated layout styling and menu hit-testing only.
- Do not touch already-migrated P0 pages unless a shared wrapper bug makes it unavoidable:
  - `ReportsPage`
  - `ReportSubmissionPage`
  - `RectificationsPage`
  - risk pages
  - migrated audit pages
  - event register and personal queue pages
- Keep all visual changes page-local or SMS-wrapper-local and backward-compatible.
- Preserve lazy-loading discipline:
  - list pages load only list data needed for the current table
  - detail data loads only after row click/drawer open
  - candidate users, organization trees, attachments, histories, and transition-specific data load only when the relevant drawer/action needs them
  - unauthorized optional endpoints must not be eagerly requested
- Preserve the five fixed persona verification口径:
  - `sms.admin`
  - `cargo.contact`
  - `cargo.supervisor`
  - `cargo.officelead`
  - `cargo.manager`

## Known Remaining UI Surface

Code scan shows old card-style imports or large-radius work surfaces mainly in:

- `frontend/src/pages/SettingsPage.tsx`
  - active routes still using this file:
    - `/system/operation-logs`
    - `/system/message-templates`
  - old branches for organizations/users/roles/dictionaries/number-rules remain in the file but are no longer the active route target. Do not spend time rewriting those dead branches in this phase.
- `frontend/src/pages/DingTalkSyncPage.tsx`
  - active route: `/foundation/dingtalk-sync`
  - still uses card panels and split card areas.
- `frontend/src/components/home/*`
  - active through workbench if still imported by `DashboardPage`.
  - must be verified visually before editing because `DashboardPage` itself was already migrated.
- `frontend/src/pages/MenuPlaceholderPage.tsx`
  - used only for unavailable/placeholder menu entries.
  - keep very low priority unless it is visible in normal navigation.
- `frontend/src/pages/FlowShowcasePage.tsx`
  - dev/reference route for process diagrams.
  - do not prioritize unless user explicitly wants this page converted.
- `frontend/src/pages/LoginPage.tsx`
  - public/auth page, intentionally outside the authenticated enterprise work-surface refactor.

Pages already using SMS wrappers but requiring a careful visual/data-loading review:

- `frontend/src/pages/AuditRechecksPage.tsx`
- `frontend/src/pages/EventInvestigationsPage.tsx`
- `frontend/src/pages/FeedbacksPage.tsx`

## Batch 10: Audit Recheck Closure

- [x] Inspect `AuditRechecksPage` rendered route `/audit/rechecks`.
- [x] Confirm it is already table-first with drawer detail/action behavior.
- [x] Fix only if the rendered page still has:
  - persistent below-table detail blocks
  - card lists
  - eager unauthorized organization/user loading
  - action forms that should be inside drawers but are always visible
- [x] Preserve existing audit finding and rectification API calls exactly.
- [x] Verify with:
  - `sms.admin`
  - whichever persona can see the audit recheck route in the current permission model.
- [x] Save screenshot under `D:\sms\target\batch10-audit-rechecks-*.png`.

Batch 10 closure notes:

- `AuditRechecksPage` was already table-first with right drawer detail/actions.
- The only code change was moving organization/user candidate loading from initial list load into drawer detail load.
- Initial route smoke for `sms.admin` now requests only `auth/me` and `audits/findings`; no eager users/organization API calls and no F12 red errors.
- Screenshot: `D:\sms\target\batch10-audit-rechecks-admin-list.png`.
- Smoke result: `D:\sms\target\batch10-audit-rechecks-admin-smoke.json`.

## Batch 11: Event Investigation and Feedback Review

- [x] Inspect `EventInvestigationsPage` route `/events/investigations`.
- [x] Inspect `FeedbacksPage` route `/events/feedbacks`.
- [x] Confirm both pages are table-first and use drawers for detail/actions.
- [x] If needed, make minimal page-local fixes:
  - move always-visible detail/action panes into `SmsActionDrawer`
  - tighten dense form layout with existing SMS form wrappers
  - keep list table columns aligned with existing DTO fields only
  - avoid loading optional users/events until create/action drawers need them
- [x] Do not add training, knowledge-base, or safety-notice actions unless backend endpoints already exist on the page.
- [x] Verify with:
  - `sms.admin`
  - `cargo.manager` for event/feedback management visibility if permitted by current roles.
- [x] Save screenshots under `D:\sms\target\batch11-events-feedback-*.png`.

Batch 11 closure notes:

- `EventInvestigationsPage` now loads only the event list on initial route entry; user candidates load only after the investigation drawer opens and the current permissions require them.
- `FeedbacksPage` now loads only the feedback list on initial route entry; event/user candidates load after the create/detail drawer opens.
- The always-visible feedback creation form was moved into the `新建反馈` action drawer.
- Current five-persona role check shows only `sms.admin` has current event/feedback permissions in the local integration data.
- Smoke screenshots:
  - `D:\sms\target\batch11-event-investigations-admin-list.png`
  - `D:\sms\target\batch11-feedbacks-admin-list.png`
  - `D:\sms\target\batch11-feedbacks-admin-create-drawer.png`
- Smoke result JSON:
  - `D:\sms\target\batch11-event-investigations-admin-smoke.json`
  - `D:\sms\target\batch11-feedbacks-admin-smoke.json`

## Batch 12: Workbench Visible Home Residue

- [x] Render `/workbench` and identify whether `frontend/src/components/home/*` is still visible.
- [x] If the migrated `DashboardPage` no longer uses a given home component, leave that component alone.
- [x] If visible components still look like card-wall content, replace only the visible surface with:
  - compact summary strip
  - table/list rows
  - restrained right-side context only when useful
- [x] Do not change workbench API calls or cross-module todo aggregation logic.
- [x] Do not change menu, current user header, or `AppShell`.
- [x] Verify with all five personas because the workbench is the shared入口.
- [x] Save screenshots under `D:\sms\target\batch12-workbench-*.png`.

Batch 12 closure notes:

- `DashboardPage` no longer imports `frontend/src/components/home/*`; the old home card components are currently unreachable from `/workbench`.
- No workbench code was changed in this batch.
- Five-persona workbench smoke passed with no F12 red errors.
- Smoke result: `D:\sms\target\batch12-workbench-five-persona-smoke.json`.
- Screenshots:
  - `D:\sms\target\batch12-workbench-sms-admin.png`
  - `D:\sms\target\batch12-workbench-cargo-contact.png`
  - `D:\sms\target\batch12-workbench-cargo-supervisor.png`
  - `D:\sms\target\batch12-workbench-cargo-officelead.png`
  - `D:\sms\target\batch12-workbench-cargo-manager.png`

## Batch 13: Active System Pages

- [x] Refactor only the active `SettingsPage` branches:
  - `view="operation-logs"`
  - `view="message-templates"`
- [x] Replace card containers with `WorkSection`, `SmsFilterBar`, `SmsDataTable`, `SmsActionDrawer`, and `SmsDetailSection` where appropriate.
- [x] Operation logs:
  - keep current search/filter capability only
  - render logs in a table, not a vertical card list
  - no new export/audit actions unless already implemented
- [x] Message templates:
  - keep current create/edit/status behavior only if already present
  - move create/edit/detail into drawer
  - keep template payload fields unchanged
- [x] Do not rewrite the inactive organization/user/role/dictionary/number-rule branches inside `SettingsPage`; those are now covered by `FoundationConfigPages` and dedicated pages.
- [x] Verify routes:
  - `/system/operation-logs`
  - `/system/message-templates`
- [x] Save screenshots under `D:\sms\target\batch13-system-*.png`.

Batch 13 closure notes:

- Active `SettingsPage` branches for operation logs and message templates now use compact work sections, summary strips, SMS filter/table wrappers, and drawer-based message template detail.
- Operation logs preserve the existing keyword search only; no export or new audit actions were added.
- Message templates preserve the existing create/edit/status payload and behavior; detail is now opened from the table into a drawer, and create/edit/status remain drawer actions.
- Inactive legacy branches inside `SettingsPage` were left unchanged.
- Build passed after the refactor.
- Smoke routes passed with no F12 red errors:
  - `/system/operation-logs`
  - `/system/message-templates`
- Smoke result:
  - `D:\sms\target\batch13-system-admin-smoke.json`
  - `D:\sms\target\batch13-message-template-detail-smoke.json`
- Screenshots:
  - `D:\sms\target\batch13-operation-logs-admin-list.png`
  - `D:\sms\target\batch13-message-templates-admin-list.png`
  - `D:\sms\target\batch13-message-templates-admin-detail-drawer.png`
  - `D:\sms\target\batch13-message-templates-admin-create-drawer.png`

## Batch 14: DingTalk Sync

- [x] Refactor `DingTalkSyncPage` route `/foundation/dingtalk-sync`.
- [x] Keep existing sync and mapping behavior exactly.
- [x] Convert card panels into:
  - one compact operation toolbar
  - department mapping table
  - user mapping table
  - mapping drawer if the current page supports row-level mapping/editing
- [x] Do not add real DingTalk auth, webhook, scheduled sync, or organization import features beyond current frontend/backend support.
- [x] Verify as `sms.admin`.
- [x] Save screenshots under `D:\sms\target\batch14-dingtalk-sync-*.png`.

Batch 14 closure notes:

- `DingTalkSyncPage` now uses a compact header, summary strip, department/personnel node tables, and a mapping drawer for existing bind actions.
- Existing backend-supported actions are unchanged:
  - execute full sync
  - bind DingTalk department node to system office
  - bind DingTalk user node to system user
- No new DingTalk auth, webhook, scheduled sync, import, or workflow features were added.
- Initial route load now requests only current user and DingTalk sync nodes; company structure/users are deferred until a mapping drawer is opened.
- Local data currently has zero DingTalk nodes, so drawer smoke was not applicable in this run.
- Build passed after the refactor.
- Smoke result: `D:\sms\target\batch14-dingtalk-sync-admin-smoke.json`.
- Screenshot: `D:\sms\target\batch14-dingtalk-sync-admin-list.png`.

## Batch 15: Low-Priority Reference and Placeholder Cleanup

Run this only after the real business pages above are stable.

- [x] Check whether `MenuPlaceholderPage` is reachable from normal navigation.
- [x] If reachable, convert it to a restrained placeholder using existing SMS wrappers.
- [x] Check whether `FlowShowcasePage` is a production-visible page or only a reference page.
- [x] If production-visible, remove large card styling while preserving documented flow diagrams and text.
- [x] Leave `LoginPage` outside this pass unless the user explicitly asks for auth-page style changes.

Batch 15 closure notes:

- `MenuPlaceholderPage` is not imported or routed by the current frontend, so it was left unchanged.
- `FlowShowcasePage` is visible under system management and was converted from gradient/card-heavy styling to restrained work sections and flow panels.
- Flow diagram definitions, source files, source sections, descriptions, tags, copy-source behavior, and Mermaid rendering logic were preserved.
- `LoginPage` remained outside this pass.
- Build passed after the refactor.
- Smoke result: `D:\sms\target\batch15-flow-showcase-admin-smoke.json`.
- Screenshot: `D:\sms\target\batch15-flow-showcase-admin-list.png`.

## Verification Gate Per Batch

Each batch must finish with:

- [ ] `& 'D:\nodejs\npm.cmd' run build` from `D:\sms\frontend`
- [ ] Browser or Playwright smoke for each changed route
- [ ] F12 red check:
  - no `console.error`
  - no page errors
  - no unexpected 4xx or 5xx API calls
- [ ] Visual screenshot saved to `D:\sms\target\`
- [ ] Confirm no unsupported business action, field, role label, or workflow was added
- [ ] Confirm no unrelated route, shell, theme, backend, or permission structure was changed
- [ ] `git diff --check`

## Post-Batch Route Sweep

- [x] Run a current-route F12/API red sweep as `sms.admin` across the 30 active route paths.
- [x] Re-check key routes with the five fixed personas, because some routes correctly redirect when opened by the wrong account.
- [x] Confirm the real access matrix for the current local integration data:
  - `rectification-tasks`: `cargo.supervisor`, `cargo.officelead`, `cargo.manager`
  - `department-workbench`: `cargo.contact`, `cargo.officelead`, `cargo.manager`
  - `safety-verification`: `sms.admin`
  - `report-center`: `sms.admin`, `cargo.contact`
  - `mandatory-report`: `sms.admin`, `cargo.supervisor`, `cargo.officelead`
  - `dingtalk-sync`: `sms.admin`
  - `flow-showcase`: `sms.admin`
  - `message-templates`: `sms.admin`
  - `operation-logs`: `sms.admin`
- [x] Fix the only visual issue found in the route sweep: the rectification table action column was too narrow on the real task/department views, causing the `查看` action to be clipped.
- [x] Rebuild and rerun the three rectification route regression screenshots with the correct users.

Post-batch sweep evidence:

- `D:\sms\target\full-visible-routes-admin-smoke.json`
- `D:\sms\target\five-persona-key-route-access-smoke.json`
- `D:\sms\target\rectification-three-page-regression-smoke.json`
- `D:\sms\target\regression-cargo-supervisor-rectification-tasks.png`
- `D:\sms\target\regression-cargo-contact-department-workbench.png`
- `D:\sms\target\regression-sms-admin-safety-verification.png`

## Batch 16: AppShell and Authenticated Theme Polish

- [x] Tighten `AppShell` desktop sidebar after page-level migrations were stable.
- [x] Keep route map, auth flow, permission model, and current-user loading unchanged.
- [x] Convert parent menu rows from large rounded card blocks to compact enterprise navigation rows.
- [x] Remove decorative authenticated-shell gradient backgrounds and oversized menu shadows from the shell.
- [x] Tighten shared `WorkSection` / `WorkNotice` wrappers from large rounded shadow surfaces to 8px bordered work surfaces.
- [x] Keep role-perspective labels out of the current-user header; show account and organization context only.
- [x] Fix collapsed submenu hit-testing so hidden submenu items cannot intercept clicks on visible menu groups.
- [x] Verify desktop route clicking keeps the sidebar present and does not leave the "正在校验当前账号权限" placeholder visible.
- [x] Verify a narrow mobile viewport still renders active bottom navigation and the target page content.

Batch 16 closure notes:

- `frontend/src/components/AppShell.tsx` was changed only for authenticated shell visual density, current-user header wording, and collapsed submenu pointer-event behavior.
- `frontend/src/components/sms/work-surface.tsx` was changed only for shared surface density: lower radius and no decorative shadow.
- No route IDs, permission checks, auth storage, backend calls, or business page logic were changed in this shell pass.
- The route-click smoke covered: `/workbench` -> menu click to `/reports/center` -> menu click to `/system/message-templates`.
- Browser-path note: the in-app browser was attempted first, but screenshot capture timed out; fixed-viewport visual evidence was collected with Playwright because the Browser API did not provide reliable screenshot/viewport control in this run.
- Build passed after the shell change.
- Smoke result: `D:\sms\target\appshell-shell-polish-smoke\summary.json`.
- Screenshots:
  - `D:\sms\target\appshell-shell-polish-smoke\desktop-message-templates-stable.png`
  - `D:\sms\target\appshell-shell-polish-smoke\mobile-report-center.png`

## Suggested Execution Order

1. Batch 10: small and close to the completed audit migration.
2. Batch 11: event investigation and feedback, because they are already mostly wrapper-based.
3. Batch 12: workbench residue, because it affects all personas.
4. Batch 13: active system settings pages.
5. Batch 14: DingTalk sync.
6. Batch 15: placeholders/reference pages only if still visible.
7. Batch 16: authenticated shell polish only after page-level batches and post-batch route sweep pass.

## Subagent Handoff Notes

Use subagents only for isolated inspection or page-local implementation. Give each worker one route or one file family. Do not let workers overlap on shared wrappers unless explicitly coordinated.

Recommended ownership:

- Worker A: `AuditRechecksPage`
- Worker B: `EventInvestigationsPage` and `FeedbacksPage` inspection/fixes
- Worker C: workbench visible home residue
- Worker D: active `SettingsPage` branches only
- Worker E: `DingTalkSyncPage`

Main agent owns:

- final integration review
- build and browser smoke
- screenshots
- ensuring no unrelated structure changed

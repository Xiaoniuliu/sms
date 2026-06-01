# Frontend Semi Table Workbench Implementation Plan

> Use this plan with subagent-driven development. Do not implement business features outside the existing backend/docs.

## Goal

Introduce Semi Design selectively through SMS project wrappers and migrate the frontend from card-heavy layouts to table-first enterprise work surfaces.

## References

- Rules: `D:\sms\AGENTS.md`
- Spec: `D:\sms\docs\superpowers\specs\2026-05-20-frontend-semi-table-workbench-rules.md`
- Useful Build Web Apps skills:
  - `build-web-apps:react-best-practices`: use for wrapper implementation, page refactors, client data loading, and render stability.
  - `build-web-apps:frontend-testing-debugging`: use for browser validation, F12 console/network checks, screenshots, and interaction proof after migrated routes.
- Figma:
  - `FcgGkMJBVi3Ia3qU1BsUFo`, node `1:2`: global Kraken enterprise spec
  - `FcgGkMJBVi3Ia3qU1BsUFo`, node `3:2`: real SMS page samples
  - `FcgGkMJBVi3Ia3qU1BsUFo`, node `14:2`: interaction patterns

Do not use `build-web-apps:frontend-app-builder` as the primary workflow for this refactor. The frontend direction is already constrained by existing backend workflows, project documents, Semi/Kraken rules, and the SMS Figma reference. Use it only if a future task explicitly asks for a separate visual concept exploration.

## Batch 0: Dependency and Wrapper Foundation

- [x] Add Semi Design dependencies only after confirming exact package names and CSS import path.
- [x] Create `frontend/src/components/sms/`.
- [x] Add wrapper components:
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
- [x] Keep wrappers minimal at first. Do not migrate all pages in this batch.
- [x] Define the shared data-loading rule:
  - list pages load only the minimum data required to render the current table
  - detail, candidates, attachments, histories, and transition-specific data load only after opening the matching drawer/detail view
  - unauthorized optional data must not be eagerly requested
- [x] Define the five-persona verification fixture:
  - `sms.admin`
  - `cargo.contact`
  - `cargo.supervisor`
  - `cargo.officelead`
  - `cargo.manager`
- [x] Build after wrapper creation.

## Batch 1: Workbench Sample

- [x] Migrate `DashboardPage` to the table-workbench pattern.
- [x] Replace card wall with:
  - compact summary strip
  - todo table
  - my reports table or compact list
  - right-side context only when it adds real value
- [x] Keep existing routes, API calls, and actions.
- [x] Verify with the five personas where applicable.
- [x] Verify no dashboard/home component continues to present a card-wall work surface.

## Batch 2: Rectification List Samples

- [x] Migrate `RectificationsPage` for `整改任务台`.
- [x] Migrate `RectificationsPage` for `部门处理台`.
- [x] Use full-width task tables.
- [x] Remove persistent below-table detail cards.
- [x] Open row detail or handling in `SmsActionDrawer`.
- [x] Preserve current rectification flow:
  - contact accepts and internally assigns
  - supervisor submits plan/result
  - officelead approves plan/completion by default
  - manager only handles escalation branch
- [x] Do not sign off `安全侧处理` visual behavior until valid safety-side stage data exists.

## Batch 1.5: Form, Drawer, and Control Foundation

Run this after the P0 table-workbench samples are stable and before broad module migration.

- [x] Add SMS-owned form control wrappers instead of continuing to hand-write native controls inside pages:
  - `SmsFormField`
  - `SmsTextInput`
  - `SmsTextArea`
  - `SmsSelect`
  - `SmsDateTimeInput`
- [x] Keep business pages importing these controls from `frontend/src/components/sms/index.ts`.
- [x] Preserve payload semantics. In particular, datetime controls must keep sending the backend-compatible offset timestamp string used by existing DTOs.
- [x] Replace the action drawer controls in `RectificationsPage` with the SMS wrappers.
- [x] Do not add new fields, validation rules, workflow states, or actions in this batch.
- [x] Verify `cargo.contact`, `cargo.supervisor`, `cargo.officelead`, and `cargo.manager` can still open the same整改抽屉 actions after the wrapper swap.

## Batch 3: Align Existing Good Pages to Wrappers

- [x] Keep `ReportsPage` interaction model: full-width list and right drawer.
- [x] Replace local ad hoc table/drawer/status pieces with wrappers where safe.
- [x] Keep `ReportSubmissionPage` long-form behavior.
- [x] Replace local field grouping/date/button styles with wrappers where safe.
- [x] Do not change report submission fields or backend payloads.
- [x] Follow-up: migrate `ReportSubmissionPage` form controls section-by-section without changing its DTO payload.

## Batch 4: Next Operational Modules

- [x] Risk register list and detail.
- [x] Audit finding/problem review.
- [x] Event investigation list.
- [x] Feedback list.
- [x] Use table-first list pages and drawers for short actions.

## Batch 5: Organization and Settings

- [x] Company structure: tree/list plus detail.
- [x] User management: user table plus drawer.
- [x] Role permissions: role table/list plus detail.
- [x] Dictionaries and number rules: table-first management.
- [x] Avoid grid cards for configuration pages.

## Batch 6: AppShell and Global Theme Closure

- [x] Refactor `AppShell` only after the P0 page pattern is stable.
- [x] Keep routes, menu authorization, current user display, logout, and collapsed-state behavior unchanged unless a separate approved task says otherwise.
- [x] Replace card-like navigation groups with a restrained enterprise sidebar:
  - compact module groups
  - clear parent/child hierarchy
  - stable selected state
  - no large rounded card blocks as menu structure
- [x] Reduce global authenticated-page visual treatment in `theme.css`:
  - remove decorative purple radial/linear page background from authenticated work pages
  - reduce large shadows and oversized radii as default work-surface language
  - keep brand color only as accent, selection, status, or primary action signal
- [x] Verify every migrated page still reads as one product after shell/theme changes.

## Batch 7: Remaining Legacy Pages, Risk Module First

- [x] `RiskHazardsPage`: replace left form + card list with summary strip, filter bar, data table, detail drawer, and create/edit drawer.
- [x] `RiskActionsPage`: replace action card list/detail workspace with table-first list and action drawer while preserving submit/verify behavior.
- [x] `RiskReviewsPage`: replace review card list/detail workspace with table-first list and action drawer while preserving review submission behavior.
- [x] Keep risk module routes, API calls, permissions, payloads, and current data loading semantics compatible with the backend.
- [x] Verify each migrated risk page with build plus browser smoke for F12 console/API errors.

## Batch 8: Remaining Legacy Pages, Audit Module

- [x] `AuditPlansPage`: replace plan form + card list + persistent detail panel with table-first list, detail drawer, and create/edit drawer.
- [x] `AuditTemplatesPage`: replace template form + card list + persistent detail panel with table-first list, detail drawer, and create/edit drawer.
- [x] `AuditExecutionsPage`: replace execution creation form + card list + persistent item workspace with table-first list and action drawers for create, item result, finding creation, start, and finish.
- [x] Keep audit routes, API calls, permissions, payloads, status labels, and current backend workflow semantics unchanged.
- [x] Verify migrated audit pages with build plus browser smoke for F12 console/API errors.

## Batch 9: Remaining Legacy Pages, Event Entry and Personal Work Queues

- [x] `EventRegisterPage`: replace event create form + card list + persistent detail panel with table-first list, detail drawer, and create/triage drawer actions.
- [x] `MyTodosPage`: replace personal todo card wall with filtered table-first work queue and existing action targets.
- [x] `MyReportsPage`: replace personal report card list/detail panel with table-first list and drawer detail while preserving report detail loading.
- [x] Keep routes, API calls, permissions, payloads, status labels, and current backend workflow semantics unchanged.
- [x] Verify migrated pages with build plus browser smoke for F12 console/API errors.

## Figma Usage Rules

- [ ] Use node `14:2` as the main implementation reference for:
  - drawer open/close behavior
  - filter bar layout
  - button hierarchy
  - date/time control expectations
  - compact form density
- [ ] Use node `1:2` only for global visual principles:
  - table-first work surface
  - restrained enterprise density
  - neutral background with controlled accent color
- [ ] Use node `3:2` only for SMS page structure samples.
- [ ] Do not copy Figma fields, actions, modules, or text unless they match existing backend DTOs, APIs, and project documents.
- [ ] If Figma conflicts with backend/docs, backend/docs win.

## Verification Per Batch

- [ ] `npm --prefix frontend run build`
- [ ] Smoke migrated pages with browser/Playwright.
- [ ] Use `build-web-apps:frontend-testing-debugging` for rendered-route validation when a migrated route has visible UI changes.
- [ ] Check console and network for red F12 errors.
- [ ] Confirm no page added unsupported business actions.
- [ ] Confirm migrated pages match Figma only where Figma matches backend/docs.
- [ ] Verify migrated pages with the five fixed personas:
  - `sms.admin`
  - `cargo.contact`
  - `cargo.supervisor`
  - `cargo.officelead`
  - `cargo.manager`
- [ ] Confirm list pages do not eagerly load unauthorized detail/candidate/history data before the user opens the relevant drawer or detail view.

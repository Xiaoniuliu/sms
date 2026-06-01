# Frontend Semi Table Workbench Rules

## 1. Purpose

This spec defines the hard frontend rules for migrating the SMS frontend from card-heavy pages to table-driven enterprise work surfaces.

The work is not a product redesign and does not expand business scope. It only changes layout, component usage, information density, and interaction patterns.

## 2. Non-Negotiable Constraints

- Keep existing routes and page responsibilities unless a separate approved plan says otherwise.
- Keep existing backend API semantics and workflow states.
- Do not add actions, buttons, pages, or shortcuts that are not backed by backend code and project documents.
- Do not add future modules as visible current functionality.
- Do not use card walls as page structure.
- Do not use role names as visible page modes or perspectives.
- Use the five current integration personas as the UX and verification baseline.

## 3. Semi Design Strategy

Semi Design should be introduced as a component foundation through project wrappers, not as direct page-level imports.

Use Semi for:

- data tables
- form controls
- date/time controls
- tags and badges
- tabs
- drawers and modals
- tree views
- timelines
- pagination
- notifications

Do not use Semi Card as the default surface. Cards are allowed only for small repeated objects, modal/drawer internals, or genuinely framed summaries.

## 4. Wrapper Layer

Create `frontend/src/components/sms/` as the SMS design layer.

Required wrappers:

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

Pages should compose these wrappers. Wrapper internals may use Semi Design.

## 5. Table-First Layout

Most operational pages should be table-first:

```text
Title
Filter bar
Toolbar
Data table
Pagination
Drawer
```

Tables should carry the primary scan fields:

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

## 6. Drawer and Modal Model

Drawers are for row detail and short handling actions:

- view row summary
- assignment
- approval
- rejection
- verification
- short comment entry

Modals are for confirmation only:

- delete confirmation
- reject confirmation
- close confirmation
- short warning acknowledgement

Long workflows remain standalone pages.

## 7. Page Type Rules

### Home Workbench

Use a compact summary strip and table-based todo/report areas. Do not build a card wall.

### List Pages

Use full-width tables. Do not show a persistent detail card under the table. Row detail opens in a drawer.

### Detail Pages

Use continuous detail sections, right-side action rail, attachment table, and processing timeline.

### Long Form Pages

Use grouped forms with compact field grids. Keep long text and attachments full width.

### Organization and Settings Pages

Use split views:

- left tree/list
- right detail/table

Avoid card grids for role, dictionary, and configuration management.

## 8. Figma Mapping

Use these Figma nodes as source references:

- `1:2`: global style and page model
- `3:2`: real page samples including login, workbench, report center, rectification detail, mandatory report
- `14:2`: drawer master, button hierarchy, date/time controls, filter bar, dense form patterns

Figma content is binding only when it matches current backend/docs. If Figma shows extra behavior, remove it during implementation.

## 9. First Sample Pages

The first implementation batch should establish the shared wrappers and migrate:

- 首页工作台
- 整改任务台
- 部门处理台

The second batch should migrate:

- 安全侧处理, after there is verifiable stage data
- 风险台账
- 审核问题/问题复核

Existing acceptable pages should be preserved and adjusted only to use shared wrappers:

- 报告中心
- 强制报告

## 10. Verification

Every migration batch must verify:

- `npm run build`
- no F12 console errors on migrated pages
- no API 4xx/5xx caused by eager loading unauthorized data
- no lost existing actions
- no invented actions
- table density is improved compared with the previous card layout

# Frontend P0 Semi Workbench Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the SMS frontend wrapper foundation and use it to migrate the first P0 workbench pages without painting new UI on top of the old card-style frontend.

**Architecture:** Semi Design is introduced behind SMS project wrappers under `frontend/src/components/sms/`. Business pages consume SMS wrappers, not raw Semi components, so table density, drawer behavior, status language, and form controls stay consistent. The first migrated pages are 首页工作台、整改任务台、部门处理台; AppShell and global theme are intentionally delayed until these page patterns are proven.

**Tech Stack:** React 18, Vite, TypeScript strict mode, Tailwind CSS, Semi Design, lucide-react, existing SMS API client and route/permission modules.

---

## References

- Rules: `D:\sms\AGENTS.md`
- Hard gates: `D:\sms\docs\superpowers\specs\2026-05-20-frontend-refactor-problem-matrix-and-hard-gates.md`
- Existing broad plan: `D:\sms\docs\superpowers\plans\2026-05-20-frontend-semi-table-workbench-plan.md`
- Useful Build Web Apps skills:
  - `build-web-apps:react-best-practices`: use while implementing SMS wrappers and refactoring React pages.
  - `build-web-apps:frontend-testing-debugging`: use during browser/F12/layout validation after each migrated surface.
- Figma:
  - `FcgGkMJBVi3Ia3qU1BsUFo`, node `14:2`: drawer, filter bar, controls, dense forms
  - `FcgGkMJBVi3Ia3qU1BsUFo`, node `1:2`: global visual principles
  - `FcgGkMJBVi3Ia3qU1BsUFo`, node `3:2`: SMS page structure samples only

## Execution Summary

This P0 plan contains **9 tasks and 35 execution steps**.

Task count:

- Task 0: Install Semi and wire CSS, 3 steps
- Task 1: Create SMS wrapper type and export surface, 3 steps
- Task 2: Create table, filter, toolbar, and header wrappers, 5 steps
- Task 3: Create drawer and confirmation wrappers, 2 steps
- Task 4: Create status, detail, form, timeline, attachment, and submit wrappers, 4 steps
- Task 5: Migrate 首页工作台, 4 steps
- Task 6: Migrate 整改任务台 / 部门处理台, 6 steps
- Task 7: P0 persona verification, 3 steps
- Task 8: Final rendered visual and user acceptance, 5 steps

Recommended subagent execution:

- Subagent A: Task 0 to Task 1. Own dependency setup and wrapper contracts only.
- Subagent B: Task 2 to Task 4. Own SMS wrapper implementation only.
- Subagent C: Task 5. Own 首页工作台 migration only.
- Subagent D: Task 6. Own `RectificationsPage` migration only.
- Subagent E: Task 7 to Task 8. Own browser/F12/persona/visual acceptance only.

Execution rule:

- Run one subagent task group at a time.
- After each group, the main agent reviews the diff, runs the required build/smoke checks, and only then dispatches the next group.
- Do not let two subagents edit the same file at the same time.
- Do not start Task 5 or Task 6 until Task 0 to Task 4 build successfully.

## Non-Goals

- Do not rewrite AppShell in this P0 plan.
- Do not rewrite global theme in this P0 plan except for Semi CSS import required by dependency setup.
- Do not migrate Settings, Risk, Audit, Event, Feedback, User Management, or Company Structure in this P0 plan.
- Do not add frontend fields, actions, or workflow states not backed by backend DTO/API and project documents.
- Do not remove old local UI components until all pages that still use them have been migrated.
- Do not use `build-web-apps:frontend-app-builder` as the primary implementation workflow for this P0 refactor. This project already has backend workflows, route permissions, and Figma/Semi/Kraken rules; the refactor must not become a new visual concept exercise.

## Skill Usage Rules

Use these skills only at the right point in the implementation:

- `superpowers:subagent-driven-development`: primary execution workflow for this plan.
- `build-web-apps:react-best-practices`: consult during wrapper implementation and page refactor to keep component boundaries, data loading, memoization, and render behavior sane.
- `build-web-apps:frontend-testing-debugging`: use after each migrated route to validate rendered UI, browser console, network errors, screenshots, and interaction behavior.
- Do not use `build-web-apps:frontend-app-builder` to redesign these pages from scratch.

React quality rules to apply during implementation:

- Keep wrapper files focused and small.
- Do not define nested React components inside large page render functions.
- Keep API calls tied to route or user action boundaries.
- Load optional drawer/detail data only after the drawer/detail is opened.
- Prefer derived render state over effect-driven duplicated state.
- Avoid barrel imports from Semi inside business pages; wrappers are the allowed import boundary.
- Keep table column definitions stable with `useMemo` when they depend on page state.
- Keep event handlers stable with `useCallback` when they are passed into table rows or drawer actions.

## File Structure

Create these wrapper files:

- `frontend/src/components/sms/index.ts`: single export surface for SMS wrappers.
- `frontend/src/components/sms/types.ts`: shared wrapper types for options, columns, filters, action items, and drawer footer actions.
- `frontend/src/components/sms/SmsPageHeader.tsx`: compact page title, breadcrumb slot, description, and action slot.
- `frontend/src/components/sms/SmsFilterBar.tsx`: compact filter row using project filter descriptors.
- `frontend/src/components/sms/SmsTableToolbar.tsx`: selected count, refresh, batch actions, and secondary actions.
- `frontend/src/components/sms/SmsDataTable.tsx`: table-first list surface.
- `frontend/src/components/sms/SmsActionDrawer.tsx`: right drawer for detail preview and short handling flows.
- `frontend/src/components/sms/SmsConfirmModal.tsx`: short confirmation only.
- `frontend/src/components/sms/SmsStatusTag.tsx`: normalized business status tags.
- `frontend/src/components/sms/SmsStageTag.tsx`: normalized workflow stage tags.
- `frontend/src/components/sms/SmsFormSection.tsx`: compact form section.
- `frontend/src/components/sms/SmsFieldGrid.tsx`: dense field grid for form/detail fields.
- `frontend/src/components/sms/SmsDetailSection.tsx`: continuous detail section without card-wall styling.
- `frontend/src/components/sms/SmsTimeline.tsx`: process/history timeline.
- `frontend/src/components/sms/SmsAttachmentTable.tsx`: attachment list table.
- `frontend/src/components/sms/SmsSubmitRail.tsx`: right action rail or fixed action area for long forms/details.

Modify these files:

- `frontend/package.json`: add Semi dependencies.
- `frontend/src/styles/index.css`: import Semi CSS before project theme.
- `frontend/src/pages/DashboardPage.tsx`: migrate 首页工作台 after wrappers exist.
- `frontend/src/pages/RectificationsPage.tsx`: migrate 整改任务台 and 部门处理台 after wrappers exist.

Keep these files unchanged in P0 unless build errors require import cleanup:

- `frontend/src/components/AppShell.tsx`
- `frontend/src/styles/theme.css`
- `frontend/src/components/home/HomePrimaryCards.tsx`
- `frontend/src/components/home/HomeStatsSection.tsx`
- `frontend/src/components/home/HomeExtensionCards.tsx`
- `frontend/src/components/home/HomeArchitectureCard.tsx`
- `frontend/src/pages/ReportsPage.tsx`
- `frontend/src/pages/ReportSubmissionPage.tsx`
- `frontend/src/pages/SettingsPage.tsx`

## Wrapper Foundation Contract

### Shared Type Contract

`frontend/src/components/sms/types.ts` owns wrapper input shapes. Business pages should pass data and callbacks, not styling.

```ts
export type SmsOption = {
  label: string;
  value: string;
};

export type SmsTableColumn<T> = {
  key: string;
  title: string;
  width?: number | string;
  align?: "left" | "center" | "right";
  render: (record: T, index: number) => React.ReactNode;
};

export type SmsFilterField =
  | {
      type: "search";
      key: string;
      label: string;
      value: string;
      placeholder?: string;
      onChange: (value: string) => void;
    }
  | {
      type: "select";
      key: string;
      label: string;
      value: string;
      options: SmsOption[];
      onChange: (value: string) => void;
    }
  | {
      type: "date";
      key: string;
      label: string;
      value: string;
      onChange: (value: string) => void;
    };

export type SmsDrawerAction = {
  key: string;
  label: string;
  variant?: "primary" | "secondary" | "danger";
  disabled?: boolean;
  loading?: boolean;
  onClick: () => void;
};

export type SmsStatusTone = "default" | "processing" | "warning" | "success" | "danger";
```

The implementation may adapt these types to Semi internals, but exported wrapper props must stay project-oriented.

### Visual Contract

Wrappers must encode these style decisions:

- Table/list surfaces use border and row separation, not card walls.
- Default radius is small: `6px` or `8px`.
- Page-level shadows are avoided.
- Drawer and modal may use shadow because they are overlays.
- Brand purple appears as selected state, primary action, focus, or accent only.
- Empty states are compact table messages, not large decorative blocks.

### Interaction Contract

Wrappers must encode these interaction decisions:

- `SmsDataTable` row click selects only.
- Explicit row action opens `SmsActionDrawer`.
- Drawer close supports `X`, `Esc`, and overlay.
- Drawer footer is fixed.
- Drawer is not used for long forms.
- `SmsConfirmModal` is only for short confirmations.
- Filter changes do not reset unrelated page state unless the page explicitly passes that behavior.

## Task 0: Install Semi and Wire CSS

**Files:**

- Modify: `D:\sms\frontend\package.json`
- Modify: `D:\sms\frontend\src\styles\index.css`

- [ ] **Step 1: Install Semi packages**

Run:

```powershell
npm --prefix frontend install @douyinfe/semi-ui @douyinfe/semi-icons
```

Expected:

- `frontend/package.json` includes `@douyinfe/semi-ui`.
- `frontend/package.json` includes `@douyinfe/semi-icons`.
- `frontend/package-lock.json` is updated if npm uses lockfiles in this workspace.

- [ ] **Step 2: Import Semi CSS once**

Modify `D:\sms\frontend\src\styles\index.css` to:

```css
@import "@douyinfe/semi-ui/dist/css/semi.min.css";
@import "./tailwind.css";
@import "./theme.css";
```

- [ ] **Step 3: Build after dependency setup**

Run:

```powershell
npm --prefix frontend run build
```

Expected:

- TypeScript compilation succeeds.
- Vite build succeeds.

## Task 1: Create SMS Wrapper Type and Export Surface

**Files:**

- Create: `D:\sms\frontend\src\components\sms\types.ts`
- Create: `D:\sms\frontend\src\components\sms\index.ts`

- [ ] **Step 1: Add wrapper type contracts**

Create `D:\sms\frontend\src\components\sms\types.ts` with:

```ts
import type { ReactNode } from "react";

export type SmsOption = {
  label: string;
  value: string;
};

export type SmsTableColumn<T> = {
  key: string;
  title: string;
  width?: number | string;
  align?: "left" | "center" | "right";
  render: (record: T, index: number) => ReactNode;
};

export type SmsFilterField =
  | {
      type: "search";
      key: string;
      label: string;
      value: string;
      placeholder?: string;
      onChange: (value: string) => void;
    }
  | {
      type: "select";
      key: string;
      label: string;
      value: string;
      options: SmsOption[];
      onChange: (value: string) => void;
    }
  | {
      type: "date";
      key: string;
      label: string;
      value: string;
      onChange: (value: string) => void;
    };

export type SmsToolbarAction = {
  key: string;
  label: string;
  disabled?: boolean;
  loading?: boolean;
  variant?: "primary" | "secondary" | "danger";
  onClick: () => void;
};

export type SmsDrawerAction = SmsToolbarAction;

export type SmsStatusTone = "default" | "processing" | "warning" | "success" | "danger";
```

- [ ] **Step 2: Add export surface**

Create `D:\sms\frontend\src\components\sms\index.ts` with:

```ts
export type {
  SmsDrawerAction,
  SmsFilterField,
  SmsOption,
  SmsStatusTone,
  SmsTableColumn,
  SmsToolbarAction,
} from "./types";

export { SmsActionDrawer } from "./SmsActionDrawer";
export { SmsAttachmentTable } from "./SmsAttachmentTable";
export { SmsConfirmModal } from "./SmsConfirmModal";
export { SmsDataTable } from "./SmsDataTable";
export { SmsDetailSection } from "./SmsDetailSection";
export { SmsFieldGrid } from "./SmsFieldGrid";
export { SmsFilterBar } from "./SmsFilterBar";
export { SmsFormSection } from "./SmsFormSection";
export { SmsPageHeader } from "./SmsPageHeader";
export { SmsStageTag } from "./SmsStageTag";
export { SmsStatusTag } from "./SmsStatusTag";
export { SmsSubmitRail } from "./SmsSubmitRail";
export { SmsTableToolbar } from "./SmsTableToolbar";
export { SmsTimeline } from "./SmsTimeline";
```

- [ ] **Step 3: Run typecheck and expect missing component errors**

Run:

```powershell
npm --prefix frontend run build
```

Expected:

- Build fails because exported wrapper files do not exist yet.
- No existing business page should fail because no page imports these wrappers yet.

## Task 2: Create Table, Filter, Toolbar, and Header Wrappers

**Files:**

- Create: `D:\sms\frontend\src\components\sms\SmsPageHeader.tsx`
- Create: `D:\sms\frontend\src\components\sms\SmsFilterBar.tsx`
- Create: `D:\sms\frontend\src\components\sms\SmsTableToolbar.tsx`
- Create: `D:\sms\frontend\src\components\sms\SmsDataTable.tsx`

- [ ] **Step 1: Create `SmsPageHeader`**

Implement a compact header with title, description, breadcrumb slot, and action slot. It must not render a card.

```tsx
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SmsPageHeaderProps = {
  title: string;
  description?: string;
  breadcrumb?: ReactNode;
  actions?: ReactNode;
  className?: string;
};

export function SmsPageHeader({ title, description, breadcrumb, actions, className }: SmsPageHeaderProps) {
  return (
    <header className={cn("flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4", className)}>
      <div className="min-w-0 space-y-1">
        {breadcrumb ? <div className="text-xs text-slate-500">{breadcrumb}</div> : null}
        <h1 className="truncate text-xl font-semibold tracking-tight text-slate-950">{title}</h1>
        {description ? <p className="max-w-3xl text-sm leading-6 text-slate-500">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </header>
  );
}
```

- [ ] **Step 2: Create `SmsFilterBar`**

Use Semi `Input`, `Select`, and `DatePicker` internally. Business pages pass `SmsFilterField[]`.

```tsx
import { DatePicker, Input, Select } from "@douyinfe/semi-ui";
import type { SmsFilterField } from "./types";

type SmsFilterBarProps = {
  fields: SmsFilterField[];
  actions?: React.ReactNode;
};

export function SmsFilterBar({ fields, actions }: SmsFilterBarProps) {
  return (
    <div className="flex flex-wrap items-end gap-3 border-b border-slate-200 bg-white px-4 py-3">
      {fields.map((field) => (
        <label key={field.key} className="grid min-w-[180px] gap-1 text-xs font-medium text-slate-500">
          <span>{field.label}</span>
          {field.type === "search" ? (
            <Input value={field.value} placeholder={field.placeholder} onChange={field.onChange} />
          ) : null}
          {field.type === "select" ? (
            <Select value={field.value} optionList={field.options} onChange={(value) => field.onChange(String(value))} />
          ) : null}
          {field.type === "date" ? (
            <DatePicker value={field.value || undefined} type="date" onChange={(_, value) => field.onChange(String(value ?? ""))} />
          ) : null}
        </label>
      ))}
      {actions ? <div className="ml-auto flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}
```

- [ ] **Step 3: Create `SmsTableToolbar`**

Use project button hierarchy and no card container.

```tsx
import { Button } from "@douyinfe/semi-ui";
import type { SmsToolbarAction } from "./types";

type SmsTableToolbarProps = {
  selectedCount?: number;
  primaryActions?: SmsToolbarAction[];
  secondaryActions?: SmsToolbarAction[];
  meta?: React.ReactNode;
};

function tone(action: SmsToolbarAction): "primary" | "secondary" | "danger" | "tertiary" {
  if (action.variant === "primary") return "primary";
  if (action.variant === "danger") return "danger";
  return "tertiary";
}

export function SmsTableToolbar({ selectedCount = 0, primaryActions = [], secondaryActions = [], meta }: SmsTableToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
      <div className="text-sm text-slate-500">
        {selectedCount > 0 ? `已选择 ${selectedCount} 项` : meta ?? "未选择数据"}
      </div>
      <div className="flex items-center gap-2">
        {[...secondaryActions, ...primaryActions].map((action) => (
          <Button
            key={action.key}
            theme={tone(action)}
            disabled={action.disabled}
            loading={action.loading}
            onClick={action.onClick}
          >
            {action.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create `SmsDataTable`**

Use Semi `Table` internally. Row click only selects; operation buttons are rendered by caller columns.

```tsx
import { Table } from "@douyinfe/semi-ui";
import type { SmsTableColumn } from "./types";

type SmsDataTableProps<T extends { id?: string | number }> = {
  rowKey: keyof T | ((record: T) => string);
  columns: SmsTableColumn<T>[];
  data: T[];
  loading?: boolean;
  emptyText?: string;
  selectedKey?: string;
  onRowSelect?: (record: T) => void;
};

export function SmsDataTable<T extends { id?: string | number }>({
  rowKey,
  columns,
  data,
  loading = false,
  emptyText = "当前没有匹配的数据。",
  selectedKey,
  onRowSelect,
}: SmsDataTableProps<T>) {
  const semiColumns = columns.map((column) => ({
    dataIndex: column.key,
    title: column.title,
    width: column.width,
    align: column.align,
    render: (_: unknown, record: T, index: number) => column.render(record, index),
  }));

  const getKey = (record: T) => (typeof rowKey === "function" ? rowKey(record) : String(record[rowKey] ?? ""));

  return (
    <Table
      rowKey={(record) => getKey(record as T)}
      columns={semiColumns}
      dataSource={data}
      loading={loading}
      pagination={false}
      empty={emptyText}
      size="small"
      bordered
      onRow={(record) => ({
        onClick: () => onRowSelect?.(record as T),
        className: selectedKey && getKey(record as T) === selectedKey ? "bg-slate-50" : "",
      })}
    />
  );
}
```

- [ ] **Step 5: Build after table wrapper group**

Run:

```powershell
npm --prefix frontend run build
```

Expected:

- Build still may fail only for wrapper files exported but not yet created in later tasks.
- No TypeScript error should appear inside `SmsPageHeader`, `SmsFilterBar`, `SmsTableToolbar`, or `SmsDataTable`.

## Task 3: Create Drawer and Confirmation Wrappers

**Files:**

- Create: `D:\sms\frontend\src\components\sms\SmsActionDrawer.tsx`
- Create: `D:\sms\frontend\src\components\sms\SmsConfirmModal.tsx`

- [ ] **Step 1: Create `SmsActionDrawer`**

Use Semi `SideSheet` internally. This wrapper is for detail preview and short handling flows only.

```tsx
import { Button, SideSheet } from "@douyinfe/semi-ui";
import type { SmsDrawerAction } from "./types";

type SmsActionDrawerProps = {
  open: boolean;
  title: string;
  description?: string;
  width?: number;
  onClose: () => void;
  children: React.ReactNode;
  actions?: SmsDrawerAction[];
};

function buttonTheme(action: SmsDrawerAction): "solid" | "borderless" | "light" {
  if (action.variant === "primary" || action.variant === "danger") return "solid";
  return "light";
}

function buttonType(action: SmsDrawerAction): "primary" | "danger" | "tertiary" {
  if (action.variant === "primary") return "primary";
  if (action.variant === "danger") return "danger";
  return "tertiary";
}

export function SmsActionDrawer({ open, title, description, width = 520, onClose, children, actions = [] }: SmsActionDrawerProps) {
  return (
    <SideSheet
      visible={open}
      title={title}
      width={width}
      onCancel={onClose}
      closeOnEsc
      maskClosable
      footer={
        actions.length > 0 ? (
          <div className="flex justify-end gap-2">
            {actions.map((action) => (
              <Button
                key={action.key}
                type={buttonType(action)}
                theme={buttonTheme(action)}
                disabled={action.disabled}
                loading={action.loading}
                onClick={action.onClick}
              >
                {action.label}
              </Button>
            ))}
          </div>
        ) : null
      }
    >
      {description ? <p className="mb-4 text-sm leading-6 text-slate-500">{description}</p> : null}
      <div className="space-y-4">{children}</div>
    </SideSheet>
  );
}
```

- [ ] **Step 2: Create `SmsConfirmModal`**

Use Semi `Modal` for short confirmation only.

```tsx
import { Modal } from "@douyinfe/semi-ui";

type SmsConfirmModalProps = {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function SmsConfirmModal({
  open,
  title,
  message,
  confirmText = "确认",
  cancelText = "取消",
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}: SmsConfirmModalProps) {
  return (
    <Modal
      visible={open}
      title={title}
      okText={confirmText}
      cancelText={cancelText}
      okButtonProps={{ type: danger ? "danger" : "primary", loading }}
      onOk={onConfirm}
      onCancel={onCancel}
    >
      <p className="text-sm leading-6 text-slate-600">{message}</p>
    </Modal>
  );
}
```

## Task 4: Create Status, Detail, Form, Timeline, Attachment, and Submit Wrappers

**Files:**

- Create: `D:\sms\frontend\src\components\sms\SmsStatusTag.tsx`
- Create: `D:\sms\frontend\src\components\sms\SmsStageTag.tsx`
- Create: `D:\sms\frontend\src\components\sms\SmsFormSection.tsx`
- Create: `D:\sms\frontend\src\components\sms\SmsFieldGrid.tsx`
- Create: `D:\sms\frontend\src\components\sms\SmsDetailSection.tsx`
- Create: `D:\sms\frontend\src\components\sms\SmsTimeline.tsx`
- Create: `D:\sms\frontend\src\components\sms\SmsAttachmentTable.tsx`
- Create: `D:\sms\frontend\src\components\sms\SmsSubmitRail.tsx`

- [ ] **Step 1: Create tag wrappers**

`SmsStatusTag` and `SmsStageTag` should centralize tone mapping.

```tsx
import { Tag } from "@douyinfe/semi-ui";
import type { SmsStatusTone } from "./types";

const colors: Record<SmsStatusTone, "white" | "blue" | "orange" | "green" | "red"> = {
  default: "white",
  processing: "blue",
  warning: "orange",
  success: "green",
  danger: "red",
};

type SmsTagProps = {
  label: string;
  tone?: SmsStatusTone;
};

export function SmsStatusTag({ label, tone = "default" }: SmsTagProps) {
  return <Tag color={colors[tone]}>{label}</Tag>;
}
```

Create `SmsStageTag.tsx` with the same implementation shape and exported name `SmsStageTag`.

- [ ] **Step 2: Create layout wrappers**

`SmsFormSection`, `SmsFieldGrid`, `SmsDetailSection`, and `SmsSubmitRail` must not create card walls.

```tsx
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SmsSectionProps = {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
};

export function SmsFormSection({ title, description, children, className }: SmsSectionProps) {
  return (
    <section className={cn("border-b border-slate-200 py-5", className)}>
      <div className="mb-4">
        <h2 className="text-base font-semibold text-slate-950">{title}</h2>
        {description ? <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}
```

Use this same structure for `SmsDetailSection`. `SmsFieldGrid` should render:

```tsx
export function SmsFieldGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid gap-x-6 gap-y-4 md:grid-cols-2 xl:grid-cols-3", className)}>{children}</div>;
}
```

`SmsSubmitRail` should render:

```tsx
export function SmsSubmitRail({ children, className }: { children: ReactNode; className?: string }) {
  return <aside className={cn("border-l border-slate-200 bg-white px-4 py-5", className)}>{children}</aside>;
}
```

- [ ] **Step 3: Create timeline and attachment wrappers**

`SmsTimeline` uses Semi `Timeline`; `SmsAttachmentTable` uses `SmsDataTable`.

The first version only needs fields used by current pages:

```ts
type SmsTimelineItem = {
  key: string;
  title: string;
  time?: string;
  description?: string;
};

type SmsAttachmentItem = {
  id: string;
  name: string;
  type?: string;
  uploadedAt?: string;
  uploadedBy?: string;
};
```

Render compact history rows; no card containers.

- [ ] **Step 4: Build all wrappers**

Run:

```powershell
npm --prefix frontend run build
```

Expected:

- Build succeeds before migrating any page.
- `frontend/src/components/sms/index.ts` exports all wrapper files successfully.

## Task 5: Migrate 首页工作台 as the First Wrapper Consumer

**Files:**

- Modify: `D:\sms\frontend\src\pages\DashboardPage.tsx`

- [ ] **Step 1: Remove card-wall composition from DashboardPage**

DashboardPage must stop importing and rendering these home card components in the migrated workbench view:

```ts
HomeStatsSection
HomePrimaryCards
HomeExtensionCards
HomeArchitectureCard
```

These files remain in the repository for old-page compatibility until a separate cleanup task removes unused code.

- [ ] **Step 2: Use wrapper structure**

DashboardPage workbench should render:

```text
SmsPageHeader
compact summary strip
todo table
my reports table or compact operational list
```

- [ ] **Step 3: Keep business logic stable**

Preserve:

- `activeView`
- `onSectionChange`
- `currentUser`
- `currentUserError`
- `permissions`
- existing routes for 我的待办 and 我的报告

- [ ] **Step 4: Verify**

Run:

```powershell
npm --prefix frontend run build
```

Expected:

- Build succeeds.
- DashboardPage no longer imports `Card`.
- DashboardPage no longer imports `HomeExtensionCards`.
- DashboardPage no longer imports `HomeArchitectureCard`.

## Task 6: Migrate Rectification List Work Surfaces

**Files:**

- Modify: `D:\sms\frontend\src\pages\RectificationsPage.tsx`

- [ ] **Step 1: Replace summary cards with compact status strip**

Keep the same counts and labels. Do not render large card blocks.

- [ ] **Step 2: Replace task cards with `SmsDataTable`**

The table must use real fields already available from rectification task summary/detail DTOs:

- task number
- report/source number
- title
- current stage
- status
- due time
- created/updated time where available
- operation

- [ ] **Step 3: Move below-list detail into drawer**

Remove persistent below-list detail panel from migrated list views.

Use drawer behavior:

- row click selects/highlights
- `查看` opens detail drawer
- `处理` opens handling drawer

- [ ] **Step 4: Keep rectification workflow stable**

Preserve:

- contact accepts and internally assigns
- supervisor submits plan/result
- officelead approves plan/completion by default
- manager handles only escalation branch
- admin performs final verification

- [ ] **Step 5: Apply shared data-loading rule**

Do not load candidate users, attachments, approval history, or feedback history until the selected row drawer/detail needs them.

- [ ] **Step 6: Verify**

Run:

```powershell
npm --prefix frontend run build
```

Then smoke these routes with the browser:

```text
/#/rectification/tasks
/#/rectification/department
```

Expected:

- No F12 red console/network errors caused by eager unauthorized loading.
- The current account chip does not describe the page as a role perspective.
- `cargo.officelead` is the default approval persona.
- `cargo.manager` is not shown as the default approval path.

## Task 7: P0 Persona Verification

**Files:**

- Create: `D:\sms\frontend\scripts\p0-workbench-persona-smoke.mjs`

- [ ] **Step 1: Verify five persona login flow**

Use fixed accounts:

```text
sms.admin / admin123
cargo.contact / admin123
cargo.supervisor / admin123
cargo.officelead / admin123
cargo.manager / admin123
```

- [ ] **Step 2: Verify P0 routes**

For each persona, check:

```text
/#/workbench
/#/rectification/tasks
/#/rectification/department
```

Expected:

- Route either renders an authorized page or a clear no-permission message.
- No red console errors.
- No unauthorized detail/candidate/history calls before drawer open.
- Actions match backend transitions.

- [ ] **Step 3: Run final build**

Run:

```powershell
npm --prefix frontend run build
```

Expected:

- Build succeeds.

## Task 8: Final Rendered Visual and User Acceptance

**Files:**

- No source files should be modified in this task unless acceptance finds a concrete bug.
- Temporary screenshots must be saved outside the repository, for example under `%TEMP%\sms-p0-visual-acceptance\`.

- [ ] **Step 1: Confirm local services are running**

Use the existing development setup:

```powershell
Invoke-RestMethod -Uri http://localhost:8080/actuator/health -UseBasicParsing
```

Expected:

```json
{"status":"UP"}
```

Confirm the frontend dev server is still reachable:

```text
http://localhost:5173/#/login
```

- [ ] **Step 2: Browser acceptance with the five personas**

Use `build-web-apps:frontend-testing-debugging` and the Browser plugin.

For each account:

```text
sms.admin / admin123
cargo.contact / admin123
cargo.supervisor / admin123
cargo.officelead / admin123
cargo.manager / admin123
```

Visit:

```text
http://localhost:5173/#/workbench
http://localhost:5173/#/rectification/tasks
http://localhost:5173/#/rectification/department
```

Expected:

- The page renders meaningful content or a clear no-permission state.
- The left navigation does not blank out during route changes.
- Console has no app-level red errors.
- Network has no unauthorized detail/candidate/history calls before drawer open.
- User-facing role text does not appear as a page perspective.

- [ ] **Step 3: Visual acceptance screenshots**

Capture screenshots for:

```text
首页工作台
整改任务台
部门处理台
整改任务台 drawer open state
部门处理台 drawer open state
```

Expected visual rules:

- No card-wall work surface.
- No persistent below-list detail card.
- Lists are table-first.
- Drawers are used for short detail/handling.
- Density is suitable for enterprise operations.
- The page does not look like a new table painted inside the old rounded-card shell.

- [ ] **Step 4: User acceptance review**

Present the screenshots and a short acceptance checklist to the user.

The checklist must include:

```text
1. 页面是否符合企业后台表格工作台方向
2. 是否还残留旧卡片式主结构
3. 抽屉打开/关闭方式是否合理
4. 字段是否只来自现有后端/DTO
5. 8 个登录身份 / 9 个业务点击角色的权限和按钮是否符合预期
6. F12 是否没有应用级红色错误
```

Expected:

- The user explicitly confirms P0 visual direction can继续.
- If the user rejects a page, record the exact page and reason, then fix only that page before proceeding to broader migration.

- [ ] **Step 5: Final acceptance report**

Write a concise report in the final response:

```text
已完成：
- wrapper foundation
- 首页工作台
- 整改任务台
- 部门处理台

验证：
- build result
- backend health
- frontend URL
- five persona result
- F12 console/network result
- screenshots reviewed

未纳入本次：
- AppShell redesign
- global theme closure
- Settings/Risk/Audit/Event/Feedback migration
```

## Self-Review Checklist

- The plan starts with wrapper foundation before page migration.
- The plan does not rewrite AppShell before P0 page patterns are stable.
- The plan does not change global theme except Semi CSS import.
- The plan keeps old components until pages are migrated.
- The plan prevents direct page imports of Semi after wrappers exist.
- The plan includes the five fixed personas.
- The plan includes data-loading rules to reduce F12 red errors.
- The plan does not add unsupported business actions or fields.

# Mobile Drawer Form Adaptation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make existing popup/drawer forms usable on mobile without changing business logic, API calls, route structure, or page-level workflow behavior.

**Architecture:** Apply the fix at shared overlay boundaries first: `SmsActionDrawer`, `SmsConfirmModal`, and the legacy `Sheet`. Desktop behavior must stay visually equivalent. Page-level changes are out of scope unless a mobile defect remains after shared component fixes; if that happens, stop and report the affected page, exact selector, and expected impact before editing.

**Tech Stack:** React 18, TypeScript, Vite, Tailwind utility classes, Semi Design `SideSheet` and `Modal`, existing SMS wrapper components.

---

## Hard Boundaries

- Do not change backend code.
- Do not change API request timing, payloads, permissions, or workflow status logic.
- Do not add new business features, fields, buttons, or form sections.
- Do not rewrite page forms.
- Do not replace Semi Design components.
- Do not edit page files unless shared component fixes are insufficient. If page edits are needed, pause and ask for approval first.
- Preserve desktop drawer widths passed by pages, such as `640`, `720`, `760`, and `820`.
- Preserve existing close behavior: blocked when `submitting` or `disableClose` is true.
- Preserve existing action definitions and `data-testid` values.
- Mobile target viewport for verification: `390x844`.

## Files

- Modify: `frontend/src/components/sms/SmsActionDrawer.tsx`
  - Responsibility: Unified business drawer shell used by most refactored pages.
  - Planned change: Add responsive sizing, mobile-safe content scrolling, and mobile footer layout.

- Modify: `frontend/src/components/sms/SmsConfirmModal.tsx`
  - Responsibility: Unified confirmation modal used by workflow actions.
  - Planned change: Add mobile-safe width and body wrapping while preserving existing Semi Modal behavior.

- Modify: `frontend/src/components/ui/sheet.tsx`
  - Responsibility: Legacy local sheet used by some settings/foundation pages.
  - Planned change: Add mobile full-width behavior and tighter padding without changing public API.

- Test only, no committed file: temporary Playwright script outside repo or one-off `node -e` script.
  - Responsibility: Verify deployed or local login/workflow pages at mobile viewport.

## Pages To Smoke Test

- `/#/reports/center`
  - Open report detail/action drawer.
  - Verify drawer width, close button, footer, attachment area, and form fields.

- `/#/rectification/tasks`
  - Open整改任务 detail drawer and action drawer.
  - Verify form controls and footer action buttons.

- `/#/rectification/department`
  - Open部门处理 action drawer.
  - Verify selector/form fields are visible and usable.

- `/#/rectification/verification`
  - Open安全侧处理 action drawer if data exists.
  - If no data exists, verify empty state is unaffected.

- `/#/foundation/company`
  - Open公司结构 drawer.
  - Verify legacy or SMS drawer adapts.

- `/#/foundation/users`
  - Open用户管理 create/edit drawer.
  - Verify multi-column form collapses naturally.

---

### Task 1: Make `SmsActionDrawer` Mobile-Safe

**Files:**
- Modify: `frontend/src/components/sms/SmsActionDrawer.tsx`

- [ ] **Step 1: Inspect current Semi SideSheet DOM behavior**

Run:

```powershell
rg -n "SmsActionDrawer|SideSheet" D:\sms\frontend\src\components\sms\SmsActionDrawer.tsx D:\sms\frontend\src\pages
```

Expected:
- `SmsActionDrawer.tsx` is the shared wrapper.
- Pages pass desktop widths like `640`, `720`, `760`, and `820`.

- [ ] **Step 2: Apply only wrapper-level responsive classes**

Replace the `SideSheet` block in `frontend/src/components/sms/SmsActionDrawer.tsx` with this structure, keeping the existing helper functions and props unchanged:

```tsx
  return (
    <SideSheet
      visible={open}
      title={title}
      width={width}
      onCancel={handleClose}
      closeOnEsc={!closeDisabled}
      maskClosable={!closeDisabled}
      className="sms-action-drawer"
      bodyStyle={{
        padding: 0,
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
      }}
      footer={
        actions.length > 0 ? (
          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:justify-end sm:px-6">
            {actions.map((action) => {
              const actionBusy = submitting || action.loading;
              return (
                <Button
                  key={action.key}
                  data-testid={action.testId}
                  type={buttonType(action)}
                  theme={buttonTheme(action)}
                  disabled={action.disabled || actionBusy}
                  loading={action.loading || (submitting && action.variant === "primary")}
                  onClick={actionBusy ? undefined : action.onClick}
                  className="w-full sm:w-auto"
                >
                  {action.label}
                </Button>
              );
            })}
          </div>
        ) : null
      }
    >
      <div className="max-h-[calc(100dvh-7rem)] overflow-y-auto px-4 py-4 sm:max-h-none sm:px-6 sm:py-5">
        {description ? <p className="mb-4 text-sm leading-6 text-slate-500">{description}</p> : null}
        <div className="min-w-0 space-y-4">{children}</div>
      </div>
    </SideSheet>
  );
```

- [ ] **Step 3: Add minimal global CSS override for Semi SideSheet mobile width**

Modify `frontend/src/styles/index.css` or `frontend/src/styles/theme.css`, whichever already owns app-level component overrides. Add exactly this mobile-scoped block:

```css
@media (max-width: 640px) {
  .sms-action-drawer.semi-sidesheet {
    width: 100vw !important;
    max-width: 100vw !important;
  }

  .sms-action-drawer .semi-sidesheet-inner {
    width: 100vw !important;
    max-width: 100vw !important;
  }

  .sms-action-drawer .semi-sidesheet-header {
    padding: 16px;
  }

  .sms-action-drawer .semi-sidesheet-title {
    min-width: 0;
  }

  .sms-action-drawer .semi-sidesheet-footer {
    padding: 0;
  }
}
```

If the actual Semi DOM class differs in the running app, stop and report the observed class names before changing selectors.

- [ ] **Step 4: Run frontend build**

Run:

```powershell
cd D:\sms\frontend
npm run build
```

Expected:
- TypeScript succeeds.
- Vite build succeeds.
- Existing chunk-size warning is acceptable and not part of this task.

---

### Task 2: Make `SmsConfirmModal` Mobile-Safe

**Files:**
- Modify: `frontend/src/components/sms/SmsConfirmModal.tsx`

- [ ] **Step 1: Add mobile width and wrapping without changing modal API**

Update the `Modal` props in `SmsConfirmModal.tsx`:

```tsx
    <Modal
      visible={open}
      title={title}
      okText={confirmText}
      cancelText={cancelText}
      okButtonProps={{ type: danger ? "danger" : "primary", loading }}
      cancelButtonProps={{ disabled: loading }}
      maskClosable={!loading}
      closable={!loading}
      width="min(520px, calc(100vw - 32px))"
      onOk={onConfirm}
      onCancel={handleCancel}
    >
      <p className="break-words text-sm leading-6 text-slate-600">{message}</p>
    </Modal>
```

- [ ] **Step 2: Run frontend build**

Run:

```powershell
cd D:\sms\frontend
npm run build
```

Expected:
- Build succeeds.

---

### Task 3: Make Legacy `Sheet` Mobile-Safe

**Files:**
- Modify: `frontend/src/components/ui/sheet.tsx`

- [ ] **Step 1: Update sheet container sizing**

Change the inner panel class from:

```tsx
<div className="flex h-full w-full max-w-[720px] flex-col border-l border-white/70 bg-white shadow-[-20px_0_60px_rgba(15,23,42,0.16)]">
```

to:

```tsx
<div className="flex h-full w-full max-w-full flex-col border-l border-white/70 bg-white shadow-[-20px_0_60px_rgba(15,23,42,0.16)] sm:max-w-[720px]">
```

- [ ] **Step 2: Tighten mobile padding while preserving desktop**

Change:

```tsx
export function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("border-b border-slate-200/80 px-6 py-5", className)} {...props} />;
}
```

to:

```tsx
export function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("border-b border-slate-200/80 px-4 py-4 sm:px-6 sm:py-5", className)} {...props} />;
}
```

Change:

```tsx
export function SheetBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex-1 overflow-y-auto px-6 py-5", className)} {...props} />;
}
```

to:

```tsx
export function SheetBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("min-w-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5", className)} {...props} />;
}
```

Change:

```tsx
export function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("border-t border-slate-200/80 px-6 py-4", className)} {...props} />;
}
```

to:

```tsx
export function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("border-t border-slate-200/80 px-4 py-3 sm:px-6 sm:py-4", className)} {...props} />;
}
```

- [ ] **Step 3: Run frontend build**

Run:

```powershell
cd D:\sms\frontend
npm run build
```

Expected:
- Build succeeds.

---

### Task 4: Mobile Visual Verification

**Files:**
- No committed files.
- Temporary screenshots must be saved outside the repo, for example under `$env:TEMP`.

- [ ] **Step 1: Run mobile screenshot smoke for core drawer pages**

Use the deployed LAN URL or local dev URL. Preferred deployed URL:

```text
http://172.16.10.136:4175
```

Run a temporary Playwright check at `390x844` for:

```text
/#/reports/center
/#/rectification/tasks
/#/rectification/department
/#/rectification/verification
/#/foundation/company
/#/foundation/users
```

Expected for each page:
- Page loads.
- No framework overlay.
- No horizontal page overflow caused by drawer.
- Opening drawer does not hide footer actions off-screen.
- Drawer body scrolls vertically.
- Buttons remain readable and tappable.

- [ ] **Step 2: If a page-level issue remains, stop before editing**

If any page still has mobile defects after shared component fixes, do not edit the page file. Report:

```text
Page:
Route:
Component:
Visible issue:
Likely file:
Why shared component fix is insufficient:
Proposed minimal page-level change:
Potential business impact:
```

Wait for approval before continuing.

- [ ] **Step 3: Run final build**

Run:

```powershell
cd D:\sms\frontend
npm run build
```

Expected:
- Build succeeds.

---

### Task 5: Deployment Verification If User Approves Release

**Files:**
- No source changes beyond Tasks 1-3.

- [ ] **Step 1: Rebuild only the app container**

Run on the Rocky server:

```bash
cd /home/sms/sms
docker compose build sms-app
docker compose up -d sms-app
```

Expected:
- `sms-db` remains running.
- No volume removal.
- No `docker compose down -v`.

- [ ] **Step 2: Verify backend and static frontend**

Run:

```bash
curl -fsS http://127.0.0.1:18080/actuator/health
curl -I -s http://127.0.0.1:4175/ | head -n 5
```

Expected:
- Health returns `{"status":"UP"}`.
- Frontend returns `HTTP/1.1 200`.

- [ ] **Step 3: Verify LAN access**

Run locally:

```powershell
Invoke-WebRequest -Uri http://172.16.10.136:4175/ -UseBasicParsing -TimeoutSec 10
```

Expected:
- Status code `200`.

---

## Acceptance Criteria

- Mobile drawer width is never wider than viewport on `390x844`.
- Drawer content scrolls vertically.
- Drawer footer actions are visible without horizontal scroll.
- Confirmation modal fits inside viewport.
- Desktop drawer widths remain controlled by existing page `width` props.
- No business API, DTO, workflow status, role, or permission behavior changes.
- No page file edits unless explicitly approved after shared component verification.
- `npm run build` passes after every code task.

## Self-Review

- Spec coverage: The plan covers shared drawer forms, confirmation modal, legacy sheet, mobile smoke verification, and deployment verification.
- Placeholder scan: No task contains `TBD`, `TODO`, or unspecified implementation steps.
- Type consistency: `SmsActionDrawer` keeps existing props; `SmsConfirmModal` keeps existing props; `Sheet` keeps existing props.
- Risk control: Page-level edits are explicitly blocked until reported and approved.

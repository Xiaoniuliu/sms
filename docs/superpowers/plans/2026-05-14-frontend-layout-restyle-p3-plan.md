# Frontend Layout Restyle P3 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Address finding 8 separately by converting the current frontend from card-heavy, display-oriented screens into a more restrained enterprise workbench layout without changing business behavior.

**Architecture:** Keep route structure, API calls, and workflow actions unchanged. Focus only on layout primitives, page composition, visual hierarchy, spacing, and work-surface behavior. Use the same five active personas as the design baseline.

**Tech Stack:** React, TypeScript, Tailwind utility classes, existing `AppShell`, current page components.

---

## File Map

- Modify: `D:\sms\frontend\src\components\AppShell.tsx`
- Modify: `D:\sms\frontend\src\pages\DashboardPage.tsx`
- Modify: `D:\sms\frontend\src\pages\ReportsPage.tsx`
- Modify: `D:\sms\frontend\src\pages\RectificationsPage.tsx`
- Modify: `D:\sms\frontend\src\pages\FlowShowcasePage.tsx`
- Modify: `D:\sms\frontend\src\pages\LoginPage.tsx`
- Modify: `D:\sms\frontend\src\components\ui\card.tsx` only if a safe shared variant split is needed

---

### Task 1: Define the enterprise work-surface rules in code comments or local notes

**Files:**
- Modify: `D:\sms\frontend\src\components\AppShell.tsx`
- Modify: `D:\sms\frontend\src\pages\DashboardPage.tsx`

- [ ] **Step 1: Record the visual constraints to follow**

Use this baseline:

- no landing-page style hero blocks in authenticated pages
- no card stacks for every section
- smaller radii
- shallower shadows
- list/table first, summary second
- detail pages use continuous sections, not nested cards

- [ ] **Step 2: Keep five active personas as UX baseline**

The current UX walkthroughs must remain legible for:

- 信息管理员
- 系统接口人
- 普通责任人
- 处室负责人
- 系统负责人

---

### Task 2: Restyle AppShell into a flatter enterprise container

**Files:**
- Modify: `D:\sms\frontend\src\components\AppShell.tsx`

- [ ] **Step 1: Reduce shell ornamentation**

Target changes:

- lighter shell chrome
- smaller corner radii
- less floating-card effect on nav groups
- cleaner page header alignment

- [ ] **Step 2: Make section blocks feel like navigation, not product tiles**

The sidebar should read as:

- grouped navigation rows
- subtle active state
- compact subtitle support

Not:

- stacked marketing cards

- [ ] **Step 3: Verify desktop and mobile screenshots**

Check:

- no oversized rounded panels
- no oversized paddings wasting work area

---

### Task 3: Convert DashboardPage from “card wall” to “workbench”

**Files:**
- Modify: `D:\sms\frontend\src\pages\DashboardPage.tsx`

- [ ] **Step 1: Replace the current hero/summary feel with a compact summary strip**

Keep:

- summary counts
- quick role context

Reduce:

- oversized cards
- decorative blocks

- [ ] **Step 2: Make the main region table-first**

Layout should become:

- top summary strip
- main todo table
- secondary “my reports” or current-context side panel

- [ ] **Step 3: Keep interactions unchanged**

Do not change:

- route targets
- action buttons
- permissions

---

### Task 4: Flatten ReportsPage into list + continuous detail layout

**Files:**
- Modify: `D:\sms\frontend\src\pages\ReportsPage.tsx`

- [ ] **Step 1: Reduce nested card layers**

Current problem:

- outer page card
- inner section cards
- mandatory form cards

Target:

- one stable list surface
- one stable detail surface
- inner sections use dividers and spacing instead of repeated cards

- [ ] **Step 2: Keep the report timeline readable without card stacking**

Use:

- row separators
- compact badges
- lighter blocks for comments only where needed

- [ ] **Step 3: Keep mandatory report content grouped but flatter**

`MandatorySection` should still preserve grouped reading, but visually behave closer to fieldsets than floating cards.

---

### Task 5: Flatten RectificationsPage into stage-aware work area

**Files:**
- Modify: `D:\sms\frontend\src\pages\RectificationsPage.tsx`

- [ ] **Step 1: Replace stage cards with a simpler stage rail or segmented strip**

The page should emphasize:

- current stage
- selected task
- available actions

Not a dashboard-like mosaic.

- [ ] **Step 2: Keep list and detail surfaces visually consistent with ReportsPage**

Use:

- shared spacing
- shared table/list rhythm
- shared detail section treatment

- [ ] **Step 3: Preserve task mode clarity**

Still make it obvious whether the user is in:

- 整改任务台
- 部门处理台
- 安全侧处理

but do it with headings and filters, not big decorative cards.

---

### Task 6: Simplify FlowShowcasePage and LoginPage so they stop feeling like landing pages

**Files:**
- Modify: `D:\sms\frontend\src\pages\FlowShowcasePage.tsx`
- Modify: `D:\sms\frontend\src\pages\LoginPage.tsx`

- [ ] **Step 1: Flatten flow showcase**

Keep:

- 5 flow diagrams
- source references

Reduce:

- gradient hero container
- oversized metric tiles
- large shadowed rounded cards

- [ ] **Step 2: Flatten login page**

Keep:

- current five demo accounts
- username/password login

Reduce:

- showcase-style feature blocks
- oversized radii and gradients

The page should read as an internal system entry, not a promotional surface.

---

### Task 7: Run visual verification for the restyle only

**Files:**
- Verify only

- [ ] **Step 1: Build frontend**

Run:

```powershell
& 'D:\nodejs\npm.cmd' --prefix frontend run build
```

- [ ] **Step 2: Capture key screens**

Capture at least:

- login
- workbench
- report center
- rectification page
- flow showcase

- [ ] **Step 3: Verify the following**

Expected:

- fewer stacked cards
- smaller radii
- less decorative gradient usage
- more continuous work surfaces
- no lost actions or broken page structure

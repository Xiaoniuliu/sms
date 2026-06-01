# SMS 三页前端重构 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 基于已收口的 Figma 三页基线，先重构 `报告中心/详情`、`整改详情`、`强制报告提报页` 的前端工作面，让页面风格、布局和交互靠近真实企业后台，同时保持业务、接口和字段完全不变。

**Architecture:** 这次不动后端契约，不扩功能，不改业务流。先抽一层很薄的共享工作面组件，再把三页分别改造成“列表主面 + 抽屉详情”“详情页主内容 + 右侧动作栏”“长表单 + 轻侧栏”的形态，最后用本地 build 和浏览器截图做回归验证。

**Tech Stack:** React, TypeScript, Tailwind utility classes, existing `AttachmentCenter` / `Sheet` / `Button` / `Input`, Vite build, in-app browser verification.

---

## File Structure / Working Surface

**Shared UI to create**
- `D:\sms\frontend\src\components\sms\work-surface.tsx`
  - 页面级共享工作面 primitives：页头、筛选条、内容分区、右侧动作栏、字段网格、记录列表

**Pages to modify**
- `D:\sms\frontend\src\pages\ReportsPage.tsx`
  - 改成全宽列表 + 右侧详情抽屉；详情内容按 Figma 收口
- `D:\sms\frontend\src\pages\RectificationsPage.tsx`
  - 保持详情页逻辑，但重组为主内容 + 右侧动作栏 + 标准记录区
- `D:\sms\frontend\src\pages\ReportSubmissionPage.tsx`
  - 改成长表单工作面；弱化说明板感，重组为高密度表单 + 轻侧栏

**Supporting files to verify**
- `D:\sms\frontend\src\components\ui\sheet.tsx`
- `D:\sms\frontend\src\components\AttachmentCenter.tsx`
- `D:\sms\frontend\src\lib\sms-types.ts`
- `D:\sms\frontend\src\lib\sms-display.ts`

---

### Task 1: 共享工作面组件层

**Files:**
- Create: `D:\sms\frontend\src\components\sms\work-surface.tsx`
- Modify: `D:\sms\frontend\src\pages\ReportsPage.tsx`
- Modify: `D:\sms\frontend\src\pages\RectificationsPage.tsx`
- Modify: `D:\sms\frontend\src\pages\ReportSubmissionPage.tsx`

- [ ] 抽出最小共享件：`SurfaceHeader`, `SurfaceSection`, `SurfaceSidebar`, `SurfaceFieldGrid`, `SurfaceMetaList`, `SurfaceRecordList`
- [ ] 共享件只负责布局和信息密度，不包业务逻辑
- [ ] 统一标题、说明、字段标签、记录行样式

### Task 2: 重构 ReportsPage

**Files:**
- Modify: `D:\sms\frontend\src\pages\ReportsPage.tsx`

- [ ] 列表主面改成全宽表格为主
- [ ] 右侧详情改用 `Sheet` 抽屉承载，而不是并排双栏
- [ ] 报告详情抽屉只保留真实字段、附件、时间线、真实动作
- [ ] 分派责任处室仅在真实条件命中时显示对应区块

### Task 3: 重构 RectificationsPage

**Files:**
- Modify: `D:\sms\frontend\src\pages\RectificationsPage.tsx`

- [ ] 保留当前 mode 逻辑和真实动作判定
- [ ] 页面重组为：顶部列表/选择区 + 主内容详情 + 右侧动作栏
- [ ] 审批记录和反馈记录改成更像标准记录列表
- [ ] 去掉角色说明板式表达，只用账号/阶段/动作表达

### Task 4: 重构 ReportSubmissionPage

**Files:**
- Modify: `D:\sms\frontend\src\pages\ReportSubmissionPage.tsx`

- [ ] 顶部 banner 和说明减重
- [ ] 强制报告页重组为高密度长表单
- [ ] 保留真实草稿附件区、提交前摘要确认、提交成功后正式附件区
- [ ] 提交区改成轻量右侧栏或底部固定动作带，不再像方案说明板

### Task 5: 验证与浏览器回归

**Files:**
- Verify only

- [ ] `npm --prefix frontend run build`
- [ ] 在浏览器打开这三页检查布局、抽屉、表单密度、按钮和说明文本
- [ ] 截图确认没有明显空白屏、重叠、抽屉异常、说明板残留

---

## Self-Review

**Spec coverage:** 这份计划只覆盖用户明确要求的三页代码重构，不扩到风险、审核、首页或其他模块。

**Placeholder scan:** 没有 `TODO/TBD`。每个任务都绑定到了具体文件和具体页面职责。

**Type consistency:** 所有页面继续依赖现有 `sms-types.ts` DTO 和 `smsApi` 行为；计划中没有引入新接口。

## Execution Handoff

**Plan complete and saved to `D:\sms\docs\superpowers\plans\2026-05-14-frontend-three-page-refactor-plan.md`. Two execution options:**

**1. Subagent-Driven (recommended)** - fresh subagent 分任务改页面，我逐任务 review

**2. Inline Execution** - 我在当前会话直接连续改完三页并验证

**当前我直接按 Inline Execution 开始，不再停在计划。**

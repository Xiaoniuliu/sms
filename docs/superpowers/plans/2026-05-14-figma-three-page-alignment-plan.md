# SMS 三页 Figma 对齐清理 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把 `报告详情`、`整改详情`、`强制报告提报页` 三个 Figma 页面收紧到“只表达当前后端和现有前端真实能力”的状态，删除越界功能、角色直显和与 DTO 不一致的说明文案。

**Architecture:** 这次不改代码，只改 Figma 文案层和交互说明层。以 `frontend/src/pages/*.tsx` 和 `frontend/src/lib/sms-types.ts` 为唯一页面职责与字段真相源，再反向修正 Figma。所有修改必须是“减法”或“收口”，不能新增任何后端/文档里没有的按钮、流程、字段或辅助入口。

**Tech Stack:** Figma MCP (`use_figma`, `get_screenshot`), React/TypeScript 页面源码作为对照，PowerShell 只用于读取本地前端代码与 DTO。

---

## File Structure / Working Surface

**Source of truth files**
- `D:\sms\frontend\src\pages\ReportsPage.tsx`
  - 报告中心 / 报告详情的真实动作、字段、节点文案
- `D:\sms\frontend\src\pages\RectificationsPage.tsx`
  - 整改任务台 / 整改详情的真实动作、阶段、附件与审批文案
- `D:\sms\frontend\src\pages\ReportSubmissionPage.tsx`
  - 强制报告提报页的真实表单结构、附件表达、提交行为
- `D:\sms\frontend\src\lib\sms-types.ts`
  - `ReportDetail` / `RectificationTaskDetail` / `MandatoryReportForm` DTO 真相源

**Design target**
- Figma file: `https://www.figma.com/design/FcgGkMJBVi3Ia3qU1BsUFo`
- Figma page: `02 SMS Real Pages`
- Target frames:
  - `报告详情` 节点：`3:264`
  - `整改详情` 节点：`3:493`
  - `强制报告提报页` 节点：`15:33`

**Artifacts to update**
- Create / update screenshots during validation only
- No frontend code changes in this plan

---

### Task 1: 锁定三页真实边界与禁区

**Files:**
- Read: `D:\sms\frontend\src\pages\ReportsPage.tsx`
- Read: `D:\sms\frontend\src\pages\RectificationsPage.tsx`
- Read: `D:\sms\frontend\src\pages\ReportSubmissionPage.tsx`
- Read: `D:\sms\frontend\src\lib\sms-types.ts`
- Reference: Figma `3:264`, `3:493`, `15:33`

- [ ] **Step 1: 提取三页真实动作与字段清单**

列出下列页面的“只能保留”的真实内容：

- `报告详情`
  - 当前节点
  - 当前动作
  - 明细字段
  - 时间线 / 附件 / 整改任务号
- `整改详情`
  - 当前阶段
  - 当前动作
  - 计划 / 结果 / 审批 / 验证字段
  - 审批记录 / 反馈记录
- `强制报告提报页`
  - 基础字段
  - `MandatoryReportForm` 字段分组
  - 附件区表达
  - 提交前确认 / 提交动作

- [ ] **Step 2: 明确本轮必须删除的禁区**

禁区清单必须写进执行备注里：

- 不展示 `责任人 / 处室负责人 / 信息管理员` 这类角色名作为页面显式交互主语
- 不展示“未来阶段才会出现”的动作，除非明确标成下一状态说明
- 不补 `保存草稿`、`查看附件中心`、`查看审批轨迹`、`查看提交摘要` 等当前代码没有的入口
- 不把阶段对照做成像真实 Tab / 切换器的界面
- 不加入 DTO 中没有的字段标签

- [ ] **Step 3: 记录任务完成标准**

完成标准：

- 三页所有主按钮都能在代码中找到对应行为
- 三页所有右栏/说明文字都不再把角色名当页面主语
- 三页不再出现“像功能但其实没实现”的说明性按钮
- 术语统一为：`当前节点 / 当前阶段 / 当前账号 / 当前执行人 / 当前审批账号 / 当前验证账号`

- [ ] **Step 4: 提交任务摘要给控制器**

Implementer 必须返回：

```json
{
  "status": "DONE",
  "pageTruth": {
    "reportDetail": ["..."],
    "rectificationDetail": ["..."],
    "mandatoryReport": ["..."]
  },
  "forbiddenPatterns": ["..."]
}
```

---

### Task 2: 收紧报告详情页

**Files:**
- Read: `D:\sms\frontend\src\pages\ReportsPage.tsx`
- Read: `D:\sms\frontend\src\lib\sms-types.ts`
- Modify: Figma `3:264`
- Verify: Figma screenshot `3:264`

- [ ] **Step 1: 核对报告详情真实字段**

只保留下列真实字段语义：

- 报告编号 / 状态 / 类型 / 标题 / 描述
- 当前阶段
- 当前处理人
- 系统接口人
- 当前审批负责人
- 最新整改计划摘要
- 整改任务号
- 时间线
- 强制报告模板回显（仅当 type=`MANDATORY`）

- [ ] **Step 2: 删除越界动作和角色直显**

在 Figma 中执行：

- 把 `处理角色` 改成 `当前处理节点`
- 把 `信息管理员` 这类角色主语，改成节点名，如 `报告初审`
- 所有“通过后会分派责任处室”的表达，只能作为下一状态说明，不得画成当前可操作抽屉

- [ ] **Step 3: 收紧说明型文案**

把说明文案改成与真实前端一致的短句：

- 保留：当前节点说明、动作后果说明
- 删除：泛化设计解释、未来态入口、冗余运营口吻

示例目标：

```text
当前处理节点：报告初审
当前可执行动作：初审通过、驳回报告
通过后进入责任处室分派阶段
```

- [ ] **Step 4: 生成更新后截图并自查**

验证截图时必须检查：

- 右栏没有角色名作为主标题
- 没有假的抽屉入口
- 没有 DTO 外字段

- [ ] **Step 5: 交付节点变更结果**

返回：

```json
{
  "status": "DONE",
  "frameId": "3:264",
  "removed": ["角色直显", "越界抽屉表达"],
  "kept": ["初审通过", "驳回报告", "下一状态说明"]
}
```

---

### Task 3: 收紧整改详情页

**Files:**
- Read: `D:\sms\frontend\src\pages\RectificationsPage.tsx`
- Read: `D:\sms\frontend\src\lib\sms-types.ts`
- Modify: Figma `3:493`
- Verify: Figma screenshot `3:493`

- [ ] **Step 1: 核对整改详情真实字段**

只保留下列真实字段语义：

- 任务号 / 来源报告号 / 报告标题 / 报告类型
- 状态 / 当前阶段
- 当前执行人 / 当前审批账号 / 当前验证账号
- 计划内容 / 计划完成时间
- 整改结果
- 审批记录 / 反馈记录
- allowedTransitions 对应的当前动作

- [ ] **Step 2: 删除“角色视角”表达**

在 Figma 中执行：

- 删除或改写任何“角色名 + 视角”文案
- 把“角色动作对照”改成“阶段动作对照”
- 把三个对照项改为：
  - `计划提交`
  - `计划 / 完工审批`
  - `验证关闭`

- [ ] **Step 3: 把动作区主语改成账号/阶段**

要求：

- 用 `当前账号`、`当前执行人`、`当前审批账号`、`当前验证账号`
- 不用 `责任人`、`处室负责人`、`信息管理员` 作为前端展示标题
- 审批与反馈轨迹里仅保留账号标识，不把角色名挂在每条记录前面

- [ ] **Step 4: 删除不存在的辅助功能表达**

不得出现：

- `打开附件中心`
- `查看审批轨迹`
- 像真实切换控件的角色面板

审批记录、反馈记录应继续作为正文区内容，不再额外虚构快捷入口。

- [ ] **Step 5: 生成更新后截图并自查**

验证截图时必须检查：

- 动作区不再有角色直显
- 阶段对照不像真实可切换控件
- 页面只剩真实动作与真实字段

- [ ] **Step 6: 交付节点变更结果**

返回：

```json
{
  "status": "DONE",
  "frameId": "3:493",
  "renamed": ["角色动作对照 -> 阶段动作对照"],
  "removed": ["角色视角表达", "虚构辅助入口"]
}
```

---

### Task 4: 收紧强制报告提报页

**Files:**
- Read: `D:\sms\frontend\src\pages\ReportSubmissionPage.tsx`
- Read: `D:\sms\frontend\src\lib\sms-types.ts`
- Modify: Figma `15:33`
- Verify: Figma screenshot `15:33`

- [ ] **Step 1: 核对真实表单结构**

只保留这两层：

- 共有基础字段：
  - 标题
  - 事件时间
  - 航班号
  - 机号
  - 危险品类别
  - 货物类型
- `MandatoryReportForm` 分组字段：
  - 受理信息
  - 航空器信息
  - 飞行与气象信息
  - 飞行阶段与飞行性质
  - 事件类型
  - 事件说明
  - 维修工程信息
  - 利用率与签署信息

- [ ] **Step 2: 删除未实现辅助入口**

确认 Figma 中不出现：

- `保存草稿`
- `查看附件草稿`
- `查看提交摘要`

右栏只允许保留：

- `提交强制报告`
- 附件区说明
- 提交前检查 / 提交确认

- [ ] **Step 3: 把说明文案压成真实页面口吻**

目标口吻：

- 说明字段如何填写
- 说明提交时会校验必填项
- 说明可上传佐证材料
- 不再出现“设计策略”“结构化扩展字段存储”等偏方案板口吻

示例目标：

```text
模板信息
当前页按固定模板采集事件信息，提交时校验必填项。

附件区
可先上传佐证材料，提交后自动关联到正式报告。
```

- [ ] **Step 4: 生成更新后截图并自查**

验证截图时必须检查：

- 右栏只有真实提交动作
- 没有额外辅助按钮
- 字段名与 `MandatoryReportForm` 保持一致

- [ ] **Step 5: 交付节点变更结果**

返回：

```json
{
  "status": "DONE",
  "frameId": "15:33",
  "removed": ["草稿类额外按钮", "方案板口吻说明"],
  "kept": ["提交强制报告", "附件区说明", "提交前检查"]
}
```

---

### Task 5: 跨页一致性复核与截图验收

**Files:**
- Verify: Figma `3:264`
- Verify: Figma `3:493`
- Verify: Figma `15:33`
- Update: `D:\sms\docs\superpowers\specs\2026-05-13-frontend-backend-doc-alignment.md` (only if alignment notes need explicit record)

- [ ] **Step 1: 做一次三页术语扫描**

必须统一的词：

- `当前处理节点`
- `当前阶段`
- `当前账号`
- `当前执行人`
- `当前审批账号`
- `当前验证账号`
- `阶段动作对照`

不得再出现：

- `角色名 + 视角`
- `处理角色`
- `角色动作对照`

- [ ] **Step 2: 做一次三页“假功能”扫描**

逐页确认没有：

- 假 Tab
- 假抽屉入口
- 假快捷入口
- 假草稿按钮
- 假附件中心入口
- 假审批轨迹入口

- [ ] **Step 3: 输出最终三张截图**

必须输出：

- `报告详情` 最新截图
- `整改详情` 最新截图
- `强制报告提报页` 最新截图

- [ ] **Step 4: 记录验收结论**

验收结论模板：

```json
{
  "status": "DONE",
  "screens": [
    { "id": "3:264", "name": "报告详情", "result": "PASS" },
    { "id": "3:493", "name": "整改详情", "result": "PASS" },
    { "id": "15:33", "name": "强制报告提报页", "result": "PASS" }
  ],
  "notes": [
    "未新增后端/文档之外功能",
    "已去除角色直显",
    "字段与 DTO 对齐"
  ]
}
```

---

## Self-Review

**Spec coverage:** 本计划覆盖了用户刚要求的三件事：继续只收这三页、删除角色直显、再反查一遍字段级内容并收掉与现有代码/DTO 不一致的文案。

**Placeholder scan:** 计划中没有使用 `TODO/TBD/以后再补` 之类占位语。每个任务都给了明确文件、明确页面节点、明确禁区和明确交付格式。

**Type consistency:** 所有字段和页面名称均与当前源码一致：`ReportDetail`、`RectificationTaskDetail`、`MandatoryReportForm`、`ReportsPage.tsx`、`RectificationsPage.tsx`、`ReportSubmissionPage.tsx`。

## Execution Handoff

**Plan complete and saved to `D:\sms\docs\superpowers\plans\2026-05-14-figma-three-page-alignment-plan.md`. Two execution options:**

**1. Subagent-Driven (recommended)** - 我 dispatch 一个 fresh subagent 一次做一个任务，任务后做 review，再推进下一项

**2. Inline Execution** - 我在当前会话里直接逐项执行，做到检查点再给你看

**你已经指定用 Subagent 方式，所以我下一步就按这份 plan 开始逐任务 dispatch。**

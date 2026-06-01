# SMS 二期 TDD 切片计划

## 1. 使用规则

- 每个切片都按 `Red -> Green -> Refactor -> MySQL 验证 -> Playwright 2 轮 -> 一期主流程回归 1 轮` 执行。
- 当前切片未达到完成标准，禁止进入下一个切片。
- 每个切片完成后，必须回写：
  - `D:\sms\2026-04-22-sms-phase2-progress.md`
  - `D:\sms\NEXT-STEP-HANDOFF.md`（如有重要结论）

## 2. 切片模板

- `切片编号`
- `功能名称`
- `目标用户`
- `业务目标`
- `前置依赖`
- `涉及菜单/页面`
- `后端接口`
- `数据库变更`
- `后端测试`
- `Playwright 场景`
- `验收标准`
- `阻塞下一个切片的条件`

## 3. Gate 切片

### G0 一期回归与测试基线

- 目标用户：开发、测试、产品
- 业务目标：固定一期主流程、首页待办、基础配置页的回归基线
- 前置依赖：一期正式基线备份完成
- 涉及页面：首页、安全报告、整改闭环、基础数据、系统管理
- 后端接口：一期现有全部核心接口
- 数据库变更：无
- 后端测试：
  - 一期主流程状态机集成测试
  - 角色矩阵与非法操作拦截
- Playwright：
  - `phase1-core-report-flow.mjs`
  - `phase1-home-and-todos.mjs`
  - `phase1-foundation-smoke.mjs`
- 验收标准：
  - `mvn test`
  - `tsc -b`
  - `vite build`
  - 3 条基线脚本通过

### G1 首页与菜单重构

- 业务目标：首页去子菜单化，个人视角功能收回首页内部
- 前置依赖：G0
- 涉及页面：首页、左侧菜单
- Playwright：
  - `gate-navigation-home.mjs`
- 验收标准：
  - 首页不再有“我的待办/我的报告”左侧子菜单
  - 首页内部可直达 3 个功能区块

### G2 路由与页面框架

- 业务目标：从手工切页迁移到统一路由和页面骨架
- 前置依赖：G1
- 涉及页面：全站
- Playwright：
  - `gate-navigation-home.mjs`
- 验收标准：
  - 刷新不丢页面
  - 页面骨架一致

### G3 公司/部门/处室/人员模型

- 业务目标：建立二期真实单位模型
- 前置依赖：G2
- 涉及页面：基础数据 / 公司结构
- 后端接口：
  - `/api/company-structure/tree`
  - `/api/departments`
  - `/api/offices`
- Playwright：
  - `gate-company-structure.mjs`
- 验收标准：
  - 支持新建部门
  - 支持新建处室
  - 支持处室纳入部门
  - 支持绑定部门负责人和处室负责人

### G4 用户管理与默认角色

- 业务目标：支持结构岗位、业务角色、多角色并集展示与默认角色自动分配
- 前置依赖：G3
- 涉及页面：基础数据 / 用户管理
- 后端接口：
  - `/api/users`
  - `/api/users/{username}/structural-post`
  - `/api/users/{username}/business-roles`
- Playwright：
  - `gate-user-role-auth.mjs`
- 验收标准：
  - 普通员工默认 `EMPLOYEE + REPORTER`
  - 多角色用户菜单按权限并集展示

### G5 认证/当前用户/数据范围

- 业务目标：统一当前用户上下文，服务端承担数据范围过滤
- 前置依赖：G4
- 后端接口：
  - `/api/auth/me`
- Playwright：
  - `gate-user-role-auth.mjs`
- 验收标准：
  - 前端不再本地拼角色语义
  - 无权限页面不可见或被拦截

### G6 统一待办

- 业务目标：首页和待办页统一走服务端待办接口
- 前置依赖：G5
- 后端接口：
  - `/api/workbench/summary`
  - `/api/workbench/todos`
- Playwright：
  - `gate-workbench.mjs`
- 验收标准：
  - 待办都带标题、编号、角色提示和跳转目标

### G7 钉钉同步与映射纳入

- 业务目标：实现全量层级同步和系统映射纳入
- 前置依赖：G6
- 后端接口：
  - `/api/integrations/dingtalk/sync/full`
  - `/api/integrations/dingtalk/sync/nodes`
  - `/api/integrations/dingtalk/sync/bind-office`
  - `/api/integrations/dingtalk/sync/bind-user`
- Playwright：
  - `gate-dingtalk-sync.mjs`
- 验收标准：
  - 当前公司两层钉钉结构可纳入系统三层模型

## 4. 风险管理切片

### R1 危险源库

- Playwright：`risk-hazard-library.mjs`
- 验收标准：新增、编辑、停用、筛选可用

### R2 风险台账与来源转化

- Playwright：`risk-register.mjs`
- 验收标准：支持手工创建、报告转风险、审核问题转风险

### R3 风险评估与高风险审批

- Playwright：`risk-register.mjs`
- 验收标准：高风险不可绕过审批，审批驳回后必须退回风险评估重新提交

### R4 控制措施执行与验证

- Playwright：`risk-action-review.mjs`
- 验收标准：措施执行、结果提交、验证驳回、重新提交全闭环

### R5 风险复评与归档

- Playwright：`risk-action-review.mjs`
- 验收标准：风险复评不可跳过，复评不可接受时必须回退控制措施阶段

## 5. 审核监督切片

### A1 审核计划

- Playwright：`audit-plan-template.mjs`
- 验收标准：计划可新建、编辑、发布、关闭

### A2 检查模板

- Playwright：`audit-plan-template.mjs`
- 验收标准：模板可维护、复制、启停

### A3 现场检查与问题生成

- Playwright：`audit-execution-finding.mjs`
- 验收标准：检查项、证据、问题单可追溯

### A4 审核问题整改联动

- Playwright：`audit-execution-finding.mjs`
- 验收标准：审核问题复用一期整改双审批链，问题状态与整改任务状态联动

### A5 抽查复核与关闭

- Playwright：`audit-recheck.mjs`
- 验收标准：审核验证关闭后方可抽查复核，抽查失败可重开，复核记录留痕

## 6. 事件调查与经验反馈切片

### E1 事件登记与分级

- Playwright：`event-register-team.mjs`
- 验收标准：事件可登记、分级、指派调查组长

### E2 调查团队、证据、时间线

- Playwright：
  - `event-register-team.mjs`
  - `event-investigation-report.mjs`
- 验收标准：团队、证据、时间线完整留痕

### E3 原因分析与调查报告

- Playwright：`event-investigation-report.mjs`
- 验收标准：调查报告可提交、可审批

### E4 调查措施联动整改

- Playwright：`event-investigation-report.mjs`
- 验收标准：
  - 调查报告审批通过后才能生成调查措施。
  - 调查措施必须复用一期整改任务引擎，来源类型为 `EVENT_ACTION`。
  - 措施链路必须覆盖部门接收、内部分派、提交措施计划、计划审批、措施实施、提交措施结果、完工审批、事件验证关闭。
  - 计划审批驳回应退回提交措施计划；完工审批和事件验证驳回应退回措施实施。
  - 事件存在未关闭措施时，不允许直接关闭事件或生成可发布反馈。

### E5 经验反馈审核发布

- Playwright：`feedback-publish.mjs`
- 验收标准：
  - 只有事件措施全部验证关闭后，才能从事件生成反馈草稿。
  - 反馈草稿必须有反馈编辑人和反馈审核人。
  - 反馈编辑人提交审核后，审核人可以通过或驳回。
  - 审核驳回应退回反馈编辑阶段，不允许直接发布。
  - 审核通过后才能发布；发布后才能归档。
  - 反馈记录预留后续流出字段，但二期不实现培训、知识库、安全通告等下游流转。

## 7. 总回归切片

### F0 全量总回归

- 目标用户：开发、测试、产品
- 业务目标：一期和二期核心流程同时通过
- 前置依赖：G0-G7、R1-R5、A1-A5、E1-E5 全部完成
- 涉及页面：全站
- 后端测试：
  - 全状态机
  - 多角色并集
  - 数据范围正反用例
- Playwright：
  - `playwright-full-audit.mjs`
- 验收标准：
  - MySQL 实机 3 轮
  - Playwright 3 轮
  - 除强制报告模板外全站无英文残留

# SMS 二期开发进度

## 1. 使用规则

- 每完成一个切片，立即回写本文件。
- 只有在以下项目全部通过后，切片才可标记为“已完成”：
  - `mvn test`
  - `tsc -b`
  - `vite build`
  - 当前切片 Playwright 至少 2 轮
  - 一期主流程回归至少 1 轮
- 未通过验收的切片，不进入下一个切片。

## 2. 二期起点基线

- Git 分支：`main`
- 基线 Tag：`phase1-baseline-20260422`
- 保护分支：`backup/phase1-baseline-20260422`
- 基线 Head：`b4300b936819ea568c43cfcdaa2b7f723593d11d`
- 目录快照：`D:\sms-backups\phase1-baseline-20260422-232833`
- Git Bundle：`D:\sms-backups\phase1-baseline-20260422-232833\git\phase1-baseline-20260422.bundle`
- MySQL 全量导出：`D:\sms-backups\phase1-baseline-20260422-232833\db\sms-full.sql`
- MySQL 结构导出：`D:\sms-backups\phase1-baseline-20260422-232833\db\sms-schema-only.sql`

## 3. 切片总表

| 切片 | 名称 | 状态 | 最近更新 |
| --- | --- | --- | --- |
| G0 | 一期回归与测试基线 | 已完成 | 2026-04-23 |
| G1 | 首页与菜单重构 | 已完成 | 2026-04-23 |
| G2 | 路由与页面框架标准化 | 已完成 | 2026-04-23 |
| G3 | 公司/部门/处室/人员模型 | 已完成 | 2026-04-23 |
| G4 | 用户管理与默认角色策略 | 已完成 | 2026-04-23 |
| G5 | 认证/当前用户上下文/数据范围 | 已完成 | 2026-04-23 |
| G6 | 统一待办 | 已完成 | 2026-04-23 |
| G7 | 钉钉同步与映射纳入 | 已完成 | 2026-04-23 |
| R1 | 危险源库 | 已完成 | 2026-04-23 |
| R2 | 风险台账与来源转化 | 已完成 | 2026-04-23 |
| R3 | 风险评估与高风险审批 | 已完成 | 2026-04-23 |
| R4 | 控制措施执行与验证 | 已完成 | 2026-04-23 |
| R5 | 风险复评与归档 | 已完成 | 2026-04-23 |
| A1 | 审核计划 | 已完成 | 2026-04-23 |
| A2 | 检查模板 | 已完成 | 2026-04-23 |
| A3 | 现场检查与问题生成 | 已完成 | 2026-04-23 |
| A4 | 审核问题整改联动 | 已完成 | 2026-04-23 |
| A5 | 抽查复核与关闭 | 已完成 | 2026-04-23 |
| E1 | 事件登记与分级 | 已完成 | 2026-04-23 |
| E2 | 调查团队、证据、时间线 | 已完成 | 2026-04-23 |
| E3 | 原因分析与调查报告 | 已完成 | 2026-04-23 |
| E4 | 调查措施联动整改 | 已完成 | 2026-04-23 |
| E5 | 经验反馈发布 | 已完成 | 2026-04-23 |
| F0 | 全量总回归 | 未开始 | - |

## 4. 开发记录

### 2026-04-22 23:30 基线与文档准备

- 完成一期正式基线固化：
  - `phase1-baseline-20260422`
  - `backup/phase1-baseline-20260422`
  - 目录快照、bundle、MySQL 导出
- 创建二期主文档与 6 份实施细化文档。
- 创建本进度文档。

### 2026-04-23 00:10 G0 已完成

- 新增一期保底回归脚本：
  - `D:\sms\frontend\scripts\phase1-core-report-flow.mjs`
  - `D:\sms\frontend\scripts\phase1-home-and-todos.mjs`
  - `D:\sms\frontend\scripts\phase1-foundation-smoke.mjs`
- 验证通过：
  - `mvn test`
  - `vite build`
  - 上述 3 条基线脚本

### 2026-04-23 00:20 G1 已完成

- 首页去子菜单化，`工作台 / 我的待办 / 我的报告` 收回首页内部。
- 重构菜单与首页导航：
  - `D:\sms\frontend\src\lib\sms-access.ts`
  - `D:\sms\frontend\src\components\AppShell.tsx`
  - `D:\sms\frontend\src\pages\DashboardPage.tsx`
  - `D:\sms\frontend\src\App.tsx`
- 新增验收脚本：
  - `D:\sms\frontend\scripts\gate-navigation-home.mjs`

### 2026-04-23 02:30 G2-G7 第一大阶段已完成

#### G2 路由与页面框架标准化

- 切换到 `react-router-dom + HashRouter`
- 新增统一路由定义：
  - `D:\sms\frontend\src\lib\sms-routes.ts`
- 首页、报告中心、整改闭环、基础数据、系统管理全部接入统一路由。

#### G3 公司/部门/处室/人员模型

- 新增：
  - `D:\sms\src\main\java\com\cargoair\sms\identity\api\CompanyStructureController.java`
  - `D:\sms\src\main\java\com\cargoair\sms\identity\application\CompanyStructureService.java`
  - `D:\sms\frontend\src\pages\CompanyStructurePage.tsx`
- 支持：
  - 新建部门
  - 新建处室
  - 将处室纳入部门
  - 绑定部门负责人
  - 绑定处室负责人

#### G4 用户管理与默认角色

- 新增正式用户管理页：
  - `D:\sms\frontend\src\pages\UserManagementPage.tsx`
- 支持：
  - 公司/部门/处室归属
  - 结构岗位
  - 业务角色
  - 默认角色自动分配
- 普通员工默认：
  - `EMPLOYEE`
  - `REPORTER`

#### G5 认证/当前用户/数据范围

- `/api/auth/me` 扩展返回：
  - `companyId`
  - `departmentId`
  - `officeId`
  - `structuralPosts`
  - `businessRoles`
  - `permissions`
  - `dataScopes`

#### G6 统一待办

- 新增接口：
  - `/api/workbench/summary`
  - `/api/workbench/todos`
- 首页与待办页改为统一待办数据源，不再前端拼装报告与整改列表。

#### G7 钉钉同步与映射纳入

- 新增：
  - `D:\sms\src\main\java\com\cargoair\sms\dingtalk\application\DingTalkSyncService.java`
  - `D:\sms\src\main\java\com\cargoair\sms\dingtalk\repository\DingTalkSyncNodeRepository.java`
  - `D:\sms\frontend\src\pages\DingTalkSyncPage.tsx`
- 支持：
  - 全量同步
  - 同步节点查看
  - 处室映射绑定
  - 人员映射绑定

#### G2-G7 验证结果

- `mvn test`
- `tsc -b`
- `vite build`
- 一期回归：
  - `phase1-core-report-flow.mjs`
  - `phase1-home-and-todos.mjs`
  - `phase1-foundation-smoke.mjs`
  - `gate-navigation-home.mjs`
- Gate 脚本两轮通过：
  - `gate-company-structure.mjs`
  - `gate-user-role-auth.mjs`
  - `gate-workbench.mjs`
  - `gate-dingtalk-sync.mjs`

### 2026-04-23 05:55 G6 回归修复：首页“我的待办”错误串扰

- 修复首页 `我的待办` 与 `我的报告` 共用错误状态的问题。
- 修复文件：
  - `D:\sms\frontend\src\components\home\HomePrimaryCards.tsx`
  - `D:\sms\frontend\scripts\gate-workbench.mjs`
- 验证通过：
  - `tsc -b`
  - `vite build`
  - `gate-workbench.mjs`
  - `phase1-home-and-todos.mjs`

### 2026-04-23 06:35 R1-R5 风险管理已完成

- 文档口径：
  - 风险闭环统一按“建档/来源转化 -> 提交评估 -> 高风险审批 -> 下发措施 -> 提交措施结果 -> 验证措施 -> 风险复评 -> 归档”表达
  - 高风险审批驳回退回风险评估，措施验证驳回退回措施执行，复评不可接受退回控制措施
- 前端页面：
  - `D:\sms\frontend\src\pages\RiskHazardsPage.tsx`
  - `D:\sms\frontend\src\pages\RiskRegisterPage.tsx`
  - `D:\sms\frontend\src\pages\RiskActionsPage.tsx`
  - `D:\sms\frontend\src\pages\RiskReviewsPage.tsx`
  - `D:\sms\frontend\src\lib\risk-display.ts`
- 后端实现：
  - `D:\sms\src\main\java\com\cargoair\sms\risk\application\RiskApplicationService.java`
  - `D:\sms\src\main\java\com\cargoair\sms\risk\api\RiskController.java`
  - `D:\sms\src\main\java\com\cargoair\sms\risk\domain\*`
  - `D:\sms\src\main\java\com\cargoair\sms\risk\repository\*`
  - `D:\sms\src\test\java\com\cargoair\sms\RiskManagementIntegrationTests.java`
- Playwright 两轮：
  - `risk-hazard-library.mjs`：`HZ-202604-0007`、`HZ-202604-0008`
  - `risk-register.mjs`：`RK-202604-0018`、`RK-202604-0022`
  - `risk-action-review.mjs`：`RK-202604-0021`、`RK-202604-0025`
- 一期回归：
  - `phase1-core-report-flow.mjs`：`SR-202604-0090 / RT-202604-0040`
  - `phase1-home-and-todos.mjs`
  - `phase1-foundation-smoke.mjs`

### 2026-04-23 09:30 A1-A5 审核监督已完成

- 文档口径：
  - 审核问题整改统一复用一期双审批整改链
  - 审核闭环统一按“下发整改 -> 提交整改计划 -> 计划审批 -> 整改实施 -> 完工审批 -> 审核验证关闭 -> 抽查复核”表达
- 前端页面：
  - `D:\sms\frontend\src\pages\AuditPlansPage.tsx`
  - `D:\sms\frontend\src\pages\AuditTemplatesPage.tsx`
  - `D:\sms\frontend\src\pages\AuditExecutionsPage.tsx`
  - `D:\sms\frontend\src\pages\AuditRechecksPage.tsx`
  - `D:\sms\frontend\src\lib\audit-display.ts`
- 后端实现：
  - `D:\sms\src\main\java\com\cargoair\sms\audit\application\AuditApplicationService.java`
  - `D:\sms\src\main\java\com\cargoair\sms\audit\api\AuditController.java`
  - `D:\sms\src\main\java\com\cargoair\sms\audit\domain\*`
  - `D:\sms\src\main\java\com\cargoair\sms\audit\repository\*`
  - `D:\sms\src\test\java\com\cargoair\sms\AuditManagementIntegrationTests.java`
- 本地对齐脚本：
  - `D:\sms\ops\mysql\align-audit-module-local.sql`
- Playwright 两轮：
  - `audit-plan-template.mjs`：`AP-202604-0001`、`AP-202604-0006`
  - `audit-execution-finding.mjs`：`AF-202604-0001`、`AF-202604-0005`
  - `audit-recheck.mjs`：`AF-202604-0004`、`AF-202604-0006`
- 一期回归：
  - `phase1-core-report-flow.mjs`：`SR-202604-0092 / RT-202604-0043`
  - `phase1-home-and-todos.mjs`
  - `phase1-foundation-smoke.mjs`

### 2026-04-23 09:55 E1-E5 事件调查与经验反馈已完成

#### E1 事件登记与分级

- 完成前后端闭环：
  - 事件登记
  - 事件分级
  - 指派调查组长
- 关键页面：
  - `D:\sms\frontend\src\pages\EventRegisterPage.tsx`
- 对应脚本：
  - `D:\sms\frontend\scripts\event-register-team.mjs`

#### E2 调查团队、证据、时间线

- 完成：
  - 调查团队成员维护
  - 证据录入
  - 时间线记录
- 关键页面：
  - `D:\sms\frontend\src\pages\EventInvestigationsPage.tsx`
- 对应脚本：
  - `D:\sms\frontend\scripts\event-register-team.mjs`
  - `D:\sms\frontend\scripts\event-investigation-report.mjs`

#### E3 原因分析与调查报告

- 完成：
  - 原因分析
  - 调查报告提交
  - 调查报告审批
- 对应脚本：
  - `D:\sms\frontend\scripts\event-investigation-report.mjs`

#### E4 调查措施联动整改

- 完成：
  - 从事件调查生成措施
  - 调查措施联动整改任务
  - 措施关闭后事件自动推进到经验反馈阶段
- 关键后端修补：
  - `D:\sms\src\main\java\com\cargoair\sms\rectification\application\RectificationApplicationService.java`
  - 支持 `EVENT_ACTION` 来源的整改任务标题和详情贯穿

#### E5 经验反馈发布

- 完成：
  - 从事件生成经验反馈
  - 审核
  - 发布
  - 归档
  - 事件随反馈归档闭环关闭
- 关键页面：
  - `D:\sms\frontend\src\pages\FeedbacksPage.tsx`
- 对应脚本：
  - `D:\sms\frontend\scripts\feedback-publish.mjs`

#### 事件模块配套补齐

- 后端：
  - `D:\sms\src\main\java\com\cargoair\sms\event\application\EventApplicationService.java`
  - `D:\sms\src\main\java\com\cargoair\sms\event\api\EventModuleController.java`
  - `D:\sms\src\main\java\com\cargoair\sms\event\domain\*`
  - `D:\sms\src\main\java\com\cargoair\sms\event\repository\*`
  - `D:\sms\src\test\java\com\cargoair\sms\EventInvestigationIntegrationTests.java`
- 前端：
  - `D:\sms\frontend\src\lib\event-display.ts`
  - `D:\sms\frontend\src\lib\sms-api.ts`
  - `D:\sms\frontend\src\lib\sms-types.ts`
  - `D:\sms\frontend\src\components\home\HomePrimaryCards.tsx`
  - `D:\sms\frontend\src\pages\MyTodosPage.tsx`
- 本地 MySQL 对齐：
  - `D:\sms\ops\mysql\align-event-module-local.sql`
- 本轮同时修复：
  - 本地 MySQL 事件模块未对齐导致的 `/api/events` 500
  - `8080` 上旧后端未重启导致代码与数据库不一致的问题
  - Playwright 事件脚本写入乱码测试标题的问题

#### E1-E5 验证结果

- 后端：
  - `mvn test`
  - `EventInvestigationIntegrationTests` 通过
- 前端：
  - `tsc -b`
  - `vite build`
- 事件 Playwright 第 1 轮：
  - `event-register-team.mjs`：`EV-202604-0001`
  - `event-investigation-report.mjs`：`EV-202604-0002`
  - `feedback-publish.mjs`：`FB-202604-0001`
- 事件 Playwright 第 2 轮：
  - `event-register-team.mjs`：`EV-202604-0006`
  - `event-investigation-report.mjs`：`EV-202604-0004`
  - `feedback-publish.mjs`：`FB-202604-0002`
- 一期回归：
  - `phase1-core-report-flow.mjs`：`SR-202604-0094 / RT-202604-0048`
  - `phase1-home-and-todos.mjs`
  - `phase1-foundation-smoke.mjs`

#### 结论

- `E1-E5` 已完成并达到切片验收标准。
- 二期当前进入最后阶段：`F0 全量总回归`。

## 5. 当前验证结果

最近一轮已通过：

- 后端：`mvn test`
- 前端：
  - `node D:\sms\frontend\node_modules\typescript\bin\tsc -b`
  - `node D:\sms\frontend\node_modules\vite\bin\vite.js build`
- 一期回归：
  - `phase1-core-report-flow.mjs`
  - `phase1-home-and-todos.mjs`
  - `phase1-foundation-smoke.mjs`
- 风险模块两轮 Playwright
- 审核模块两轮 Playwright
- 事件模块两轮 Playwright

## 6. 本地环境

- 工作目录：`D:\sms`
- 后端：`http://localhost:8080`
- 前端：`http://localhost:5173`
- MySQL：
  - 库：`sms`
  - 用户：`root`
  - 密码：`admin123`

后端最新运行日志：

- `D:\sms\target\mysql-8080.log`
- `D:\sms\target\mysql-8080.err.log`

## 7. 下一步建议

下一切片从：

1. `F0` 全量总回归

执行规则继续保持：

- 先跑模块级脚本
- 再跑全量 Playwright
- 再跑一期主流程保底回归
- 完成后继续回写：
  - `D:\sms\2026-04-22-sms-phase2-progress.md`
  - `D:\sms\NEXT-STEP-HANDOFF.md`
## 8. 2026-04-23 F0 全量总回归已完成

- `playwright-full-audit.mjs` 已改为编排现有分阶段脚本的总巡检入口，不再依赖过期的旧路由和旧选择器。
- F0 已完成 3 轮顺序回归，全部通过。
- 3 轮回归覆盖：
  - 一期主流程
  - Gate 平台基线
  - 风险管理
  - 审核监督
  - 事件调查
  - 经验反馈
- 本轮 F0 通过样例：
  - 一期主流程：`SR-202604-0100 / RT-202604-0055`、`SR-202604-0104 / RT-202604-0059`、`SR-202604-0108 / RT-202604-0063`
  - Gate：`PWDEPT828991 / PWOFF828991`、`phase2.user.834637`、`dtsync.user.844568`
  - 风险：`HZ-202604-0010`、`RK-202604-0030`、`RK-202604-0033`
  - 审核：`AP-202604-0012`、`AF-202604-0009`、`AF-202604-0010`
  - 事件/反馈：`EV-202604-0013`、`EV-202604-0014`、`FB-202604-0005`
- 本轮验证结果：
  - `mvn test`
  - `tsc -b`
  - `vite build`
  - `playwright-full-audit.mjs` 3 轮通过
- 下一步：进入二期整体 code review，并按严重度收敛剩余风险。

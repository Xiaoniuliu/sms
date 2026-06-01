# SMS 项目接手说明

## 1. 当前结论

项目当前已经完成：

- 一期安全信息报告主流程正式闭环：
  - 报告提交
  - 初审
  - 分派责任部门接口人
  - 部门接收
  - 内部分派
  - 整改计划
  - 计划审批
  - 整改实施
  - 完工审批
  - 安全验证
  - 关闭
- 二期第一大阶段 `G2-G7` 已完成
- 二期第二大阶段 `R1-R5 风险管理` 已完成
- 二期第三大阶段 `A1-A5 审核监督` 已完成
- 二期第四大阶段 `E1-E5 事件调查与经验反馈` 已完成

当前下一步起点：

- `F0 全量总回归`

二期统一进度记录文件：

- [D:\sms\2026-04-22-sms-phase2-progress.md](/D:/sms/2026-04-22-sms-phase2-progress.md)

## 2. 一期基线

- Git Tag：`phase1-baseline-20260422`
- 保护分支：`backup/phase1-baseline-20260422`
- 基线 Head：`b4300b936819ea568c43cfcdaa2b7f723593d11d`
- 目录快照：`D:\sms-backups\phase1-baseline-20260422-232833`
- Git Bundle：`D:\sms-backups\phase1-baseline-20260422-232833\git\phase1-baseline-20260422.bundle`
- MySQL 全量导出：`D:\sms-backups\phase1-baseline-20260422-232833\db\sms-full.sql`
- MySQL 结构导出：`D:\sms-backups\phase1-baseline-20260422-232833\db\sms-schema-only.sql`

## 3. 二期文档入口

- [D:\sms\2026-04-22-sms-phase2-implementation-plan.md](/D:/sms/2026-04-22-sms-phase2-implementation-plan.md)
- [D:\sms\docs\sms-phase2-company-role-model.md](/D:/sms/docs/sms-phase2-company-role-model.md)
- [D:\sms\docs\sms-phase2-role-flow-matrix.md](/D:/sms/docs/sms-phase2-role-flow-matrix.md)
- [D:\sms\docs\sms-phase2-api-design.md](/D:/sms/docs/sms-phase2-api-design.md)
- [D:\sms\docs\sms-phase2-database-design.md](/D:/sms/docs/sms-phase2-database-design.md)
- [D:\sms\docs\sms-phase2-tdd-slice-plan.md](/D:/sms/docs/sms-phase2-tdd-slice-plan.md)
- [D:\sms\docs\sms-phase2-playwright-acceptance.md](/D:/sms/docs/sms-phase2-playwright-acceptance.md)

## 4. 已完成范围

### 4.1 一期

- 一期主流程代码、权限、菜单、页面、文档已对齐。
- 登录、匿名报告、强制报告、附件中心已落地。
- 首页、报告中心、整改闭环、基础数据、系统管理可用。
- 一期核心浏览器回归脚本稳定可跑：
  - `D:\sms\frontend\scripts\phase1-core-report-flow.mjs`
  - `D:\sms\frontend\scripts\phase1-home-and-todos.mjs`
  - `D:\sms\frontend\scripts\phase1-foundation-smoke.mjs`

### 4.2 二期 Gate（G2-G7）

已完成：

- `G2` 路由与页面框架标准化
- `G3` 公司/部门/处室/人员模型
- `G4` 用户管理与默认角色
- `G5` 认证/当前用户上下文/数据范围
- `G6` 统一待办
- `G7` 钉钉同步与映射纳入

关键文件：

- `D:\sms\frontend\src\lib\sms-routes.ts`
- `D:\sms\frontend\src\pages\CompanyStructurePage.tsx`
- `D:\sms\frontend\src\pages\UserManagementPage.tsx`
- `D:\sms\frontend\src\pages\DingTalkSyncPage.tsx`
- `D:\sms\src\main\java\com\cargoair\sms\identity\*`
- `D:\sms\src\main\java\com\cargoair\sms\dingtalk\*`
- `D:\sms\src\main\java\com\cargoair\sms\workbench\*`

### 4.3 二期风险管理（R1-R5）

已完成：

- `R1` 危险源库
- `R2` 风险台账与来源转化
- `R3` 风险评估与高风险审批
- `R4` 控制措施执行与验证
- `R5` 风险复评与归档

当前统一口径：

- 风险闭环按“建档/来源转化 -> 提交评估 -> 高风险审批 -> 下发措施 -> 提交措施结果 -> 验证措施 -> 风险复评 -> 归档”描述。
- 高风险审批驳回退回风险评估；措施验证驳回退回措施执行；复评不可接受退回控制措施。

关键前端文件：

- `D:\sms\frontend\src\pages\RiskHazardsPage.tsx`
- `D:\sms\frontend\src\pages\RiskRegisterPage.tsx`
- `D:\sms\frontend\src\pages\RiskActionsPage.tsx`
- `D:\sms\frontend\src\pages\RiskReviewsPage.tsx`
- `D:\sms\frontend\src\lib\risk-display.ts`

关键后端文件：

- `D:\sms\src\main\java\com\cargoair\sms\risk\application\RiskApplicationService.java`
- `D:\sms\src\main\java\com\cargoair\sms\risk\api\RiskController.java`
- `D:\sms\src\main\java\com\cargoair\sms\risk\domain\*`
- `D:\sms\src\main\java\com\cargoair\sms\risk\repository\*`
- `D:\sms\src\test\java\com\cargoair\sms\RiskManagementIntegrationTests.java`

本地对齐脚本：

- `D:\sms\ops\mysql\align-local-schema.sql`

### 4.4 二期审核监督（A1-A5）

已完成：

- `A1` 审核计划
- `A2` 检查模板
- `A3` 现场检查与问题生成
- `A4` 审核问题整改联动
- `A5` 抽查复核与关闭

当前统一口径：

- 审核问题整改统一复用一期双审批整改链。
- 审核闭环按“下发整改 -> 提交整改计划 -> 计划审批 -> 整改实施 -> 完工审批 -> 审核验证关闭 -> 抽查复核”描述。

关键前端文件：

- `D:\sms\frontend\src\pages\AuditPlansPage.tsx`
- `D:\sms\frontend\src\pages\AuditTemplatesPage.tsx`
- `D:\sms\frontend\src\pages\AuditExecutionsPage.tsx`
- `D:\sms\frontend\src\pages\AuditRechecksPage.tsx`
- `D:\sms\frontend\src\lib\audit-display.ts`

关键后端文件：

- `D:\sms\src\main\java\com\cargoair\sms\audit\application\AuditApplicationService.java`
- `D:\sms\src\main\java\com\cargoair\sms\audit\api\AuditController.java`
- `D:\sms\src\main\java\com\cargoair\sms\audit\domain\*`
- `D:\sms\src\main\java\com\cargoair\sms\audit\repository\*`
- `D:\sms\src\test\java\com\cargoair\sms\AuditManagementIntegrationTests.java`

本地对齐脚本：

- `D:\sms\ops\mysql\align-audit-module-local.sql`

### 4.5 二期事件调查与经验反馈（E1-E5）

已完成：

- `E1` 事件登记与分级
- `E2` 调查团队、证据、时间线
- `E3` 原因分析与调查报告
- `E4` 调查措施联动整改
- `E5` 经验反馈发布

关键前端文件：

- `D:\sms\frontend\src\pages\EventRegisterPage.tsx`
- `D:\sms\frontend\src\pages\EventInvestigationsPage.tsx`
- `D:\sms\frontend\src\pages\FeedbacksPage.tsx`
- `D:\sms\frontend\src\lib\event-display.ts`
- `D:\sms\frontend\src\lib\sms-api.ts`
- `D:\sms\frontend\src\lib\sms-types.ts`

关键后端文件：

- `D:\sms\src\main\java\com\cargoair\sms\event\application\EventApplicationService.java`
- `D:\sms\src\main\java\com\cargoair\sms\event\api\EventModuleController.java`
- `D:\sms\src\main\java\com\cargoair\sms\event\domain\*`
- `D:\sms\src\main\java\com\cargoair\sms\event\repository\*`
- `D:\sms\src\test\java\com\cargoair\sms\EventInvestigationIntegrationTests.java`

事件模块本地对齐脚本：

- `D:\sms\ops\mysql\align-event-module-local.sql`

补充说明：

- 本地 `8080` 后端已经重启到最新 `mysql` profile 代码。
- 之前 `/api/events` 500 的根因是：
  - MySQL 库未对齐事件调查模块
  - `8080` 运行的还是旧后端实例
- 事件 Playwright 脚本中的乱码样例标题已清理。

## 5. 当前验证结果

最近一轮已通过：

- 后端：
  - `mvn test`
- 前端：
  - `node D:\sms\frontend\node_modules\typescript\bin\tsc -b`
  - `node D:\sms\frontend\node_modules\vite\bin\vite.js build`
- 风险模块两轮 Playwright
- 审核模块两轮 Playwright
- 事件模块两轮 Playwright：
  - `event-register-team.mjs`
  - `event-investigation-report.mjs`
  - `feedback-publish.mjs`
- 一期回归：
  - `phase1-core-report-flow.mjs`：`SR-202604-0094 / RT-202604-0048`
  - `phase1-home-and-todos.mjs`
  - `phase1-foundation-smoke.mjs`

## 6. 本地环境

- 工作目录：`D:\sms`
- 后端：`http://localhost:8080`
- 前端：`http://localhost:5173`
- MySQL：
  - 库：`sms`
  - 用户：`root`
  - 密码：`admin123`

当前后端日志：

- `D:\sms\target\mysql-8080.log`
- `D:\sms\target\mysql-8080.err.log`

## 7. 下一步建议

下一切片从：

1. `F0 全量总回归`

执行规则继续保持：

- 先跑模块级脚本
- 再跑全量 Playwright
- 再跑一期主流程保底回归
- 完成后继续回写：
  - `D:\sms\2026-04-22-sms-phase2-progress.md`
  - `D:\sms\NEXT-STEP-HANDOFF.md`

## 8. 关键提示

- 当前工作区已经包含：
  - Gate
  - 风险管理
  - 审核监督
  - 事件调查与经验反馈
  的未提交修改与新增文件。
- 进入 `F0` 前不建议清理这些改动，先完成总回归再统一收口。
- 事件调查模块如果再遇到 MySQL 现场问题，优先检查：
  - `D:\sms\ops\mysql\align-event-module-local.sql`
  - `http://localhost:8080/api/events`
  - `D:\sms\target\mysql-8080.log`
## 0. 最新更新

- `F0` 已完成并通过。
- `playwright-full-audit.mjs` 已改为编排现有分阶段脚本的总巡检入口。
- F0 已连续跑完 3 轮，当前真实状态是：
  - 一期主流程通过
  - Gate 平台基线通过
  - 风险管理通过
  - 审核监督通过
  - 事件调查与经验反馈通过
- 当前系统入口：
  - 前端：`http://localhost:5173`
  - 后端：`http://localhost:8080`
- 当前下一步不是继续补功能，而是做二期整体 code review，并收口剩余风险。

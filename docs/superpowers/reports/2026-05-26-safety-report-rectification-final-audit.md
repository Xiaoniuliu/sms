# 安全信息报告与独立整改闭环最终验收审计

审计日期：2026-05-26

目标文件：

- `D:\sms\docs\superpowers\plans\2026-05-25-safety-report-rectification-flow-upgrade-plan.md`
- `D:\sms\docs\superpowers\prototypes\2026-05-25-safety-report-rectification-flow-prototype.html`
- `D:\sms\docs\superpowers\prompts\2026-05-25-safety-report-rectification-goal-prompts.md`

## 1. 当前代码与规则状态

- 当前分支：`codex/phase2-approval-workflows`
- 已提交规则同步：`8cda37c docs: sync SMS workflow agent rules`
- 已提交流程升级：`d94f24d feat: upgrade safety report rectification workflow`
- `AGENTS.md` 已同步为 9 个业务点击角色、独立整改闭环和 MySQL 验收口径。
- 旧口径扫描未命中：`five integration personas`、`部门接口人`、`部门负责人`、`安全管理员最终验证`、`安全管理员视角`。

## 2. 验证命令与结果

| 验证项 | 命令或证据 | 结果 |
| --- | --- | --- |
| 前端构建 | `cd D:\sms\frontend; npm run build` | 通过，`tsc -b && vite build` 成功 |
| MySQL 集成测试 | `mvn "-Dtest=SmsWorkflowIntegrationTests,ReportTransitionIntegrationTests,EventInvestigationIntegrationTests,AuditManagementIntegrationTests" test "-Dspring.profiles.active=mysql"` | 通过，`Tests run: 28, Failures: 0, Errors: 0, Skipped: 0` |
| MySQL 补充回归 | `mvn "-Dtest=AttachmentEvidenceIntegrationTests,RiskManagementIntegrationTests" test "-Dspring.profiles.active=mysql"` | 通过，`Tests run: 38, Failures: 0, Errors: 0, Skipped: 0` |
| 浏览器 9 角色验收 | `D:\sms\target\playwright-safety-flow-click-2026-05-25T16-33-48-482Z\summary.json` | `records=44`，`uiSubmissions=46`，`apiResponses=94`，`BadResponses=0`，`browserErrors=0` |
| 技术字段可见性 | 扫描 Playwright 文本记录中的 `actionNo|attachmentNo|fileKey|evidenceKey|sys_user.id` | 未命中 |
| 规则文档旧口径 | 扫描 `AGENTS.md` 中旧 5 角色和旧最终验证口径 | 未命中 |

## 3. 样例业务编号

| 业务对象 | 编号 |
| --- | --- |
| 自愿报告 | `SR-202605-0986` |
| 关联强制报告 | `SR-202605-0989` |
| 关联风险评估 | `RK-202605-0065` |
| 关联事件调查 | `EV-202605-0101` |
| 整改任务 | `RT-202605-0614` |

## 4. 9 个业务角色覆盖

| 业务角色 | 验收账号 | Playwright 记录数 | 结论 |
| --- | --- | ---: | --- |
| 报告提交人 | `cargo.supervisor` | 1 | 已覆盖 |
| 信息管理员 | `sms.admin` | 8 | 已覆盖 |
| 系统接口人 | `cargo.contact` | 7 | 已覆盖 |
| 普通责任人 | `cargo.supervisor` | 5 | 已覆盖 |
| 处室负责人 | `cargo.officelead` | 9 | 已覆盖 |
| 安全处室负责人 | `safety.officelead` | 2 | 已覆盖 |
| 系统负责人 | `cargo.manager` | 6 | 已覆盖 |
| 安全系统接口人 | `safety.contact` | 2 | 已覆盖 |
| 安全审计员 | `safety.auditor` | 4 | 已覆盖 |

`cargo.supervisor` 按计划分别记录为“报告提交人”和“普通责任人”两种业务身份。

## 5. 计划第 6 节验收清单映射

| 计划验收项 | 证据 | 审计结论 |
| --- | --- | --- |
| 验收按 9 个业务角色逐个点击并记录账号 | Playwright summary 记录 9 个业务角色，账号覆盖 `cargo.supervisor`、`sms.admin`、`cargo.contact`、`cargo.officelead`、`safety.officelead`、`cargo.manager`、`safety.contact`、`safety.auditor` | 通过 |
| 初审无效必须填写原因，并关闭归档自愿报告 | `ReportTransitionIntegrationTests`，Playwright 信息管理员记录 | 通过 |
| 初审可启动关联强制报告，且原自愿报告关闭归档 | `ReportTransitionIntegrationTests`，样例 `SR-202605-0989` | 通过 |
| 初审可启动关联风险评估/事件调查，且原自愿报告关闭归档 | `ReportTransitionIntegrationTests`，`EventInvestigationIntegrationTests`，样例 `RK-202605-0065` / `EV-202605-0101` | 通过 |
| 关联强制报告可由信息管理员补齐表单后进入完整强制报告流程 | Playwright 信息管理员记录，强制报告样例 `SR-202605-0989` | 通过 |
| 三项均否后，自愿报告完成责任分发并转入独立整改模块 | `ReportTransitionIntegrationTests`，样例整改任务 `RT-202605-0614` | 通过 |
| 系统接口人可将非本系统责任退回责任重新分发节点 | `SmsWorkflowIntegrationTests`，Playwright 系统接口人记录 | 通过 |
| 处室负责人审批计划通过后必须进入安全处室负责人审批计划，不能直接进入整改实施 | `SmsWorkflowIntegrationTests`，Playwright 处室负责人和安全处室负责人记录 | 通过 |
| 安全处室负责人审批计划驳回回到责任人提交整改计划，通过后进入整改实施 | `SmsWorkflowIntegrationTests`，Playwright 安全处室负责人记录 | 通过 |
| 完工审批后不能直接关闭，也不能直接进入旧单节点安全验证 | `SmsWorkflowIntegrationTests`，后续链路 Playwright 记录 | 通过 |
| 系统接口人判断、系统负责人审批、安全系统接口人分发指派、安全审计员再认证、处室负责人审批、系统负责人关闭审批都记录在历史中 | `SmsWorkflowIntegrationTests`，Playwright 44 条动作记录 | 通过 |
| 系统接口人判断不通过回到完工审批节点 | `SmsWorkflowIntegrationTests`，Playwright 系统接口人记录 | 通过 |
| 系统负责人审批驳回回到整改实施 | `SmsWorkflowIntegrationTests`，Playwright 系统负责人记录 | 通过 |
| 安全审计员再认证驳回回到系统接口人判断节点 | `SmsWorkflowIntegrationTests`，Playwright 安全审计员记录 | 通过 |
| 处室负责人审批驳回和系统负责人关闭审批驳回都回到安全审计员再认证节点 | `SmsWorkflowIntegrationTests`，Playwright 处室负责人和系统负责人记录 | 通过 |
| 安全审计员再认证通过后不能直接关闭，必须继续完成处室负责人审批和系统负责人关闭审批 | `SmsWorkflowIntegrationTests`，Playwright 安全审计员、处室负责人、系统负责人记录 | 通过 |
| 报告、审核问题、事件措施、风险措施都通过统一整改模块流转 | `SmsWorkflowIntegrationTests`、`AuditManagementIntegrationTests`、`EventInvestigationIntegrationTests`、`RiskManagementIntegrationTests` | 通过 |
| 前端使用 SMS wrapper 和右侧抽屉处理短动作 | 原型约束、Playwright UI 提交和截图记录；报告中心/整改任务台/部门处理台/安全侧处理均有点击记录 | 通过 |
| MySQL 集成测试和浏览器冒烟通过 | MySQL 核心 28 测试通过；Playwright summary `BadResponses=0`、`browserErrors=0` | 通过 |

## 6. 剩余风险

1. 历史 malformed 附件清理 warning 已在 `D:\sms\docs\superpowers\reports\2026-05-26-attachment-cleanup-warning-governance.md` 中完成治理；该治理不改变安全报告与整改闭环主流程语义。
2. 计划文件的 Task checkbox 保持实施计划原样，未在计划文档内逐项勾选；本审计报告作为完成证据映射文件。

## 7. 结论

基于当前代码、MySQL 测试、前端构建、Playwright 9 角色验收记录、截图/文本记录和规则文档扫描，本流程升级的核心验收项已具备可追溯证据。剩余事项均为后续运维清理或发布前扩展回归建议，不改变本流程主验收结论。

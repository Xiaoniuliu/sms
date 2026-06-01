# SMS 二期 Playwright 验收方案

## 1. 文档定位

本文件定义二期 Playwright 验收策略，明确：

- 每个切片对应哪些脚本
- 每轮最少执行几次
- 哪些属于功能切片验收
- 哪些属于全量回归
- 哪些是一期主流程保底回归

## 2. 一期主流程保底回归

| 脚本 | 说明 | 最低轮次 |
| --- | --- | --- |
| `phase1-core-report-flow.mjs` | 提报 -> 初审 -> 分派 -> 接收 -> 内部分派 -> 计划审批 -> 完工审批 -> 系统接口人判断 -> 系统负责人审批 -> 安全系统接口人分发 -> 安全审计员再认证 -> 处室负责人审批 -> 系统负责人关闭审批 -> 关闭 | 1 |
| `phase1-home-and-todos.mjs` | 首页、我的待办、我的报告、跨角色入口显示 | 1 |
| `phase1-foundation-smoke.mjs` | 基础数据、系统管理与公共入口冒烟 | 1 |

说明：

- 每个二期切片完成后，至少回归以上 3 条脚本。
- 这是进入下一个切片的硬门槛。

## 3. Gate 阶段脚本映射

| 切片 | Playwright 脚本 | 验证页面 |
| --- | --- | --- |
| `G0` | `phase1-core-report-flow.mjs` / `phase1-home-and-todos.mjs` / `phase1-foundation-smoke.mjs` | 一期核心主流程 |
| `G1` | `gate-navigation-home.mjs` | 左侧菜单、首页内部区块 |
| `G2` | `gate-navigation-home.mjs` | 路由、刷新、页面骨架 |
| `G3` | `gate-company-structure.mjs` | 公司/部门/处室/人员 |
| `G4` | `gate-user-role-auth.mjs` | 用户管理、结构岗位、业务角色 |
| `G5` | `gate-user-role-auth.mjs` | 登录、当前用户、权限范围 |
| `G6` | `gate-workbench.mjs` | 首页待办、统计、快捷入口 |
| `G7` | `gate-dingtalk-sync.mjs` | 钉钉同步、映射纳入 |

## 4. 风险管理脚本映射

| 切片 | Playwright 脚本 | 验证页面 |
| --- | --- | --- |
| `R1` | `risk-hazard-library.mjs` | 危险源库 |
| `R2` | `risk-register.mjs` | 风险台账、来源转化 |
| `R3` | `risk-register.mjs` | 风险评估、高风险审批、驳回回退 |
| `R4` | `risk-action-review.mjs` | 控制措施提交、验证驳回 |
| `R5` | `risk-action-review.mjs` | 风险复评、回退措施、归档 |

## 5. 审核监督脚本映射

| 切片 | Playwright 脚本 | 验证页面 |
| --- | --- | --- |
| `A1` | `audit-plan-template.mjs` | 审核计划 |
| `A2` | `audit-plan-template.mjs` | 检查模板 |
| `A3` | `audit-execution-finding.mjs` | 现场检查 |
| `A4` | `audit-execution-finding.mjs` | 审核问题与一期双审批整改链联动 |
| `A5` | `audit-recheck.mjs` | 审核验证关闭、抽查复核 |

## 6. 事件调查与经验反馈脚本映射

| 切片 | Playwright 脚本 | 验证页面 |
| --- | --- | --- |
| `E1` | `event-register-team.mjs` | 事件登记 |
| `E2` | `event-register-team.mjs` / `event-investigation-report.mjs` | 调查团队、证据、时间线 |
| `E3` | `event-investigation-report.mjs` | 原因分析、调查报告 |
| `E4` | `event-investigation-report.mjs` / `phase1-core-report-flow.mjs` | 调查措施复用一期双审批整改链 |
| `E5` | `feedback-publish.mjs` | 经验反馈审核、发布、归档 |

E4/E5 额外断言：

- E4 必须断言措施计划审批驳回、完工审批驳回、事件验证驳回三个回退分支。
- E4 必须断言未完成措施时不能关闭事件或生成可发布反馈。
- E5 必须断言反馈审核驳回退回编辑，审核通过后才能发布，发布后才能归档。
- E5 只断言流出扩展字段存在或可展示，不要求实际创建培训、知识库或安全通告。

## 7. 全量回归

### 7.1 全量脚本

- `playwright-full-audit.mjs`

### 7.2 最低要求

- 每个功能切片：
  - 目标脚本 `2` 轮
  - 一期主流程保底 `1` 轮
- 每个模块完成后：
  - 模块相关脚本 `2` 轮
  - `playwright-full-audit.mjs` `1` 轮
- 二期总回归 `F0`：
  - 全量脚本 `3` 轮

## 8. 页面验收断言规则

每个 Playwright 脚本至少断言：

- 页面能正常进入
- 关键按钮可见
- 关键操作可执行
- 成功提示出现
- 状态文案变化正确
- 主标题、主编号、关联编号贯穿显示
- 除强制报告模板外无英文残留
- 无明显加载卡死、无系统错误红框

## 9. 与后端测试的联动

Playwright 不能替代后端测试。每个切片验收必须同时满足：

- `mvn test`
- `tsc -b`
- `vite build`
- MySQL 实机验证
- 目标 Playwright 脚本轮次
- 一期主流程保底回归

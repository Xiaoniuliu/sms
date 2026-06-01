# SMS 当前前后端与需求/一期二期文档对齐说明

日期：2026-05-13

## 0. 当前联调角色口径

当前前端、登录页、Playwright 流程回归和页面验收，统一按 9 个业务点击角色记录；本期 `cargo.supervisor` 固定兼任“报告提交人”和“普通责任人”，因此至少覆盖 8 个登录身份：

- `cargo.supervisor`：报告提交人
- `sms.admin`：信息管理员
- `cargo.contact`：系统接口人
- `cargo.supervisor`：普通责任人
- `cargo.officelead`：处室负责人
- `safety.officelead`：安全处室负责人
- `cargo.manager`：系统负责人
- `safety.contact`：安全系统接口人
- `safety.auditor`：安全审计员

说明：

- 后端仍可保留更多角色、岗位和权限配置，便于未来扩展。
- 但本轮前后端对齐、页面行为校验、自动化脚本和展示口径，不再以完整角色全集作为前提。
- 任何需要额外角色才能演示的页面或动作，都应视为超出当前前端验收范围，必须单独说明。

补充定义：

- 这里的 9 个业务点击角色是当前流程验收口径，不是后端角色模型的完整列表。
- persona 只用于约束：
  - 登录页演示
  - 前端页面行为验收
  - Playwright 流程回归
  - 首页待办和按钮显隐校验
- persona 与当前主要角色码的映射关系如下：
  - 信息管理员 `sms.admin` -> 主角色码：`SAFETY_ADMIN`
  - 系统接口人 `cargo.contact` -> 主角色码：`DEPARTMENT_CONTACT`；兼容参与流转角色：`FLOW_OPERATOR`
  - 普通责任人 `cargo.supervisor` -> 主角色码：`RECTIFICATION_OWNER`；兼容报告发起角色：`REPORTER`
  - 处室负责人 `cargo.officelead` -> 主角色码：`OFFICE_LEADER`
  - 系统负责人 `cargo.manager` -> 主角色码：`DEPARTMENT_MANAGER`；兼容结构岗位：`DEPARTMENT_LEADER`
  - 安全处室负责人 `safety.officelead` -> 主角色码：`SAFETY_OFFICE_LEADER`
  - 安全系统接口人 `safety.contact` -> 主角色码：`SAFETY_SYSTEM_CONTACT`
  - 安全审计员 `safety.auditor` -> 主角色码：`SAFETY_AUDITOR`

映射解释：

- `主角色码` 表示当前前端联调、按钮显隐、待办归属和截图验收时优先使用的角色语义。
- `兼容参与流转角色` / `兼容报告发起角色` / `兼容结构岗位` 表示该账号在后端数据中还可能同时挂载的其他角色码或结构岗位。
- 这些附加码需要映射到上面的业务点击角色；验收按 9 个业务点击角色收口，账号可少于角色数但动作记录必须拆开。

当前审批链补充说明：

- 在现有组织模型下，**处室负责人**是整改计划审批和完工审批的默认审批人。
- 当前流程不再把系统负责人作为默认计划/完工审批人；系统负责人只处理系统负责人审批和系统负责人关闭审批节点。
- 因此，`cargo.officelead` 是当前一期/二期复用整改链里的常规审批 persona，`cargo.manager` 是例外接管 persona。

## 1. 对齐基线

本次对齐以以下文档作为基线，不再参考旧前端视觉和历史临时页面：

- `docs/sms-phase1-api-design.md`
- `docs/sms-phase1-permission-design.md`
- `docs/sms-phase1-mandatory-report-fields.md`
- `docs/sms-phase1-mandatory-report-form-layout.md`
- `docs/sms-phase1-database-design.md`
- `docs/sms-phase2-api-design.md`
- `docs/sms-phase2-database-design.md`
- `docs/sms-phase2-company-role-model.md`
- `docs/sms-phase2-role-flow-matrix.md`
- `docs/system-architecture.md`

本说明只回答三个问题：

1. 文档要求系统应当具备哪些业务面。
2. 当前后端已经实现到哪里。
3. 当前前端已经覆盖到哪里，以及哪里需要继续收口。

## 2. 文档要求的业务边界

### 2.1 一期范围

一期的最小闭环不是“只有报告”，而是完整主链路：

- 登录/权限
- 自愿报告、强制报告、匿名报告
- 报告中心初审
- 责任部门分派
- 部门接收
- 内部分派
- 整改计划提交
- 计划审批
- 整改结果提交
- 完工审批
- 安全系统接口人分发、安全审计员再认证、处室负责人关闭前审批、系统负责人关闭审批
- 首页待办、我的报告、操作留痕

### 2.2 二期范围

二期在不推翻一期整改引擎的前提下扩展：

- 风险管理
  - 危险源
  - 风险台账
  - 风险评估
  - 高风险审批
  - 控制措施
  - 风险复评
  - 风险归档
- 审核监督
  - 审核计划
  - 检查模板
  - 现场检查
  - 审核问题
  - 审核问题转整改
  - 审核验证关闭
  - 抽查复核
- 事件调查
  - 事件登记
  - 调查分级
  - 团队、证据、时间线、原因分析
  - 调查报告
  - 调查措施
  - 调查措施复用一期整改链
- 经验反馈
  - 反馈起草
  - 审核
  - 发布
  - 归档
  - 预留流向培训/知识库/安全通告，但二期不直接实现下游单据
- 基础数据 / 系统管理
  - 公司结构
  - 用户
  - 角色权限
  - 字典
  - 编号规则
  - 钉钉同步
  - 消息模板
  - 操作日志

## 3. 当前后端实现盘点

当前后端控制器和接口面已经覆盖文档主边界。

### 3.1 认证与首页

- `/api/auth/login`
- `/api/auth/dingtalk`
- `/api/auth/me`
- `/api/workbench/summary`
- `/api/workbench/todos`

### 3.2 报告

- `/api/reports` `GET/POST`
- `/api/reports/{reportNo}` `GET`
- `/api/reports/{reportNo}/review`
- `/api/reports/{reportNo}/assign`
- `/api/reports/{reportNo}/assign-department`
- `/api/reports/{reportNo}/internal-assign`

结论：

- 一期报告主链已落地。
- 报告分派同时保留了旧兼容接口 `/assign` 和当前主接口 `/assign-department`。

### 3.3 整改

- `/api/rectifications`
- `/api/rectifications/{taskNo}`
- `/api/rectifications/from-report/{reportNo}`
- `/api/rectifications/{taskNo}/accept`
- `/api/rectifications/{taskNo}/plan`
- `/api/rectifications/{taskNo}/internal-assign`
- `/api/rectifications/{taskNo}/plan-approval`
- `/api/rectifications/{taskNo}/result`
- `/api/rectifications/{taskNo}/completion-approval`
- `/api/rectifications/{taskNo}/verify`

结论：

- 一期整改闭环主链已完整落地。
- 二期审核问题整改、事件措施整改都可复用当前整改引擎。

### 3.4 风险

- `/api/risks/hazards`
- `/api/risks`
- `/api/risks/from-report/{reportNo}`
- `/api/risks/from-audit-finding/{findingNo}`
- `/api/risks/{riskNo}`
- `/api/risks/{riskNo}/assessments`
- `/api/risks/{riskNo}/approve`
- `/api/risks/{riskNo}/actions`
- `/api/risks/actions/{actionNo}/result`
- `/api/risks/actions/{actionNo}/verify`
- `/api/risks/{riskNo}/reviews`
- `/api/risks/{riskNo}/archive`

结论：

- 二期风险主链已在接口面落地。
- “报告转风险”“审核问题转风险”均已存在。

### 3.5 审核

- `/api/audits/plans`
- `/api/audits/templates`
- `/api/audits/executions`
- `/api/audits/executions/{executionNo}/items/{itemNo}`
- `/api/audits/executions/{executionNo}/findings`
- `/api/audits/findings`
- `/api/audits/findings/{findingNo}/rectification`
- `/api/audits/findings/{findingNo}/recheck`
- `/api/audits/findings/{findingNo}/verify`

结论：

- 二期审核计划、模板、执行、问题、复核接口面已落地。
- 审核问题整改明确复用一期整改链，符合文档约束。

### 3.6 事件与经验反馈

- `/api/events`
- `/api/events/{eventNo}`
- `/api/events/{eventNo}/triage`
- `/api/events/{eventNo}/team`
- `/api/events/{eventNo}/evidence`
- `/api/events/{eventNo}/timeline`
- `/api/events/{eventNo}/causes`
- `/api/events/{eventNo}/report`
- `/api/events/{eventNo}/report-approval`
- `/api/events/{eventNo}/actions`
- `/api/feedbacks`
- `/api/feedbacks/from-event/{eventNo}`
- `/api/feedbacks/{feedbackNo}`
- `/api/feedbacks/{feedbackNo}/submit-review`
- `/api/feedbacks/{feedbackNo}/review`
- `/api/feedbacks/{feedbackNo}/publish`
- `/api/feedbacks/{feedbackNo}/archive`

结论：

- 二期事件调查和经验反馈接口面已覆盖文档要求。
- 调查措施没有单独再造一条整改链，符合文档要求。

### 3.7 组织与配置

- `/api/company-structure/tree`
- `/api/departments`
- `/api/offices`
- `/api/users`
- `/api/system-config/roles`
- `/api/system-config/dictionary-types`
- `/api/dictionaries/...`
- `/api/system-config/number-rules`
- `/api/system-config/message-templates`
- `/api/integrations/dingtalk/...`
- `/api/audit/events`
- `/api/files/...`

结论：

- 基础数据与系统管理两组接口面已形成完整工作后台。

## 4. 当前前端实现盘点

前端路由和菜单已经基本按当前后端能力展开，而不是只停留在一期。

### 4.1 当前前端主页面

来自 `frontend/src/App.tsx` 与 `frontend/src/lib/sms-access.ts` 的当前页面：

- 首页
  - 首页工作台
  - 我的待办
  - 我的报告
- 安全报告
  - 自愿报告
  - 强制报告
  - 匿名报告
  - 报告中心
- 整改闭环
  - 整改任务台
  - 部门处理台
  - 安全侧处理
- 风险管理
  - 危险源库
  - 风险台账
  - 控制措施
  - 风险复评
- 审核监督
  - 审核计划
  - 检查模板
  - 现场检查
  - 问题复核
- 事件调查
  - 事件登记
  - 调查台账
  - 经验反馈
- 基础数据
  - 公司结构
  - 用户管理
  - 角色权限
  - 字典配置
  - 编号规则
  - 钉钉同步
- 系统管理
  - 流程展示
  - 消息模板
  - 操作日志

说明：

- 上述列表表示“当前前端代码里已经存在的主页面和路由”，不是“本轮五角色一定都能完整覆盖的验收范围”。
- 本轮联调验收范围，优先以五角色 persona 实际可登录、可见、可操作的链路为准。
- 风险、审核、事件、基础数据、系统管理等模块虽然已在前端代码中存在，但如果它们依赖当前五角色之外的专用权限组合，则应视为：
  - `代码已存在`
  - `可单独联调`
  - 但**不自动等于当前五角色的默认验收面**

### 4.2 当前前端与文档的匹配结论

#### 已匹配

- 一期三个报告入口已存在
- 强制报告已单独作为固定模板页存在
- 报告中心、整改任务台、部门处理台、安全侧处理已拆分
- 风险、审核、事件、反馈已全部有独立页面入口
- 公司结构、用户、角色、字典、编号规则、钉钉同步均已在前端菜单中出现

#### 基本匹配但仍需继续核对

- 强制报告字段与分组
  - 页面已存在
  - 但仍要逐字段核对 `mandatory report` 文档，不要只看“能提交”
- 报告详情动作
  - 需要确认“初审/分派/转整改/转风险”的按钮可见性与文档一致
- 整改详情动作
  - 需要确认不同角色下只出现文档允许动作
- 风险详情
  - 需要确认高风险审批、措施下发、复评、归档的阶段可见性
- 审核问题详情
  - 需要确认下发整改、验证关闭、抽查复核的状态切换
- 事件调查详情
  - 需要确认调查报告、调查措施、反馈生成的顺序约束
- 经验反馈详情
  - 需要确认编辑、提交审核、审核、发布、归档的节点权限

## 5. 当前明显不一致项

### 5.1 登录页已进入开发态直登模式

当前为了开发联调，登录页已改成“演示账号直登”。

这与正式文档口径不完全一致，但属于开发态策略，不属于业务模型偏差。

建议口径：

- 开发环境允许演示账户直登
- 测试/验收环境恢复真实登录
- 不把当前开发态登录页行为写入正式需求文档

### 5.2 前端存在“流程展示”辅助页

`flow-showcase` 属于支撑性辅助页面，不属于一期/二期正式业务菜单。

建议：

- 保留为开发/评审辅助页面
- 不算作正式业务功能覆盖项

### 5.3 培训/知识库/安全通告不应提前画成正式模块

文档口径是：

- 经验反馈需要预留流向培训、知识库、安全通告
- 二期只保留扩展位，不直接创建下游业务单据

因此：

- 当前前端不应把培训/知识库/安全通告做成正式业务主菜单
- 这一点目前前端方向是正确的，应继续坚持

## 6. 现阶段建议的对齐方式

不要再按“是否有页面”判断是否完成，而应按以下顺序继续核对：

### 第一层：模块级对齐

确认每个模块是否存在：

- 对应菜单入口
- 对应列表页
- 对应详情/处理页
- 对应关键动作

### 第二层：流程级对齐

确认每条主链是否完整：

- 报告 -> 转整改
- 报告 -> 转风险
- 审核问题 -> 转整改
- 审核问题 -> 转风险
- 事件措施 -> 复用整改
- 经验反馈 -> 审核/发布/归档
- 首页待办 -> 聚合以上流程

### 第三层：字段级对齐

优先核对这些页面：

1. 强制报告
2. 报告详情
3. 整改详情
4. 风险详情
5. 审核问题详情
6. 事件调查详情
7. 经验反馈详情
8. 用户管理
9. 公司结构

## 7. 当前建议结论

### 7.1 总体判断

当前系统不是“前后端完全没对上”，而是：

- 后端能力面已经基本覆盖一期和二期文档主边界
- 前端入口面也已经基本铺开
- 真正还没完全收口的是“详情页动作、字段分组、状态表达、角色下的可见性”

也就是说，现阶段更像是：

- 不是缺模块
- 不是缺主流程
- 而是缺“字段级、状态级、动作级”的最后一轮严丝合缝

### 7.2 后续执行建议

下一轮不要再泛改全站，直接按以下顺序收：

1. 强制报告页
2. 报告中心与报告详情
3. 整改任务台与整改详情
4. 风险台账与风险详情
5. 审核问题复核页
6. 事件调查详情
7. 经验反馈页

每一页都按同一方法：

- 对照文档字段
- 对照接口 DTO
- 对照页面动作
- 对照角色权限
- 输出缺口并立即修正

这才是当前阶段真正有效的“重新匹配前后端”方式。

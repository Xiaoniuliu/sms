# SMS 二期 API 设计

## 1. 文档定位

本文档定义二期各子系统的接口边界，重点覆盖：

- Phase 2 Gate 平台基线接口
- 风险管理接口
- 审核监督接口
- 事件调查接口
- 经验反馈接口

二期新增业务接口优先使用 typed DTO；一期延展接口和整改任务复用接口保留现有兼容响应，后续三期再统一收敛 DTO。

## 2. Gate 接口

### 2.1 当前用户与认证

| 接口 | 方法 | 说明 | 鉴权角色 | 页面调用方 | 失败场景 |
| --- | --- | --- | --- | --- | --- |
| `/api/auth/me` | `GET` | 返回当前用户的公司/部门/处室、结构岗位、业务角色、数据范围与菜单权限 | 已登录用户 | 全站初始化、菜单、首页 | token 失效、账号停用 |
| `/api/auth/login` | `POST` | 本地账号密码登录 | 匿名 | 登录页 | 用户名密码错误、账号禁用 |
| `/api/auth/dingtalk` | `POST` | 钉钉登录或 mock 登录 | 匿名 | 登录页 | 钉钉身份无映射、回调校验失败 |

#### `CurrentUserDto`

- `userId`
- `username`
- `displayName`
- `companyId`
- `departmentId`
- `officeId`
- `structuralPosts`
- `businessRoles`
- `permissions`
- `dataScopes`
- `defaultHomeView`

### 2.2 首页与统一待办

| 接口 | 方法 | 说明 | 鉴权角色 | 页面调用方 | 失败场景 |
| --- | --- | --- | --- | --- | --- |
| `/api/workbench/summary` | `GET` | 返回首页统计卡片与快捷入口摘要 | 已登录用户 | 首页 | 数据范围计算失败 |
| `/api/workbench/todos` | `GET` | 返回统一待办列表 | 已登录用户 | 首页-我的待办 | 权限不足、分页参数非法 |
| `/api/reports?onlyMine=true` | `GET` | 返回本人发起的报告列表 | `REPORTER` | 首页-我的报告 | 权限不足 |

#### `TodoItemDto`

- `todoType`
- `bizType`
- `bizNo`
- `bizTitle`
- `sourceType`
- `sourceNo`
- `subTaskNo`
- `stage`
- `status`
- `roleHint`
- `dueDate`
- `actionTarget`

### 2.3 公司/部门/处室/人员

| 接口 | 方法 | 说明 | 鉴权角色 | 页面调用方 | 失败场景 |
| --- | --- | --- | --- | --- | --- |
| `/api/company-structure/tree` | `GET` | 返回公司/部门/处室树 | `SYSTEM_ADMIN` | 基础数据-公司结构 | 无权限 |
| `/api/departments` | `GET` | 部门列表 | `SYSTEM_ADMIN` | 部门列表 | 无权限 |
| `/api/departments` | `POST` | 新建部门 | `SYSTEM_ADMIN` | 部门新增抽屉 | 编码重复、负责人非法 |
| `/api/departments/{departmentCode}` | `PUT` | 编辑部门 | `SYSTEM_ADMIN` | 部门编辑抽屉 | 记录不存在 |
| `/api/departments/{departmentCode}/leader` | `POST` | 绑定部门负责人 | `SYSTEM_ADMIN` | 部门详情 | 负责人用户非法 |
| `/api/offices` | `GET` | 处室列表 | `SYSTEM_ADMIN` | 处室列表 | 无权限 |
| `/api/offices` | `POST` | 新建处室 | `SYSTEM_ADMIN` | 处室新增抽屉 | 编码重复 |
| `/api/offices/{officeCode}` | `PUT` | 编辑处室 | `SYSTEM_ADMIN` | 处室编辑抽屉 | 记录不存在 |
| `/api/offices/{officeCode}/leader` | `POST` | 绑定处室负责人 | `SYSTEM_ADMIN` | 处室详情 | 负责人非法 |
| `/api/offices/{officeCode}/assign-department` | `POST` | 将处室纳入部门 | `SYSTEM_ADMIN` | 处室映射动作 | 部门不存在、映射冲突 |
| `/api/users` | `GET` | 用户列表 | `SYSTEM_ADMIN` | 用户管理 | 无权限 |
| `/api/users` | `POST` | 新建用户 | `SYSTEM_ADMIN` | 用户新增抽屉 | 用户名重复 |
| `/api/users/{username}` | `PUT` | 编辑用户 | `SYSTEM_ADMIN` | 用户编辑抽屉 | 用户不存在 |
| `/api/users/{username}/structural-post` | `POST` | 设置结构岗位 | `SYSTEM_ADMIN` | 用户详情 | 岗位值非法 |
| `/api/users/{username}/business-roles` | `POST` | 设置业务角色 | `SYSTEM_ADMIN` | 用户详情 | 角色值非法 |

### 2.4 钉钉同步映射

| 接口 | 方法 | 说明 | 鉴权角色 | 页面调用方 | 失败场景 |
| --- | --- | --- | --- | --- | --- |
| `/api/integrations/dingtalk/sync/full` | `POST` | 执行钉钉全量同步 | `SYSTEM_ADMIN` | 钉钉同步页 | 配置缺失、接口失败 |
| `/api/integrations/dingtalk/sync/nodes` | `GET` | 查询同步节点 | `SYSTEM_ADMIN` | 钉钉同步页 | 无权限 |
| `/api/integrations/dingtalk/sync/bind-office` | `POST` | 把同步节点纳入系统处室 | `SYSTEM_ADMIN` | 钉钉同步页 | 节点冲突、目标部门不存在 |
| `/api/integrations/dingtalk/sync/bind-user` | `POST` | 把同步用户映射到系统用户 | `SYSTEM_ADMIN` | 钉钉同步页 | 用户不存在、映射重复 |

## 3. 风险管理接口

### 3.1 危险源库

| 接口 | 方法 | 说明 | 鉴权角色 | 页面调用方 |
| --- | --- | --- | --- | --- |
| `/api/risks/hazards` | `GET` | 查询危险源列表 | `RISK_MANAGER` | 危险源库 |
| `/api/risks/hazards` | `POST` | 新建危险源 | `RISK_MANAGER` | 危险源库 |
| `/api/risks/hazards/{hazardNo}` | `PUT` | 编辑危险源 | `RISK_MANAGER` | 危险源详情 |
| `/api/risks/hazards/{hazardNo}/disable` | `POST` | 停用危险源 | `RISK_MANAGER` | 危险源详情 |

### 3.2 风险台账

| 接口 | 方法 | 说明 | 鉴权角色 | 页面调用方 |
| --- | --- | --- | --- | --- |
| `/api/risks` | `GET` | 风险台账列表 | `RISK_MANAGER` | 风险台账 |
| `/api/risks` | `POST` | 手工创建风险 | `RISK_MANAGER` | 风险台账 |
| `/api/risks/from-report/{reportNo}` | `POST` | 从报告转风险 | `RISK_MANAGER`,`SAFETY_ADMIN` | 报告中心/风险台账 |
| `/api/risks/from-audit-finding/{findingNo}` | `POST` | 从审核问题转风险 | `RISK_MANAGER`,`AUDIT_MANAGER` | 问题复核/风险台账 |
| `/api/risks/{riskNo}` | `GET` | 风险详情 | `RISK_MANAGER` | 风险详情页 |
| `/api/risks/{riskNo}/assessments` | `POST` | 提交风险评估，必要时进入高风险审批 | `RISK_MANAGER` | 风险详情页 |
| `/api/risks/{riskNo}/approve` | `POST` | 高风险审批或驳回 | `DEPARTMENT_LEADER`,`COMPANY_LEADER` | 风险详情页 |
| `/api/risks/{riskNo}/actions` | `POST` | 下发控制措施 | `RISK_MANAGER` | 控制措施页 |
| `/api/risks/actions/{actionNo}/result` | `POST` | 提交措施结果 | 临时措施责任人 | 控制措施页 |
| `/api/risks/actions/{actionNo}/verify` | `POST` | 验证措施结果或驳回重做 | `RISK_MANAGER` | 控制措施页 |
| `/api/risks/{riskNo}/reviews` | `POST` | 提交风险复评，必要时回退措施闭环 | `RISK_MANAGER` | 风险复评页 |
| `/api/risks/{riskNo}/archive` | `POST` | 归档风险 | `RISK_MANAGER` | 风险详情页 |

补充说明：

- 风险流程按“建档/来源转化 -> 提交评估 -> 高风险审批 -> 下发措施 -> 提交措施结果 -> 验证措施 -> 风险复评 -> 归档”闭环执行。
- 高风险审批驳回后返回风险评估；措施验证驳回后返回措施责任人；风险复评结论不可接受时重新进入控制措施阶段。

## 4. 审核监督接口

| 接口 | 方法 | 说明 | 鉴权角色 | 页面调用方 |
| --- | --- | --- | --- | --- |
| `/api/audits/plans` | `GET` | 审核计划列表 | `AUDIT_MANAGER` | 审核计划 |
| `/api/audits/plans` | `POST` | 新建审核计划 | `AUDIT_MANAGER` | 审核计划 |
| `/api/audits/plans/{planNo}` | `PUT` | 编辑审核计划 | `AUDIT_MANAGER` | 审核计划 |
| `/api/audits/plans/{planNo}/release` | `POST` | 发布审核计划 | `AUDIT_MANAGER` | 审核计划 |
| `/api/audits/templates` | `GET` | 检查模板列表 | `AUDIT_MANAGER` | 检查模板 |
| `/api/audits/templates` | `POST` | 新建模板 | `AUDIT_MANAGER` | 检查模板 |
| `/api/audits/templates/{templateNo}` | `PUT` | 编辑模板 | `AUDIT_MANAGER` | 检查模板 |
| `/api/audits/executions` | `GET` | 检查执行列表 | `AUDIT_MANAGER` | 现场检查 |
| `/api/audits/executions` | `POST` | 创建执行单 | `AUDIT_MANAGER` | 现场检查 |
| `/api/audits/executions/{executionNo}/items` | `POST` | 保存检查项结果 | 审核组长/审核员 | 现场检查 |
| `/api/audits/executions/{executionNo}/findings` | `POST` | 生成问题单 | 审核组长/审核员 | 现场检查 |
| `/api/audits/findings` | `GET` | 问题单列表 | `AUDIT_MANAGER` | 问题复核 |
| `/api/audits/findings/{findingNo}` | `GET` | 问题单详情 | `AUDIT_MANAGER` | 问题复核 |
| `/api/audits/findings/{findingNo}/rectification` | `POST` | 下发整改 | `AUDIT_MANAGER` | 问题复核 |
| `/api/audits/findings/{findingNo}/verify` | `POST` | 审核验证关闭或驳回重改 | `AUDIT_MANAGER` | 问题复核 |
| `/api/audits/findings/{findingNo}/recheck` | `POST` | 抽查复核 | `AUDIT_MANAGER` | 问题复核 |

补充说明：

- 审核问题下发整改后，不额外设计平行整改接口，直接复用一期整改接口链路。
- 审核问题整改链为“提交整改计划 -> 计划审批 -> 整改实施 -> 完工审批 -> 审核验证关闭”。
- 其中计划审批、完工审批继续使用一期整改接口；审核模块负责下发整改、关联问题单、最终验证关闭和抽查复核。

## 5. 事件调查与经验反馈接口

| 接口 | 方法 | 说明 | 鉴权角色 | 页面调用方 |
| --- | --- | --- | --- | --- |
| `/api/events` | `GET` | 事件列表 | `EVENT_MANAGER`,`SAFETY_ADMIN` | 事件登记/调查台账 |
| `/api/events` | `POST` | 新建事件 | `EVENT_MANAGER`,`SAFETY_ADMIN` | 事件登记 |
| `/api/events/{eventNo}` | `GET` | 事件详情 | `EVENT_MANAGER` | 调查台账 |
| `/api/events/{eventNo}/triage` | `POST` | 事件分级与立案 | `EVENT_MANAGER` | 事件登记 |
| `/api/events/{eventNo}/team` | `POST` | 维护调查团队 | `EVENT_MANAGER`, 临时调查组长 | 调查台账 |
| `/api/events/{eventNo}/evidence` | `POST` | 上传调查证据 | 临时调查成员 | 调查台账 |
| `/api/events/{eventNo}/timeline` | `POST` | 记录时间线 | 临时调查成员 | 调查台账 |
| `/api/events/{eventNo}/causes` | `POST` | 提交原因分析 | 临时调查成员 | 调查台账 |
| `/api/events/{eventNo}/report` | `POST` | 提交调查报告 | 临时调查组长 | 调查台账 |
| `/api/events/{eventNo}/report-approval` | `POST` | 审批调查报告 | `EVENT_MANAGER`, 授权审批人 | 调查台账 |
| `/api/events/{eventNo}/actions` | `POST` | 生成调查措施并创建 `EVENT_ACTION` 来源整改任务 | `EVENT_MANAGER` | 调查台账 |
| `/api/rectifications/{taskNo}` | `GET` | 查看调查措施对应整改链状态，`sourceType=EVENT_ACTION` | `EVENT_MANAGER`, 临时措施处理人 | 调查台账/整改任务台 |
| `/api/rectifications/{taskNo}/accept` | `POST` | 系统接口人接收调查措施整改任务，并判断是否本系统责任 | 系统接口人 | 部门处理台 |
| `/api/rectifications/{taskNo}/internal-assign` | `POST` | 系统接口人内部分派措施责任人，并按责任人所在处室确定默认审批人 | 系统接口人 | 部门处理台 |
| `/api/rectifications/{taskNo}/plan` | `POST` | 措施责任人提交调查措施整改计划 | 措施责任人 | 整改任务台 |
| `/api/rectifications/{taskNo}/plan-approval` | `POST` | 默认由处室负责人审批调查措施整改计划，通过后进入安全处室负责人审批计划 | 处室负责人 | 部门处理台 |
| `/api/rectifications/{taskNo}/safety-office-plan-approval` | `POST` | 安全处室负责人审批整改计划，通过后进入整改实施 | 安全处室负责人 | 安全侧处理 |
| `/api/rectifications/{taskNo}/result` | `POST` | 措施责任人提交调查措施整改结果 | 措施责任人 | 整改任务台 |
| `/api/rectifications/{taskNo}/completion-approval` | `POST` | 默认由处室负责人审批调查措施完工，通过后进入系统接口人判断 | 处室负责人 | 部门处理台 |
| `/api/rectifications/{taskNo}/department-judgment` | `POST` | 系统接口人判断整改结果是否通过；不通过回完工审批，通过进入系统负责人审批 | 系统接口人 | 部门处理台 |
| `/api/rectifications/{taskNo}/system-owner-approval` | `POST` | 系统负责人审批整改完工结论；驳回回整改实施，通过进入安全系统接口人分发 | 系统负责人 | 部门处理台 |
| `/api/rectifications/{taskNo}/safety-auditor-assignment` | `POST` | 安全系统接口人分发指派安全审计员 | 安全系统接口人 | 安全侧处理 |
| `/api/rectifications/{taskNo}/verify` | `POST` | 安全审计员再认证；驳回回系统接口人判断，通过进入关闭前审批 | 安全审计员 | 安全侧处理 |
| `/api/rectifications/{taskNo}/office-leader-final-approval` | `POST` | 处室负责人关闭前审批；驳回回安全审计员再认证，通过进入系统负责人关闭审批 | 处室负责人 | 部门处理台 |
| `/api/rectifications/{taskNo}/system-owner-close-approval` | `POST` | 系统负责人关闭审批；驳回回安全审计员再认证，通过关闭归档 | 系统负责人 | 部门处理台 |
| `/api/feedbacks` | `GET` | 经验反馈列表 | `EVENT_MANAGER` | 经验反馈 |
| `/api/feedbacks` | `POST` | 手工新建反馈 | `EVENT_MANAGER` | 经验反馈 |
| `/api/feedbacks/from-event/{eventNo}` | `POST` | 从已关闭事件生成反馈草稿并指派编辑人/审核人 | `EVENT_MANAGER` | 调查台账/经验反馈 |
| `/api/feedbacks/{feedbackNo}` | `PUT` | 反馈编辑人维护反馈正文与后续流出意向 | 临时反馈编辑人 | 经验反馈 |
| `/api/feedbacks/{feedbackNo}/submit-review` | `POST` | 反馈编辑人提交审核 | 临时反馈编辑人 | 经验反馈 |
| `/api/feedbacks/{feedbackNo}/review` | `POST` | 反馈审核人审批或驳回 | 临时反馈审核人 | 经验反馈 |
| `/api/feedbacks/{feedbackNo}/publish` | `POST` | 发布反馈 | `EVENT_MANAGER` | 经验反馈 |
| `/api/feedbacks/{feedbackNo}/archive` | `POST` | 归档已发布反馈 | `EVENT_MANAGER` | 经验反馈 |

补充说明：

- 调查措施整改链的接收、内部分派、计划提交、计划审批、安全处室负责人审批计划、结果提交、完工审批、系统接口人判断、系统负责人审批、安全系统接口人分发、安全审计员再认证、关闭前审批和关闭审批全部复用独立整改模块接口，不为事件调查新建平行措施验证接口。
- 当整改任务 `sourceType=EVENT_ACTION` 时，`/api/rectifications/{taskNo}/verify` 的新语义是安全审计员再认证；系统负责人关闭审批通过后，事件模块才能同步措施状态并继续经验反馈阶段。
- 反馈接口需要显式区分“提交审核”和“审核决策”，避免一个接口既分派又审批造成流程语义不清。
- 反馈记录需保留 `targetType`、`targetNo`、`nextFlowType` 等后续流出字段；二期只记录意向，不直接调用培训、知识库、安全通告接口。

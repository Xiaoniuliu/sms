# 货运航空公司 SMS 一期 API 设计说明

## 1. 目标

一期 API 覆盖安全信息报告、独立整改模块和基础支撑。当前流程已升级为“报告初审分流 + 统一整改来源 + 独立整改闭环”模型：

- 登录与当前用户
- 组织、用户、字典和附件支撑
- 自愿报告、强制报告、匿名报告提交与详情
- 信息管理员初审、启动强制报告/风险评估/事件调查、责任分发
- 统一整改来源入口
- 整改任务接收、计划提交、计划双审批、整改实施、完工审批、系统接口判断、系统负责人审批、安全侧分发、审计员再认证、关闭前审批和关闭归档
- 钉钉组织同步、消息发送、待办同步

## 2. 一期接口清单

### 2.1 身份与权限

- `POST /api/auth/login`
- `POST /api/auth/dingtalk`
- `GET /api/auth/me`
- `GET /api/organizations/tree`
- `GET /api/users`

### 2.2 字典、文件与支撑

- `GET /api/dictionaries/{dictType}`
- `GET /api/files/policy`
- `GET /api/audit/events`

附件规则：

- 每个动作表单最多一个上传入口。
- 动作提交前必须确认动作名、草稿数量和文件名。
- 动作提交成功后，草稿附件变为已提交附件。
- 详情、历史、来源、汇总区域只展示已提交附件。
- 接口和 DTO 不向前端展示 `actionNo`、`attachmentNo`、`fileKey`、`evidenceKey` 等技术字段。

### 2.3 安全报告

- `GET /api/reports`
- `POST /api/reports`
- `GET /api/reports/{reportNo}`
- `POST /api/reports/{reportNo}/review`
- `POST /api/reports/{reportNo}/mandatory-form`
- `POST /api/reports/{reportNo}/assign-department`

说明：

- `review` 由信息管理员调用，负责有效/无效判断，并决定是否启动强制报告、风险评估、事件调查。
- 初审无效时必须填写原因，并关闭归档原自愿报告。
- 任一启动项为 true 时，在同一事务内创建关联强制报告、风险评估或事件调查记录，原自愿报告关闭归档，不创建整改任务。
- `mandatory-form` 只用于补齐由自愿报告转出的关联强制报告，补齐后该强制报告进入完整强制报告流程。
- 三项启动均为 false 时，信息管理员通过 `assign-department` 分派责任部门、系统接口人和处室负责人。
- 责任分发完成后，报告模块调用整改模块统一来源入口创建整改任务；报告模块不再承接整改闭环状态。
- 为兼容旧链路，`POST /api/reports/{reportNo}/assign` 可作为责任分发接口的兼容别名，但页面文案统一显示“责任分发”。

### 2.4 独立整改模块

- `GET /api/rectifications`
- `GET /api/rectifications/{taskNo}`
- `POST /api/rectifications/sources`
- `POST /api/rectifications/{taskNo}/accept`
- `POST /api/rectifications/{taskNo}/internal-assign`
- `POST /api/rectifications/{taskNo}/plan`
- `POST /api/rectifications/{taskNo}/plan-approval`
- `POST /api/rectifications/{taskNo}/safety-office-plan-approval`
- `POST /api/rectifications/{taskNo}/result`
- `POST /api/rectifications/{taskNo}/completion-approval`
- `POST /api/rectifications/{taskNo}/department-judgment`
- `POST /api/rectifications/{taskNo}/system-owner-approval`
- `POST /api/rectifications/{taskNo}/safety-auditor-assignment`
- `POST /api/rectifications/{taskNo}/verify`
- `POST /api/rectifications/{taskNo}/office-leader-final-approval`
- `POST /api/rectifications/{taskNo}/system-owner-close-approval`

说明：

- `sources`：统一整改来源入口，供报告、审核问题、事件措施、风险措施等模块创建整改任务。
- `accept`：系统接口人接收任务，并判断是否本系统责任问题。
- `systemResponsible=false` 时必须填写原因，整改任务回到责任重新分发节点，来源对象不关闭。
- `internal-assign`：系统接口人内部分派普通责任人。
- `plan`：普通责任人提交整改计划。
- `plan-approval`：处室负责人审批整改计划；通过后进入安全处室负责人审批计划。
- `safety-office-plan-approval`：安全处室负责人审批计划；通过后进入整改实施。
- `result`：普通责任人提交整改结果与证据。
- `completion-approval`：处室负责人审批完工；通过后进入系统接口人判断。
- `department-judgment`：系统接口人判断；不通过回完工审批，通过进入系统负责人审批。
- `system-owner-approval`：系统负责人审批；驳回回整改实施，通过进入安全系统接口人分发。
- `safety-auditor-assignment`：安全系统接口人分发指派安全审计员。
- `verify`：保留路径兼容旧调用，新语义为安全审计员再认证；驳回回系统接口人判断，通过进入处室负责人审批。
- `office-leader-final-approval`：处室负责人再认证后审批；驳回回安全审计员再认证，通过进入系统负责人关闭审批。
- `system-owner-close-approval`：系统负责人关闭审批；驳回回安全审计员再认证，通过后关闭归档。
- 为兼容旧链路，`POST /api/rectifications/{taskNo}/feedback` 可作为 `result` 的兼容别名。

### 2.5 钉钉集成

- `POST /api/integrations/dingtalk/sync/organizations`
- `POST /api/integrations/dingtalk/messages`
- `POST /api/integrations/dingtalk/todos`

## 3. 与数据库表的主要映射

- 登录与当前用户：`sys_user`、`sys_role`、`sys_user_role`
- 组织与用户查询：`sys_org`、`sys_user`
- 字典查询：`sys_dict_type`、`sys_dict_item`
- 报告接口：`sms_report`、`sms_report_attachment`、`sms_report_disposal`
- 业务关联：`sms_business_relation`
- 整改接口：`sms_rectification_task`、`sms_rectification_feedback`、`sms_rectification_evidence`、`sms_rectification_verify`
- 附件接口：附件中心相关表和动作附件表，按动作确认草稿附件
- 钉钉接口：`sms_dingtalk_user_map`、`sms_dingtalk_sync_log`、`sms_dingtalk_message`、`sms_dingtalk_todo`
- 审计接口：`sms_audit_log`

## 4. 状态与动作口径

报告状态：

- `SUBMITTED`
- `UNDER_REVIEW`
- `PENDING_ASSIGNMENT`
- `MANDATORY_FORM_PENDING`
- `CLOSED`
- `VOIDED`

报告动作：

- `REVIEW_APPROVE`
- `REVIEW_REJECT`
- `START_MANDATORY_REPORT`
- `START_RISK_ASSESSMENT`
- `START_EVENT_INVESTIGATION`
- `COMPLETE_MANDATORY_FORM`
- `ASSIGN_RESPONSIBILITY`
- `CREATE_RECTIFICATION_SOURCE`

整改任务状态：

- `PENDING_ACCEPT`
- `RETURNED_TO_ASSIGNMENT`
- `PENDING_INTERNAL_ASSIGN`
- `PENDING_PLAN_SUBMIT`
- `PENDING_PLAN_APPROVAL`
- `PENDING_SAFETY_OFFICE_PLAN_APPROVAL`
- `IMPLEMENTING`
- `PENDING_COMPLETION_APPROVAL`
- `PENDING_DEPARTMENT_JUDGMENT`
- `PENDING_DEPARTMENT_OWNER_APPROVAL`
- `PENDING_SAFETY_AUDITOR_ASSIGNMENT`
- `PENDING_SAFETY_AUDITOR_CERTIFICATION`
- `PENDING_OFFICE_LEADER_FINAL_APPROVAL`
- `PENDING_SYSTEM_OWNER_CLOSE_APPROVAL`
- `REJECTED_TO_IMPLEMENT`
- `CLOSED`

整改动作：

- `ACCEPT`
- `RETURN_TO_ASSIGNMENT`
- `INTERNAL_ASSIGN`
- `SUBMIT_PLAN`
- `APPROVE_PLAN`
- `REJECT_PLAN`
- `SAFETY_OFFICE_PLAN_APPROVE`
- `SAFETY_OFFICE_PLAN_REJECT`
- `SUBMIT_RESULT`
- `APPROVE_COMPLETION`
- `REJECT_COMPLETION`
- `DEPARTMENT_JUDGMENT_PASS`
- `DEPARTMENT_JUDGMENT_REJECT`
- `SYSTEM_OWNER_APPROVE`
- `SYSTEM_OWNER_REJECT`
- `ASSIGN_SAFETY_AUDITOR`
- `AUDITOR_CERTIFY_PASS`
- `AUDITOR_CERTIFY_REJECT`
- `OFFICE_LEADER_FINAL_APPROVE`
- `OFFICE_LEADER_FINAL_REJECT`
- `SYSTEM_OWNER_CLOSE_APPROVE`
- `SYSTEM_OWNER_CLOSE_REJECT`

## 5. 角色与验收口径

验收按 9 个业务点击角色执行：

1. 报告提交人：`cargo.supervisor`
2. 信息管理员：`sms.admin`
3. 系统接口人：`cargo.contact`
4. 普通责任人：`cargo.supervisor`
5. 处室负责人：`cargo.officelead`
6. 安全处室负责人：`safety.officelead`
7. 系统负责人：`cargo.manager`
8. 安全系统接口人：`safety.contact`
9. 安全审计员：`safety.auditor`

本期固定由 `cargo.supervisor` 同时承担“报告提交人”和“普通责任人”，但验收记录必须按两个业务身份分别记录点击动作。

## 6. 下一步实现建议

- 继续保持不引入 BPM，流程由业务表状态和处理记录驱动。
- 重点验证初审分流、三项均否后转整改、非本系统责任退回、计划双审批、完工后完整链路和各驳回路径。
- 前端统一使用详情接口返回的 `allowedTransitions`、权限码和当前处理人控制按钮显隐，避免自行推断流程。
- 后端、集成、验收必须使用真实 MySQL profile；H2 只能作为补充单元测试信号。

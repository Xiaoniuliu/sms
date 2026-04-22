# 货运航空公司 SMS 一期 API 设计说明

## 1. 目标

一期 API 覆盖最小可用闭环和基础支撑，但闭环已经升级为“责任部门内部流转 + 双审批”模型：

- 登录与当前用户
- 组织与用户查询
- 字典查询
- 安全报告提交、详情、初审、分派责任部门接口人、内部分发
- 整改任务接收、整改计划提交、计划审批、整改结果提交、完工审批、安全验证
- 钉钉组织同步、消息发送、待办同步

## 2. 一期接口清单

### 2.1 身份与权限

- `POST /api/auth/login`
- `POST /api/auth/dingtalk`
- `GET /api/auth/me`
- `GET /api/organizations/tree`
- `GET /api/users`

### 2.2 字典与支撑

- `GET /api/dictionaries/{dictType}`
- `GET /api/files/policy`
- `GET /api/audit/events`

### 2.3 安全报告

- `GET /api/reports`
- `POST /api/reports`
- `GET /api/reports/{reportNo}`
- `POST /api/reports/{reportNo}/review`
- `POST /api/reports/{reportNo}/assign-department`
- `POST /api/reports/{reportNo}/internal-assign`

说明：
- `assign-department` 由安全管理员调用，负责选定责任部门、部门接口人和部门负责人。
- `internal-assign` 由责任部门接口人调用，负责将任务分发给具体责任人。
- 为兼容旧链路，`POST /api/reports/{reportNo}/assign` 可作为 `assign-department` 的兼容别名。

### 2.4 整改闭环

- `GET /api/rectifications`
- `GET /api/rectifications/{taskNo}`
- `POST /api/rectifications/from-report/{reportNo}`
- `POST /api/rectifications/{taskNo}/accept`
- `POST /api/rectifications/{taskNo}/plan`
- `POST /api/rectifications/{taskNo}/plan-approval`
- `POST /api/rectifications/{taskNo}/result`
- `POST /api/rectifications/{taskNo}/completion-approval`
- `POST /api/rectifications/{taskNo}/verify`

说明：
- `accept`：责任部门接口人接收任务。
- `plan`：责任人提交整改计划。
- `plan-approval`：部门负责人审批整改计划。
- `result`：责任人提交整改结果与证据。
- `completion-approval`：部门负责人审批完工结果。
- `verify`：安全管理员做最终验证。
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
- 整改接口：`sms_rectification_task`、`sms_rectification_feedback`、`sms_rectification_evidence`、`sms_rectification_verify`
- 钉钉接口：`sms_dingtalk_user_map`、`sms_dingtalk_sync_log`、`sms_dingtalk_message`、`sms_dingtalk_todo`
- 审计接口：`sms_audit_log`

## 4. 状态与动作口径

报告动作：

- `REVIEW_APPROVE`
- `REVIEW_REJECT`
- `ASSIGN_TO_DEPT`
- `DEPT_ACCEPT`
- `INTERNAL_ASSIGN`
- `SUBMIT_PLAN`
- `APPROVE_PLAN`
- `REJECT_PLAN`
- `SUBMIT_RESULT`
- `APPROVE_COMPLETION`
- `REJECT_COMPLETION`
- `VERIFY_PASS`
- `VERIFY_REJECT`

整改任务状态：

- `PENDING_ACCEPT`
- `PENDING_INTERNAL_ASSIGN`
- `PENDING_PLAN_SUBMIT`
- `PENDING_PLAN_APPROVAL`
- `IMPLEMENTING`
- `PENDING_COMPLETION_APPROVAL`
- `PENDING_VERIFICATION`
- `REJECTED_TO_IMPLEMENT`
- `CLOSED`

## 5. 下一步实现建议

- 继续保持不引入 BPM，流程由业务表状态和处理记录驱动
- 重点验证计划审批驳回、完工审批驳回、安全验证驳回三条回退链路
- 前端统一使用详情接口返回的 `allowedTransitions` 控制按钮显隐，避免自行推断流程

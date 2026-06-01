# 货运航空公司 SMS 一期数据库设计文档

## 1. 设计目标

一期数据库围绕以下主链路设计：

`登录/权限 -> 安全报告 -> 信息管理员初审 -> 责任部门分发 -> 系统接口人接收/内部分派 -> 整改计划 -> 处室负责人审批计划 -> 安全处室负责人审批计划 -> 整改实施 -> 完工审批 -> 系统接口人判断 -> 系统负责人审批 -> 安全系统接口人分发 -> 安全审计员再认证 -> 处室负责人审批 -> 系统负责人关闭审批 -> 钉钉消息/待办 -> 审计留痕`

数据库正式目标为 `MySQL 8.0`。当前设计遵循以下原则：

- 核心业务对象必须具备唯一业务编号
- 所有流程状态变化必须留痕
- 计划审批、完工审批、系统接口判断、系统负责人审批、安全审计员再认证和关闭审批都必须有独立处理记录
- 敏感数据与普通业务数据分权控制
- 重要业务对象采用逻辑删除，不做物理删除
- 不引入 BPM，引擎仍由业务状态字段和处理记录控制

## 2. 一期表分组

### 2.1 身份与权限

- `sys_org`：组织机构
- `sys_user`：用户主表
- `sys_role`：角色主表
- `sys_user_role`：用户角色关系
- `sys_menu`：一期菜单定义
- `sys_permission`：权限点定义
- `sys_role_permission`：角色权限关系

### 2.2 基础支撑

- `sys_dict_type`：字典类型
- `sys_dict_item`：字典项
- `sys_number_rule`：编号规则
- `sys_message_template`：消息模板

### 2.3 安全报告

- `sms_report`：安全报告主表
- `sms_report_attachment`：报告附件
- `sms_report_disposal`：报告处理记录

### 2.4 整改闭环

- `sms_rectification_task`：整改任务主表
- `sms_rectification_feedback`：整改计划/整改结果反馈
- `sms_rectification_evidence`：整改证据
- `sms_rectification_verify`：计划审批、完工审批、系统判断、系统负责人审批、安全审计员再认证和关闭审批记录

### 2.5 钉钉集成

- `sms_dingtalk_user_map`：钉钉用户映射
- `sms_dingtalk_sync_log`：组织/用户同步日志
- `sms_dingtalk_message`：消息发送记录
- `sms_dingtalk_todo`：待办同步记录

### 2.6 审计留痕

- `sms_audit_log`：统一审计日志

## 3. 关键表关系说明

### 3.1 组织与权限

- `sys_org` 1 对多 `sys_user`
- `sys_user` 多对多 `sys_role`，通过 `sys_user_role` 关联
- `sys_menu` 自关联形成父子菜单树
- `sys_role` 多对多 `sys_permission`，通过 `sys_role_permission` 关联
- `sys_menu.permission_code` 与 `sys_permission.permission_code` 对齐，用于菜单与权限点映射

### 3.2 报告主链路

- `sms_report` 1 对多 `sms_report_attachment`
- `sms_report` 1 对多 `sms_report_disposal`
- `sms_report` 1 对多 `sms_rectification_task`

### 3.3 整改闭环

- `sms_rectification_task` 1 对多 `sms_rectification_feedback`
- `sms_rectification_feedback` 1 对多 `sms_rectification_evidence`
- `sms_rectification_task` 1 对多 `sms_rectification_verify`

### 3.4 钉钉触达

- `sys_user` 1 对 1 或 1 对多 `sms_dingtalk_user_map`
- `sms_report` / `sms_rectification_task` 可分别关联 `sms_dingtalk_message`
- `sms_rectification_task` 可关联 `sms_dingtalk_todo`

## 4. 核心表字段设计摘要

### 4.1 `sms_report`

关键字段：

- `report_no`：报告编号，唯一
- `report_type`：报告类型
- `report_status`：报告状态
- `current_org_id`：当前责任部门
- `current_assignee_id`：当前处理人
- `department_contact_id`：系统接口人（沿用历史字段名）
- `department_approver_id`：处室负责人或系统负责人（沿用历史字段名，具体语义由当前流程节点决定）

报告状态建议：

- `SUBMITTED`
- `UNDER_REVIEW`
- `DEPT_ASSIGNED`
- `INTERNAL_DISPATCHED`
- `PLAN_PENDING_APPROVAL`
- `IMPLEMENTING`
- `COMPLETION_PENDING_APPROVAL`
- `PENDING_VERIFICATION`
- `CLOSED`
- `VOIDED`

### 4.2 `sms_rectification_task`

关键字段：

- `task_no`：整改任务编号，唯一
- `source_type`：来源类型，报告/审核/风险
- `source_no`：来源业务编号
- `task_status`：任务状态
- `responsible_org_id`：责任部门
- `department_contact_id`：系统接口人（沿用历史字段名）
- `department_approver_id`：处室负责人或系统负责人（沿用历史字段名，具体语义由当前流程节点决定）
- `assignee_id`：责任人
- `measure`：整改要求
- `plan_content`：整改计划
- `plan_due_date`：计划完成时间
- `plan_submitted_by`：计划提交人
- `completion_summary`：整改结果
- `result_submitted_by`：结果提交人
- `last_rejected_stage`：最近驳回环节
- `verified_flag`：是否完成最终验证

整改任务状态建议：

- `PENDING_ACCEPT`
- `PENDING_INTERNAL_ASSIGN`
- `PENDING_PLAN_SUBMIT`
- `PENDING_PLAN_APPROVAL`
- `IMPLEMENTING`
- `PENDING_COMPLETION_APPROVAL`
- `PENDING_VERIFICATION`
- `REJECTED_TO_IMPLEMENT`
- `CLOSED`

### 4.3 `sms_rectification_feedback`

关键字段：

- `feedback_no`：反馈编号
- `feedback_type`：`PLAN` / `RESULT`
- `feedback_result`：计划内容或整改结果
- `evidence_key`：证据键
- `from_status`：原状态
- `to_status`：目标状态
- `feedback_user_id`：提交人

### 4.4 `sms_rectification_verify`

关键字段：

- `approval_stage`：`PLAN` / `COMPLETION` / `SAFETY`
- `verify_result`：审批或验证结果
- `from_status`：原状态
- `to_status`：目标状态
- `verify_comment`：审批意见
- `verifier_id`：审批/验证人

### 4.5 `sys_menu`

关键字段：

- `menu_code`：菜单编码，唯一
- `menu_name`：菜单名称
- `parent_id`：父菜单 ID
- `menu_type`：`CATALOG` / `MENU`
- `route_path`：前端路由
- `component_name`：前端页面组件
- `icon_name`：菜单图标
- `permission_code`：关联页面查看权限编码
- `sort_no`：排序号

一期菜单存储范围：

- 5 个父菜单
- 17 个子菜单/入口
- 详情页不单独建菜单，仅在页面内部承接

### 4.6 `sys_permission`

关键字段：

- `permission_code`：权限编码，唯一
- `permission_name`：权限名称
- `module_code`：模块编码
- `action_code`：动作编码
- `permission_type`：`PAGE` / `ACTION`

一期权限范围：

- 页面查看权限
- 报告提报、初审、分派权限
- 整改计划、整改结果、接收、分发、审批、验证权限
- 基础数据与系统管理编辑权限

### 4.7 `sys_role_permission`

关键字段：

- `role_id`：角色 ID
- `permission_id`：权限 ID

用途说明：

- 用于把报告提交人、信息管理员、系统接口人、普通责任人、处室负责人、安全处室负责人、系统负责人、安全系统接口人、安全审计员、系统管理员映射到一期页面与动作权限

## 5. 一期主链路数据流

1. 用户通过 `sys_user` 和 `sms_dingtalk_user_map` 完成身份映射
2. 菜单与权限通过 `sys_menu`、`sys_permission`、`sys_role_permission` 建立 RBAC 基础能力
3. 员工提交报告后写入 `sms_report` 与 `sms_report_attachment`
4. 初审、分派责任部门、部门接收、内部分发等动作写入 `sms_report_disposal`
5. 分派责任部门后生成 `sms_rectification_task`
6. 责任人提交整改计划或整改结果时写入 `sms_rectification_feedback`
7. 处室负责人计划审批、安全处室负责人计划审批、完工审批、系统接口人判断、系统负责人审批、安全审计员再认证、关闭前审批和关闭审批写入 `sms_rectification_verify`
8. 钉钉通知与待办写入 `sms_dingtalk_message`、`sms_dingtalk_todo`
9. 所有关键操作同步写入 `sms_audit_log`

## 6. 与 API 的对应关系

- 报告提交 API 对应：`sms_report`、`sms_report_attachment`
- 菜单与权限初始化对应：`sys_menu`、`sys_permission`、`sys_role_permission`
- 报告初审/分派/内部分发 API 对应：`sms_report_disposal`
- 整改任务详情 API 对应：`sms_rectification_task`
- 整改计划/整改结果 API 对应：`sms_rectification_feedback`
- 计划审批/完工审批/系统判断/再认证/关闭审批 API 对应：`sms_rectification_verify`
- 钉钉同步 API 对应：`sms_dingtalk_user_map`、`sms_dingtalk_sync_log`
- 钉钉通知/待办 API 对应：`sms_dingtalk_message`、`sms_dingtalk_todo`

## 7. 当前默认说明

- 一期仍只设计内部用户使用场景，外委单位不直接登录
- 一期不单独建设数仓，统计报表从业务库读取
- 一期保留旧直派状态的兼容显示，但新增数据按双审批流程写入

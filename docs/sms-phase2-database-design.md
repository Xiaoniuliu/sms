# SMS 二期数据库设计

## 1. 文档定位

本文档定义二期数据库扩展原则，重点说明：

- 一期现有表的复用与扩展
- 二期新增表清单
- 公司/部门/处室/人员模型字段
- 数据范围、领导岗位、临时指派字段
- 钉钉同步映射字段
- 统一待办与统一留痕字段

## 2. 一期现有表复用与扩展

### 2.1 继续复用的核心表

- `sys_org`
- `sys_user`
- `sys_role`
- `sys_permission`
- `sys_user_role`
- `sms_report`
- `sms_report_disposal`
- `sms_rectification_task`
- `sms_rectification_feedback`
- `sms_rectification_verify`
- `sms_attachment`

### 2.2 二期优先扩展字段

#### `sys_org`

- `unit_type`
- `parent_unit_id`
- `sync_source`
- `external_sync_id`
- `department_leader_user_id`
- `office_leader_user_id`
- `sort_no`

#### `sys_user`

- `company_id`
- `department_id`
- `office_id`
- `employee_no`
- `post_name`
- `status`

#### `sys_user_role`

- 继续承载业务角色映射
- 结构岗位建议新增单独关系表或单独字段，不与业务角色混用

#### `sms_report`

- 二期如需风险、事件等来源追溯，可继续补：
  - `source_business_type`
  - `source_business_no`

#### `sms_rectification_task`

- 继续作为统一整改执行底座复用
- 新增来源字段：
  - `source_business_type`
  - `source_business_no`
  - `source_stage`

## 3. 公司/部门/处室/人员模型

### 3.1 单位主数据

建议继续沿用现有 `sys_org` 底表，但业务口径统一称为“单位”。

| 字段 | 说明 |
| --- | --- |
| `id` | 主键 |
| `org_code` | 单位编码 |
| `org_name` | 单位名称 |
| `unit_type` | `COMPANY / DEPARTMENT / OFFICE` |
| `parent_unit_id` | 上级单位 |
| `sync_source` | `MANUAL / DINGTALK` |
| `external_sync_id` | 钉钉外部节点标识 |
| `department_leader_user_id` | 部门负责人 |
| `office_leader_user_id` | 处室负责人 |
| `sort_no` | 排序 |
| `status` | 启用状态 |
| `created_at` / `updated_at` | 留痕 |

### 3.2 用户主数据

| 字段 | 说明 |
| --- | --- |
| `id` | 主键 |
| `username` | 登录名 |
| `display_name` | 显示名 |
| `employee_no` | 工号 |
| `company_id` | 所属公司 |
| `department_id` | 所属部门 |
| `office_id` | 所属处室 |
| `post_name` | 岗位名称 |
| `status` | 启用/禁用 |
| `mobile` / `email` | 联系方式 |

## 4. 结构岗位、业务角色、临时指派

### 4.1 结构岗位

建议新增：
- `sys_user_structural_post`

字段：
- `id`
- `user_id`
- `structural_post_code`
- `company_id`
- `department_id`
- `office_id`
- `is_primary`

### 4.2 业务角色

继续使用：
- `sys_role`
- `sys_user_role`

### 4.3 临时指派

临时指派不进入全局 RBAC 表，按单据表维护：

- `sms_rectification_task`
  - 系统接口人、普通责任人、处室负责人、系统负责人、安全系统接口人、安全审计员
- 二期风险表
  - 措施责任人
- 审核表
  - 审核组长、审核员
- 事件表
  - 调查组长、调查成员、反馈审核人

## 5. 数据范围模型

建议新增：
- `sys_role_data_scope`
- 或在角色配置中增加 `scope_code`

数据范围固定值：
- `GLOBAL`
- `COMPANY`
- `DEPARTMENT`
- `OFFICE`
- `SELF`
- `PARTICIPATED`

所有列表接口必须服务端过滤，不再依赖前端拼“与我相关”。

## 6. 统一待办与统一留痕

### 6.1 统一待办

建议新增：
- `sms_workbench_todo_view`（视图）或直接服务层聚合

统一待办返回字段最少需要：
- `todo_type`
- `biz_type`
- `biz_no`
- `biz_title`
- `source_type`
- `source_no`
- `sub_task_no`
- `stage`
- `status`
- `role_hint`
- `due_date`
- `action_target`

### 6.2 统一留痕

建议新增：
- `sms_business_action_log`

字段最少包含：
- `id`
- `business_type`
- `business_no`
- `sub_task_no`
- `action_code`
- `action_name`
- `from_status`
- `to_status`
- `operator_user_id`
- `operator_name`
- `target_user_id`
- `target_name`
- `comment`
- `created_at`

## 7. 钉钉同步映射

建议新增：

### 7.1 同步节点表

- `sms_dingtalk_sync_node`

字段：
- `id`
- `external_sync_id`
- `node_name`
- `node_type`
- `parent_external_sync_id`
- `raw_level`
- `sync_batch_no`
- `sync_status`
- `bound_unit_id`

### 7.2 同步用户映射表

- `sms_dingtalk_user_bind`

字段：
- `id`
- `dingtalk_user_id`
- `username`
- `display_name`
- `bound_user_id`
- `bound_office_id`
- `sync_batch_no`

### 7.3 同步冲突表

- `sms_dingtalk_sync_conflict`

字段：
- `id`
- `conflict_type`
- `external_sync_id`
- `conflict_message`
- `resolved_flag`
- `resolved_by`
- `resolved_at`

## 8. 风险管理新增表

- `sms_hazard_source`
- `sms_risk_record`
- `sms_risk_assessment`
- `sms_risk_action`
- `sms_risk_review`

### `sms_risk_record`

关键字段：
- `risk_no`
- `title`
- `source_type`
- `source_no`
- `company_id`
- `department_id`
- `office_id`
- `owner_user_id`
- `status`
- `risk_level`
- `hazard_no`
- `created_at`
- `approval_status`

补充说明：

- 高风险审批不单独新建平行主表，审批动作、驳回意见与状态流转统一写入业务动作留痕。
- 风险状态至少应覆盖：待评估、待高风险审批、措施执行中、待验证、待复评、已归档。

## 9. 审核监督新增表

- `sms_audit_plan`
- `sms_audit_template`
- `sms_audit_template_item`
- `sms_audit_execution`
- `sms_audit_execution_item`
- `sms_audit_finding`
- `sms_audit_recheck`

### `sms_audit_finding`

关键字段：
- `finding_no`
- `plan_no`
- `execution_no`
- `template_item_no`
- `title`
- `level`
- `status`
- `source_rectification_task_no`
- `responsible_department_id`
- `responsible_user_id`

补充说明：

- 审核问题整改不再自建独立审批链，继续关联一期整改引擎表：`sms_rectification_task`、`sms_rectification_feedback`、`sms_rectification_verify`。
- 审核问题状态需要能映射整改计划待审批、整改实施中、完工待审批、待审核验证、已关闭、抽查复核中等阶段。

## 10. 事件调查与经验反馈新增表

- `sms_event_case`
- `sms_event_team_member`
- `sms_event_evidence`
- `sms_event_timeline`
- `sms_event_cause`
- `sms_event_action`
- `sms_event_report`
- `sms_feedback_item`

### `sms_event_case`

关键字段：
- `event_no`
- `title`
- `level`
- `status`
- `company_id`
- `department_id`
- `office_id`
- `case_owner_user_id`
- `team_lead_user_id`
- `source_report_no`

### `sms_feedback_item`

关键字段：
- `feedback_no`
- `title`
- `source_event_no`
- `status`
- `reviewer_user_id`
- `published_at`

### 事件调查和反馈流转扩展原则

- `sms_event_action` 必须能关联一期整改任务，至少保留 `rectification_task_no`、`responsible_user_id`、`manager_user_id`、`action_status`。
- 事件措施状态应映射一期整改状态：待接收、待内部分派、计划待审批、实施中、完工待审批、待事件验证、已关闭、驳回重改。
- `sms_event_case` 应保留当前节点、当前处理人和关闭前验证人字段，页面和待办从这些字段生成当前处理事项。
- `sms_feedback_item` 应区分 `editor_user_id`、`reviewer_user_id`、`publisher_user_id`，避免反馈编辑、审核、发布责任混在一个角色里。
- `sms_feedback_item.status` 至少覆盖：草稿、编辑中、审核中、审核驳回、审核通过、已发布、已归档。
- 反馈表预留 `target_type`、`target_no`、`next_flow_type`、`flow_instance_no` 字段，用于后续流出到培训、知识库、安全通告或持续改进流程；二期只记录字段，不要求创建下游单据。

## 11. 实施原则

- 二期新增表全部带 `created_at / updated_at`
- 所有业务主表都要显式记录公司/部门/处室归属
- 单据内临时指派只保留在业务表，不扩散成全局常驻角色
- 统一整改引擎继续复用，不为风险/审核/事件再造平行整改链
- 文档、状态枚举、页面文案和留痕动作名称必须使用同一套审批链口径

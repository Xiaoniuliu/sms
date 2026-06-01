insert into sys_org (
    id, org_code, org_name, parent_id, org_level, org_path, unit_type, sync_source, sort_no, status, deleted_flag, created_at, updated_at
)
values
    (10, 'CARGO-AIR', '货运航空公司', null, 1, '/CARGO-AIR', 'COMPANY', 'MANUAL', 0, 'A', 0, current_timestamp, current_timestamp),
    (1, 'HQ-SAFETY', '安全管理部', 10, 2, '/CARGO-AIR/HQ-SAFETY', 'DEPARTMENT', 'MANUAL', 1, 'A', 0, current_timestamp, current_timestamp),
    (2, 'HQ-SAFETY-RISK', '风险管理办公室', 1, 3, '/CARGO-AIR/HQ-SAFETY/HQ-SAFETY-RISK', 'OFFICE', 'MANUAL', 1, 'A', 0, current_timestamp, current_timestamp),
    (3, 'CARGO-HANDLING', '货运操作中心', 10, 2, '/CARGO-AIR/CARGO-HANDLING', 'DEPARTMENT', 'MANUAL', 2, 'A', 0, current_timestamp, current_timestamp);

insert into sys_org (
    id, org_code, org_name, parent_id, org_level, org_path, unit_type, sync_source, sort_no, status, deleted_flag, created_at, updated_at
)
values
    (4, 'CARGO-HANDLING-OPS', 'Cargo Handling Ops Office', 3, 3, '/CARGO-AIR/CARGO-HANDLING/CARGO-HANDLING-OPS', 'OFFICE', 'MANUAL', 1, 'A', 0, current_timestamp, current_timestamp);

insert into sys_user (
    id, username, display_name, employee_no, mobile, email, org_id, post_name, password_hash, user_source, status, deleted_flag, created_at, updated_at
)
values
    (10001, 'sms.admin', '信息管理员', 'A0001', '13800000001', 'admin@sms.local', 1, '信息管理员', 'N/A', 'LOCAL', 'A', 0, current_timestamp, current_timestamp),
    (10002, 'cargo.supervisor', '货站主管', 'C0001', '13800000002', 'cargo@sms.local', 3, '整改责任人', 'N/A', 'LOCAL', 'A', 0, current_timestamp, current_timestamp),
    (10003, 'cargo.contact', '系统接口人', 'C0002', '13800000003', 'contact@sms.local', 3, '系统接口人', 'N/A', 'LOCAL', 'A', 0, current_timestamp, current_timestamp),
    (10004, 'cargo.manager', '系统负责人', 'C0003', '13800000004', 'manager@sms.local', 3, '系统负责人', 'N/A', 'LOCAL', 'A', 0, current_timestamp, current_timestamp);

insert into sys_user (
    id, username, display_name, employee_no, mobile, email, org_id, post_name, password_hash, user_source, status, deleted_flag, created_at, updated_at
)
values
    (10005, 'cargo.officelead', 'Cargo Office Leader', 'C0004', '13800000005', 'officelead@sms.local', 4, 'Office Leader', 'N/A', 'LOCAL', 'A', 0, current_timestamp, current_timestamp);

update sys_user set org_id = 4, post_name = 'Rectification Owner' where id = 10002;
update sys_user set org_id = 4, post_name = '系统接口人' where id = 10003;
update sys_user set org_id = 3, post_name = '系统负责人' where id = 10004;

insert into sys_role (id, role_code, role_name, role_category, role_scope, status, created_at, updated_at)
values
    (1, 'SAFETY_ADMIN', '信息管理员', 'BUSINESS', 'ORG', 'A', current_timestamp, current_timestamp),
    (2, 'SYSTEM_CONFIG_VIEW', '系统配置只读', 'BUSINESS', 'ORG', 'A', current_timestamp, current_timestamp),
    (3, 'REPORTER', '报告人', 'BUSINESS', 'ORG', 'A', current_timestamp, current_timestamp),
    (4, 'DEPARTMENT_CONTACT', '系统接口人', 'BUSINESS', 'ORG', 'A', current_timestamp, current_timestamp),
    (5, 'DEPARTMENT_MANAGER', '系统负责人', 'BUSINESS', 'ORG', 'A', current_timestamp, current_timestamp),
    (6, 'RECTIFICATION_OWNER', '整改责任人', 'BUSINESS', 'ORG', 'A', current_timestamp, current_timestamp),
    (7, 'SYSTEM_ADMIN', '系统管理员', 'BUSINESS', 'ORG', 'A', current_timestamp, current_timestamp),
    (8, 'EMPLOYEE', '普通员工', 'STRUCTURAL', 'ORG', 'A', current_timestamp, current_timestamp),
    (9, 'DEPARTMENT_LEADER', '部门负责人岗位', 'STRUCTURAL', 'ORG', 'A', current_timestamp, current_timestamp),
    (10, 'OFFICE_LEADER', '处室负责人岗位', 'STRUCTURAL', 'ORG', 'A', current_timestamp, current_timestamp),
    (11, 'COMPANY_LEADER', '公司管理层岗位', 'STRUCTURAL', 'ORG', 'A', current_timestamp, current_timestamp),
    (12, 'FLOW_OPERATOR', '部门流转岗', 'BUSINESS', 'ORG', 'A', current_timestamp, current_timestamp),
    (13, 'RECTIFICATION_EXECUTOR', '整改执行岗', 'BUSINESS', 'ORG', 'A', current_timestamp, current_timestamp),
    (14, 'RISK_MANAGER', '风险管理员', 'BUSINESS', 'ORG', 'A', current_timestamp, current_timestamp),
    (15, 'AUDIT_MANAGER', '审核管理员', 'BUSINESS', 'ORG', 'A', current_timestamp, current_timestamp),
    (16, 'EVENT_MANAGER', '事件管理员', 'BUSINESS', 'ORG', 'A', current_timestamp, current_timestamp);

insert into sys_user_role (id, user_id, role_id, created_at)
values
    (1, 10001, 1, current_timestamp),
    (2, 10001, 2, current_timestamp),
    (3, 10001, 7, current_timestamp),
    (4, 10001, 3, current_timestamp),
    (5, 10001, 11, current_timestamp),
    (6, 10002, 3, current_timestamp),
    (7, 10002, 6, current_timestamp),
    (8, 10002, 8, current_timestamp),
    (9, 10003, 4, current_timestamp),
    (10, 10003, 12, current_timestamp),
    (11, 10003, 8, current_timestamp),
    (12, 10004, 5, current_timestamp),
    (13, 10004, 9, current_timestamp),
    (14, 10001, 15, current_timestamp);

insert into sys_user_role (id, user_id, role_id, created_at)
values
    (10015, 10005, 3, current_timestamp),
    (10016, 10005, 6, current_timestamp),
    (10017, 10005, 8, current_timestamp),
    (10018, 10005, 10, current_timestamp);

insert into sms_dingtalk_user_map (id, user_id, dingtalk_user_id, dingtalk_union_id, active_flag, updated_at)
values
    (1, 10001, 'dt_sms_admin', 'union_sms_admin', 1, current_timestamp),
    (2, 10002, 'dt_cargo_supervisor', 'union_cargo_supervisor', 1, current_timestamp),
    (3, 10003, 'dt_cargo_contact', 'union_cargo_contact', 1, current_timestamp),
    (4, 10004, 'dt_cargo_manager', 'union_cargo_manager', 1, current_timestamp);

insert into sms_dingtalk_user_map (id, user_id, dingtalk_user_id, dingtalk_union_id, active_flag, updated_at)
values
    (5, 10005, 'dt_cargo_officelead', 'union_cargo_officelead', 1, current_timestamp);

insert into sys_menu (id, parent_id, menu_code, menu_name, menu_type, route_path, component_name, icon_name, permission_code, sort_no, status, created_at, updated_at)
values
    (1, null, 'HOME', '首页', 'CATALOG', null, null, 'LayoutDashboard', null, 1, 'A', current_timestamp, current_timestamp),
    (2, null, 'REPORTS', '安全报告', 'CATALOG', null, null, 'ShieldAlert', null, 2, 'A', current_timestamp, current_timestamp),
    (3, null, 'RECTIFICATION', '整改闭环', 'CATALOG', null, null, 'ClipboardCheck', null, 3, 'A', current_timestamp, current_timestamp),
    (4, null, 'FOUNDATION', '基础数据', 'CATALOG', null, null, 'FolderCog', null, 4, 'A', current_timestamp, current_timestamp),
    (5, null, 'SYSTEM', '系统管理', 'CATALOG', null, null, 'Settings', null, 5, 'A', current_timestamp, current_timestamp),
    (11, 1, 'WORKBENCH', '首页', 'MENU', '/workbench', 'DashboardPage', 'LayoutDashboard', 'sms:workbench:view', 1, 'A', current_timestamp, current_timestamp),
    (21, 2, 'VOLUNTARY_REPORT', '自愿报告', 'MENU', '/reports/voluntary', 'ReportSubmissionPage', 'ShieldAlert', 'sms:report-voluntary:view', 1, 'A', current_timestamp, current_timestamp),
    (22, 2, 'MANDATORY_REPORT', '强制报告', 'MENU', '/reports/mandatory', 'ReportSubmissionPage', 'ShieldAlert', 'sms:report-mandatory:view', 2, 'A', current_timestamp, current_timestamp),
    (23, 2, 'ANONYMOUS_REPORT', '匿名报告', 'MENU', '/reports/anonymous', 'ReportSubmissionPage', 'ShieldAlert', 'sms:report-anonymous:view', 3, 'A', current_timestamp, current_timestamp),
    (24, 2, 'REPORT_CENTER', '报告中心', 'MENU', '/reports/center', 'ReportsPage', 'ShieldAlert', 'sms:report-center:view', 4, 'A', current_timestamp, current_timestamp),
    (31, 3, 'RECTIFICATION_TASK', '整改任务台', 'MENU', '/rectification/tasks', 'RectificationsPage', 'ClipboardCheck', 'sms:rectification-task:view', 1, 'A', current_timestamp, current_timestamp),
    (32, 3, 'DEPARTMENT_WORKBENCH', '部门处理台', 'MENU', '/rectification/department', 'RectificationsPage', 'Wrench', 'sms:department-workbench:view', 2, 'A', current_timestamp, current_timestamp),
    (33, 3, 'SAFETY_VERIFICATION', '安全侧处理', 'MENU', '/rectification/verification', 'RectificationsPage', 'ClipboardCheck', 'sms:safety-verification:view', 3, 'A', current_timestamp, current_timestamp),
    (41, 4, 'ORG', '公司结构', 'MENU', '/foundation/company-structure', 'CompanyStructurePage', 'FolderCog', 'sms:org:view', 1, 'A', current_timestamp, current_timestamp),
    (42, 4, 'USER', '用户管理', 'MENU', '/foundation/users', 'UserManagementPage', 'UserSquare2', 'sms:user:view', 2, 'A', current_timestamp, current_timestamp),
    (43, 4, 'ROLE', '角色权限', 'MENU', '/foundation/roles', 'SettingsPage', 'UserSquare2', 'sms:role:view', 3, 'A', current_timestamp, current_timestamp),
    (44, 4, 'DICT', '字典配置', 'MENU', '/foundation/dictionaries', 'SettingsPage', 'FolderCog', 'sms:dict:view', 4, 'A', current_timestamp, current_timestamp),
    (45, 4, 'NUMBER_RULE', '编号规则', 'MENU', '/foundation/number-rules', 'SettingsPage', 'FolderCog', 'sms:number-rule:view', 5, 'A', current_timestamp, current_timestamp),
    (46, 4, 'DINGTALK_SYNC', '钉钉同步', 'MENU', '/foundation/dingtalk-sync', 'DingTalkSyncPage', 'Smartphone', 'sms:dingtalk-sync:view', 6, 'A', current_timestamp, current_timestamp),
    (51, 5, 'OPERATION_LOG', '操作日志', 'MENU', '/system/operation-logs', 'SettingsPage', 'Settings', 'sms:operation-log:view', 1, 'A', current_timestamp, current_timestamp),
    (52, 5, 'MESSAGE_TEMPLATE', '消息模板', 'MENU', '/system/message-templates', 'SettingsPage', 'Settings', 'sms:message-template:view', 2, 'A', current_timestamp, current_timestamp),
    (53, 5, 'FLOW_SHOWCASE', '流程展示', 'MENU', '/system/flow-showcase', 'FlowShowcasePage', 'Settings', 'sms:message-template:view', 3, 'A', current_timestamp, current_timestamp);

insert into sys_menu (id, parent_id, menu_code, menu_name, menu_type, route_path, component_name, icon_name, permission_code, sort_no, status, created_at, updated_at)
values
    (71, null, 'AUDIT_MANAGEMENT', '审核监督', 'CATALOG', null, null, 'ClipboardCheck', null, 7, 'A', current_timestamp, current_timestamp),
    (72, 71, 'AUDIT_PLANS', '审核计划', 'MENU', '/audit/plans', 'AuditPlansPage', 'ClipboardCheck', 'sms:audit-plan:view', 1, 'A', current_timestamp, current_timestamp),
    (73, 71, 'AUDIT_TEMPLATES', '检查模板', 'MENU', '/audit/templates', 'AuditTemplatesPage', 'FileEdit', 'sms:audit-template:view', 2, 'A', current_timestamp, current_timestamp),
    (74, 71, 'AUDIT_EXECUTIONS', '现场检查', 'MENU', '/audit/executions', 'AuditExecutionsPage', 'ListChecks', 'sms:audit-execution:view', 3, 'A', current_timestamp, current_timestamp),
    (75, 71, 'AUDIT_RECHECKS', '问题复核', 'MENU', '/audit/rechecks', 'AuditRechecksPage', 'ClipboardCheck', 'sms:audit-finding:view', 4, 'A', current_timestamp, current_timestamp);

insert into sys_permission (id, permission_code, permission_name, module_code, action_code, permission_type, status, created_at, updated_at)
values
    (1, 'sms:workbench:view', '查看首页', 'workbench', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (2, 'sms:todo:view', '查看我的待办', 'todo', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (3, 'sms:my-report:view', '查看我的报告', 'my-report', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (4, 'sms:report-voluntary:view', '查看自愿报告', 'report-voluntary', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (5, 'sms:report-voluntary:submit', '提交自愿报告', 'report-voluntary', 'submit', 'ACTION', 'A', current_timestamp, current_timestamp),
    (6, 'sms:report-mandatory:view', '查看强制报告', 'report-mandatory', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (7, 'sms:report-mandatory:submit', '提交强制报告', 'report-mandatory', 'submit', 'ACTION', 'A', current_timestamp, current_timestamp),
    (8, 'sms:report-anonymous:view', '查看匿名报告', 'report-anonymous', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (9, 'sms:report-anonymous:submit', '提交匿名报告', 'report-anonymous', 'submit', 'ACTION', 'A', current_timestamp, current_timestamp),
    (10, 'sms:report-center:view', '查看报告中心', 'report-center', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (11, 'sms:report-center:detail', '查看报告详情', 'report-center', 'detail', 'ACTION', 'A', current_timestamp, current_timestamp),
    (12, 'sms:report-center:review', '执行报告初审', 'report-center', 'review', 'ACTION', 'A', current_timestamp, current_timestamp),
    (13, 'sms:report-center:assign-department', '分派责任部门', 'report-center', 'assign-department', 'ACTION', 'A', current_timestamp, current_timestamp),
    (14, 'sms:report-center:timeline', '查看报告时间线', 'report-center', 'timeline', 'ACTION', 'A', current_timestamp, current_timestamp),
    (15, 'sms:rectification-task:view', '查看整改任务台', 'rectification-task', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (16, 'sms:rectification-task:detail', '查看整改任务详情', 'rectification-task', 'detail', 'ACTION', 'A', current_timestamp, current_timestamp),
    (17, 'sms:rectification-task:submit-plan', '提交整改计划', 'rectification-task', 'submit-plan', 'ACTION', 'A', current_timestamp, current_timestamp),
    (18, 'sms:rectification-task:submit-result', '提交整改结果', 'rectification-task', 'submit-result', 'ACTION', 'A', current_timestamp, current_timestamp),
    (19, 'sms:department-workbench:view', '查看部门处理台', 'department-workbench', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (20, 'sms:department-workbench:accept', '接收整改任务', 'department-workbench', 'accept', 'ACTION', 'A', current_timestamp, current_timestamp),
    (21, 'sms:department-workbench:internal-assign', '内部分派整改任务', 'department-workbench', 'internal-assign', 'ACTION', 'A', current_timestamp, current_timestamp),
    (22, 'sms:department-workbench:approve-plan', '审批整改计划', 'department-workbench', 'approve-plan', 'ACTION', 'A', current_timestamp, current_timestamp),
    (23, 'sms:department-workbench:approve-completion', '审批整改完工', 'department-workbench', 'approve-completion', 'ACTION', 'A', current_timestamp, current_timestamp),
    (24, 'sms:safety-verification:view', '查看安全侧处理', 'safety-verification', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (25, 'sms:safety-verification:verify', '兼容安全审计员再认证', 'safety-verification', 'verify', 'ACTION', 'A', current_timestamp, current_timestamp),
    (26, 'sms:org:view', '查看公司结构', 'org', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (27, 'sms:org:edit', '编辑公司结构', 'org', 'edit', 'ACTION', 'A', current_timestamp, current_timestamp),
    (28, 'sms:user:view', '查看用户管理', 'user', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (29, 'sms:user:edit', '编辑用户管理', 'user', 'edit', 'ACTION', 'A', current_timestamp, current_timestamp),
    (30, 'sms:role:view', '查看角色权限', 'role', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (31, 'sms:role:edit', '编辑角色权限', 'role', 'edit', 'ACTION', 'A', current_timestamp, current_timestamp),
    (32, 'sms:dict:view', '查看字典配置', 'dict', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (33, 'sms:dict:edit', '编辑字典配置', 'dict', 'edit', 'ACTION', 'A', current_timestamp, current_timestamp),
    (34, 'sms:number-rule:view', '查看编号规则', 'number-rule', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (35, 'sms:number-rule:edit', '编辑编号规则', 'number-rule', 'edit', 'ACTION', 'A', current_timestamp, current_timestamp),
    (36, 'sms:operation-log:view', '查看操作日志', 'operation-log', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (37, 'sms:operation-log:export', '导出操作日志', 'operation-log', 'export', 'ACTION', 'A', current_timestamp, current_timestamp),
    (38, 'sms:message-template:view', '查看消息模板', 'message-template', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (39, 'sms:message-template:edit', '编辑消息模板', 'message-template', 'edit', 'ACTION', 'A', current_timestamp, current_timestamp),
    (40, 'sms:dingtalk-sync:view', '查看钉钉同步', 'dingtalk-sync', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (41, 'sms:dingtalk-sync:sync', '执行钉钉同步', 'dingtalk-sync', 'sync', 'ACTION', 'A', current_timestamp, current_timestamp),
    (42, 'sms:dingtalk-sync:bind', '绑定钉钉映射', 'dingtalk-sync', 'bind', 'ACTION', 'A', current_timestamp, current_timestamp);

insert into sys_permission (id, permission_code, permission_name, module_code, action_code, permission_type, status, created_at, updated_at)
values
    (57, 'sms:audit-plan:view', '查看审核计划', 'audit-plan', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (58, 'sms:audit-plan:edit', '维护审核计划', 'audit-plan', 'edit', 'ACTION', 'A', current_timestamp, current_timestamp),
    (59, 'sms:audit-template:view', '查看检查模板', 'audit-template', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (60, 'sms:audit-template:edit', '维护检查模板', 'audit-template', 'edit', 'ACTION', 'A', current_timestamp, current_timestamp),
    (61, 'sms:audit-execution:view', '查看现场检查', 'audit-execution', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (62, 'sms:audit-execution:edit', '维护现场检查', 'audit-execution', 'edit', 'ACTION', 'A', current_timestamp, current_timestamp),
    (63, 'sms:audit-finding:view', '查看审核问题', 'audit-finding', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (64, 'sms:audit-finding:rectification', '下发审核问题整改', 'audit-finding', 'rectification', 'ACTION', 'A', current_timestamp, current_timestamp),
    (65, 'sms:audit-finding:recheck', '执行审核问题复核', 'audit-finding', 'recheck', 'ACTION', 'A', current_timestamp, current_timestamp);

insert into sys_role_permission (id, role_id, permission_id, created_at)
values
    (1, 1, 1, current_timestamp),
    (2, 1, 2, current_timestamp),
    (3, 1, 10, current_timestamp),
    (4, 1, 11, current_timestamp),
    (5, 1, 12, current_timestamp),
    (6, 1, 13, current_timestamp),
    (7, 1, 14, current_timestamp),
    (8, 1, 24, current_timestamp),
    (9, 1, 25, current_timestamp),
    (10, 1, 36, current_timestamp),
    (11, 2, 26, current_timestamp),
    (12, 2, 28, current_timestamp),
    (13, 2, 30, current_timestamp),
    (14, 2, 32, current_timestamp),
    (15, 2, 34, current_timestamp),
    (16, 2, 36, current_timestamp),
    (17, 2, 38, current_timestamp),
    (18, 2, 40, current_timestamp),
    (19, 3, 1, current_timestamp),
    (20, 3, 2, current_timestamp),
    (21, 3, 3, current_timestamp),
    (22, 3, 4, current_timestamp),
    (23, 3, 5, current_timestamp),
    (24, 3, 6, current_timestamp),
    (25, 3, 7, current_timestamp),
    (26, 3, 8, current_timestamp),
    (27, 3, 9, current_timestamp),
    (28, 4, 1, current_timestamp),
    (29, 4, 2, current_timestamp),
    (30, 4, 10, current_timestamp),
    (31, 4, 11, current_timestamp),
    (32, 4, 14, current_timestamp),
    (33, 4, 19, current_timestamp),
    (34, 4, 20, current_timestamp),
    (35, 4, 21, current_timestamp),
    (36, 5, 1, current_timestamp),
    (37, 5, 2, current_timestamp),
    (38, 5, 15, current_timestamp),
    (39, 5, 16, current_timestamp),
    (40, 5, 19, current_timestamp),
    (41, 5, 22, current_timestamp),
    (42, 5, 23, current_timestamp),
    (43, 6, 1, current_timestamp),
    (44, 6, 2, current_timestamp),
    (45, 6, 15, current_timestamp),
    (46, 6, 16, current_timestamp),
    (47, 6, 17, current_timestamp),
    (48, 6, 18, current_timestamp),
    (49, 7, 26, current_timestamp),
    (50, 7, 27, current_timestamp),
    (51, 7, 28, current_timestamp),
    (52, 7, 29, current_timestamp),
    (53, 7, 30, current_timestamp),
    (54, 7, 31, current_timestamp),
    (55, 7, 32, current_timestamp),
    (56, 7, 33, current_timestamp),
    (57, 7, 34, current_timestamp),
    (58, 7, 35, current_timestamp),
    (59, 7, 36, current_timestamp),
    (60, 7, 37, current_timestamp),
    (61, 7, 38, current_timestamp),
    (62, 7, 39, current_timestamp),
    (63, 7, 40, current_timestamp),
    (64, 7, 41, current_timestamp),
    (65, 7, 42, current_timestamp);

insert into sys_menu (id, parent_id, menu_code, menu_name, menu_type, route_path, component_name, icon_name, permission_code, sort_no, status, created_at, updated_at)
values
    (61, null, 'RISK_MANAGEMENT', '风险管理', 'CATALOG', null, null, 'ShieldAlert', null, 6, 'A', current_timestamp, current_timestamp),
    (62, 61, 'RISK_HAZARDS', '危险源库', 'MENU', '/risk/hazards', 'RiskHazardsPage', 'ShieldAlert', 'sms:risk-hazard:view', 1, 'A', current_timestamp, current_timestamp),
    (63, 61, 'RISK_REGISTER', '风险台账', 'MENU', '/risk/register', 'RiskRegisterPage', 'ShieldAlert', 'sms:risk-register:view', 2, 'A', current_timestamp, current_timestamp),
    (64, 61, 'RISK_ACTIONS', '控制措施', 'MENU', '/risk/actions', 'RiskActionsPage', 'ShieldAlert', 'sms:risk-action:view', 3, 'A', current_timestamp, current_timestamp),
    (65, 61, 'RISK_REVIEWS', '风险复评', 'MENU', '/risk/reviews', 'RiskReviewsPage', 'ShieldAlert', 'sms:risk-review:view', 4, 'A', current_timestamp, current_timestamp);

insert into sys_permission (id, permission_code, permission_name, module_code, action_code, permission_type, status, created_at, updated_at)
values
    (43, 'sms:risk-hazard:view', '查看危险源库', 'risk-hazard', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (44, 'sms:risk-hazard:edit', '维护危险源库', 'risk-hazard', 'edit', 'ACTION', 'A', current_timestamp, current_timestamp),
    (45, 'sms:risk-register:view', '查看风险台账', 'risk-register', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (46, 'sms:risk-register:create', '新建或转化风险', 'risk-register', 'create', 'ACTION', 'A', current_timestamp, current_timestamp),
    (47, 'sms:risk-register:assess', '提交风险评估', 'risk-register', 'assess', 'ACTION', 'A', current_timestamp, current_timestamp),
    (48, 'sms:risk-register:approve', '审批高风险', 'risk-register', 'approve', 'ACTION', 'A', current_timestamp, current_timestamp),
    (49, 'sms:risk-register:archive', '归档风险', 'risk-register', 'archive', 'ACTION', 'A', current_timestamp, current_timestamp),
    (50, 'sms:risk-action:view', '查看控制措施', 'risk-action', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (51, 'sms:risk-action:create', '下发控制措施', 'risk-action', 'create', 'ACTION', 'A', current_timestamp, current_timestamp),
    (52, 'sms:risk-action:submit-result', '提交措施结果', 'risk-action', 'submit-result', 'ACTION', 'A', current_timestamp, current_timestamp),
    (53, 'sms:risk-action:verify', '验证措施结果', 'risk-action', 'verify', 'ACTION', 'A', current_timestamp, current_timestamp),
    (54, 'sms:risk-review:view', '查看风险复评', 'risk-review', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (55, 'sms:risk-review:create', '提交风险复评', 'risk-review', 'create', 'ACTION', 'A', current_timestamp, current_timestamp),
    (56, 'sms:risk-review:archive', '归档复评结论', 'risk-review', 'archive', 'ACTION', 'A', current_timestamp, current_timestamp);

insert into sys_role_permission (id, role_id, permission_id, created_at)
values
    (66, 1, 43, current_timestamp),
    (67, 1, 44, current_timestamp),
    (68, 1, 45, current_timestamp),
    (69, 1, 46, current_timestamp),
    (70, 1, 47, current_timestamp),
    (71, 1, 48, current_timestamp),
    (72, 1, 49, current_timestamp),
    (73, 1, 50, current_timestamp),
    (74, 1, 51, current_timestamp),
    (75, 1, 53, current_timestamp),
    (76, 1, 54, current_timestamp),
    (77, 1, 55, current_timestamp),
    (78, 1, 56, current_timestamp),
    (79, 5, 45, current_timestamp),
    (80, 5, 48, current_timestamp),
    (81, 5, 50, current_timestamp),
    (82, 5, 53, current_timestamp),
    (83, 5, 54, current_timestamp),
    (84, 5, 55, current_timestamp),
    (85, 6, 50, current_timestamp),
    (86, 6, 52, current_timestamp),
    (87, 13, 50, current_timestamp),
    (88, 13, 52, current_timestamp),
    (89, 14, 43, current_timestamp),
    (90, 14, 44, current_timestamp),
    (91, 14, 45, current_timestamp),
    (92, 14, 46, current_timestamp),
    (93, 14, 47, current_timestamp),
    (94, 14, 48, current_timestamp),
    (95, 14, 49, current_timestamp),
    (96, 14, 50, current_timestamp),
    (97, 14, 51, current_timestamp),
    (98, 14, 53, current_timestamp),
    (99, 14, 54, current_timestamp),
    (100, 14, 55, current_timestamp),
    (101, 14, 56, current_timestamp);

insert into sys_role_permission (id, role_id, permission_id, created_at)
values
    (102, 1, 57, current_timestamp),
    (103, 1, 58, current_timestamp),
    (104, 1, 59, current_timestamp),
    (105, 1, 60, current_timestamp),
    (106, 1, 61, current_timestamp),
    (107, 1, 62, current_timestamp),
    (108, 1, 63, current_timestamp),
    (109, 1, 64, current_timestamp),
    (110, 1, 65, current_timestamp),
    (111, 15, 57, current_timestamp),
    (112, 15, 58, current_timestamp),
    (113, 15, 59, current_timestamp),
    (114, 15, 60, current_timestamp),
    (115, 15, 61, current_timestamp),
    (116, 15, 62, current_timestamp),
    (117, 15, 63, current_timestamp),
    (118, 15, 64, current_timestamp),
    (119, 15, 65, current_timestamp);

insert into sys_dict_type (id, dict_type_code, dict_type_name, status, created_at)
values
    (1, 'report-type', '报告类型', 'A', current_timestamp),
    (2, 'report-status', '报告状态', 'A', current_timestamp),
    (3, 'report-channel', '报告渠道', 'A', current_timestamp),
    (4, 'rectification-status', '整改状态', 'A', current_timestamp);

insert into sys_dict_item (id, dict_type_code, item_code, item_name, item_value, sort_no, status, created_at)
values
    (1, 'report-type', 'VOLUNTARY', '自愿报告', 'VOLUNTARY', 1, 'A', current_timestamp),
    (2, 'report-type', 'MANDATORY', '强制报告', 'MANDATORY', 2, 'A', current_timestamp),
    (3, 'report-type', 'ANONYMOUS', '匿名报告', 'ANONYMOUS', 3, 'A', current_timestamp),
    (4, 'report-type', 'EVENT', '事件报告', 'EVENT', 4, 'A', current_timestamp),
    (5, 'report-type', 'HAZARD', '隐患报告', 'HAZARD', 5, 'A', current_timestamp),
    (6, 'report-status', 'SUBMITTED', '已提交', 'SUBMITTED', 1, 'A', current_timestamp),
    (7, 'report-status', 'UNDER_REVIEW', '初审中', 'UNDER_REVIEW', 2, 'A', current_timestamp),
    (8, 'report-status', 'DEPT_ASSIGNED', '已分派责任部门', 'DEPT_ASSIGNED', 3, 'A', current_timestamp),
    (9, 'report-status', 'INTERNAL_DISPATCHED', '已内部流转', 'INTERNAL_DISPATCHED', 4, 'A', current_timestamp),
    (10, 'report-status', 'PLAN_PENDING_APPROVAL', '整改计划待审批', 'PLAN_PENDING_APPROVAL', 5, 'A', current_timestamp),
    (11, 'report-status', 'IMPLEMENTING', '整改实施中', 'IMPLEMENTING', 6, 'A', current_timestamp),
    (12, 'report-status', 'COMPLETION_PENDING_APPROVAL', '整改完工待审批', 'COMPLETION_PENDING_APPROVAL', 7, 'A', current_timestamp),
    (13, 'report-status', 'PENDING_VERIFICATION', '待安全侧处理', 'PENDING_VERIFICATION', 8, 'A', current_timestamp),
    (14, 'report-status', 'CLOSED', '已关闭', 'CLOSED', 9, 'A', current_timestamp),
    (15, 'report-channel', 'WEB', '网页端', 'WEB', 1, 'A', current_timestamp),
    (16, 'report-channel', 'DINGTALK', '钉钉', 'DINGTALK', 2, 'A', current_timestamp),
    (17, 'rectification-status', 'PENDING_PLAN_APPROVAL', '整改计划待审批', 'PENDING_PLAN_APPROVAL', 1, 'A', current_timestamp),
    (18, 'rectification-status', 'RECTIFYING', '整改中', 'RECTIFYING', 2, 'A', current_timestamp),
    (19, 'rectification-status', 'PENDING_VERIFICATION', '待安全审计员再认证', 'PENDING_VERIFICATION', 3, 'A', current_timestamp),
    (20, 'rectification-status', 'CLOSED', '已关闭', 'CLOSED', 4, 'A', current_timestamp);

insert into sys_number_rule (id, rule_code, rule_name, prefix_value, date_pattern, seq_length, current_seq, reset_cycle, status, updated_at)
values
    (1, 'REPORT_MAIN', '安全报告主编号', 'SR', 'yyyyMM', 4, 3, 'MONTH', 'A', current_timestamp),
    (2, 'RECTIFICATION_TASK', '整改任务编号', 'RT', 'yyyyMM', 4, 2, 'MONTH', 'A', current_timestamp),
    (3, 'RECTIFICATION_FEEDBACK', '整改反馈编号', 'RF', 'yyyyMM', 4, 2, 'MONTH', 'A', current_timestamp);

insert into sys_message_template (id, template_code, template_name, channel_code, title_template, content_template, status, created_at)
values
    (1, 'REPORT_ASSIGNED', '报告分派通知', 'IN_APP', '报告 ${reportNo} 已分派', '您好，${receiverName}，报告 ${reportNo} 已分派至 ${orgName}，请尽快处理。', 'A', current_timestamp),
    (2, 'PLAN_APPROVAL_PENDING', '整改计划待审批提醒', 'IN_APP', '整改计划待审批 ${taskNo}', '整改任务 ${taskNo} 的计划已提交，请 ${receiverName} 完成审批。', 'A', current_timestamp),
    (3, 'VERIFY_REJECTED', '安全审计员再认证驳回通知', 'DINGTALK', '整改再认证驳回 ${taskNo}', '整改任务 ${taskNo} 在安全审计员再认证阶段被驳回，请根据意见继续整改。', 'A', current_timestamp);

insert into sms_report (
    id, report_no, report_type, report_status, title, description, occurrence_time, occurrence_location, flight_no, aircraft_no, cargo_type, dangerous_goods_class, report_meta, submit_channel, submitter_id, anonymous_flag, current_org_id, current_assignee_id, department_contact_id, department_approver_id, priority_level, deleted_flag, created_at, updated_at
)
values
    (1, 'SR-202604-0001', 'HAZARD', 'UNDER_REVIEW', '装卸设备擦碰货板边缘', '装卸设备在作业过程中擦碰货板边缘，需要进一步核查现场操作流程。', current_timestamp, '浦东货站', 'CK123', 'B-2233', '普通货物', null, null, 'WEB', 10002, 0, 1, 10001, null, null, 'HIGH', 0, current_timestamp, current_timestamp),
    (2, 'SR-202604-0002', 'EVENT', 'PLAN_PENDING_APPROVAL', '危险品标签信息不一致', '在危险品收运环节发现标签信息不一致，需按流程复核并完成整改。', current_timestamp, '深圳货站', 'CK567', 'B-7788', '危险品货物', '第9类', null, 'WEB', 10001, 0, 3, 10002, 10003, 10004, 'HIGH', 0, current_timestamp, current_timestamp),
    (3, 'SR-202604-0003', 'HAZARD', 'ASSIGNED', '旧直派流程兼容样例', '用于兼容直派模型的历史展示数据，便于新旧页面映射。', current_timestamp, '广州货站', 'CK8899', 'B-2211', '普通货物', null, null, 'WEB', 10002, 0, 3, 10002, null, null, 'MEDIUM', 0, current_timestamp, current_timestamp);

insert into sms_report_disposal (id, report_id, action_code, action_result, from_status, to_status, operator_id, target_org_id, target_user_id, action_comment, created_at)
values
    (1, 1, 'SUBMIT', 'SUCCESS', 'DRAFT', 'UNDER_REVIEW', 10002, 1, 10001, '报告已提交，等待信息管理员初审。', current_timestamp),
    (2, 2, 'ASSIGN_TO_DEPT', 'SUCCESS', 'UNDER_REVIEW', 'DEPT_ASSIGNED', 10001, 3, 10003, '已分派至货运操作中心。', current_timestamp),
    (3, 2, 'DEPT_ACCEPT', 'SUCCESS', 'DEPT_ASSIGNED', 'INTERNAL_DISPATCHED', 10003, 3, 10003, '系统接口人已接收任务。', current_timestamp),
    (4, 2, 'INTERNAL_ASSIGN', 'SUCCESS', 'INTERNAL_DISPATCHED', 'INTERNAL_DISPATCHED', 10003, 3, 10002, '已在部门内部转派给货站主管。', current_timestamp),
    (5, 2, 'SUBMIT_PLAN', 'SUCCESS', 'INTERNAL_DISPATCHED', 'PLAN_PENDING_APPROVAL', 10002, 3, 10002, '整改计划已提交，等待审批。', current_timestamp),
    (6, 3, 'ASSIGN', 'SUCCESS', 'UNDER_REVIEW', 'ASSIGNED', 10001, 3, 10002, '旧流程数据：直接分派给整改责任人。', current_timestamp);

insert into sms_rectification_task (
    id, task_no, source_type, source_no, task_status, responsible_org_id, department_contact_id, department_approver_id, assignee_id, due_date, measure, plan_content, plan_due_date, plan_submitted_by, completion_summary, result_submitted_by, last_rejected_stage, verified_flag, deleted_flag, created_at, updated_at
)
values
    (1, 'RT-202604-0001', 'REPORT', 'SR-202604-0002', 'PENDING_PLAN_APPROVAL', 3, 10003, 10004, 10002, current_timestamp, '复核危险品标签校验流程并上传整改证据。', '更新危险品收运检查清单，并组织岗位复训。', current_timestamp, 10002, null, null, null, 0, 0, current_timestamp, current_timestamp),
    (2, 'RT-202604-0002', 'REPORT', 'SR-202604-0003', 'RECTIFYING', 3, null, null, 10002, current_timestamp, '旧流程兼容任务样例。', null, null, null, '旧流程直接整改实施中。', 10002, null, 0, 0, current_timestamp, current_timestamp);

insert into sms_rectification_feedback (id, task_id, feedback_no, feedback_type, feedback_result, evidence_key, from_status, to_status, feedback_user_id, submitted_at)
values
    (1, 1, 'RF-202604-0001', 'PLAN', '已更新危险品收运检查清单，并安排相关岗位复训。', 'plan-evidence-1', 'PENDING_PLAN_SUBMIT', 'PENDING_PLAN_APPROVAL', 10002, current_timestamp),
    (2, 2, 'RF-202604-0002', 'RESULT', '已补充旧流程整改证据并完成现场说明。', 'legacy-evidence-1', 'RECTIFYING', 'PENDING_VERIFICATION', 10002, current_timestamp);

insert into sms_rectification_verify (id, task_id, approval_stage, verify_result, from_status, to_status, verify_comment, verifier_id, verified_at)
values
    (1, 1, 'PLAN', 'PENDING', 'PENDING_PLAN_APPROVAL', 'PENDING_PLAN_APPROVAL', '等待处室负责人审批整改计划。', 10004, current_timestamp),
    (2, 2, 'SAFETY', 'REJECTED', 'PENDING_VERIFICATION', 'RECTIFYING', '现场照片不足，请补充整改证据后重新提交。', 10001, current_timestamp);

insert into sms_audit_log (id, event_type, business_type, business_no, operator_id, operator_name, event_result, request_uri, details, created_at)
values
    (1, 'LOGIN', 'AUTH', 'sms.admin', 10001, '信息管理员', 'SUCCESS', '/api/auth/login', '信息管理员通过本地账号成功登录系统。', current_timestamp),
    (2, 'REPORT_ASSIGN', 'REPORT', 'SR-202604-0002', 10001, '信息管理员', 'SUCCESS', '/api/reports/SR-202604-0002/assign-department', '已将报告分派至货运操作中心。', current_timestamp),
    (3, 'RECTIFICATION_PLAN_SUBMIT', 'RECTIFICATION', 'RT-202604-0001', 10002, '货站主管', 'SUCCESS', '/api/rectifications/RT-202604-0001/plan', '已提交整改计划和关联证据。', current_timestamp),
    (4, 'VERIFY_REJECT', 'RECTIFICATION', 'RT-202604-0002', 10001, '安全审计员', 'SUCCESS', '/api/rectifications/RT-202604-0002/verify', '安全审计员再认证驳回并退回系统接口人判断阶段。', current_timestamp);
insert into sys_user_role (id, user_id, role_id, created_at)
values
    (15, 10001, 16, current_timestamp);

insert into sys_menu (id, parent_id, menu_code, menu_name, menu_type, route_path, component_name, icon_name, permission_code, sort_no, status, created_at, updated_at)
values
    (81, null, 'EVENT_MANAGEMENT', '事件调查', 'CATALOG', null, null, 'Siren', null, 8, 'A', current_timestamp, current_timestamp),
    (82, 81, 'EVENT_REGISTER', '事件登记', 'MENU', '/events/register', 'EventRegisterPage', 'Siren', 'sms:event-case:view', 1, 'A', current_timestamp, current_timestamp),
    (83, 81, 'EVENT_INVESTIGATIONS', '调查台账', 'MENU', '/events/investigations', 'EventInvestigationsPage', 'NotebookPen', 'sms:event-case:view', 2, 'A', current_timestamp, current_timestamp),
    (84, 81, 'EVENT_FEEDBACKS', '经验反馈', 'MENU', '/events/feedbacks', 'FeedbacksPage', 'MessagesSquare', 'sms:feedback:view', 3, 'A', current_timestamp, current_timestamp);

insert into sys_permission (id, permission_code, permission_name, module_code, action_code, permission_type, status, created_at, updated_at)
values
    (66, 'sms:event-case:view', '查看事件登记与调查台账', 'event-case', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (67, 'sms:event-case:edit', '登记与分级事件', 'event-case', 'edit', 'ACTION', 'A', current_timestamp, current_timestamp),
    (68, 'sms:event-team:edit', '维护调查团队与证据', 'event-team', 'edit', 'ACTION', 'A', current_timestamp, current_timestamp),
    (69, 'sms:event-cause:edit', '维护原因分析', 'event-cause', 'edit', 'ACTION', 'A', current_timestamp, current_timestamp),
    (70, 'sms:event-report:edit', '提交调查报告', 'event-report', 'edit', 'ACTION', 'A', current_timestamp, current_timestamp),
    (71, 'sms:event-report:approve', '审批调查报告', 'event-report', 'approve', 'ACTION', 'A', current_timestamp, current_timestamp),
    (72, 'sms:event-action:edit', '生成调查措施', 'event-action', 'edit', 'ACTION', 'A', current_timestamp, current_timestamp),
    (73, 'sms:feedback:view', '查看经验反馈', 'feedback', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (74, 'sms:feedback:review', '审核经验反馈', 'feedback', 'review', 'ACTION', 'A', current_timestamp, current_timestamp),
    (75, 'sms:feedback:publish', '发布与归档经验反馈', 'feedback', 'publish', 'ACTION', 'A', current_timestamp, current_timestamp);

insert into sys_role_permission (id, role_id, permission_id, created_at)
values
    (120, 1, 66, current_timestamp),
    (121, 1, 67, current_timestamp),
    (122, 1, 68, current_timestamp),
    (123, 1, 69, current_timestamp),
    (124, 1, 70, current_timestamp),
    (125, 1, 71, current_timestamp),
    (126, 1, 72, current_timestamp),
    (127, 1, 73, current_timestamp),
    (128, 1, 74, current_timestamp),
    (129, 1, 75, current_timestamp),
    (130, 16, 66, current_timestamp),
    (131, 16, 67, current_timestamp),
    (132, 16, 68, current_timestamp),
    (133, 16, 69, current_timestamp),
    (134, 16, 70, current_timestamp),
    (135, 16, 71, current_timestamp),
    (136, 16, 72, current_timestamp),
    (137, 16, 73, current_timestamp),
    (138, 16, 74, current_timestamp),
    (139, 16, 75, current_timestamp);

insert into sys_role_permission (id, role_id, permission_id, created_at)
values
    (140, 10, 1, current_timestamp),
    (141, 10, 2, current_timestamp),
    (142, 10, 15, current_timestamp),
    (143, 10, 16, current_timestamp),
    (144, 10, 19, current_timestamp),
    (145, 10, 22, current_timestamp),
    (146, 10, 23, current_timestamp);

update sys_org set office_leader_user_id = 10005 where id = 4;
update sys_org set department_leader_user_id = 10004 where id = 3;

update sms_report set current_org_id = 4, department_contact_id = 10003, department_approver_id = 10005 where report_no = 'SR-202604-0002';
update sms_rectification_task set responsible_org_id = 4, department_contact_id = 10003, department_approver_id = 10005, assignee_id = 10002 where task_no = 'RT-202604-0001';
update sms_report_disposal set target_org_id = 4 where report_id = 2 and action_code in ('ASSIGN_TO_DEPT', 'DEPT_ACCEPT', 'INTERNAL_ASSIGN', 'SUBMIT_PLAN');
update sms_report_disposal set target_user_id = 10005 where report_id = 2 and action_code = 'SUBMIT_PLAN';
update sms_rectification_verify set verifier_id = 10005 where task_id = 1 and approval_stage = 'PLAN';

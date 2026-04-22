SET NAMES utf8mb4;
CREATE TABLE IF NOT EXISTS sys_org (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    org_code varchar(64) not null unique,
    org_name varchar(128) not null,
    parent_id bigint,
    org_level integer not null default 1,
    org_path varchar(512),
    leader_user_id bigint,
    sort_no integer not null default 0,
    status varchar(1) not null default 'A',
    deleted_flag integer not null default 0,
    created_by varchar(64),
    created_at DATETIME not null default current_timestamp,
    updated_by varchar(64),
    updated_at DATETIME not null default current_timestamp
);

CREATE TABLE IF NOT EXISTS sys_user (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    username varchar(64) not null unique,
    display_name varchar(128) not null,
    employee_no varchar(64) unique,
    mobile varchar(32),
    email varchar(128),
    org_id bigint not null,
    post_name varchar(128),
    password_hash varchar(255),
    user_source varchar(32) not null default 'LOCAL',
    status varchar(1) not null default 'A',
    deleted_flag integer not null default 0,
    created_by varchar(64),
    created_at DATETIME not null default current_timestamp,
    updated_by varchar(64),
    updated_at DATETIME not null default current_timestamp
);

CREATE TABLE IF NOT EXISTS sys_role (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    role_code varchar(64) not null unique,
    role_name varchar(128) not null,
    role_scope varchar(32) not null default 'ORG',
    status varchar(1) not null default 'A',
    created_by varchar(64),
    created_at DATETIME not null default current_timestamp,
    updated_by varchar(64),
    updated_at DATETIME not null default current_timestamp
);

CREATE TABLE IF NOT EXISTS sys_user_role (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id bigint not null,
    role_id bigint not null,
    created_at DATETIME not null default current_timestamp,
    unique (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS sys_menu (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    parent_id bigint,
    menu_code varchar(64) not null unique,
    menu_name varchar(128) not null,
    menu_type varchar(16) not null default 'MENU',
    route_path varchar(128),
    component_name varchar(128),
    icon_name varchar(64),
    permission_code varchar(128),
    sort_no integer not null default 0,
    status varchar(1) not null default 'A',
    created_at DATETIME not null default current_timestamp,
    updated_at DATETIME not null default current_timestamp
);

CREATE TABLE IF NOT EXISTS sys_permission (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    permission_code varchar(128) not null unique,
    permission_name varchar(128) not null,
    module_code varchar(64) not null,
    action_code varchar(64) not null,
    permission_type varchar(16) not null default 'ACTION',
    status varchar(1) not null default 'A',
    created_at DATETIME not null default current_timestamp,
    updated_at DATETIME not null default current_timestamp
);

CREATE TABLE IF NOT EXISTS sys_role_permission (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    role_id bigint not null,
    permission_id bigint not null,
    created_at DATETIME not null default current_timestamp,
    unique (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS sys_dict_type (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    dict_type_code varchar(64) not null unique,
    dict_type_name varchar(128) not null,
    status varchar(1) not null default 'A',
    created_at DATETIME not null default current_timestamp
);

CREATE TABLE IF NOT EXISTS sys_dict_item (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    dict_type_code varchar(64) not null,
    item_code varchar(64) not null,
    item_name varchar(128) not null,
    item_value varchar(255),
    sort_no integer not null default 0,
    status varchar(1) not null default 'A',
    created_at DATETIME not null default current_timestamp,
    unique (dict_type_code, item_code)
);

CREATE TABLE IF NOT EXISTS sys_number_rule (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    rule_code varchar(64) not null unique,
    rule_name varchar(128) not null,
    prefix_value varchar(32) not null,
    date_pattern varchar(32) not null,
    seq_length integer not null default 4,
    current_seq integer not null default 0,
    reset_cycle varchar(16) not null default 'MONTH',
    status varchar(1) not null default 'A',
    updated_at DATETIME not null default current_timestamp
);

CREATE TABLE IF NOT EXISTS sys_message_template (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    template_code varchar(64) not null unique,
    template_name varchar(128) not null,
    channel_code varchar(32) not null,
    title_template varchar(255) not null,
    content_template TEXT not null,
    status varchar(1) not null default 'A',
    created_at DATETIME not null default current_timestamp
);

CREATE TABLE IF NOT EXISTS sms_report (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    report_no varchar(64) not null unique,
    report_type varchar(32) not null,
    report_status varchar(32) not null,
    title varchar(255) not null,
    description TEXT not null,
    occurrence_time DATETIME,
    occurrence_location varchar(255),
    flight_no varchar(32),
    aircraft_no varchar(32),
    cargo_type varchar(64),
    dangerous_goods_class varchar(32),
    report_meta TEXT,
    submit_channel varchar(32) not null,
    submitter_id bigint,
    anonymous_flag integer not null default 0,
    current_org_id bigint,
    current_assignee_id bigint,
    department_contact_id bigint,
    department_approver_id bigint,
    priority_level varchar(16),
    deleted_flag integer not null default 0,
    created_at DATETIME not null default current_timestamp,
    updated_at DATETIME not null default current_timestamp
);

CREATE TABLE IF NOT EXISTS sms_report_attachment (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    report_id bigint not null,
    file_name varchar(255) not null,
    file_key varchar(255) not null,
    file_size bigint,
    content_type varchar(128),
    uploaded_by bigint,
    created_at DATETIME not null default current_timestamp
);

CREATE TABLE IF NOT EXISTS sms_report_disposal (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    report_id bigint not null,
    action_code varchar(32) not null,
    action_result varchar(32) not null,
    from_status varchar(32),
    to_status varchar(32),
    operator_id bigint,
    target_org_id bigint,
    target_user_id bigint,
    action_comment varchar(500),
    created_at DATETIME not null default current_timestamp
);

CREATE TABLE IF NOT EXISTS sms_rectification_task (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    task_no varchar(64) not null unique,
    source_type varchar(32) not null,
    source_no varchar(64) not null,
    task_status varchar(32) not null,
    responsible_org_id bigint not null,
    department_contact_id bigint,
    department_approver_id bigint,
    assignee_id bigint,
    due_date DATETIME,
    measure TEXT,
    plan_content TEXT,
    plan_due_date DATETIME,
    plan_submitted_by bigint,
    completion_summary TEXT,
    result_submitted_by bigint,
    last_rejected_stage varchar(32),
    verified_flag integer not null default 0,
    deleted_flag integer not null default 0,
    created_at DATETIME not null default current_timestamp,
    updated_at DATETIME not null default current_timestamp
);

CREATE TABLE IF NOT EXISTS sms_rectification_feedback (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    task_id bigint not null,
    feedback_no varchar(64) not null unique,
    feedback_type varchar(32) not null,
    feedback_result TEXT not null,
    evidence_key varchar(255),
    from_status varchar(32),
    to_status varchar(32),
    feedback_user_id bigint not null,
    submitted_at DATETIME not null default current_timestamp
);

CREATE TABLE IF NOT EXISTS sms_rectification_evidence (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    feedback_id bigint not null,
    file_name varchar(255) not null,
    file_key varchar(255) not null,
    file_size bigint,
    uploaded_by bigint,
    created_at DATETIME not null default current_timestamp
);

CREATE TABLE IF NOT EXISTS sms_rectification_verify (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    task_id bigint not null,
    approval_stage varchar(32) not null,
    verify_result varchar(32) not null,
    from_status varchar(32),
    to_status varchar(32),
    verify_comment varchar(500),
    verifier_id bigint not null,
    verified_at DATETIME not null default current_timestamp
);

CREATE TABLE IF NOT EXISTS sms_dingtalk_user_map (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id bigint not null unique,
    dingtalk_user_id varchar(128) not null unique,
    dingtalk_union_id varchar(128),
    active_flag integer not null default 1,
    updated_at DATETIME not null default current_timestamp
);

CREATE TABLE IF NOT EXISTS sms_dingtalk_sync_log (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    sync_type varchar(32) not null,
    sync_status varchar(32) not null,
    total_count integer not null default 0,
    success_count integer not null default 0,
    fail_count integer not null default 0,
    error_message varchar(500),
    started_at DATETIME not null default current_timestamp,
    finished_at DATETIME
);

CREATE TABLE IF NOT EXISTS sms_dingtalk_message (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    business_type varchar(32) not null,
    business_no varchar(64) not null,
    receiver_user_id bigint,
    receiver_dingtalk_user_id varchar(128),
    template_code varchar(64) not null,
    send_status varchar(32) not null,
    external_message_id varchar(128),
    last_error_message varchar(500),
    created_at DATETIME not null default current_timestamp
);

CREATE TABLE IF NOT EXISTS sms_dingtalk_todo (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    business_type varchar(32) not null,
    business_no varchar(64) not null,
    assignee_user_id bigint,
    assignee_dingtalk_user_id varchar(128),
    todo_status varchar(32) not null,
    sync_status varchar(32) not null default 'SUCCESS',
    external_todo_id varchar(128),
    action_url varchar(255),
    last_error_message varchar(500),
    created_at DATETIME not null default current_timestamp,
    updated_at DATETIME not null default current_timestamp
);

CREATE TABLE IF NOT EXISTS sms_audit_log (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    event_type varchar(64) not null,
    business_type varchar(64),
    business_no varchar(64),
    operator_id bigint,
    operator_name varchar(128),
    event_result varchar(32) not null,
    request_uri varchar(255),
    details TEXT,
    created_at DATETIME not null default current_timestamp
);

insert into sys_org (id, org_code, org_name, parent_id, org_level, org_path, sort_no, status, deleted_flag, created_at, updated_at)
values
    (1, 'HQ-SAFETY', '安全管理部', null, 1, '/HQ-SAFETY', 1, 'A', 0, current_timestamp, current_timestamp),
    (2, 'HQ-SAFETY-RISK', '风险管理办公室', 1, 2, '/HQ-SAFETY/HQ-SAFETY-RISK', 1, 'A', 0, current_timestamp, current_timestamp),
    (3, 'CARGO-HANDLING', '货运操作中心', null, 1, '/CARGO-HANDLING', 2, 'A', 0, current_timestamp, current_timestamp);

insert into sys_user (id, username, display_name, employee_no, mobile, email, org_id, post_name, password_hash, user_source, status, deleted_flag, created_at, updated_at)
values
    (10001, 'sms.admin', '安全管理员', 'A0001', '13800000001', 'admin@sms.local', 1, '安全管理员', 'Sms@123456', 'LOCAL', 'A', 0, current_timestamp, current_timestamp),
    (10002, 'cargo.supervisor', '货站主管', 'C0001', '13800000002', 'cargo@sms.local', 3, '整改责任人', 'Sms@123456', 'LOCAL', 'A', 0, current_timestamp, current_timestamp),
    (10003, 'cargo.contact', '部门接口人', 'C0002', '13800000003', 'contact@sms.local', 3, '部门接口人', 'Sms@123456', 'LOCAL', 'A', 0, current_timestamp, current_timestamp),
    (10004, 'cargo.manager', '部门负责人', 'C0003', '13800000004', 'manager@sms.local', 3, '部门负责人', 'Sms@123456', 'LOCAL', 'A', 0, current_timestamp, current_timestamp);

insert into sys_role (id, role_code, role_name, role_scope, status, created_at, updated_at)
values
    (1, 'SAFETY_ADMIN', '安全管理员', 'ORG', 'A', current_timestamp, current_timestamp),
    (2, 'SYSTEM_CONFIG_VIEW', '系统配置只读', 'ORG', 'A', current_timestamp, current_timestamp),
    (3, 'REPORTER', '报告人', 'ORG', 'A', current_timestamp, current_timestamp),
    (4, 'DEPARTMENT_CONTACT', '部门接口人', 'ORG', 'A', current_timestamp, current_timestamp),
    (5, 'DEPARTMENT_MANAGER', '部门负责人', 'ORG', 'A', current_timestamp, current_timestamp),
    (6, 'RECTIFICATION_OWNER', '整改责任人', 'ORG', 'A', current_timestamp, current_timestamp),
    (7, 'SYSTEM_ADMIN', '系统管理员', 'ORG', 'A', current_timestamp, current_timestamp);

insert into sys_user_role (id, user_id, role_id, created_at)
values
    (1, 10001, 1, current_timestamp),
    (2, 10001, 2, current_timestamp),
    (3, 10001, 7, current_timestamp),
    (4, 10001, 3, current_timestamp),
    (5, 10002, 3, current_timestamp),
    (6, 10002, 6, current_timestamp),
    (7, 10003, 4, current_timestamp),
    (8, 10004, 5, current_timestamp);

insert into sms_dingtalk_user_map (id, user_id, dingtalk_user_id, dingtalk_union_id, active_flag, updated_at)
values
    (1, 10001, 'dt_sms_admin', 'union_sms_admin', 1, current_timestamp),
    (2, 10002, 'dt_cargo_supervisor', 'union_cargo_supervisor', 1, current_timestamp),
    (3, 10003, 'dt_cargo_contact', 'union_cargo_contact', 1, current_timestamp),
    (4, 10004, 'dt_cargo_manager', 'union_cargo_manager', 1, current_timestamp);

insert into sys_menu (id, parent_id, menu_code, menu_name, menu_type, route_path, component_name, icon_name, permission_code, sort_no, status, created_at, updated_at)
values
    (1, null, 'HOME', '首页', 'CATALOG', null, null, 'LayoutDashboard', null, 1, 'A', current_timestamp, current_timestamp),
    (2, null, 'REPORTS', '安全报告', 'CATALOG', null, null, 'ShieldAlert', null, 2, 'A', current_timestamp, current_timestamp),
    (3, null, 'RECTIFICATION', '整改闭环', 'CATALOG', null, null, 'ClipboardCheck', null, 3, 'A', current_timestamp, current_timestamp),
    (4, null, 'FOUNDATION', '基础数据', 'CATALOG', null, null, 'FolderCog', null, 4, 'A', current_timestamp, current_timestamp),
    (5, null, 'SYSTEM', '系统管理', 'CATALOG', null, null, 'Settings', null, 5, 'A', current_timestamp, current_timestamp),
    (11, 1, 'WORKBENCH', '工作台', 'MENU', '/workbench', 'DashboardPage', 'LayoutDashboard', 'sms:workbench:view', 1, 'A', current_timestamp, current_timestamp),
    (12, 1, 'MY_TODOS', '我的待办', 'MENU', '/my-todos', 'MyTodosPage', 'ListChecks', 'sms:todo:view', 2, 'A', current_timestamp, current_timestamp),
    (13, 1, 'MY_REPORTS', '我的报告', 'MENU', '/my-reports', 'MyReportsPage', 'FileEdit', 'sms:my-report:view', 3, 'A', current_timestamp, current_timestamp),
    (21, 2, 'VOLUNTARY_REPORT', '自愿报告', 'MENU', '/reports/voluntary', 'ReportSubmissionPage', 'ShieldAlert', 'sms:report-voluntary:view', 1, 'A', current_timestamp, current_timestamp),
    (22, 2, 'MANDATORY_REPORT', '强制报告', 'MENU', '/reports/mandatory', 'ReportSubmissionPage', 'ShieldAlert', 'sms:report-mandatory:view', 2, 'A', current_timestamp, current_timestamp),
    (23, 2, 'ANONYMOUS_REPORT', '匿名报告', 'MENU', '/reports/anonymous', 'ReportSubmissionPage', 'ShieldAlert', 'sms:report-anonymous:view', 3, 'A', current_timestamp, current_timestamp),
    (24, 2, 'REPORT_CENTER', '报告中心', 'MENU', '/reports/center', 'ReportsPage', 'ShieldAlert', 'sms:report-center:view', 4, 'A', current_timestamp, current_timestamp),
    (31, 3, 'RECTIFICATION_TASK', '整改任务台', 'MENU', '/rectification/tasks', 'RectificationsPage', 'ClipboardCheck', 'sms:rectification-task:view', 1, 'A', current_timestamp, current_timestamp),
    (32, 3, 'DEPARTMENT_WORKBENCH', '部门处理台', 'MENU', '/rectification/department', 'RectificationsPage', 'Wrench', 'sms:department-workbench:view', 2, 'A', current_timestamp, current_timestamp),
    (33, 3, 'SAFETY_VERIFICATION', '安全验证', 'MENU', '/rectification/verification', 'RectificationsPage', 'ClipboardCheck', 'sms:safety-verification:view', 3, 'A', current_timestamp, current_timestamp),
    (41, 4, 'ORG', '组织机构', 'MENU', '/foundation/org', 'SettingsPage', 'FolderCog', 'sms:org:view', 1, 'A', current_timestamp, current_timestamp),
    (42, 4, 'USER', '用户管理', 'MENU', '/foundation/user', 'SettingsPage', 'UserSquare2', 'sms:user:view', 2, 'A', current_timestamp, current_timestamp),
    (43, 4, 'ROLE', '角色权限', 'MENU', '/foundation/role', 'SettingsPage', 'UserSquare2', 'sms:role:view', 3, 'A', current_timestamp, current_timestamp),
    (44, 4, 'DICT', '字典配置', 'MENU', '/foundation/dict', 'SettingsPage', 'FolderCog', 'sms:dict:view', 4, 'A', current_timestamp, current_timestamp),
    (45, 4, 'NUMBER_RULE', '编号规则', 'MENU', '/foundation/number-rule', 'SettingsPage', 'FolderCog', 'sms:number-rule:view', 5, 'A', current_timestamp, current_timestamp),
    (51, 5, 'OPERATION_LOG', '操作日志', 'MENU', '/system/operation-log', 'SettingsPage', 'Settings', 'sms:operation-log:view', 1, 'A', current_timestamp, current_timestamp),
    (52, 5, 'MESSAGE_TEMPLATE', '消息模板', 'MENU', '/system/message-template', 'SettingsPage', 'Settings', 'sms:message-template:view', 2, 'A', current_timestamp, current_timestamp),
    (53, 5, 'FLOW_SHOWCASE', '流程展示', 'MENU', '/system/flow-showcase', 'FlowShowcasePage', 'Settings', 'sms:message-template:view', 3, 'A', current_timestamp, current_timestamp);

insert into sys_permission (id, permission_code, permission_name, module_code, action_code, permission_type, status, created_at, updated_at)
values
    (1, 'sms:workbench:view', '查看工作台', 'workbench', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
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
    (21, 'sms:department-workbench:internal-assign', '内部流转整改任务', 'department-workbench', 'internal-assign', 'ACTION', 'A', current_timestamp, current_timestamp),
    (22, 'sms:department-workbench:approve-plan', '审批整改计划', 'department-workbench', 'approve-plan', 'ACTION', 'A', current_timestamp, current_timestamp),
    (23, 'sms:department-workbench:approve-completion', '审批整改完工', 'department-workbench', 'approve-completion', 'ACTION', 'A', current_timestamp, current_timestamp),
    (24, 'sms:safety-verification:view', '查看安全验证', 'safety-verification', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (25, 'sms:safety-verification:verify', '执行安全验证', 'safety-verification', 'verify', 'ACTION', 'A', current_timestamp, current_timestamp),
    (26, 'sms:org:view', '查看组织机构', 'org', 'view', 'PAGE', 'A', current_timestamp, current_timestamp),
    (27, 'sms:org:edit', '编辑组织机构', 'org', 'edit', 'ACTION', 'A', current_timestamp, current_timestamp),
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
    (39, 'sms:message-template:edit', '编辑消息模板', 'message-template', 'edit', 'ACTION', 'A', current_timestamp, current_timestamp);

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
    (18, 3, 1, current_timestamp),
    (19, 3, 2, current_timestamp),
    (20, 3, 3, current_timestamp),
    (21, 3, 4, current_timestamp),
    (22, 3, 5, current_timestamp),
    (23, 3, 6, current_timestamp),
    (24, 3, 7, current_timestamp),
    (25, 3, 8, current_timestamp),
    (26, 3, 9, current_timestamp),
    (27, 4, 1, current_timestamp),
    (28, 4, 2, current_timestamp),
    (29, 4, 10, current_timestamp),
    (30, 4, 11, current_timestamp),
    (31, 4, 14, current_timestamp),
    (32, 4, 19, current_timestamp),
    (33, 4, 20, current_timestamp),
    (34, 4, 21, current_timestamp),
    (35, 5, 1, current_timestamp),
    (36, 5, 2, current_timestamp),
    (37, 5, 15, current_timestamp),
    (38, 5, 16, current_timestamp),
    (39, 5, 19, current_timestamp),
    (40, 5, 22, current_timestamp),
    (41, 5, 23, current_timestamp),
    (42, 6, 1, current_timestamp),
    (43, 6, 2, current_timestamp),
    (44, 6, 15, current_timestamp),
    (45, 6, 16, current_timestamp),
    (46, 6, 17, current_timestamp),
    (47, 6, 18, current_timestamp),
    (48, 7, 26, current_timestamp),
    (49, 7, 27, current_timestamp),
    (50, 7, 28, current_timestamp),
    (51, 7, 29, current_timestamp),
    (52, 7, 30, current_timestamp),
    (53, 7, 31, current_timestamp),
    (54, 7, 32, current_timestamp),
    (55, 7, 33, current_timestamp),
    (56, 7, 34, current_timestamp),
    (57, 7, 35, current_timestamp),
    (58, 7, 36, current_timestamp),
    (59, 7, 37, current_timestamp),
    (60, 7, 38, current_timestamp),
    (61, 7, 39, current_timestamp);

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
    (9, 'report-status', 'INTERNAL_DISPATCHED', '已内部分发', 'INTERNAL_DISPATCHED', 4, 'A', current_timestamp),
    (10, 'report-status', 'PLAN_PENDING_APPROVAL', '计划待审批', 'PLAN_PENDING_APPROVAL', 5, 'A', current_timestamp),
    (11, 'report-status', 'IMPLEMENTING', '整改实施中', 'IMPLEMENTING', 6, 'A', current_timestamp),
    (12, 'report-status', 'COMPLETION_PENDING_APPROVAL', '完工待审批', 'COMPLETION_PENDING_APPROVAL', 7, 'A', current_timestamp),
    (13, 'report-status', 'PENDING_VERIFICATION', '待安全验证', 'PENDING_VERIFICATION', 8, 'A', current_timestamp),
    (14, 'report-status', 'CLOSED', '已关闭', 'CLOSED', 9, 'A', current_timestamp),
    (15, 'report-channel', 'WEB', '网页端', 'WEB', 1, 'A', current_timestamp),
    (16, 'report-channel', 'DINGTALK', '钉钉', 'DINGTALK', 2, 'A', current_timestamp),
    (17, 'rectification-status', 'PENDING_PLAN_APPROVAL', '计划待审批', 'PENDING_PLAN_APPROVAL', 1, 'A', current_timestamp),
    (18, 'rectification-status', 'RECTIFYING', '整改中', 'RECTIFYING', 2, 'A', current_timestamp),
    (19, 'rectification-status', 'PENDING_VERIFICATION', '待验证', 'PENDING_VERIFICATION', 3, 'A', current_timestamp),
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
    (3, 'VERIFY_REJECTED', '安全验证驳回通知', 'DINGTALK', '整改验证驳回 ${taskNo}', '整改任务 ${taskNo} 在安全验证阶段被驳回，请根据意见继续整改。', 'A', current_timestamp);

insert into sms_report (id, report_no, report_type, report_status, title, description, occurrence_time, occurrence_location, flight_no, aircraft_no, cargo_type, dangerous_goods_class, submit_channel, submitter_id, anonymous_flag, current_org_id, current_assignee_id, department_contact_id, department_approver_id, priority_level, deleted_flag, created_at, updated_at)
values
    (1, 'SR-202604-0001', 'HAZARD', 'UNDER_REVIEW', '装卸设备擦碰货板边缘', '装卸设备在作业过程中擦碰货板边缘，需进一步核查现场操作流程。', current_timestamp, '浦东货站', 'CK123', 'B-2233', '普通货物', null, 'WEB', 10002, 0, 1, 10001, null, null, 'HIGH', 0, current_timestamp, current_timestamp),
    (2, 'SR-202604-0002', 'EVENT', 'PLAN_PENDING_APPROVAL', '危险品标签信息不一致', '在危险品收运环节发现标签信息不一致，需按流程复核并完成整改。', current_timestamp, '深圳货站', 'CK567', 'B-7788', '危险品货物', '第9类', 'WEB', 10001, 0, 3, 10002, 10003, 10004, 'HIGH', 0, current_timestamp, current_timestamp),
    (3, 'SR-202604-0003', 'HAZARD', 'ASSIGNED', '旧直派流程兼容样例', '用于兼容直派模型的历史展示数据，便于新旧页面映射。', current_timestamp, '广州货站', 'CK8899', 'B-2211', '普通货物', null, 'WEB', 10002, 0, 3, 10002, null, null, 'MEDIUM', 0, current_timestamp, current_timestamp);

insert into sms_report_disposal (id, report_id, action_code, action_result, from_status, to_status, operator_id, target_org_id, target_user_id, action_comment, created_at)
values
    (1, 1, 'SUBMIT', 'SUCCESS', 'DRAFT', 'UNDER_REVIEW', 10002, 1, 10001, '报告已提交，等待安全管理员初审。', current_timestamp),
    (2, 2, 'ASSIGN_TO_DEPT', 'SUCCESS', 'UNDER_REVIEW', 'DEPT_ASSIGNED', 10001, 3, 10003, '已分派至货运操作中心。', current_timestamp),
    (3, 2, 'DEPT_ACCEPT', 'SUCCESS', 'DEPT_ASSIGNED', 'INTERNAL_DISPATCHED', 10003, 3, 10003, '部门接口人已接收任务。', current_timestamp),
    (4, 2, 'INTERNAL_ASSIGN', 'SUCCESS', 'INTERNAL_DISPATCHED', 'INTERNAL_DISPATCHED', 10003, 3, 10002, '已在部门内部分发给货站主管。', current_timestamp),
    (5, 2, 'SUBMIT_PLAN', 'SUCCESS', 'INTERNAL_DISPATCHED', 'PLAN_PENDING_APPROVAL', 10002, 3, 10002, '整改计划已提交，等待审批。', current_timestamp),
    (6, 3, 'ASSIGN', 'SUCCESS', 'UNDER_REVIEW', 'ASSIGNED', 10001, 3, 10002, '旧流程数据：直接分派给整改责任人。', current_timestamp);

insert into sms_rectification_task (id, task_no, source_type, source_no, task_status, responsible_org_id, department_contact_id, department_approver_id, assignee_id, due_date, measure, plan_content, plan_due_date, plan_submitted_by, completion_summary, result_submitted_by, last_rejected_stage, verified_flag, deleted_flag, created_at, updated_at)
values
    (1, 'RT-202604-0001', 'REPORT', 'SR-202604-0002', 'PENDING_PLAN_APPROVAL', 3, 10003, 10004, 10002, current_timestamp, '复核危险品标签校验流程并上传整改证据。', '更新危险品收运检查清单，并组织岗位复训。', current_timestamp, 10002, null, null, null, 0, 0, current_timestamp, current_timestamp),
    (2, 'RT-202604-0002', 'REPORT', 'SR-202604-0003', 'RECTIFYING', 3, null, null, 10002, current_timestamp, '旧流程兼容任务样例。', null, null, null, '旧流程直接整改实施中。', 10002, null, 0, 0, current_timestamp, current_timestamp);

insert into sms_rectification_feedback (id, task_id, feedback_no, feedback_type, feedback_result, evidence_key, from_status, to_status, feedback_user_id, submitted_at)
values
    (1, 1, 'RF-202604-0001', 'PLAN', '已更新危险品收运检查清单，并安排相关岗位复训。', 'plan-evidence-1', 'PENDING_PLAN_SUBMIT', 'PENDING_PLAN_APPROVAL', 10002, current_timestamp),
    (2, 2, 'RF-202604-0002', 'RESULT', '已补充旧流程整改证据并完成现场说明。', 'legacy-evidence-1', 'RECTIFYING', 'PENDING_VERIFICATION', 10002, current_timestamp);

insert into sms_rectification_verify (id, task_id, approval_stage, verify_result, from_status, to_status, verify_comment, verifier_id, verified_at)
values
    (1, 1, 'PLAN', 'PENDING', 'PENDING_PLAN_APPROVAL', 'PENDING_PLAN_APPROVAL', '等待部门负责人审批整改计划。', 10004, current_timestamp),
    (2, 2, 'SAFETY', 'REJECTED', 'PENDING_VERIFICATION', 'RECTIFYING', '现场照片不足，请补充整改证据后重新提交。', 10001, current_timestamp);

insert into sms_audit_log (id, event_type, business_type, business_no, operator_id, operator_name, event_result, request_uri, details, created_at)
values
    (1, 'LOGIN', 'AUTH', 'sms.admin', 10001, '安全管理员', 'SUCCESS', '/api/auth/login', '安全管理员通过本地账号成功登录系统。', current_timestamp),
    (2, 'REPORT_ASSIGN', 'REPORT', 'SR-202604-0002', 10001, '安全管理员', 'SUCCESS', '/api/reports/SR-202604-0002/assign-department', '已将报告分派至货运操作中心。', current_timestamp),
    (3, 'RECTIFICATION_PLAN_SUBMIT', 'RECTIFICATION', 'RT-202604-0001', 10002, '货站主管', 'SUCCESS', '/api/rectifications/RT-202604-0001/plan', '已提交整改计划和关联证据。', current_timestamp),
    (4, 'VERIFY_REJECT', 'RECTIFICATION', 'RT-202604-0002', 10001, '安全管理员', 'SUCCESS', '/api/rectifications/RT-202604-0002/verify', '安全验证驳回并退回整改实施阶段。', current_timestamp);



USE sms;

CREATE TABLE IF NOT EXISTS sms_number_sequence (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'Primary key',
    sequence_key VARCHAR(32) NOT NULL COMMENT 'Sequence key',
    current_value BIGINT NOT NULL DEFAULT 0 COMMENT 'Current sequence value',
    UNIQUE KEY uk_sms_number_sequence_key (sequence_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Business number sequence';

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_report' AND column_name = 'report_meta'
        ),
        'SELECT 1',
        'ALTER TABLE sms_report ADD COLUMN report_meta TEXT NULL COMMENT ''Report metadata JSON'' AFTER dangerous_goods_class'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_rectification_task' AND column_name = 'cause_analysis'
        ),
        'SELECT 1',
        'ALTER TABLE sms_rectification_task ADD COLUMN cause_analysis TEXT NULL COMMENT ''Cause analysis for rectification plan'' AFTER plan_content'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_event_action' AND column_name = 'verification_assignee_id'
        ),
        'SELECT 1',
        'ALTER TABLE sms_event_action ADD COLUMN verification_assignee_id BIGINT NULL COMMENT ''Verification assignee user id'' AFTER manager_user_id'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_report' AND column_name = 'department_contact_id'
        ),
        'SELECT 1',
        'ALTER TABLE sms_report ADD COLUMN department_contact_id BIGINT NULL COMMENT ''Department contact user id'' AFTER current_assignee_id'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_report' AND column_name = 'department_approver_id'
        ),
        'SELECT 1',
        'ALTER TABLE sms_report ADD COLUMN department_approver_id BIGINT NULL COMMENT ''Department approver user id'' AFTER department_contact_id'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_rectification_task' AND column_name = 'department_contact_id'
        ),
        'SELECT 1',
        'ALTER TABLE sms_rectification_task ADD COLUMN department_contact_id BIGINT NULL COMMENT ''Department contact user id'' AFTER responsible_org_id'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_rectification_task' AND column_name = 'department_approver_id'
        ),
        'SELECT 1',
        'ALTER TABLE sms_rectification_task ADD COLUMN department_approver_id BIGINT NULL COMMENT ''Department approver user id'' AFTER department_contact_id'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

ALTER TABLE sms_rectification_task
    MODIFY COLUMN assignee_id BIGINT NULL COMMENT 'Current assignee user id';

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_rectification_task' AND column_name = 'plan_content'
        ),
        'SELECT 1',
        'ALTER TABLE sms_rectification_task ADD COLUMN plan_content TEXT NULL COMMENT ''Rectification plan content'' AFTER measure'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_rectification_task' AND column_name = 'plan_due_date'
        ),
        'SELECT 1',
        'ALTER TABLE sms_rectification_task ADD COLUMN plan_due_date DATETIME NULL COMMENT ''Rectification plan due date'' AFTER plan_content'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_rectification_task' AND column_name = 'plan_submitted_by'
        ),
        'SELECT 1',
        'ALTER TABLE sms_rectification_task ADD COLUMN plan_submitted_by BIGINT NULL COMMENT ''Plan submitted by user id'' AFTER plan_due_date'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_rectification_task' AND column_name = 'completion_summary'
        ),
        'SELECT 1',
        'ALTER TABLE sms_rectification_task ADD COLUMN completion_summary TEXT NULL COMMENT ''Completion summary'' AFTER plan_submitted_by'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_rectification_task' AND column_name = 'result_submitted_by'
        ),
        'SELECT 1',
        'ALTER TABLE sms_rectification_task ADD COLUMN result_submitted_by BIGINT NULL COMMENT ''Result submitted by user id'' AFTER completion_summary'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_rectification_task' AND column_name = 'last_rejected_stage'
        ),
        'SELECT 1',
        'ALTER TABLE sms_rectification_task ADD COLUMN last_rejected_stage VARCHAR(32) NULL COMMENT ''Last rejected approval stage'' AFTER result_submitted_by'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_rectification_feedback' AND column_name = 'feedback_type'
        ),
        'SELECT 1',
        'ALTER TABLE sms_rectification_feedback ADD COLUMN feedback_type VARCHAR(32) NOT NULL DEFAULT ''RESULT'' COMMENT ''PLAN or RESULT'' AFTER feedback_no'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_rectification_feedback' AND column_name = 'evidence_key'
        ),
        'SELECT 1',
        'ALTER TABLE sms_rectification_feedback ADD COLUMN evidence_key VARCHAR(255) NULL COMMENT ''Attachment storage key'' AFTER feedback_result'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_rectification_feedback' AND column_name = 'from_status'
        ),
        'SELECT 1',
        'ALTER TABLE sms_rectification_feedback ADD COLUMN from_status VARCHAR(32) NULL COMMENT ''Source status'' AFTER evidence_key'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_rectification_feedback' AND column_name = 'to_status'
        ),
        'SELECT 1',
        'ALTER TABLE sms_rectification_feedback ADD COLUMN to_status VARCHAR(32) NULL COMMENT ''Target status'' AFTER from_status'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_rectification_verify' AND column_name = 'approval_stage'
        ),
        'SELECT 1',
        'ALTER TABLE sms_rectification_verify ADD COLUMN approval_stage VARCHAR(32) NOT NULL DEFAULT ''SAFETY'' COMMENT ''PLAN, COMPLETION or SAFETY'' AFTER task_id'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_rectification_verify' AND column_name = 'from_status'
        ),
        'SELECT 1',
        'ALTER TABLE sms_rectification_verify ADD COLUMN from_status VARCHAR(32) NULL COMMENT ''Source status'' AFTER verify_result'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_rectification_verify' AND column_name = 'to_status'
        ),
        'SELECT 1',
        'ALTER TABLE sms_rectification_verify ADD COLUMN to_status VARCHAR(32) NULL COMMENT ''Target status'' AFTER from_status'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

CREATE TABLE IF NOT EXISTS sms_rectification_flow_action (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'Primary key',
    action_no VARCHAR(64) NOT NULL COMMENT 'Unique rectification flow action number',
    task_id BIGINT NOT NULL COMMENT 'Rectification task id',
    action_code VARCHAR(64) NOT NULL COMMENT 'Flow action code',
    action_result VARCHAR(64) NOT NULL COMMENT 'Flow action result',
    from_status VARCHAR(64) NULL COMMENT 'Source status',
    to_status VARCHAR(64) NULL COMMENT 'Target status',
    operator_id BIGINT NOT NULL COMMENT 'Operator user id',
    comment_text TEXT NULL COMMENT 'Approval or handling comment',
    content_text TEXT NULL COMMENT 'Business content submitted by this action',
    payload_json TEXT NULL COMMENT 'Structured action snapshot',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Created time',
    UNIQUE KEY uk_sms_rectification_flow_action_no (action_no),
    KEY idx_sms_rectification_flow_action_task (task_id, created_at, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Rectification flow action history';

CREATE TABLE IF NOT EXISTS sms_dingtalk_user_map (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'Primary key',
    user_id BIGINT NOT NULL COMMENT 'SMS user id',
    dingtalk_user_id VARCHAR(128) NOT NULL COMMENT 'DingTalk user id',
    dingtalk_union_id VARCHAR(128) NULL COMMENT 'DingTalk union id',
    active_flag TINYINT NOT NULL DEFAULT 1 COMMENT 'Active flag',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Update time',
    UNIQUE KEY uk_sms_dingtalk_user_map_user_id (user_id),
    UNIQUE KEY uk_sms_dingtalk_user_map_dingtalk_user_id (dingtalk_user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='DingTalk user mapping';

INSERT INTO sms_dingtalk_user_map (id, user_id, dingtalk_user_id, dingtalk_union_id, active_flag, updated_at)
VALUES
    (1, 10001, 'dt_sms_admin', 'union_sms_admin', 1, CURRENT_TIMESTAMP),
    (2, 10002, 'dt_cargo_supervisor', 'union_cargo_supervisor', 1, CURRENT_TIMESTAMP),
    (3, 10003, 'dt_cargo_contact', 'union_cargo_contact', 1, CURRENT_TIMESTAMP),
    (4, 10004, 'dt_cargo_manager', 'union_cargo_manager', 1, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    dingtalk_union_id = VALUES(dingtalk_union_id),
    active_flag = VALUES(active_flag),
    updated_at = CURRENT_TIMESTAMP;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sys_number_rule' AND column_name = 'status'
        ),
        'SELECT 1',
        'ALTER TABLE sys_number_rule ADD COLUMN status CHAR(1) NOT NULL DEFAULT ''A'' COMMENT ''Status A active I inactive'' AFTER reset_cycle'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

UPDATE sys_number_rule
SET status = CASE
    WHEN reset_cycle = 'DISABLED' THEN 'I'
    ELSE COALESCE(NULLIF(status, ''), 'A')
END;

UPDATE sys_number_rule
SET reset_cycle = 'MONTH'
WHERE reset_cycle = 'DISABLED';

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sys_org' AND column_name = 'unit_type'
        ),
        'SELECT 1',
        'ALTER TABLE sys_org ADD COLUMN unit_type VARCHAR(32) NOT NULL DEFAULT ''OFFICE'' COMMENT ''COMPANY DEPARTMENT OFFICE'' AFTER org_path'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sys_org' AND column_name = 'sync_source'
        ),
        'SELECT 1',
        'ALTER TABLE sys_org ADD COLUMN sync_source VARCHAR(32) NOT NULL DEFAULT ''MANUAL'' COMMENT ''MANUAL or DINGTALK'' AFTER unit_type'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sys_org' AND column_name = 'external_sync_id'
        ),
        'SELECT 1',
        'ALTER TABLE sys_org ADD COLUMN external_sync_id VARCHAR(128) NULL COMMENT ''External sync identifier'' AFTER sync_source'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sys_org' AND column_name = 'department_leader_user_id'
        ),
        'SELECT 1',
        'ALTER TABLE sys_org ADD COLUMN department_leader_user_id BIGINT NULL COMMENT ''Department leader user id'' AFTER leader_user_id'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sys_org' AND column_name = 'office_leader_user_id'
        ),
        'SELECT 1',
        'ALTER TABLE sys_org ADD COLUMN office_leader_user_id BIGINT NULL COMMENT ''Office leader user id'' AFTER department_leader_user_id'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sys_role' AND column_name = 'role_category'
        ),
        'SELECT 1',
        'ALTER TABLE sys_role ADD COLUMN role_category VARCHAR(32) NOT NULL DEFAULT ''BUSINESS'' COMMENT ''STRUCTURAL or BUSINESS'' AFTER role_name'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

CREATE TABLE IF NOT EXISTS sms_dingtalk_sync_node (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'Primary key',
    sync_batch_no VARCHAR(64) NOT NULL COMMENT 'Sync batch number',
    node_type VARCHAR(32) NOT NULL COMMENT 'DEPARTMENT or USER',
    external_node_id VARCHAR(128) NOT NULL COMMENT 'External node id',
    external_parent_id VARCHAR(128) NULL COMMENT 'External parent id',
    node_name VARCHAR(128) NOT NULL COMMENT 'Node display name',
    mapped_unit_code VARCHAR(64) NULL COMMENT 'Mapped unit code',
    mapped_username VARCHAR(64) NULL COMMENT 'Mapped username',
    mapping_status VARCHAR(32) NOT NULL COMMENT 'BOUND or UNBOUND',
    sync_source VARCHAR(32) NOT NULL DEFAULT 'DINGTALK' COMMENT 'Sync source',
    last_synced_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Last sync time',
    UNIQUE KEY uk_sms_dingtalk_sync_node_external_node_id (external_node_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='DingTalk sync raw nodes';

INSERT INTO sys_org (id, org_code, org_name, parent_id, org_level, org_path, unit_type, sync_source, sort_no, status, deleted_flag, created_at, updated_at)
VALUES
    (10, 'CARGO-AIR', '货运航空公司', NULL, 1, '/CARGO-AIR', 'COMPANY', 'MANUAL', 0, 'A', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    org_name = VALUES(org_name),
    unit_type = VALUES(unit_type),
    sync_source = VALUES(sync_source);

UPDATE sys_org
SET parent_id = 10,
    org_level = 2,
    org_path = '/CARGO-AIR/HQ-SAFETY',
    unit_type = 'DEPARTMENT',
    sync_source = 'MANUAL'
WHERE org_code = 'HQ-SAFETY';

UPDATE sys_org
SET parent_id = (SELECT id FROM (SELECT id FROM sys_org WHERE org_code = 'HQ-SAFETY' LIMIT 1) AS tmp),
    org_level = 3,
    org_path = '/CARGO-AIR/HQ-SAFETY/HQ-SAFETY-RISK',
    unit_type = 'OFFICE',
    sync_source = 'MANUAL'
WHERE org_code = 'HQ-SAFETY-RISK';

UPDATE sys_org
SET parent_id = 10,
    org_level = 2,
    org_path = '/CARGO-AIR/CARGO-HANDLING',
    unit_type = 'DEPARTMENT',
    sync_source = 'MANUAL'
WHERE org_code = 'CARGO-HANDLING';

INSERT INTO sys_org (id, org_code, org_name, parent_id, org_level, org_path, unit_type, sync_source, sort_no, status, deleted_flag, created_at, updated_at)
VALUES
    (
        4,
        'CARGO-HANDLING-OPS',
        'Cargo Handling Ops Office',
        (SELECT id FROM (SELECT id FROM sys_org WHERE org_code = 'CARGO-HANDLING' LIMIT 1) AS tmp),
        3,
        '/CARGO-AIR/CARGO-HANDLING/CARGO-HANDLING-OPS',
        'OFFICE',
        'MANUAL',
        1,
        'A',
        0,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    )
ON DUPLICATE KEY UPDATE
    org_name = VALUES(org_name),
    parent_id = VALUES(parent_id),
    org_level = VALUES(org_level),
    org_path = VALUES(org_path),
    unit_type = VALUES(unit_type),
    sync_source = VALUES(sync_source),
    sort_no = VALUES(sort_no),
    status = VALUES(status),
    deleted_flag = VALUES(deleted_flag);

UPDATE sys_user
SET org_id = (SELECT id FROM (SELECT id FROM sys_org WHERE org_code = 'CARGO-HANDLING-OPS' LIMIT 1) AS tmp),
    post_name = 'Rectification Owner',
    password_hash = 'N/A',
    status = 'A',
    deleted_flag = 0
WHERE username = 'cargo.supervisor';

UPDATE sys_user
SET org_id = (SELECT id FROM (SELECT id FROM sys_org WHERE org_code = 'CARGO-HANDLING-OPS' LIMIT 1) AS tmp),
    post_name = 'Department Contact',
    password_hash = 'N/A',
    status = 'A',
    deleted_flag = 0
WHERE username = 'cargo.contact';

UPDATE sys_user
SET org_id = (SELECT id FROM (SELECT id FROM sys_org WHERE org_code = 'CARGO-HANDLING' LIMIT 1) AS tmp),
    post_name = 'Department Manager',
    password_hash = 'N/A',
    status = 'A',
    deleted_flag = 0
WHERE username = 'cargo.manager';

INSERT INTO sys_user (id, username, display_name, employee_no, mobile, email, org_id, post_name, password_hash, user_source, status, deleted_flag, created_at, updated_at)
VALUES
    (
        10005,
        'cargo.officelead',
        'Cargo Office Leader',
        'C0004',
        '13800000005',
        'officelead@sms.local',
        (SELECT id FROM (SELECT id FROM sys_org WHERE org_code = 'CARGO-HANDLING-OPS' LIMIT 1) AS tmp),
        'Office Leader',
        'N/A',
        'LOCAL',
        'A',
        0,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    )
ON DUPLICATE KEY UPDATE
    display_name = VALUES(display_name),
    employee_no = VALUES(employee_no),
    mobile = VALUES(mobile),
    email = VALUES(email),
    org_id = VALUES(org_id),
    post_name = VALUES(post_name),
    password_hash = VALUES(password_hash),
    user_source = VALUES(user_source),
    status = VALUES(status),
    deleted_flag = VALUES(deleted_flag);

UPDATE sys_org
SET office_leader_user_id = (
    SELECT id FROM (SELECT id FROM sys_user WHERE username = 'cargo.officelead' LIMIT 1) AS tmp
)
WHERE org_code = 'CARGO-HANDLING-OPS';

UPDATE sys_org
SET department_leader_user_id = (
    SELECT id FROM (SELECT id FROM sys_user WHERE username = 'cargo.manager' LIMIT 1) AS tmp
)
WHERE org_code = 'CARGO-HANDLING';

UPDATE sys_role
SET role_category = 'BUSINESS'
WHERE role_category IS NULL OR role_category = '';

INSERT INTO sys_role (id, role_code, role_name, role_category, role_scope, status, created_at, updated_at)
VALUES
    (8, 'EMPLOYEE', '普通员工', 'STRUCTURAL', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (9, 'DEPARTMENT_LEADER', '部门负责人岗位', 'STRUCTURAL', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (10, 'OFFICE_LEADER', '处室负责人岗位', 'STRUCTURAL', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (11, 'COMPANY_LEADER', '公司管理层岗位', 'STRUCTURAL', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (12, 'FLOW_OPERATOR', '部门流转岗', 'BUSINESS', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (13, 'RECTIFICATION_EXECUTOR', '整改执行岗', 'BUSINESS', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (14, 'RISK_MANAGER', '风险管理员', 'BUSINESS', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (15, 'AUDIT_MANAGER', '审核管理员', 'BUSINESS', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (16, 'EVENT_MANAGER', '事件管理员', 'BUSINESS', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    role_name = VALUES(role_name),
    role_category = VALUES(role_category),
    role_scope = VALUES(role_scope),
    status = VALUES(status);

INSERT INTO sys_permission (id, permission_code, permission_name, module_code, action_code, permission_type, status, created_at, updated_at)
VALUES
    (40, 'sms:dingtalk-sync:view', '查看钉钉同步', 'dingtalk-sync', 'view', 'PAGE', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (41, 'sms:dingtalk-sync:sync', '执行钉钉同步', 'dingtalk-sync', 'sync', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (42, 'sms:dingtalk-sync:bind', '绑定钉钉映射', 'dingtalk-sync', 'bind', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    permission_name = VALUES(permission_name),
    module_code = VALUES(module_code),
    action_code = VALUES(action_code),
    permission_type = VALUES(permission_type),
    status = VALUES(status);

INSERT INTO sys_menu (id, parent_id, menu_code, menu_name, menu_type, route_path, component_name, icon_name, permission_code, sort_no, status, created_at, updated_at)
VALUES
    (41, 4, 'ORG', '公司结构', 'MENU', '/foundation/company-structure', 'CompanyStructurePage', 'FolderCog', 'sms:org:view', 1, 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (42, 4, 'USER', '用户管理', 'MENU', '/foundation/users', 'UserManagementPage', 'UserSquare2', 'sms:user:view', 2, 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (46, 4, 'DINGTALK_SYNC', '钉钉同步', 'MENU', '/foundation/dingtalk-sync', 'DingTalkSyncPage', 'Smartphone', 'sms:dingtalk-sync:view', 6, 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    menu_name = VALUES(menu_name),
    route_path = VALUES(route_path),
    component_name = VALUES(component_name),
    permission_code = VALUES(permission_code),
    sort_no = VALUES(sort_no),
    status = VALUES(status);

INSERT INTO sys_role_permission (id, role_id, permission_id, created_at)
VALUES
    (62, 7, 40, CURRENT_TIMESTAMP),
    (63, 7, 41, CURRENT_TIMESTAMP),
    (64, 7, 42, CURRENT_TIMESTAMP),
    (65, 2, 40, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    created_at = VALUES(created_at);

INSERT INTO sys_user_role (id, user_id, role_id, created_at)
SELECT seed.id, user_row.id, role_row.id, CURRENT_TIMESTAMP
FROM (
    SELECT 10015 AS id, 'REPORTER' AS role_code
    UNION ALL SELECT 10016, 'RECTIFICATION_OWNER'
    UNION ALL SELECT 10017, 'EMPLOYEE'
    UNION ALL SELECT 10018, 'OFFICE_LEADER'
) AS seed
JOIN sys_user user_row ON user_row.username = 'cargo.officelead'
JOIN sys_role role_row ON role_row.role_code = seed.role_code
ON DUPLICATE KEY UPDATE
    user_id = VALUES(user_id),
    role_id = VALUES(role_id),
    created_at = VALUES(created_at);

INSERT INTO sys_role_permission (id, role_id, permission_id, created_at)
VALUES
    (140, 10, 1, CURRENT_TIMESTAMP),
    (141, 10, 2, CURRENT_TIMESTAMP),
    (142, 10, 15, CURRENT_TIMESTAMP),
    (143, 10, 16, CURRENT_TIMESTAMP),
    (144, 10, 19, CURRENT_TIMESTAMP),
    (145, 10, 22, CURRENT_TIMESTAMP),
    (146, 10, 23, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    role_id = VALUES(role_id),
    permission_id = VALUES(permission_id),
    created_at = VALUES(created_at);

CREATE TABLE IF NOT EXISTS sms_hazard_source (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'Primary key',
    hazard_no VARCHAR(64) NOT NULL COMMENT 'Hazard number',
    hazard_name VARCHAR(255) NOT NULL COMMENT 'Hazard name',
    hazard_category VARCHAR(128) NOT NULL COMMENT 'Hazard category',
    hazard_scene VARCHAR(255) NOT NULL COMMENT 'Hazard scene',
    company_code VARCHAR(64) NOT NULL COMMENT 'Company code',
    department_code VARCHAR(64) NULL COMMENT 'Department code',
    office_code VARCHAR(64) NULL COMMENT 'Office code',
    description TEXT NULL COMMENT 'Hazard description',
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE' COMMENT 'Hazard status',
    deleted_flag INT NOT NULL DEFAULT 0 COMMENT 'Delete flag',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Create time',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Update time',
    UNIQUE KEY uk_sms_hazard_source_hazard_no (hazard_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Risk hazard source';

CREATE TABLE IF NOT EXISTS sms_risk_record (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'Primary key',
    risk_no VARCHAR(64) NOT NULL COMMENT 'Risk number',
    risk_title VARCHAR(255) NOT NULL COMMENT 'Risk title',
    risk_status VARCHAR(32) NOT NULL COMMENT 'Risk status',
    source_type VARCHAR(32) NOT NULL COMMENT 'Source type',
    source_no VARCHAR(64) NULL COMMENT 'Source business number',
    source_title VARCHAR(255) NULL COMMENT 'Source business title',
    hazard_no VARCHAR(64) NULL COMMENT 'Hazard number',
    company_code VARCHAR(64) NOT NULL COMMENT 'Company code',
    department_code VARCHAR(64) NULL COMMENT 'Department code',
    office_code VARCHAR(64) NULL COMMENT 'Office code',
    owner_user_id BIGINT NULL COMMENT 'Risk owner user id',
    manager_user_id BIGINT NULL COMMENT 'Risk manager user id',
    severity_score INT NULL COMMENT 'Severity score',
    likelihood_score INT NULL COMMENT 'Likelihood score',
    risk_level VARCHAR(16) NULL COMMENT 'Risk level',
    description TEXT NULL COMMENT 'Risk description',
    deleted_flag INT NOT NULL DEFAULT 0 COMMENT 'Delete flag',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Create time',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Update time',
    UNIQUE KEY uk_sms_risk_record_risk_no (risk_no),
    UNIQUE KEY uk_risk_source_active (source_type, source_no, deleted_flag)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Risk register';

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.statistics
            WHERE table_schema = DATABASE()
              AND table_name = 'sms_risk_record'
              AND index_name = 'uk_risk_source_active'
        ),
        'SELECT 1',
        'ALTER TABLE sms_risk_record ADD UNIQUE KEY uk_risk_source_active (source_type, source_no, deleted_flag)'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

CREATE TABLE IF NOT EXISTS sms_risk_assessment (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'Primary key',
    assessment_no VARCHAR(64) NOT NULL COMMENT 'Assessment number',
    risk_id BIGINT NOT NULL COMMENT 'Risk id',
    severity_score INT NOT NULL COMMENT 'Severity score',
    likelihood_score INT NOT NULL COMMENT 'Likelihood score',
    risk_level VARCHAR(16) NOT NULL COMMENT 'Risk level',
    assessment_comment TEXT NULL COMMENT 'Assessment comment',
    assessed_by BIGINT NOT NULL COMMENT 'Assessed by user id',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Create time',
    UNIQUE KEY uk_sms_risk_assessment_assessment_no (assessment_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Risk assessment';

CREATE TABLE IF NOT EXISTS sms_risk_action (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'Primary key',
    action_no VARCHAR(64) NOT NULL COMMENT 'Action number',
    risk_id BIGINT NOT NULL COMMENT 'Risk id',
    action_title VARCHAR(255) NOT NULL COMMENT 'Action title',
    action_plan TEXT NULL COMMENT 'Action plan',
    action_status VARCHAR(32) NOT NULL COMMENT 'Action status',
    responsible_user_id BIGINT NOT NULL COMMENT 'Responsible user id',
    verifier_user_id BIGINT NOT NULL COMMENT 'Verifier user id',
    due_date DATETIME NULL COMMENT 'Due date',
    result_summary TEXT NULL COMMENT 'Result summary',
    evidence_key VARCHAR(255) NULL COMMENT 'Evidence key',
    result_submitted_by BIGINT NULL COMMENT 'Result submitted by user id',
    last_verify_comment TEXT NULL COMMENT 'Last verify comment',
    deleted_flag INT NOT NULL DEFAULT 0 COMMENT 'Delete flag',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Create time',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Update time',
    UNIQUE KEY uk_sms_risk_action_action_no (action_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Risk action';

CREATE TABLE IF NOT EXISTS sms_risk_review (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'Primary key',
    review_no VARCHAR(64) NOT NULL COMMENT 'Review number',
    risk_id BIGINT NOT NULL COMMENT 'Risk id',
    residual_severity_score INT NOT NULL COMMENT 'Residual severity score',
    residual_likelihood_score INT NOT NULL COMMENT 'Residual likelihood score',
    residual_risk_level VARCHAR(16) NOT NULL COMMENT 'Residual risk level',
    review_conclusion TEXT NULL COMMENT 'Review conclusion',
    archive_recommended_flag INT NOT NULL DEFAULT 0 COMMENT 'Archive recommended flag',
    reviewed_by BIGINT NOT NULL COMMENT 'Reviewed by user id',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Create time',
    UNIQUE KEY uk_sms_risk_review_review_no (review_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Risk review';

INSERT INTO sys_menu (id, parent_id, menu_code, menu_name, menu_type, route_path, component_name, icon_name, permission_code, sort_no, status, created_at, updated_at)
VALUES
    (61, NULL, 'RISK_MANAGEMENT', '风险管理', 'CATALOG', NULL, NULL, 'ShieldAlert', NULL, 6, 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (62, 61, 'RISK_HAZARDS', '危险源库', 'MENU', '/risk/hazards', 'RiskHazardsPage', 'ShieldAlert', 'sms:risk-hazard:view', 1, 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (63, 61, 'RISK_REGISTER', '风险台账', 'MENU', '/risk/register', 'RiskRegisterPage', 'ShieldAlert', 'sms:risk-register:view', 2, 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (64, 61, 'RISK_ACTIONS', '控制措施', 'MENU', '/risk/actions', 'RiskActionsPage', 'ShieldAlert', 'sms:risk-action:view', 3, 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (65, 61, 'RISK_REVIEWS', '风险复评', 'MENU', '/risk/reviews', 'RiskReviewsPage', 'ShieldAlert', 'sms:risk-review:view', 4, 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    menu_name = VALUES(menu_name),
    route_path = VALUES(route_path),
    component_name = VALUES(component_name),
    permission_code = VALUES(permission_code),
    sort_no = VALUES(sort_no),
    status = VALUES(status);

INSERT INTO sys_permission (id, permission_code, permission_name, module_code, action_code, permission_type, status, created_at, updated_at)
VALUES
    (43, 'sms:risk-hazard:view', '查看危险源库', 'risk-hazard', 'view', 'PAGE', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (44, 'sms:risk-hazard:edit', '维护危险源库', 'risk-hazard', 'edit', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (45, 'sms:risk-register:view', '查看风险台账', 'risk-register', 'view', 'PAGE', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (46, 'sms:risk-register:create', '新建或转化风险', 'risk-register', 'create', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (47, 'sms:risk-register:assess', '提交风险评估', 'risk-register', 'assess', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (48, 'sms:risk-register:approve', '审批高风险', 'risk-register', 'approve', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (49, 'sms:risk-register:archive', '归档风险', 'risk-register', 'archive', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (50, 'sms:risk-action:view', '查看控制措施', 'risk-action', 'view', 'PAGE', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (51, 'sms:risk-action:create', '下发控制措施', 'risk-action', 'create', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (52, 'sms:risk-action:submit-result', '提交措施结果', 'risk-action', 'submit-result', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (53, 'sms:risk-action:verify', '验证措施结果', 'risk-action', 'verify', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (54, 'sms:risk-review:view', '查看风险复评', 'risk-review', 'view', 'PAGE', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (55, 'sms:risk-review:create', '提交风险复评', 'risk-review', 'create', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (56, 'sms:risk-review:archive', '归档复评结论', 'risk-review', 'archive', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    permission_name = VALUES(permission_name),
    module_code = VALUES(module_code),
    action_code = VALUES(action_code),
    permission_type = VALUES(permission_type),
    status = VALUES(status);

INSERT INTO sys_role_permission (id, role_id, permission_id, created_at)
VALUES
    (66, 1, 43, CURRENT_TIMESTAMP),
    (67, 1, 44, CURRENT_TIMESTAMP),
    (68, 1, 45, CURRENT_TIMESTAMP),
    (69, 1, 46, CURRENT_TIMESTAMP),
    (70, 1, 47, CURRENT_TIMESTAMP),
    (71, 1, 48, CURRENT_TIMESTAMP),
    (72, 1, 49, CURRENT_TIMESTAMP),
    (73, 1, 50, CURRENT_TIMESTAMP),
    (74, 1, 51, CURRENT_TIMESTAMP),
    (75, 1, 53, CURRENT_TIMESTAMP),
    (76, 1, 54, CURRENT_TIMESTAMP),
    (77, 1, 55, CURRENT_TIMESTAMP),
    (78, 1, 56, CURRENT_TIMESTAMP),
    (79, 5, 45, CURRENT_TIMESTAMP),
    (80, 5, 48, CURRENT_TIMESTAMP),
    (81, 5, 50, CURRENT_TIMESTAMP),
    (82, 5, 53, CURRENT_TIMESTAMP),
    (83, 5, 54, CURRENT_TIMESTAMP),
    (84, 5, 55, CURRENT_TIMESTAMP),
    (85, 6, 50, CURRENT_TIMESTAMP),
    (86, 6, 52, CURRENT_TIMESTAMP),
    (87, 13, 50, CURRENT_TIMESTAMP),
    (88, 13, 52, CURRENT_TIMESTAMP),
    (89, 14, 43, CURRENT_TIMESTAMP),
    (90, 14, 44, CURRENT_TIMESTAMP),
    (91, 14, 45, CURRENT_TIMESTAMP),
    (92, 14, 46, CURRENT_TIMESTAMP),
    (93, 14, 47, CURRENT_TIMESTAMP),
    (94, 14, 48, CURRENT_TIMESTAMP),
    (95, 14, 49, CURRENT_TIMESTAMP),
    (96, 14, 50, CURRENT_TIMESTAMP),
    (97, 14, 51, CURRENT_TIMESTAMP),
    (98, 14, 53, CURRENT_TIMESTAMP),
    (99, 14, 54, CURRENT_TIMESTAMP),
    (100, 14, 55, CURRENT_TIMESTAMP),
    (101, 14, 56, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    created_at = VALUES(created_at);

CREATE TABLE IF NOT EXISTS sms_audit_plan (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'Primary key',
    plan_no VARCHAR(64) NOT NULL COMMENT 'Audit plan no',
    plan_title VARCHAR(255) NOT NULL COMMENT 'Audit plan title',
    plan_type VARCHAR(32) NOT NULL COMMENT 'YEARLY QUARTERLY SPECIAL TEMPORARY',
    plan_status VARCHAR(32) NOT NULL COMMENT 'DRAFT RELEASED IN_PROGRESS COMPLETED VOIDED',
    template_no VARCHAR(64) NULL COMMENT 'Bound template no',
    company_code VARCHAR(64) NOT NULL COMMENT 'Company code',
    department_code VARCHAR(64) NULL COMMENT 'Department code',
    office_code VARCHAR(64) NULL COMMENT 'Office code',
    owner_user_id BIGINT NULL COMMENT 'Owner user id',
    description TEXT NULL COMMENT 'Plan description',
    deleted_flag TINYINT NOT NULL DEFAULT 0 COMMENT 'Deleted flag',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Created at',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Updated at',
    UNIQUE KEY uk_sms_audit_plan_plan_no (plan_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Audit plan';

CREATE TABLE IF NOT EXISTS sms_audit_template (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'Primary key',
    template_no VARCHAR(64) NOT NULL COMMENT 'Audit template no',
    template_name VARCHAR(255) NOT NULL COMMENT 'Template name',
    template_type VARCHAR(32) NOT NULL COMMENT 'Template type',
    applicable_scope VARCHAR(255) NULL COMMENT 'Applicable scope',
    template_status VARCHAR(32) NOT NULL COMMENT 'ACTIVE DISABLED',
    description TEXT NULL COMMENT 'Template description',
    deleted_flag TINYINT NOT NULL DEFAULT 0 COMMENT 'Deleted flag',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Created at',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Updated at',
    UNIQUE KEY uk_sms_audit_template_template_no (template_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Audit template';

CREATE TABLE IF NOT EXISTS sms_audit_template_item (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'Primary key',
    template_id BIGINT NOT NULL COMMENT 'Template id',
    item_no VARCHAR(64) NOT NULL COMMENT 'Template item no',
    item_title VARCHAR(255) NOT NULL COMMENT 'Template item title',
    item_requirement TEXT NULL COMMENT 'Template item requirement',
    sort_no INT NOT NULL DEFAULT 0 COMMENT 'Sort no',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Created at',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Updated at'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Audit template item';

CREATE TABLE IF NOT EXISTS sms_audit_execution (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'Primary key',
    execution_no VARCHAR(64) NOT NULL COMMENT 'Audit execution no',
    plan_id BIGINT NOT NULL COMMENT 'Audit plan id',
    template_id BIGINT NOT NULL COMMENT 'Template id',
    execution_title VARCHAR(255) NOT NULL COMMENT 'Execution title',
    execution_status VARCHAR(32) NOT NULL COMMENT 'NOT_STARTED IN_PROGRESS FINISHED',
    started_by BIGINT NULL COMMENT 'Started by user id',
    started_at DATETIME NULL COMMENT 'Started at',
    completed_at DATETIME NULL COMMENT 'Completed at',
    deleted_flag TINYINT NOT NULL DEFAULT 0 COMMENT 'Deleted flag',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Created at',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Updated at',
    UNIQUE KEY uk_sms_audit_execution_execution_no (execution_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Audit execution';

CREATE TABLE IF NOT EXISTS sms_audit_execution_item (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'Primary key',
    execution_id BIGINT NOT NULL COMMENT 'Execution id',
    template_item_id BIGINT NULL COMMENT 'Template item id',
    item_no VARCHAR(64) NOT NULL COMMENT 'Execution item no',
    item_title VARCHAR(255) NOT NULL COMMENT 'Execution item title',
    item_requirement TEXT NULL COMMENT 'Execution item requirement',
    check_result VARCHAR(32) NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING CONFORMING NON_CONFORMING OBSERVATION SUGGESTION',
    remark TEXT NULL COMMENT 'Execution remark',
    evidence_key VARCHAR(255) NULL COMMENT 'Evidence key',
    finding_created_flag TINYINT NOT NULL DEFAULT 0 COMMENT 'Whether finding created',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Created at',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Updated at'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Audit execution item';

CREATE TABLE IF NOT EXISTS sms_audit_finding (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'Primary key',
    finding_no VARCHAR(64) NOT NULL COMMENT 'Audit finding no',
    execution_id BIGINT NOT NULL COMMENT 'Execution id',
    execution_item_id BIGINT NOT NULL COMMENT 'Execution item id',
    plan_no VARCHAR(64) NOT NULL COMMENT 'Plan no',
    finding_title VARCHAR(255) NOT NULL COMMENT 'Finding title',
    finding_level VARCHAR(32) NOT NULL COMMENT 'SERIOUS GENERAL OBSERVATION SUGGESTION',
    finding_status VARCHAR(32) NOT NULL COMMENT 'OPEN ACTION_PENDING ACTION_IN_PROGRESS RECHECK_PENDING CLOSED VOIDED',
    department_code VARCHAR(64) NULL COMMENT 'Department code',
    office_code VARCHAR(64) NULL COMMENT 'Office code',
    responsible_user_id BIGINT NULL COMMENT 'Responsible user id',
    manager_user_id BIGINT NULL COMMENT 'Manager user id',
    description TEXT NULL COMMENT 'Finding description',
    rectification_task_no VARCHAR(64) NULL COMMENT 'Linked rectification task no',
    rectification_status VARCHAR(32) NULL COMMENT 'Linked rectification status',
    last_recheck_result VARCHAR(32) NULL COMMENT 'Last recheck result',
    deleted_flag TINYINT NOT NULL DEFAULT 0 COMMENT 'Deleted flag',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Created at',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Updated at',
    UNIQUE KEY uk_sms_audit_finding_finding_no (finding_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Audit finding';

CREATE TABLE IF NOT EXISTS sms_audit_recheck (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'Primary key',
    recheck_no VARCHAR(64) NOT NULL COMMENT 'Audit recheck no',
    finding_id BIGINT NOT NULL COMMENT 'Finding id',
    recheck_result VARCHAR(32) NOT NULL COMMENT 'PASSED REJECTED',
    recheck_comment TEXT NULL COMMENT 'Recheck comment',
    reopened_task_no VARCHAR(64) NULL COMMENT 'Reopened rectification task no',
    checked_by BIGINT NOT NULL COMMENT 'Checked by user id',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Created at',
    UNIQUE KEY uk_sms_audit_recheck_recheck_no (recheck_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Audit recheck';

INSERT INTO sys_user_role (id, user_id, role_id, created_at)
VALUES
    (14, 10001, 15, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    created_at = VALUES(created_at);

INSERT INTO sys_menu (id, parent_id, menu_code, menu_name, menu_type, route_path, component_name, icon_name, permission_code, sort_no, status, created_at, updated_at)
VALUES
    (71, NULL, 'AUDIT_MANAGEMENT', '审核监督', 'CATALOG', NULL, NULL, 'ClipboardCheck', NULL, 7, 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (72, 71, 'AUDIT_PLANS', '审核计划', 'MENU', '/audit/plans', 'AuditPlansPage', 'ClipboardCheck', 'sms:audit-plan:view', 1, 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (73, 71, 'AUDIT_TEMPLATES', '检查模板', 'MENU', '/audit/templates', 'AuditTemplatesPage', 'FileEdit', 'sms:audit-template:view', 2, 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (74, 71, 'AUDIT_EXECUTIONS', '现场检查', 'MENU', '/audit/executions', 'AuditExecutionsPage', 'ListChecks', 'sms:audit-execution:view', 3, 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (75, 71, 'AUDIT_RECHECKS', '问题复核', 'MENU', '/audit/rechecks', 'AuditRechecksPage', 'ClipboardCheck', 'sms:audit-finding:view', 4, 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    menu_name = VALUES(menu_name),
    route_path = VALUES(route_path),
    component_name = VALUES(component_name),
    permission_code = VALUES(permission_code),
    sort_no = VALUES(sort_no),
    status = VALUES(status);

INSERT INTO sys_permission (id, permission_code, permission_name, module_code, action_code, permission_type, status, created_at, updated_at)
VALUES
    (57, 'sms:audit-plan:view', '查看审核计划', 'audit-plan', 'view', 'PAGE', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (58, 'sms:audit-plan:edit', '维护审核计划', 'audit-plan', 'edit', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (59, 'sms:audit-template:view', '查看检查模板', 'audit-template', 'view', 'PAGE', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (60, 'sms:audit-template:edit', '维护检查模板', 'audit-template', 'edit', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (61, 'sms:audit-execution:view', '查看现场检查', 'audit-execution', 'view', 'PAGE', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (62, 'sms:audit-execution:edit', '维护现场检查', 'audit-execution', 'edit', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (63, 'sms:audit-finding:view', '查看审核问题', 'audit-finding', 'view', 'PAGE', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (64, 'sms:audit-finding:rectification', '下发审核问题整改', 'audit-finding', 'rectification', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (65, 'sms:audit-finding:recheck', '执行审核问题复核', 'audit-finding', 'recheck', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    permission_name = VALUES(permission_name),
    module_code = VALUES(module_code),
    action_code = VALUES(action_code),
    permission_type = VALUES(permission_type),
    status = VALUES(status);

INSERT IGNORE INTO sys_role_permission (id, role_id, permission_id, created_at)
VALUES
    (102, 1, 57, CURRENT_TIMESTAMP),
    (103, 1, 58, CURRENT_TIMESTAMP),
    (104, 1, 59, CURRENT_TIMESTAMP),
    (105, 1, 60, CURRENT_TIMESTAMP),
    (106, 1, 61, CURRENT_TIMESTAMP),
    (107, 1, 62, CURRENT_TIMESTAMP),
    (108, 1, 63, CURRENT_TIMESTAMP),
    (109, 1, 64, CURRENT_TIMESTAMP),
    (110, 1, 65, CURRENT_TIMESTAMP),
    (111, 15, 57, CURRENT_TIMESTAMP),
    (112, 15, 58, CURRENT_TIMESTAMP),
    (113, 15, 59, CURRENT_TIMESTAMP),
    (114, 15, 60, CURRENT_TIMESTAMP),
    (115, 15, 61, CURRENT_TIMESTAMP),
    (116, 15, 62, CURRENT_TIMESTAMP),
    (117, 15, 63, CURRENT_TIMESTAMP),
    (118, 15, 64, CURRENT_TIMESTAMP),
    (119, 15, 65, CURRENT_TIMESTAMP);

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_event_case' AND column_name = 'current_node'
        ),
        'SELECT 1',
        'ALTER TABLE sms_event_case ADD COLUMN current_node VARCHAR(64) NULL COMMENT ''Current workflow node'' AFTER event_status'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_event_case' AND column_name = 'current_assignee_id'
        ),
        'SELECT 1',
        'ALTER TABLE sms_event_case ADD COLUMN current_assignee_id BIGINT NULL COMMENT ''Current assignee user id'' AFTER current_node'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_event_case' AND column_name = 'verification_assignee_id'
        ),
        'SELECT 1',
        'ALTER TABLE sms_event_case ADD COLUMN verification_assignee_id BIGINT NULL COMMENT ''Verification assignee user id'' AFTER current_assignee_id'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_event_case' AND column_name = 'flow_instance_no'
        ),
        'SELECT 1',
        'ALTER TABLE sms_event_case ADD COLUMN flow_instance_no VARCHAR(64) NULL COMMENT ''Workflow instance number'' AFTER verification_assignee_id'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_event_case' AND column_name = 'next_flow_type'
        ),
        'SELECT 1',
        'ALTER TABLE sms_event_case ADD COLUMN next_flow_type VARCHAR(64) NULL COMMENT ''Next flow type'' AFTER flow_instance_no'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_feedback_item' AND column_name = 'editor_user_id'
        ),
        'SELECT 1',
        'ALTER TABLE sms_feedback_item ADD COLUMN editor_user_id BIGINT NULL COMMENT ''Editor user id'' AFTER feedback_status'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_feedback_item' AND column_name = 'publisher_user_id'
        ),
        'SELECT 1',
        'ALTER TABLE sms_feedback_item ADD COLUMN publisher_user_id BIGINT NULL COMMENT ''Publisher user id'' AFTER review_comment'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_feedback_item' AND column_name = 'target_type'
        ),
        'SELECT 1',
        'ALTER TABLE sms_feedback_item ADD COLUMN target_type VARCHAR(64) NULL COMMENT ''Feedback target type'' AFTER published_at'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_feedback_item' AND column_name = 'target_no'
        ),
        'SELECT 1',
        'ALTER TABLE sms_feedback_item ADD COLUMN target_no VARCHAR(64) NULL COMMENT ''Feedback target number'' AFTER target_type'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_feedback_item' AND column_name = 'next_flow_type'
        ),
        'SELECT 1',
        'ALTER TABLE sms_feedback_item ADD COLUMN next_flow_type VARCHAR(64) NULL COMMENT ''Next flow type'' AFTER target_no'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_feedback_item' AND column_name = 'flow_instance_no'
        ),
        'SELECT 1',
        'ALTER TABLE sms_feedback_item ADD COLUMN flow_instance_no VARCHAR(64) NULL COMMENT ''Workflow instance number'' AFTER next_flow_type'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_feedback_item' AND column_name = 'review_submitted_at'
        ),
        'SELECT 1',
        'ALTER TABLE sms_feedback_item ADD COLUMN review_submitted_at DATETIME NULL COMMENT ''Review submitted at'' AFTER reviewer_user_id'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_feedback_item' AND column_name = 'archived_at'
        ),
        'SELECT 1',
        'ALTER TABLE sms_feedback_item ADD COLUMN archived_at DATETIME NULL COMMENT ''Archived at'' AFTER flow_instance_no'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.statistics
            WHERE table_schema = DATABASE() AND table_name = 'sms_feedback_item' AND index_name = 'uk_sms_feedback_item_event_id'
        ),
        'SELECT 1',
        'ALTER TABLE sms_feedback_item ADD UNIQUE KEY uk_sms_feedback_item_event_id (event_id)'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
-- 2026-05-28: safety system owner, issue list, and hazard source matrix fields.
SET @ddl := (
    SELECT IF(COUNT(*) = 0,
        'ALTER TABLE sms_rectification_task ADD COLUMN safety_system_owner_id BIGINT NULL AFTER safety_auditor_id',
        'SELECT 1')
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'sms_rectification_task'
      AND column_name = 'safety_system_owner_id'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

CREATE TABLE IF NOT EXISTS sms_rectification_issue (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    issue_no VARCHAR(64) NOT NULL UNIQUE,
    issue_title VARCHAR(255) NOT NULL,
    issue_description TEXT NULL,
    source_type VARCHAR(64) NOT NULL,
    source_no VARCHAR(64) NULL,
    rectification_task_no VARCHAR(64) NULL,
    issue_status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    responsible_org_id BIGINT NULL,
    created_by BIGINT NULL,
    deleted_flag INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_sms_rectification_issue_source (source_type, source_no, deleted_flag),
    KEY idx_sms_rectification_issue_task (rectification_task_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO sys_user (username, display_name, employee_no, mobile, email, org_id, post_name, password_hash, user_source, status, deleted_flag, created_at, updated_at)
VALUES ('safety.owner', '安全系统负责人', NULL, '13800000009', 'safety.owner@sms.local', COALESCE((SELECT id FROM sys_org WHERE org_code = 'CARGO-AIR' LIMIT 1), 1), '安全系统负责人', 'N/A', 'LOCAL', 'A', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    display_name = VALUES(display_name),
    mobile = VALUES(mobile),
    email = VALUES(email),
    org_id = VALUES(org_id),
    post_name = VALUES(post_name),
    status = VALUES(status),
    deleted_flag = VALUES(deleted_flag),
    updated_at = VALUES(updated_at);

INSERT INTO sys_role (role_code, role_name, role_category, role_scope, status, created_at, updated_at)
VALUES ('SAFETY_SYSTEM_OWNER', '安全系统负责人', 'BUSINESS', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    role_name = VALUES(role_name),
    role_category = VALUES(role_category),
    role_scope = VALUES(role_scope),
    status = VALUES(status),
    updated_at = VALUES(updated_at);

INSERT INTO sys_permission (permission_code, permission_name, module_code, action_code, permission_type, status, created_at, updated_at)
VALUES
    ('sms:rectification-issue:view', '查看问题清单', 'rectification-issue', 'view', 'PAGE', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:rectification-issue:edit', '维护问题清单', 'rectification-issue', 'edit', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    permission_name = VALUES(permission_name),
    module_code = VALUES(module_code),
    action_code = VALUES(action_code),
    permission_type = VALUES(permission_type),
    status = VALUES(status),
    updated_at = VALUES(updated_at);

INSERT IGNORE INTO sys_user_role (user_id, role_id, created_at)
SELECT user_row.id, role_row.id, CURRENT_TIMESTAMP
FROM sys_user user_row
JOIN sys_role role_row ON role_row.role_code = 'SAFETY_SYSTEM_OWNER'
WHERE user_row.username = 'safety.owner';

INSERT IGNORE INTO sys_role_permission (role_id, permission_id, created_at)
SELECT role_row.id, permission_row.id, CURRENT_TIMESTAMP
FROM sys_role role_row
JOIN sys_permission permission_row ON permission_row.permission_code IN (
    'sms:workbench:view',
    'sms:todo:view',
    'sms:safety-verification:view',
    'sms:rectification-task:view',
    'sms:rectification-task:detail',
    'sms:rectification:system-owner-close-approve',
    'sms:rectification-issue:view',
    'sms:rectification-issue:edit'
)
WHERE role_row.role_code = 'SAFETY_SYSTEM_OWNER';

INSERT IGNORE INTO sys_role_permission (role_id, permission_id, created_at)
SELECT role_row.id, permission_row.id, CURRENT_TIMESTAMP
FROM sys_role role_row
JOIN sys_permission permission_row ON permission_row.permission_code = 'sms:rectification:office-leader-final-approve'
WHERE role_row.role_code = 'SAFETY_OFFICE_LEADER';

SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sms_hazard_source ADD COLUMN hazard_description TEXT NULL AFTER hazard_scene', 'SELECT 1') FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'sms_hazard_source' AND column_name = 'hazard_description');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sms_hazard_source ADD COLUMN discovery_date DATETIME NULL AFTER hazard_description', 'SELECT 1') FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'sms_hazard_source' AND column_name = 'discovery_date');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sms_hazard_source ADD COLUMN possible_consequences TEXT NULL AFTER discovery_date', 'SELECT 1') FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'sms_hazard_source' AND column_name = 'possible_consequences');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sms_hazard_source ADD COLUMN pre_probability INT NULL AFTER possible_consequences', 'SELECT 1') FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'sms_hazard_source' AND column_name = 'pre_probability');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sms_hazard_source ADD COLUMN pre_severity INT NULL AFTER pre_probability', 'SELECT 1') FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'sms_hazard_source' AND column_name = 'pre_severity');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sms_hazard_source ADD COLUMN pre_risk_score INT NULL AFTER pre_severity', 'SELECT 1') FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'sms_hazard_source' AND column_name = 'pre_risk_score');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sms_hazard_source ADD COLUMN pre_risk_level VARCHAR(16) NULL AFTER pre_risk_score', 'SELECT 1') FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'sms_hazard_source' AND column_name = 'pre_risk_level');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sms_hazard_source ADD COLUMN control_measures TEXT NULL AFTER pre_risk_level', 'SELECT 1') FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'sms_hazard_source' AND column_name = 'control_measures');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sms_hazard_source ADD COLUMN post_probability INT NULL AFTER control_measures', 'SELECT 1') FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'sms_hazard_source' AND column_name = 'post_probability');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sms_hazard_source ADD COLUMN post_severity INT NULL AFTER post_probability', 'SELECT 1') FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'sms_hazard_source' AND column_name = 'post_severity');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sms_hazard_source ADD COLUMN post_risk_score INT NULL AFTER post_severity', 'SELECT 1') FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'sms_hazard_source' AND column_name = 'post_risk_score');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sms_hazard_source ADD COLUMN post_risk_level VARCHAR(16) NULL AFTER post_risk_score', 'SELECT 1') FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'sms_hazard_source' AND column_name = 'post_risk_level');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sms_hazard_source ADD COLUMN completion_date DATETIME NULL AFTER post_risk_level', 'SELECT 1') FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'sms_hazard_source' AND column_name = 'completion_date');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sms_hazard_source ADD COLUMN source VARCHAR(128) NULL AFTER completion_date', 'SELECT 1') FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'sms_hazard_source' AND column_name = 'source');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sms_hazard_source ADD COLUMN responsible_system VARCHAR(128) NULL AFTER source', 'SELECT 1') FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'sms_hazard_source' AND column_name = 'responsible_system');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sms_hazard_source ADD COLUMN next_review DATETIME NULL AFTER responsible_system', 'SELECT 1') FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'sms_hazard_source' AND column_name = 'next_review');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sms_hazard_source ADD COLUMN implementation_status VARCHAR(64) NULL AFTER next_review', 'SELECT 1') FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'sms_hazard_source' AND column_name = 'implementation_status');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sms_hazard_source ADD COLUMN responsible_person VARCHAR(128) NULL AFTER implementation_status', 'SELECT 1') FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'sms_hazard_source' AND column_name = 'responsible_person');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;

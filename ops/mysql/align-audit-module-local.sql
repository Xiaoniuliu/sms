USE sms;

CREATE TABLE IF NOT EXISTS sms_audit_plan (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    plan_no VARCHAR(64) NOT NULL UNIQUE,
    plan_title VARCHAR(255) NOT NULL,
    plan_type VARCHAR(32) NOT NULL,
    plan_status VARCHAR(32) NOT NULL,
    template_no VARCHAR(64),
    company_code VARCHAR(64) NOT NULL,
    department_code VARCHAR(64),
    office_code VARCHAR(64),
    owner_user_id BIGINT,
    description TEXT,
    deleted_flag INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sms_audit_template (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    template_no VARCHAR(64) NOT NULL UNIQUE,
    template_name VARCHAR(255) NOT NULL,
    template_type VARCHAR(32) NOT NULL,
    applicable_scope VARCHAR(255),
    template_status VARCHAR(32) NOT NULL,
    description TEXT,
    deleted_flag INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sms_audit_template_item (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    template_id BIGINT NOT NULL,
    item_no VARCHAR(64) NOT NULL,
    item_title VARCHAR(255) NOT NULL,
    item_requirement TEXT,
    sort_no INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sms_audit_execution (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    execution_no VARCHAR(64) NOT NULL UNIQUE,
    plan_id BIGINT NOT NULL,
    template_id BIGINT NOT NULL,
    execution_title VARCHAR(255) NOT NULL,
    execution_status VARCHAR(32) NOT NULL,
    started_by BIGINT,
    started_at DATETIME,
    completed_at DATETIME,
    deleted_flag INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sms_audit_execution_item (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    execution_id BIGINT NOT NULL,
    template_item_id BIGINT,
    item_no VARCHAR(64) NOT NULL,
    item_title VARCHAR(255) NOT NULL,
    item_requirement TEXT,
    check_result VARCHAR(32) NOT NULL,
    remark TEXT,
    evidence_key VARCHAR(255),
    finding_created_flag INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sms_audit_finding (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    finding_no VARCHAR(64) NOT NULL UNIQUE,
    execution_id BIGINT NOT NULL,
    execution_item_id BIGINT NOT NULL,
    plan_no VARCHAR(64) NOT NULL,
    finding_title VARCHAR(255) NOT NULL,
    finding_level VARCHAR(32) NOT NULL,
    finding_status VARCHAR(32) NOT NULL,
    department_code VARCHAR(64),
    office_code VARCHAR(64),
    responsible_user_id BIGINT,
    manager_user_id BIGINT,
    description TEXT,
    rectification_task_no VARCHAR(64),
    rectification_status VARCHAR(32),
    last_recheck_result VARCHAR(32),
    deleted_flag INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sms_audit_recheck (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    recheck_no VARCHAR(64) NOT NULL UNIQUE,
    finding_id BIGINT NOT NULL,
    recheck_result VARCHAR(32) NOT NULL,
    recheck_comment TEXT,
    reopened_task_no VARCHAR(64),
    checked_by BIGINT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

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

INSERT INTO sys_role (id, role_code, role_name, role_category, role_scope, status, created_at, updated_at)
VALUES
    (15, 'AUDIT_MANAGER', '审核管理员', 'BUSINESS', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    role_name = VALUES(role_name),
    role_category = VALUES(role_category),
    role_scope = VALUES(role_scope),
    status = VALUES(status);

INSERT INTO sys_user_role (id, user_id, role_id, created_at)
VALUES
    (1009, 10001, 15, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    created_at = VALUES(created_at);

INSERT INTO sys_role_permission (id, role_id, permission_id, created_at)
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
    (119, 15, 65, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    created_at = VALUES(created_at);

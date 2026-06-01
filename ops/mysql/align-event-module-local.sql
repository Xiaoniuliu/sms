SET NAMES utf8mb4;

USE sms;

CREATE TABLE IF NOT EXISTS sms_event_case (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    event_no VARCHAR(64) NOT NULL UNIQUE,
    event_title VARCHAR(255) NOT NULL,
    event_level VARCHAR(32) NOT NULL,
    event_status VARCHAR(32) NOT NULL,
    current_node VARCHAR(64),
    current_assignee_id BIGINT,
    verification_assignee_id BIGINT,
    flow_instance_no VARCHAR(64),
    next_flow_type VARCHAR(64),
    source_report_no VARCHAR(64),
    company_code VARCHAR(64) NOT NULL,
    department_code VARCHAR(64),
    office_code VARCHAR(64),
    event_category VARCHAR(128),
    description TEXT,
    triage_comment TEXT,
    team_leader_user_id BIGINT,
    feedback_no VARCHAR(64),
    created_by BIGINT,
    deleted_flag INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sms_event_team_member (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    member_no VARCHAR(64) NOT NULL UNIQUE,
    event_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    member_role VARCHAR(32) NOT NULL,
    added_by BIGINT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sms_event_evidence (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    evidence_no VARCHAR(64) NOT NULL UNIQUE,
    event_id BIGINT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_key VARCHAR(255) NOT NULL,
    description TEXT,
    uploaded_by BIGINT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sms_event_timeline (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    timeline_no VARCHAR(64) NOT NULL UNIQUE,
    event_id BIGINT NOT NULL,
    timeline_stage VARCHAR(64) NOT NULL,
    timeline_description TEXT NOT NULL,
    recorded_by BIGINT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sms_event_cause (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    cause_no VARCHAR(64) NOT NULL UNIQUE,
    event_id BIGINT NOT NULL,
    cause_category VARCHAR(64) NOT NULL,
    cause_description TEXT NOT NULL,
    corrective_proposal TEXT,
    recorded_by BIGINT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sms_event_report (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    report_no VARCHAR(64) NOT NULL UNIQUE,
    event_id BIGINT NOT NULL,
    report_status VARCHAR(32) NOT NULL,
    report_summary TEXT NOT NULL,
    analysis_conclusion TEXT,
    action_recommendation TEXT,
    submitted_by BIGINT,
    approved_by BIGINT,
    approval_comment TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sms_event_action (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    action_no VARCHAR(64) NOT NULL UNIQUE,
    event_id BIGINT NOT NULL,
    action_title VARCHAR(255) NOT NULL,
    action_description TEXT,
    responsible_user_id BIGINT NOT NULL,
    manager_user_id BIGINT NOT NULL,
    verification_assignee_id BIGINT,
    rectification_task_no VARCHAR(64),
    action_status VARCHAR(32) NOT NULL,
    due_date DATETIME,
    created_by BIGINT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sms_feedback_item (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    feedback_no VARCHAR(64) NOT NULL UNIQUE,
    source_event_no VARCHAR(64) NOT NULL,
    event_id BIGINT,
    feedback_title VARCHAR(255) NOT NULL,
    feedback_content TEXT NOT NULL,
    feedback_status VARCHAR(32) NOT NULL,
    editor_user_id BIGINT,
    reviewer_user_id BIGINT,
    review_submitted_at DATETIME,
    review_comment TEXT,
    publisher_user_id BIGINT,
    published_by BIGINT,
    publish_comment TEXT,
    published_at DATETIME,
    target_type VARCHAR(64),
    target_no VARCHAR(64),
    next_flow_type VARCHAR(64),
    flow_instance_no VARCHAR(64),
    archived_at DATETIME,
    archive_comment TEXT,
    deleted_flag INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET @sql = (
    SELECT IF(
        EXISTS(
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = DATABASE() AND table_name = 'sms_event_case' AND column_name = 'current_node'
        ),
        'SELECT 1',
        'ALTER TABLE sms_event_case ADD COLUMN current_node VARCHAR(64) NULL AFTER event_status'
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
        'ALTER TABLE sms_event_case ADD COLUMN current_assignee_id BIGINT NULL AFTER current_node'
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
        'ALTER TABLE sms_event_case ADD COLUMN verification_assignee_id BIGINT NULL AFTER current_assignee_id'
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
        'ALTER TABLE sms_event_case ADD COLUMN flow_instance_no VARCHAR(64) NULL AFTER verification_assignee_id'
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
        'ALTER TABLE sms_event_case ADD COLUMN next_flow_type VARCHAR(64) NULL AFTER flow_instance_no'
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
        'ALTER TABLE sms_feedback_item ADD COLUMN editor_user_id BIGINT NULL AFTER feedback_status'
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
        'ALTER TABLE sms_feedback_item ADD COLUMN review_submitted_at DATETIME NULL AFTER reviewer_user_id'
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
        'ALTER TABLE sms_feedback_item ADD COLUMN publisher_user_id BIGINT NULL AFTER review_comment'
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
        'ALTER TABLE sms_feedback_item ADD COLUMN target_type VARCHAR(64) NULL AFTER published_at'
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
        'ALTER TABLE sms_feedback_item ADD COLUMN target_no VARCHAR(64) NULL AFTER target_type'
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
        'ALTER TABLE sms_feedback_item ADD COLUMN next_flow_type VARCHAR(64) NULL AFTER target_no'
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
        'ALTER TABLE sms_feedback_item ADD COLUMN flow_instance_no VARCHAR(64) NULL AFTER next_flow_type'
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
        'ALTER TABLE sms_feedback_item ADD COLUMN archived_at DATETIME NULL AFTER flow_instance_no'
    )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

INSERT INTO sys_role (id, role_code, role_name, role_category, role_scope, status, created_at, updated_at)
VALUES
    (16, 'EVENT_MANAGER', '事件管理岗', 'BUSINESS', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    role_name = VALUES(role_name),
    role_category = VALUES(role_category),
    role_scope = VALUES(role_scope),
    status = VALUES(status);

INSERT INTO sys_user_role (id, user_id, role_id, created_at)
VALUES
    (1010, 10001, 16, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    created_at = VALUES(created_at);

INSERT INTO sys_menu (id, parent_id, menu_code, menu_name, menu_type, route_path, component_name, icon_name, permission_code, sort_no, status, created_at, updated_at)
VALUES
    (81, NULL, 'EVENT_MANAGEMENT', '事件调查', 'CATALOG', NULL, NULL, 'Siren', NULL, 8, 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (82, 81, 'EVENT_REGISTER', '事件登记', 'MENU', '/events/register', 'EventRegisterPage', 'Siren', 'sms:event-case:view', 1, 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (83, 81, 'EVENT_INVESTIGATIONS', '调查台账', 'MENU', '/events/investigations', 'EventInvestigationsPage', 'NotebookPen', 'sms:event-case:view', 2, 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (84, 81, 'EVENT_FEEDBACKS', '经验反馈', 'MENU', '/events/feedbacks', 'FeedbacksPage', 'MessagesSquare', 'sms:feedback:view', 3, 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    menu_name = VALUES(menu_name),
    route_path = VALUES(route_path),
    component_name = VALUES(component_name),
    permission_code = VALUES(permission_code),
    sort_no = VALUES(sort_no),
    status = VALUES(status);

INSERT INTO sys_permission (id, permission_code, permission_name, module_code, action_code, permission_type, status, created_at, updated_at)
VALUES
    (66, 'sms:event-case:view', '查看事件登记与调查台账', 'event-case', 'view', 'PAGE', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (67, 'sms:event-case:edit', '登记与分级事件', 'event-case', 'edit', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (68, 'sms:event-team:edit', '维护调查团队与证据', 'event-team', 'edit', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (69, 'sms:event-cause:edit', '维护原因分析', 'event-cause', 'edit', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (70, 'sms:event-report:edit', '提交调查报告', 'event-report', 'edit', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (71, 'sms:event-report:approve', '审批调查报告', 'event-report', 'approve', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (72, 'sms:event-action:edit', '生成调查措施', 'event-action', 'edit', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (73, 'sms:feedback:view', '查看经验反馈', 'feedback', 'view', 'PAGE', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (74, 'sms:feedback:review', '审核经验反馈', 'feedback', 'review', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (75, 'sms:feedback:publish', '发布与归档经验反馈', 'feedback', 'publish', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    permission_name = VALUES(permission_name),
    module_code = VALUES(module_code),
    action_code = VALUES(action_code),
    permission_type = VALUES(permission_type),
    status = VALUES(status);

INSERT INTO sys_role_permission (id, role_id, permission_id, created_at)
VALUES
    (120, 1, 66, CURRENT_TIMESTAMP),
    (121, 1, 67, CURRENT_TIMESTAMP),
    (122, 1, 68, CURRENT_TIMESTAMP),
    (123, 1, 69, CURRENT_TIMESTAMP),
    (124, 1, 70, CURRENT_TIMESTAMP),
    (125, 1, 71, CURRENT_TIMESTAMP),
    (126, 1, 72, CURRENT_TIMESTAMP),
    (127, 1, 73, CURRENT_TIMESTAMP),
    (128, 1, 74, CURRENT_TIMESTAMP),
    (129, 1, 75, CURRENT_TIMESTAMP),
    (130, 16, 66, CURRENT_TIMESTAMP),
    (131, 16, 67, CURRENT_TIMESTAMP),
    (132, 16, 68, CURRENT_TIMESTAMP),
    (133, 16, 69, CURRENT_TIMESTAMP),
    (134, 16, 70, CURRENT_TIMESTAMP),
    (135, 16, 71, CURRENT_TIMESTAMP),
    (136, 16, 72, CURRENT_TIMESTAMP),
    (137, 16, 73, CURRENT_TIMESTAMP),
    (138, 16, 74, CURRENT_TIMESTAMP),
    (139, 16, 75, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    created_at = VALUES(created_at);

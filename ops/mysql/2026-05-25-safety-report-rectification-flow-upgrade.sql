-- SMS safety report dispatch and reusable rectification flow upgrade.
-- Idempotent patch for real MySQL profile. Run only after backing up the database.
--
-- Suggested execution:
--   mysql --default-character-set=utf8mb4 -h 127.0.0.1 -P 3306 -u sms -p sms < ops/mysql/2026-05-25-safety-report-rectification-flow-upgrade.sql
--
-- Suggested verification queries:
--   SELECT username, display_name, post_name FROM sys_user WHERE username IN ('sms.admin','cargo.contact','cargo.supervisor','cargo.officelead','cargo.manager','safety.officelead','safety.contact','safety.auditor','safety.owner');
--   SELECT role_code, role_name FROM sys_role WHERE role_code IN ('REPORTER','SAFETY_ADMIN','DEPARTMENT_CONTACT','RECTIFICATION_OWNER','OFFICE_LEADER','DEPARTMENT_MANAGER','SAFETY_OFFICE_LEADER','SAFETY_SYSTEM_CONTACT','SAFETY_AUDITOR','SAFETY_SYSTEM_OWNER');
--   SELECT permission_code FROM sys_permission WHERE permission_code LIKE 'sms:rectification:%' OR permission_code LIKE 'sms:report-center:%' ORDER BY permission_code;
--   SELECT item_code, item_name FROM sys_dict_item WHERE dict_type_code IN ('report-status','rectification-status') ORDER BY dict_type_code, sort_no;

ALTER TABLE sms_report MODIFY COLUMN report_status VARCHAR(64) NOT NULL;
ALTER TABLE sms_report_disposal MODIFY COLUMN from_status VARCHAR(64) NULL;
ALTER TABLE sms_report_disposal MODIFY COLUMN to_status VARCHAR(64) NULL;
ALTER TABLE sms_rectification_task MODIFY COLUMN task_status VARCHAR(64) NOT NULL;
ALTER TABLE sms_rectification_feedback MODIFY COLUMN from_status VARCHAR(64) NULL;
ALTER TABLE sms_rectification_feedback MODIFY COLUMN to_status VARCHAR(64) NULL;
ALTER TABLE sms_rectification_verify MODIFY COLUMN from_status VARCHAR(64) NULL;
ALTER TABLE sms_rectification_verify MODIFY COLUMN to_status VARCHAR(64) NULL;
ALTER TABLE sms_audit_finding MODIFY COLUMN finding_status VARCHAR(64) NOT NULL;
ALTER TABLE sms_audit_finding MODIFY COLUMN rectification_status VARCHAR(64) NULL;
ALTER TABLE sms_event_action MODIFY COLUMN action_status VARCHAR(64) NOT NULL;
ALTER TABLE sms_risk_action MODIFY COLUMN action_status VARCHAR(64) NOT NULL;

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

SET @ddl := (
    SELECT IF(
        COUNT(*) = 0,
        'ALTER TABLE sms_rectification_task ADD COLUMN safety_contact_id BIGINT NULL COMMENT ''Safety system contact user id'' AFTER department_approver_id',
        'SELECT 1'
    )
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'sms_rectification_task'
      AND column_name = 'safety_contact_id'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @ddl := (
    SELECT IF(
        COUNT(*) = 0,
        'ALTER TABLE sms_rectification_task ADD COLUMN safety_system_owner_id BIGINT NULL COMMENT ''Safety system owner user id'' AFTER safety_auditor_id',
        'SELECT 1'
    )
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'sms_rectification_task'
      AND column_name = 'safety_system_owner_id'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

CREATE TABLE IF NOT EXISTS sms_rectification_issue (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'Primary key',
    issue_no VARCHAR(64) NOT NULL COMMENT 'Issue number',
    issue_title VARCHAR(255) NOT NULL COMMENT 'Issue title',
    issue_description TEXT NULL COMMENT 'Issue description',
    source_type VARCHAR(64) NOT NULL COMMENT 'Source module type',
    source_no VARCHAR(64) NULL COMMENT 'Source business number',
    rectification_task_no VARCHAR(64) NULL COMMENT 'Linked rectification task number',
    issue_status VARCHAR(32) NOT NULL DEFAULT 'OPEN' COMMENT 'Issue status',
    responsible_org_id BIGINT NULL COMMENT 'Responsible organization id',
    created_by BIGINT NULL COMMENT 'Creator user id',
    deleted_flag INT NOT NULL DEFAULT 0 COMMENT 'Logical deletion flag',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Created time',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Updated time',
    UNIQUE KEY uk_sms_rectification_issue_no (issue_no),
    KEY idx_sms_rectification_issue_source (source_type, source_no, deleted_flag),
    KEY idx_sms_rectification_issue_task (rectification_task_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Rectification issue list';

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

SET @ddl := (
    SELECT IF(
        COUNT(*) = 0,
        'ALTER TABLE sms_rectification_task ADD COLUMN safety_auditor_id BIGINT NULL COMMENT ''Safety auditor user id'' AFTER safety_contact_id',
        'SELECT 1'
    )
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'sms_rectification_task'
      AND column_name = 'safety_auditor_id'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @ddl := (
    SELECT IF(
        COUNT(*) = 0,
        'ALTER TABLE sms_rectification_task ADD COLUMN cause_analysis TEXT NULL COMMENT ''Cause analysis for rectification plan'' AFTER plan_content',
        'SELECT 1'
    )
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'sms_rectification_task'
      AND column_name = 'cause_analysis'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

UPDATE sys_user
SET display_name = '信息管理员',
    post_name = '信息管理员',
    status = 'A',
    deleted_flag = 0,
    updated_at = CURRENT_TIMESTAMP
WHERE username = 'sms.admin';

UPDATE sys_user
SET display_name = '系统接口人',
    post_name = '系统接口人',
    status = 'A',
    deleted_flag = 0,
    updated_at = CURRENT_TIMESTAMP
WHERE username = 'cargo.contact';

UPDATE sys_user
SET display_name = '普通责任人',
    post_name = '普通责任人',
    status = 'A',
    deleted_flag = 0,
    updated_at = CURRENT_TIMESTAMP
WHERE username = 'cargo.supervisor';

UPDATE sys_user
SET display_name = '处室负责人',
    post_name = '处室负责人',
    status = 'A',
    deleted_flag = 0,
    updated_at = CURRENT_TIMESTAMP
WHERE username = 'cargo.officelead';

UPDATE sys_user
SET display_name = '系统负责人',
    post_name = '系统负责人',
    status = 'A',
    deleted_flag = 0,
    updated_at = CURRENT_TIMESTAMP
WHERE username = 'cargo.manager';

INSERT INTO sys_user (
    username, display_name, employee_no, mobile, email, org_id, post_name,
    password_hash, user_source, status, deleted_flag, created_at, updated_at
)
VALUES
    (
        'safety.officelead',
        '安全处室负责人',
        NULL,
        '13800000006',
        'safety.officelead@sms.local',
        COALESCE((SELECT id FROM sys_org WHERE org_code = 'CARGO-AIR' LIMIT 1), 1),
        '安全处室负责人',
        'N/A',
        'LOCAL',
        'A',
        0,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        'safety.contact',
        '安全系统接口人',
        NULL,
        '13800000007',
        'safety.contact@sms.local',
        COALESCE((SELECT id FROM sys_org WHERE org_code = 'CARGO-AIR' LIMIT 1), 1),
        '安全系统接口人',
        'N/A',
        'LOCAL',
        'A',
        0,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        'safety.auditor',
        '安全审计员',
        NULL,
        '13800000008',
        'safety.auditor@sms.local',
        COALESCE((SELECT id FROM sys_org WHERE org_code = 'CARGO-AIR' LIMIT 1), 1),
        '安全审计员',
        'N/A',
        'LOCAL',
        'A',
        0,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        'safety.owner',
        '安全系统负责人',
        NULL,
        '13800000009',
        'safety.owner@sms.local',
        COALESCE((SELECT id FROM sys_org WHERE org_code = 'CARGO-AIR' LIMIT 1), 1),
        '安全系统负责人',
        'N/A',
        'LOCAL',
        'A',
        0,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    )
ON DUPLICATE KEY UPDATE
    display_name = VALUES(display_name),
    mobile = VALUES(mobile),
    email = VALUES(email),
    org_id = VALUES(org_id),
    post_name = VALUES(post_name),
    password_hash = COALESCE(NULLIF(password_hash, ''), VALUES(password_hash)),
    user_source = VALUES(user_source),
    status = VALUES(status),
    deleted_flag = VALUES(deleted_flag),
    updated_at = VALUES(updated_at);

INSERT INTO sys_role (role_code, role_name, role_category, role_scope, status, created_at, updated_at)
VALUES
    ('REPORTER', '报告提交人', 'BUSINESS', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('SAFETY_ADMIN', '信息管理员', 'BUSINESS', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('DEPARTMENT_CONTACT', '系统接口人', 'BUSINESS', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('RECTIFICATION_OWNER', '普通责任人', 'BUSINESS', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('OFFICE_LEADER', '处室负责人', 'STRUCTURAL', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('DEPARTMENT_MANAGER', '系统负责人', 'BUSINESS', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('SAFETY_OFFICE_LEADER', '安全处室负责人', 'BUSINESS', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('SAFETY_SYSTEM_CONTACT', '安全系统接口人', 'BUSINESS', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('SAFETY_AUDITOR', '安全审计员', 'BUSINESS', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    role_name = VALUES(role_name),
    role_category = VALUES(role_category),
    role_scope = VALUES(role_scope),
    status = VALUES(status),
    updated_at = VALUES(updated_at);

INSERT INTO sys_permission (
    permission_code, permission_name, module_code, action_code, permission_type, status, created_at, updated_at
)
VALUES
    ('sms:report-center:review-initial', '信息报告初审', 'report-center', 'review-initial', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:report-center:start-mandatory', '启动强制报告', 'report-center', 'start-mandatory', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:report-center:start-risk', '启动风险评估', 'report-center', 'start-risk', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:report-center:start-event', '启动事件调查', 'report-center', 'start-event', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:report-center:assign-responsibility', '分派责任部门与接口人', 'report-center', 'assign-responsibility', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:report-center:complete-mandatory-form', '补齐强制报告表单', 'report-center', 'complete-mandatory-form', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:rectification:create-source', '创建整改来源', 'rectification', 'create-source', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:rectification:accept', '接收整改来源', 'rectification', 'accept', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:rectification:internal-dispatch', '内部分派责任人', 'rectification', 'internal-dispatch', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:rectification:submit-plan', '提交整改计划', 'rectification', 'submit-plan', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:rectification:approve-plan', '审批整改计划', 'rectification', 'approve-plan', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:rectification:safety-office-approve-plan', '安全处室负责人审批计划', 'rectification', 'safety-office-approve-plan', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:rectification:submit-result', '提交整改结果', 'rectification', 'submit-result', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:rectification:approve-completion', '审批完工', 'rectification', 'approve-completion', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:rectification:system-judge', '系统接口人判断', 'rectification', 'system-judge', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:rectification:system-owner-approve', '系统负责人审批', 'rectification', 'system-owner-approve', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:rectification:assign-auditor', '分发指派安全审计员', 'rectification', 'assign-auditor', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:rectification:auditor-certify', '安全审计员再认证', 'rectification', 'auditor-certify', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:rectification:office-leader-final-approve', '处室负责人关闭前审批', 'rectification', 'office-leader-final-approve', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('sms:rectification:system-owner-close-approve', '安全系统负责人关闭审批', 'rectification', 'system-owner-close-approve', 'ACTION', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    permission_name = VALUES(permission_name),
    module_code = VALUES(module_code),
    action_code = VALUES(action_code),
    permission_type = VALUES(permission_type),
    status = VALUES(status),
    updated_at = VALUES(updated_at);

INSERT IGNORE INTO sys_user_role (user_id, role_id, created_at)
SELECT user_row.id, role_row.id, CURRENT_TIMESTAMP
FROM (
    SELECT 'sms.admin' AS username, 'SAFETY_ADMIN' AS role_code
    UNION ALL SELECT 'cargo.contact', 'DEPARTMENT_CONTACT'
    UNION ALL SELECT 'cargo.supervisor', 'REPORTER'
    UNION ALL SELECT 'cargo.supervisor', 'RECTIFICATION_OWNER'
    UNION ALL SELECT 'cargo.officelead', 'OFFICE_LEADER'
    UNION ALL SELECT 'cargo.manager', 'DEPARTMENT_MANAGER'
    UNION ALL SELECT 'safety.officelead', 'SAFETY_OFFICE_LEADER'
    UNION ALL SELECT 'safety.contact', 'SAFETY_SYSTEM_CONTACT'
    UNION ALL SELECT 'safety.auditor', 'SAFETY_AUDITOR'
) AS seed
JOIN sys_user user_row ON user_row.username = seed.username
JOIN sys_role role_row ON role_row.role_code = seed.role_code;

INSERT IGNORE INTO sys_role_permission (role_id, permission_id, created_at)
SELECT role_row.id, permission_row.id, CURRENT_TIMESTAMP
FROM (
    SELECT 'REPORTER' AS role_code, 'sms:workbench:view' AS permission_code
    UNION ALL SELECT 'REPORTER', 'sms:todo:view'
    UNION ALL SELECT 'REPORTER', 'sms:my-report:view'
    UNION ALL SELECT 'REPORTER', 'sms:report-voluntary:view'
    UNION ALL SELECT 'REPORTER', 'sms:report-voluntary:submit'
    UNION ALL SELECT 'REPORTER', 'sms:report-mandatory:view'
    UNION ALL SELECT 'REPORTER', 'sms:report-mandatory:submit'
    UNION ALL SELECT 'REPORTER', 'sms:report-anonymous:view'
    UNION ALL SELECT 'REPORTER', 'sms:report-anonymous:submit'
    UNION ALL SELECT 'SAFETY_ADMIN', 'sms:workbench:view'
    UNION ALL SELECT 'SAFETY_ADMIN', 'sms:todo:view'
    UNION ALL SELECT 'SAFETY_ADMIN', 'sms:report-center:view'
    UNION ALL SELECT 'SAFETY_ADMIN', 'sms:report-center:detail'
    UNION ALL SELECT 'SAFETY_ADMIN', 'sms:report-center:review-initial'
    UNION ALL SELECT 'SAFETY_ADMIN', 'sms:report-center:start-mandatory'
    UNION ALL SELECT 'SAFETY_ADMIN', 'sms:report-center:start-risk'
    UNION ALL SELECT 'SAFETY_ADMIN', 'sms:report-center:start-event'
    UNION ALL SELECT 'SAFETY_ADMIN', 'sms:report-center:assign-responsibility'
    UNION ALL SELECT 'SAFETY_ADMIN', 'sms:report-center:complete-mandatory-form'
    UNION ALL SELECT 'SAFETY_ADMIN', 'sms:report-center:timeline'
    UNION ALL SELECT 'SAFETY_ADMIN', 'sms:rectification:create-source'
    UNION ALL SELECT 'SAFETY_ADMIN', 'sms:operation-log:view'
    UNION ALL SELECT 'DEPARTMENT_CONTACT', 'sms:workbench:view'
    UNION ALL SELECT 'DEPARTMENT_CONTACT', 'sms:todo:view'
    UNION ALL SELECT 'DEPARTMENT_CONTACT', 'sms:report-center:view'
    UNION ALL SELECT 'DEPARTMENT_CONTACT', 'sms:report-center:detail'
    UNION ALL SELECT 'DEPARTMENT_CONTACT', 'sms:report-center:timeline'
    UNION ALL SELECT 'DEPARTMENT_CONTACT', 'sms:department-workbench:view'
    UNION ALL SELECT 'DEPARTMENT_CONTACT', 'sms:rectification-task:detail'
    UNION ALL SELECT 'DEPARTMENT_CONTACT', 'sms:rectification:accept'
    UNION ALL SELECT 'DEPARTMENT_CONTACT', 'sms:rectification:internal-dispatch'
    UNION ALL SELECT 'DEPARTMENT_CONTACT', 'sms:rectification:system-judge'
    UNION ALL SELECT 'RECTIFICATION_OWNER', 'sms:workbench:view'
    UNION ALL SELECT 'RECTIFICATION_OWNER', 'sms:todo:view'
    UNION ALL SELECT 'RECTIFICATION_OWNER', 'sms:rectification-task:view'
    UNION ALL SELECT 'RECTIFICATION_OWNER', 'sms:rectification-task:detail'
    UNION ALL SELECT 'RECTIFICATION_OWNER', 'sms:rectification:submit-plan'
    UNION ALL SELECT 'RECTIFICATION_OWNER', 'sms:rectification:submit-result'
    UNION ALL SELECT 'OFFICE_LEADER', 'sms:workbench:view'
    UNION ALL SELECT 'OFFICE_LEADER', 'sms:todo:view'
    UNION ALL SELECT 'OFFICE_LEADER', 'sms:department-workbench:view'
    UNION ALL SELECT 'OFFICE_LEADER', 'sms:rectification-task:view'
    UNION ALL SELECT 'OFFICE_LEADER', 'sms:rectification-task:detail'
    UNION ALL SELECT 'OFFICE_LEADER', 'sms:rectification:approve-plan'
    UNION ALL SELECT 'OFFICE_LEADER', 'sms:rectification:approve-completion'
    UNION ALL SELECT 'OFFICE_LEADER', 'sms:rectification:office-leader-final-approve'
    UNION ALL SELECT 'SAFETY_OFFICE_LEADER', 'sms:workbench:view'
    UNION ALL SELECT 'SAFETY_OFFICE_LEADER', 'sms:todo:view'
    UNION ALL SELECT 'SAFETY_OFFICE_LEADER', 'sms:safety-verification:view'
    UNION ALL SELECT 'SAFETY_OFFICE_LEADER', 'sms:rectification-task:view'
    UNION ALL SELECT 'SAFETY_OFFICE_LEADER', 'sms:rectification-task:detail'
    UNION ALL SELECT 'SAFETY_OFFICE_LEADER', 'sms:rectification:safety-office-approve-plan'
    UNION ALL SELECT 'SAFETY_OFFICE_LEADER', 'sms:rectification:office-leader-final-approve'
    UNION ALL SELECT 'DEPARTMENT_MANAGER', 'sms:workbench:view'
    UNION ALL SELECT 'DEPARTMENT_MANAGER', 'sms:todo:view'
    UNION ALL SELECT 'DEPARTMENT_MANAGER', 'sms:department-workbench:view'
    UNION ALL SELECT 'DEPARTMENT_MANAGER', 'sms:rectification-task:view'
    UNION ALL SELECT 'DEPARTMENT_MANAGER', 'sms:rectification-task:detail'
    UNION ALL SELECT 'DEPARTMENT_MANAGER', 'sms:rectification:system-owner-approve'
    UNION ALL SELECT 'DEPARTMENT_MANAGER', 'sms:rectification:system-owner-close-approve'
    UNION ALL SELECT 'SAFETY_SYSTEM_CONTACT', 'sms:workbench:view'
    UNION ALL SELECT 'SAFETY_SYSTEM_CONTACT', 'sms:todo:view'
    UNION ALL SELECT 'SAFETY_SYSTEM_CONTACT', 'sms:safety-verification:view'
    UNION ALL SELECT 'SAFETY_SYSTEM_CONTACT', 'sms:rectification-task:view'
    UNION ALL SELECT 'SAFETY_SYSTEM_CONTACT', 'sms:rectification-task:detail'
    UNION ALL SELECT 'SAFETY_SYSTEM_CONTACT', 'sms:rectification:assign-auditor'
    UNION ALL SELECT 'SAFETY_AUDITOR', 'sms:workbench:view'
    UNION ALL SELECT 'SAFETY_AUDITOR', 'sms:todo:view'
    UNION ALL SELECT 'SAFETY_AUDITOR', 'sms:safety-verification:view'
    UNION ALL SELECT 'SAFETY_AUDITOR', 'sms:rectification-task:view'
    UNION ALL SELECT 'SAFETY_AUDITOR', 'sms:rectification-task:detail'
    UNION ALL SELECT 'SAFETY_AUDITOR', 'sms:rectification:auditor-certify'
) AS seed
JOIN sys_role role_row ON role_row.role_code = seed.role_code
JOIN sys_permission permission_row ON permission_row.permission_code = seed.permission_code;

INSERT INTO sys_dict_item (dict_type_code, item_code, item_name, item_value, sort_no, status, created_at)
VALUES
    ('report-status', 'MANDATORY_FORM_PENDING', '待补齐强制报告', 'MANDATORY_FORM_PENDING', 15, 'A', CURRENT_TIMESTAMP),
    ('report-status', 'VOIDED', '已作废关闭', 'VOIDED', 16, 'A', CURRENT_TIMESTAMP),
    ('rectification-status', 'PENDING_ACCEPT', '待系统接口人接收', 'PENDING_ACCEPT', 1, 'A', CURRENT_TIMESTAMP),
    ('rectification-status', 'RETURNED_TO_ASSIGNMENT', '已退回分发', 'RETURNED_TO_ASSIGNMENT', 2, 'A', CURRENT_TIMESTAMP),
    ('rectification-status', 'PENDING_INTERNAL_ASSIGN', '待内部分派', 'PENDING_INTERNAL_ASSIGN', 3, 'A', CURRENT_TIMESTAMP),
    ('rectification-status', 'PENDING_PLAN_SUBMIT', '待提交整改计划', 'PENDING_PLAN_SUBMIT', 4, 'A', CURRENT_TIMESTAMP),
    ('rectification-status', 'PENDING_PLAN_APPROVAL', '待处室负责人审批计划', 'PENDING_PLAN_APPROVAL', 5, 'A', CURRENT_TIMESTAMP),
    ('rectification-status', 'PENDING_SAFETY_OFFICE_PLAN_APPROVAL', '待安全处室负责人审批计划', 'PENDING_SAFETY_OFFICE_PLAN_APPROVAL', 6, 'A', CURRENT_TIMESTAMP),
    ('rectification-status', 'IMPLEMENTING', '整改实施中', 'IMPLEMENTING', 7, 'A', CURRENT_TIMESTAMP),
    ('rectification-status', 'PENDING_COMPLETION_APPROVAL', '待处室负责人审批完工', 'PENDING_COMPLETION_APPROVAL', 8, 'A', CURRENT_TIMESTAMP),
    ('rectification-status', 'PENDING_DEPARTMENT_JUDGMENT', '待系统接口人判断', 'PENDING_DEPARTMENT_JUDGMENT', 9, 'A', CURRENT_TIMESTAMP),
    ('rectification-status', 'PENDING_DEPARTMENT_OWNER_APPROVAL', '待系统负责人审批', 'PENDING_DEPARTMENT_OWNER_APPROVAL', 10, 'A', CURRENT_TIMESTAMP),
    ('rectification-status', 'PENDING_SAFETY_AUDITOR_ASSIGNMENT', '待安全系统接口人分发', 'PENDING_SAFETY_AUDITOR_ASSIGNMENT', 11, 'A', CURRENT_TIMESTAMP),
    ('rectification-status', 'PENDING_SAFETY_AUDITOR_CERTIFICATION', '待安全审计员再认证', 'PENDING_SAFETY_AUDITOR_CERTIFICATION', 12, 'A', CURRENT_TIMESTAMP),
    ('rectification-status', 'PENDING_OFFICE_LEADER_FINAL_APPROVAL', '待安全处室负责人审批', 'PENDING_OFFICE_LEADER_FINAL_APPROVAL', 13, 'A', CURRENT_TIMESTAMP),
    ('rectification-status', 'PENDING_SYSTEM_OWNER_CLOSE_APPROVAL', '待安全系统负责人关闭审批', 'PENDING_SYSTEM_OWNER_CLOSE_APPROVAL', 14, 'A', CURRENT_TIMESTAMP),
    ('rectification-status', 'CLOSED', '已关闭归档', 'CLOSED', 15, 'A', CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    item_name = VALUES(item_name),
    item_value = VALUES(item_value),
    sort_no = VALUES(sort_no),
    status = VALUES(status);

UPDATE sms_rectification_task
SET task_status = 'PENDING_SAFETY_AUDITOR_CERTIFICATION',
    safety_contact_id = COALESCE(
        safety_contact_id,
        (SELECT id FROM (SELECT id FROM sys_user WHERE username = 'safety.contact' LIMIT 1) AS safety_contact_user)
    ),
    safety_auditor_id = COALESCE(
        safety_auditor_id,
        (SELECT id FROM (SELECT id FROM sys_user WHERE username = 'safety.auditor' LIMIT 1) AS safety_auditor_user)
    ),
    updated_at = CURRENT_TIMESTAMP
WHERE task_status = 'PENDING_VERIFICATION'
  AND deleted_flag = 0;

INSERT INTO sys_role (role_code, role_name, role_category, role_scope, status, created_at, updated_at)
VALUES ('SAFETY_SYSTEM_OWNER', '安全系统负责人', 'BUSINESS', 'ORG', 'A', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    role_name = VALUES(role_name),
    role_category = VALUES(role_category),
    role_scope = VALUES(role_scope),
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
    'sms:rectification:system-owner-close-approve'
)
WHERE role_row.role_code = 'SAFETY_SYSTEM_OWNER';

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

INSERT IGNORE INTO sys_role_permission (role_id, permission_id, created_at)
SELECT role_row.id, permission_row.id, CURRENT_TIMESTAMP
FROM sys_role role_row
JOIN sys_permission permission_row ON permission_row.permission_code IN ('sms:rectification-issue:view', 'sms:rectification-issue:edit')
WHERE role_row.role_code IN ('SAFETY_ADMIN', 'DEPARTMENT_CONTACT', 'RECTIFICATION_OWNER', 'OFFICE_LEADER', 'DEPARTMENT_MANAGER', 'SAFETY_OFFICE_LEADER', 'SAFETY_SYSTEM_CONTACT', 'SAFETY_AUDITOR', 'SAFETY_SYSTEM_OWNER');

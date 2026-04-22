USE sms;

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

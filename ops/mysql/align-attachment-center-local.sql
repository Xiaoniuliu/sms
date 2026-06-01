SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS sms_attachment (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    attachment_no VARCHAR(64) NOT NULL UNIQUE,
    owner_type VARCHAR(64) NOT NULL,
    owner_no VARCHAR(64) NOT NULL,
    stage VARCHAR(64) NOT NULL,
    action_no VARCHAR(64),
    file_key VARCHAR(500) NOT NULL UNIQUE,
    file_name VARCHAR(255) NOT NULL,
    content_type VARCHAR(128),
    file_size BIGINT,
    uploaded_by BIGINT,
    uploaded_username VARCHAR(64),
    uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    source_owner_type VARCHAR(64),
    source_owner_no VARCHAR(64),
    deleted_flag INT NOT NULL DEFAULT 0,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

SET @idx_sms_attachment_owner_exists = (
    SELECT COUNT(1)
    FROM information_schema.statistics
    WHERE table_schema = DATABASE()
      AND table_name = 'sms_attachment'
      AND index_name = 'idx_sms_attachment_owner'
);

SET @idx_sms_attachment_owner_sql = IF(
    @idx_sms_attachment_owner_exists = 0,
    'CREATE INDEX idx_sms_attachment_owner ON sms_attachment(owner_type, owner_no, stage, status)',
    'SELECT 1'
);
PREPARE stmt FROM @idx_sms_attachment_owner_sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @idx_sms_attachment_action_exists = (
    SELECT COUNT(1)
    FROM information_schema.statistics
    WHERE table_schema = DATABASE()
      AND table_name = 'sms_attachment'
      AND index_name = 'idx_sms_attachment_action'
);

SET @idx_sms_attachment_action_sql = IF(
    @idx_sms_attachment_action_exists = 0,
    'CREATE INDEX idx_sms_attachment_action ON sms_attachment(action_no, status)',
    'SELECT 1'
);
PREPARE stmt FROM @idx_sms_attachment_action_sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

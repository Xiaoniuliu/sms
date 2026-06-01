SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS sms_business_relation (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    from_biz_type VARCHAR(64) NOT NULL,
    from_biz_no VARCHAR(64) NOT NULL,
    to_biz_type VARCHAR(64) NOT NULL,
    to_biz_no VARCHAR(64) NOT NULL,
    relation_type VARCHAR(64) NOT NULL,
    created_by BIGINT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_sms_business_relation_edge (
        from_biz_type,
        from_biz_no,
        to_biz_type,
        to_biz_no,
        relation_type
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sms_business_action_log (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    business_type VARCHAR(64) NOT NULL,
    business_no VARCHAR(64) NOT NULL,
    sub_task_no VARCHAR(64),
    action_code VARCHAR(64) NOT NULL,
    from_status VARCHAR(64) NOT NULL,
    to_status VARCHAR(64) NOT NULL,
    operator_user_id BIGINT,
    target_user_id BIGINT,
    action_comment VARCHAR(500),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

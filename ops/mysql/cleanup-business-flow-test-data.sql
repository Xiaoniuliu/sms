-- Controlled cleanup for SMS business-flow test data.
-- Run only after taking a MySQL backup and attachment directory inventory.
-- Keeps identity, roles, permissions, organizations, dictionaries, and system configuration.
-- Does not drop schemas, volumes, or attachment storage roots.

SET FOREIGN_KEY_CHECKS = 0;

DROP PROCEDURE IF EXISTS sms_cleanup_delete_table;

DELIMITER //
CREATE PROCEDURE sms_cleanup_delete_table(IN p_table_name VARCHAR(128))
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = DATABASE()
          AND table_name = p_table_name
    ) THEN
        SET @cleanup_sql = CONCAT('DELETE FROM `', p_table_name, '`');
        PREPARE cleanup_stmt FROM @cleanup_sql;
        EXECUTE cleanup_stmt;
        DEALLOCATE PREPARE cleanup_stmt;
    END IF;
END//
DELIMITER ;

CALL sms_cleanup_delete_table('sms_attachment');
CALL sms_cleanup_delete_table('sms_report_attachment');
CALL sms_cleanup_delete_table('sms_rectification_flow_action');
CALL sms_cleanup_delete_table('sms_rectification_evidence');
CALL sms_cleanup_delete_table('sms_rectification_verify');
CALL sms_cleanup_delete_table('sms_rectification_feedback');
CALL sms_cleanup_delete_table('sms_rectification_task');
CALL sms_cleanup_delete_table('sms_report_disposal');
CALL sms_cleanup_delete_table('sms_report');
CALL sms_cleanup_delete_table('sms_feedback_item');
CALL sms_cleanup_delete_table('sms_event_report');
CALL sms_cleanup_delete_table('sms_event_cause');
CALL sms_cleanup_delete_table('sms_event_timeline');
CALL sms_cleanup_delete_table('sms_event_evidence');
CALL sms_cleanup_delete_table('sms_event_team_member');
CALL sms_cleanup_delete_table('sms_event_action');
CALL sms_cleanup_delete_table('sms_event_case');
CALL sms_cleanup_delete_table('sms_audit_recheck');
CALL sms_cleanup_delete_table('sms_audit_finding');
CALL sms_cleanup_delete_table('sms_audit_execution_item');
CALL sms_cleanup_delete_table('sms_audit_execution');
CALL sms_cleanup_delete_table('sms_audit_plan');
CALL sms_cleanup_delete_table('sms_risk_review');
CALL sms_cleanup_delete_table('sms_risk_assessment');
CALL sms_cleanup_delete_table('sms_risk_action');
CALL sms_cleanup_delete_table('sms_risk_record');
CALL sms_cleanup_delete_table('sms_hazard_source');
CALL sms_cleanup_delete_table('sms_audit_log');

DROP PROCEDURE sms_cleanup_delete_table;

DELETE FROM sms_number_sequence
WHERE sequence_key REGEXP '^(ATT|SR|RT|RF|RFA|FB|HZ|RISK|RA|RR|AP|AE|AF|AR|EV|EA|EC|ER)-';

SET FOREIGN_KEY_CHECKS = 1;

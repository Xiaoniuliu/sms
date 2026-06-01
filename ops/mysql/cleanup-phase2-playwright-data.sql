SET NAMES utf8mb4;

START TRANSACTION;

DROP TEMPORARY TABLE IF EXISTS tmp_report_ids;
CREATE TEMPORARY TABLE tmp_report_ids AS
SELECT id, report_no
FROM sms_report
WHERE title LIKE '巡检驳回报告-%'
   OR title LIKE '巡检闭环报告-%'
   OR title LIKE 'TEST%'
   OR title LIKE '风险转化报告-%';

DROP TEMPORARY TABLE IF EXISTS tmp_hazard_ids;
CREATE TEMPORARY TABLE tmp_hazard_ids AS
SELECT id, hazard_no
FROM sms_hazard_source
WHERE hazard_name LIKE '风险危险源-%';

DROP TEMPORARY TABLE IF EXISTS tmp_risk_ids;
CREATE TEMPORARY TABLE tmp_risk_ids AS
SELECT id, risk_no
FROM sms_risk_record
WHERE risk_title LIKE '风险台账手工样例-%'
   OR risk_title LIKE '风险转化报告-%'
   OR risk_title LIKE '风险措施样例-%';

DROP TEMPORARY TABLE IF EXISTS tmp_risk_action_ids;
CREATE TEMPORARY TABLE tmp_risk_action_ids AS
SELECT id, action_no
FROM sms_risk_action
WHERE risk_id IN (SELECT id FROM tmp_risk_ids);

DROP TEMPORARY TABLE IF EXISTS tmp_risk_review_ids;
CREATE TEMPORARY TABLE tmp_risk_review_ids AS
SELECT id, review_no
FROM sms_risk_review
WHERE risk_id IN (SELECT id FROM tmp_risk_ids);

DROP TEMPORARY TABLE IF EXISTS tmp_audit_template_ids;
CREATE TEMPORARY TABLE tmp_audit_template_ids AS
SELECT id, template_no
FROM sms_audit_template
WHERE template_name LIKE '审核模板-%'
   OR template_name LIKE '执行模板-%'
   OR template_name LIKE '复核模板-%';

DROP TEMPORARY TABLE IF EXISTS tmp_audit_plan_ids;
CREATE TEMPORARY TABLE tmp_audit_plan_ids AS
SELECT id, plan_no
FROM sms_audit_plan
WHERE plan_title LIKE '审核计划-%'
   OR plan_title LIKE '执行计划-%'
   OR plan_title LIKE '复核计划-%';

DROP TEMPORARY TABLE IF EXISTS tmp_audit_execution_ids;
CREATE TEMPORARY TABLE tmp_audit_execution_ids AS
SELECT id, execution_no
FROM sms_audit_execution
WHERE execution_title LIKE '现场检查-%'
   OR execution_title LIKE '复核执行-%';

DROP TEMPORARY TABLE IF EXISTS tmp_audit_finding_ids;
CREATE TEMPORARY TABLE tmp_audit_finding_ids AS
SELECT id, finding_no
FROM sms_audit_finding
WHERE finding_title LIKE '审核问题-%'
   OR finding_title LIKE '复核问题-%';

DROP TEMPORARY TABLE IF EXISTS tmp_audit_recheck_ids;
CREATE TEMPORARY TABLE tmp_audit_recheck_ids AS
SELECT id, recheck_no
FROM sms_audit_recheck
WHERE finding_id IN (SELECT id FROM tmp_audit_finding_ids);

DROP TEMPORARY TABLE IF EXISTS tmp_event_ids;
CREATE TEMPORARY TABLE tmp_event_ids AS
SELECT id, event_no
FROM sms_event_case
WHERE event_title LIKE '事件登记样例-%'
   OR event_title LIKE '调查台账样例-%'
   OR event_title LIKE '经验反馈样例-%';

DROP TEMPORARY TABLE IF EXISTS tmp_event_action_ids;
CREATE TEMPORARY TABLE tmp_event_action_ids AS
SELECT id, action_no
FROM sms_event_action
WHERE event_id IN (SELECT id FROM tmp_event_ids);

DROP TEMPORARY TABLE IF EXISTS tmp_feedback_ids;
CREATE TEMPORARY TABLE tmp_feedback_ids AS
SELECT id, feedback_no
FROM sms_feedback_item
WHERE feedback_title LIKE '经验反馈发布样例-%'
   OR event_id IN (SELECT id FROM tmp_event_ids);

DROP TEMPORARY TABLE IF EXISTS tmp_org_ids;
CREATE TEMPORARY TABLE tmp_org_ids AS
SELECT id, org_code
FROM sys_org
WHERE org_code LIKE 'PWDEPT%'
   OR org_code LIKE 'PWOFF%';

DROP TEMPORARY TABLE IF EXISTS tmp_user_ids;
CREATE TEMPORARY TABLE tmp_user_ids AS
SELECT id, username
FROM sys_user
WHERE username LIKE 'phase2.user.%'
   OR username LIKE 'dtsync.user.%';

DROP TEMPORARY TABLE IF EXISTS tmp_dingtalk_node_ids;
CREATE TEMPORARY TABLE tmp_dingtalk_node_ids AS
SELECT id, external_node_id
FROM sms_dingtalk_sync_node
WHERE external_node_id LIKE 'ORG:PWDEPT%'
   OR external_node_id LIKE 'ORG:PWOFF%'
   OR external_node_id LIKE 'USER:phase2.user.%'
   OR external_node_id LIKE 'USER:dtsync.user.%';

DROP TEMPORARY TABLE IF EXISTS tmp_rectification_task_ids;
CREATE TEMPORARY TABLE tmp_rectification_task_ids AS
SELECT id, task_no
FROM sms_rectification_task
WHERE (source_type = 'REPORT' AND source_no IN (SELECT report_no FROM tmp_report_ids))
   OR (source_type = 'AUDIT_FINDING' AND source_no IN (SELECT finding_no COLLATE utf8mb4_unicode_ci FROM tmp_audit_finding_ids))
   OR (source_type = 'EVENT_ACTION' AND source_no IN (SELECT action_no COLLATE utf8mb4_unicode_ci FROM tmp_event_action_ids));

DELETE FROM sms_rectification_verify
WHERE task_id IN (SELECT id FROM tmp_rectification_task_ids);

DELETE FROM sms_rectification_evidence
WHERE feedback_id IN (
    SELECT id FROM sms_rectification_feedback
    WHERE task_id IN (SELECT id FROM tmp_rectification_task_ids)
);

DELETE FROM sms_rectification_feedback
WHERE task_id IN (SELECT id FROM tmp_rectification_task_ids);

DELETE FROM sms_rectification_task
WHERE id IN (SELECT id FROM tmp_rectification_task_ids);

DELETE FROM sms_report_disposal
WHERE report_id IN (SELECT id FROM tmp_report_ids);

DELETE FROM sms_report_attachment
WHERE report_id IN (SELECT id FROM tmp_report_ids);

DELETE FROM sms_report
WHERE id IN (SELECT id FROM tmp_report_ids);

DELETE FROM sms_risk_assessment
WHERE risk_id IN (SELECT id FROM tmp_risk_ids);

DELETE FROM sms_risk_review
WHERE risk_id IN (SELECT id FROM tmp_risk_ids);

DELETE FROM sms_risk_action
WHERE id IN (SELECT id FROM tmp_risk_action_ids);

DELETE FROM sms_risk_record
WHERE id IN (SELECT id FROM tmp_risk_ids);

DELETE FROM sms_hazard_source
WHERE id IN (SELECT id FROM tmp_hazard_ids);

DELETE FROM sms_audit_recheck
WHERE id IN (SELECT id FROM tmp_audit_recheck_ids);

DELETE FROM sms_audit_finding
WHERE id IN (SELECT id FROM tmp_audit_finding_ids);

DELETE FROM sms_audit_execution_item
WHERE execution_id IN (SELECT id FROM tmp_audit_execution_ids);

DELETE FROM sms_audit_execution
WHERE id IN (SELECT id FROM tmp_audit_execution_ids);

DELETE FROM sms_audit_template_item
WHERE template_id IN (SELECT id FROM tmp_audit_template_ids);

DELETE FROM sms_audit_plan
WHERE id IN (SELECT id FROM tmp_audit_plan_ids);

DELETE FROM sms_audit_template
WHERE id IN (SELECT id FROM tmp_audit_template_ids);

DELETE FROM sms_event_report
WHERE event_id IN (SELECT id FROM tmp_event_ids);

DELETE FROM sms_event_cause
WHERE event_id IN (SELECT id FROM tmp_event_ids);

DELETE FROM sms_event_timeline
WHERE event_id IN (SELECT id FROM tmp_event_ids);

DELETE FROM sms_event_evidence
WHERE event_id IN (SELECT id FROM tmp_event_ids);

DELETE FROM sms_event_team_member
WHERE event_id IN (SELECT id FROM tmp_event_ids);

DELETE FROM sms_event_action
WHERE id IN (SELECT id FROM tmp_event_action_ids);

DELETE FROM sms_feedback_item
WHERE id IN (SELECT id FROM tmp_feedback_ids);

DELETE FROM sms_event_case
WHERE id IN (SELECT id FROM tmp_event_ids);

DELETE FROM sms_audit_log
WHERE business_no IN (
    SELECT report_no COLLATE utf8mb4_unicode_ci FROM tmp_report_ids
    UNION SELECT task_no COLLATE utf8mb4_unicode_ci FROM tmp_rectification_task_ids
    UNION SELECT hazard_no COLLATE utf8mb4_unicode_ci FROM tmp_hazard_ids
    UNION SELECT risk_no COLLATE utf8mb4_unicode_ci FROM tmp_risk_ids
    UNION SELECT action_no COLLATE utf8mb4_unicode_ci FROM tmp_risk_action_ids
    UNION SELECT review_no COLLATE utf8mb4_unicode_ci FROM tmp_risk_review_ids
    UNION SELECT template_no COLLATE utf8mb4_unicode_ci FROM tmp_audit_template_ids
    UNION SELECT plan_no COLLATE utf8mb4_unicode_ci FROM tmp_audit_plan_ids
    UNION SELECT execution_no COLLATE utf8mb4_unicode_ci FROM tmp_audit_execution_ids
    UNION SELECT finding_no COLLATE utf8mb4_unicode_ci FROM tmp_audit_finding_ids
    UNION SELECT recheck_no COLLATE utf8mb4_unicode_ci FROM tmp_audit_recheck_ids
    UNION SELECT event_no COLLATE utf8mb4_unicode_ci FROM tmp_event_ids
    UNION SELECT feedback_no COLLATE utf8mb4_unicode_ci FROM tmp_feedback_ids
    UNION SELECT username COLLATE utf8mb4_unicode_ci FROM tmp_user_ids
    UNION SELECT org_code COLLATE utf8mb4_unicode_ci FROM tmp_org_ids
);

DELETE FROM sms_dingtalk_user_map
WHERE user_id IN (SELECT id FROM tmp_user_ids)
   OR dingtalk_user_id LIKE 'USER:phase2.user.%'
   OR dingtalk_user_id LIKE 'USER:dtsync.user.%';

DELETE FROM sys_user_role
WHERE user_id IN (SELECT id FROM tmp_user_ids);

DELETE FROM sys_user
WHERE id IN (SELECT id FROM tmp_user_ids);

DELETE FROM sms_dingtalk_sync_node
WHERE id IN (SELECT id FROM tmp_dingtalk_node_ids);

DELETE FROM sys_org
WHERE id IN (SELECT id FROM tmp_org_ids);

COMMIT;

SELECT 'report_remaining', COUNT(*)
FROM sms_report
WHERE title LIKE '巡检驳回报告-%'
   OR title LIKE '巡检闭环报告-%'
   OR title LIKE 'TEST%'
   OR title LIKE '风险转化报告-%'
UNION ALL
SELECT 'hazard_remaining', COUNT(*)
FROM sms_hazard_source
WHERE hazard_name LIKE '风险危险源-%'
UNION ALL
SELECT 'risk_remaining', COUNT(*)
FROM sms_risk_record
WHERE risk_title LIKE '风险台账手工样例-%'
   OR risk_title LIKE '风险转化报告-%'
   OR risk_title LIKE '风险措施样例-%'
UNION ALL
SELECT 'audit_plan_remaining', COUNT(*)
FROM sms_audit_plan
WHERE plan_title LIKE '审核计划-%'
   OR plan_title LIKE '执行计划-%'
   OR plan_title LIKE '复核计划-%'
UNION ALL
SELECT 'event_remaining', COUNT(*)
FROM sms_event_case
WHERE event_title LIKE '事件登记样例-%'
   OR event_title LIKE '调查台账样例-%'
   OR event_title LIKE '经验反馈样例-%'
UNION ALL
SELECT 'feedback_remaining', COUNT(*)
FROM sms_feedback_item
WHERE feedback_title LIKE '经验反馈发布样例-%'
UNION ALL
SELECT 'org_remaining', COUNT(*)
FROM sys_org
WHERE org_code LIKE 'PWDEPT%'
   OR org_code LIKE 'PWOFF%'
UNION ALL
SELECT 'user_remaining', COUNT(*)
FROM sys_user
WHERE username LIKE 'phase2.user.%'
   OR username LIKE 'dtsync.user.%'
UNION ALL
SELECT 'dingtalk_node_remaining', COUNT(*)
FROM sms_dingtalk_sync_node
WHERE external_node_id LIKE 'ORG:PWDEPT%'
   OR external_node_id LIKE 'ORG:PWOFF%'
   OR external_node_id LIKE 'USER:phase2.user.%'
   OR external_node_id LIKE 'USER:dtsync.user.%';

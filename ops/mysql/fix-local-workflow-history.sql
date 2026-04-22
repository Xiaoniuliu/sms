SET NAMES utf8mb4;
USE sms;

-- 本地历史样例修复脚本
-- 目标：
-- 1. 补齐旧测试单缺失的部门接口人、部门负责人和责任组织字段
-- 2. 对齐报告主状态与整改任务状态
-- 3. 修正历史分派记录里“操作人误记成目标处理人”的样例数据
--
-- 约定账号：
-- 10001 = sms.admin / 安全管理员
-- 10002 = cargo.supervisor / 整改责任人
-- 10003 = cargo.contact / 部门接口人
-- 10004 = cargo.manager / 部门负责人

-- 一、修复计划待审批样例：SR-202604-0002 / RT-202604-0001
UPDATE sms_rectification_task
SET responsible_org_id = 3,
    department_contact_id = COALESCE(department_contact_id, 10003),
    department_approver_id = COALESCE(department_approver_id, 10004),
    assignee_id = COALESCE(assignee_id, 10002),
    updated_at = CURRENT_TIMESTAMP
WHERE task_no = 'RT-202604-0001';

UPDATE sms_report
SET current_org_id = 3,
    department_contact_id = COALESCE(department_contact_id, 10003),
    department_approver_id = COALESCE(department_approver_id, 10004),
    current_assignee_id = CASE
        WHEN report_status = 'PLAN_PENDING_APPROVAL' THEN 10004
        ELSE COALESCE(current_assignee_id, 10002)
    END,
    updated_at = CURRENT_TIMESTAMP
WHERE report_no = 'SR-202604-0002';

-- 二、修复旧直派兼容样例：SR-202604-0003 / RT-202604-0002
-- 这条历史数据原先没有部门流转角色，导致新页面上容易出现“阶段对不上”。
UPDATE sms_rectification_task
SET responsible_org_id = 3,
    department_contact_id = 10003,
    department_approver_id = 10004,
    assignee_id = COALESCE(assignee_id, 10002),
    updated_at = CURRENT_TIMESTAMP
WHERE task_no = 'RT-202604-0002';

UPDATE sms_report
SET current_org_id = 3,
    department_contact_id = 10003,
    department_approver_id = 10004,
    report_status = CASE
        WHEN (SELECT task_status FROM sms_rectification_task WHERE task_no = 'RT-202604-0002') = 'PENDING_ACCEPT' THEN 'DEPT_ASSIGNED'
        WHEN (SELECT task_status FROM sms_rectification_task WHERE task_no = 'RT-202604-0002') = 'PENDING_INTERNAL_ASSIGN' THEN 'INTERNAL_DISPATCHED'
        WHEN (SELECT task_status FROM sms_rectification_task WHERE task_no = 'RT-202604-0002') = 'PENDING_PLAN_SUBMIT' THEN 'INTERNAL_DISPATCHED'
        WHEN (SELECT task_status FROM sms_rectification_task WHERE task_no = 'RT-202604-0002') = 'PENDING_PLAN_APPROVAL' THEN 'PLAN_PENDING_APPROVAL'
        WHEN (SELECT task_status FROM sms_rectification_task WHERE task_no = 'RT-202604-0002') IN ('IMPLEMENTING', 'RECTIFYING', 'REJECTED_TO_IMPLEMENT') THEN 'IMPLEMENTING'
        WHEN (SELECT task_status FROM sms_rectification_task WHERE task_no = 'RT-202604-0002') = 'PENDING_COMPLETION_APPROVAL' THEN 'COMPLETION_PENDING_APPROVAL'
        WHEN (SELECT task_status FROM sms_rectification_task WHERE task_no = 'RT-202604-0002') = 'PENDING_VERIFICATION' THEN 'PENDING_VERIFICATION'
        WHEN (SELECT task_status FROM sms_rectification_task WHERE task_no = 'RT-202604-0002') = 'CLOSED' THEN 'CLOSED'
        ELSE report_status
    END,
    current_assignee_id = CASE
        WHEN (SELECT task_status FROM sms_rectification_task WHERE task_no = 'RT-202604-0002') IN ('PENDING_ACCEPT', 'PENDING_INTERNAL_ASSIGN') THEN 10003
        WHEN (SELECT task_status FROM sms_rectification_task WHERE task_no = 'RT-202604-0002') IN ('PENDING_PLAN_APPROVAL', 'PENDING_COMPLETION_APPROVAL') THEN 10004
        WHEN (SELECT task_status FROM sms_rectification_task WHERE task_no = 'RT-202604-0002') = 'PENDING_VERIFICATION' THEN 10001
        ELSE 10002
    END,
    updated_at = CURRENT_TIMESTAMP
WHERE report_no = 'SR-202604-0003';

-- 三、修复错误分派样例：SR-202604-0005 / RT-202604-0003
UPDATE sms_rectification_task
SET responsible_org_id = 3,
    department_contact_id = 10003,
    department_approver_id = 10004,
    assignee_id = COALESCE(assignee_id, 10002),
    updated_at = CURRENT_TIMESTAMP
WHERE task_no = 'RT-202604-0003';

UPDATE sms_report
SET current_org_id = 3,
    department_contact_id = 10003,
    department_approver_id = 10004,
    current_assignee_id = CASE
        WHEN report_status = 'DEPT_ASSIGNED' THEN 10003
        WHEN report_status = 'PLAN_PENDING_APPROVAL' THEN 10004
        WHEN report_status = 'COMPLETION_PENDING_APPROVAL' THEN 10004
        WHEN report_status = 'PENDING_VERIFICATION' THEN 10001
        ELSE COALESCE(current_assignee_id, 10002)
    END,
    updated_at = CURRENT_TIMESTAMP
WHERE report_no = 'SR-202604-0005';

-- 四、修复历史流转记录中的样例操作人
UPDATE sms_report_disposal disposal
JOIN sms_report report ON report.id = disposal.report_id
SET disposal.operator_id = 10001,
    disposal.target_org_id = 3,
    disposal.target_user_id = 10003
WHERE disposal.action_code = 'ASSIGN_TO_DEPT'
  AND report.report_no IN ('SR-202604-0002', 'SR-202604-0005');

UPDATE sms_report_disposal disposal
JOIN sms_report report ON report.id = disposal.report_id
SET disposal.operator_id = 10003,
    disposal.target_org_id = 3,
    disposal.target_user_id = 10003
WHERE disposal.action_code = 'DEPT_ACCEPT'
  AND report.report_no IN ('SR-202604-0002', 'SR-202604-0005');

UPDATE sms_report_disposal disposal
JOIN sms_report report ON report.id = disposal.report_id
SET disposal.operator_id = 10003,
    disposal.target_org_id = 3,
    disposal.target_user_id = 10002
WHERE disposal.action_code = 'INTERNAL_ASSIGN'
  AND report.report_no IN ('SR-202604-0002', 'SR-202604-0005');

-- 五、输出修复结果，便于执行后快速核对
SELECT
    report_no,
    report_status,
    current_org_id,
    current_assignee_id,
    department_contact_id,
    department_approver_id
FROM sms_report
WHERE report_no IN ('SR-202604-0002', 'SR-202604-0003', 'SR-202604-0005')
ORDER BY report_no;

SELECT
    task_no,
    source_no,
    task_status,
    responsible_org_id,
    department_contact_id,
    department_approver_id,
    assignee_id
FROM sms_rectification_task
WHERE task_no IN ('RT-202604-0001', 'RT-202604-0002', 'RT-202604-0003')
ORDER BY task_no;

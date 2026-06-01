USE sms;

UPDATE sms_report
SET
    title = 'MySQL 联调自动化样例报告',
    description = '用于验证一期 MVP 主链路在 MySQL 环境下可以闭环执行。'
WHERE report_no = 'SR-202604-0003';

UPDATE sms_report_disposal
SET action_comment = 'MySQL 联调初审通过'
WHERE report_id = 3 AND action_code = 'REVIEW';

UPDATE sms_report_disposal
SET action_comment = 'MySQL 联调分派到货运操作中心整改'
WHERE report_id = 3 AND action_code = 'ASSIGN';

UPDATE sms_report_disposal
SET action_comment = 'MySQL 联调验证通过'
WHERE report_id = 3 AND action_code = 'VERIFY_PASS';

UPDATE sms_report_disposal
SET action_comment = '证据不足，退回整改实施阶段'
WHERE report_id = 2 AND action_code = 'VERIFY_REJECT';

UPDATE sms_rectification_task
SET measure = 'MySQL 联调分派到货运操作中心整改'
WHERE task_no = 'RT-202604-0002';

UPDATE sms_rectification_feedback
SET feedback_result = '整改已完成，已补充现场照片和说明材料。'
WHERE feedback_no = 'RF-202604-0002';

UPDATE sms_rectification_feedback
SET feedback_result = '为驳回场景补提交整改反馈。'
WHERE feedback_no = 'RF-202604-0003';

UPDATE sms_rectification_verify
SET verify_comment = 'MySQL 联调验证通过'
WHERE id = 2;

UPDATE sms_rectification_verify
SET verify_comment = '证据不足，退回整改实施阶段'
WHERE id = 3;

UPDATE sys_number_rule
SET rule_name = '安全报告主编号'
WHERE rule_code = 'REPORT_MAIN';

UPDATE sys_number_rule
SET rule_name = '整改任务编号'
WHERE rule_code = 'RECTIFICATION_TASK';

UPDATE sys_number_rule
SET rule_name = '整改反馈编号'
WHERE rule_code = 'RECTIFICATION_FEEDBACK';

UPDATE sys_message_template
SET
    template_name = '报告分派通知',
    title_template = '报告 ${reportNo} 已分派',
    content_template = '您好，${receiverName}，报告 ${reportNo} 已分派至 ${orgName}，请尽快处理。'
WHERE template_code = 'REPORT_ASSIGNED';

UPDATE sys_message_template
SET
    template_name = '整改计划待审批提醒',
    title_template = '整改计划待审批 ${taskNo}',
    content_template = '整改任务 ${taskNo} 的计划已提交，请 ${receiverName} 完成审批。'
WHERE template_code = 'PLAN_APPROVAL_PENDING';

UPDATE sys_message_template
SET
    template_name = '安全验证驳回通知',
    title_template = '整改验证驳回 ${taskNo}',
    content_template = '整改任务 ${taskNo} 在安全验证阶段被驳回，请根据意见继续整改。'
WHERE template_code = 'VERIFY_REJECTED';

INSERT INTO sms_audit_log (id, event_type, business_type, business_no, operator_id, operator_name, event_result, request_uri, details, created_at)
VALUES
    (1, 'LOGIN', 'AUTH', 'sms.admin', 10001, '安全管理员', 'SUCCESS', '/api/auth/login', '安全管理员通过本地账号成功登录系统。', CURRENT_TIMESTAMP),
    (2, 'REPORT_ASSIGN', 'REPORT', 'SR-202604-0002', 10001, '安全管理员', 'SUCCESS', '/api/reports/SR-202604-0002/assign-department', '已将报告分派至货运操作中心。', CURRENT_TIMESTAMP),
    (3, 'RECTIFICATION_PLAN_SUBMIT', 'RECTIFICATION', 'RT-202604-0001', 10002, '货站主管', 'SUCCESS', '/api/rectifications/RT-202604-0001/plan', '已提交整改计划和关联证据。', CURRENT_TIMESTAMP),
    (4, 'VERIFY_REJECT', 'RECTIFICATION', 'RT-202604-0002', 10001, '安全管理员', 'SUCCESS', '/api/rectifications/RT-202604-0002/verify', '安全验证驳回并退回整改实施阶段。', CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE
    event_type = VALUES(event_type),
    business_type = VALUES(business_type),
    business_no = VALUES(business_no),
    operator_id = VALUES(operator_id),
    operator_name = VALUES(operator_name),
    event_result = VALUES(event_result),
    request_uri = VALUES(request_uri),
    details = VALUES(details),
    created_at = CURRENT_TIMESTAMP;

UPDATE sys_org
SET org_name = '一期回归联调组织自动修复'
WHERE org_code LIKE 'PH1-ORG-%'
  AND HEX(org_name) = '3F3F3F3F3F3F2D3F3F3F';

UPDATE sys_role
SET role_name = '一期回归联调角色自动修复'
WHERE role_code LIKE 'PH1_ROLE_%'
  AND HEX(role_name) = '3F3F3F3F3F3F2D3F3F3F';

UPDATE sys_user
SET display_name = '一期回归联调用户自动修复'
WHERE username LIKE 'ph1.user.%'
  AND HEX(display_name) = '3F3F3F3F3F3F2D3F3F3F';

UPDATE sms_report
SET title = '一期附件迁移回归样例'
WHERE description = '验证草稿附件迁移到正式报告编号'
  AND HEX(title) = '3F3F3F3F3F3F3F3F';

UPDATE sms_report
SET
    title = '一期附件迁移回归样例',
    description = '验证草稿附件迁移到正式报告编号。'
WHERE report_no = 'SR-202604-0005'
  AND HEX(title) = '3F3F3F3F3F3F3F3F';

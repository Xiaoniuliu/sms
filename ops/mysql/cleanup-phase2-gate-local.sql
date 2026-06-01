SET NAMES utf8mb4;

USE sms;

-- 清理二期 Gate 验收过程中产生的本地临时用户。
DELETE FROM sys_user_role
WHERE user_id IN (
    SELECT id FROM (
        SELECT id
        FROM sys_user
        WHERE username LIKE 'phase2.%'
           OR username LIKE 'pw.user.%'
           OR username LIKE 'dtsync.user.%'
    ) AS temp_users
);

DELETE FROM sms_dingtalk_user_map
WHERE user_id IN (
    SELECT id FROM (
        SELECT id
        FROM sys_user
        WHERE username LIKE 'phase2.%'
           OR username LIKE 'pw.user.%'
           OR username LIKE 'dtsync.user.%'
    ) AS temp_sync_users
);

DELETE FROM sys_user
WHERE username LIKE 'phase2.%'
   OR username LIKE 'pw.user.%'
   OR username LIKE 'dtsync.user.%';

-- 清理 Playwright 历史临时公司/部门/处室节点，避免污染当前公司结构。
DELETE FROM sms_dingtalk_sync_node
WHERE external_node_id LIKE 'ORG:PW%'
   OR external_node_id LIKE 'USER:phase2.%'
   OR external_node_id LIKE 'USER:pw.user.%'
   OR external_node_id LIKE 'USER:dtsync.user.%';

DELETE FROM sys_org
WHERE org_code LIKE 'PWROOT%'
   OR org_code LIKE 'PWDEPT%'
   OR org_code LIKE 'PWOFF%';

-- 恢复正式公司根节点编码与层级。
UPDATE sys_org
SET org_code = 'CARGO-AIR',
    org_name = '货运航空公司',
    org_level = 1,
    org_path = '/CARGO-AIR',
    unit_type = 'COMPANY',
    sync_source = 'MANUAL',
    sort_no = 0
WHERE id = 10;

UPDATE sys_org
SET parent_id = 10,
    org_level = 2,
    org_path = CONCAT('/CARGO-AIR/', org_code),
    unit_type = 'DEPARTMENT'
WHERE org_code IN ('HQ-SAFETY', 'CARGO-HANDLING');

UPDATE sys_org
SET parent_id = (
        SELECT id
        FROM (
            SELECT id FROM sys_org WHERE org_code = 'HQ-SAFETY'
        ) AS dept
    ),
    org_level = 3,
    org_path = '/CARGO-AIR/HQ-SAFETY/HQ-SAFETY-RISK',
    unit_type = 'OFFICE'
WHERE org_code = 'HQ-SAFETY-RISK';

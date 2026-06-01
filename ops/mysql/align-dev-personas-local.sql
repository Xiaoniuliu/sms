SET NAMES utf8mb4;

UPDATE sys_user
SET org_id = (SELECT id FROM (SELECT id FROM sys_org WHERE org_code = 'CARGO-HANDLING-OPS' LIMIT 1) AS tmp),
    post_name = 'Rectification Owner',
    password_hash = 'N/A',
    status = 'A',
    deleted_flag = 0
WHERE username = 'cargo.supervisor';

UPDATE sys_user
SET org_id = (SELECT id FROM (SELECT id FROM sys_org WHERE org_code = 'CARGO-HANDLING-OPS' LIMIT 1) AS tmp),
    post_name = 'Department Contact',
    password_hash = 'N/A',
    status = 'A',
    deleted_flag = 0
WHERE username = 'cargo.contact';

UPDATE sys_user
SET org_id = (SELECT id FROM (SELECT id FROM sys_org WHERE org_code = 'CARGO-HANDLING' LIMIT 1) AS tmp),
    post_name = 'Department Manager',
    password_hash = 'N/A',
    status = 'A',
    deleted_flag = 0
WHERE username = 'cargo.manager';

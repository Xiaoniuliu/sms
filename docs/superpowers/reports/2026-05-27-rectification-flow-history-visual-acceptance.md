# 整改流程文字与附件统一流转视觉验收记录

## 本地 MySQL 验收

- 环境：本地 MySQL profile，前端 `http://127.0.0.1:5173`，后端 `http://127.0.0.1:8080`。
- 清理前备份目录：`D:\sms\ops\mysql\backups\flow-action-cleanup-20260527-152324`。
- 清理后基线：`sms_report=0`，`sms_rectification_task=0`，`sms_rectification_flow_action=0`，`sms_attachment=0`。
- 点击验收输出：`D:\sms\target\playwright-safety-flow-click-2026-05-27T07-30-21-580Z`。
- 样本：自愿报告 `SR-202605-0001`，整改任务 `RT-202605-0001`。
- 点击结果：`records=44`，`uiSubmissions=46`，`apiResponses=94`，`browserErrors=0`。
- 最终状态：`RT-202605-0001` 为 `CLOSED`。
- 附件状态：`CONFIRMED=47`，`DRAFT=0`。
- 整改动作：`sms_rectification_flow_action=34`，每条动作均有独立 `action_no`。
- 绑定核对：`attachments_without_action=0`，本次整改动作附件均绑定同一条动作流水。
- 技术字段泄漏核对：截图文本未出现 `actionNo`、`attachmentNo`、`fileKey`、`evidenceKey`。
- 详情字段核对：
  - 报告标题：`PW真实点击自愿报告-845537`
  - 发生时间：`2026-05-25 02:30:00`
  - 发生地点：`浦东货站真实点击区`
  - 航班号：`CK9251`
  - 机号：`B-2525`
  - 货物类型：`普货`
  - 原因分析：`真实点击：原因分析-retry`
  - 整改计划：`真实点击：整改计划-retry`
  - 整改完成情况：`真实点击：整改结果-after-owner-reject`

## 136 部署与数据清理

- 环境：`172.16.10.136`，部署目录 `/home/sms/sms`，公网入口 `http://58.252.235.60:4175`。
- 发布包：`D:\sms\target\sms-flow-action-deploy-slim-20260527-155021.tar.gz`。
- 远端上传路径：`/home/sms/flow-action-deploy-source.tar.gz`。
- 远端安全部署脚本：`/home/sms/136-flow-action-safe-deploy.sh`。
- 远端备份目录：`/home/sms/backups/flow-action-20260527-164550`。
- 备份内容：MySQL dump、`.env`、当前源码包、附件目录清单。
- 已执行 schema 对齐和业务测试数据清理；保留用户、角色、组织、权限、字典、系统配置。
- 未执行 `docker compose down -v`、`docker volume rm`、`docker system prune --volumes`，未删除 `mysql-data` 或 `sms-attachments` volume。
- Docker build 成功：`cargo-air-sms:test`。
- 服务重启：`docker compose up -d sms-app sms-nginx`，`sms-db` 与 `sms-redis` 保持运行。
- 远端服务状态：
  - `sms-app` Up
  - `sms-db` Up
  - `sms-nginx` Up
  - `sms-redis` Up
- 远端健康检查：
  - `http://127.0.0.1:18080/actuator/health` 返回 `{"status":"UP"}`
  - `http://127.0.0.1:4175/` 返回 HTTP 200
  - `http://58.252.235.60:4175/actuator/health` 返回 `{"status":"UP"}`
  - `http://58.252.235.60:4175/` 返回 HTTP 200
- 远端清理后基线：`sms_report=0`，`sms_rectification_task=0`，`sms_rectification_flow_action=0`，`sms_attachment=0`。
- 字段核对：
  - `sms_rectification_flow_action.action_no` 存在。
  - `sms_rectification_task.cause_analysis` 存在。

## 136 公网视觉验收

- 环境：`http://58.252.235.60:4175`。
- 点击验收输出：`D:\sms\target\playwright-safety-flow-click-2026-05-27T09-14-33-807Z`。
- 样本：自愿报告 `SR-202605-0001`，整改任务 `RT-202605-0001`。
- 点击结果：`records=39`，`uiSubmissions=37`，`apiResponses=76`，`browserErrors=0`。
- 最终状态：`RT-202605-0001` 为 `CLOSED`。
- 远端 DB 核对：
  - 最新整改任务：`RT-202605-0001 / CLOSED`
  - `cause_analysis IS NOT NULL = 1`
  - `completion_summary IS NOT NULL = 1`
  - 附件状态：`CONFIRMED=38`，无 `DRAFT`
  - `sms_rectification_flow_action=34`
  - `flow_action` 总数与唯一 `action_no` 数均为 `34`
  - `RECTIFICATION_%` 已提交附件无缺失 action 绑定：`0`

## 关键截图

- 本地计划提交后：`D:\sms\target\playwright-safety-flow-click-2026-05-27T07-30-21-580Z\ui-submit-19-cargo.supervisor-提交整改计划-RT-202605-0001.png`
- 本地计划审批后：`D:\sms\target\playwright-safety-flow-click-2026-05-27T07-30-21-580Z\ui-submit-20-cargo.officelead-审批通过-RT-202605-0001.png`
- 本地结果提交后：`D:\sms\target\playwright-safety-flow-click-2026-05-27T07-30-21-580Z\ui-submit-30-cargo.supervisor-提交整改结果-RT-202605-0001.png`
- 本地再认证后：`D:\sms\target\playwright-safety-flow-click-2026-05-27T07-30-21-580Z\ui-submit-44-safety.auditor-提交再认证结果-RT-202605-0001.png`
- 本地关闭后：`D:\sms\target\playwright-safety-flow-click-2026-05-27T07-30-21-580Z\ui-submit-46-cargo.manager-关闭归档-RT-202605-0001.png`
- 136 关闭后：`D:\sms\target\playwright-safety-flow-click-2026-05-27T09-14-33-807Z\ui-submit-37-cargo.manager-关闭归档-RT-202605-0001.png`

## 结论

- 本地 MySQL 与 136 MySQL 均已完成旧业务测试数据清理。
- 整改动作文字、业务内容和附件已按独立 `action_no` 绑定并完成闭环验证。
- 负责人审批节点已按“不同意 / 同意”交互完成真实点击覆盖。
- 报告详情、整改详情、整改原因分析、整改计划、整改完成情况、流程记录和附件均完成公网真实点击闭环验收。

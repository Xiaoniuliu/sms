# 货运航空公司 SMS 系统总体架构实现说明

## 1. 架构落地方式

当前工程采用模块化单体实现方式：

- 一个 Spring Boot 主应用统一启动
- 按业务边界拆分模块包
- 模块之间只通过接口和服务层交互
- 一期不引入微服务治理、分布式事务和独立消息中间件

四层结构映射如下：

| 规划层次 | 当前工程实现 |
| --- | --- |
| 表现层 | `api controller` |
| 应用层 | 后续在各模块 `application` 包承接 |
| 领域层 | 后续在各模块 `domain` 包承接 |
| 数据层 | 当前用 `schema.sql` 定义起始结构，后续补 `repository` |

## 2. 一期核心流程映射

### 登录与身份

- `POST /api/auth/login`
- `POST /api/auth/dingtalk`

### 安全报告

- `POST /api/reports`
- `GET /api/reports/{reportNo}`

### 整改闭环

- `POST /api/rectifications/from-report/{reportNo}`
- `POST /api/rectifications/{taskNo}/feedback`
- `POST /api/rectifications/{taskNo}/verify`

### 钉钉集成

- `POST /api/integrations/dingtalk/sync/organizations`
- `POST /api/integrations/dingtalk/messages`
- `POST /api/integrations/dingtalk/todos`

## 3. 数据库起始对象

当前已初始化以下表：

- `sys_organization`
- `sys_user`
- `sys_role`
- `sms_report`
- `sms_report_attachment`
- `sms_rectification_task`
- `sms_rectification_evidence`
- `sms_process_record`
- `sms_dingtalk_message`
- `sms_dingtalk_todo`
- `sms_audit_log`

这些表覆盖了一期“登录/提报/分派/整改/验证/审计/钉钉触达”的主链路。

## 4. 演进方式

后续建议按以下顺序扩展：

1. 为一期对象补全实体、仓储、应用服务和真正的状态流转
2. 接入 PostgreSQL 和 Redis
3. 实现钉钉客户端、组织同步、待办回写和消息补偿
4. 增加风险管理、审核监察、事件调查模块
5. 最后扩展培训、绩效、报表和驾驶舱

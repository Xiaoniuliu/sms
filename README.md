# 货运航空 SMS 系统

这是一个面向货运航空场景的一期 SMS（Safety Management System）项目，当前聚焦最小闭环：

- 安全报告提报
- 初审
- 分派整改
- 整改反馈
- 验证关闭

当前开发与联调口径已经统一：

- 后端开发、前后端联调、流程闭环验证和验收一律使用真实 MySQL 8
- H2 已弃用；H2 或内存库结果不能作为修复、回归或验收通过依据
- `docker-compose.yml` 已与 MySQL 口径对齐
- Docker 测试发布必须保留 MySQL 数据卷和附件卷，禁止 `docker compose down -v`
- Docker 测试发布硬规则见 `docs/superpowers/specs/2026-05-21-docker-test-deployment-rules.md`

## 当前落地内容

- Spring Boot 3 + Java 17 后端骨架
- 模块化单体包结构
- 一期核心表结构与 MySQL 初始化脚本
- 报告与整改主链路 application service
- 前端 Vite + React + TypeScript 管理端
- 报告中心、整改工作台的真实接口联调
- 基础集成测试与前端构建验证

## 核心模块

- `identity`：当前用户、组织树、用户查询
- `report`：报告列表、详情、初审、分派
- `rectification`：整改任务列表、反馈、验证
- `support`：字典、附件策略、审计等支撑能力预留
- `shared`：统一响应与异常处理

## 运行方式

本地后端运行必须启用 MySQL profile：

```bash
$env:SERVER_PORT='8080'
$env:SMS_DB_USERNAME='root'
$env:SMS_DB_PASSWORD='admin123'
mvn -DskipTests "-Dspring-boot.run.profiles=mysql" spring-boot:run
```

使用 Docker Compose 启动 MySQL 联调环境：

```bash
docker compose up --build
```

测试服务器更新应用时优先使用：

```bash
docker compose build sms-app
docker compose up -d
```

不要在测试服务器执行 `docker compose down -v`，否则会删除 MySQL 和附件持久化数据。

前端本地运行：

```bash
cd frontend
npm install
npm run dev
```

前端通过 Vite `/api` 代理访问后端接口，默认代理到 `http://127.0.0.1:8080`。

## 关键验证

后端测试：

```bash
mvn test -Dspring.profiles.active=mysql
```

如果某个 isolated test 仍临时使用 H2，只能作为补充信号；任何流程闭环、接口联调、修复验收都必须重新在 MySQL 上验证。

前端构建：

```bash
cd frontend
npm run build
```

MySQL 手工闭环建议顺序：

1. 打开报告列表并进入详情。
2. 对 `SUBMITTED` 报告执行初审通过，确认进入 `UNDER_REVIEW`。
3. 对 `UNDER_REVIEW` 报告执行分派，确认生成整改任务并进入 `ASSIGNED`。
4. 在整改页找到任务并提交整改反馈，确认任务进入 `PENDING_VERIFICATION`。
5. 执行验证通过，确认整改任务 `CLOSED`，报告 `CLOSED`。
6. 执行验证驳回，确认整改任务回到 `RECTIFYING`，报告回到 `ASSIGNED`。
7. 回看报告详情，确认时间线新增记录且文案正常。

## 文档入口

- `NEXT-STEP-HANDOFF.md`
- `docs/sms-phase1-database-design.md`
- `docs/sms-phase1-api-design.md`
- `sql/mysql/001_sms_phase1_init.sql`

## 当前不纳入一期范围

- 钉钉待办、消息通知、组织同步真实集成
- 风险管理、审核监察、培训管理等外围模块
- 附件能力的进一步增强
- 分页、排序、筛选增强

## 2026-04-21 最新补充

- 已完成最小钉钉登录入口：
  - 保留本地账号登录
  - 新增钉钉登录入口
  - 新增用户映射表 `sms_dingtalk_user_map`
  - 支持 mock 开关与 mock 账号快捷登录
- 当前仍未接真实钉钉授权回调，因此本地联调阶段暂不需要真实 `appKey/appSecret`

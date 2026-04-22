# SMS 项目接手说明

## 1. 当前结论

当前项目已经完成一期主链路的大部分核心能力，并且代码、文档、菜单、权限和主要前端页面口径基本一致。

当前真实状态：
- 一期主流程已经升级为“内部流转 + 双审批”模型
- 后端 Spring Boot 主链路已实现并通过测试
- 前端已接通报告中心、整改任务台、部门处理台、安全验证、我的待办、我的报告、三类报告提交页
- 一期菜单结构、权限编码、数据库初始化数据、前后端权限链路已经打通
- 登录页当前为演示模式，支持本地会话用户名切换
- 匿名报告支持公共入口
- 强制报告基于 AACM Occurrence Report Page 1 模板，已落地为结构化表单

当前验证结果：
- `mvn test` 已通过
- 前端 `node .\node_modules\typescript\bin\tsc -b` 已通过
- 前端 `node D:\sms\frontend\node_modules\vite\bin\vite.js build` 已通过

## 2. 已完成范围

### 2.1 文档

以下文档已存在且已对齐到一期最新口径：
- `D:\sms\2026-04-20-sms-design.md`
- `D:\sms\2026-04-20-sms-development-roadmap.md`
- `D:\sms\docs\sms-phase1-api-design.md`
- `D:\sms\docs\sms-phase1-database-design.md`
- `D:\sms\docs\sms-phase1-permission-design.md`
- `D:\sms\docs\sms-phase1-mandatory-report-fields.md`
- `D:\sms\docs\sms-phase1-mandatory-report-form-layout.md`

### 2.2 后端

路径：
- `D:\sms\src\main\java\com\cargoair\sms`

已完成：
- 报告主链路已升级为：
  - 初审
  - 分派责任部门接口人
  - 部门接收
  - 内部分发
  - 整改计划提交
  - 计划审批
  - 整改结果提交
  - 完工审批
  - 安全验证
  - 关闭
- 报告与整改任务状态联动已实现
- 处理记录、反馈记录、审批记录已扩展
- RBAC 基础表、菜单、权限、角色权限初始化已实现
- `/api/auth/me` 已返回权限集
- 后端接口已接入权限校验
- 强制报告 `MANDATORY` 类型与 `report_meta` 存储已实现
- 匿名提交已支持无显式 `X-Username`

### 2.3 前端

路径：
- `D:\sms\frontend`

已完成：
- 正式菜单结构已落地
- 登录页演示壳子已完成
- 匿名公共入口已接通
- 核心页面已联调：
  - `ReportsPage.tsx`
  - `RectificationsPage.tsx`
  - `MyTodosPage.tsx`
  - `MyReportsPage.tsx`
  - `ReportSubmissionPage.tsx`
- 首页已重构为可扩展门户骨架
- 强制报告详情已支持完整只读回显
- 前端权限控制已打通：
  - 菜单权限
  - 页面权限
  - 动作按钮权限

## 3. 当前菜单确认结果

一期正式菜单为 5 个父菜单：
- `首页`
- `安全报告`
- `整改闭环`
- `基础数据`
- `系统管理`

子菜单 / 入口如下：
- `首页`
  - `工作台`
  - `我的待办`
  - `我的报告`
- `安全报告`
  - `自愿报告`
  - `强制报告`
  - `匿名报告`
  - `报告中心`
- `整改闭环`
  - `整改任务台`
  - `部门处理台`
  - `安全验证`
- `基础数据`
  - `组织机构`
  - `用户管理`
  - `角色权限`
  - `字典配置`
  - `编号规则`
- `系统管理`
  - `操作日志`
  - `消息模板`

约定：
- `报告详情`、`整改详情` 等不做独立菜单
- `部门处理台` 统一承载接收、分发、计划审批、完工审批

## 4. 强制报告模板确认结果

来源：
- AACM `Occurrence Report`

范围：
- 一期只实现当前确认图片中的 `Page 1`

实现原则：
- 分组单页
- 核心必填
- 不做纸面像素复刻
- 专属字段进入 `report_meta` / `extraFields`
- 报告类型使用 `MANDATORY`

已配套文档：
- `D:\sms\docs\sms-phase1-mandatory-report-fields.md`
- `D:\sms\docs\sms-phase1-mandatory-report-form-layout.md`

## 5. 2026-04-21 最新前端收口进度

这一轮新增完成：
- 清理了前端主要用户可见乱码文案
- 统一了以下页面的文案与视觉风格：
  - `D:\sms\frontend\src\pages\LoginPage.tsx`
  - `D:\sms\frontend\src\components\AppShell.tsx`
  - `D:\sms\frontend\src\components\home\HomeStatsSection.tsx`
  - `D:\sms\frontend\src\components\home\HomePrimaryCards.tsx`
  - `D:\sms\frontend\src\components\home\HomeExtensionCards.tsx`
  - `D:\sms\frontend\src\components\home\HomeArchitectureCard.tsx`
  - `D:\sms\frontend\src\pages\ReportsPage.tsx`
  - `D:\sms\frontend\src\pages\RectificationsPage.tsx`
  - `D:\sms\frontend\src\pages\MyTodosPage.tsx`
  - `D:\sms\frontend\src\pages\MyReportsPage.tsx`
  - `D:\sms\frontend\src\pages\ReportSubmissionPage.tsx`
- 将 `D:\sms\frontend\src\pages\SettingsPage.tsx` 从正式页骨架升级为真实数据页：
  - `组织机构` 接入真实组织树
  - `用户管理` 接入真实用户列表与组织筛选
  - `角色权限` 接入真实角色与权限包
  - `字典配置` 接入真实字典类型与字典项
  - `编号规则` 接入真实规则样例
  - `操作日志` 接入真实审计日志
  - `消息模板` 接入真实模板与变量占位
- 将 `D:\sms\frontend\src\pages\FlowShowcasePage.tsx` 升级为真正的 Mermaid 图表展示
- 为流程页补充来源文档文件路径、章节说明与复制来源操作
- 已新增本地 MySQL 对齐脚本：
  - `D:\sms\ops\mysql\align-local-schema.sql`
  - `D:\sms\ops\mysql\fix-local-garbled-data.sql`

当前视觉统一完成度：
- 已完成
  - 登录页
  - 系统壳子
  - 首页
  - 报告中心
  - 整改任务工作台
  - 三类报告提交页
  - 基础数据页
  - 系统管理页
  - 流程展示页
- 尚未正式完成
  - 配置类页面的最终视觉语言

当前判断：
- 项目可以继续开发
- 本轮不是半成品中断状态
- 刚完成的整改页与报告提交页已重新通过 `tsc -b` 和 `vite build`
- 后端已重新通过 `mvn test`
- 本地 `3306` MySQL 已完成页面联调用的结构对齐，`auth / system-config / reports / rectifications` 接口已回归通过

## 6. 当前明确未做

以下内容当前明确未做或未正式落地：
- 钉钉真实登录
- 钉钉待办
- 钉钉消息通知
- 钉钉组织同步真实集成
- 风险管理模块
- 审核监察模块
- 培训管理模块
- 报表中心
- 驾驶舱
- 正式附件中心
- 高级筛选 / 分页 / 排序增强

## 7. 当前剩余工作

除钉钉集成外，一期还剩的重点：

### 7.1 页面与后台配置完成度
- 基础数据真实数据页已接通
  - `组织机构`
  - `用户管理`
  - `角色权限`
  - `字典配置`
  - `编号规则`
- 系统管理真实数据页已接通
  - `操作日志`
  - `消息模板`
- 后续可继续补全真正的新增 / 编辑 / 停用维护动作

### 7.2 平台能力
- 登录从演示模式升级为正式认证
- 附件中心正式化
- MySQL 场景页面级回归已完成一轮
  - 使用本地 `3306`
  - 已补本地对齐脚本与中文数据修正脚本
  - 现阶段仍建议后续补一轮页面可视化手工走查

### 7.3 可继续打磨但不阻塞演示
- 列表页高级筛选、分页、排序
- 细节交互统一
- 首页扩展卡片接真实数据
- 页面视觉继续收口，尤其将基础数据页、系统管理页、流程展示页进一步统一为更正式的“流程中心”风格

## 8. 建议下一步顺序

建议优先顺序：
1. 继续升级登录认证与附件能力
2. 对基础数据 / 系统管理补真正的新增编辑维护动作
3. 再补一轮页面可视化走查与交互细节收口

如果下个会话继续前端，最合适的切入点是：
- `D:\sms\frontend\src\pages\SettingsPage.tsx`
- `D:\sms\frontend\src\pages\FlowShowcasePage.tsx`
- 配套的新增 / 编辑 / 停用维护动作实现

## 9. 关键文件

后端关键文件：
- `D:\sms\src\main\java\com\cargoair\sms\report\application\ReportApplicationService.java`
- `D:\sms\src\main\java\com\cargoair\sms\rectification\application\RectificationApplicationService.java`
- `D:\sms\src\main\java\com\cargoair\sms\identity\application\AccessControlService.java`
- `D:\sms\src\main\resources\schema.sql`
- `D:\sms\src\main\resources\data.sql`
- `D:\sms\sql\mysql\001_sms_phase1_init.sql`

前端关键文件：
- `D:\sms\frontend\src\App.tsx`
- `D:\sms\frontend\src\components\AppShell.tsx`
- `D:\sms\frontend\src\pages\LoginPage.tsx`
- `D:\sms\frontend\src\pages\DashboardPage.tsx`
- `D:\sms\frontend\src\pages\ReportsPage.tsx`
- `D:\sms\frontend\src\pages\RectificationsPage.tsx`
- `D:\sms\frontend\src\pages\ReportSubmissionPage.tsx`
- `D:\sms\frontend\src\pages\MyTodosPage.tsx`
- `D:\sms\frontend\src\pages\MyReportsPage.tsx`
- `D:\sms\frontend\src\lib\sms-access.ts`
- `D:\sms\frontend\src\lib\sms-api.ts`
- `D:\sms\frontend\src\lib\sms-types.ts`
- `D:\sms\frontend\src\lib\sms-display.ts`

## 10. 2026-04-21 补充：流程展示菜单

本轮已在 `系统管理` 下新增子菜单 `流程展示`，用于集中展示文档中的 Mermaid 流程图，便于演示和方案对齐。

当前前端落地点：
- `D:\sms\frontend\src\pages\FlowShowcasePage.tsx`
- `D:\sms\frontend\src\lib\sms-access.ts`
- `D:\sms\frontend\src\App.tsx`

当前已收录的流程图：
- FRD 安全信息报告流程
- 风险管理流程
- 安全审核监督流程

实现口径：
- 不额外引入 Mermaid 前端依赖
- 页面内采用统一卡片 + 流程预览 + Mermaid 原文折叠展示
- 一期主链路展示口径已更新并对齐到 FRD `2026-04-20-sms-design.md / 4.1 安全信息报告流程`
- 后续若有新的 Mermaid 图，直接在 `FlowShowcasePage.tsx` 的流程数组中追加即可
## 11. 2026-04-21 晚间补充

本轮已继续推进一期收口，新增完成：

- 最小正式登录
  - 后端登录已替换为真实用户名/密码校验 + 服务端会话 token
  - 前端从“只记用户名”升级为“保存 token + username”
  - `/api/auth/me` 已支持 `Authorization: Bearer <token>`
  - 兼容保留 `X-Username` 入口，但不再默认静默回落到 `sms.admin`
  - 本地 `3306` 的 `sys_user.password_hash` 已对齐为 `Sms@123456`

- 附件中心正式化
  - `FileController` 已从占位返回升级为真实文件系统存储
  - 已支持列表、上传、下载、策略接口
  - 前端已新增 `D:\sms\frontend\src\components\AttachmentCenter.tsx`
  - 报告详情、整改详情、整改计划/结果证据键区域已接入附件中心

- 关键列表基础筛选 / 分页 / 排序
  - `ReportsPage.tsx`
  - `RectificationsPage.tsx`
  - `MyReportsPage.tsx`
  - `MyTodosPage.tsx`

- 基础数据 / 系统管理动作
  - 后端已补最小新增 / 编辑 / 停用接口：
    - 字典类型 / 字典项
    - 编号规则
    - 消息模板
  - 前端 `SettingsPage.tsx` 已补最小动作入口，当前采用浏览器 prompt / confirm 方式完成闭环
  - 组织 / 用户 / 角色 当前仍以只读查看为主

- MySQL 3306 回归
  - 已确认登录接口返回新 token 结构
  - 已确认附件策略接口返回 filesystem 配置
  - 已确认 mysql profile 下 `system-config/number-rules` 可返回真实数据

本轮验证结果：

- `mvn test` 通过
- `npm.cmd run build` 通过
- mysql profile 下 `8080` 端口已完成登录 / 系统配置 / 附件接口抽查

当前剩余的一期缺口：

- 当前一期范围内的剩余缺口已收口完成
- 钉钉真实登录 / 待办 / 消息 / 组织同步仍按既定范围放在后续阶段

## 12. 2026-04-21 深夜补充：钉钉最小登录入口

本轮已按“本地账号保留 + 钉钉登录并行入口”的方案，完成一期所需的最小钉钉登录底座，范围明确控制在登录入口、用户映射、mock 开关，不提前展开待办、消息和组织同步。

新增完成：

- 钉钉登录入口
  - `D:\sms\src\main\java\com\cargoair\sms\identity\api\AuthController.java`
  - 新增 `GET /api/auth/dingtalk/options`
  - 升级 `POST /api/auth/dingtalk`
- 钉钉用户映射表落地
  - `D:\sms\src\main\java\com\cargoair\sms\dingtalk\domain\DingTalkUserMapEntity.java`
  - `D:\sms\src\main\java\com\cargoair\sms\dingtalk\repository\DingTalkUserMapRepository.java`
  - `D:\sms\sql\mysql\001_sms_phase1_init.sql`
  - `D:\sms\ops\mysql\align-local-schema.sql`
- mock / 开关能力
  - `D:\sms\src\main\java\com\cargoair\sms\config\ArchitectureProperties.java`
  - `D:\sms\src\main\resources\application.yml`
  - 已支持：
    - `sms.dingtalk.enabled`
    - `sms.dingtalk.mock-enabled`
    - `sms.dingtalk.mock-prefix`
- 前端登录页并行入口
  - `D:\sms\frontend\src\pages\LoginPage.tsx`
  - 保留本地账号登录
  - 新增钉钉登录卡片
  - mock 模式下可直接选择映射账号快捷登录

当前实现口径：

- 本地账号登录仍作为开发 / 测试 / 管理兜底入口
- 钉钉 mock 登录通过映射表查找 SMS 用户，再复用现有服务端 session token 机制
- 当前未接真实钉钉 authCode 换取用户身份
- 当前未接钉钉待办 / 钉钉消息
- 当前未接钉钉组织同步，组织同步明确放到下一步

本轮验证结果：

- `mvn test` 通过
- `npm.cmd run build` 通过
- 本地 `3306` 已完成 `sms_dingtalk_user_map` 建表与 4 条种子映射核对
- `D:\sms\ops\mysql\align-local-schema.sql` 已改为可重复执行的本地对齐脚本

如果下一轮进入真实钉钉联调，再向业务侧索取以下配置即可：

- `appKey`
- `appSecret`
- `callbackToken`
- 回调地址 / 应用类型确认
- 后续若做待办与消息，再补 `agentId`

## 13. 2026-04-21 收口补充：一期剩余事项完成

本轮已继续完成上一版 handoff 中剩余的一期事项，并在 mysql `3306` 场景下做了实机回归。

新增完成：

- 组织 / 用户 / 角色维护闭环
  - 组织新增、编辑、停用已在后端和前端动作入口打通
  - 用户新增、编辑、停用已在后端和前端动作入口打通
  - 角色新增、编辑、停用已在后端和前端动作入口打通
  - 状态字段已透出到组织树与角色列表，便于前端正式展示
- 报告提交页附件接入
  - `D:\sms\frontend\src\pages\ReportSubmissionPage.tsx`
  - 提交前新增草稿附件区，上传到 `report-draft/<draftNo>`
  - 提交成功时后端自动迁移到 `report/<reportNo>`
  - `sms_report_attachment` 已同步落库
- mysql profile 稳定性补齐
  - `GET /api/auth/dingtalk/options` 在 mysql profile 下已确认正常返回
  - `POST /api/auth/dingtalk` mock 登录已确认正常
  - `application-mysql.yml` 的本地附件目录已调整到 `D:\sms\.local` 范围内相对路径
- 脏数据清理
  - `D:\sms\ops\mysql\fix-local-garbled-data.sql` 已补充本轮回归中发现的 `?` 脏数据修复
  - 已确认本轮回归生成的组织 / 用户 / 角色 / 报告标题脏数据已清理

本轮回归结果：

- `mvn test` 通过
- `npm.cmd run build` 通过
- mysql `3306` + `18082` 回归通过以下关键链路：
  - 钉钉 mock 选项获取
  - 钉钉 mock 登录
  - 本地账号登录
  - 组织新增 / 编辑 / 停用
  - 用户新增 / 编辑 / 停用
  - 角色新增 / 编辑 / 停用
  - 草稿附件上传 -> 报告提交 -> 附件迁移 -> 附件落库

当前判断：

- 若按当前确认范围口径，一期除“真实钉钉集成”这条后续支线外，已完成收口
- 仍建议后续再补一轮浏览器侧可视化手工走查，重点确认中文输入在浏览器真实提交路径下的显示效果

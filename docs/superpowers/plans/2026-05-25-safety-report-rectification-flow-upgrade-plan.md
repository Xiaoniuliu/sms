# 安全信息报告与独立整改模块升级实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**目标：** 将安全信息报告的初审分流、责任分发和整改闭环升级为可复用流程；其中整改流程独立打包为“整改模块”，供自愿报告、审核问题、事件措施、风险措施等后续模块直接发起整改流转，不再重复建设整改链路。

**架构：** 报告模块只负责报告提交、信息管理员初审、启动强制报告/风险评估/事件调查、责任部门分发；当自愿报告需要整改时，通过统一入口创建整改来源并转入独立整改模块。整改模块负责计划提交、处室负责人审批计划、安全处室负责人审批计划、整改实施、完工审批、系统接口人判断、系统负责人审批、安全系统接口人分发指派、安全审计员再认证、处室负责人审批、系统负责人关闭审批和关闭归档。跨模块关系统一写入 `sms_business_relation`，整改审批/判断/再认证记录统一写入 `sms_rectification_verify`。

**技术栈：** Java 17, Spring Boot 3.3, Spring Data JPA, MySQL 8, React 18, TypeScript, Vite, SMS wrapper components, Playwright。

---

## 0. 本计划硬规则

- 后端、集成、验收必须使用真实 MySQL profile；H2 只能作为补充单元测试信号。
- 前端不得展示 `sys_user.id`、数据库主键、`actionNo`、`attachmentNo`、`fileKey`、`evidenceKey` 等内部技术字段。
- 角色验收按 9 个业务点击角色执行：报告提交人、信息管理员、系统接口人、普通责任人、处室负责人、安全处室负责人、系统负责人、安全系统接口人、安全审计员。
- 本期固定由 `cargo.supervisor` 同时承担“报告提交人”和“普通责任人”，因此正式验收至少需要覆盖 8 个登录账号/身份；若未来完全隔离权限，可扩展为 9 个独立账号。
- 现有基础账号继续保留：`sms.admin`、`cargo.contact`、`cargo.supervisor`、`cargo.officelead`、`cargo.manager`；新增安全侧角色建议补齐 `safety.officelead`、`safety.contact`、`safety.auditor` 或等价权限账号。
- 对外角色名称统一以本计划 3.1 和 3.4 的 9 个业务角色为准；历史旧称只作为迁移扫描对象，不作为页面展示、按钮名称或验收角色。
- 不从前端发明新按钮；每个新增按钮必须有后端 endpoint、权限、状态流转同时支撑。
- 整改流程必须独立为公共模块；报告、审核、事件、风险只能通过来源适配器创建整改任务，不复制整改流程。
- 后续部署测试环境前必须备份 MySQL；不得执行 `docker compose down -v`；不得删除 MySQL 或附件卷。
- 执行阶段不要自动提交，除非用户明确要求；每个阶段用 `git diff --check` 和状态检查点确认。

## 1. 视觉流程

### 1.1 安全信息报告初审与转模块

```mermaid
flowchart TD
    A["提交报告"] --> B["信息管理员初审"]
    B --> C{"是否有效"}
    C -->|无效| D["说明原因后关闭\nreportStatus=VOIDED"]
    C -->|有效| E{"是否启动强制报告/风险评估/事件调查"}
    E -->|启动强制报告| F["创建关联强制报告\nMANDATORY_FORM_PENDING"]
    E -->|启动风险评估| G["创建关联风险记录"]
    E -->|启动事件调查| H["创建关联事件调查"]
    F --> I["转至系统强制报告模块"]
    G --> J["转至风险评估模块"]
    H --> K["转至事件调查模块"]
    I --> L["信息管理员补齐强制报告表单"]
    L --> M["强制报告进入完整流程\nreportStatus=SUBMITTED"]
    E -->|三项均否| N["信息管理员分派责任部门 / 系统接口人 / 处室负责人"]
    N --> O["创建整改来源\n转入独立整改模块"]
    F --> Z["自愿报告关闭归档\nreportStatus=CLOSED"]
    G --> Z
    H --> Z
```

### 1.2 独立整改模块闭环流程

```mermaid
flowchart TD
    A["整改模块接收来源任务"] --> B["系统接口人接收"]
    B --> C{"是否本系统责任问题"}
    C -->|否| D["退回责任重新分发"]
    D --> B
    C -->|是| E["系统接口人内部分派责任人"]
    E --> F["责任人提交整改计划"]
    F --> G["处室负责人审批计划"]
    G -->|驳回| F
    G -->|通过| G1["安全处室负责人审批计划"]
    G1 -->|驳回| F
    G1 -->|通过| H["责任人整改实施"]
    H --> I["提交整改结果与证据"]
    I --> J["处室负责人审批完工"]
    J -->|驳回| H
    J -->|通过| K["系统接口人判断"]
    K -->|不通过| J
    K -->|通过| L["系统负责人审批"]
    L -->|驳回| H
    L -->|通过| M["安全系统接口人分发指派"]
    M --> N["安全审计员再认证"]
    N -->|驳回| K
    N -->|通过| O["处室负责人审批"]
    O -->|驳回| N
    O -->|通过| P["系统负责人关闭审批"]
    P -->|驳回| N
    P -->|通过| Q["关闭归档"]
```

### 1.3 非本系统责任退回

```mermaid
stateDiagram-v2
    [*] --> PENDING_ACCEPT
    PENDING_ACCEPT --> PENDING_INTERNAL_ASSIGN: 本系统责任
    PENDING_ACCEPT --> RETURNED_TO_ASSIGNMENT: 非本系统责任
    RETURNED_TO_ASSIGNMENT --> PENDING_ASSIGNMENT: 回到三项均否后的分发节点
    PENDING_ASSIGNMENT --> PENDING_ACCEPT: 信息管理员重新分派责任部门/系统接口人/处室负责人
```

## 2. 已锁定产品决策

- 初审无效：`REJECT` 必须填写原因，并将自愿报告关闭归档。
- 初审有效：只有 `startMandatoryReport`、`startRiskAssessment`、`startEventInvestigation` 三项都为 false 时，自愿报告才继续责任分发。
- 启动强制报告：创建关联强制报告，转至系统强制报告模块，自愿报告关闭归档。
- 启动风险评估：创建关联风险评估，转至风险评估模块，自愿报告关闭归档。
- 启动事件调查：创建关联事件调查，转至事件调查模块，自愿报告关闭归档。
- 多个启动项同时选择时，在同一个事务内创建所有下游业务记录，然后自愿报告只关闭归档一次。
- 三项均否后，信息管理员只做责任部门、系统接口人、处室负责人分发；后续整改动作全部进入独立整改模块。
- 系统接口人判断“非本系统责任”时，流程回到责任重新分发节点，不回到信息管理员初审，也不直接关闭。
- 整改模块对所有来源统一生效：`REPORT`、`AUDIT_FINDING`、`EVENT_ACTION`、后续可扩展 `RISK_ACTION`。
- 安全系统接口人只负责分发指派安全审计员，不做再认证结论。
- 安全审计员负责再认证，通过后进入处室负责人审批，驳回后回到系统接口人判断节点。
- 处室负责人审批位于安全审计员再认证之后；通过后进入系统负责人关闭审批，驳回后回到安全审计员再认证节点。
- 系统负责人关闭审批是关闭归档前的最后节点；通过后关闭归档，驳回后回到安全审计员再认证节点。

## 3. 角色与权限设计

### 3.1 角色命名口径

| 业务显示角色 | 当前技术角色/账号 | 本期处理方式 | 说明 |
| --- | --- | --- | --- |
| 报告提交人 | `REPORTER` / `cargo.supervisor` | 本期固定与普通责任人共用账号 | 负责提交自愿报告和报告提交附件；验收时作为独立业务角色记录 |
| 信息管理员 | `SAFETY_ADMIN` / `sms.admin` | 保留技术码，修改显示名 | 负责报告初审、启动下游模块、责任分发、补齐强制报告表单 |
| 系统接口人 | `DEPARTMENT_CONTACT` / `cargo.contact` | 保留技术码，修改显示名 | 负责接收整改来源、判断是否本系统责任、内部分派责任人、完工后系统接口判断 |
| 普通责任人 | `RECTIFICATION_OWNER` / `cargo.supervisor` | 保持不变 | 负责提交整改计划、整改实施、提交整改结果与证据 |
| 处室负责人 | `OFFICE_LEADER` / `cargo.officelead` | 保持不变 | 负责计划审批、完工审批、再认证后处室审批 |
| 安全处室负责人 | 建议新增 `SAFETY_OFFICE_LEADER` / `safety.officelead` | 正式验收建议独立账号；开发自测可临时由 `sms.admin` 兼任 | 处室负责人审批计划通过后的安全处室复核 |
| 系统负责人 | `DEPARTMENT_MANAGER` / `cargo.manager` | 明确用于系统负责人审批 | 本期不再作为默认计划/完工审批人，承担系统负责人审批和系统负责人关闭审批 |
| 安全系统接口人 | 建议新增 `SAFETY_SYSTEM_CONTACT` / `safety.contact` | 正式验收建议独立账号；开发自测可临时由 `sms.admin` 兼任 | 只负责分发指派安全审计员 |
| 安全审计员 | 建议新增 `SAFETY_AUDITOR` / `safety.auditor` | 正式验收必须覆盖具备再认证权限的账号 | 负责安全再认证，不负责分发和最终关闭 |

### 3.2 权限矩阵

| 权限码 | 权限名称 | 建议绑定角色 | 作用范围 |
| --- | --- | --- | --- |
| `sms:report-center:review-initial` | 信息报告初审 | 信息管理员 | 有效/无效判断 |
| `sms:report-center:start-mandatory` | 启动强制报告 | 信息管理员 | 创建关联强制报告并关闭自愿报告 |
| `sms:report-center:start-risk` | 启动风险评估 | 信息管理员 | 创建关联风险评估并关闭自愿报告 |
| `sms:report-center:start-event` | 启动事件调查 | 信息管理员 | 创建关联事件调查并关闭自愿报告 |
| `sms:report-center:assign-responsibility` | 分派责任部门与接口人 | 信息管理员 | 三项均否后的责任分发 |
| `sms:report-center:complete-mandatory-form` | 补齐强制报告表单 | 信息管理员 | 关联强制报告进入强制报告完整流程 |
| `sms:rectification:create-source` | 创建整改来源 | 信息管理员、审核管理员、事件管理员、风险管理员 | 各业务模块转入整改模块 |
| `sms:rectification:accept` | 接收整改来源 | 系统接口人 | 判断是否本系统责任 |
| `sms:rectification:internal-dispatch` | 内部分派责任人 | 系统接口人 | 指派普通责任人 |
| `sms:rectification:submit-plan` | 提交整改计划 | 普通责任人 | 提交计划和计划附件 |
| `sms:rectification:approve-plan` | 审批整改计划 | 处室负责人 | 通过进入安全处室负责人审批计划，驳回回到提交计划 |
| `sms:rectification:safety-office-approve-plan` | 安全处室负责人审批计划 | 安全处室负责人 | 通过进入实施，驳回回到提交计划 |
| `sms:rectification:submit-result` | 提交整改结果 | 普通责任人 | 提交整改结果与证据 |
| `sms:rectification:approve-completion` | 审批完工 | 处室负责人 | 通过进入系统接口人判断，驳回回到实施 |
| `sms:rectification:system-judge` | 系统接口人判断 | 系统接口人 | 通过进入系统负责人审批，不通过回到完工审批 |
| `sms:rectification:system-owner-approve` | 系统负责人审批 | 系统负责人 | 通过进入安全系统接口人分发，驳回回到实施 |
| `sms:rectification:assign-auditor` | 分发指派安全审计员 | 安全系统接口人 | 指派再认证人 |
| `sms:rectification:auditor-certify` | 安全审计员再认证 | 安全审计员 | 通过进入处室负责人审批，驳回回到系统接口人判断 |
| `sms:rectification:office-leader-final-approve` | 处室负责人审批 | 处室负责人 | 通过进入系统负责人关闭审批，驳回回到安全审计员再认证 |
| `sms:rectification:system-owner-close-approve` | 系统负责人关闭审批 | 系统负责人 | 通过关闭归档，驳回回到安全审计员再认证 |

### 3.3 权限落地原则

- 本期优先新增细粒度权限码，不强制重命名现有 `SAFETY_ADMIN`、`DEPARTMENT_CONTACT` 等技术角色码。
- 页面菜单使用“报告中心 / 整改任务台 / 部门处理台 / 安全侧处理”展示名；其中“安全侧处理”页面承载安全处室负责人审批计划、安全系统接口人分发、安全审计员再认证和后续关闭前审批入口。按钮显隐必须看新权限码、当前处理人和后端 `allowedTransitions`。
- 若后续新增独立账号，可新增 `SAFETY_SYSTEM_CONTACT`、`SAFETY_AUDITOR`、`SAFETY_OFFICE_LEADER` 角色。
- 开发自测允许临时由 `sms.admin` 兼任信息管理员、安全系统接口人、安全处室负责人，由 `cargo.supervisor` 兼任报告提交人和普通责任人；但“追求目标”正式流程验收必须按本计划 3.4 的实际业务角色逐个登录或逐个切换身份点击，并记录每个业务角色的账号、按钮和下一状态。
- 不允许用“角色名称字符串”判断按钮权限；必须使用权限码、当前节点负责人、当前任务 assignee 字段共同判断。

### 3.4 追求目标验收角色统计

本流程正式验收按业务角色统计为 **9 个点击角色**。本期固定由 `cargo.supervisor` 兼任“报告提交人”和“普通责任人”，因此正式验收至少需要覆盖 **8 个登录账号/身份**；验收记录中必须分别记录两个业务身份的点击动作。若后续要完全隔离权限，可准备 9 个独立测试账号。

| 序号 | 验收点击角色 | 建议测试账号 | 账号口径 | 必须点击的动作 |
| --- | --- | --- | --- | --- |
| 1 | 报告提交人 | `cargo.supervisor` | 本期固定与普通责任人兼任 | 提交自愿报告、上传报告提交附件、提交前确认附件 |
| 2 | 信息管理员 | `sms.admin` | 正式验收建议只承担信息管理员动作 | 初审、无效关闭、启动强制报告/风险评估/事件调查、三项均否后的责任分发、强制报告表单补齐 |
| 3 | 系统接口人 | `cargo.contact` | 不建议兼任其他整改审批角色 | 接收整改来源、判断非本系统责任退回、内部分派责任人、完工后的系统接口人判断 |
| 4 | 普通责任人 | `cargo.supervisor` | 本期固定与报告提交人兼任 | 提交整改计划、整改实施、提交整改结果与证据 |
| 5 | 处室负责人 | `cargo.officelead` | 不得被系统负责人替代为默认链路 | 审批整改计划、审批完工、再认证后的处室负责人审批 |
| 6 | 安全处室负责人 | `safety.officelead` | 正式验收建议独立；开发自测可临时由 `sms.admin` 兼任 | 处室负责人审批计划通过后的安全处室负责人审批计划 |
| 7 | 系统负责人 | `cargo.manager` | 不得替代处室负责人默认审批 | 系统负责人审批、系统负责人关闭审批 |
| 8 | 安全系统接口人 | `safety.contact` | 正式验收建议独立；开发自测可临时由 `sms.admin` 兼任 | 分发指派安全审计员 |
| 9 | 安全审计员 | `safety.auditor` | 不得兼任安全系统接口人 | 安全审计员再认证，通过或驳回 |

验收规则：

- 最终验收报告按 9 个业务角色列出登录账号、点击页面、按钮名称、提交结果和下一状态。
- 若某个业务角色临时由同一账号兼任，验收记录必须写清楚“账号相同、业务角色不同、权限不同、当前节点不同”。
- 正式验收不能用 `sms.admin` 一路点完安全侧全部节点作为通过依据；`sms.admin` 临时兼任安全侧角色只能作为开发自测或缺账号时的临时冒烟。
- 前端按钮显隐必须由后端 `allowedTransitions`、权限码和当前处理人共同决定；不能因为同一账号兼任多个角色而显示不属于当前节点的按钮。

## 4. 接口与数据形态

### 4.1 报告初审 Payload

扩展 `POST /api/reports/{reportNo}/review`：

```json
{
  "reviewer": "10001",
  "decision": "APPROVE",
  "comment": "初审通过，需同步启动风险评估和事件调查。",
  "startMandatoryReport": true,
  "startRiskAssessment": true,
  "startEventInvestigation": true,
  "risk": {
    "hazardNo": "",
    "departmentCode": "",
    "officeCode": "",
    "ownerUsername": "",
    "managerUsername": "",
    "description": "由安全信息报告初审转风险。"
  },
  "event": {
    "eventTitle": "由安全信息报告转事件调查",
    "eventLevel": "GENERAL",
    "eventCategory": "SAFETY_REPORT",
    "departmentCode": "",
    "officeCode": "",
    "description": "由安全信息报告初审启动事件调查。"
  },
  "attachmentNos": []
}
```

响应增加 `linkedMandatoryReportNo`、`linkedRiskNo`、`linkedEventNo`、`linkedRectificationTaskNo`、`relations`。

当三项启动标志任一为 true 时，不创建整改任务，原自愿报告关闭归档；当三项均为 false 时，进入责任分发，分发完成后通过整改模块入口创建整改任务。

### 4.2 强制报告表单补齐

新增 `POST /api/reports/{reportNo}/mandatory-form`：

```json
{
  "operatorId": "10001",
  "mandatoryForm": {
    "aircraftTypeSeries": "B737-800BCF",
    "registration": "B-0000",
    "operator": "货运航空",
    "occurrenceDescription": "强制报告补齐说明"
  },
  "comment": "已补齐强制报告表单。"
}
```

该接口只接受 `reportType=MANDATORY` 且 `reportStatus=MANDATORY_FORM_PENDING` 的记录。提交成功后，关联强制报告变为 `SUBMITTED`，进入强制报告完整流程。

### 4.3 整改模块统一来源入口

新增或统一 `POST /api/rectifications/sources`，供报告、审核、事件、风险等模块发起整改：

```json
{
  "sourceType": "REPORT",
  "sourceNo": "SR202605250001",
  "sourceTitle": "货运装载偏差整改",
  "departmentCode": "CARGO",
  "officeCode": "CARGO-OPS",
  "systemContactUsername": "cargo.contact",
  "officeLeaderUsername": "cargo.officelead",
  "createdBy": "sms.admin",
  "description": "自愿报告初审后三项均否，转入整改模块。"
}
```

创建成功后生成 `sms_rectification_task`，初始状态为 `PENDING_ACCEPT`，并写入 `sms_business_relation`：

```text
sourceType/sourceNo -> rectificationTaskNo
relationType = RECTIFICATION_SOURCE
```

### 4.4 整改接收 Payload

扩展 `POST /api/rectifications/{taskNo}/accept`：

```json
{
  "operatorId": "10003",
  "systemResponsible": true,
  "comment": "系统接口人确认属于本系统责任。"
}
```

当 `systemResponsible=false` 时必须填写原因。后端将整改任务置为 `RETURNED_TO_ASSIGNMENT`，并通知来源模块回到责任重新分发节点。

### 4.5 整改计划与完工后链路接口

新增：

```text
POST /api/rectifications/{taskNo}/safety-office-plan-approval
POST /api/rectifications/{taskNo}/department-judgment
POST /api/rectifications/{taskNo}/system-owner-approval
POST /api/rectifications/{taskNo}/safety-auditor-assignment
POST /api/rectifications/{taskNo}/verify
POST /api/rectifications/{taskNo}/office-leader-final-approval
POST /api/rectifications/{taskNo}/system-owner-close-approval
```

Use payloads:

```json
{
  "approver": "10001",
  "approved": true,
  "comment": "安全处室负责人审批计划通过。"
}
```

```json
{
  "operatorId": "10003",
  "passed": true,
  "comment": "系统接口人判断通过。"
}
```

```json
{
  "approver": "10005",
  "approved": true,
  "comment": "系统负责人审批通过。"
}
```

```json
{
  "operatorId": "10001",
  "auditorUsername": "sms.admin",
  "comment": "指派安全审计员再认证。"
}
```

```json
{
  "verifier": "10001",
  "passed": true,
  "comment": "安全审计员再认证通过。"
}
```

```json
{
  "approver": "10005",
  "approved": true,
  "comment": "处室负责人审批通过。"
}
```

```json
{
  "approver": "10004",
  "approved": true,
  "comment": "系统负责人关闭审批通过。"
}
```

`/verify` 可保留路径兼容旧调用，但新语义是“安全审计员再认证”；再认证通过后不直接关闭，而是进入处室负责人审批。

## 5. 实施任务

### Task 1: 文档与流程矩阵同步

**文件：**
- 修改：`D:\sms\docs\sms-phase1-api-design.md`
- 修改：`D:\sms\docs\sms-phase2-api-design.md`
- 修改：`D:\sms\docs\sms-phase2-role-flow-matrix.md`
- 修改：`D:\sms\docs\sms-phase1-permission-design.md`

- [ ] Step 1: 更新 `2.3 安全报告`，写入初审三项启动、无效关闭、三项均否后责任分发和转整改模块的接口说明。
- [ ] Step 2: 更新 `2.4 整改闭环`，明确整改模块是独立公共模块，新增统一来源入口、状态和完工后多节点链路。
- [ ] Step 3: 更新 `一期：安全信息报告流程矩阵`，把一段式“安全验证/安全管理员最终验证”替换为“系统接口人判断 -> 系统负责人审批 -> 安全系统接口人分发指派 -> 安全审计员再认证 -> 处室负责人审批 -> 系统负责人关闭审批”。
- [ ] Step 4: 更新权限文档，加入本计划第 3 节的权限矩阵，并标明角色显示名称与技术角色码的对应关系。
- [ ] Step 5: 运行 `rg -n "安全管理员|部门接口人|安全接口人|专业审计员|部门系统负责人|安全验证" docs/superpowers/plans/2026-05-25-safety-report-rectification-flow-upgrade-plan.md docs/superpowers/prototypes/2026-05-25-safety-report-rectification-flow-prototype.html frontend/src`，删除或替换当前流程中的旧口径；历史归档文档可保留但不得作为本次验收依据。

预期结果：文档不再把安全系统接口人描述为验证/认证人，不再把整改流程写死在报告模块内。

### Task 2: MySQL 补丁与初始化数据

**文件：**
- 新建：`D:\sms\ops\mysql\2026-05-25-safety-report-rectification-flow-upgrade.sql`
- 修改：`D:\sms\sql\mysql\001_sms_phase1_init.sql`
- 修改：`D:\sms\src\main\resources\data.sql`
- 修改：`D:\sms\src\main\resources\schema.sql`

- [ ] Step 1: 给 `sms_rectification_task` 增加幂等字段：

```sql
ALTER TABLE sms_rectification_task
    ADD COLUMN safety_contact_id BIGINT NULL,
    ADD COLUMN safety_auditor_id BIGINT NULL;
```

补丁文件中必须用 `information_schema.columns` 做存在性判断，保证重复执行安全。

- [ ] Step 2: 在 `sys_permission` 中新增或确认以下权限：

```text
sms:report-center:review-initial
sms:report-center:start-mandatory
sms:report-center:start-risk
sms:report-center:start-event
sms:report-center:assign-responsibility
sms:report-center:complete-mandatory-form
sms:rectification:create-source
sms:rectification:accept
sms:rectification:internal-dispatch
sms:rectification:submit-plan
sms:rectification:approve-plan
sms:rectification:safety-office-approve-plan
sms:rectification:submit-result
sms:rectification:approve-completion
sms:rectification:system-judge
sms:rectification:system-owner-approve
sms:rectification:assign-auditor
sms:rectification:auditor-certify
sms:rectification:office-leader-final-approve
sms:rectification:system-owner-close-approve
```

- [ ] Step 3: 先按现有技术角色绑定权限：

```text
SAFETY_ADMIN -> review-initial, start-mandatory, start-risk, start-event, assign-responsibility, complete-mandatory-form, assign-auditor, safety-office-approve-plan
DEPARTMENT_CONTACT -> accept, internal-dispatch, system-judge
RECTIFICATION_OWNER -> submit-plan, submit-result
OFFICE_LEADER -> approve-plan, approve-completion, office-leader-final-approve
DEPARTMENT_MANAGER -> system-owner-approve, system-owner-close-approve
AUDIT_MANAGER -> auditor-certify
```

- [ ] Step 4: 更新用户和角色显示名，不改技术码：

```text
sys_user.username=sms.admin display_name/post_name -> 信息管理员
sys_role.role_code=SAFETY_ADMIN role_name -> 信息管理员
sys_user.username=cargo.contact display_name/post_name -> 系统接口人
sys_role.role_code=DEPARTMENT_CONTACT role_name -> 系统接口人
新增或预留 SAFETY_SYSTEM_CONTACT -> 安全系统接口人
新增或预留 SAFETY_AUDITOR -> 安全审计员
新增或预留 SAFETY_OFFICE_LEADER -> 安全处室负责人
```

- [ ] Step 5: 增加字典项：

```text
MANDATORY_FORM_PENDING
RETURNED_TO_ASSIGNMENT
PENDING_DEPARTMENT_JUDGMENT
PENDING_SAFETY_OFFICE_PLAN_APPROVAL
PENDING_DEPARTMENT_OWNER_APPROVAL
PENDING_SAFETY_AUDITOR_ASSIGNMENT
PENDING_SAFETY_AUDITOR_CERTIFICATION
PENDING_OFFICE_LEADER_FINAL_APPROVAL
PENDING_SYSTEM_OWNER_CLOSE_APPROVAL
```

- [ ] Step 6: 将现有未关闭的 `PENDING_VERIFICATION` 整改任务迁移到 `PENDING_SAFETY_AUDITOR_CERTIFICATION`，已关闭任务保持不变；新增两个审批状态只用于新流程。

预期结果：已有数据不丢失，补丁可重复执行。

### Task 3: 后端领域类型与 DTO

**文件：**
- 修改：`D:\sms\src\main\java\com\cargoair\sms\report\domain\ReportStatus.java`
- 修改：`D:\sms\src\main\java\com\cargoair\sms\rectification\domain\RectificationTaskEntity.java`
- 修改：`D:\sms\src\main\java\com\cargoair\sms\report\api\ReportController.java`
- 修改：`D:\sms\src\main\java\com\cargoair\sms\rectification\api\RectificationController.java`

- [ ] Step 1: 在 `ReportStatus` 中增加 `MANDATORY_FORM_PENDING`。
- [ ] Step 2: 在 `RectificationTaskEntity` 中增加 `safetyContactId`、`safetyAuditorId` 字段和 getter/setter。
- [ ] Step 3: 扩展 `ReviewReportRequest`，加入 `startMandatoryReport`、`startRiskAssessment`、`startEventInvestigation` 以及风险/事件嵌套请求。
- [ ] Step 4: 新增 `MandatoryFormCompletionRequest`。
- [ ] Step 5: 新增 `RectificationSourceCreateRequest`，支撑 `POST /api/rectifications/sources`。
- [ ] Step 6: 扩展 `AcceptRequest`，加入 `boolean systemResponsible`。
- [ ] Step 7: 新增系统接口人判断、安全系统接口人分发指派、安全审计员再认证、处室负责人审批、系统负责人关闭审批请求记录。

预期结果：服务实现补齐后项目可编译。

### Task 4: 报告初审、转模块与转整改模块

**文件：**
- 修改：`D:\sms\src\main\java\com\cargoair\sms\report\application\command\ReportReviewService.java`
- 修改：`D:\sms\src\main\java\com\cargoair\sms\report\application\ReportApplicationService.java`
- 修改：`D:\sms\src\main\java\com\cargoair\sms\report\api\ReportController.java`
- 修改或复用：`sms_business_relation` 相关 relation service
- 调用：整改模块统一来源入口服务

- [ ] Step 1: 调整无效初审校验：`REJECT` 必须填写原因，并将自愿报告关闭归档。
- [ ] Step 2: `APPROVE` 且三项启动标志均为 false 时，进入责任分发节点。
- [ ] Step 3: 责任分发完成后，不在报告模块内继续整改；调用整改模块统一来源入口创建整改任务：

```text
sourceType = REPORT
sourceNo = original reportNo
sourceTitle = original title
systemContactId = selected system interface person
officeLeaderId = selected office leader
currentAssigneeId = selected system interface person
taskStatus = PENDING_ACCEPT
relationType = RECTIFICATION_SOURCE
```

- [ ] Step 4: `startMandatoryReport=true` 时，创建新的 `MANDATORY` 报告并关闭归档原自愿报告：

```text
reportStatus = MANDATORY_FORM_PENDING
title = original title + " - 关联强制报告"
submitterId = original submitter
currentAssigneeId = information manager completing the form
originalReportStatus = CLOSED
```

- [ ] Step 5: 写入原报告到关联强制报告的 `sms_business_relation`，关系类型为 `START_MANDATORY_REPORT`。
- [ ] Step 6: `startRiskAssessment=true` 时，创建风险评估记录，写入 `START_RISK_ASSESSMENT`，并转至风险评估模块。
- [ ] Step 7: `startEventInvestigation=true` 时，创建事件调查记录，写入 `START_EVENT_INVESTIGATION`，并转至事件调查模块。
- [ ] Step 8: 任一启动标志为 true 时，在所有下游业务记录创建成功后，将原自愿报告关闭归档。
- [ ] Step 9: 响应返回关联业务编号和整改任务编号。

预期结果：转模块或创建整改失败时整个事务回滚，用户不会得到半创建的下游记录。

### Task 5: 强制报告表单补齐接口

**文件：**
- 修改：`D:\sms\src\main\java\com\cargoair\sms\report\api\ReportController.java`
- 修改：`D:\sms\src\main\java\com\cargoair\sms\report\application\ReportApplicationService.java`
- 新建或扩展：强制报告补齐表单 command service

- [ ] Step 1: 增加 `POST /api/reports/{reportNo}/mandatory-form`。
- [ ] Step 2: 要求权限 `sms:report-center:complete-mandatory-form`。
- [ ] Step 3: 校验当前操作者等于 `operatorId`。
- [ ] Step 4: 校验报告为 `reportType=MANDATORY` 且 `status=MANDATORY_FORM_PENDING`。
- [ ] Step 5: 复用现有强制报告提交表单校验。
- [ ] Step 6: 将补齐后的表单存入 `report_meta.mandatoryForm`。
- [ ] Step 7: 将强制报告状态设为 `SUBMITTED`，进入强制报告完整流程。
- [ ] Step 8: 增加 timeline action code `COMPLETE_MANDATORY_FORM`。

预期结果：关联强制报告补齐后成为独立强制报告流程。

### Task 6: 整改模块来源接收与责任退回

**文件：**
- 修改：`D:\sms\src\main\java\com\cargoair\sms\rectification\api\RectificationController.java`
- 修改：`D:\sms\src\main\java\com\cargoair\sms\rectification\application\command\RectificationAcceptService.java`
- 新建或修改：`D:\sms\src\main\java\com\cargoair\sms\rectification\application\command\RectificationSourceCreateService.java`
- 修改：`D:\sms\src\main\java\com\cargoair\sms\rectification\application\policy\RectificationSourcePolicy.java`
- 修改：`REPORT`、`AUDIT_FINDING`、`EVENT_ACTION`、`RISK_ACTION` 来源同步端口

- [ ] Step 1: 增加或统一 `POST /api/rectifications/sources`，所有模块通过该入口创建整改任务。
- [ ] Step 2: 来源入口必须要求 `sourceType`、`sourceNo`、`systemContactUsername`、`officeLeaderUsername`、`createdBy`。
- [ ] Step 3: 创建整改任务后初始状态为 `PENDING_ACCEPT`，当前处理人为系统接口人。
- [ ] Step 4: `systemResponsible=true` 时，流转到 `PENDING_INTERNAL_ASSIGN`。
- [ ] Step 5: `systemResponsible=false` 时必须填写原因，任务状态置为 `RETURNED_TO_ASSIGNMENT`。
- [ ] Step 6: 报告来源退回时，来源报告回到责任重新分发节点，由信息管理员重新分派责任部门/系统接口人/处室负责人。
- [ ] Step 7: 审核、事件、风险来源退回时，通过各自来源同步端口回到对应模块的重新分发/重新指派节点，不关闭来源对象。
- [ ] Step 8: `RETURNED_TO_ASSIGNMENT` 只能由来源模块重新分发后再次进入 `PENDING_ACCEPT`。

预期结果：系统接口人可退回非本系统责任，业务数据不关闭，且整改入口可被后续模块复用。

### Task 7: 整改模块计划审批与完工后链路

**文件：**
- 修改：`D:\sms\src\main\java\com\cargoair\sms\rectification\application\command\RectificationResultService.java`
- 修改：`D:\sms\src\main\java\com\cargoair\sms\rectification\application\command\RectificationPlanService.java`
- 修改：`D:\sms\src\main\java\com\cargoair\sms\rectification\application\command\RectificationVerificationService.java`
- 可新建：`D:\sms\src\main\java\com\cargoair\sms\rectification\application\command\RectificationPostCompletionService.java`
- 修改：`D:\sms\src\main\java\com\cargoair\sms\rectification\application\query\RectificationQueryService.java`
- 修改：`D:\sms\src\main\java\com\cargoair\sms\workbench\projection\RectificationTodoProjectionService.java`

- [ ] Step 1: 将处室负责人审批计划通过后的状态从 `IMPLEMENTING` 改为 `PENDING_SAFETY_OFFICE_PLAN_APPROVAL`。
- [ ] Step 2: 实现安全处室负责人审批计划：

```text
PENDING_SAFETY_OFFICE_PLAN_APPROVAL
approved=true  -> IMPLEMENTING
approved=false -> PENDING_PLAN_SUBMIT
```

- [ ] Step 3: 将完工审批通过后的状态从 `PENDING_VERIFICATION` 改为 `PENDING_DEPARTMENT_JUDGMENT`。
- [ ] Step 4: 实现系统接口人判断：

```text
PENDING_DEPARTMENT_JUDGMENT
passed=true  -> PENDING_DEPARTMENT_OWNER_APPROVAL
passed=false -> PENDING_COMPLETION_APPROVAL
```

- [ ] Step 5: 实现系统负责人审批：

```text
PENDING_DEPARTMENT_OWNER_APPROVAL
approved=true  -> PENDING_SAFETY_AUDITOR_ASSIGNMENT
approved=false -> IMPLEMENTING
```

- [ ] Step 6: 实现安全系统接口人分发指派：

```text
PENDING_SAFETY_AUDITOR_ASSIGNMENT
assign auditor -> PENDING_SAFETY_AUDITOR_CERTIFICATION
```

- [ ] Step 7: 将 `/verify` 改为只接受 `PENDING_SAFETY_AUDITOR_CERTIFICATION`。
- [ ] Step 8: `/verify` 必须校验当前操作者是 `safetyAuditorId` 指定的安全审计员。
- [ ] Step 9: 安全审计员再认证通过时任务进入 `PENDING_OFFICE_LEADER_FINAL_APPROVAL`，驳回时任务回到 `PENDING_DEPARTMENT_JUDGMENT`。
- [ ] Step 10: 实现处室负责人审批：

```text
PENDING_OFFICE_LEADER_FINAL_APPROVAL
approved=true  -> PENDING_SYSTEM_OWNER_CLOSE_APPROVAL
approved=false -> PENDING_SAFETY_AUDITOR_CERTIFICATION
```

- [ ] Step 11: 实现系统负责人关闭审批：

```text
PENDING_SYSTEM_OWNER_CLOSE_APPROVAL
approved=true  -> CLOSED
approved=false -> PENDING_SAFETY_AUDITOR_CERTIFICATION
```

- [ ] Step 12: `sms_rectification_verify` 写入以下阶段：

```text
SAFETY_OFFICE_PLAN_APPROVAL
DEPARTMENT_JUDGMENT
DEPARTMENT_OWNER_APPROVAL
SAFETY_AUDITOR_ASSIGNMENT
SAFETY_AUDITOR_CERTIFICATION
OFFICE_LEADER_FINAL_APPROVAL
SYSTEM_OWNER_CLOSE_APPROVAL
```

- [ ] Step 13: 更新 `allowedTransitions`，返回：

```text
SAFETY_OFFICE_PLAN_APPROVE / SAFETY_OFFICE_PLAN_REJECT
DEPARTMENT_JUDGMENT_PASS / DEPARTMENT_JUDGMENT_REJECT
SYSTEM_OWNER_APPROVE / SYSTEM_OWNER_REJECT
ASSIGN_SAFETY_AUDITOR
AUDITOR_CERTIFY_PASS / AUDITOR_CERTIFY_REJECT
OFFICE_LEADER_FINAL_APPROVE / OFFICE_LEADER_FINAL_REJECT
SYSTEM_OWNER_CLOSE_APPROVE / SYSTEM_OWNER_CLOSE_REJECT
```

预期结果：整改任务不能在完工审批后直接关闭，必须走完整完工后链路。

### Task 8: 来源模块状态同步

**文件：**
- 修改：`D:\sms\src\main\java\com\cargoair\sms\rectification\application\ReportRectificationSourceSyncService.java`
- 修改：`D:\sms\src\main\java\com\cargoair\sms\rectification\application\AuditFindingRectificationStatusSyncService.java`
- 修改：`D:\sms\src\main\java\com\cargoair\sms\rectification\application\EventActionRectificationSourceSyncService.java`
- 新建或预留：`D:\sms\src\main\java\com\cargoair\sms\rectification\application\RiskActionRectificationSourceSyncService.java`

- [ ] Step 1: 将整改模块新状态一致同步到报告、审核问题、事件措施、风险措施来源对象。
- [ ] Step 2: 完工后所有新阶段期间，来源对象保持打开或处理中，不提前关闭。
- [ ] Step 3: 安全审计员再认证通过后来源对象仍保持处理中，只有系统负责人关闭审批通过后才允许关闭归档。
- [ ] Step 4: 任一新阶段驳回时，来源对象同步回整改实施/待整改状态。

预期结果：报告、审核问题、事件措施、风险措施不会在系统负责人关闭审批通过前显示关闭。

### Task 9: 前端类型、显示名与权限

**文件：**
- 修改：`D:\sms\frontend\src\lib\sms-types.ts`
- 修改：`D:\sms\frontend\src\lib\sms-display.ts`
- 修改：`D:\sms\frontend\src\lib\workbench-todo-display.ts`
- 修改：`D:\sms\frontend\src\lib\sms-access.ts`
- 修改：`D:\sms\frontend\src\lib\sms-api.ts`

- [ ] Step 1: 在 TypeScript union type 中加入所有新增报告和整改状态。
- [ ] Step 2: 增加中文显示名：

```text
MANDATORY_FORM_PENDING -> 待补齐强制报告
RETURNED_TO_ASSIGNMENT -> 已退回分发
PENDING_DEPARTMENT_JUDGMENT -> 待系统接口人判断
PENDING_SAFETY_OFFICE_PLAN_APPROVAL -> 待安全处室负责人审批计划
PENDING_DEPARTMENT_OWNER_APPROVAL -> 待系统负责人审批
PENDING_SAFETY_AUDITOR_ASSIGNMENT -> 待安全系统接口人分发
PENDING_SAFETY_AUDITOR_CERTIFICATION -> 待安全审计员再认证
PENDING_OFFICE_LEADER_FINAL_APPROVAL -> 待处室负责人审批
PENDING_SYSTEM_OWNER_CLOSE_APPROVAL -> 待系统负责人关闭审批
```

- [ ] Step 3: 增加所有新 `allowedTransitions` 的动作标签。
- [ ] Step 4: 增加强制报告补齐、整改来源创建、整改完工后链路接口 wrapper。
- [ ] Step 5: 增加第 3.2 节所有新权限常量。

预期结果：页面接入前，前端类型和权限常量已可编译。

### Task 10: 报告中心 UI

**文件：**
- 修改：`D:\sms\frontend\src\pages\ReportsPage.tsx`
- 复用：`D:\sms\frontend\src\components\sms\*`

- [ ] Step 1: 在信息管理员初审抽屉中增加三个复选项：

```text
启动强制报告
启动风险评估
启动事件调查
```

- [ ] Step 2: 选择无效/驳回时，提交前必须填写原因。
- [ ] Step 3: 通过 `smsApi.reviewReport` 提交三项启动标志和风险/事件默认参数。
- [ ] Step 4: 任一启动项为 true 时，成功后显示关联业务编号，并明确原自愿报告已关闭归档。
- [ ] Step 5: 三项均否时，进入责任分发界面，完成后调用整改模块来源入口创建整改任务。
- [ ] Step 6: 只有 `status=MANDATORY_FORM_PENDING` 且权限允许时，显示强制报告表单补齐动作。
- [ ] Step 7: 强制报告补齐表单尽量复用现有强制报告表单段，不再手写第二套表单。

预期结果：报告中心不展示内部关系 ID，自愿报告只负责分流和转整改模块。

### Task 11: 整改模块 UI

**文件：**
- 修改：`D:\sms\frontend\src\pages\RectificationsPage.tsx`
- 复用：`D:\sms\frontend\src\components\sms\SmsActionDrawer.tsx`
- 复用：`D:\sms\frontend\src\components\sms\SmsConfirmModal.tsx`

- [ ] Step 1: 将整改模块作为独立工作台呈现，不在报告详情中内嵌完整整改流程。
- [ ] Step 2: 接收动作增加“是否本系统责任问题”判断。
- [ ] Step 3: 增加安全处室负责人审批计划抽屉。
- [ ] Step 4: 增加系统接口人判断抽屉。
- [ ] Step 5: 增加系统负责人审批抽屉。
- [ ] Step 6: 增加安全系统接口人分发指派抽屉，审计员选择从已有用户列表按角色/权限过滤。
- [ ] Step 7: 增加安全审计员再认证抽屉，再认证通过后进入处室负责人审批。
- [ ] Step 8: 增加处室负责人审批抽屉。
- [ ] Step 9: 增加系统负责人关闭审批抽屉，审批通过后关闭归档。
- [ ] Step 10: 列表行单击只选中；`查看` / `处理` 按钮打开右侧抽屉。
- [ ] Step 11: 附件区域保持动作专属上传，详情/历史只读展示已提交附件。

预期结果：整改模块成为可复用工作台，所有短处理动作通过右侧抽屉完成。

### Task 12: 后端 MySQL 集成测试

**文件：**
- 修改：`D:\sms\src\test\java\com\cargoair\sms\SmsWorkflowIntegrationTests.java`
- 修改：`D:\sms\src\test\java\com\cargoair\sms\report\ReportTransitionIntegrationTests.java`
- 修改：审核/事件集成测试中仍引用旧 `PENDING_VERIFICATION -> CLOSED` 预期的用例

- [ ] Step 1: 增加初审无效关闭测试。
- [ ] Step 2: 增加强制报告/风险评估/事件调查启动测试，验证原自愿报告关闭归档。
- [ ] Step 3: 增加三项均否后创建整改来源测试，验证报告模块转入整改模块。
- [ ] Step 4: 增加强制报告补齐测试，验证关联强制报告重新进入 `SUBMITTED`。
- [ ] Step 5: 增加非本系统责任退回测试，验证回到责任重新分发节点而不是初审。
- [ ] Step 6: 增加处室负责人审批计划通过后进入安全处室负责人审批计划的测试。
- [ ] Step 7: 增加安全处室负责人审批计划驳回回到责任人提交整改计划、通过进入整改实施的测试。
- [ ] Step 8: 将核心整改关闭预期替换为新的完工后链路。
- [ ] Step 9: 增加系统接口人判断不通过、系统负责人审批驳回、安全审计员驳回、处室负责人驳回、系统负责人关闭审批驳回测试；其中安全审计员驳回应回到系统接口人判断，处室负责人/系统负责人关闭审批驳回应回到安全审计员再认证。
- [ ] Step 10: 增加安全审计员再认证通过后仍不能关闭、处室负责人审批通过后仍不能关闭、系统负责人关闭审批通过后才能关闭的测试。
- [ ] Step 11: 更新审核问题、事件措施、风险措施测试，让它们通过同一个整改模块链路。

Run:

```powershell
mvn "-Dtest=SmsWorkflowIntegrationTests,ReportTransitionIntegrationTests,EventInvestigationIntegrationTests,AuditManagementIntegrationTests" test "-Dspring.profiles.active=mysql"
```

预期结果：所选测试全部在 MySQL profile 下通过。

### Task 13: 前端构建与浏览器冒烟

**文件：**
- 路由或按钮选择器变化时修改 smoke 脚本。
- 可能修改：`D:\sms\frontend\scripts\phase1-core-report-flow.mjs`
- 可能修改：`D:\sms\frontend\scripts\event-investigation-report.mjs`

- [ ] Step 1: 运行前端构建：

```powershell
cd D:\sms\frontend
npm run build
```

预期结果：TypeScript 和 Vite 构建通过。

- [ ] Step 2: 使用 MySQL 后端跑浏览器报告流程冒烟。
- [ ] Step 3: 使用 3.4 节统计出的 9 个业务角色做浏览器冒烟。本期 `cargo.supervisor` 固定兼任“报告提交人”和“普通责任人”，所以正式验收至少覆盖 8 个登录账号/身份：

```text
报告提交人 -> cargo.supervisor
信息管理员 -> sms.admin
系统接口人 -> cargo.contact
普通责任人 -> cargo.supervisor
处室负责人 -> cargo.officelead
安全处室负责人 -> safety.officelead
系统负责人 -> cargo.manager
安全系统接口人 -> safety.contact
安全审计员 -> safety.auditor
```

- [ ] Step 4: 如果开发环境暂时缺少新增账号，必须在冒烟记录中标明由哪个账号临时兼任哪个业务角色；正式验收前补齐独立账号或补齐角色绑定。
- [ ] Step 5: 确认报告中心、整改任务台、部门处理台、安全侧分发与再认证相关页面无控制台错误。
- [ ] Step 6: 确认新抽屉和时间线中没有用户可见技术 ID。

预期结果：浏览器可以端到端跑通新流程。

### Task 14: 最终 MySQL 验收与部署准备

**文件：**
- 除非验证发现问题，否则无需新增文件。

- [ ] Step 1: 备份后在本地 MySQL 执行迁移补丁。
- [ ] Step 2: 在 MySQL profile 下运行后端选定集成测试。
- [ ] Step 3: 运行前端构建。
- [ ] Step 4: 运行浏览器冒烟。
- [ ] Step 5: 在最终交接中记录样例业务编号：

```text
原自愿报告编号
关联强制报告编号
关联风险评估编号
关联事件调查编号
整改任务编号
最终状态
```

- [ ] Step 6: 后续部署到 `172.16.10.136` 时，沿用备份 -> 构建/上传 -> up -> 健康检查/登录验证流程，保留所有卷。

预期结果：项目具备进入“追求目标”执行的清晰任务与验证证据。

## 6. 验收清单

- [ ] 验收按 9 个业务角色逐个点击并记录账号；本期 `cargo.supervisor` 固定记录两次业务身份动作，不得只用基础账号或单个管理员账号代点全流程。
- [ ] 初审无效必须填写原因，并关闭归档自愿报告。
- [ ] 初审可启动关联强制报告，且原自愿报告关闭归档。
- [ ] 初审可启动关联风险评估/事件调查，且原自愿报告关闭归档。
- [ ] 关联强制报告可由信息管理员补齐表单后进入完整强制报告流程。
- [ ] 三项均否后，自愿报告完成责任分发并转入独立整改模块。
- [ ] 系统接口人可将非本系统责任退回责任重新分发节点。
- [ ] 处室负责人审批计划通过后必须进入安全处室负责人审批计划，不能直接进入整改实施。
- [ ] 安全处室负责人审批计划驳回回到责任人提交整改计划，通过后进入整改实施。
- [ ] 完工审批后不能直接关闭，也不能直接进入旧单节点安全验证。
- [ ] 系统接口人判断、系统负责人审批、安全系统接口人分发指派、安全审计员再认证、处室负责人审批、系统负责人关闭审批都记录在历史中。
- [ ] 系统接口人判断不通过回到完工审批节点。
- [ ] 系统负责人审批驳回回到整改实施。
- [ ] 安全审计员再认证驳回回到系统接口人判断节点。
- [ ] 处室负责人审批驳回和系统负责人关闭审批驳回都回到安全审计员再认证节点。
- [ ] 安全审计员再认证通过后不能直接关闭，必须继续完成处室负责人审批和系统负责人关闭审批。
- [ ] 报告、审核问题、事件措施、风险措施都通过统一整改模块流转。
- [ ] 前端使用 SMS wrapper 和右侧抽屉处理短动作。
- [ ] MySQL 集成测试和浏览器冒烟通过。


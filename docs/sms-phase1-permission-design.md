# SMS 一期权限编码设计

## 1. 目标

本文件用于统一一期菜单权限、页面权限和动作权限编码，作为以下实现的共同依据：

- 前端菜单显隐
- 前端按钮显隐
- 前端路由守卫
- 后端接口授权
- 角色权限分配
- 数据库菜单、权限、角色权限关系初始化

一期范围围绕以下父菜单：

- `首页`
- `安全报告`
- `整改闭环`
- `基础数据`
- `系统管理`

角色口径与实施计划一致：验收按 9 个业务点击角色执行，本期 `cargo.supervisor` 固定兼任“报告提交人”和“普通责任人”。

## 2. 编码规则

采用三段式编码：

```text
sms:{module}:{action}
```

说明：

- `module` 表示菜单、页面或业务域。
- `action` 表示查看、提交、审批、分发、再认证、关闭等操作。
- 菜单权限和页面权限统一使用 `view`。
- 兼容旧页面编码时，后端仍必须以新动作权限和 `allowedTransitions` 控制按钮。

## 3. 一期页面权限编码

| 父菜单 | 子菜单 | 权限编码 | 说明 |
| --- | --- | --- | --- |
| 首页 | 工作台 | `sms:workbench:view` | 查看个人工作台 |
| 首页 | 我的待办 | `sms:todo:view` | 查看我的待办列表 |
| 首页 | 我的报告 | `sms:my-report:view` | 查看我的报告列表 |
| 安全报告 | 自愿报告 | `sms:report-voluntary:view` | 查看自愿报告填报页 |
| 安全报告 | 强制报告 | `sms:report-mandatory:view` | 查看强制报告填报页 |
| 安全报告 | 匿名报告 | `sms:report-anonymous:view` | 查看匿名报告填报页 |
| 安全报告 | 报告中心 | `sms:report-center:view` | 查看报告中心 |
| 整改闭环 | 整改任务台 | `sms:rectification-task:view` | 查看整改任务台 |
| 整改闭环 | 部门处理台 | `sms:department-workbench:view` | 查看系统接口人、处室负责人、系统负责人相关处理台 |
| 整改闭环 | 安全侧处理 | `sms:safety-verification:view` | 查看安全侧分发、审计员再认证和关闭前审批入口；保留权限码兼容，不代表旧单节点验证 |
| 基础数据 | 组织机构 | `sms:org:view` | 查看组织机构 |
| 基础数据 | 用户管理 | `sms:user:view` | 查看用户管理 |
| 基础数据 | 角色权限 | `sms:role:view` | 查看角色权限管理 |
| 基础数据 | 字典配置 | `sms:dict:view` | 查看字典配置 |
| 基础数据 | 编号规则 | `sms:number-rule:view` | 查看编号规则 |
| 系统管理 | 操作日志 | `sms:operation-log:view` | 查看操作日志 |
| 系统管理 | 消息模板 | `sms:message-template:view` | 查看消息模板 |

## 4. 一期核心动作权限编码

### 4.1 报告相关

| 页面 | 动作 | 权限编码 | 说明 |
| --- | --- | --- | --- |
| 自愿报告 | 提交 | `sms:report-voluntary:submit` | 报告提交人提交自愿报告 |
| 强制报告 | 提交 | `sms:report-mandatory:submit` | 提交强制报告 |
| 匿名报告 | 提交 | `sms:report-anonymous:submit` | 提交匿名报告 |
| 报告中心 | 详情 | `sms:report-center:detail` | 查看报告详情与时间线 |
| 报告中心 | 信息报告初审 | `sms:report-center:review-initial` | 信息管理员执行有效/无效判断 |
| 报告中心 | 启动强制报告 | `sms:report-center:start-mandatory` | 创建关联强制报告并关闭自愿报告 |
| 报告中心 | 启动风险评估 | `sms:report-center:start-risk` | 创建关联风险评估并关闭自愿报告 |
| 报告中心 | 启动事件调查 | `sms:report-center:start-event` | 创建关联事件调查并关闭自愿报告 |
| 报告中心 | 分派责任部门与接口人 | `sms:report-center:assign-responsibility` | 三项均否后分派责任部门、系统接口人、处室负责人 |
| 报告中心 | 补齐强制报告表单 | `sms:report-center:complete-mandatory-form` | 关联强制报告进入完整强制报告流程 |
| 报告中心 | 查看处理记录 | `sms:report-center:timeline` | 查看时间线和处理记录 |

### 4.2 整改闭环相关

| 页面 | 动作 | 权限编码 | 说明 |
| --- | --- | --- | --- |
| 整改模块 | 创建整改来源 | `sms:rectification:create-source` | 报告、审核、事件、风险等来源统一转整改 |
| 整改任务台 | 查看详情 | `sms:rectification-task:detail` | 查看整改任务详情 |
| 整改任务台 | 提交整改计划 | `sms:rectification:submit-plan` | 普通责任人提交计划和计划附件 |
| 整改任务台 | 提交整改结果 | `sms:rectification:submit-result` | 普通责任人提交整改结果与证据 |
| 部门处理台 | 接收整改来源 | `sms:rectification:accept` | 系统接口人判断是否本系统责任 |
| 部门处理台 | 内部分派责任人 | `sms:rectification:internal-dispatch` | 系统接口人指派普通责任人 |
| 部门处理台 | 审批整改计划 | `sms:rectification:approve-plan` | 处室负责人审批整改计划 |
| 安全侧处理 | 安全处室负责人审批计划 | `sms:rectification:safety-office-approve-plan` | 安全处室负责人审批计划，通过后进入实施 |
| 部门处理台 | 审批完工 | `sms:rectification:approve-completion` | 处室负责人审批完工 |
| 部门处理台 | 系统接口人判断 | `sms:rectification:system-judge` | 通过进入系统负责人审批，不通过回完工审批 |
| 部门处理台 | 系统负责人审批 | `sms:rectification:system-owner-approve` | 通过进入安全系统接口人分发，驳回回实施 |
| 安全侧处理 | 分发指派安全审计员 | `sms:rectification:assign-auditor` | 安全系统接口人指派再认证人 |
| 安全侧处理 | 安全审计员再认证 | `sms:rectification:auditor-certify` | 通过进入处室负责人审批，驳回回系统接口人判断 |
| 部门处理台 | 处室负责人关闭前审批 | `sms:rectification:office-leader-final-approve` | 通过进入系统负责人关闭审批，驳回回再认证 |
| 部门处理台 | 系统负责人关闭审批 | `sms:rectification:system-owner-close-approve` | 通过关闭归档，驳回回再认证 |

兼容说明：

- 兼容说明：现有 `sms:safety-verification:verify` 可作为历史权限码兼容项；新页面文案统一为“安全侧处理”，新接口必须使用 `sms:rectification:auditor-certify` 表示安全审计员再认证。
- 现有 `sms:department-workbench:*` 可在迁移期映射到新的 `sms:rectification:*` 权限，但业务文案统一使用系统接口人、处室负责人、系统负责人。

### 4.3 基础数据与系统管理相关

| 页面 | 动作 | 权限编码 | 说明 |
| --- | --- | --- | --- |
| 组织机构 | 编辑 | `sms:org:edit` | 编辑组织机构 |
| 用户管理 | 编辑 | `sms:user:edit` | 编辑用户 |
| 角色权限 | 编辑 | `sms:role:edit` | 编辑角色权限 |
| 字典配置 | 编辑 | `sms:dict:edit` | 编辑字典项 |
| 编号规则 | 编辑 | `sms:number-rule:edit` | 编辑编号规则 |
| 操作日志 | 导出 | `sms:operation-log:export` | 导出操作日志 |
| 消息模板 | 编辑 | `sms:message-template:edit` | 编辑消息模板 |

## 5. 一期推荐角色权限包

### 5.1 报告提交人

建议账号：`cargo.supervisor`

推荐赋权：

- `sms:workbench:view`
- `sms:todo:view`
- `sms:my-report:view`
- `sms:report-voluntary:view`
- `sms:report-voluntary:submit`
- `sms:report-mandatory:view`
- `sms:report-mandatory:submit`
- `sms:report-anonymous:view`
- `sms:report-anonymous:submit`

### 5.2 信息管理员

建议账号：`sms.admin`

推荐赋权：

- `sms:workbench:view`
- `sms:todo:view`
- `sms:report-center:view`
- `sms:report-center:detail`
- `sms:report-center:review-initial`
- `sms:report-center:start-mandatory`
- `sms:report-center:start-risk`
- `sms:report-center:start-event`
- `sms:report-center:assign-responsibility`
- `sms:report-center:complete-mandatory-form`
- `sms:report-center:timeline`
- `sms:rectification:create-source`
- `sms:operation-log:view`

### 5.3 系统接口人

建议账号：`cargo.contact`

推荐赋权：

- `sms:workbench:view`
- `sms:todo:view`
- `sms:report-center:view`
- `sms:report-center:detail`
- `sms:report-center:timeline`
- `sms:department-workbench:view`
- `sms:rectification:accept`
- `sms:rectification:internal-dispatch`
- `sms:rectification:system-judge`

### 5.4 普通责任人

建议账号：`cargo.supervisor`

推荐赋权：

- `sms:workbench:view`
- `sms:todo:view`
- `sms:rectification-task:view`
- `sms:rectification-task:detail`
- `sms:rectification:submit-plan`
- `sms:rectification:submit-result`

### 5.5 处室负责人

建议账号：`cargo.officelead`

推荐赋权：

- `sms:workbench:view`
- `sms:todo:view`
- `sms:department-workbench:view`
- `sms:rectification:approve-plan`
- `sms:rectification:approve-completion`
- `sms:rectification:office-leader-final-approve`
- `sms:rectification-task:view`
- `sms:rectification-task:detail`

### 5.6 安全处室负责人

建议账号：`safety.officelead`

推荐赋权：

- `sms:workbench:view`
- `sms:todo:view`
- `sms:safety-verification:view`
- `sms:rectification:safety-office-approve-plan`
- `sms:rectification-task:view`
- `sms:rectification-task:detail`

### 5.7 系统负责人

建议账号：`cargo.manager`

推荐赋权：

- `sms:workbench:view`
- `sms:todo:view`
- `sms:department-workbench:view`
- `sms:rectification:system-owner-approve`
- `sms:rectification:system-owner-close-approve`
- `sms:rectification-task:view`
- `sms:rectification-task:detail`

### 5.8 安全系统接口人

建议账号：`safety.contact`

推荐赋权：

- `sms:workbench:view`
- `sms:todo:view`
- `sms:safety-verification:view`
- `sms:rectification:assign-auditor`
- `sms:rectification-task:view`
- `sms:rectification-task:detail`

### 5.9 安全审计员

建议账号：`safety.auditor`

推荐赋权：

- `sms:workbench:view`
- `sms:todo:view`
- `sms:safety-verification:view`
- `sms:rectification:auditor-certify`
- `sms:rectification-task:view`
- `sms:rectification-task:detail`

### 5.10 系统管理员

推荐赋权：

- `sms:org:view`
- `sms:org:edit`
- `sms:user:view`
- `sms:user:edit`
- `sms:role:view`
- `sms:role:edit`
- `sms:dict:view`
- `sms:dict:edit`
- `sms:number-rule:view`
- `sms:number-rule:edit`
- `sms:operation-log:view`
- `sms:operation-log:export`
- `sms:message-template:view`
- `sms:message-template:edit`

## 6. 一期落地建议

建议按下面顺序实现：

1. 先在前端维护权限常量、页面权限映射和动作标签。
2. 再在后端补充角色与权限数据模型。
3. 再做 MySQL 权限、角色和账号初始化补丁。
4. 最后接入按钮级权限判断。

一期最小落地原则：

- 菜单先按 `view` 控制。
- 核心动作按钮按单独权限控制。
- 详情页不单独做菜单权限，归属来源页权限控制。
- 按钮显隐必须同时满足权限码、后端 `allowedTransitions` 和当前处理人。
- 本期 `cargo.supervisor` 固定同时拥有报告提交人和普通责任人权限，但验收记录必须拆成两个业务身份。

## 7. 与当前实现对照

当前已确认：

- 一期菜单结构已确认。
- 前端导航已按菜单结构落地。
- 角色语义已升级为 9 个业务点击角色。
- 页面和接口动作边界已按“报告分流 + 独立整改模块”重新定义。

当前待完成：

- 前端权限常量需要补齐新增编码。
- 前端菜单与按钮需要接入真实权限和 `allowedTransitions`。
- 后端需要建设权限点存储与接口授权校验。
- MySQL 需要初始化菜单、权限、角色权限关系数据。
- 新增安全侧账号或等价权限账号需要补齐。

## 8. 后续直接可做的内容

基于本文档，下一步可以直接继续做：

1. 前端权限常量文件。
2. 前端菜单与页面的权限映射。
3. MySQL 菜单表、权限表、角色权限关系初始化 SQL。
4. 后端权限返回结构。
5. 前端按钮级显隐控制。

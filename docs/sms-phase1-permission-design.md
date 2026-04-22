# SMS 一期权限编码设计

## 1. 目标

本文件用于统一一期菜单权限、页面权限和动作权限编码，作为以下实现的共同依据：

- 前端菜单显隐
- 前端按钮显隐
- 前端路由守卫
- 后端接口授权
- 角色权限分配
- 后续数据库菜单与权限初始化

一期范围严格围绕以下 5 个父菜单：

- `首页`
- `安全报告`
- `整改闭环`
- `基础数据`
- `系统管理`

## 2. 编码规则

采用三段式编码：

```text
sms:{module}:{action}
```

说明：

- `module` 表示菜单或业务域
- `action` 表示查看、提交、审批、验证等操作
- 菜单权限和页面权限统一使用 `view`

推荐命名约定：

- 父菜单：只作为分组，不单独定义授权点
- 子菜单页面：`sms:{page}:view`
- 页面动作：`sms:{page}:{action}`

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
| 整改闭环 | 部门处理台 | `sms:department-workbench:view` | 查看部门处理台 |
| 整改闭环 | 安全验证 | `sms:safety-verification:view` | 查看安全验证页 |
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
| 自愿报告 | 提交 | `sms:report-voluntary:submit` | 提交自愿报告 |
| 强制报告 | 提交 | `sms:report-mandatory:submit` | 提交强制报告 |
| 匿名报告 | 提交 | `sms:report-anonymous:submit` | 提交匿名报告 |
| 报告中心 | 详情 | `sms:report-center:detail` | 查看报告详情与时间线 |
| 报告中心 | 初审 | `sms:report-center:review` | 执行初审 |
| 报告中心 | 分派责任部门 | `sms:report-center:assign-department` | 分派责任部门接口人 |
| 报告中心 | 查看处理记录 | `sms:report-center:timeline` | 查看时间线和处理记录 |

### 4.2 整改闭环相关

| 页面 | 动作 | 权限编码 | 说明 |
| --- | --- | --- | --- |
| 整改任务台 | 查看详情 | `sms:rectification-task:detail` | 查看整改任务详情 |
| 整改任务台 | 提交整改计划 | `sms:rectification-task:submit-plan` | 提交整改计划 |
| 整改任务台 | 提交整改结果 | `sms:rectification-task:submit-result` | 提交整改结果与证据 |
| 部门处理台 | 接收任务 | `sms:department-workbench:accept` | 部门接口人接收任务 |
| 部门处理台 | 内部分发 | `sms:department-workbench:internal-assign` | 部门接口人内部分发责任人 |
| 部门处理台 | 计划审批 | `sms:department-workbench:approve-plan` | 部门负责人审批整改计划 |
| 部门处理台 | 完工审批 | `sms:department-workbench:approve-completion` | 部门负责人审批整改结果 |
| 安全验证 | 验证通过/驳回 | `sms:safety-verification:verify` | 安全管理员最终验证 |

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

### 5.1 报告人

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

### 5.2 安全管理员

推荐赋权：

- `sms:workbench:view`
- `sms:todo:view`
- `sms:report-center:view`
- `sms:report-center:detail`
- `sms:report-center:review`
- `sms:report-center:assign-department`
- `sms:report-center:timeline`
- `sms:safety-verification:view`
- `sms:safety-verification:verify`
- `sms:operation-log:view`

### 5.3 责任部门接口人

推荐赋权：

- `sms:workbench:view`
- `sms:todo:view`
- `sms:report-center:view`
- `sms:report-center:detail`
- `sms:report-center:timeline`
- `sms:department-workbench:view`
- `sms:department-workbench:accept`
- `sms:department-workbench:internal-assign`

### 5.4 部门负责人

推荐赋权：

- `sms:workbench:view`
- `sms:todo:view`
- `sms:department-workbench:view`
- `sms:department-workbench:approve-plan`
- `sms:department-workbench:approve-completion`
- `sms:rectification-task:view`
- `sms:rectification-task:detail`

### 5.5 责任人

推荐赋权：

- `sms:workbench:view`
- `sms:todo:view`
- `sms:rectification-task:view`
- `sms:rectification-task:detail`
- `sms:rectification-task:submit-plan`
- `sms:rectification-task:submit-result`

### 5.6 系统管理员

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

1. 先在前端维护菜单权限映射表和页面权限常量
2. 再在后端补充角色与权限数据模型
3. 再做数据库初始化数据
4. 最后接入按钮级权限判断

一期最小落地原则：

- 菜单先按 `view` 控制
- 核心动作按钮按单独权限控制
- 详情页不单独做菜单权限，归属来源页权限控制
- 若当前阶段不做完整 RBAC，至少先把编码常量和角色包固定下来

## 7. 与当前实现对照

当前已完成：

- 一期菜单结构已确认
- 前端导航已按菜单结构落地
- 角色语义已明确：安全管理员、责任部门接口人、部门负责人、责任人、报告人
- 页面和接口动作边界已基本稳定，适合固化权限编码

当前未完成：

- 前端尚未接入正式权限编码常量
- 前端菜单与按钮尚未做真实权限拦截
- 后端尚未建设权限点存储与接口授权校验
- 数据库尚未初始化菜单、权限、角色权限关系数据

## 8. 后续直接可做的内容

基于本文档，下一步可以直接继续做：

1. 前端权限常量文件
2. 前端菜单与页面的权限映射
3. 数据库菜单表 / 权限表 / 角色权限关系初始化 SQL
4. 后端权限返回结构
5. 前端按钮级显隐控制

import {
  ClipboardCheck,
  FileEdit,
  FolderCog,
  LayoutDashboard,
  ListChecks,
  Settings,
  ShieldAlert,
  UserSquare2,
  Wrench,
} from "lucide-react";

export type AppView =
  | "workbench"
  | "my-todos"
  | "my-reports"
  | "voluntary-report"
  | "mandatory-report"
  | "anonymous-report"
  | "report-center"
  | "rectification-tasks"
  | "department-workbench"
  | "safety-verification"
  | "organizations"
  | "users"
  | "roles"
  | "dictionaries"
  | "number-rules"
  | "operation-logs"
  | "message-templates"
  | "flow-showcase";

export const SMS_PERMISSIONS = {
  workbenchView: "sms:workbench:view",
  todoView: "sms:todo:view",
  myReportView: "sms:my-report:view",
  reportVoluntaryView: "sms:report-voluntary:view",
  reportVoluntarySubmit: "sms:report-voluntary:submit",
  reportMandatoryView: "sms:report-mandatory:view",
  reportMandatorySubmit: "sms:report-mandatory:submit",
  reportAnonymousView: "sms:report-anonymous:view",
  reportAnonymousSubmit: "sms:report-anonymous:submit",
  reportCenterView: "sms:report-center:view",
  reportCenterDetail: "sms:report-center:detail",
  reportCenterReview: "sms:report-center:review",
  reportCenterAssignDepartment: "sms:report-center:assign-department",
  reportCenterTimeline: "sms:report-center:timeline",
  rectificationTaskView: "sms:rectification-task:view",
  rectificationTaskDetail: "sms:rectification-task:detail",
  rectificationTaskSubmitPlan: "sms:rectification-task:submit-plan",
  rectificationTaskSubmitResult: "sms:rectification-task:submit-result",
  departmentWorkbenchView: "sms:department-workbench:view",
  departmentWorkbenchAccept: "sms:department-workbench:accept",
  departmentWorkbenchInternalAssign: "sms:department-workbench:internal-assign",
  departmentWorkbenchApprovePlan: "sms:department-workbench:approve-plan",
  departmentWorkbenchApproveCompletion: "sms:department-workbench:approve-completion",
  safetyVerificationView: "sms:safety-verification:view",
  safetyVerificationVerify: "sms:safety-verification:verify",
  orgView: "sms:org:view",
  orgEdit: "sms:org:edit",
  userView: "sms:user:view",
  userEdit: "sms:user:edit",
  roleView: "sms:role:view",
  roleEdit: "sms:role:edit",
  dictView: "sms:dict:view",
  dictEdit: "sms:dict:edit",
  numberRuleView: "sms:number-rule:view",
  numberRuleEdit: "sms:number-rule:edit",
  operationLogView: "sms:operation-log:view",
  operationLogExport: "sms:operation-log:export",
  messageTemplateView: "sms:message-template:view",
  messageTemplateEdit: "sms:message-template:edit",
} as const;

export type SmsPermission = (typeof SMS_PERMISSIONS)[keyof typeof SMS_PERMISSIONS];

const REPORTER_PERMISSIONS: SmsPermission[] = [
  SMS_PERMISSIONS.workbenchView,
  SMS_PERMISSIONS.todoView,
  SMS_PERMISSIONS.myReportView,
  SMS_PERMISSIONS.reportVoluntaryView,
  SMS_PERMISSIONS.reportVoluntarySubmit,
  SMS_PERMISSIONS.reportMandatoryView,
  SMS_PERMISSIONS.reportMandatorySubmit,
  SMS_PERMISSIONS.reportAnonymousView,
  SMS_PERMISSIONS.reportAnonymousSubmit,
];

const SAFETY_ADMIN_PERMISSIONS: SmsPermission[] = [
  SMS_PERMISSIONS.workbenchView,
  SMS_PERMISSIONS.todoView,
  SMS_PERMISSIONS.reportCenterView,
  SMS_PERMISSIONS.reportCenterDetail,
  SMS_PERMISSIONS.reportCenterReview,
  SMS_PERMISSIONS.reportCenterAssignDepartment,
  SMS_PERMISSIONS.reportCenterTimeline,
  SMS_PERMISSIONS.safetyVerificationView,
  SMS_PERMISSIONS.safetyVerificationVerify,
  SMS_PERMISSIONS.operationLogView,
];

const DEPARTMENT_CONTACT_PERMISSIONS: SmsPermission[] = [
  SMS_PERMISSIONS.workbenchView,
  SMS_PERMISSIONS.todoView,
  SMS_PERMISSIONS.reportCenterView,
  SMS_PERMISSIONS.reportCenterDetail,
  SMS_PERMISSIONS.reportCenterTimeline,
  SMS_PERMISSIONS.departmentWorkbenchView,
  SMS_PERMISSIONS.departmentWorkbenchAccept,
  SMS_PERMISSIONS.departmentWorkbenchInternalAssign,
];

const DEPARTMENT_MANAGER_PERMISSIONS: SmsPermission[] = [
  SMS_PERMISSIONS.workbenchView,
  SMS_PERMISSIONS.todoView,
  SMS_PERMISSIONS.departmentWorkbenchView,
  SMS_PERMISSIONS.departmentWorkbenchApprovePlan,
  SMS_PERMISSIONS.departmentWorkbenchApproveCompletion,
  SMS_PERMISSIONS.rectificationTaskView,
  SMS_PERMISSIONS.rectificationTaskDetail,
];

const RECTIFICATION_OWNER_PERMISSIONS: SmsPermission[] = [
  SMS_PERMISSIONS.workbenchView,
  SMS_PERMISSIONS.todoView,
  SMS_PERMISSIONS.rectificationTaskView,
  SMS_PERMISSIONS.rectificationTaskDetail,
  SMS_PERMISSIONS.rectificationTaskSubmitPlan,
  SMS_PERMISSIONS.rectificationTaskSubmitResult,
];

const SYSTEM_ADMIN_PERMISSIONS: SmsPermission[] = [
  SMS_PERMISSIONS.orgView,
  SMS_PERMISSIONS.orgEdit,
  SMS_PERMISSIONS.userView,
  SMS_PERMISSIONS.userEdit,
  SMS_PERMISSIONS.roleView,
  SMS_PERMISSIONS.roleEdit,
  SMS_PERMISSIONS.dictView,
  SMS_PERMISSIONS.dictEdit,
  SMS_PERMISSIONS.numberRuleView,
  SMS_PERMISSIONS.numberRuleEdit,
  SMS_PERMISSIONS.operationLogView,
  SMS_PERMISSIONS.operationLogExport,
  SMS_PERMISSIONS.messageTemplateView,
  SMS_PERMISSIONS.messageTemplateEdit,
];

const SYSTEM_CONFIG_VIEW_PERMISSIONS: SmsPermission[] = [
  SMS_PERMISSIONS.orgView,
  SMS_PERMISSIONS.userView,
  SMS_PERMISSIONS.roleView,
  SMS_PERMISSIONS.dictView,
  SMS_PERMISSIONS.numberRuleView,
  SMS_PERMISSIONS.operationLogView,
  SMS_PERMISSIONS.messageTemplateView,
];

export const ROLE_PERMISSION_PACKAGES: Record<string, SmsPermission[]> = {
  REPORTER: REPORTER_PERMISSIONS,
  SAFETY_ADMIN: SAFETY_ADMIN_PERMISSIONS,
  DEPARTMENT_CONTACT: DEPARTMENT_CONTACT_PERMISSIONS,
  DEPARTMENT_MANAGER: DEPARTMENT_MANAGER_PERMISSIONS,
  RECTIFICATION_OWNER: RECTIFICATION_OWNER_PERMISSIONS,
  SYSTEM_ADMIN: SYSTEM_ADMIN_PERMISSIONS,
  SYSTEM_CONFIG_VIEW: SYSTEM_CONFIG_VIEW_PERMISSIONS,
};

export interface AppMenuItem {
  id: AppView;
  title: string;
  subtitle: string;
  requiredPermission: SmsPermission;
  implemented?: boolean;
}

export interface AppMenuSection {
  id: string;
  title: string;
  icon: typeof LayoutDashboard;
  items: AppMenuItem[];
}

export interface AppViewMeta {
  title: string;
  description: string;
  breadcrumb: string;
  requiredPermission: SmsPermission;
}

export const VIEW_ENABLED: Record<AppView, boolean> = {
  workbench: true,
  "my-todos": true,
  "my-reports": true,
  "voluntary-report": true,
  "mandatory-report": true,
  "anonymous-report": true,
  "report-center": true,
  "rectification-tasks": true,
  "department-workbench": true,
  "safety-verification": true,
  organizations: true,
  users: true,
  roles: true,
  dictionaries: true,
  "number-rules": true,
  "operation-logs": true,
  "message-templates": true,
  "flow-showcase": true,
};

export const menuSections: AppMenuSection[] = [
  {
    id: "home",
    title: "首页",
    icon: LayoutDashboard,
    items: [
      { id: "workbench", title: "工作台", subtitle: "首页总览与快捷入口", requiredPermission: SMS_PERMISSIONS.workbenchView },
      { id: "my-todos", title: "我的待办", subtitle: "按角色聚合待处理事项", requiredPermission: SMS_PERMISSIONS.todoView },
      { id: "my-reports", title: "我的报告", subtitle: "查看本人报告和流转进度", requiredPermission: SMS_PERMISSIONS.myReportView },
    ],
  },
  {
    id: "reports",
    title: "安全报告",
    icon: ShieldAlert,
    items: [
      { id: "voluntary-report", title: "自愿报告", subtitle: "员工主动上报入口", requiredPermission: SMS_PERMISSIONS.reportVoluntaryView },
      { id: "mandatory-report", title: "强制报告", subtitle: "固定模板报告入口", requiredPermission: SMS_PERMISSIONS.reportMandatoryView },
      { id: "anonymous-report", title: "匿名报告", subtitle: "公共匿名上报入口", requiredPermission: SMS_PERMISSIONS.reportAnonymousView },
      { id: "report-center", title: "报告中心", subtitle: "初审、分派与时间线", requiredPermission: SMS_PERMISSIONS.reportCenterView },
    ],
  },
  {
    id: "rectification",
    title: "整改闭环",
    icon: ClipboardCheck,
    items: [
      { id: "rectification-tasks", title: "整改任务台", subtitle: "责任人提交计划和结果", requiredPermission: SMS_PERMISSIONS.rectificationTaskView },
      { id: "department-workbench", title: "部门处理台", subtitle: "接收、分派、计划审批、完工审批", requiredPermission: SMS_PERMISSIONS.departmentWorkbenchView },
      { id: "safety-verification", title: "安全验证", subtitle: "安全管理员最终验证", requiredPermission: SMS_PERMISSIONS.safetyVerificationView },
    ],
  },
  {
    id: "foundation",
    title: "基础数据",
    icon: FolderCog,
    items: [
      { id: "organizations", title: "组织机构", subtitle: "组织树、层级与负责人", requiredPermission: SMS_PERMISSIONS.orgView },
      { id: "users", title: "用户管理", subtitle: "用户、部门、岗位、授权角色", requiredPermission: SMS_PERMISSIONS.userView },
      { id: "roles", title: "角色权限", subtitle: "角色权限包与适用范围", requiredPermission: SMS_PERMISSIONS.roleView },
      { id: "dictionaries", title: "字典配置", subtitle: "业务字典与枚举", requiredPermission: SMS_PERMISSIONS.dictView },
      { id: "number-rules", title: "编号规则", subtitle: "报告号与任务号规则", requiredPermission: SMS_PERMISSIONS.numberRuleView },
    ],
  },
  {
    id: "system",
    title: "系统管理",
    icon: Settings,
    items: [
      { id: "flow-showcase", title: "流程展示", subtitle: "流程图集中展示", requiredPermission: SMS_PERMISSIONS.operationLogView },
      { id: "message-templates", title: "消息模板", subtitle: "通知模板与变量", requiredPermission: SMS_PERMISSIONS.messageTemplateView },
      { id: "operation-logs", title: "操作日志", subtitle: "关键操作审计", requiredPermission: SMS_PERMISSIONS.operationLogView },
    ],
  },
];

export const viewMeta: Record<AppView, AppViewMeta> = {
  workbench: {
    title: "工作台",
    description: "集中查看一期主链路、我的待办、我的报告和常用快捷入口。",
    breadcrumb: "首页",
    requiredPermission: SMS_PERMISSIONS.workbenchView,
  },
  "my-todos": {
    title: "我的待办",
    description: "按当前用户职责聚合报告流转和整改闭环中的待处理事项。",
    breadcrumb: "首页",
    requiredPermission: SMS_PERMISSIONS.todoView,
  },
  "my-reports": {
    title: "我的报告",
    description: "查看本人提交的报告、当前状态和最新流转进度。",
    breadcrumb: "首页",
    requiredPermission: SMS_PERMISSIONS.myReportView,
  },
  "voluntary-report": {
    title: "自愿报告",
    description: "主动上报隐患、建议和一般不安全情况，保持轻量填写体验。",
    breadcrumb: "安全报告",
    requiredPermission: SMS_PERMISSIONS.reportVoluntaryView,
  },
  "mandatory-report": {
    title: "强制报告",
    description: "按 AACM 固定模板采集事件信息，并以结构化方式提交。",
    breadcrumb: "安全报告",
    requiredPermission: SMS_PERMISSIONS.reportMandatoryView,
  },
  "anonymous-report": {
    title: "匿名报告",
    description: "在不暴露个人身份的前提下提交报告。",
    breadcrumb: "安全报告",
    requiredPermission: SMS_PERMISSIONS.reportAnonymousView,
  },
  "report-center": {
    title: "报告中心",
    description: "执行初审、责任部门分派、时间线查看和详情处理。",
    breadcrumb: "安全报告",
    requiredPermission: SMS_PERMISSIONS.reportCenterView,
  },
  "rectification-tasks": {
    title: "整改任务台",
    description: "责任人提交整改计划、整改结果和相关证据。",
    breadcrumb: "整改闭环",
    requiredPermission: SMS_PERMISSIONS.rectificationTaskView,
  },
  "department-workbench": {
    title: "部门处理台",
    description: "部门接口人和部门负责人处理接收、分派和审批。",
    breadcrumb: "整改闭环",
    requiredPermission: SMS_PERMISSIONS.departmentWorkbenchView,
  },
  "safety-verification": {
    title: "安全验证",
    description: "安全管理员对整改结果进行验证并关闭归档。",
    breadcrumb: "整改闭环",
    requiredPermission: SMS_PERMISSIONS.safetyVerificationView,
  },
  organizations: {
    title: "组织机构",
    description: "维护组织层级、状态和责任归属关系。",
    breadcrumb: "基础数据",
    requiredPermission: SMS_PERMISSIONS.orgView,
  },
  users: {
    title: "用户管理",
    description: "维护用户、岗位、所属部门、账号状态和授权角色。",
    breadcrumb: "基础数据",
    requiredPermission: SMS_PERMISSIONS.userView,
  },
  roles: {
    title: "角色权限",
    description: "维护角色范围、权限包和覆盖用户。",
    breadcrumb: "基础数据",
    requiredPermission: SMS_PERMISSIONS.roleView,
  },
  dictionaries: {
    title: "字典配置",
    description: "维护字典类型、字典项和统一枚举口径。",
    breadcrumb: "基础数据",
    requiredPermission: SMS_PERMISSIONS.dictView,
  },
  "number-rules": {
    title: "编号规则",
    description: "维护业务编号规则、流水位数和示例编号。",
    breadcrumb: "基础数据",
    requiredPermission: SMS_PERMISSIONS.numberRuleView,
  },
  "operation-logs": {
    title: "操作日志",
    description: "查看审计日志、操作结果和接口信息。",
    breadcrumb: "系统管理",
    requiredPermission: SMS_PERMISSIONS.operationLogView,
  },
  "message-templates": {
    title: "消息模板",
    description: "维护通知模板、变量占位和渠道配置。",
    breadcrumb: "系统管理",
    requiredPermission: SMS_PERMISSIONS.messageTemplateView,
  },
  "flow-showcase": {
    title: "流程展示",
    description: "通过流程图展示一期主流程和后续预留流程。",
    breadcrumb: "系统管理",
    requiredPermission: SMS_PERMISSIONS.operationLogView,
  },
};

export const sectionIconMap: Record<AppView, typeof LayoutDashboard> = {
  workbench: LayoutDashboard,
  "my-todos": ListChecks,
  "my-reports": FileEdit,
  "voluntary-report": FileEdit,
  "mandatory-report": FileEdit,
  "anonymous-report": FileEdit,
  "report-center": ShieldAlert,
  "rectification-tasks": ClipboardCheck,
  "department-workbench": UserSquare2,
  "safety-verification": Wrench,
  organizations: FolderCog,
  users: UserSquare2,
  roles: Settings,
  dictionaries: FolderCog,
  "number-rules": FileEdit,
  "operation-logs": ListChecks,
  "message-templates": FileEdit,
  "flow-showcase": Wrench,
};

export function isViewEnabled(view: AppView) {
  return VIEW_ENABLED[view];
}

export function canAccessView(permissions: Set<SmsPermission>, view: AppView) {
  const meta = viewMeta[view];
  return isViewEnabled(view) && permissions.has(meta.requiredPermission);
}

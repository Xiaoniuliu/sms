import {
  ClipboardCheck,
  FileEdit,
  FolderCog,
  LayoutDashboard,
  ListChecks,
  Settings,
  ShieldAlert,
  Smartphone,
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
  | "risk-hazards"
  | "risk-register"
  | "risk-actions"
  | "risk-reviews"
  | "audit-plans"
  | "audit-templates"
  | "audit-executions"
  | "audit-rechecks"
  | "event-register"
  | "event-investigations"
  | "feedbacks"
  | "organizations"
  | "users"
  | "roles"
  | "dictionaries"
  | "number-rules"
  | "dingtalk-sync"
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
  reportCenterReviewInitial: "sms:report-center:review-initial",
  reportCenterAssignDepartment: "sms:report-center:assign-department",
  reportCenterAssignResponsibility: "sms:report-center:assign-responsibility",
  reportCenterCompleteMandatoryForm: "sms:report-center:complete-mandatory-form",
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
  rectificationSafetyOfficeApprovePlan: "sms:rectification:safety-office-approve-plan",
  rectificationSystemJudge: "sms:rectification:system-judge",
  rectificationSystemOwnerApprove: "sms:rectification:system-owner-approve",
  rectificationAssignAuditor: "sms:rectification:assign-auditor",
  rectificationAuditorCertify: "sms:rectification:auditor-certify",
  rectificationOfficeLeaderFinalApprove: "sms:rectification:office-leader-final-approve",
  rectificationSystemOwnerCloseApprove: "sms:rectification:system-owner-close-approve",
  riskHazardView: "sms:risk-hazard:view",
  riskHazardEdit: "sms:risk-hazard:edit",
  riskRegisterView: "sms:risk-register:view",
  riskRegisterCreate: "sms:risk-register:create",
  riskRegisterAssess: "sms:risk-register:assess",
  riskRegisterApprove: "sms:risk-register:approve",
  riskRegisterArchive: "sms:risk-register:archive",
  riskActionView: "sms:risk-action:view",
  riskActionCreate: "sms:risk-action:create",
  riskActionSubmitResult: "sms:risk-action:submit-result",
  riskActionVerify: "sms:risk-action:verify",
  riskReviewView: "sms:risk-review:view",
  riskReviewCreate: "sms:risk-review:create",
  riskReviewArchive: "sms:risk-review:archive",
  auditPlanView: "sms:audit-plan:view",
  auditPlanEdit: "sms:audit-plan:edit",
  auditTemplateView: "sms:audit-template:view",
  auditTemplateEdit: "sms:audit-template:edit",
  auditExecutionView: "sms:audit-execution:view",
  auditExecutionEdit: "sms:audit-execution:edit",
  auditFindingView: "sms:audit-finding:view",
  auditFindingRectification: "sms:audit-finding:rectification",
  auditFindingRecheck: "sms:audit-finding:recheck",
  eventCaseView: "sms:event-case:view",
  eventCaseEdit: "sms:event-case:edit",
  eventTeamEdit: "sms:event-team:edit",
  eventCauseEdit: "sms:event-cause:edit",
  eventReportEdit: "sms:event-report:edit",
  eventReportApprove: "sms:event-report:approve",
  eventActionEdit: "sms:event-action:edit",
  feedbackView: "sms:feedback:view",
  feedbackReview: "sms:feedback:review",
  feedbackPublish: "sms:feedback:publish",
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
  dingTalkSyncView: "sms:dingtalk-sync:view",
  dingTalkSyncRun: "sms:dingtalk-sync:sync",
  dingTalkSyncBind: "sms:dingtalk-sync:bind",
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
  SMS_PERMISSIONS.rectificationSafetyOfficeApprovePlan,
  SMS_PERMISSIONS.rectificationAssignAuditor,
  SMS_PERMISSIONS.rectificationAuditorCertify,
  SMS_PERMISSIONS.operationLogView,
];

const FLOW_OPERATOR_PERMISSIONS: SmsPermission[] = [
  SMS_PERMISSIONS.workbenchView,
  SMS_PERMISSIONS.todoView,
  SMS_PERMISSIONS.reportCenterView,
  SMS_PERMISSIONS.reportCenterDetail,
  SMS_PERMISSIONS.reportCenterTimeline,
  SMS_PERMISSIONS.departmentWorkbenchView,
  SMS_PERMISSIONS.departmentWorkbenchAccept,
  SMS_PERMISSIONS.departmentWorkbenchInternalAssign,
  SMS_PERMISSIONS.rectificationSystemJudge,
];

const DEPARTMENT_MANAGER_PERMISSIONS: SmsPermission[] = [
  SMS_PERMISSIONS.workbenchView,
  SMS_PERMISSIONS.todoView,
  SMS_PERMISSIONS.departmentWorkbenchView,
  SMS_PERMISSIONS.departmentWorkbenchApprovePlan,
  SMS_PERMISSIONS.departmentWorkbenchApproveCompletion,
  SMS_PERMISSIONS.rectificationSystemOwnerApprove,
  SMS_PERMISSIONS.rectificationOfficeLeaderFinalApprove,
  SMS_PERMISSIONS.rectificationSystemOwnerCloseApprove,
  SMS_PERMISSIONS.rectificationTaskView,
  SMS_PERMISSIONS.rectificationTaskDetail,
];

const RECTIFICATION_EXECUTOR_PERMISSIONS: SmsPermission[] = [
  SMS_PERMISSIONS.workbenchView,
  SMS_PERMISSIONS.todoView,
  SMS_PERMISSIONS.rectificationTaskView,
  SMS_PERMISSIONS.rectificationTaskDetail,
  SMS_PERMISSIONS.rectificationTaskSubmitPlan,
  SMS_PERMISSIONS.rectificationTaskSubmitResult,
];

const RISK_MANAGER_PERMISSIONS: SmsPermission[] = [
  SMS_PERMISSIONS.workbenchView,
  SMS_PERMISSIONS.todoView,
  SMS_PERMISSIONS.riskHazardView,
  SMS_PERMISSIONS.riskHazardEdit,
  SMS_PERMISSIONS.riskRegisterView,
  SMS_PERMISSIONS.riskRegisterCreate,
  SMS_PERMISSIONS.riskRegisterAssess,
  SMS_PERMISSIONS.riskRegisterApprove,
  SMS_PERMISSIONS.riskRegisterArchive,
  SMS_PERMISSIONS.riskActionView,
  SMS_PERMISSIONS.riskActionCreate,
  SMS_PERMISSIONS.riskActionSubmitResult,
  SMS_PERMISSIONS.riskActionVerify,
  SMS_PERMISSIONS.riskReviewView,
  SMS_PERMISSIONS.riskReviewCreate,
  SMS_PERMISSIONS.riskReviewArchive,
];

const AUDIT_MANAGER_PERMISSIONS: SmsPermission[] = [
  SMS_PERMISSIONS.workbenchView,
  SMS_PERMISSIONS.todoView,
  SMS_PERMISSIONS.auditPlanView,
  SMS_PERMISSIONS.auditPlanEdit,
  SMS_PERMISSIONS.auditTemplateView,
  SMS_PERMISSIONS.auditTemplateEdit,
  SMS_PERMISSIONS.auditExecutionView,
  SMS_PERMISSIONS.auditExecutionEdit,
  SMS_PERMISSIONS.auditFindingView,
  SMS_PERMISSIONS.auditFindingRectification,
  SMS_PERMISSIONS.auditFindingRecheck,
];

const EVENT_MANAGER_PERMISSIONS: SmsPermission[] = [
  SMS_PERMISSIONS.workbenchView,
  SMS_PERMISSIONS.todoView,
  SMS_PERMISSIONS.eventCaseView,
  SMS_PERMISSIONS.eventCaseEdit,
  SMS_PERMISSIONS.eventTeamEdit,
  SMS_PERMISSIONS.eventCauseEdit,
  SMS_PERMISSIONS.eventReportEdit,
  SMS_PERMISSIONS.eventReportApprove,
  SMS_PERMISSIONS.eventActionEdit,
  SMS_PERMISSIONS.feedbackView,
  SMS_PERMISSIONS.feedbackReview,
  SMS_PERMISSIONS.feedbackPublish,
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
  SMS_PERMISSIONS.dingTalkSyncView,
  SMS_PERMISSIONS.dingTalkSyncRun,
  SMS_PERMISSIONS.dingTalkSyncBind,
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
  SMS_PERMISSIONS.dingTalkSyncView,
  SMS_PERMISSIONS.operationLogView,
  SMS_PERMISSIONS.messageTemplateView,
];

const SAFETY_OFFICE_LEADER_PERMISSIONS: SmsPermission[] = [
  SMS_PERMISSIONS.workbenchView,
  SMS_PERMISSIONS.todoView,
  SMS_PERMISSIONS.departmentWorkbenchView,
  SMS_PERMISSIONS.rectificationTaskDetail,
  SMS_PERMISSIONS.rectificationSafetyOfficeApprovePlan,
  SMS_PERMISSIONS.rectificationOfficeLeaderFinalApprove,
];

const SAFETY_SYSTEM_CONTACT_PERMISSIONS: SmsPermission[] = [
  SMS_PERMISSIONS.workbenchView,
  SMS_PERMISSIONS.todoView,
  SMS_PERMISSIONS.safetyVerificationView,
  SMS_PERMISSIONS.rectificationTaskDetail,
  SMS_PERMISSIONS.rectificationAssignAuditor,
];

const SAFETY_AUDITOR_PERMISSIONS: SmsPermission[] = [
  SMS_PERMISSIONS.workbenchView,
  SMS_PERMISSIONS.todoView,
  SMS_PERMISSIONS.safetyVerificationView,
  SMS_PERMISSIONS.rectificationTaskDetail,
  SMS_PERMISSIONS.rectificationAuditorCertify,
];

const SAFETY_SYSTEM_OWNER_PERMISSIONS: SmsPermission[] = [
  SMS_PERMISSIONS.workbenchView,
  SMS_PERMISSIONS.todoView,
  SMS_PERMISSIONS.safetyVerificationView,
  SMS_PERMISSIONS.rectificationTaskDetail,
  SMS_PERMISSIONS.rectificationSystemOwnerCloseApprove,
];

export const ROLE_PERMISSION_PACKAGES: Record<string, SmsPermission[]> = {
  REPORTER: REPORTER_PERMISSIONS,
  SAFETY_ADMIN: SAFETY_ADMIN_PERMISSIONS,
  FLOW_OPERATOR: FLOW_OPERATOR_PERMISSIONS,
  DEPARTMENT_CONTACT: FLOW_OPERATOR_PERMISSIONS,
  DEPARTMENT_MANAGER: DEPARTMENT_MANAGER_PERMISSIONS,
  OFFICE_LEADER: DEPARTMENT_MANAGER_PERMISSIONS,
  SAFETY_OFFICE_LEADER: SAFETY_OFFICE_LEADER_PERMISSIONS,
  SAFETY_SYSTEM_CONTACT: SAFETY_SYSTEM_CONTACT_PERMISSIONS,
  SAFETY_AUDITOR: SAFETY_AUDITOR_PERMISSIONS,
  SAFETY_SYSTEM_OWNER: SAFETY_SYSTEM_OWNER_PERMISSIONS,
  RECTIFICATION_EXECUTOR: RECTIFICATION_EXECUTOR_PERMISSIONS,
  RECTIFICATION_OWNER: RECTIFICATION_EXECUTOR_PERMISSIONS,
  RISK_MANAGER: RISK_MANAGER_PERMISSIONS,
  AUDIT_MANAGER: AUDIT_MANAGER_PERMISSIONS,
  EVENT_MANAGER: EVENT_MANAGER_PERMISSIONS,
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
  "risk-hazards": true,
  "risk-register": true,
  "risk-actions": true,
  "risk-reviews": true,
  "audit-plans": true,
  "audit-templates": true,
  "audit-executions": true,
  "audit-rechecks": true,
  "event-register": true,
  "event-investigations": true,
  feedbacks: true,
  organizations: true,
  users: true,
  roles: true,
  dictionaries: true,
  "number-rules": true,
  "dingtalk-sync": true,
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
      {
        id: "workbench",
        title: "首页",
        subtitle: "首页内统一承载我的待办、我的报告和快捷入口",
        requiredPermission: SMS_PERMISSIONS.workbenchView,
      },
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
      { id: "rectification-tasks", title: "整改任务台", subtitle: "整改计划、结果与证据", requiredPermission: SMS_PERMISSIONS.rectificationTaskView },
      { id: "department-workbench", title: "部门处理台", subtitle: "接收、内部分派、计划审批和完工审批", requiredPermission: SMS_PERMISSIONS.departmentWorkbenchView },
      { id: "safety-verification", title: "安全侧处理", subtitle: "安全系统接口人分发、审计员再认证与关闭前审批", requiredPermission: SMS_PERMISSIONS.safetyVerificationView },
    ],
  },
  {
    id: "risk",
    title: "风险管理",
    icon: ShieldAlert,
    items: [
      { id: "risk-hazards", title: "危险源库", subtitle: "危险源维护、分类与场景管理", requiredPermission: SMS_PERMISSIONS.riskHazardView },
      { id: "risk-register", title: "风险台账", subtitle: "手工创建、报告转风险和风险评估", requiredPermission: SMS_PERMISSIONS.riskRegisterView },
      { id: "risk-actions", title: "控制措施", subtitle: "下发控制措施、提交结果和验证", requiredPermission: SMS_PERMISSIONS.riskActionView },
      { id: "risk-reviews", title: "风险复评", subtitle: "发起复评并完成归档", requiredPermission: SMS_PERMISSIONS.riskReviewView },
    ],
  },
  {
    id: "audit",
    title: "审核监督",
    icon: ClipboardCheck,
    items: [
      { id: "audit-plans", title: "审核计划", subtitle: "编制、发布与关闭审核计划", requiredPermission: SMS_PERMISSIONS.auditPlanView },
      { id: "audit-templates", title: "检查模板", subtitle: "维护检查模板和检查项", requiredPermission: SMS_PERMISSIONS.auditTemplateView },
      { id: "audit-executions", title: "现场检查", subtitle: "开展现场检查并生成审核问题", requiredPermission: SMS_PERMISSIONS.auditExecutionView },
      { id: "audit-rechecks", title: "问题复核", subtitle: "下发整改、复核关闭与抽查记录", requiredPermission: SMS_PERMISSIONS.auditFindingView },
    ],
  },
  {
    id: "event",
    title: "事件调查",
    icon: ShieldAlert,
    items: [
      { id: "event-register", title: "事件登记", subtitle: "事件登记、分级与调查组长指派", requiredPermission: SMS_PERMISSIONS.eventCaseView },
      { id: "event-investigations", title: "调查台账", subtitle: "团队、证据、时间线、原因分析与调查报告", requiredPermission: SMS_PERMISSIONS.eventCaseView },
      { id: "feedbacks", title: "经验反馈", subtitle: "反馈起草、审核、发布与归档", requiredPermission: SMS_PERMISSIONS.feedbackView },
    ],
  },
  {
    id: "foundation",
    title: "基础数据",
    icon: FolderCog,
    items: [
      { id: "organizations", title: "公司结构", subtitle: "公司、部门、处室与负责人", requiredPermission: SMS_PERMISSIONS.orgView },
      { id: "users", title: "用户管理", subtitle: "结构岗位、业务角色与账号", requiredPermission: SMS_PERMISSIONS.userView },
      { id: "roles", title: "角色权限", subtitle: "业务角色与权限范围", requiredPermission: SMS_PERMISSIONS.roleView },
      { id: "dictionaries", title: "字典配置", subtitle: "业务字典与中文口径", requiredPermission: SMS_PERMISSIONS.dictView },
      { id: "number-rules", title: "编号规则", subtitle: "报告号与任务号生成规则", requiredPermission: SMS_PERMISSIONS.numberRuleView },
      { id: "dingtalk-sync", title: "钉钉同步", subtitle: "同步节点、映射与纳入", requiredPermission: SMS_PERMISSIONS.dingTalkSyncView },
    ],
  },
  {
    id: "system",
    title: "系统管理",
    icon: Settings,
    items: [
      { id: "flow-showcase", title: "流程展示", subtitle: "流程图集中展示", requiredPermission: SMS_PERMISSIONS.messageTemplateView },
      { id: "message-templates", title: "消息模板", subtitle: "通知模板与变量", requiredPermission: SMS_PERMISSIONS.messageTemplateView },
      { id: "operation-logs", title: "操作日志", subtitle: "关键操作审计", requiredPermission: SMS_PERMISSIONS.operationLogView },
    ],
  },
];

export const viewMeta: Record<AppView, AppViewMeta> = {
  workbench: {
    title: "首页",
    description: "集中查看我的待办、我的报告和常用快捷入口。",
    breadcrumb: "首页",
    requiredPermission: SMS_PERMISSIONS.workbenchView,
  },
  "my-todos": {
    title: "我的待办",
    description: "首页内部的待办视图，聚合当前用户真正需要处理的事项。",
    breadcrumb: "首页",
    requiredPermission: SMS_PERMISSIONS.todoView,
  },
  "my-reports": {
    title: "我的报告",
    description: "首页内部的本人报告视图，用于查看状态和流转进度。",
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
    description: "按固定模板采集事件信息，并以结构化方式提交。",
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
      description: "执行初审、责任处室分派、时间线查看和详情处理。",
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
    description: "部门流转岗和负责人处理接收、内部分派与审批。",
    breadcrumb: "整改闭环",
    requiredPermission: SMS_PERMISSIONS.departmentWorkbenchView,
  },
  "safety-verification": {
    title: "安全侧处理",
    description: "承接安全系统接口人分发、安全审计员再认证和关闭前审批。",
    breadcrumb: "整改闭环",
    requiredPermission: SMS_PERMISSIONS.safetyVerificationView,
  },
  "risk-hazards": {
    title: "危险源库",
    description: "维护危险源名称、类别、场景和归属单位，作为风险识别的基础数据。",
    breadcrumb: "风险管理",
    requiredPermission: SMS_PERMISSIONS.riskHazardView,
  },
  "risk-register": {
    title: "风险台账",
    description: "手工创建风险、从报告或审核问题转化风险，并完成风险评估与审批。",
    breadcrumb: "风险管理",
    requiredPermission: SMS_PERMISSIONS.riskRegisterView,
  },
  "risk-actions": {
    title: "控制措施",
    description: "对风险下发控制措施，提交执行结果并完成验证。",
    breadcrumb: "风险管理",
    requiredPermission: SMS_PERMISSIONS.riskActionView,
  },
  "risk-reviews": {
    title: "风险复评",
    description: "基于控制措施结果发起风险复评，并在符合条件时完成归档。",
    breadcrumb: "风险管理",
    requiredPermission: SMS_PERMISSIONS.riskReviewView,
  },
  "audit-plans": {
    title: "审核计划",
    description: "维护年度、季度、专项和临时审核计划，发布后进入现场检查。",
    breadcrumb: "审核监督",
    requiredPermission: SMS_PERMISSIONS.auditPlanView,
  },
  "audit-templates": {
    title: "检查模板",
    description: "维护检查模板、检查项和模板复制启停。",
    breadcrumb: "审核监督",
    requiredPermission: SMS_PERMISSIONS.auditTemplateView,
  },
  "audit-executions": {
    title: "现场检查",
    description: "基于审核计划和检查模板执行现场检查、记录结果并生成审核问题。",
    breadcrumb: "审核监督",
    requiredPermission: SMS_PERMISSIONS.auditExecutionView,
  },
  "audit-rechecks": {
    title: "问题复核",
    description: "下发审核问题整改、查看联动整改状态并完成复核关闭。",
    breadcrumb: "审核监督",
    requiredPermission: SMS_PERMISSIONS.auditFindingView,
  },
  "event-register": {
    title: "事件登记",
    description: "登记事件、完成分级并指派调查组长。",
    breadcrumb: "事件调查",
    requiredPermission: SMS_PERMISSIONS.eventCaseView,
  },
  "event-investigations": {
    title: "调查台账",
    description: "维护调查团队、证据、时间线、原因分析、调查报告和调查措施。",
    breadcrumb: "事件调查",
    requiredPermission: SMS_PERMISSIONS.eventCaseView,
  },
  feedbacks: {
    title: "经验反馈",
    description: "从事件生成经验反馈并完成审核、发布与归档。",
    breadcrumb: "事件调查",
    requiredPermission: SMS_PERMISSIONS.feedbackView,
  },
  organizations: {
    title: "公司结构",
    description: "维护公司、部门、处室以及负责人归属关系。",
    breadcrumb: "基础数据",
    requiredPermission: SMS_PERMISSIONS.orgView,
  },
  users: {
    title: "用户管理",
    description: "维护人员账号、归属单位、结构岗位和业务角色。",
    breadcrumb: "基础数据",
    requiredPermission: SMS_PERMISSIONS.userView,
  },
  roles: {
    title: "角色权限",
    description: "维护业务角色、权限范围和启用状态。",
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
    description: "维护报告号、任务号等业务编号规则。",
    breadcrumb: "基础数据",
    requiredPermission: SMS_PERMISSIONS.numberRuleView,
  },
  "dingtalk-sync": {
    title: "钉钉同步",
    description: "查看同步节点、执行同步并将钉钉节点纳入系统结构。",
    breadcrumb: "基础数据",
    requiredPermission: SMS_PERMISSIONS.dingTalkSyncView,
  },
  "operation-logs": {
    title: "操作日志",
    description: "查看关键操作、业务流转和接口留痕。",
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
    description: "集中查看一期和二期流程图，便于评审和培训。",
    breadcrumb: "系统管理",
    requiredPermission: SMS_PERMISSIONS.messageTemplateView,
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
  "risk-hazards": ShieldAlert,
  "risk-register": ShieldAlert,
  "risk-actions": Wrench,
  "risk-reviews": ListChecks,
  "audit-plans": ClipboardCheck,
  "audit-templates": FileEdit,
  "audit-executions": ListChecks,
  "audit-rechecks": ClipboardCheck,
  "event-register": ShieldAlert,
  "event-investigations": ListChecks,
  feedbacks: FileEdit,
  organizations: FolderCog,
  users: UserSquare2,
  roles: Settings,
  dictionaries: FolderCog,
  "number-rules": FileEdit,
  "dingtalk-sync": Smartphone,
  "operation-logs": ListChecks,
  "message-templates": FileEdit,
  "flow-showcase": Wrench,
};

export function isViewEnabled(view: AppView) {
  return VIEW_ENABLED[view];
}

export function canAccessView(permissions: Set<SmsPermission>, view: AppView) {
  return permissions.has(viewMeta[view].requiredPermission);
}

import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import type { CurrentUser, RectificationStatus, RectificationTaskItem, ReportListItem } from "@/lib/sms-types";

export interface WorkflowTodoItem {
  key: string;
  kind: "report" | "rectification";
  title: string;
  reportNo: string;
  taskNo: string | null;
  stage: string;
  status: string;
  dueDate: string | null;
  roleHint: string;
  actionHash: string;
  actionLabel: string;
}

export function canLoadRectificationTodos(permissions: Set<SmsPermission>) {
  return (
    permissions.has(SMS_PERMISSIONS.rectificationTaskView) ||
    permissions.has(SMS_PERMISSIONS.departmentWorkbenchView) ||
    permissions.has(SMS_PERMISSIONS.safetyVerificationView)
  );
}

function resolveReportRole(report: ReportListItem, currentUser: CurrentUser | null, permissions: Set<SmsPermission>) {
  if (!currentUser || String(report.currentAssigneeId) !== String(currentUser.userId)) {
    return "";
  }

  if (permissions.has(SMS_PERMISSIONS.reportCenterReview) && report.status === "SUBMITTED") {
    return "安全管理员待初审";
  }
  if (permissions.has(SMS_PERMISSIONS.reportCenterAssignDepartment) && report.status === "UNDER_REVIEW") {
    return "安全管理员待分派责任部门";
  }

  return "";
}

export function resolveRectificationRole(task: RectificationTaskItem, currentUser: CurrentUser | null, permissions: Set<SmsPermission>) {
  if (!currentUser) {
    return "";
  }

  const normalizedUserId = String(currentUser.userId);
  if (task.status === "PENDING_ACCEPT" && String(task.departmentContactId) === normalizedUserId && permissions.has(SMS_PERMISSIONS.departmentWorkbenchAccept)) {
    return "部门接口人待接收";
  }
  if (
    task.status === "PENDING_INTERNAL_ASSIGN" &&
    String(task.departmentContactId) === normalizedUserId &&
    permissions.has(SMS_PERMISSIONS.departmentWorkbenchInternalAssign)
  ) {
    return "部门接口人待内部分发";
  }
  if (task.status === "PENDING_PLAN_SUBMIT" && String(task.assigneeId) === normalizedUserId && permissions.has(SMS_PERMISSIONS.rectificationTaskSubmitPlan)) {
    return "责任人待提交整改计划";
  }
  if (
    task.status === "PENDING_PLAN_APPROVAL" &&
    String(task.departmentApproverId) === normalizedUserId &&
    permissions.has(SMS_PERMISSIONS.departmentWorkbenchApprovePlan)
  ) {
    return "部门负责人待审批计划";
  }
  if (
    ["IMPLEMENTING", "REJECTED_TO_IMPLEMENT", "RECTIFYING"].includes(task.status) &&
    String(task.assigneeId) === normalizedUserId &&
    permissions.has(SMS_PERMISSIONS.rectificationTaskSubmitResult)
  ) {
    return "责任人待提交整改结果";
  }
  if (
    task.status === "PENDING_COMPLETION_APPROVAL" &&
    String(task.departmentApproverId) === normalizedUserId &&
    permissions.has(SMS_PERMISSIONS.departmentWorkbenchApproveCompletion)
  ) {
    return "部门负责人待审批完工";
  }
  if (task.status === "PENDING_VERIFICATION" && permissions.has(SMS_PERMISSIONS.safetyVerificationVerify)) {
    return "安全管理员待验证";
  }
  return "";
}

export function resolveRectificationTarget(status: RectificationStatus) {
  if (["PENDING_ACCEPT", "PENDING_INTERNAL_ASSIGN", "PENDING_PLAN_APPROVAL", "PENDING_COMPLETION_APPROVAL"].includes(status)) {
    return { hash: "#/department-workbench", label: "进入部门处理台" };
  }
  if (status === "PENDING_VERIFICATION") {
    return { hash: "#/safety-verification", label: "进入安全验证" };
  }
  return { hash: "#/rectification-tasks", label: "进入整改任务台" };
}

export function buildReportTodos(reports: ReportListItem[], currentUser: CurrentUser | null, permissions: Set<SmsPermission>): WorkflowTodoItem[] {
  return reports.flatMap((report) => {
    const roleHint = resolveReportRole(report, currentUser, permissions);
    if (!roleHint) {
      return [];
    }
    return [
      {
        key: `report-${report.reportNo}`,
        kind: "report" as const,
        title: report.title,
        reportNo: report.reportNo,
        taskNo: null,
        stage: report.currentStage,
        status: report.status,
        dueDate: report.createdAt,
        roleHint,
        actionHash: "#/report-center",
        actionLabel: "进入报告中心",
      },
    ];
  });
}

export function buildRectificationTodos(tasks: RectificationTaskItem[], currentUser: CurrentUser | null, permissions: Set<SmsPermission>): WorkflowTodoItem[] {
  return tasks.flatMap((task) => {
    const roleHint = resolveRectificationRole(task, currentUser, permissions);
    if (!roleHint) {
      return [];
    }
    const target = resolveRectificationTarget(task.status);
    return [
      {
        key: `rectification-${task.taskNo}-${roleHint}`,
        kind: "rectification" as const,
        title: task.reportTitle?.trim() || task.sourceNo || task.taskNo,
        reportNo: task.sourceNo,
        taskNo: task.taskNo,
        stage: task.currentStage,
        status: task.status,
        dueDate: task.dueDate,
        roleHint,
        actionHash: target.hash,
        actionLabel: target.label,
      },
    ];
  });
}

export function buildWorkflowTodos(
  reports: ReportListItem[],
  tasks: RectificationTaskItem[],
  currentUser: CurrentUser | null,
  permissions: Set<SmsPermission>,
) {
  return [...buildReportTodos(reports, currentUser, permissions), ...buildRectificationTodos(tasks, currentUser, permissions)];
}

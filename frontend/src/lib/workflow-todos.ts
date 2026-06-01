import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import type { CurrentUser, RectificationTaskItem, ReportListItem } from "@/lib/sms-types";

export type RectificationViewMode = "rectification" | "department" | "verification";

export function resolveReportRoleHint(report: ReportListItem, currentUser: CurrentUser | null, permissions: ReadonlySet<SmsPermission>) {
  if (!currentUser) {
    return "";
  }

  const currentUserId = String(currentUser.userId);
  if (permissions.has(SMS_PERMISSIONS.reportCenterReview) && report.status === "SUBMITTED" && String(report.currentAssigneeId) === currentUserId) {
    return "信息管理员待初审";
  }
  if (
    permissions.has(SMS_PERMISSIONS.reportCenterAssignDepartment) &&
    report.status === "UNDER_REVIEW" &&
    String(report.currentAssigneeId) === currentUserId
  ) {
    return "信息管理员待分派责任部门";
  }
  if (
    permissions.has(SMS_PERMISSIONS.departmentWorkbenchAccept) &&
    report.status === "DEPT_ASSIGNED" &&
    String(report.departmentContactId) === currentUserId
  ) {
    return "系统接口人待接收";
  }
  if (
    permissions.has(SMS_PERMISSIONS.reportCenterView) &&
    [
      "INTERNAL_DISPATCHED",
      "PLAN_PENDING_APPROVAL",
      "PENDING_SAFETY_OFFICE_PLAN_APPROVAL",
      "IMPLEMENTING",
      "COMPLETION_PENDING_APPROVAL",
      "PENDING_DEPARTMENT_JUDGMENT",
      "PENDING_DEPARTMENT_OWNER_APPROVAL",
      "PENDING_SAFETY_AUDITOR_ASSIGNMENT",
      "PENDING_SAFETY_AUDITOR_CERTIFICATION",
      "PENDING_OFFICE_LEADER_FINAL_APPROVAL",
      "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL",
      "PENDING_VERIFICATION",
    ].includes(report.status) &&
    String(report.departmentContactId) === currentUserId
  ) {
    return "系统接口人待查看处理进度";
  }
  return "";
}

export function isReportActionableForCurrentUser(report: ReportListItem, currentUser: CurrentUser | null, permissions: ReadonlySet<SmsPermission>) {
  return Boolean(resolveReportRoleHint(report, currentUser, permissions));
}

export function matchesRectificationMode(task: RectificationTaskItem, mode: RectificationViewMode, currentUser: CurrentUser | null) {
  if (!currentUser) {
    return false;
  }
  const userId = String(currentUser.userId);
  const roles = [...(currentUser.roles ?? []), ...(currentUser.businessRoles ?? [])];
  if (task.status === "CLOSED") {
    if (mode === "department") {
      return [task.departmentContactId, task.departmentApproverId, task.currentHandlerId].some((id) => id != null && String(id) === userId);
    }
    if (mode === "verification") {
      return [task.safetyContactId, task.safetyAuditorId, task.verificationAssigneeId, task.safetySystemOwnerId, task.currentHandlerId].some(
        (id) => id != null && String(id) === userId,
      );
    }
    return String(task.assigneeId) === userId;
  }
  if (mode === "department") {
    if (["PENDING_ACCEPT", "PENDING_INTERNAL_ASSIGN", "PENDING_DEPARTMENT_JUDGMENT"].includes(task.status)) {
      return String(task.departmentContactId) === userId;
    }
    if (["PENDING_PLAN_APPROVAL", "PENDING_COMPLETION_APPROVAL", "PENDING_OFFICE_LEADER_FINAL_APPROVAL"].includes(task.status)) {
      return String(task.departmentApproverId) === userId;
    }
    if (["PENDING_DEPARTMENT_OWNER_APPROVAL", "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL"].includes(task.status)) {
      return String(task.currentHandlerId) === userId;
    }
    return false;
  }
  if (mode === "verification") {
    if (task.status === "PENDING_SAFETY_OFFICE_PLAN_APPROVAL") {
      return roles.includes("SAFETY_OFFICE_LEADER") && (!task.currentHandlerId || String(task.currentHandlerId) === userId);
    }
    if (task.status === "PENDING_SAFETY_AUDITOR_ASSIGNMENT") {
      return !task.currentHandlerId || String(task.currentHandlerId) === userId;
    }
    if (task.status === "PENDING_OFFICE_LEADER_FINAL_APPROVAL") {
      return roles.includes("SAFETY_OFFICE_LEADER") && String(task.currentHandlerId || task.departmentApproverId) === userId;
    }
    if (task.status === "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL") {
      return roles.includes("SAFETY_SYSTEM_OWNER") && String(task.currentHandlerId || task.safetySystemOwnerId) === userId;
    }
    return ["PENDING_SAFETY_AUDITOR_CERTIFICATION", "PENDING_VERIFICATION"].includes(task.status) && String(task.verificationAssigneeId) === userId;
  }
  return String(task.assigneeId) === userId && ["PENDING_PLAN_SUBMIT", "IMPLEMENTING", "REJECTED_TO_IMPLEMENT", "RECTIFYING"].includes(task.status);
}

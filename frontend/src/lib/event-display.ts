export function getEventStatusLabel(status: string) {
  switch ((status || "").toUpperCase()) {
    case "REGISTERED":
      return "已登记";
    case "TRIAGED":
      return "已分级";
    case "TEAM_ASSIGNED":
      return "已指派调查组";
    case "INVESTIGATING":
      return "调查中";
    case "REPORT_PENDING_APPROVAL":
      return "调查报告待审批";
    case "ACTION_TRACKING":
      return "调查措施跟踪中";
    case "FEEDBACK_PENDING":
      return "待生成经验反馈";
    case "CLOSED":
      return "已关闭";
    case "VOIDED":
      return "已作废";
    default:
      return status || "-";
  }
}

export function getEventLevelLabel(level: string) {
  switch ((level || "").toUpperCase()) {
    case "GENERAL":
      return "一般";
    case "MAJOR":
      return "重大";
    case "SERIOUS":
      return "严重";
    default:
      return level || "-";
  }
}

export function getEventMemberRoleLabel(role: string) {
  switch ((role || "").toUpperCase()) {
    case "LEADER":
      return "调查组长";
    case "MEMBER":
      return "调查成员";
    case "OBSERVER":
      return "观察员";
    default:
      return role || "-";
  }
}

export function getEventReportStatusLabel(status: string) {
  switch ((status || "").toUpperCase()) {
    case "DRAFT":
      return "草稿";
    case "SUBMITTED":
      return "待审批";
    case "APPROVED":
      return "已批准";
    case "REJECTED":
      return "已驳回";
    default:
      return status || "-";
  }
}

export function getFeedbackStatusLabel(status: string) {
  switch ((status || "").toUpperCase()) {
    case "DRAFT":
      return "草稿";
    case "REVIEW_PENDING":
      return "待审核";
    case "REVIEW_APPROVED":
      return "审核通过";
    case "REJECTED":
      return "已退回";
    case "PUBLISHED":
      return "已发布";
    case "ARCHIVED":
      return "已归档";
    default:
      return status || "-";
  }
}

export function getEventActionStatusLabel(status: string) {
  switch ((status || "").toUpperCase()) {
    case "PENDING_PLAN_SUBMIT":
      return "待提交措施计划";
    case "PENDING_PLAN_APPROVAL":
      return "措施计划待审批";
    case "IMPLEMENTING":
    case "RECTIFYING":
      return "措施执行中";
    case "PENDING_COMPLETION_APPROVAL":
      return "措施完成待审批";
    case "PENDING_DEPARTMENT_JUDGMENT":
      return "待系统接口人判断";
    case "PENDING_DEPARTMENT_OWNER_APPROVAL":
      return "待系统负责人审批";
    case "PENDING_SAFETY_AUDITOR_ASSIGNMENT":
      return "待安全系统接口人分发";
    case "PENDING_SAFETY_AUDITOR_CERTIFICATION":
      return "待安全审计员再认证";
    case "PENDING_OFFICE_LEADER_FINAL_APPROVAL":
      return "待安全处室负责人审批";
    case "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL":
      return "待安全系统负责人关闭审批";
    case "PENDING_VERIFICATION":
      return "待安全审计员再认证";
    case "REJECTED_TO_IMPLEMENT":
      return "驳回后重新执行";
    case "CLOSED":
      return "已关闭";
    default:
      return status || "-";
  }
}

export function getEventBadgeVariant(status: string): "default" | "warning" | "success" | "danger" | "outline" {
  switch ((status || "").toUpperCase()) {
    case "REGISTERED":
    case "TRIAGED":
    case "TEAM_ASSIGNED":
    case "DRAFT":
      return "default";
    case "INVESTIGATING":
    case "REPORT_PENDING_APPROVAL":
    case "ACTION_TRACKING":
    case "FEEDBACK_PENDING":
    case "SUBMITTED":
    case "REVIEW_PENDING":
      return "warning";
    case "APPROVED":
    case "REVIEW_APPROVED":
    case "PUBLISHED":
    case "ARCHIVED":
    case "CLOSED":
      return "success";
    case "REJECTED":
    case "VOIDED":
      return "danger";
    default:
      return "outline";
  }
}

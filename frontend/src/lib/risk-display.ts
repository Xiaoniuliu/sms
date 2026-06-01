export function getRiskStatusLabel(status: string) {
  switch ((status || "").toUpperCase()) {
    case "IDENTIFIED":
      return "已识别";
    case "ASSESSING":
      return "评估中";
    case "APPROVAL_PENDING":
      return "高风险待审批";
    case "ACTION_PENDING":
      return "待下发措施";
    case "ACTION_IN_PROGRESS":
      return "措施执行中";
    case "VERIFY_PENDING":
      return "待验证";
    case "REASSESSING":
      return "复评中";
    case "ARCHIVED":
      return "已归档";
    case "VOIDED":
      return "已作废";
    default:
      return status || "-";
  }
}

export function getRiskLevelLabel(level: string) {
  switch ((level || "").toUpperCase()) {
    case "HIGH":
      return "高风险";
    case "MEDIUM":
      return "中风险";
    case "LOW":
      return "低风险";
    default:
      return level || "-";
  }
}

export function getRiskSourceLabel(sourceType: string) {
  switch ((sourceType || "").toUpperCase()) {
    case "MANUAL":
      return "手工创建";
    case "REPORT":
      return "安全报告";
    case "AUDIT_FINDING":
      return "审核问题";
    default:
      return sourceType || "-";
  }
}

export function getRiskActionStatusLabel(status: string) {
  switch ((status || "").toUpperCase()) {
    case "PENDING":
      return "待执行";
    case "IN_PROGRESS":
      return "执行中";
    case "RESULT_SUBMITTED":
      return "结果待验证";
    case "VERIFIED":
      return "已验证";
    case "REJECTED":
      return "已驳回";
    case "PENDING_ACCEPT":
      return "待系统接口人判断";
    case "RETURNED_TO_ASSIGNMENT":
      return "已退回分发";
    case "PENDING_INTERNAL_ASSIGN":
      return "待系统接口人内部分派";
    case "PENDING_PLAN_SUBMIT":
      return "待提交整改计划";
    case "PENDING_PLAN_APPROVAL":
      return "待处室负责人审批计划";
    case "PENDING_SAFETY_OFFICE_PLAN_APPROVAL":
      return "待安全处室负责人审批计划";
    case "IMPLEMENTING":
    case "RECTIFYING":
    case "REJECTED_TO_IMPLEMENT":
      return "整改实施中";
    case "PENDING_COMPLETION_APPROVAL":
      return "待处室负责人审批完工";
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
    case "CLOSED":
      return "已关闭";
    default:
      return status || "-";
  }
}

export function getRiskBadgeVariant(status: string): "default" | "warning" | "success" | "danger" | "outline" {
  switch ((status || "").toUpperCase()) {
    case "IDENTIFIED":
    case "ASSESSING":
    case "ACTION_PENDING":
    case "PENDING":
      return "default";
    case "APPROVAL_PENDING":
    case "ACTION_IN_PROGRESS":
    case "VERIFY_PENDING":
    case "REASSESSING":
    case "RESULT_SUBMITTED":
    case "PENDING_ACCEPT":
    case "RETURNED_TO_ASSIGNMENT":
    case "PENDING_INTERNAL_ASSIGN":
    case "PENDING_PLAN_SUBMIT":
    case "PENDING_PLAN_APPROVAL":
    case "PENDING_SAFETY_OFFICE_PLAN_APPROVAL":
    case "IMPLEMENTING":
    case "RECTIFYING":
    case "REJECTED_TO_IMPLEMENT":
    case "PENDING_COMPLETION_APPROVAL":
    case "PENDING_DEPARTMENT_JUDGMENT":
    case "PENDING_DEPARTMENT_OWNER_APPROVAL":
    case "PENDING_SAFETY_AUDITOR_ASSIGNMENT":
    case "PENDING_SAFETY_AUDITOR_CERTIFICATION":
    case "PENDING_OFFICE_LEADER_FINAL_APPROVAL":
    case "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL":
      return "warning";
    case "ARCHIVED":
    case "VERIFIED":
    case "CLOSED":
      return "success";
    case "VOIDED":
    case "REJECTED":
    case "DISABLED":
      return "danger";
    default:
      return "outline";
  }
}

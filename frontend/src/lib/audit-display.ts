export function getAuditPlanStatusLabel(status: string) {
  switch ((status || "").toUpperCase()) {
    case "DRAFT":
      return "草稿";
    case "RELEASED":
      return "已发布";
    case "IN_PROGRESS":
      return "执行中";
    case "COMPLETED":
      return "已完成";
    case "VOIDED":
      return "已作废";
    default:
      return status || "-";
  }
}

export function getAuditTemplateStatusLabel(status: string) {
  switch ((status || "").toUpperCase()) {
    case "ACTIVE":
      return "启用";
    case "DISABLED":
      return "停用";
    default:
      return status || "-";
  }
}

export function getAuditExecutionStatusLabel(status: string) {
  switch ((status || "").toUpperCase()) {
    case "NOT_STARTED":
      return "未开始";
    case "IN_PROGRESS":
      return "执行中";
    case "FINISHED":
      return "已完成";
    default:
      return status || "-";
  }
}

export function getAuditCheckResultLabel(result: string) {
  switch ((result || "").toUpperCase()) {
    case "PENDING":
      return "待检查";
    case "CONFORMING":
      return "符合";
    case "NON_CONFORMING":
      return "不符合";
    case "OBSERVATION":
      return "观察项";
    case "SUGGESTION":
      return "改进建议";
    default:
      return result || "-";
  }
}

export function getAuditFindingLevelLabel(level: string) {
  switch ((level || "").toUpperCase()) {
    case "MAJOR":
      return "严重不符合";
    case "MINOR":
      return "一般不符合";
    case "OBSERVATION":
      return "观察项";
    case "SUGGESTION":
      return "改进建议";
    default:
      return level || "-";
  }
}

export function getAuditFindingStatusLabel(status: string) {
  switch ((status || "").toUpperCase()) {
    case "OPEN":
      return "待处理";
    case "ACTION_PENDING":
      return "待下发整改";
    case "ACTION_IN_PROGRESS":
      return "整改中";
    case "RECHECK_PENDING":
      return "待复核";
    case "CLOSED":
      return "已关闭";
    case "VOIDED":
      return "已作废";
    default:
      return status || "-";
  }
}

export function getAuditRecheckResultLabel(result: string) {
  switch ((result || "").toUpperCase()) {
    case "PASSED":
      return "复核通过";
    case "REJECTED":
      return "复核驳回";
    default:
      return result || "-";
  }
}

export function getAuditBadgeVariant(status: string): "default" | "warning" | "success" | "danger" | "outline" {
  switch ((status || "").toUpperCase()) {
    case "DRAFT":
    case "PENDING":
    case "NOT_STARTED":
    case "OPEN":
    case "ACTION_PENDING":
      return "default";
    case "RELEASED":
    case "IN_PROGRESS":
    case "RECHECK_PENDING":
    case "OBSERVATION":
    case "SUGGESTION":
      return "warning";
    case "COMPLETED":
    case "FINISHED":
    case "ACTIVE":
    case "CONFORMING":
    case "PASSED":
    case "CLOSED":
      return "success";
    case "DISABLED":
    case "VOIDED":
    case "NON_CONFORMING":
    case "REJECTED":
    case "MAJOR":
      return "danger";
    default:
      return "outline";
  }
}

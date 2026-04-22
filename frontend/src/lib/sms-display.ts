import type { RectificationStatus, ReportStatus } from "@/lib/sms-types";

export function getReportStatusLabel(status: ReportStatus) {
  switch (status) {
    case "SUBMITTED":
      return "待初审";
    case "UNDER_REVIEW":
      return "待分派责任部门";
    case "DEPT_ASSIGNED":
      return "待部门接收";
    case "INTERNAL_DISPATCHED":
      return "待提交整改计划";
    case "PLAN_PENDING_APPROVAL":
      return "整改计划待审批";
    case "IMPLEMENTING":
      return "整改实施中";
    case "COMPLETION_PENDING_APPROVAL":
      return "整改完成待审批";
    case "PENDING_VERIFICATION":
      return "待安全验证";
    case "CLOSED":
      return "已关闭";
    case "VOIDED":
      return "已作废";
    case "ASSIGNED":
      return "旧流程已分派";
    case "RECTIFYING":
      return "整改中";
    default:
      return status;
  }
}

export function getRectificationStatusLabel(status: RectificationStatus) {
  switch (status) {
    case "PENDING_ACCEPT":
      return "待部门接收";
    case "PENDING_INTERNAL_ASSIGN":
      return "待内部分发";
    case "PENDING_PLAN_SUBMIT":
      return "待提交整改计划";
    case "PENDING_PLAN_APPROVAL":
      return "整改计划待审批";
    case "IMPLEMENTING":
      return "整改实施中";
    case "PENDING_COMPLETION_APPROVAL":
      return "整改完成待审批";
    case "PENDING_VERIFICATION":
      return "待安全验证";
    case "REJECTED_TO_IMPLEMENT":
      return "驳回后重新整改";
    case "CLOSED":
      return "已关闭";
    case "RECTIFYING":
      return "整改中";
    default:
      return status;
  }
}

export function getReportTypeLabel(type: string) {
  switch (type) {
    case "VOLUNTARY":
      return "自愿报告";
    case "MANDATORY":
      return "强制报告";
    case "EVENT":
      return "事件报告";
    case "HAZARD":
      return "隐患报告";
    case "ANONYMOUS":
      return "匿名报告";
    default:
      return type;
  }
}

export function getSubmitChannelLabel(channel: string) {
  switch (channel) {
    case "WEB":
      return "网页填报";
    case "DINGTALK":
      return "钉钉填报";
    case "IMPORT":
      return "批量导入";
    default:
      return channel;
  }
}

export function getStatusBadgeVariant(status: string): "default" | "warning" | "success" | "danger" | "outline" {
  switch (status) {
    case "SUBMITTED":
    case "UNDER_REVIEW":
    case "DEPT_ASSIGNED":
    case "PENDING_ACCEPT":
    case "PENDING_INTERNAL_ASSIGN":
    case "PENDING_PLAN_SUBMIT":
    case "PLAN_PENDING_APPROVAL":
      return "default";
    case "ASSIGNED":
    case "IMPLEMENTING":
    case "COMPLETION_PENDING_APPROVAL":
    case "PENDING_VERIFICATION":
    case "RECTIFYING":
    case "PENDING_PLAN_APPROVAL":
    case "PENDING_COMPLETION_APPROVAL":
    case "REJECTED_TO_IMPLEMENT":
      return "warning";
    case "CLOSED":
      return "success";
    case "VOIDED":
      return "danger";
    default:
      return "outline";
  }
}

export function getReportStageLabel(stage: string) {
  const normalizedReport = stage as ReportStatus;
  const reportLabels: ReportStatus[] = [
    "SUBMITTED",
    "UNDER_REVIEW",
    "DEPT_ASSIGNED",
    "INTERNAL_DISPATCHED",
    "PLAN_PENDING_APPROVAL",
    "IMPLEMENTING",
    "COMPLETION_PENDING_APPROVAL",
    "PENDING_VERIFICATION",
    "CLOSED",
    "VOIDED",
    "ASSIGNED",
    "RECTIFYING",
  ];
  if (reportLabels.includes(normalizedReport)) {
    return getReportStatusLabel(normalizedReport);
  }

  const normalizedRectification = stage as RectificationStatus;
  const rectificationLabels: RectificationStatus[] = [
    "PENDING_ACCEPT",
    "PENDING_INTERNAL_ASSIGN",
    "PENDING_PLAN_SUBMIT",
    "PENDING_PLAN_APPROVAL",
    "IMPLEMENTING",
    "PENDING_COMPLETION_APPROVAL",
    "PENDING_VERIFICATION",
    "REJECTED_TO_IMPLEMENT",
    "CLOSED",
    "RECTIFYING",
  ];
  return rectificationLabels.includes(normalizedRectification) ? getRectificationStatusLabel(normalizedRectification) : stage;
}

export function getRectificationStageLabel(stage: string) {
  const normalized = stage as RectificationStatus;
  const labels: RectificationStatus[] = [
    "PENDING_ACCEPT",
    "PENDING_INTERNAL_ASSIGN",
    "PENDING_PLAN_SUBMIT",
    "PENDING_PLAN_APPROVAL",
    "IMPLEMENTING",
    "PENDING_COMPLETION_APPROVAL",
    "PENDING_VERIFICATION",
    "REJECTED_TO_IMPLEMENT",
    "CLOSED",
    "RECTIFYING",
  ];
  return labels.includes(normalized) ? getRectificationStatusLabel(normalized) : stage;
}

export function getWorkflowActionLabel(actionCode: string) {
  switch (actionCode) {
    case "SUBMIT":
      return "提交报告";
    case "REVIEW":
      return "初审";
    case "ASSIGN":
    case "ASSIGN_TO_DEPT":
      return "分派责任部门";
    case "DEPT_ACCEPT":
      return "部门接收";
    case "INTERNAL_ASSIGN":
      return "内部分发";
    case "SUBMIT_PLAN":
      return "提交整改计划";
    case "APPROVE_PLAN":
      return "计划审批通过";
    case "REJECT_PLAN":
      return "计划审批驳回";
    case "SUBMIT_RESULT":
      return "提交整改结果";
    case "APPROVE_COMPLETION":
      return "完工审批通过";
    case "REJECT_COMPLETION":
      return "完工审批驳回";
    case "VERIFY_PASS":
      return "安全验证通过";
    case "VERIFY_REJECT":
      return "安全验证驳回";
    default:
      return actionCode;
  }
}

export function getActionResultLabel(result: string) {
  switch (result) {
    case "SUCCESS":
      return "完成";
    case "APPROVE":
    case "APPROVED":
    case "PASS":
    case "PASSED":
      return "通过";
    case "REJECT":
    case "REJECTED":
      return "驳回";
    case "PENDING":
      return "待处理";
    default:
      return result;
  }
}

export function getRectificationApprovalStageLabel(stage: string) {
  switch (stage) {
    case "PLAN":
      return "整改计划审批";
    case "COMPLETION":
      return "完工审批";
    case "SAFETY":
      return "安全验证";
    default:
      return stage;
  }
}

export function getRectificationFeedbackTypeLabel(type: string) {
  switch (type) {
    case "PLAN":
      return "整改计划";
    case "RESULT":
      return "整改结果";
    default:
      return type;
  }
}

export function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("zh-CN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

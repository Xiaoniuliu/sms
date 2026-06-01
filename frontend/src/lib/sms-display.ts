import type { RectificationStatus, ReportStatus } from "@/lib/sms-types";

export function getReportStatusLabel(status: ReportStatus) {
  switch (status) {
    case "DRAFT":
      return "草稿";
    case "SUBMITTED":
      return "待初审";
    case "MANDATORY_FORM_PENDING":
      return "待补齐强制报告";
    case "UNDER_REVIEW":
      return "待分派责任处室";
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
      return "待安全审计员再认证";
    case "PENDING_SAFETY_OFFICE_PLAN_APPROVAL":
      return "待安全处室负责人审批计划";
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
      return "待系统接口人接收";
    case "RETURNED_TO_ASSIGNMENT":
      return "已退回重新分发";
    case "PENDING_INTERNAL_ASSIGN":
      return "待内部指派";
    case "PENDING_PLAN_SUBMIT":
      return "待提交整改计划";
    case "PENDING_PLAN_APPROVAL":
      return "整改计划待审批";
    case "PENDING_SAFETY_OFFICE_PLAN_APPROVAL":
      return "待安全处室负责人审批计划";
    case "IMPLEMENTING":
      return "整改实施中";
    case "PENDING_COMPLETION_APPROVAL":
      return "整改完成待审批";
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
    case "EVENT_ACTION":
      return "事件调查措施";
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
    case "RETURNED_TO_ASSIGNMENT":
    case "PENDING_INTERNAL_ASSIGN":
    case "PENDING_PLAN_SUBMIT":
    case "PLAN_PENDING_APPROVAL":
    case "PENDING_SAFETY_OFFICE_PLAN_APPROVAL":
      return "default";
    case "ASSIGNED":
    case "IMPLEMENTING":
    case "COMPLETION_PENDING_APPROVAL":
    case "PENDING_VERIFICATION":
    case "PENDING_DEPARTMENT_JUDGMENT":
    case "PENDING_DEPARTMENT_OWNER_APPROVAL":
    case "PENDING_SAFETY_AUDITOR_ASSIGNMENT":
    case "PENDING_SAFETY_AUDITOR_CERTIFICATION":
    case "PENDING_OFFICE_LEADER_FINAL_APPROVAL":
    case "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL":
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
    "DRAFT",
    "SUBMITTED",
    "MANDATORY_FORM_PENDING",
    "UNDER_REVIEW",
    "DEPT_ASSIGNED",
    "INTERNAL_DISPATCHED",
    "PLAN_PENDING_APPROVAL",
    "IMPLEMENTING",
    "COMPLETION_PENDING_APPROVAL",
    "PENDING_DEPARTMENT_JUDGMENT",
    "PENDING_DEPARTMENT_OWNER_APPROVAL",
    "PENDING_SAFETY_AUDITOR_ASSIGNMENT",
    "PENDING_SAFETY_AUDITOR_CERTIFICATION",
    "PENDING_OFFICE_LEADER_FINAL_APPROVAL",
    "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL",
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
    "RETURNED_TO_ASSIGNMENT",
    "PENDING_INTERNAL_ASSIGN",
    "PENDING_PLAN_SUBMIT",
    "PENDING_PLAN_APPROVAL",
    "PENDING_SAFETY_OFFICE_PLAN_APPROVAL",
    "IMPLEMENTING",
    "PENDING_COMPLETION_APPROVAL",
    "PENDING_DEPARTMENT_JUDGMENT",
    "PENDING_DEPARTMENT_OWNER_APPROVAL",
    "PENDING_SAFETY_AUDITOR_ASSIGNMENT",
    "PENDING_SAFETY_AUDITOR_CERTIFICATION",
    "PENDING_OFFICE_LEADER_FINAL_APPROVAL",
    "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL",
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
    "RETURNED_TO_ASSIGNMENT",
    "PENDING_INTERNAL_ASSIGN",
    "PENDING_PLAN_SUBMIT",
    "PENDING_PLAN_APPROVAL",
    "PENDING_SAFETY_OFFICE_PLAN_APPROVAL",
    "IMPLEMENTING",
    "PENDING_COMPLETION_APPROVAL",
    "PENDING_DEPARTMENT_JUDGMENT",
    "PENDING_DEPARTMENT_OWNER_APPROVAL",
    "PENDING_SAFETY_AUDITOR_ASSIGNMENT",
    "PENDING_SAFETY_AUDITOR_CERTIFICATION",
    "PENDING_OFFICE_LEADER_FINAL_APPROVAL",
    "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL",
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
      return "分派责任处室";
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
    case "SAFETY_OFFICE_PLAN_APPROVE":
      return "安全处室负责人审批计划通过";
    case "SAFETY_OFFICE_PLAN_REJECT":
      return "安全处室负责人审批计划驳回";
    case "SUBMIT_RESULT":
      return "提交整改结果";
    case "APPROVE_COMPLETION":
      return "完工审批通过";
    case "REJECT_COMPLETION":
      return "完工审批驳回";
    case "DEPARTMENT_JUDGMENT_PASS":
      return "系统接口人判断通过";
    case "DEPARTMENT_JUDGMENT_REJECT":
      return "系统接口人判断不通过";
    case "SYSTEM_OWNER_APPROVE":
      return "系统负责人审批通过";
    case "SYSTEM_OWNER_REJECT":
      return "系统负责人审批驳回";
    case "ASSIGN_SAFETY_AUDITOR":
      return "安全系统接口人分发指派";
    case "AUDITOR_CERTIFY_PASS":
      return "安全审计员再认证通过";
    case "AUDITOR_CERTIFY_REJECT":
      return "安全审计员再认证驳回";
    case "OFFICE_LEADER_FINAL_APPROVE":
      return "安全处室负责人审批通过";
    case "OFFICE_LEADER_FINAL_REJECT":
      return "安全处室负责人审批驳回";
    case "SYSTEM_OWNER_CLOSE_APPROVE":
      return "安全系统负责人关闭审批通过";
    case "SYSTEM_OWNER_CLOSE_REJECT":
      return "安全系统负责人关闭审批驳回";
    case "VERIFY_PASS":
      return "安全审计员再认证通过";
    case "VERIFY_REJECT":
      return "安全审计员再认证驳回";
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
      return "安全审计员再认证";
    case "SAFETY_OFFICE_PLAN":
      return "安全处室负责人审批计划";
    case "DEPARTMENT_JUDGMENT":
      return "系统接口人判断";
    case "DEPARTMENT_OWNER_APPROVAL":
      return "系统负责人审批";
    case "SAFETY_AUDITOR_ASSIGNMENT":
      return "安全系统接口人分发指派";
    case "SAFETY_AUDITOR_CERTIFICATION":
      return "安全审计员再认证";
    case "OFFICE_LEADER_FINAL_APPROVAL":
      return "安全处室负责人审批";
    case "SYSTEM_OWNER_CLOSE_APPROVAL":
      return "安全系统负责人关闭审批";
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

export function getAttachmentStageLabel(stage?: string) {
  switch (stage) {
    case "REPORT_SUBMIT":
      return "报告提交附件";
    case "REPORT_SUPPLEMENT":
      return "报告补充附件";
    case "REPORT_REVIEW":
      return "初审附件";
    case "REPORT_ASSIGN_DEPARTMENT":
      return "分派责任处室附件";
    case "REPORT_INTERNAL_ASSIGN":
      return "内部分派附件";
    case "RECTIFICATION_ACCEPT":
      return "系统接口人接收附件";
    case "RECTIFICATION_INTERNAL_ASSIGN":
      return "内部分派附件";
    case "RECTIFICATION_PLAN":
      return "整改计划附件";
    case "RECTIFICATION_PLAN_APPROVAL":
      return "计划审批附件";
    case "RECTIFICATION_RESULT":
      return "整改结果附件";
    case "RECTIFICATION_COMPLETION_APPROVAL":
      return "完工审批附件";
    case "RECTIFICATION_VERIFY":
      return "安全审计员再认证附件";
    case "RECTIFICATION_SAFETY_OFFICE_PLAN":
      return "安全处室负责人审批附件";
    case "RECTIFICATION_SYSTEM_JUDGMENT":
      return "系统接口人判断附件";
    case "RECTIFICATION_SYSTEM_OWNER_APPROVAL":
      return "系统负责人审批附件";
    case "RECTIFICATION_SAFETY_AUDITOR_ASSIGNMENT":
      return "安全系统接口人分发附件";
    case "RECTIFICATION_OFFICE_LEADER_FINAL_APPROVAL":
      return "安全处室负责人审批记录";
    case "RECTIFICATION_SYSTEM_OWNER_CLOSE_APPROVAL":
      return "安全系统负责人关闭审批记录";
    default:
      return stage?.trim() || "未标记阶段";
  }
}

export function getAttachmentStatusLabel(status?: string) {
  switch (status) {
    case "DRAFT":
      return "未提交";
    case "CONFIRMED":
      return "已提交";
    case "DISCARDED":
      return "已撤回";
    case "ORPHANED":
      return "待归档";
    case "LEGACY":
      return "历史附件";
    default:
      return status?.trim() || "历史附件";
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

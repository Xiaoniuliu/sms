import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { AttachmentCenter } from "@/components/AttachmentCenter";
import {
  SmsActionDrawer,
  SmsButton,
  SmsConfirmModal,
  SmsDataTable,
  SmsDetailSection,
  SmsFieldGrid,
  SmsFilterBar,
  SmsDateTimeInput,
  SmsFormSection,
  SmsPageHeader,
  SmsSelect,
  SmsStageTag,
  SmsStatusTag,
  SmsTableToolbar,
  SmsTextArea,
  SmsTextInput,
  SmsTimeline,
  type SmsDrawerAction,
  type SmsStatusTone,
  type SmsTableColumn,
} from "@/components/sms";
import { WorkNotice } from "@/components/sms/work-surface";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { smsApi } from "@/lib/sms-api";
import {
  formatDateTime,
  getActionResultLabel,
  getAttachmentStageLabel,
  getRectificationFeedbackTypeLabel,
  getRectificationStageLabel,
  getRectificationStatusLabel,
  getReportTypeLabel,
  getStatusBadgeVariant,
} from "@/lib/sms-display";
import type {
  AttachmentFileSummary,
  CurrentUser,
  RectificationIssuePayload,
  RectificationIssueSummary,
  RectificationStatus,
  RectificationTaskDetail,
  RectificationTaskItem,
  UserOption,
} from "@/lib/sms-types";
import { matchesRectificationMode } from "@/lib/workflow-todos";

interface RectificationsPageProps {
  mode: "rectification" | "department" | "verification";
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
}

type RectificationTaskRow = RectificationTaskItem & { id?: string | number };
type RectificationIssueRow = RectificationIssueSummary & { id?: string | number };

function SectionBlock({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <SmsDetailSection title={title} description={description}>{children}</SmsDetailSection>;
}

function DetailField({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-medium text-slate-900">{value && String(value).trim() ? value : "-"}</p>
    </div>
  );
}

function DetailText({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-800">{value && String(value).trim() ? value : "-"}</p>
    </div>
  );
}

function toDateSortValue(value?: string | null, fallback: number = 0) {
  if (!value) {
    return fallback;
  }
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function formatFlowPayload(payload?: Record<string, unknown>) {
  if (!payload) {
    return "";
  }
  const lines: string[] = [];
  const causeAnalysis = payload.causeAnalysis;
  const planDueDate = payload.planDueDate;
  const assigneeName = payload.assigneeName;
  const auditorName = payload.auditorName;
  if (typeof causeAnalysis === "string" && causeAnalysis.trim()) {
    lines.push(`原因分析：${causeAnalysis.trim()}`);
  }
  if (typeof planDueDate === "string" && planDueDate.trim()) {
    lines.push(`计划截止：${formatDateTime(planDueDate)}`);
  }
  if (typeof assigneeName === "string" && assigneeName.trim()) {
    lines.push(`分派对象：${assigneeName.trim()}`);
  }
  if (typeof auditorName === "string" && auditorName.trim()) {
    lines.push(`安全审计员：${auditorName.trim()}`);
  }
  return lines.join("；");
}

function formatFlowAttachmentNames(attachments?: AttachmentFileSummary[]) {
  const fileNames = (attachments ?? [])
    .map((attachment) => attachment.fileName?.trim())
    .filter((fileName): fileName is string => Boolean(fileName));
  return fileNames.length ? `附件：${fileNames.join("、")}` : "";
}

const RECTIFICATION_STATUS_SORT_PRIORITY: Record<RectificationStatus, number> = {
  PENDING_ACCEPT: 10,
  RETURNED_TO_ASSIGNMENT: 15,
  PENDING_INTERNAL_ASSIGN: 20,
  PENDING_PLAN_SUBMIT: 30,
  PENDING_PLAN_APPROVAL: 40,
  PENDING_SAFETY_OFFICE_PLAN_APPROVAL: 45,
  IMPLEMENTING: 50,
  REJECTED_TO_IMPLEMENT: 55,
  RECTIFYING: 60,
  PENDING_COMPLETION_APPROVAL: 70,
  PENDING_DEPARTMENT_JUDGMENT: 75,
  PENDING_DEPARTMENT_OWNER_APPROVAL: 78,
  PENDING_SAFETY_AUDITOR_ASSIGNMENT: 80,
  PENDING_SAFETY_AUDITOR_CERTIFICATION: 82,
  PENDING_OFFICE_LEADER_FINAL_APPROVAL: 84,
  PENDING_SYSTEM_OWNER_CLOSE_APPROVAL: 86,
  PENDING_VERIFICATION: 88,
  CLOSED: 90,
};

const DEFAULT_PLAN_DUE_DATE = "2026-04-30T18:00:00+08:00";

const EMPTY_ISSUE_FORM: RectificationIssuePayload = {
  issueTitle: "",
  issueDescription: "",
  sourceType: "MANUAL_ISSUE",
  sourceNo: "",
  systemContactUsername: "",
  officeLeaderUsername: "",
};

function getIssueStatusLabel(status: string) {
  switch (status) {
    case "OPEN":
      return "未发起整改";
    case "RECTIFICATION_STARTED":
      return "已发起整改";
    default:
      return status || "-";
  }
}

function getIssueSourceTypeLabel(sourceType: string) {
  switch (sourceType) {
    case "MANUAL_ISSUE":
      return "手工问题";
    case "REPORT":
      return "报告";
    case "AUDIT":
      return "审核";
    case "EVENT":
      return "事件";
    case "RISK":
      return "风险";
    default:
      return sourceType || "-";
  }
}

function normalizePlanDueDateForSubmit(value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    return "";
  }
  if (/[zZ]$|[+-]\d{2}:\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
    return `${trimmed}:00+08:00`;
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    return `${trimmed}+08:00`;
  }
  return trimmed;
}

type RectificationAttachmentAction =
  | "accept"
  | "internalAssign"
  | "plan"
  | "planApproval"
  | "safetyOfficePlan"
  | "result"
  | "completionApproval"
  | "departmentJudgment"
  | "systemOwnerApproval"
  | "safetyAuditorAssignment"
  | "auditorCertification"
  | "officeLeaderFinalApproval"
  | "systemOwnerCloseApproval";

const RECTIFICATION_ACTION_ATTACHMENTS: Record<RectificationAttachmentAction, { stage: string; title: string; description: string; confirmTitle: string }> = {
  accept: {
    stage: "RECTIFICATION_ACCEPT",
    title: "系统接口人接收附件",
    description: "上传接收和责任判断材料，提交接收动作时统一确认。",
    confirmTitle: "确认提交系统接口人接收",
  },
  internalAssign: {
    stage: "RECTIFICATION_INTERNAL_ASSIGN",
    title: "内部分派附件",
    description: "上传内部分派说明材料，提交分派动作时统一确认。",
    confirmTitle: "确认提交内部分派",
  },
  plan: {
    stage: "RECTIFICATION_PLAN",
    title: "整改计划附件",
    description: "上传整改计划材料，提交计划时统一确认到本次计划记录。",
    confirmTitle: "确认提交整改计划",
  },
  planApproval: {
    stage: "RECTIFICATION_PLAN_APPROVAL",
    title: "计划审批附件",
    description: "上传计划审批材料，提交审批结论时统一确认。",
    confirmTitle: "确认提交计划审批",
  },
  safetyOfficePlan: {
    stage: "RECTIFICATION_SAFETY_OFFICE_PLAN",
    title: "安全处室负责人审批附件",
    description: "上传安全处室复核材料，提交复核结论时统一确认。",
    confirmTitle: "确认提交安全处室负责人审批",
  },
  result: {
    stage: "RECTIFICATION_RESULT",
    title: "整改结果附件",
    description: "上传整改结果和证据材料，提交结果时统一确认到本次结果记录。",
    confirmTitle: "确认提交整改结果",
  },
  completionApproval: {
    stage: "RECTIFICATION_COMPLETION_APPROVAL",
    title: "完工审批附件",
    description: "上传完工审批材料，提交完工结论时统一确认。",
    confirmTitle: "确认提交完工审批",
  },
  departmentJudgment: {
    stage: "RECTIFICATION_SYSTEM_JUDGMENT",
    title: "系统接口人判断附件",
    description: "上传系统接口人判断材料，提交判断结论时统一确认。",
    confirmTitle: "确认提交系统接口人判断",
  },
  systemOwnerApproval: {
    stage: "RECTIFICATION_SYSTEM_OWNER_APPROVAL",
    title: "系统负责人审批附件",
    description: "上传系统负责人审批材料，提交审批结论时统一确认。",
    confirmTitle: "确认提交系统负责人审批",
  },
  safetyAuditorAssignment: {
    stage: "RECTIFICATION_SAFETY_AUDITOR_ASSIGNMENT",
    title: "安全系统接口人分发附件",
    description: "上传安全审计员分发指派材料，提交分发动作时统一确认。",
    confirmTitle: "确认提交安全系统接口人分发",
  },
  auditorCertification: {
    stage: "RECTIFICATION_VERIFY",
    title: "安全审计员再认证附件",
    description: "上传再认证材料，提交再认证结论时统一确认。",
    confirmTitle: "确认提交安全审计员再认证",
  },
  officeLeaderFinalApproval: {
    stage: "RECTIFICATION_OFFICE_LEADER_FINAL_APPROVAL",
    title: "安全处室负责人审批附件",
    description: "上传再认证后安全处室负责人审批材料，提交审批结论时统一确认。",
    confirmTitle: "确认提交安全处室负责人审批",
  },
  systemOwnerCloseApproval: {
    stage: "RECTIFICATION_SYSTEM_OWNER_CLOSE_APPROVAL",
    title: "安全系统负责人关闭审批附件",
    description: "上传关闭审批材料，提交关闭结论时统一确认。",
    confirmTitle: "确认提交安全系统负责人关闭审批",
  },
};

function getRectificationTone(status: RectificationStatus): SmsStatusTone {
  const variant = getStatusBadgeVariant(status);
  if (variant === "warning" || variant === "success" || variant === "danger") {
    return variant;
  }
  return "default";
}

function formatUser(user: UserOption) {
  return `${user.displayName || user.username} / ${user.username}${user.orgName || user.orgCode ? ` / ${user.orgName || user.orgCode}` : ""}`;
}

function formatPersonName(name?: string | null, _id?: string | number | null) {
  if (name && name.trim()) {
    return name;
  }
  return "-";
}

function hasAnyPermission(permissions: ReadonlySet<SmsPermission>, permissionCodes: string[]) {
  return permissionCodes.some((permission) => permissions.has(permission as SmsPermission));
}

function isSameUser(left?: string | number | null, right?: string | number | null) {
  return Boolean(left && right && String(left) === String(right));
}

function viewCopy(mode: RectificationsPageProps["mode"]) {
  switch (mode) {
    case "department":
      return {
        title: "部门处理台",
        description: "聚焦系统接口人、处室负责人、安全处室负责人和系统负责人的整改处理事项。",
      };
    case "verification":
      return {
        title: "安全侧处理",
        description: "处理安全处室负责人计划审批、安全系统接口人分发、安全审计员再认证和安全侧关闭前节点。",
      };
    default:
      return {
        title: "整改任务台",
        description: "聚焦分派到当前执行人的计划提交、整改实施和结果提交流程。",
      };
  }
}

function getEmptyStateMessage(mode: RectificationsPageProps["mode"]) {
  switch (mode) {
    case "department":
      return "当前视图只显示分派到当前系统接口人、审批人或系统负责人的整改任务。";
    case "verification":
      return "当前视图只显示安全处室负责人计划审批、安全侧分发和当前账号待再认证的整改任务。";
    default:
      return "当前视图只显示分派到当前执行人的整改任务。";
  }
}

export function RectificationsPage({ mode, currentUser, currentUserError, permissions }: RectificationsPageProps) {
  const pageSize = 6;
  const detailRequestSeq = useRef(0);
  const usersRequestSeq = useRef(0);
  const actionSubmittingRef = useRef(false);
  const [tasks, setTasks] = useState<RectificationTaskItem[]>([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [tasksError, setTasksError] = useState("");
  const [issues, setIssues] = useState<RectificationIssueSummary[]>([]);
  const [issuesLoading, setIssuesLoading] = useState(false);
  const [issuesError, setIssuesError] = useState("");
  const [issueSuccess, setIssueSuccess] = useState("");
  const [issueDrawerMode, setIssueDrawerMode] = useState<"create" | "start" | null>(null);
  const [selectedIssueNo, setSelectedIssueNo] = useState("");
  const [issueForm, setIssueForm] = useState<RectificationIssuePayload>(EMPTY_ISSUE_FORM);
  const [issueUsers, setIssueUsers] = useState<UserOption[]>([]);
  const [issueUsersLoading, setIssueUsersLoading] = useState(false);
  const [issueSubmitting, setIssueSubmitting] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortField, setSortField] = useState<"dueDate" | "createdAt" | "status" | "taskNo">("dueDate");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTaskNo, setSelectedTaskNo] = useState("");
  const [drawerMode, setDrawerMode] = useState<"detail" | "action" | null>(null);
  const [drawerTaskNo, setDrawerTaskNo] = useState("");
  const [selectedTask, setSelectedTask] = useState<RectificationTaskDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [users, setUsers] = useState<UserOption[]>([]);
  const [usersError, setUsersError] = useState("");
  const [internalAssignForm, setInternalAssignForm] = useState({
    assigneeUserId: "",
    comment: "",
  });
  const [planForm, setPlanForm] = useState({
    causeAnalysis: "",
    planContent: "",
    planDueDate: DEFAULT_PLAN_DUE_DATE,
    evidenceKey: "",
  });
  const [resultForm, setResultForm] = useState({
    result: "",
    evidenceKey: "",
  });
  const pendingAttachmentActionRef = useRef<(() => Promise<void>) | null>(null);
  const [actionDraftAttachments, setActionDraftAttachments] = useState<Partial<Record<RectificationAttachmentAction, AttachmentFileSummary[]>>>({});
  const [confirmAttachmentAction, setConfirmAttachmentAction] = useState<RectificationAttachmentAction | null>(null);
  const [acceptComment, setAcceptComment] = useState("");
  const [approvalComment, setApprovalComment] = useState("");
  const [safetyOfficePlanComment, setSafetyOfficePlanComment] = useState("");
  const [completionComment, setCompletionComment] = useState("");
  const [departmentJudgmentComment, setDepartmentJudgmentComment] = useState("");
  const [systemOwnerComment, setSystemOwnerComment] = useState("");
  const [safetyAuditorAssignmentForm, setSafetyAuditorAssignmentForm] = useState({
    auditorUserId: "",
    comment: "",
  });
  const [verifyPassed, setVerifyPassed] = useState(true);
  const [verifyComment, setVerifyComment] = useState("");
  const [officeLeaderFinalComment, setOfficeLeaderFinalComment] = useState("");
  const [systemOwnerCloseComment, setSystemOwnerCloseComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const copy = viewCopy(mode);
  const selectedTaskSummary = useMemo(() => tasks.find((task) => task.taskNo === (drawerTaskNo || selectedTaskNo)) ?? null, [drawerTaskNo, selectedTaskNo, tasks]);
  const selectedIssue = useMemo(() => issues.find((issue) => issue.issueNo === selectedIssueNo) ?? null, [issues, selectedIssueNo]);
  const visibleTasks = useMemo(() => tasks.filter((task) => matchesRectificationMode(task, mode, currentUser)), [tasks, mode, currentUser]);
  const hasVisibleSelection = useMemo(() => visibleTasks.some((task) => task.taskNo === selectedTaskNo), [selectedTaskNo, visibleTasks]);
  const systemContactOptions = useMemo(
    () =>
      issueUsers
        .filter((user) => user.status !== "DISABLED" && (user.roles ?? []).includes("DEPARTMENT_CONTACT"))
        .map((user) => ({ label: formatUser(user), value: user.username })),
    [issueUsers],
  );
  const officeLeaderOptions = useMemo(
    () =>
      issueUsers
        .filter((user) => user.status !== "DISABLED" && (user.roles ?? []).includes("OFFICE_LEADER"))
        .map((user) => ({ label: formatUser(user), value: user.username })),
    [issueUsers],
  );

  const stageItems = useMemo(
    () => [
      { key: "pending-dept", title: "待系统接口处理", count: visibleTasks.filter((task) => ["PENDING_ACCEPT", "PENDING_INTERNAL_ASSIGN", "PENDING_DEPARTMENT_JUDGMENT"].includes(task.status)).length, tone: "default" as const },
      { key: "pending-plan", title: "待计划审批", count: visibleTasks.filter((task) => ["PENDING_PLAN_SUBMIT", "PENDING_PLAN_APPROVAL", "PENDING_SAFETY_OFFICE_PLAN_APPROVAL"].includes(task.status)).length, tone: "warning" as const },
      { key: "implementing", title: "整改实施中", count: visibleTasks.filter((task) => ["IMPLEMENTING", "REJECTED_TO_IMPLEMENT", "RECTIFYING"].includes(task.status)).length, tone: "warning" as const },
      { key: "pending-close", title: "待完工/关闭", count: visibleTasks.filter((task) => ["PENDING_COMPLETION_APPROVAL", "PENDING_DEPARTMENT_OWNER_APPROVAL", "PENDING_SAFETY_AUDITOR_ASSIGNMENT", "PENDING_SAFETY_AUDITOR_CERTIFICATION", "PENDING_OFFICE_LEADER_FINAL_APPROVAL", "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL", "PENDING_VERIFICATION"].includes(task.status)).length, tone: "default" as const },
      { key: "closed", title: "已关闭", count: visibleTasks.filter((task) => task.status === "CLOSED").length, tone: "success" as const },
    ],
    [visibleTasks],
  );

  const filteredTasks = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();
    return visibleTasks.filter((task) => {
      const matchesStatus = statusFilter === "ALL" || task.status === statusFilter;
      const matchesKeyword =
        !normalizedKeyword ||
        [task.taskNo, task.sourceNo, task.reportTitle, task.currentStage, task.status].some((value) => String(value ?? "").toLowerCase().includes(normalizedKeyword));
      return matchesStatus && matchesKeyword;
    });
  }, [keyword, statusFilter, visibleTasks]);

  const sortedTasks = useMemo(() => {
    const data = [...filteredTasks];
    data.sort((left, right) => {
      let compared = 0;
      if (sortField === "dueDate") {
        compared = toDateSortValue(left.dueDate, Number.MAX_SAFE_INTEGER) - toDateSortValue(right.dueDate, Number.MAX_SAFE_INTEGER);
      } else if (sortField === "createdAt") {
        compared = toDateSortValue(left.createdAt) - toDateSortValue(right.createdAt);
      } else if (sortField === "status") {
        compared = (RECTIFICATION_STATUS_SORT_PRIORITY[left.status] ?? Number.MAX_SAFE_INTEGER) - (RECTIFICATION_STATUS_SORT_PRIORITY[right.status] ?? Number.MAX_SAFE_INTEGER);
      } else {
        compared = left.taskNo.localeCompare(right.taskNo, "zh-CN", { numeric: true, sensitivity: "base" });
      }
      if (compared === 0) {
        compared = left.taskNo.localeCompare(right.taskNo, "zh-CN", { numeric: true, sensitivity: "base" });
      }
      return sortDirection === "asc" ? compared : -compared;
    });
    return data;
  }, [filteredTasks, sortDirection, sortField]);

  const totalPages = Math.max(1, Math.ceil(sortedTasks.length / pageSize));

  const hasTransition = (transition: string) => selectedTask?.allowedTransitions.includes(transition as never) ?? false;
  const isDepartmentContact = currentUser && selectedTask ? String(selectedTask.departmentContactId) === String(currentUser.userId) : false;
  const isDepartmentApprover = currentUser && selectedTask ? String(selectedTask.departmentApproverId) === String(currentUser.userId) : false;
  const isAssignee = currentUser && selectedTask ? String(selectedTask.assigneeId) === String(currentUser.userId) : false;
  const isCurrentHandler = currentUser && selectedTask?.currentHandlerId ? String(selectedTask.currentHandlerId) === String(currentUser.userId) : false;
  const isVerificationAssignee = currentUser && selectedTask ? String(selectedTask.verificationAssigneeId) === String(currentUser.userId) : false;
  const isSafetyAuditor = currentUser && selectedTask ? String(selectedTask.safetyAuditorId || selectedTask.verificationAssigneeId) === String(currentUser.userId) : false;
  const isSafetyOfficePlanHandler = currentUser && selectedTask ? !selectedTask.currentHandlerId || isCurrentHandler : false;
  const isSafetyAssignmentHandler = currentUser && selectedTask ? !selectedTask.currentHandlerId || isCurrentHandler : false;

  const canAccept = permissions.has(SMS_PERMISSIONS.departmentWorkbenchAccept) && hasTransition("DEPT_ACCEPT") && isDepartmentContact;
  const canInternalAssign = permissions.has(SMS_PERMISSIONS.departmentWorkbenchInternalAssign) && hasTransition("INTERNAL_ASSIGN") && isDepartmentContact;
  const canSubmitPlan = permissions.has(SMS_PERMISSIONS.rectificationTaskSubmitPlan) && hasTransition("SUBMIT_PLAN") && isAssignee;
  const canApprovePlan =
    permissions.has(SMS_PERMISSIONS.departmentWorkbenchApprovePlan) &&
    (hasTransition("APPROVE_PLAN") || hasTransition("REJECT_PLAN")) &&
    isDepartmentApprover;
  const canApproveSafetyOfficePlan =
    permissions.has(SMS_PERMISSIONS.rectificationSafetyOfficeApprovePlan) &&
    (hasTransition("SAFETY_OFFICE_PLAN_APPROVE") || hasTransition("SAFETY_OFFICE_PLAN_REJECT")) &&
    isSafetyOfficePlanHandler;
  const canSubmitResult = permissions.has(SMS_PERMISSIONS.rectificationTaskSubmitResult) && hasTransition("SUBMIT_RESULT") && isAssignee;
  const canApproveCompletion =
    permissions.has(SMS_PERMISSIONS.departmentWorkbenchApproveCompletion) &&
    (hasTransition("APPROVE_COMPLETION") || hasTransition("REJECT_COMPLETION")) &&
    isDepartmentApprover;
  const canJudgeDepartment =
    permissions.has(SMS_PERMISSIONS.rectificationSystemJudge) &&
    (hasTransition("DEPARTMENT_JUDGMENT_PASS") || hasTransition("DEPARTMENT_JUDGMENT_REJECT")) &&
    isDepartmentContact;
  const canApproveSystemOwner =
    permissions.has(SMS_PERMISSIONS.rectificationSystemOwnerApprove) &&
    (hasTransition("SYSTEM_OWNER_APPROVE") || hasTransition("SYSTEM_OWNER_REJECT")) &&
    isCurrentHandler;
  const canAssignSafetyAuditor =
    permissions.has(SMS_PERMISSIONS.rectificationAssignAuditor) &&
    hasTransition("ASSIGN_SAFETY_AUDITOR") &&
    isSafetyAssignmentHandler;
  const canAuditorCertify =
    permissions.has(SMS_PERMISSIONS.rectificationAuditorCertify) &&
    (hasTransition("AUDITOR_CERTIFY_PASS") || hasTransition("AUDITOR_CERTIFY_REJECT")) &&
    isSafetyAuditor;
  const canOfficeLeaderFinalApprove =
    permissions.has(SMS_PERMISSIONS.rectificationOfficeLeaderFinalApprove) &&
    (hasTransition("OFFICE_LEADER_FINAL_APPROVE") || hasTransition("OFFICE_LEADER_FINAL_REJECT")) &&
    isDepartmentApprover;
  const canSystemOwnerCloseApprove =
    permissions.has(SMS_PERMISSIONS.rectificationSystemOwnerCloseApprove) &&
    (hasTransition("SYSTEM_OWNER_CLOSE_APPROVE") || hasTransition("SYSTEM_OWNER_CLOSE_REJECT")) &&
    isCurrentHandler;
  const canVerify =
    permissions.has(SMS_PERMISSIONS.safetyVerificationVerify) &&
    (hasTransition("VERIFY_PASS") || hasTransition("VERIFY_REJECT")) &&
    isVerificationAssignee;
  const hasAction =
    canAccept ||
    canInternalAssign ||
    canSubmitPlan ||
    canApprovePlan ||
    canApproveSafetyOfficePlan ||
    canSubmitResult ||
    canApproveCompletion ||
    canJudgeDepartment ||
    canApproveSystemOwner ||
    canAssignSafetyAuditor ||
    canAuditorCertify ||
    canOfficeLeaderFinalApprove ||
    canSystemOwnerCloseApprove ||
    canVerify;
  const shouldShowNoActionHint = Boolean(drawerMode === "action" && selectedTask && !detailLoading && !detailError && !hasAction);

  const assigneeCandidates = useMemo(() => {
    const departmentContact = users.find((user) => String(user.userId) === String(selectedTask?.departmentContactId ?? ""));
    const targetOrgCode = departmentContact?.orgCode ?? "";
    const matched = users.filter(
      (user) =>
        user.status !== "DISABLED" &&
        (!targetOrgCode || user.orgCode === targetOrgCode) &&
        !(user.roles ?? []).includes("DEPARTMENT_MANAGER") &&
        ((user.roles ?? []).includes("RECTIFICATION_OWNER") || (user.roles ?? []).includes("RECTIFICATION_EXECUTOR")),
    );
    return matched.length > 0
      ? matched
      : users.filter(
          (user) => user.status !== "DISABLED" && (!targetOrgCode || user.orgCode === targetOrgCode) && !(user.roles ?? []).includes("DEPARTMENT_MANAGER"),
        );
  }, [selectedTask?.departmentContactId, users]);

  const statusOptions = useMemo(
    () => [
      { label: "全部状态", value: "ALL" },
      ...Array.from(new Set(visibleTasks.map((task) => task.status))).map((status) => ({
        label: getRectificationStatusLabel(status),
        value: status,
      })),
    ],
    [visibleTasks],
  );

  const sortOptions = [
    { label: "计划到期优先", value: "dueDate:asc" },
    { label: "计划到期倒序", value: "dueDate:desc" },
    { label: "状态顺序", value: "status:asc" },
    { label: "最新创建", value: "createdAt:desc" },
    { label: "最早创建", value: "createdAt:asc" },
    { label: "任务号降序", value: "taskNo:desc" },
    { label: "任务号升序", value: "taskNo:asc" },
  ];

  function resetActionFormState() {
    setInternalAssignForm({
      assigneeUserId: "",
      comment: "",
    });
    setPlanForm({
      planContent: "",
      causeAnalysis: "",
      planDueDate: DEFAULT_PLAN_DUE_DATE,
      evidenceKey: "",
    });
    setResultForm({
      result: "",
      evidenceKey: "",
    });
    pendingAttachmentActionRef.current = null;
    setActionDraftAttachments({});
    setConfirmAttachmentAction(null);
    setAcceptComment("");
    setApprovalComment("");
    setSafetyOfficePlanComment("");
    setCompletionComment("");
    setDepartmentJudgmentComment("");
    setSystemOwnerComment("");
    setSafetyAuditorAssignmentForm({
      auditorUserId: "",
      comment: "",
    });
    setVerifyPassed(true);
    setVerifyComment("");
    setOfficeLeaderFinalComment("");
    setSystemOwnerCloseComment("");
    setActionError("");
    setActionSuccess("");
  }

  function canHandleTaskRow(task: RectificationTaskItem) {
    if (!currentUser) {
      return false;
    }
    const transitions = task.allowedTransitions ?? [];
    const hasTransition = (transition: string) => transitions.includes(transition as never);
    const isDepartmentContact = isSameUser(task.departmentContactId, currentUser.userId);
    const isDepartmentApprover = isSameUser(task.departmentApproverId, currentUser.userId);
    const isAssignee = isSameUser(task.assigneeId, currentUser.userId);
    const isCurrentHandler = isSameUser(task.currentHandlerId, currentUser.userId);
    const isSafetyAuditor = isSameUser(task.safetyAuditorId || task.verificationAssigneeId, currentUser.userId);

    return (
      (hasTransition("DEPT_ACCEPT") && isDepartmentContact && hasAnyPermission(permissions, [SMS_PERMISSIONS.departmentWorkbenchAccept])) ||
      (hasTransition("INTERNAL_ASSIGN") && isDepartmentContact && hasAnyPermission(permissions, [SMS_PERMISSIONS.departmentWorkbenchInternalAssign])) ||
      (hasTransition("SUBMIT_PLAN") && isAssignee && hasAnyPermission(permissions, [SMS_PERMISSIONS.rectificationTaskSubmitPlan])) ||
      ((hasTransition("APPROVE_PLAN") || hasTransition("REJECT_PLAN")) &&
        isDepartmentApprover &&
        hasAnyPermission(permissions, [SMS_PERMISSIONS.departmentWorkbenchApprovePlan])) ||
      ((hasTransition("SAFETY_OFFICE_PLAN_APPROVE") || hasTransition("SAFETY_OFFICE_PLAN_REJECT")) &&
        (!task.currentHandlerId || isCurrentHandler) &&
        hasAnyPermission(permissions, [SMS_PERMISSIONS.rectificationSafetyOfficeApprovePlan])) ||
      (hasTransition("SUBMIT_RESULT") && isAssignee && hasAnyPermission(permissions, [SMS_PERMISSIONS.rectificationTaskSubmitResult])) ||
      ((hasTransition("APPROVE_COMPLETION") || hasTransition("REJECT_COMPLETION")) &&
        isDepartmentApprover &&
        hasAnyPermission(permissions, [SMS_PERMISSIONS.departmentWorkbenchApproveCompletion])) ||
      ((hasTransition("DEPARTMENT_JUDGMENT_PASS") || hasTransition("DEPARTMENT_JUDGMENT_REJECT")) &&
        isDepartmentContact &&
        hasAnyPermission(permissions, [SMS_PERMISSIONS.rectificationSystemJudge])) ||
      ((hasTransition("SYSTEM_OWNER_APPROVE") || hasTransition("SYSTEM_OWNER_REJECT")) &&
        isCurrentHandler &&
        hasAnyPermission(permissions, [SMS_PERMISSIONS.rectificationSystemOwnerApprove])) ||
      (hasTransition("ASSIGN_SAFETY_AUDITOR") &&
        (!task.currentHandlerId || isCurrentHandler) &&
        hasAnyPermission(permissions, [SMS_PERMISSIONS.rectificationAssignAuditor])) ||
      ((hasTransition("AUDITOR_CERTIFY_PASS") || hasTransition("AUDITOR_CERTIFY_REJECT")) &&
        isSafetyAuditor &&
        hasAnyPermission(permissions, [SMS_PERMISSIONS.rectificationAuditorCertify])) ||
      ((hasTransition("OFFICE_LEADER_FINAL_APPROVE") || hasTransition("OFFICE_LEADER_FINAL_REJECT")) &&
        isDepartmentApprover &&
        hasAnyPermission(permissions, [SMS_PERMISSIONS.rectificationOfficeLeaderFinalApprove])) ||
      ((hasTransition("SYSTEM_OWNER_CLOSE_APPROVE") || hasTransition("SYSTEM_OWNER_CLOSE_REJECT")) &&
        isCurrentHandler &&
        hasAnyPermission(permissions, [SMS_PERMISSIONS.rectificationSystemOwnerCloseApprove]))
    );
  }

  const taskRows = useMemo<RectificationTaskRow[]>(() => sortedTasks, [sortedTasks]);
  const issueRows = useMemo<RectificationIssueRow[]>(() => issues.map((issue) => ({ ...issue, id: issue.issueNo })), [issues]);

  const taskColumns = useMemo<SmsTableColumn<RectificationTaskRow>[]>(
    () => [
      {
        key: "taskNo",
        title: "任务编号",
        width: 140,
        render: (task) => <span className="font-medium text-slate-900">{task.taskNo}</span>,
      },
      {
        key: "sourceNo",
        title: "报告编号",
        width: 140,
        render: (task) => task.sourceNo || "-",
      },
      {
        key: "title",
        title: "标题",
        render: (task) => <span className="line-clamp-2 text-slate-900">{task.reportTitle || task.sourceNo || task.taskNo}</span>,
      },
      {
        key: "currentStage",
        title: "当前阶段",
        width: 130,
        render: (task) => <SmsStageTag label={getRectificationStageLabel(task.currentStage)} tone={getRectificationTone(task.status)} />,
      },
      {
        key: "status",
        title: "任务状态",
        width: 130,
        render: (task) => <SmsStatusTag label={getRectificationStatusLabel(task.status)} tone={getRectificationTone(task.status)} />,
      },
      {
        key: "dueDate",
        title: "整改计划完成时间",
        width: 150,
        render: (task) => (task.dueDate ? formatDateTime(task.dueDate) : "未设置"),
      },
      {
        key: "createdAt",
        title: "创建时间",
        width: 150,
        render: (task) => formatDateTime(task.createdAt),
      },
      {
        key: "actions",
        title: "操作",
        width: 170,
        align: "right",
        render: (task) => (
          <div className="flex justify-end gap-2">
            <SmsButton
              data-testid="rectification-view-button"
              type="tertiary"
              theme="light"
              size="small"
              onClick={(event) => {
                event.stopPropagation();
                openTaskDrawer(task.taskNo, "detail");
              }}
            >
              查看
            </SmsButton>
            {canHandleTaskRow(task) ? (
              <SmsButton
                data-testid="rectification-handle-button"
                type="primary"
                theme="solid"
                size="small"
                onClick={(event) => {
                  event.stopPropagation();
                  openTaskDrawer(task.taskNo, "action");
                }}
              >
                处理
              </SmsButton>
            ) : null}
          </div>
        ),
      },
    ],
    [currentUser, permissions],
  );

  const issueColumns = useMemo<SmsTableColumn<RectificationIssueRow>[]>(
    () => [
      {
        key: "issueNo",
        title: "问题编号",
        width: 140,
        render: (issue) => <span className="font-medium text-slate-900">{issue.issueNo}</span>,
      },
      {
        key: "issueTitle",
        title: "问题标题",
        render: (issue) => (
          <div className="space-y-1">
            <div className="line-clamp-2 font-medium text-slate-950">{issue.issueTitle}</div>
            <div className="line-clamp-1 text-xs text-slate-500">{issue.issueDescription || "暂无描述"}</div>
          </div>
        ),
      },
      {
        key: "source",
        title: "来源",
        width: 180,
        render: (issue) => (
          <div className="space-y-1 text-sm">
            <div>{getIssueSourceTypeLabel(issue.sourceType)}</div>
            <div className="text-slate-500">{issue.sourceNo || "-"}</div>
          </div>
        ),
      },
      {
        key: "status",
        title: "整改状态",
        width: 150,
        render: (issue) => <SmsStatusTag label={getIssueStatusLabel(issue.issueStatus)} tone={issue.rectificationTaskNo ? "success" : "warning"} />,
      },
      {
        key: "task",
        title: "整改任务",
        width: 150,
        render: (issue) => issue.rectificationTaskNo || "-",
      },
      {
        key: "createdAt",
        title: "创建时间",
        width: 160,
        render: (issue) => formatDateTime(issue.createdAt),
      },
      {
        key: "actions",
        title: "操作",
        width: 130,
        align: "right",
        render: (issue) =>
          issue.rectificationTaskNo ? (
            <span className="text-xs text-slate-400">已发起</span>
          ) : (
            <SmsButton
              size="small"
              type="primary"
              theme="solid"
              disabled={issueSubmitting}
              onClick={(event) => {
                event.stopPropagation();
                openStartIssueDrawer(issue);
              }}
            >
              发起整改
            </SmsButton>
          ),
      },
    ],
    [issueSubmitting],
  );

  async function loadTasks(preferredTaskNo?: string) {
    setTasksLoading(true);
    try {
      const data = await smsApi.listRectifications();
      setTasks(data);
      setTasksError("");
      setSelectedTaskNo((prev) => {
        const desiredTaskNo = preferredTaskNo || prev;
        return desiredTaskNo && data.some((item) => item.taskNo === desiredTaskNo && matchesRectificationMode(item, mode, currentUser))
          ? desiredTaskNo
          : "";
      });
    } catch (error) {
      setTasks([]);
      setSelectedTaskNo("");
      setDrawerTaskNo("");
      setDrawerMode(null);
      setTasksError(error instanceof Error ? error.message : "整改任务加载失败");
    } finally {
      setTasksLoading(false);
    }
  }

  async function loadIssues() {
    if (mode !== "rectification") {
      return;
    }
    setIssuesLoading(true);
    try {
      setIssues(await smsApi.listRectificationIssues());
      setIssuesError("");
    } catch (error) {
      setIssues([]);
      setIssuesError(error instanceof Error ? error.message : "问题清单加载失败");
    } finally {
      setIssuesLoading(false);
    }
  }

  async function loadIssueUsers() {
    if (issueUsers.length > 0 || issueUsersLoading) {
      return;
    }
    setIssueUsersLoading(true);
    try {
      setIssueUsers(await smsApi.listUsers());
      setIssuesError("");
    } catch (error) {
      setIssuesError(error instanceof Error ? error.message : "处理账号加载失败");
    } finally {
      setIssueUsersLoading(false);
    }
  }

  function openCreateIssueDrawer() {
    setIssueDrawerMode("create");
    setSelectedIssueNo("");
    setIssueForm(EMPTY_ISSUE_FORM);
    setIssuesError("");
    setIssueSuccess("");
  }

  function openStartIssueDrawer(issue: RectificationIssueSummary) {
    setIssueDrawerMode("start");
    setSelectedIssueNo(issue.issueNo);
    setIssueForm({
      ...EMPTY_ISSUE_FORM,
      issueTitle: issue.issueTitle,
      issueDescription: issue.issueDescription,
      sourceType: issue.sourceType || "MANUAL_ISSUE",
      sourceNo: issue.sourceNo || issue.issueNo,
    });
    setIssuesError("");
    setIssueSuccess("");
    void loadIssueUsers();
  }

  function closeIssueDrawer() {
    if (issueSubmitting) {
      return;
    }
    setIssueDrawerMode(null);
    setSelectedIssueNo("");
    setIssueForm(EMPTY_ISSUE_FORM);
  }

  async function submitIssueDrawer() {
    if (!issueForm.issueTitle?.trim()) {
      setIssuesError("请填写问题标题。");
      return;
    }
    if (issueDrawerMode === "start" && (!issueForm.systemContactUsername?.trim() || !issueForm.officeLeaderUsername?.trim())) {
      setIssuesError("发起整改前请选择系统接口人和处室负责人。");
      return;
    }
    setIssueSubmitting(true);
    setIssuesError("");
    setIssueSuccess("");
    try {
      if (issueDrawerMode === "start" && selectedIssueNo) {
        const updated = await smsApi.startRectificationIssue(selectedIssueNo, issueForm);
        setIssueSuccess(`问题 ${updated.issueNo} 已发起整改任务 ${updated.rectificationTaskNo}`);
        await loadTasks(updated.rectificationTaskNo || undefined);
      } else {
        const created = await smsApi.createRectificationIssue(issueForm);
        setIssueSuccess(`问题 ${created.issueNo} 已创建`);
      }
      await loadIssues();
      setIssueDrawerMode(null);
      setSelectedIssueNo("");
      setIssueForm(EMPTY_ISSUE_FORM);
    } catch (error) {
      setIssuesError(error instanceof Error ? error.message : "问题清单保存失败");
    } finally {
      setIssueSubmitting(false);
    }
  }

  async function loadTaskDetail(taskNo: string) {
    const requestId = ++detailRequestSeq.current;
    if (!taskNo) {
      setSelectedTask(null);
      setDetailError("");
      setDetailLoading(false);
      return;
    }

    setDetailLoading(true);
    try {
      const detail = await smsApi.getRectificationDetail(taskNo);
      if (requestId !== detailRequestSeq.current) {
        return;
      }
      setSelectedTask(detail);
      setDetailError("");
      setActionError("");
      setActionSuccess("");
      setPlanForm((prev) => ({
        ...prev,
        causeAnalysis: detail.causeAnalysis || "",
        planContent: detail.planContent || "",
        planDueDate: detail.planDueDate || DEFAULT_PLAN_DUE_DATE,
      }));
      setResultForm((prev) => ({ ...prev, result: detail.completionSummary || "" }));
    } catch (error) {
      if (requestId !== detailRequestSeq.current) {
        return;
      }
      setSelectedTask(null);
      setDetailError(error instanceof Error ? error.message : "整改任务详情加载失败");
    } finally {
      if (requestId === detailRequestSeq.current) {
        setDetailLoading(false);
      }
    }
  }

  async function loadUsers(taskNo: string, candidateType: "assignee" | "safety-auditor") {
    const requestId = ++usersRequestSeq.current;
    if (!taskNo) {
      setUsers([]);
      setUsersError("");
      return;
    }
    try {
      const data =
        candidateType === "safety-auditor"
          ? await smsApi.listSafetyAuditorCandidates(taskNo)
          : await smsApi.listRectificationAssigneeCandidates(taskNo);
      if (requestId !== usersRequestSeq.current) {
        return;
      }
      setUsers(data);
      setUsersError("");
      if (candidateType === "safety-auditor") {
        setSafetyAuditorAssignmentForm((prev) => ({
          ...prev,
          auditorUserId: data.some((user) => String(user.userId) === prev.auditorUserId) ? prev.auditorUserId : "",
        }));
      } else {
        setInternalAssignForm((prev) => ({
          ...prev,
          assigneeUserId: data.some((user) => String(user.userId) === prev.assigneeUserId) ? prev.assigneeUserId : "",
        }));
      }
    } catch (error) {
      if (requestId !== usersRequestSeq.current) {
        return;
      }
      setUsers([]);
      setUsersError(error instanceof Error ? error.message : "候选账号加载失败");
    }
  }

  async function refreshAfterAction(taskNo: string) {
    await loadTasks(taskNo);
    await loadTaskDetail(taskNo);
  }

  function openTaskDrawer(taskNo: string, nextDrawerMode: "detail" | "action") {
    setSelectedTaskNo(taskNo);
    setDrawerTaskNo(taskNo);
    setDrawerMode(nextDrawerMode);
    setSelectedTask(null);
    setDetailError("");
    setUsers([]);
    setUsersError("");
    usersRequestSeq.current += 1;
    resetActionFormState();
    void loadTaskDetail(taskNo);
  }

  function closeTaskDrawer() {
    if (submitting) {
      return;
    }
    setDrawerMode(null);
    setDrawerTaskNo("");
    setSelectedTask(null);
    setDetailError("");
    setDetailLoading(false);
    setUsers([]);
    setUsersError("");
    detailRequestSeq.current += 1;
    usersRequestSeq.current += 1;
    resetActionFormState();
  }

  useEffect(() => {
    setSelectedTaskNo("");
    setDrawerTaskNo("");
    setDrawerMode(null);
    setSelectedTask(null);
    setDetailError("");
    setDetailLoading(false);
    setUsers([]);
    setUsersError("");
    detailRequestSeq.current += 1;
    usersRequestSeq.current += 1;
    resetActionFormState();
    void loadTasks();
    void loadIssues();
  }, [mode, currentUser?.userId]);

  useEffect(() => {
    if (drawerMode !== "action" || (!canInternalAssign && !canAssignSafetyAuditor) || !drawerTaskNo) {
      setUsers([]);
      setUsersError("");
      usersRequestSeq.current += 1;
      return;
    }
    void loadUsers(drawerTaskNo, canAssignSafetyAuditor ? "safety-auditor" : "assignee");
  }, [canAssignSafetyAuditor, canInternalAssign, drawerMode, drawerTaskNo]);

  useEffect(() => {
    setCurrentPage(1);
  }, [keyword, statusFilter, sortDirection, sortField, mode]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (!selectedTaskNo || sortedTasks.some((task) => task.taskNo === selectedTaskNo)) {
      return;
    }
    setSelectedTaskNo("");
  }, [selectedTaskNo, sortedTasks]);

  function getDraftAttachmentNos(attachments: AttachmentFileSummary[]) {
    return attachments.map((item) => item.attachmentNo).filter((attachmentNo): attachmentNo is string => Boolean(attachmentNo));
  }

  function getActionDraftAttachments(action: RectificationAttachmentAction) {
    return actionDraftAttachments[action] ?? [];
  }

  function getActionDraftAttachmentNos(action: RectificationAttachmentAction) {
    return getDraftAttachmentNos(getActionDraftAttachments(action));
  }

  function setDraftAttachmentsFor(action: RectificationAttachmentAction) {
    return (attachments: AttachmentFileSummary[]) => {
      setActionDraftAttachments((prev) => ({ ...prev, [action]: attachments }));
    };
  }

  function clearActionDraftAttachments(action: RectificationAttachmentAction) {
    setActionDraftAttachments((prev) => {
      const next = { ...prev };
      delete next[action];
      return next;
    });
  }

  function requestAttachmentConfirmation(action: RectificationAttachmentAction, runner: () => Promise<void>) {
    pendingAttachmentActionRef.current = runner;
    setActionError("");
    setConfirmAttachmentAction(action);
  }

  function cancelAttachmentConfirmation() {
    if (submitting) {
      return;
    }
    pendingAttachmentActionRef.current = null;
    setConfirmAttachmentAction(null);
  }

  async function submitConfirmedAttachmentAction() {
    await pendingAttachmentActionRef.current?.();
  }

  async function runAttachmentAction(
    actionKey: RectificationAttachmentAction,
    action: (attachmentNos: string[]) => Promise<unknown>,
    successMessage: string,
  ) {
    const success = await runAction(() => action(getActionDraftAttachmentNos(actionKey)), successMessage);
    if (success) {
      clearActionDraftAttachments(actionKey);
      pendingAttachmentActionRef.current = null;
      setConfirmAttachmentAction(null);
    }
  }

  async function runAction(action: () => Promise<unknown>, successMessage: string) {
    if (actionSubmittingRef.current) {
      return false;
    }
    if (!selectedTask) {
      setActionError("请先选择一条整改任务。");
      return false;
    }

    actionSubmittingRef.current = true;
    setSubmitting(true);
    setActionError("");
    setActionSuccess("");
    try {
      await action();
      setActionSuccess(successMessage);
      await refreshAfterAction(selectedTask.taskNo);
      return true;
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "处理失败");
      return false;
    } finally {
      actionSubmittingRef.current = false;
      setSubmitting(false);
    }
  }

  async function handleInternalAssign() {
    if (!selectedTask) {
      setActionError("请先选择一条整改任务。");
      return;
    }
    if (!internalAssignForm.assigneeUserId) {
      setActionError("请选择整改责任人。");
      return;
    }

    requestAttachmentConfirmation(
      "internalAssign",
      () =>
        runAttachmentAction(
          "internalAssign",
          (attachmentNos) =>
            smsApi.internalAssignRectification(selectedTask.taskNo, {
              operatorId: String(currentUser?.userId ?? ""),
              assigneeUserId: internalAssignForm.assigneeUserId,
              comment: internalAssignForm.comment,
              attachmentNos,
            }),
          "内部分发已完成，下一步请由责任人提交整改计划。",
        ),
    );
  }

  async function handleAssignSafetyAuditor() {
    if (!selectedTask) {
      setActionError("请先选择一条整改任务。");
      return;
    }
    if (!safetyAuditorAssignmentForm.auditorUserId) {
      setActionError("请选择安全审计员。");
      return;
    }

    requestAttachmentConfirmation(
      "safetyAuditorAssignment",
      () =>
        runAttachmentAction(
          "safetyAuditorAssignment",
          (attachmentNos) =>
            smsApi.assignRectificationSafetyAuditor(selectedTask.taskNo, {
              operatorId: String(currentUser?.userId ?? ""),
              auditorUserId: safetyAuditorAssignmentForm.auditorUserId,
              comment: safetyAuditorAssignmentForm.comment,
              attachmentNos,
            }),
          "安全审计员已指派，下一步请由安全审计员再认证。",
        ),
    );
  }

  async function handleSubmitPlan() {
    if (!selectedTask) {
      setActionError("请先选择一条整改任务。");
      return;
    }

    const causeAnalysis = planForm.causeAnalysis.trim();
    const planContent = planForm.planContent.trim();
    const planDueDate = normalizePlanDueDateForSubmit(planForm.planDueDate);

    if (!causeAnalysis) {
      setActionError("请填写原因分析。");
      return;
    }

    if (!planContent) {
      setActionError("请填写整改计划。");
      return;
    }

    if (!planDueDate) {
      setActionError("请填写整改计划完成时间。");
      return;
    }

    requestAttachmentConfirmation(
      "plan",
      () =>
        runAttachmentAction(
          "plan",
          (attachmentNos) =>
            smsApi.submitRectificationPlan(selectedTask.taskNo, {
              submittedBy: String(currentUser?.userId ?? ""),
              causeAnalysis,
              planContent,
              planDueDate,
              evidenceKey: "",
              attachmentNos,
            }),
          "整改计划已提交，下一步请由当前审批人审批。",
        ),
    );
  }

  async function handleSubmitResult() {
    if (!selectedTask) {
      setActionError("请先选择一条整改任务。");
      return;
    }

    requestAttachmentConfirmation(
      "result",
      () =>
        runAttachmentAction(
          "result",
          (attachmentNos) =>
            smsApi.submitRectificationResult(selectedTask.taskNo, {
              submittedBy: String(currentUser?.userId ?? ""),
              result: resultForm.result,
              evidenceKey: "",
              attachmentNos,
            }),
          "整改结果已提交，下一步请由当前审批人审批。",
        ),
    );
  }

  function hasApprovalComment(comment: string) {
    return Boolean(comment.trim());
  }

  const actionDrawerActions: SmsDrawerAction[] = [];

  if (drawerMode === "action" && selectedTask) {
    const actionDisabled = submitting || !currentUser || detailLoading;
    if (canAccept) {
      actionDrawerActions.push(
        {
          key: "rejectResponsibility",
          label: "退回重新分发",
          variant: "secondary",
          disabled: actionDisabled,
          loading: submitting,
          onClick: () =>
            requestAttachmentConfirmation(
              "accept",
              () =>
                runAttachmentAction(
                  "accept",
                  (attachmentNos) =>
                    smsApi.acceptRectification(selectedTask.taskNo, {
                      operatorId: String(currentUser?.userId ?? ""),
                      accepted: false,
                      comment: acceptComment,
                      attachmentNos,
                    }),
                  "已退回信息管理员重新分发责任部门。",
                ),
            ),
        },
        {
          key: "accept",
          label: "确认本系统责任",
          variant: "primary",
          disabled: actionDisabled,
          loading: submitting,
          onClick: () =>
            requestAttachmentConfirmation(
              "accept",
              () =>
                runAttachmentAction(
                  "accept",
                  (attachmentNos) =>
                    smsApi.acceptRectification(selectedTask.taskNo, {
                      operatorId: String(currentUser?.userId ?? ""),
                      accepted: true,
                      comment: acceptComment || "系统接口人已确认本系统责任。",
                      attachmentNos,
                    }),
                  "系统接口人已接收任务，下一步请进行内部分派。",
                ),
            ),
        },
      );
    }
    if (canInternalAssign) {
      actionDrawerActions.push({
        key: "internalAssign",
        label: "提交内部分发",
        variant: "primary",
        disabled: actionDisabled,
        loading: submitting,
        onClick: () => void handleInternalAssign(),
      });
    }
    if (canSubmitPlan) {
      actionDrawerActions.push({
        key: "submitPlan",
        label: "提交整改计划",
        variant: "primary",
        disabled: actionDisabled,
        loading: submitting,
        onClick: () => void handleSubmitPlan(),
      });
    }
    if (canApprovePlan) {
      actionDrawerActions.push(
        {
          key: "rejectPlan",
          label: "不同意",
          variant: "secondary",
          disabled: actionDisabled || !hasApprovalComment(approvalComment),
          loading: submitting,
          onClick: () =>
            requestAttachmentConfirmation(
              "planApproval",
              () =>
                runAttachmentAction(
                  "planApproval",
                  (attachmentNos) =>
                    smsApi.approveRectificationPlan(selectedTask.taskNo, {
                      approver: String(currentUser?.userId ?? ""),
                      approved: false,
                      comment: approvalComment,
                      attachmentNos,
                    }),
                  "整改计划已驳回，已退回责任人。",
                ),
            ),
        },
        {
          key: "approvePlan",
          label: "同意",
          variant: "primary",
          disabled: actionDisabled || !hasApprovalComment(approvalComment),
          loading: submitting,
          onClick: () =>
            requestAttachmentConfirmation(
              "planApproval",
              () =>
                runAttachmentAction(
                  "planApproval",
                  (attachmentNos) =>
                    smsApi.approveRectificationPlan(selectedTask.taskNo, {
                      approver: String(currentUser?.userId ?? ""),
                      approved: true,
                      comment: approvalComment,
                      attachmentNos,
                    }),
                  "整改计划审批通过，下一步请安全处室负责人审批计划。",
                ),
            ),
        },
      );
    }
    if (canApproveSafetyOfficePlan) {
      actionDrawerActions.push(
        {
          key: "rejectSafetyOfficePlan",
          label: "不同意",
          variant: "secondary",
          disabled: actionDisabled || !hasApprovalComment(safetyOfficePlanComment),
          loading: submitting,
          onClick: () =>
            requestAttachmentConfirmation(
              "safetyOfficePlan",
              () =>
                runAttachmentAction(
                  "safetyOfficePlan",
                  (attachmentNos) =>
                    smsApi.approveRectificationSafetyOfficePlan(selectedTask.taskNo, {
                      approver: String(currentUser?.userId ?? ""),
                      approved: false,
                      comment: safetyOfficePlanComment,
                      attachmentNos,
                    }),
                  "安全处室负责人已驳回整改计划，任务退回责任人。",
                ),
            ),
        },
        {
          key: "approveSafetyOfficePlan",
          label: "同意",
          variant: "primary",
          disabled: actionDisabled || !hasApprovalComment(safetyOfficePlanComment),
          loading: submitting,
          onClick: () =>
            requestAttachmentConfirmation(
              "safetyOfficePlan",
              () =>
                runAttachmentAction(
                  "safetyOfficePlan",
                  (attachmentNos) =>
                    smsApi.approveRectificationSafetyOfficePlan(selectedTask.taskNo, {
                      approver: String(currentUser?.userId ?? ""),
                      approved: true,
                      comment: safetyOfficePlanComment,
                      attachmentNos,
                    }),
                  "安全处室负责人审批通过，责任人可以实施整改。",
                ),
            ),
        },
      );
    }
    if (canSubmitResult) {
      actionDrawerActions.push({
        key: "submitResult",
        label: "提交整改结果",
        variant: "primary",
        disabled: actionDisabled,
        loading: submitting,
        onClick: () => void handleSubmitResult(),
      });
    }
    if (canApproveCompletion) {
      actionDrawerActions.push(
        {
          key: "rejectCompletion",
          label: "不同意",
          variant: "secondary",
          disabled: actionDisabled || !hasApprovalComment(completionComment),
          loading: submitting,
          onClick: () =>
            requestAttachmentConfirmation(
              "completionApproval",
              () =>
                runAttachmentAction(
                  "completionApproval",
                  (attachmentNos) =>
                    smsApi.approveRectificationCompletion(selectedTask.taskNo, {
                      approver: String(currentUser?.userId ?? ""),
                      approved: false,
                      comment: completionComment,
                      attachmentNos,
                    }),
                  "完工审批已驳回，任务退回继续整改。",
                ),
            ),
        },
        {
          key: "approveCompletion",
          label: "同意",
          variant: "primary",
          disabled: actionDisabled || !hasApprovalComment(completionComment),
          loading: submitting,
          onClick: () =>
            requestAttachmentConfirmation(
              "completionApproval",
              () =>
                runAttachmentAction(
                  "completionApproval",
                  (attachmentNos) =>
                    smsApi.approveRectificationCompletion(selectedTask.taskNo, {
                      approver: String(currentUser?.userId ?? ""),
                      approved: true,
                      comment: completionComment,
                      attachmentNos,
                    }),
                  "完工审批通过，任务进入系统接口人判断。",
                ),
            ),
        },
      );
    }
    if (canJudgeDepartment) {
      actionDrawerActions.push(
        {
          key: "rejectDepartmentJudgment",
          label: "判断不通过",
          variant: "secondary",
          disabled: actionDisabled,
          loading: submitting,
          onClick: () =>
            requestAttachmentConfirmation(
              "departmentJudgment",
              () =>
                runAttachmentAction(
                  "departmentJudgment",
                  (attachmentNos) =>
                    smsApi.judgeRectificationDepartment(selectedTask.taskNo, {
                      operatorId: String(currentUser?.userId ?? ""),
                      passed: false,
                      comment: departmentJudgmentComment,
                      attachmentNos,
                    }),
                  "系统接口人判断不通过，任务返回完工审批节点。",
                ),
            ),
        },
        {
          key: "approveDepartmentJudgment",
          label: "判断通过",
          variant: "primary",
          disabled: actionDisabled,
          loading: submitting,
          onClick: () =>
            requestAttachmentConfirmation(
              "departmentJudgment",
              () =>
                runAttachmentAction(
                  "departmentJudgment",
                  (attachmentNos) =>
                    smsApi.judgeRectificationDepartment(selectedTask.taskNo, {
                      operatorId: String(currentUser?.userId ?? ""),
                      passed: true,
                      comment: departmentJudgmentComment,
                      attachmentNos,
                    }),
                  "系统接口人判断通过，下一步请系统负责人审批。",
                ),
            ),
        },
      );
    }
    if (canApproveSystemOwner) {
      actionDrawerActions.push(
        {
          key: "rejectSystemOwner",
          label: "不同意",
          variant: "secondary",
          disabled: actionDisabled || !hasApprovalComment(systemOwnerComment),
          loading: submitting,
          onClick: () =>
            requestAttachmentConfirmation(
              "systemOwnerApproval",
              () =>
                runAttachmentAction(
                  "systemOwnerApproval",
                  (attachmentNos) =>
                    smsApi.approveRectificationSystemOwner(selectedTask.taskNo, {
                      approver: String(currentUser?.userId ?? ""),
                      approved: false,
                      comment: systemOwnerComment,
                      attachmentNos,
                    }),
                  "系统负责人已驳回，任务退回责任人整改实施。",
                ),
            ),
        },
        {
          key: "approveSystemOwner",
          label: "同意",
          variant: "primary",
          disabled: actionDisabled || !hasApprovalComment(systemOwnerComment),
          loading: submitting,
          onClick: () =>
            requestAttachmentConfirmation(
              "systemOwnerApproval",
              () =>
                runAttachmentAction(
                  "systemOwnerApproval",
                  (attachmentNos) =>
                    smsApi.approveRectificationSystemOwner(selectedTask.taskNo, {
                      approver: String(currentUser?.userId ?? ""),
                      approved: true,
                      comment: systemOwnerComment,
                      attachmentNos,
                    }),
                  "系统负责人审批通过，下一步请安全系统接口人分发。",
                ),
            ),
        },
      );
    }
    if (canAssignSafetyAuditor) {
      actionDrawerActions.push({
        key: "assignSafetyAuditor",
        label: "指派安全审计员",
        variant: "primary",
        disabled: actionDisabled || !safetyAuditorAssignmentForm.auditorUserId,
        loading: submitting,
        onClick: () => void handleAssignSafetyAuditor(),
      });
    }
    if (canAuditorCertify) {
      actionDrawerActions.push({
        key: "auditorCertify",
        label: "提交再认证结果",
        variant: "primary",
        disabled: actionDisabled,
        loading: submitting,
        onClick: () =>
          requestAttachmentConfirmation(
            "auditorCertification",
            () =>
              runAttachmentAction(
                "auditorCertification",
                (attachmentNos) =>
                  smsApi.verifyRectification(selectedTask.taskNo, {
                    verifier: String(currentUser?.userId ?? ""),
                    passed: verifyPassed,
                    comment: verifyComment,
                    attachmentNos,
                  }),
                verifyPassed ? "安全审计员再认证通过，下一步请安全处室负责人审批。" : "安全审计员已驳回，任务返回系统接口人判断。",
              ),
          ),
      });
    }
    if (canOfficeLeaderFinalApprove) {
      actionDrawerActions.push(
        {
          key: "rejectOfficeLeaderFinal",
          label: "不同意",
          variant: "secondary",
          disabled: actionDisabled || !hasApprovalComment(officeLeaderFinalComment),
          loading: submitting,
          onClick: () =>
            requestAttachmentConfirmation(
              "officeLeaderFinalApproval",
              () =>
                runAttachmentAction(
                  "officeLeaderFinalApproval",
                  (attachmentNos) =>
                    smsApi.approveRectificationOfficeLeaderFinal(selectedTask.taskNo, {
                      approver: String(currentUser?.userId ?? ""),
                      approved: false,
                      comment: officeLeaderFinalComment,
                      attachmentNos,
                    }),
                  "处室负责人已驳回，任务回到安全审计员再认证。",
                ),
            ),
        },
        {
          key: "approveOfficeLeaderFinal",
          label: "同意",
          variant: "primary",
          disabled: actionDisabled || !hasApprovalComment(officeLeaderFinalComment),
          loading: submitting,
          onClick: () =>
            requestAttachmentConfirmation(
              "officeLeaderFinalApproval",
              () =>
                runAttachmentAction(
                  "officeLeaderFinalApproval",
                  (attachmentNos) =>
                    smsApi.approveRectificationOfficeLeaderFinal(selectedTask.taskNo, {
                      approver: String(currentUser?.userId ?? ""),
                      approved: true,
                      comment: officeLeaderFinalComment,
                      attachmentNos,
                    }),
                  "安全处室负责人审批通过，下一步请安全系统负责人关闭审批。",
                ),
            ),
        },
      );
    }
    if (canSystemOwnerCloseApprove) {
      actionDrawerActions.push(
        {
          key: "rejectSystemOwnerClose",
          label: "不同意",
          variant: "secondary",
          disabled: actionDisabled || !hasApprovalComment(systemOwnerCloseComment),
          loading: submitting,
          onClick: () =>
            requestAttachmentConfirmation(
              "systemOwnerCloseApproval",
              () =>
                runAttachmentAction(
                  "systemOwnerCloseApproval",
                  (attachmentNos) =>
                    smsApi.approveRectificationSystemOwnerClose(selectedTask.taskNo, {
                      approver: String(currentUser?.userId ?? ""),
                      approved: false,
                      comment: systemOwnerCloseComment,
                      attachmentNos,
                    }),
                  "安全系统负责人关闭审批已驳回，任务回到安全审计员再认证。",
                ),
            ),
        },
        {
          key: "approveSystemOwnerClose",
          label: "同意",
          variant: "primary",
          disabled: actionDisabled || !hasApprovalComment(systemOwnerCloseComment),
          loading: submitting,
          onClick: () =>
            requestAttachmentConfirmation(
              "systemOwnerCloseApproval",
              () =>
                runAttachmentAction(
                  "systemOwnerCloseApproval",
                  (attachmentNos) =>
                    smsApi.approveRectificationSystemOwnerClose(selectedTask.taskNo, {
                      approver: String(currentUser?.userId ?? ""),
                      approved: true,
                      comment: systemOwnerCloseComment,
                      attachmentNos,
                    }),
                  "安全系统负责人关闭审批通过，整改任务已关闭归档。",
                ),
            ),
        },
      );
    }
    if (canVerify) {
      actionDrawerActions.push({
        key: "verify",
        label: "提交验证结果",
        variant: "primary",
        disabled: actionDisabled,
        loading: submitting,
        onClick: () =>
          requestAttachmentConfirmation(
            "auditorCertification",
            () =>
              runAttachmentAction(
                "auditorCertification",
                (attachmentNos) =>
                  smsApi.verifyRectification(selectedTask.taskNo, {
                    verifier: String(currentUser?.userId ?? ""),
                    passed: verifyPassed,
                    comment: verifyComment,
                    attachmentNos,
                  }),
                verifyPassed ? "安全审计员再认证通过。" : "安全审计员再认证驳回，任务退回继续整改。",
              ),
          ),
      });
    }
  }

  function renderDrawerState() {
    return (
      <>
        {currentUserError ? <WorkNotice tone="warning">当前用户加载异常：{currentUserError}</WorkNotice> : null}
        {detailError ? <WorkNotice tone="danger">{detailError}</WorkNotice> : null}
        {detailLoading ? (
          <WorkNotice>
            <span className="inline-flex items-center gap-2">
              <LoaderCircle className="size-4 animate-spin" />
              正在同步任务详情
            </span>
          </WorkNotice>
        ) : null}
      </>
    );
  }

  function renderActionAttachment(action: RectificationAttachmentAction) {
    if (!selectedTask) {
      return null;
    }
    const config = RECTIFICATION_ACTION_ATTACHMENTS[action];
    return (
      <AttachmentCenter
        businessType="rectification"
        businessNo={selectedTask.taskNo}
        stage={config.stage}
        draftOnly
        title={config.title}
        description={config.description}
        onDraftChange={setDraftAttachmentsFor(action)}
      />
    );
  }

  function renderSourceReportSection() {
    if (!selectedTask) {
      return null;
    }
    return (
      <SectionBlock title="来源报告信息" description="处理前确认报告提交的标题、问题描述、时间和地点。">
        <SmsFieldGrid>
          <DetailField label="报告标题" value={selectedTask.sourceReportTitle || selectedTask.reportTitle} />
          <DetailField label="报告编号" value={selectedTask.sourceNo} />
          <DetailField label="报告类型" value={getReportTypeLabel(selectedTask.reportType)} />
          <DetailField label="发生时间" value={selectedTask.sourceOccurrenceTime ? formatDateTime(selectedTask.sourceOccurrenceTime) : "-"} />
          <DetailField label="发生地点" value={selectedTask.sourceOccurrenceLocation} />
          <DetailField label="航班号" value={selectedTask.sourceFlightNo} />
          <DetailField label="机号" value={selectedTask.sourceAircraftNo} />
          <DetailField label="货物类型" value={selectedTask.sourceCargoType} />
          <DetailField label="危险品类别" value={selectedTask.sourceDangerousGoodsClass} />
        </SmsFieldGrid>
        <DetailText label="问题描述" value={selectedTask.sourceReportDescription} />
      </SectionBlock>
    );
  }

  function renderRectificationInfoSection() {
    if (!selectedTask) {
      return null;
    }
    return (
      <SectionBlock title="整改信息" description="查看当前整改措施、原因分析、计划和完成情况。">
        <SmsFieldGrid>
          <DetailField label="整改计划完成时间" value={selectedTask.planDueDate ? formatDateTime(selectedTask.planDueDate) : selectedTaskSummary?.dueDate ? formatDateTime(selectedTaskSummary.dueDate) : "-"} />
        </SmsFieldGrid>
        <DetailText label="整改措施" value={selectedTask.measure} />
        <DetailText label="原因分析" value={selectedTask.causeAnalysis} />
        <DetailText label="整改计划" value={selectedTask.planContent} />
        <DetailText label="整改完成情况" value={selectedTask.completionSummary} />
      </SectionBlock>
    );
  }

  function renderTaskDetail() {
    return (
      <>
        {renderDrawerState()}
        {selectedTask ? (
          <>
            <SectionBlock title="基础信息" description="查看当前任务归属、计划信息和整改结果。">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold tracking-tight text-slate-950">{selectedTask.reportTitle || selectedTask.sourceNo || selectedTask.taskNo}</p>
                  <p className="mt-1 text-sm text-slate-500">报告编号：{selectedTask.sourceNo}</p>
                  <p className="mt-1 text-sm text-slate-500">任务编号：{selectedTask.taskNo}</p>
                </div>
                <SmsStatusTag label={getRectificationStatusLabel(selectedTask.status)} tone={getRectificationTone(selectedTask.status)} />
              </div>
              <SmsFieldGrid>
                <DetailField label="报告类型" value={getReportTypeLabel(selectedTask.reportType)} />
                <DetailField label="当前阶段" value={getRectificationStageLabel(selectedTask.currentStage)} />
                <DetailField label="创建时间" value={selectedTaskSummary?.createdAt ? formatDateTime(selectedTaskSummary.createdAt) : "-"} />
                <DetailField label="整改计划完成时间" value={selectedTask.planDueDate ? formatDateTime(selectedTask.planDueDate) : selectedTaskSummary?.dueDate ? formatDateTime(selectedTaskSummary.dueDate) : "-"} />
                <DetailField label="系统接口人" value={formatPersonName(selectedTask.departmentContactName, selectedTask.departmentContactId)} />
                <DetailField label="处室负责人" value={formatPersonName(selectedTask.departmentApproverName, selectedTask.departmentApproverId)} />
                <DetailField label="当前执行人" value={formatPersonName(selectedTask.assigneeName, selectedTask.assigneeId)} />
                <DetailField label="安全系统接口人" value={formatPersonName(selectedTask.safetyContactName, selectedTask.safetyContactId)} />
                <DetailField label="安全审计员" value={formatPersonName(selectedTask.safetyAuditorName, selectedTask.safetyAuditorId)} />
                <DetailField label="安全系统负责人" value={formatPersonName(selectedTask.safetySystemOwnerName, selectedTask.safetySystemOwnerId)} />
                <DetailField label="当前处理人" value={formatPersonName(selectedTask.currentHandlerName, selectedTask.currentHandlerId)} />
                <DetailField label="任务状态" value={getRectificationStatusLabel(selectedTask.status)} />
              </SmsFieldGrid>
            </SectionBlock>

            {renderSourceReportSection()}
            {renderRectificationInfoSection()}

            <SectionBlock title="流程记录" description="每条流程节点统一展示文字批复、处理内容、状态流转和本节点附件。">
              <SmsTimeline
                emptyText="暂无流程记录。"
                items={(selectedTask.flowHistory ?? []).map((item, index) => {
                  const details = [
                    `状态变更：${getRectificationStageLabel(item.fromStatus)} → ${getRectificationStageLabel(item.toStatus)}`,
                    `操作人：${formatPersonName(item.operatorName, item.operatorId)}`,
                    item.comment ? `处理意见：${item.comment}` : "",
                    item.content ? `处理内容：${item.content}` : "",
                    formatFlowPayload(item.payload),
                    formatFlowAttachmentNames(item.attachments),
                  ].filter(Boolean);
                  return {
                    key: `${item.actionNo}-${index}`,
                    title: `${getAttachmentStageLabel(item.actionCode)} / ${getActionResultLabel(item.result)}`,
                    time: formatDateTime(item.createdAt),
                    description: details.join("；"),
                  };
                })}
              />
            </SectionBlock>

            <SectionBlock title="反馈记录" description="兼容展示整改计划、整改结果等原有反馈留痕。">
              <SmsTimeline
                emptyText="暂无反馈记录。"
                items={selectedTask.feedbackHistory.map((item, index) => ({
                  key: `${item.feedbackNo}-${index}`,
                  title: `${getRectificationFeedbackTypeLabel(item.feedbackType)} / ${item.feedbackNo}`,
                  time: formatDateTime(item.submittedAt),
                  description: `状态变更：${getRectificationStageLabel(item.fromStatus)} → ${getRectificationStageLabel(item.toStatus)}；提交人：${formatPersonName(item.submittedByName, item.submittedBy)}；${item.result}${
                    formatFlowAttachmentNames(item.attachments) ? `；${formatFlowAttachmentNames(item.attachments)}` : ""
                  }`,
                }))}
              />
            </SectionBlock>
          </>
        ) : null}
      </>
    );
  }

  function renderActionContent() {
    return (
      <>
        {renderDrawerState()}
        {actionError ? <WorkNotice tone="danger">{actionError}</WorkNotice> : null}
        {actionSuccess ? <WorkNotice tone="success">{actionSuccess}</WorkNotice> : null}

        {selectedTask ? (
          <>
            <SectionBlock title="任务信息" description="处理前确认当前整改任务和所处阶段。">
              <SmsFieldGrid>
                <DetailField label="任务编号" value={selectedTask.taskNo} />
                <DetailField label="报告编号" value={selectedTask.sourceNo} />
                <DetailField label="当前阶段" value={getRectificationStageLabel(selectedTask.currentStage)} />
                <DetailField label="任务状态" value={getRectificationStatusLabel(selectedTask.status)} />
              </SmsFieldGrid>
            </SectionBlock>

            {renderSourceReportSection()}
            {renderRectificationInfoSection()}

            {canAccept ? (
              <SectionBlock title="系统接口人接收" description="判断是否属于本系统责任；不属于则退回信息管理员重新分发。">
                <SmsTextArea label="判断说明" value={acceptComment} onChange={setAcceptComment} testId="rectification-accept-comment" />
                {renderActionAttachment("accept")}
              </SectionBlock>
            ) : null}

            {canInternalAssign ? (
              <SectionBlock title="内部分发" description="明确当前任务执行账号。">
                {usersError ? <WorkNotice tone="warning">{usersError}</WorkNotice> : null}
                <div className="grid gap-4">
                  <SmsSelect
                    label="当前执行人"
                    value={internalAssignForm.assigneeUserId}
                    placeholder="请选择执行账号"
                    testId="rectification-internal-assignee"
                    options={assigneeCandidates.map((user) => ({ label: formatUser(user), value: String(user.userId) }))}
                    onChange={(assigneeUserId) => setInternalAssignForm((prev) => ({ ...prev, assigneeUserId }))}
                  />
                  <SmsTextArea
                    label="分发说明"
                    value={internalAssignForm.comment}
                    testId="rectification-internal-comment"
                    onChange={(comment) => setInternalAssignForm((prev) => ({ ...prev, comment }))}
                  />
                  {renderActionAttachment("internalAssign")}
                </div>
              </SectionBlock>
            ) : null}

            {canSubmitPlan ? (
              <SectionBlock title="提交整改计划" description="先提交整改计划，审批通过后再继续实施整改。">
                <SmsTextArea
                  label="原因分析"
                  value={planForm.causeAnalysis}
                  testId="rectification-cause-analysis"
                  onChange={(causeAnalysis) => setPlanForm((prev) => ({ ...prev, causeAnalysis }))}
                />
                <SmsTextArea
                  label="整改计划"
                  value={planForm.planContent}
                  testId="rectification-plan-content"
                  onChange={(planContent) => setPlanForm((prev) => ({ ...prev, planContent }))}
                />
                <SmsDateTimeInput
                  label="整改计划完成时间"
                  value={planForm.planDueDate}
                  testId="rectification-plan-due-date"
                  onChange={(planDueDate) => setPlanForm((prev) => ({ ...prev, planDueDate }))}
                />
                {renderActionAttachment("plan")}
              </SectionBlock>
            ) : null}

            {canApprovePlan ? (
              <SectionBlock title="计划审批" description="审批通过后，任务进入安全处室负责人审批计划。">
                <SmsTextArea label="审批意见" value={approvalComment} onChange={setApprovalComment} testId="rectification-plan-approval-comment" />
              </SectionBlock>
            ) : null}

            {canApproveSafetyOfficePlan ? (
              <SectionBlock title="安全处室负责人审批计划" description="复核整改计划；通过后责任人进入整改实施，驳回则退回责任人重新提交计划。">
                <SmsTextArea label="审批意见" value={safetyOfficePlanComment} onChange={setSafetyOfficePlanComment} testId="rectification-safety-office-plan-comment" />
              </SectionBlock>
            ) : null}

            {canSubmitResult ? (
              <SectionBlock title="提交整改结果" description="整改实施完成后提交结果并进入完工审批。">
                <SmsTextArea
                  label="整改结果"
                  value={resultForm.result}
                  testId="rectification-result-content"
                  onChange={(result) => setResultForm((prev) => ({ ...prev, result }))}
                />
                {renderActionAttachment("result")}
              </SectionBlock>
            ) : null}

            {canApproveCompletion ? (
              <SectionBlock title="完工审批" description="确认整改结果是否满足进入系统接口人判断的条件。">
                <SmsTextArea label="审批意见" value={completionComment} onChange={setCompletionComment} testId="rectification-completion-comment" />
              </SectionBlock>
            ) : null}

            {canJudgeDepartment ? (
              <SectionBlock title="系统接口人判断" description="判断完工结果是否可进入系统负责人审批；不通过则返回完工审批节点。">
                <SmsTextArea label="判断意见" value={departmentJudgmentComment} onChange={setDepartmentJudgmentComment} testId="rectification-department-judgment-comment" />
                {renderActionAttachment("departmentJudgment")}
              </SectionBlock>
            ) : null}

            {canApproveSystemOwner ? (
              <SectionBlock title="系统负责人审批" description="通过后进入安全系统接口人分发；驳回则退回责任人整改实施。">
                <SmsTextArea label="审批意见" value={systemOwnerComment} onChange={setSystemOwnerComment} testId="rectification-system-owner-comment" />
              </SectionBlock>
            ) : null}

            {canAssignSafetyAuditor ? (
              <SectionBlock title="安全系统接口人分发" description="只负责指派安全审计员，不填写再认证结论。">
                {usersError ? <WorkNotice tone="warning">{usersError}</WorkNotice> : null}
                <div className="grid gap-4">
                  <SmsSelect
                    label="安全审计员"
                    value={safetyAuditorAssignmentForm.auditorUserId}
                    placeholder="请选择安全审计员"
                    testId="rectification-safety-auditor"
                    options={users.map((user) => ({ label: formatUser(user), value: String(user.userId) }))}
                    onChange={(auditorUserId) => setSafetyAuditorAssignmentForm((prev) => ({ ...prev, auditorUserId }))}
                  />
                  <SmsTextArea
                    label="分发说明"
                    value={safetyAuditorAssignmentForm.comment}
                    testId="rectification-safety-auditor-comment"
                    onChange={(comment) => setSafetyAuditorAssignmentForm((prev) => ({ ...prev, comment }))}
                  />
                  {renderActionAttachment("safetyAuditorAssignment")}
                </div>
              </SectionBlock>
            ) : null}

            {canAuditorCertify || canVerify ? (
              <SectionBlock title="安全审计员再认证" description="通过后进入安全处室负责人审批；驳回后回到系统接口人判断。">
                <SmsSelect
                  label="再认证结论"
                  value={verifyPassed ? "pass" : "reject"}
                  testId="rectification-auditor-certification-result"
                  options={[
                    { label: "再认证通过", value: "pass" },
                    { label: "再认证驳回", value: "reject" },
                  ]}
                  onChange={(value) => setVerifyPassed(value === "pass")}
                />
                <SmsTextArea label="再认证意见" value={verifyComment} onChange={setVerifyComment} testId="rectification-auditor-certification-comment" />
                {renderActionAttachment("auditorCertification")}
              </SectionBlock>
            ) : null}

            {canOfficeLeaderFinalApprove ? (
              <SectionBlock title="安全处室负责人审批" description="再认证通过后的安全处室负责人审批；驳回回到安全审计员再认证。">
                <SmsTextArea label="审批意见" value={officeLeaderFinalComment} onChange={setOfficeLeaderFinalComment} testId="rectification-office-final-comment" />
              </SectionBlock>
            ) : null}

            {canSystemOwnerCloseApprove ? (
              <SectionBlock title="安全系统负责人关闭审批" description="通过后关闭归档；驳回回到安全审计员再认证。">
                <SmsTextArea label="关闭审批意见" value={systemOwnerCloseComment} onChange={setSystemOwnerCloseComment} testId="rectification-system-close-comment" />
              </SectionBlock>
            ) : null}

            {shouldShowNoActionHint ? (
              <SectionBlock title="当前说明" description="当前账号可以查看本条任务，但本步骤没有可执行动作。">
                <p className="text-sm leading-6 text-slate-600">如果这是你的待办却没有出现操作入口，请先确认任务是否分派到了正确账号。</p>
              </SectionBlock>
            ) : null}
          </>
        ) : null}
      </>
    );
  }

  const confirmAttachmentConfig = confirmAttachmentAction ? RECTIFICATION_ACTION_ATTACHMENTS[confirmAttachmentAction] : null;
  const confirmAttachmentDrafts = confirmAttachmentAction ? getActionDraftAttachments(confirmAttachmentAction) : [];
  const confirmAttachmentMessage = confirmAttachmentConfig
    ? confirmAttachmentDrafts.length > 0
      ? `动作：${confirmAttachmentConfig.title.replace(/附件$/, "")}。草稿附件 ${confirmAttachmentDrafts.length} 个：${confirmAttachmentDrafts
          .map((item) => item.fileName)
          .join("、")}。提交后附件会进入只读流程附件。`
      : `动作：${confirmAttachmentConfig.title.replace(/附件$/, "")}。草稿附件 0 个。确认提交后，本动作将继续流转。`
    : "";

  return (
    <div className="space-y-4 pb-20 lg:pb-6">
      <SmsPageHeader title={copy.title} description={copy.description} />

      <section className="grid border-y border-slate-200 bg-white md:grid-cols-5">
        {stageItems.map((stage) => (
          <div key={stage.key} className="border-b border-slate-200 px-4 py-3 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium text-slate-500">{stage.title}</p>
              <SmsStatusTag label="当前" tone={stage.tone} />
            </div>
            <p className="mt-1 text-2xl font-semibold text-slate-950">{stage.count}</p>
            <p className="mt-1 text-xs text-slate-500">当前任务数量</p>
          </div>
        ))}
      </section>

      {currentUserError ? <WorkNotice tone="warning">当前用户加载异常：{currentUserError}</WorkNotice> : null}
      {tasksError ? <WorkNotice tone="danger">{tasksError}</WorkNotice> : null}

      <section className="border-y border-slate-200 bg-white">
        <SmsFilterBar
          fields={[
            {
              type: "search",
              key: "keyword",
              label: "关键字",
              value: keyword,
              placeholder: "搜索整改编号、来源、标题或阶段",
              onChange: setKeyword,
            },
            {
              type: "select",
              key: "status",
              label: "任务状态",
              value: statusFilter,
              options: statusOptions,
              onChange: setStatusFilter,
            },
            {
              type: "select",
              key: "sort",
              label: "排序",
              value: `${sortField}:${sortDirection}`,
              options: sortOptions,
              onChange: (value) => {
                const [field, direction] = value.split(":") as ["dueDate" | "createdAt" | "status" | "taskNo", "asc" | "desc"];
                setSortField(field);
                setSortDirection(direction);
              },
            },
          ]}
        />
        <SmsTableToolbar
          selectedCount={hasVisibleSelection ? 1 : 0}
          meta={`共 ${sortedTasks.length} 条整改任务`}
          secondaryActions={[
            {
              key: "refresh",
              label: "刷新",
              loading: tasksLoading,
              onClick: () => void loadTasks(drawerTaskNo || selectedTaskNo),
            },
          ]}
        />
        {tasksLoading ? (
          <WorkNotice>
            <span className="inline-flex items-center gap-2">
              <LoaderCircle className="size-4 animate-spin" />
              正在加载整改任务
            </span>
          </WorkNotice>
        ) : null}
        <SmsDataTable<RectificationTaskRow>
          rowKey={(task) => task.taskNo}
          columns={taskColumns}
          data={taskRows}
          loading={tasksLoading}
          emptyText={getEmptyStateMessage(mode)}
          selectedKey={selectedTaskNo}
          pagination={{
            currentPage,
            pageSize,
            total: sortedTasks.length,
            onPageChange: setCurrentPage,
          }}
          onRowSelect={(task) => setSelectedTaskNo(task.taskNo)}
        />
      </section>

      {mode === "rectification" ? (
        <section className="border-y border-slate-200 bg-white">
          <SmsTableToolbar
            meta={`共 ${issues.length} 条问题`}
            primaryActions={
              permissions.has(SMS_PERMISSIONS.rectificationTaskView)
                ? [{ key: "create-issue", label: "新增问题", variant: "primary", onClick: openCreateIssueDrawer }]
                : []
            }
            secondaryActions={[
              {
                key: "refresh-issues",
                label: "刷新问题清单",
                loading: issuesLoading,
                onClick: () => void loadIssues(),
              },
            ]}
          />
          {issuesError ? <WorkNotice tone="danger">{issuesError}</WorkNotice> : null}
          {issueSuccess ? <WorkNotice tone="success">{issueSuccess}</WorkNotice> : null}
          <SmsDataTable<RectificationIssueRow>
            rowKey={(issue) => issue.issueNo}
            columns={issueColumns}
            data={issueRows}
            loading={issuesLoading}
            emptyText="当前没有问题清单记录。"
            selectedKey={selectedIssueNo}
            onRowSelect={(issue) => setSelectedIssueNo(issue.issueNo)}
          />
        </section>
      ) : null}

      <SmsActionDrawer
        open={drawerMode === "detail"}
        title="整改任务详情"
        description={selectedTaskSummary ? `${selectedTaskSummary.taskNo} / ${selectedTaskSummary.sourceNo}` : undefined}
        width={720}
        submitting={submitting}
        onClose={closeTaskDrawer}
      >
        {renderTaskDetail()}
      </SmsActionDrawer>

      <SmsActionDrawer
        open={drawerMode === "action"}
        title="整改任务处理"
        description={selectedTaskSummary ? `${selectedTaskSummary.taskNo} / ${selectedTaskSummary.sourceNo}` : undefined}
        width={640}
        submitting={submitting}
        onClose={closeTaskDrawer}
        actions={actionDrawerActions}
      >
        {renderActionContent()}
      </SmsActionDrawer>

      <SmsActionDrawer
        open={Boolean(issueDrawerMode)}
        title={issueDrawerMode === "start" ? "发起问题整改" : "新增问题"}
        description={issueDrawerMode === "start" && selectedIssue ? selectedIssue.issueNo : "手工补充问题清单记录"}
        width={620}
        submitting={issueSubmitting}
        onClose={closeIssueDrawer}
        actions={[
          { key: "cancel", label: "取消", disabled: issueSubmitting, onClick: closeIssueDrawer },
          {
            key: "submit",
            label: issueDrawerMode === "start" ? "发起整改" : "保存问题",
            variant: "primary",
            loading: issueSubmitting,
            onClick: () => void submitIssueDrawer(),
          },
        ]}
      >
        <SmsFormSection title="问题信息" description="问题清单汇总各模块整改项，手工问题可在这里补录。">
          <SmsTextInput
            label="问题标题"
            required
            value={issueForm.issueTitle || ""}
            testId="rectification-issue-title"
            disabled={issueDrawerMode === "start"}
            onChange={(issueTitle) => setIssueForm((current) => ({ ...current, issueTitle }))}
          />
          <SmsTextArea
            label="问题描述"
            value={issueForm.issueDescription || ""}
            testId="rectification-issue-description"
            disabled={issueDrawerMode === "start"}
            onChange={(issueDescription) => setIssueForm((current) => ({ ...current, issueDescription }))}
          />
          <SmsFieldGrid>
            <SmsTextInput
              label="来源类型"
              value={issueForm.sourceType || "MANUAL_ISSUE"}
              disabled={issueDrawerMode === "start"}
              onChange={(sourceType) => setIssueForm((current) => ({ ...current, sourceType }))}
            />
            <SmsTextInput
              label="来源编号"
              value={issueForm.sourceNo || ""}
              disabled={issueDrawerMode === "start"}
              onChange={(sourceNo) => setIssueForm((current) => ({ ...current, sourceNo }))}
            />
          </SmsFieldGrid>
        </SmsFormSection>
        {issueDrawerMode === "start" ? (
          <SmsFormSection title="整改流程责任人" description="选择既有整改流程的系统接口人和处室负责人，不新增流程节点。">
            <SmsFieldGrid>
              <SmsSelect
                label="系统接口人"
                required
                value={issueForm.systemContactUsername || ""}
                loading={issueUsersLoading}
                placeholder="请选择系统接口人"
                testId="rectification-issue-system-contact"
                options={systemContactOptions}
                onChange={(systemContactUsername) => setIssueForm((current) => ({ ...current, systemContactUsername }))}
              />
              <SmsSelect
                label="处室负责人"
                required
                value={issueForm.officeLeaderUsername || ""}
                loading={issueUsersLoading}
                placeholder="请选择处室负责人"
                testId="rectification-issue-office-leader"
                options={officeLeaderOptions}
                onChange={(officeLeaderUsername) => setIssueForm((current) => ({ ...current, officeLeaderUsername }))}
              />
            </SmsFieldGrid>
          </SmsFormSection>
        ) : null}
      </SmsActionDrawer>

      <SmsConfirmModal
        open={Boolean(confirmAttachmentAction)}
        title={confirmAttachmentConfig?.confirmTitle ?? "确认提交"}
        message={confirmAttachmentMessage}
        confirmText="确认提交"
        loading={submitting}
        onConfirm={() => void submitConfirmedAttachmentAction()}
        onCancel={cancelAttachmentConfirmation}
      />
    </div>
  );
}

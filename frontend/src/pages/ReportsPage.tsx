import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { AttachmentCenter } from "@/components/AttachmentCenter";
import { WorkNotice } from "@/components/sms/work-surface";
import {
  SmsActionDrawer,
  SmsButton,
  SmsCheckbox,
  SmsConfirmModal,
  SmsDataTable,
  SmsDetailSection,
  SmsFieldGrid,
  SmsFilterBar,
  SmsSelect,
  SmsStatusTag,
  SmsTableToolbar,
  SmsTextArea,
  SmsTextInput,
  SmsTimeline,
  type SmsDrawerAction,
  type SmsFilterField,
  type SmsStatusTone,
  type SmsTableColumn,
} from "@/components/sms";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { smsApi } from "@/lib/sms-api";
import {
  formatDateTime,
  getActionResultLabel,
  getReportStageLabel,
  getReportStatusLabel,
  getReportTypeLabel,
  getStatusBadgeVariant,
  getSubmitChannelLabel,
  getWorkflowActionLabel,
} from "@/lib/sms-display";
import type { AssignReportPayload, AttachmentFileSummary, CurrentUser, MandatoryReportForm, OrganizationNode, ReportDetail, ReportListItem, UserOption } from "@/lib/sms-types";
import { isReportActionableForCurrentUser, resolveReportRoleHint } from "@/lib/workflow-todos";

interface ReportsPageProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
}

type ReportTableRow = ReportListItem & { id: string };

type ReportDrawerMode = "detail" | "action" | null;

type ReviewFlowState = {
  startMandatoryReport: boolean;
  startRiskAssessment: boolean;
  startEventInvestigation: boolean;
};

type MandatoryCompletionForm = Pick<
  MandatoryReportForm,
  | "aircraftTypeSeries"
  | "registration"
  | "operator"
  | "dateOfOccurrence"
  | "fromAirport"
  | "toAirport"
  | "occurrenceDescription"
  | "reportKind"
  | "investigationStatus"
  | "reporterName"
  | "reporterPosition"
  | "employerName"
  | "reportDate"
> & {
  flightPhasesText: string;
  natureOfFlightText: string;
};

const EMPTY_REVIEW_FLOW: ReviewFlowState = {
  startMandatoryReport: false,
  startRiskAssessment: false,
  startEventInvestigation: false,
};

const EMPTY_MANDATORY_COMPLETION_FORM: MandatoryCompletionForm = {
  aircraftTypeSeries: "",
  registration: "",
  operator: "",
  dateOfOccurrence: "",
  fromAirport: "",
  toAirport: "",
  flightPhasesText: "",
  natureOfFlightText: "",
  occurrenceDescription: "",
  reportKind: "初始报告",
  investigationStatus: "调查中",
  reporterName: "",
  reporterPosition: "",
  employerName: "",
  reportDate: "",
};

function getReportStatusTone(status: string): SmsStatusTone {
  const variant = getStatusBadgeVariant(status);
  if (variant === "warning" || variant === "success" || variant === "danger") {
    return variant;
  }
  return "default";
}

function flattenOrganizations(nodes: OrganizationNode[]): Array<{ orgCode: string; orgName: string; unitType?: string }> {
  return nodes.flatMap((node) => [{ orgCode: node.orgCode, orgName: node.orgName, unitType: node.unitType }, ...flattenOrganizations(node.children ?? [])]);
}

function joinValues(values?: Array<string | undefined | null>, separator = "、") {
  const joined = (values ?? []).filter((value): value is string => Boolean(value && String(value).trim())).join(separator);
  return joined || "-";
}

function getDraftAttachmentNos(attachments: AttachmentFileSummary[]) {
  return attachments.map((item) => item.attachmentNo).filter((attachmentNo): attachmentNo is string => Boolean(attachmentNo));
}

function hasAnyPermission(permissions: ReadonlySet<SmsPermission>, permissionCodes: string[]) {
  return permissionCodes.some((permission) => permissions.has(permission as SmsPermission));
}

function isCurrentReportHandler(report: Pick<ReportListItem | ReportDetail, "currentAssigneeId"> | null | undefined, currentUser: CurrentUser | null) {
  return Boolean(report && currentUser && String(report.currentAssigneeId ?? "") === String(currentUser.userId));
}

function splitListText(value: string) {
  return value
    .split(/[、,，\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function toMandatoryCompletionPayload(form: MandatoryCompletionForm): Partial<MandatoryReportForm> {
  return {
    aircraftTypeSeries: form.aircraftTypeSeries,
    registration: form.registration,
    operator: form.operator,
    dateOfOccurrence: form.dateOfOccurrence,
    fromAirport: form.fromAirport,
    toAirport: form.toAirport,
    flightPhases: splitListText(form.flightPhasesText),
    natureOfFlight: splitListText(form.natureOfFlightText),
    occurrenceDescription: form.occurrenceDescription,
    reportKind: form.reportKind,
    investigationStatus: form.investigationStatus,
    reporterName: form.reporterName,
    reporterPosition: form.reporterPosition,
    employerName: form.employerName,
    reportDate: form.reportDate,
  };
}

function toDateSortValue(value?: string | null) {
  if (!value) {
    return 0;
  }
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

const REPORT_STATUS_SORT_PRIORITY: Record<string, number> = {
  SUBMITTED: 10,
  MANDATORY_FORM_PENDING: 15,
  UNDER_REVIEW: 20,
  DEPT_ASSIGNED: 30,
  ASSIGNED: 30,
  INTERNAL_DISPATCHED: 40,
  PLAN_PENDING_APPROVAL: 50,
  PENDING_SAFETY_OFFICE_PLAN_APPROVAL: 55,
  IMPLEMENTING: 60,
  RECTIFYING: 60,
  COMPLETION_PENDING_APPROVAL: 70,
  PENDING_DEPARTMENT_JUDGMENT: 74,
  PENDING_DEPARTMENT_OWNER_APPROVAL: 76,
  PENDING_SAFETY_AUDITOR_ASSIGNMENT: 78,
  PENDING_SAFETY_AUDITOR_CERTIFICATION: 80,
  PENDING_OFFICE_LEADER_FINAL_APPROVAL: 82,
  PENDING_SYSTEM_OWNER_CLOSE_APPROVAL: 84,
  PENDING_VERIFICATION: 86,
  CLOSED: 90,
  VOIDED: 100,
};

function isReportRelatedToCurrentUser(report: ReportListItem, currentUser: CurrentUser | null) {
  if (!currentUser) {
    return false;
  }
  const currentUserId = String(currentUser.userId);
  return [report.currentAssigneeId, report.departmentContactId, report.departmentApproverId].some((value) => String(value) === currentUserId);
}

function getReportActionHint(report: ReportListItem, currentUser: CurrentUser | null, permissions: ReadonlySet<SmsPermission>) {
  const roleHint = resolveReportRoleHint(report, currentUser, permissions);
  if (roleHint === "信息管理员待初审") {
    return "待我初审";
  }
  if (roleHint === "信息管理员待分派责任部门") {
    return "待我分派";
  }
  if (roleHint === "系统接口人待接收") {
    return "待系统接口人接收";
  }
  if (roleHint === "系统接口人待查看处理进度") {
    return "待查看系统处理进度";
  }
  return "";
}

function compareReportByStatus(left: ReportListItem, right: ReportListItem) {
  const leftPriority = REPORT_STATUS_SORT_PRIORITY[left.status] ?? Number.MAX_SAFE_INTEGER;
  const rightPriority = REPORT_STATUS_SORT_PRIORITY[right.status] ?? Number.MAX_SAFE_INTEGER;
  if (leftPriority !== rightPriority) {
    return leftPriority - rightPriority;
  }

  const createdAtCompared = toDateSortValue(right.createdAt) - toDateSortValue(left.createdAt);
  if (createdAtCompared !== 0) {
    return createdAtCompared;
  }

  return right.reportNo.localeCompare(left.reportNo, "zh-CN", { numeric: true, sensitivity: "base" });
}

function compareReportListItem(
  left: ReportListItem,
  right: ReportListItem,
  sortField: "actionable" | "createdAt" | "status" | "reportNo",
  currentUser: CurrentUser | null,
  permissions: ReadonlySet<SmsPermission>,
) {
  if (sortField === "actionable") {
    const leftPriority = isReportActionableForCurrentUser(left, currentUser, permissions) ? 0 : 1;
    const rightPriority = isReportActionableForCurrentUser(right, currentUser, permissions) ? 0 : 1;
    if (leftPriority !== rightPriority) {
      return leftPriority - rightPriority;
    }

    const leftRelated = isReportRelatedToCurrentUser(left, currentUser) ? 0 : 1;
    const rightRelated = isReportRelatedToCurrentUser(right, currentUser) ? 0 : 1;
    if (leftRelated !== rightRelated) {
      return leftRelated - rightRelated;
    }
    return compareReportByStatus(left, right);
  }

  if (sortField === "createdAt") {
    const compared = toDateSortValue(left.createdAt) - toDateSortValue(right.createdAt);
    if (compared !== 0) {
      return compared;
    }
    return left.reportNo.localeCompare(right.reportNo, "zh-CN", { numeric: true, sensitivity: "base" });
  }

  if (sortField === "reportNo") {
    return left.reportNo.localeCompare(right.reportNo, "zh-CN", { numeric: true, sensitivity: "base" });
  }

  return compareReportByStatus(left, right);
}

function resolveUserLabel(users: UserOption[], userId: string | number, organizationNameMap: Map<string, string>) {
  const normalizedUserId = String(userId ?? "");
  if (!normalizedUserId) {
    return "-";
  }
  const matched = users.find((user) => String(user.userId) === normalizedUserId);
  if (!matched) {
    return "-";
  }
  const orgName = organizationNameMap.get(matched.orgCode) ?? matched.orgCode;
  return `${matched.displayName} / ${matched.username}${orgName ? ` / ${orgName}` : ""}`;
}

function resolvePersonLabel(users: UserOption[], displayName: string | undefined, userId: string | number | null | undefined, organizationNameMap: Map<string, string>) {
  if (displayName && displayName.trim()) {
    return displayName.trim();
  }
  return resolveUserLabel(users, userId ?? "", organizationNameMap);
}

function readMandatoryMeta(report: ReportDetail | null): MandatoryReportForm | null {
  if (!report || report.type !== "MANDATORY") {
    return null;
  }
  return (report.reportMeta?.mandatoryForm as MandatoryReportForm | undefined) ?? null;
}

function DetailField({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-medium text-slate-900">{value && String(value).trim() ? value : "-"}</p>
    </div>
  );
}

function SectionBlock({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <SmsDetailSection title={title} description={description} className="space-y-4">
      {children}
    </SmsDetailSection>
  );
}

function MandatorySection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-3 rounded-[1.25rem] border border-slate-200 bg-slate-50/80 p-4">
      <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
      {children}
    </div>
  );
}

function MandatoryReportDetail({ form }: { form: MandatoryReportForm }) {
  return (
    <section className="space-y-4 rounded-[2rem] border border-slate-200 bg-white/92 p-5 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
      <div>
        <h3 className="text-lg font-semibold tracking-tight text-slate-950">强制报告模板回显</h3>
        <p className="mt-1 text-sm leading-6 text-slate-600">按 AACM 第 1 页模板分组展示本条强制报告的结构化内容。</p>
      </div>

      <MandatorySection title="1. 受理信息">
        <div className="grid gap-3 sm:grid-cols-2">
          <DetailField label="收件日期" value={form.dateReceived} />
          <DetailField label="事件编号" value={form.occurrenceNo} />
        </div>
      </MandatorySection>

      <MandatorySection title="2. 航空器信息">
        <div className="grid gap-3 sm:grid-cols-2">
          <DetailField label="机型及系列" value={form.aircraftTypeSeries} />
          <DetailField label="注册号" value={form.registration} />
          <DetailField label="运营人" value={form.operator} />
          <DetailField label="事件日期" value={form.dateOfOccurrence} />
        </div>
      </MandatorySection>

      <MandatorySection title="3. 飞行与气象信息">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <DetailField label="起点" value={form.fromAirport} />
          <DetailField label="终点" value={form.toAirport} />
          <DetailField label="位置" value={form.position} />
          <DetailField label="风" value={form.wind} />
          <DetailField label="IAS" value={form.ias} />
          <DetailField label="高度(ft)" value={form.heightFt} />
          <DetailField label="OAT(℃)" value={form.oatCelsius} />
          <DetailField label="能见度" value={form.visibility} />
          <DetailField label="使用跑道" value={form.runwayUsed} />
          <DetailField label="跑道状态" value={joinValues(form.runwaySurfaceConditions)} />
          <DetailField label="ETOPS" value={form.etops} />
          <DetailField label="RVSM" value={form.rvsm} />
          <DetailField label="降水类型" value={joinValues(form.precipitation?.types)} />
          <DetailField label="降水强度" value={form.precipitation?.intensity} />
          <DetailField label="云高(ft)" value={form.cloud?.heightFt} />
          <DetailField label="云量(8ths)" value={form.cloud?.amountEighths} />
          <DetailField label="积冰" value={form.icing} />
          <DetailField label="颠簸" value={form.turbulence} />
        </div>
      </MandatorySection>

      <MandatorySection title="4. 飞行阶段与飞行性质">
        <div className="grid gap-3 sm:grid-cols-2">
          <DetailField label="飞行阶段" value={joinValues(form.flightPhases)} />
          <DetailField label="飞行性质" value={joinValues(form.natureOfFlight)} />
        </div>
      </MandatorySection>

      <MandatorySection title="5. 事件类型">
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <DetailField label="空管相关" value={joinValues(form.occurrenceType?.atcRelated)} />
            <DetailField label="机场与设施相关" value={joinValues(form.occurrenceType?.aerodromeRelated)} />
            <DetailField label="运行与适航相关" value={joinValues(form.occurrenceType?.flightOpsRelated)} />
          </div>
          <div>
            <p className="text-sm text-slate-500">其他说明</p>
            <p className="mt-1 text-sm text-slate-800">{form.occurrenceType?.otherText?.trim() || "-"}</p>
          </div>
        </div>
      </MandatorySection>

      <MandatorySection title="6. 事件说明">
        <div>
          <p className="text-sm text-slate-500">事件描述</p>
          <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-800">{form.occurrenceDescription?.trim() || "-"}</p>
        </div>
      </MandatorySection>

      <MandatorySection title="7. 维修工程信息">
        <div className="space-y-3">
          <div>
            <p className="text-sm text-slate-500">维修工程详情</p>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-800">{form.maintenanceEngineeringDetails?.trim() || "-"}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <DetailField label="发动机型号/系列" value={form.engineTypeSeries} />
            <DetailField label="部件/组件" value={form.componentPart} />
            <DetailField label="制造商" value={form.manufacturer} />
            <DetailField label="件号" value={form.partNo} />
            <DetailField label="序列号" value={form.serialNo} />
            <DetailField label="手册引用" value={form.manualRef} />
            <DetailField label="大修/修理机构" value={form.componentOhRepairOrg} />
          </div>
        </div>
      </MandatorySection>

      <MandatorySection title="8. 利用率与签署信息">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <DetailField label="航空器小时数" value={form.aircraftUtilisation?.hours} />
          <DetailField label="航空器循环数" value={form.aircraftUtilisation?.cycles} />
          <DetailField label="航空器起落数" value={form.aircraftUtilisation?.landings} />
          <DetailField label="航空器总计" value={form.aircraftUtilisation?.total} />
          <DetailField label="部件小时数" value={form.engineComponentUtilisation?.hours} />
          <DetailField label="部件循环数" value={form.engineComponentUtilisation?.cycles} />
          <DetailField label="部件起落数" value={form.engineComponentUtilisation?.landings} />
          <DetailField label="部件总计" value={form.engineComponentUtilisation?.total} />
          <DetailField label="自大修后" value={form.engineComponentUtilisation?.sinceOhRepair} />
          <DetailField label="自检查后" value={form.engineComponentUtilisation?.sinceInspection} />
          <DetailField label="报告类型" value={form.reportKind} />
          <DetailField label="调查状态" value={form.investigationStatus} />
          <DetailField label="飞行数据记录" value={form.flightDataRecordHeld} />
          <DetailField label="已通知制造商" value={form.manufacturerAdvised} />
          <DetailField label="进一步行动单位" value={form.furtherActionRequiredBy} />
          <DetailField label="部门/传真" value={form.divisionFax} />
          <DetailField label="姓名" value={form.reporterName} />
          <DetailField label="职务" value={form.reporterPosition} />
          <DetailField label="雇主名称" value={form.employerName} />
          <DetailField label="签名" value={form.signature} />
          <DetailField label="日期" value={form.reportDate} />
        </div>
      </MandatorySection>
    </section>
  );
}

export function ReportsPage({ currentUser, currentUserError, permissions }: ReportsPageProps) {
  const pageSize = 8;
  const defaultReportScope =
    hasAnyPermission(permissions, [
      SMS_PERMISSIONS.reportCenterReview,
      SMS_PERMISSIONS.reportCenterReviewInitial,
      SMS_PERMISSIONS.reportCenterAssignDepartment,
      SMS_PERMISSIONS.reportCenterAssignResponsibility,
    ])
      ? "all"
      : "related";
  const [reports, setReports] = useState<ReportListItem[]>([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsError, setReportsError] = useState("");
  const [searchValue, setSearchValue] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [reportScope, setReportScope] = useState<"related" | "all">(defaultReportScope);
  const [sortField, setSortField] = useState<"actionable" | "createdAt" | "status" | "reportNo">("actionable");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedReportNo, setSelectedReportNo] = useState("");
  const [drawerMode, setDrawerMode] = useState<ReportDrawerMode>(null);
  const detailOpen = drawerMode === "detail";
  const actionOpen = drawerMode === "action";
  const [selectedReport, setSelectedReport] = useState<ReportDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [pendingReviewDecision, setPendingReviewDecision] = useState<"APPROVE" | "REJECT" | null>(null);
  const [reviewError, setReviewError] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState("");
  const [reviewFlow, setReviewFlow] = useState<ReviewFlowState>(EMPTY_REVIEW_FLOW);
  const [reviewDraftAttachments, setReviewDraftAttachments] = useState<AttachmentFileSummary[]>([]);
  const [assignmentForm, setAssignmentForm] = useState<AssignReportPayload>({
    assignedOrgCode: "",
    departmentContactUserId: "",
    comment: "",
  });
  const [assignSubmitting, setAssignSubmitting] = useState(false);
  const [assignError, setAssignError] = useState("");
  const [assignSuccess, setAssignSuccess] = useState("");
  const [assignDraftAttachments, setAssignDraftAttachments] = useState<AttachmentFileSummary[]>([]);
  const [pendingAssignConfirm, setPendingAssignConfirm] = useState(false);
  const [mandatoryForm, setMandatoryForm] = useState<MandatoryCompletionForm>(EMPTY_MANDATORY_COMPLETION_FORM);
  const [mandatoryComment, setMandatoryComment] = useState("");
  const [mandatorySubmitting, setMandatorySubmitting] = useState(false);
  const [mandatoryError, setMandatoryError] = useState("");
  const [mandatorySuccess, setMandatorySuccess] = useState("");
  const [mandatoryDraftAttachments, setMandatoryDraftAttachments] = useState<AttachmentFileSummary[]>([]);
  const [pendingMandatoryConfirm, setPendingMandatoryConfirm] = useState(false);
  const [organizations, setOrganizations] = useState<OrganizationNode[]>([]);
  const [organizationError, setOrganizationError] = useState("");
  const [users, setUsers] = useState<UserOption[]>([]);
  const [usersError, setUsersError] = useState("");
  const [usersLoading, setUsersLoading] = useState(false);

  const flattenedOrganizations = useMemo(() => flattenOrganizations(organizations), [organizations]);
  const officeOrganizations = useMemo(
    () => {
      const offices = flattenedOrganizations.filter((organization) => organization.unitType === "OFFICE");
      return offices.length > 0 ? offices : flattenedOrganizations;
    },
    [flattenedOrganizations],
  );
  const organizationNameMap = useMemo(
    () => new Map(flattenedOrganizations.map((organization) => [organization.orgCode, organization.orgName])),
    [flattenedOrganizations],
  );
  const mandatoryMeta = useMemo(() => readMandatoryMeta(selectedReport), [selectedReport]);
  const selectedReportSummary = useMemo(
    () => reports.find((item) => item.reportNo === selectedReport?.reportNo) ?? null,
    [reports, selectedReport?.reportNo],
  );

  const departmentContactCandidates = useMemo(
    () =>
      users.filter(
        (user) =>
          user.status !== "DISABLED" &&
          user.orgCode === assignmentForm.assignedOrgCode &&
          (user.roles ?? []).includes("DEPARTMENT_CONTACT"),
      ),
    [assignmentForm.assignedOrgCode, users],
  );

  const filteredReports = useMemo(() => {
    const keyword = searchValue.trim().toLowerCase();
    return reports.filter((report) => {
      const matchesScope = reportScope === "all" || isReportRelatedToCurrentUser(report, currentUser);
      const matchesKeyword =
        !keyword ||
        [report.reportNo, report.title, report.type, report.source, report.currentStage]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(keyword));
      const matchesStatus = statusFilter === "ALL" || report.status === statusFilter;
      return matchesScope && matchesKeyword && matchesStatus;
    });
  }, [currentUser, reportScope, reports, searchValue, statusFilter]);

  const sortedReports = useMemo(() => {
    const data = [...filteredReports];
    data.sort((left, right) => {
      const compared = compareReportListItem(left, right, sortField, currentUser, permissions);
      return sortDirection === "asc" ? compared : -compared;
    });
    return data;
  }, [currentUser, filteredReports, permissions, sortDirection, sortField]);

  const tableReports = useMemo<ReportTableRow[]>(() => sortedReports.map((report) => ({ ...report, id: report.reportNo })), [sortedReports]);
  const totalPages = Math.max(1, Math.ceil(sortedReports.length / pageSize));

  const canReview =
    hasAnyPermission(permissions, [SMS_PERMISSIONS.reportCenterReview, SMS_PERMISSIONS.reportCenterReviewInitial]) &&
    isCurrentReportHandler(selectedReport, currentUser) &&
    selectedReport?.allowedTransitions.includes("REVIEW_APPROVE") &&
    selectedReport?.allowedTransitions.includes("REVIEW_REJECT");
  const canAssign =
    hasAnyPermission(permissions, [SMS_PERMISSIONS.reportCenterAssignDepartment, SMS_PERMISSIONS.reportCenterAssignResponsibility]) &&
    isCurrentReportHandler(selectedReport, currentUser) &&
    (selectedReport?.allowedTransitions.includes("ASSIGN_TO_DEPT") || selectedReport?.allowedTransitions.includes("ASSIGN"));
  const canCompleteMandatoryForm =
    hasAnyPermission(permissions, [SMS_PERMISSIONS.reportCenterCompleteMandatoryForm]) &&
    isCurrentReportHandler(selectedReport, currentUser) &&
    selectedReport?.type === "MANDATORY" &&
    selectedReport?.status === "MANDATORY_FORM_PENDING" &&
    (selectedReport.allowedTransitions.includes("COMPLETE_MANDATORY_FORM") || selectedReport.status === "MANDATORY_FORM_PENDING");

  function canHandleReportRow(report: ReportListItem) {
    if (!isCurrentReportHandler(report, currentUser)) {
      return false;
    }
    if (report.status === "SUBMITTED") {
      return hasAnyPermission(permissions, [SMS_PERMISSIONS.reportCenterReview, SMS_PERMISSIONS.reportCenterReviewInitial]);
    }
    if (report.status === "UNDER_REVIEW") {
      return hasAnyPermission(permissions, [SMS_PERMISSIONS.reportCenterAssignDepartment, SMS_PERMISSIONS.reportCenterAssignResponsibility]);
    }
    if (report.status === "MANDATORY_FORM_PENDING" && report.type === "MANDATORY") {
      return hasAnyPermission(permissions, [SMS_PERMISSIONS.reportCenterCompleteMandatoryForm]);
    }
    return false;
  }

  const reportStatusOptions = useMemo(
    () => [
      { label: "全部状态", value: "ALL" },
      ...Array.from(new Set(reports.map((report) => report.status))).map((status) => ({
        label: getReportStatusLabel(status),
        value: status,
      })),
    ],
    [reports],
  );

  const reportFilterFields = useMemo<SmsFilterField[]>(
    () => [
      {
        type: "search",
        key: "keyword",
        label: "关键字",
        value: searchValue,
        placeholder: "搜索报告编号、标题、类型、来源或阶段",
        onChange: setSearchValue,
      },
      {
        type: "select",
        key: "scope",
        label: "范围",
        value: reportScope,
        options: [
          { label: "与我相关", value: "related" },
          { label: "全部报告", value: "all" },
        ],
        onChange: (value) => setReportScope(value === "all" ? "all" : "related"),
      },
      {
        type: "select",
        key: "status",
        label: "状态",
        value: statusFilter,
        options: reportStatusOptions,
        onChange: setStatusFilter,
      },
      {
        type: "select",
        key: "sort",
        label: "排序",
        value: `${sortField}:${sortDirection}`,
        options: [
          { label: "待我处理优先", value: "actionable:asc" },
          { label: "状态优先", value: "status:asc" },
          { label: "状态倒序", value: "status:desc" },
          { label: "最新创建", value: "createdAt:desc" },
          { label: "最早创建", value: "createdAt:asc" },
          { label: "编号升序", value: "reportNo:asc" },
          { label: "编号降序", value: "reportNo:desc" },
        ],
        onChange: (value) => {
          const [field, direction] = value.split(":") as ["actionable" | "createdAt" | "status" | "reportNo", "asc" | "desc"];
          setSortField(field);
          setSortDirection(direction);
        },
      },
    ],
    [reportScope, reportStatusOptions, searchValue, sortDirection, sortField, statusFilter],
  );

  const reportColumns = useMemo<SmsTableColumn<ReportTableRow>[]>(
    () => [
      {
        key: "reportNo",
        title: "报告编号",
        width: 160,
        render: (report) => <span className="font-medium text-slate-950">{report.reportNo}</span>,
      },
      {
        key: "title",
        title: "标题",
        render: (report) => {
          const actionHint = getReportActionHint(report, currentUser, permissions);
          return (
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-slate-950">{report.title}</span>
                {actionHint ? <SmsStatusTag label={actionHint} tone="warning" /> : null}
              </div>
              <div className="text-xs text-slate-500">{getReportTypeLabel(report.type)}</div>
            </div>
          );
        },
      },
      {
        key: "createdAt",
        title: "创建时间",
        width: 180,
        render: (report) => <span className="text-slate-600">{formatDateTime(report.createdAt)}</span>,
      },
      {
        key: "latestPlanDueDate",
        title: "整改计划完成时间",
        width: 180,
        render: (report) => <span className="text-slate-600">{report.latestPlanDueDate ? formatDateTime(report.latestPlanDueDate) : "-"}</span>,
      },
      {
        key: "status",
        title: "状态",
        width: 140,
        render: (report) => <SmsStatusTag label={getReportStatusLabel(report.status)} tone={getReportStatusTone(report.status)} />,
      },
      {
        key: "currentStage",
        title: "当前阶段",
        width: 180,
        render: (report) => <span className="text-slate-600">{getReportStageLabel(report.currentStage)}</span>,
      },
      {
        key: "actions",
        title: "操作",
        width: 150,
        align: "right",
        render: (report) => (
          <div className="flex justify-end gap-2">
            <SmsButton data-testid="reports-view-button" size="small" theme="light" type="tertiary" onClick={() => openReportDetail(report.reportNo)}>
              查看
            </SmsButton>
            {canHandleReportRow(report) ? (
              <SmsButton data-testid="reports-handle-button" size="small" theme="solid" type="primary" onClick={() => openReportAction(report.reportNo)}>
                处理
              </SmsButton>
            ) : null}
          </div>
        ),
      },
    ],
    [currentUser, permissions],
  );

  const drawerActions = useMemo<SmsDrawerAction[]>(() => {
    const actions: SmsDrawerAction[] = [];
    if (canReview) {
      actions.push(
        {
          key: "review-approve",
          label: "初审通过",
          variant: "primary",
          disabled: reviewSubmitting || !currentUser,
          loading: reviewSubmitting,
          onClick: () => setPendingReviewDecision("APPROVE"),
        },
        {
          key: "review-reject",
          label: "驳回报告",
          variant: "secondary",
          disabled: reviewSubmitting || !currentUser,
          loading: reviewSubmitting,
          onClick: () => setPendingReviewDecision("REJECT"),
        },
      );
    }
    if (canAssign) {
      actions.push({
        key: "assign-department",
        label: "分派责任处室",
        variant: "primary",
        disabled: assignSubmitting || !currentUser || !assignmentForm.assignedOrgCode || !assignmentForm.departmentContactUserId,
        loading: assignSubmitting,
        onClick: () => setPendingAssignConfirm(true),
      });
    }
    if (canCompleteMandatoryForm) {
      actions.push({
        key: "complete-mandatory-form",
        label: "提交强制报告表单",
        variant: "primary",
        disabled: mandatorySubmitting || !currentUser,
        loading: mandatorySubmitting,
        onClick: () => setPendingMandatoryConfirm(true),
      });
    }
    return actions;
  }, [
    assignmentForm.assignedOrgCode,
    assignmentForm.departmentContactUserId,
    assignSubmitting,
    canAssign,
    canCompleteMandatoryForm,
    canReview,
    currentUser,
    mandatorySubmitting,
    reviewSubmitting,
  ]);

  const timelineItems = useMemo(
    () =>
      (selectedReport?.timeline ?? []).map((item, index) => ({
        key: `${item.actionCode}-${item.createdAt}-${index}`,
        title: getWorkflowActionLabel(item.actionCode),
        time: formatDateTime(item.createdAt),
        description: [
          `状态变更：${getReportStageLabel(item.fromStatus || "-")} → ${getReportStageLabel(item.toStatus || "-")}`,
          `处理结果：${getActionResultLabel(item.actionResult)}`,
          `操作人：${resolvePersonLabel(users, item.operatorName, item.operatorId, organizationNameMap)}`,
          `目标处理人：${resolvePersonLabel(users, item.targetUserName, item.targetUserId, organizationNameMap)}`,
          item.comment ? `处理意见：${item.comment}` : "",
          item.attachments?.length ? `附件：${item.attachments.length} 个` : "",
        ]
          .filter(Boolean)
          .join("\n"),
      })),
    [organizationNameMap, selectedReport?.timeline, users],
  );

  async function loadReports(preferredReportNo?: string) {
    setReportsLoading(true);
    try {
      const data = await smsApi.listReports();
      setReports(data);
      setReportsError("");
      setSelectedReportNo(preferredReportNo ?? selectedReportNo ?? data[0]?.reportNo ?? "");
    } catch (error) {
      setReports([]);
      setSelectedReportNo("");
      setReportsError(error instanceof Error ? error.message : "报告列表加载失败");
    } finally {
      setReportsLoading(false);
    }
  }

  async function loadReportDetail(reportNo: string) {
    if (!reportNo) {
      setSelectedReport(null);
      setDetailError("");
      return;
    }

    setDetailLoading(true);
    try {
      const detail = await smsApi.getReportDetail(reportNo);
      setSelectedReport(detail);
      setDetailError("");
      setReviewError("");
      setReviewSuccess("");
      setReviewFlow(EMPTY_REVIEW_FLOW);
      setReviewDraftAttachments([]);
      setAssignError("");
      setAssignSuccess("");
      setAssignDraftAttachments([]);
      setMandatoryError("");
      setMandatorySuccess("");
      setMandatoryDraftAttachments([]);
      setMandatoryComment("");
      setMandatoryForm(EMPTY_MANDATORY_COMPLETION_FORM);
    } catch (error) {
      setSelectedReport(null);
      setDetailError(error instanceof Error ? error.message : "报告详情加载失败");
    } finally {
      setDetailLoading(false);
    }
  }

  async function loadOrganizations() {
    try {
      const data = await smsApi.listOrganizations();
      setOrganizations(data);
      setOrganizationError("");
    } catch (error) {
      setOrganizationError(error instanceof Error ? error.message : "组织树加载失败");
    }
  }

  async function loadUsers() {
    setUsersLoading(true);
    try {
      const data = await smsApi.listUsers();
      setUsers(data);
      setUsersError("");
    } catch (error) {
      setUsers([]);
      setUsersError(error instanceof Error ? error.message : "用户列表加载失败");
    } finally {
      setUsersLoading(false);
    }
  }

  async function refreshAfterAction(reportNo: string) {
    await loadReports(reportNo);
    await loadReportDetail(reportNo);
  }

  useEffect(() => {
    void loadReports();
  }, []);

  useEffect(() => {
    if (selectedReportNo) {
      void loadReportDetail(selectedReportNo);
    } else {
      setSelectedReport(null);
    }
  }, [selectedReportNo]);

  useEffect(() => {
    setCurrentPage(1);
  }, [reportScope, searchValue, statusFilter, sortField, sortDirection]);

  useEffect(() => {
    setReportScope(defaultReportScope);
  }, [defaultReportScope]);

  useEffect(() => {
    if (!actionOpen || !canAssign) {
      setOrganizationError("");
      setUsersError("");
      setUsersLoading(false);
      return;
    }

    if (organizations.length === 0) {
      void loadOrganizations();
    }
    if (users.length === 0 && !usersLoading) {
      void loadUsers();
    }
  }, [actionOpen, canAssign, organizations.length, users.length, usersLoading]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  async function handleReview(decision: "APPROVE" | "REJECT") {
    if (!selectedReport || !currentUser) {
      setReviewError(currentUser ? "请先选择一条报告。" : "当前用户信息尚未加载完成。");
      return;
    }
    if (decision === "REJECT" && !reviewComment.trim()) {
      setReviewError("无效关闭必须填写原因。");
      return;
    }

    setReviewSubmitting(true);
    setReviewError("");
    setReviewSuccess("");
    try {
      await smsApi.reviewReport(selectedReport.reportNo, {
        reviewer: String(currentUser.userId),
        decision,
        comment: reviewComment,
        startMandatoryReport: decision === "APPROVE" ? reviewFlow.startMandatoryReport : false,
        startRiskAssessment: decision === "APPROVE" ? reviewFlow.startRiskAssessment : false,
        startEventInvestigation: decision === "APPROVE" ? reviewFlow.startEventInvestigation : false,
        riskAssessment: reviewFlow.startRiskAssessment
          ? {
              description: selectedReport.description,
              departmentCode: "",
              ownerUsername: currentUser.username,
            }
          : undefined,
        eventInvestigation: reviewFlow.startEventInvestigation
          ? {
              eventTitle: selectedReport.title,
              eventLevel: "GENERAL",
              eventCategory: "SAFETY_REPORT",
              description: selectedReport.description,
            }
          : undefined,
        attachmentNos: getDraftAttachmentNos(reviewDraftAttachments),
      });
      setReviewComment("");
      setReviewFlow(EMPTY_REVIEW_FLOW);
      setReviewDraftAttachments([]);
      setReviewSuccess(
        decision === "APPROVE" && Object.values(reviewFlow).some(Boolean)
          ? "初审已完成，已启动下游模块，原自愿报告关闭归档。"
          : decision === "APPROVE"
            ? "初审已通过，请继续分派责任处室。"
            : "报告已驳回并关闭归档。",
      );
      await refreshAfterAction(selectedReport.reportNo);
    } catch (error) {
      setReviewError(error instanceof Error ? error.message : "初审提交失败");
    } finally {
      setReviewSubmitting(false);
    }
  }

  async function handleAssign() {
    if (!selectedReport) {
      setAssignError("请先选择一条报告。");
      return;
    }
    if (!assignmentForm.assignedOrgCode || !assignmentForm.departmentContactUserId) {
      setAssignError("请选择责任处室和系统接口人。");
      return;
    }

    setAssignSubmitting(true);
    setAssignError("");
    setAssignSuccess("");
    try {
      await smsApi.assignReport(selectedReport.reportNo, {
        ...assignmentForm,
        attachmentNos: getDraftAttachmentNos(assignDraftAttachments),
      });
      setAssignDraftAttachments([]);
      setPendingAssignConfirm(false);
      setAssignSuccess("责任处室已分派，任务进入部门接收阶段。");
      await refreshAfterAction(selectedReport.reportNo);
    } catch (error) {
      setAssignError(error instanceof Error ? error.message : "责任处室分派失败");
    } finally {
      setAssignSubmitting(false);
    }
  }

  async function handleCompleteMandatoryForm() {
    if (!selectedReport || !currentUser) {
      setMandatoryError(currentUser ? "请先选择一条强制报告。" : "当前用户信息尚未加载完成。");
      return;
    }
    const payload = toMandatoryCompletionPayload(mandatoryForm);
    const missing = [
      ["机型及系列", payload.aircraftTypeSeries],
      ["注册号", payload.registration],
      ["运营人", payload.operator],
      ["事件日期", payload.dateOfOccurrence],
      ["起点", payload.fromAirport],
      ["终点", payload.toAirport],
      ["飞行阶段", payload.flightPhases?.join("、")],
      ["飞行性质", payload.natureOfFlight?.join("、")],
      ["事件描述", payload.occurrenceDescription],
      ["报告类型", payload.reportKind],
      ["调查状态", payload.investigationStatus],
      ["报告人姓名", payload.reporterName],
      ["报告人职务", payload.reporterPosition],
      ["雇主名称", payload.employerName],
      ["签署日期", payload.reportDate],
    ].find(([, value]) => !String(value ?? "").trim());
    if (missing) {
      setMandatoryError(`请填写${missing[0]}。`);
      return;
    }

    setMandatorySubmitting(true);
    setMandatoryError("");
    setMandatorySuccess("");
    try {
      await smsApi.completeMandatoryReportForm(selectedReport.reportNo, {
        operatorId: String(currentUser.userId),
        mandatoryForm: payload,
        comment: mandatoryComment,
        attachmentNos: getDraftAttachmentNos(mandatoryDraftAttachments),
      });
      setPendingMandatoryConfirm(false);
      setMandatorySuccess("强制报告表单已补齐，报告进入完整强制报告流程。");
      setMandatoryDraftAttachments([]);
      await refreshAfterAction(selectedReport.reportNo);
    } catch (error) {
      setMandatoryError(error instanceof Error ? error.message : "强制报告表单补齐失败");
    } finally {
      setMandatorySubmitting(false);
    }
  }

  function openReportDetail(reportNo: string) {
    setSelectedReportNo(reportNo);
    setDrawerMode("detail");
  }

  function openReportAction(reportNo: string) {
    setSelectedReportNo(reportNo);
    setDrawerMode("action");
  }

  return (
    <div className="space-y-4 pb-20 lg:pb-6">
      <section className="overflow-hidden border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-4 py-4">
          <h1 className="text-xl font-semibold tracking-tight text-slate-950">报告中心</h1>
          <p className="mt-1 text-sm text-slate-500">统一查看报告列表，完成初审、分派责任处室，并跟踪后续处理状态。</p>
        </div>
        <SmsFilterBar fields={reportFilterFields} />
        <SmsTableToolbar
          meta={`共 ${sortedReports.length} 条报告，第 ${currentPage} / ${totalPages} 页`}
          secondaryActions={[
            {
              key: "refresh",
              label: "刷新列表",
              loading: reportsLoading,
              onClick: () => void loadReports(selectedReportNo),
            },
          ]}
        />
        {reportsError ? (
          <div className="px-4 py-3">
            <WorkNotice tone="danger">{reportsError}</WorkNotice>
          </div>
        ) : null}
        <SmsDataTable
          rowKey="id"
          columns={reportColumns}
          data={tableReports}
          loading={reportsLoading}
          emptyText="当前没有可显示的报告"
          selectedKey={selectedReportNo}
          pagination={{
            currentPage,
            pageSize,
            total: sortedReports.length,
            onPageChange: setCurrentPage,
          }}
          onRowSelect={(report) => setSelectedReportNo(report.reportNo)}
        />
      </section>

      <SmsActionDrawer
        open={drawerMode !== null}
        title={drawerMode === "action" ? "报告处理" : selectedReport?.title || "报告详情"}
        description={selectedReport?.reportNo ? `${selectedReport.reportNo} · ${getReportStageLabel(selectedReport.currentStage)}` : "从列表选择一条报告查看详情。"}
        width={760}
        submitting={reviewSubmitting || assignSubmitting || mandatorySubmitting}
        onClose={() => setDrawerMode(null)}
        actions={actionOpen ? drawerActions : []}
      >
          {currentUserError ? <WorkNotice tone="warning">当前用户加载异常：{currentUserError}</WorkNotice> : null}
          {organizationError ? <WorkNotice tone="warning">{organizationError}</WorkNotice> : null}
          {usersError ? <WorkNotice tone="warning">{usersError}</WorkNotice> : null}
          {detailError ? <WorkNotice tone="danger">{detailError}</WorkNotice> : null}

          {!selectedReportNo && !reportsLoading ? <WorkNotice>请先从列表中选择一条报告。</WorkNotice> : null}

          {detailLoading ? (
            <WorkNotice>
              <span className="inline-flex items-center gap-2">
                <LoaderCircle className="size-4 animate-spin" />
                正在同步报告详情
              </span>
            </WorkNotice>
          ) : null}

          {selectedReport ? (
            <>
              <SectionBlock title="基础信息" description="查看报告主数据、当前阶段和责任分派信息。">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold tracking-tight text-slate-950">{selectedReport.title}</p>
                    <p className="mt-1 text-sm text-slate-500">{selectedReport.reportNo}</p>
                  </div>
                  <SmsStatusTag label={getReportStatusLabel(selectedReport.status)} tone={getReportStatusTone(selectedReport.status)} />
                </div>
                <SmsFieldGrid>
                  <DetailField label="报告类型" value={getReportTypeLabel(selectedReport.type)} />
                  <DetailField label="当前阶段" value={getReportStageLabel(selectedReport.currentStage)} />
                  <DetailField label="创建时间" value={selectedReportSummary?.createdAt ? formatDateTime(selectedReportSummary.createdAt) : "-"} />
                  <DetailField label="发生时间" value={selectedReport.occurrenceTime ? formatDateTime(selectedReport.occurrenceTime) : "-"} />
                  <DetailField label="发生地点" value={selectedReport.occurrenceLocation} />
                  <DetailField label="航班号" value={selectedReport.flightNo} />
                  <DetailField label="机号" value={selectedReport.aircraftNo} />
                  <DetailField label="货物类型" value={selectedReport.cargoType} />
                  <DetailField label="危险品类别" value={selectedReport.dangerousGoodsClass} />
                  <DetailField label="提交渠道" value={getSubmitChannelLabel(reports.find((item) => item.reportNo === selectedReport.reportNo)?.source ?? "")} />
                  <DetailField label="整改任务号" value={selectedReport.rectificationTaskNo || "-"} />
                  <DetailField label="整改计划完成时间" value={selectedReport.latestPlanDueDate ? formatDateTime(selectedReport.latestPlanDueDate) : "-"} />
                  <DetailField label="当前处理人" value={resolvePersonLabel(users, selectedReport.currentAssigneeName, selectedReport.currentAssigneeId, organizationNameMap)} />
                  <DetailField label="系统接口人" value={resolvePersonLabel(users, selectedReport.departmentContactName, selectedReport.departmentContactId, organizationNameMap)} />
                  <DetailField label="处室负责人" value={resolvePersonLabel(users, selectedReport.departmentApproverName, selectedReport.departmentApproverId, organizationNameMap)} />
                </SmsFieldGrid>
                <div>
                  <p className="text-sm text-slate-500">报告描述</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-800">{selectedReport.description}</p>
                </div>
                {selectedReport.latestCauseAnalysis || selectedReport.latestPlanSummary ? (
                  <WorkNotice>
                    <p className="font-medium text-slate-900">最新整改处理内容</p>
                    {selectedReport.latestCauseAnalysis ? (
                      <div className="mt-2">
                        <p className="text-xs font-medium text-slate-500">原因分析</p>
                        <p className="mt-1 whitespace-pre-wrap text-slate-600">{selectedReport.latestCauseAnalysis}</p>
                      </div>
                    ) : null}
                    {selectedReport.latestPlanSummary ? (
                      <div className="mt-2">
                        <p className="text-xs font-medium text-slate-500">整改计划</p>
                        <p className="mt-1 whitespace-pre-wrap text-slate-600">{selectedReport.latestPlanSummary}</p>
                      </div>
                    ) : null}
                  </WorkNotice>
                ) : null}
              </SectionBlock>

              {actionOpen && canReview ? (
                <SectionBlock title="初审处理" description="确认报告是否有效。通过后进入分派，驳回后报告结束。">
                  <div className="grid gap-2 rounded border border-slate-200 bg-slate-50 p-3">
                    <SmsCheckbox
                      data-testid="report-review-start-mandatory"
                      checked={reviewFlow.startMandatoryReport}
                      onChange={(event) => setReviewFlow((prev) => ({ ...prev, startMandatoryReport: Boolean(event.target.checked) }))}
                    >
                      启动强制报告
                    </SmsCheckbox>
                    <SmsCheckbox
                      data-testid="report-review-start-risk"
                      checked={reviewFlow.startRiskAssessment}
                      onChange={(event) => setReviewFlow((prev) => ({ ...prev, startRiskAssessment: Boolean(event.target.checked) }))}
                    >
                      启动风险评估
                    </SmsCheckbox>
                    <SmsCheckbox
                      data-testid="report-review-start-event"
                      checked={reviewFlow.startEventInvestigation}
                      onChange={(event) => setReviewFlow((prev) => ({ ...prev, startEventInvestigation: Boolean(event.target.checked) }))}
                    >
                      启动事件调查
                    </SmsCheckbox>
                  </div>
                  <SmsTextArea label="初审意见" placeholder="填写初审意见" value={reviewComment} onChange={setReviewComment} minRows={3} testId="report-review-comment" />
                  <AttachmentCenter
                    businessType="report"
                    businessNo={selectedReport.reportNo}
                    stage="REPORT_REVIEW"
                    title="初审附件"
                    description="上传初审补充材料，提交初审时统一确认到本次初审记录。"
                    draftOnly
                    onDraftChange={setReviewDraftAttachments}
                  />
                  {reviewError ? <p className="text-sm text-destructive">{reviewError}</p> : null}
                  {reviewSuccess ? <p className="text-sm text-emerald-700">{reviewSuccess}</p> : null}
                </SectionBlock>
              ) : null}

              {actionOpen && canAssign ? (
                <SectionBlock title="分派责任部门" description="明确责任处室和系统接口人，分派完成后转入独立整改模块。">
                  <div className="grid gap-3">
                    <SmsSelect
                      label="责任处室"
                      value={assignmentForm.assignedOrgCode}
                      placeholder="请选择责任处室"
                      testId="report-assign-org"
                      options={officeOrganizations.map((organization) => ({
                        label: organization.orgName,
                        value: organization.orgCode,
                      }))}
                      onChange={(value) =>
                          setAssignmentForm((prev) => ({
                            ...prev,
                            assignedOrgCode: value,
                            departmentContactUserId: "",
                          }))
                        }
                    />
                    <SmsSelect
                      label="系统接口人"
                      value={assignmentForm.departmentContactUserId}
                      placeholder="请选择系统接口人"
                      testId="report-assign-contact"
                      disabled={!assignmentForm.assignedOrgCode}
                      loading={usersLoading}
                      options={departmentContactCandidates.map((user) => ({
                        label: `${user.displayName} / ${user.username} / ${organizationNameMap.get(user.orgCode) ?? user.orgCode}`,
                        value: String(user.userId),
                      }))}
                      onChange={(value) => setAssignmentForm((prev) => ({ ...prev, departmentContactUserId: value }))}
                    />
                    <SmsTextArea
                      label="整改要求"
                      placeholder="填写分派说明"
                      value={assignmentForm.comment}
                      onChange={(value) => setAssignmentForm((prev) => ({ ...prev, comment: value }))}
                      minRows={3}
                      testId="report-assign-comment"
                    />
                    <AttachmentCenter
                      businessType="report"
                      businessNo={selectedReport.reportNo}
                      stage="REPORT_ASSIGN_DEPARTMENT"
                      title="分派附件"
                      description="上传分派补充材料，提交分派时统一确认到本次分派记录。"
                      draftOnly
                      onDraftChange={setAssignDraftAttachments}
                    />
                  </div>
                  {usersLoading ? <p className="text-sm text-slate-500">正在加载部门用户...</p> : null}
                  {assignmentForm.assignedOrgCode && !usersLoading && departmentContactCandidates.length === 0 ? (
                    <p className="text-sm text-amber-700">当前部门还没有配置可用接口账号，请先在用户管理中补齐。</p>
                  ) : null}
                  {assignError ? <p className="text-sm text-destructive">{assignError}</p> : null}
                  {assignSuccess ? <p className="text-sm text-emerald-700">{assignSuccess}</p> : null}
                </SectionBlock>
              ) : null}

              {actionOpen && canCompleteMandatoryForm ? (
                <SectionBlock title="补齐强制报告表单" description="补齐必要字段后，关联强制报告会进入完整强制报告流程。">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <SmsTextInput label="机型及系列" value={mandatoryForm.aircraftTypeSeries} onChange={(value) => setMandatoryForm((prev) => ({ ...prev, aircraftTypeSeries: value }))} required />
                    <SmsTextInput label="注册号" value={mandatoryForm.registration} onChange={(value) => setMandatoryForm((prev) => ({ ...prev, registration: value }))} required />
                    <SmsTextInput label="运营人" value={mandatoryForm.operator} onChange={(value) => setMandatoryForm((prev) => ({ ...prev, operator: value }))} required />
                    <SmsTextInput label="事件日期" value={mandatoryForm.dateOfOccurrence} onChange={(value) => setMandatoryForm((prev) => ({ ...prev, dateOfOccurrence: value }))} required />
                    <SmsTextInput label="起点" value={mandatoryForm.fromAirport} onChange={(value) => setMandatoryForm((prev) => ({ ...prev, fromAirport: value }))} required />
                    <SmsTextInput label="终点" value={mandatoryForm.toAirport} onChange={(value) => setMandatoryForm((prev) => ({ ...prev, toAirport: value }))} required />
                    <SmsTextInput label="飞行阶段" value={mandatoryForm.flightPhasesText} onChange={(value) => setMandatoryForm((prev) => ({ ...prev, flightPhasesText: value }))} placeholder="多个值用顿号分隔" required />
                    <SmsTextInput label="飞行性质" value={mandatoryForm.natureOfFlightText} onChange={(value) => setMandatoryForm((prev) => ({ ...prev, natureOfFlightText: value }))} placeholder="多个值用顿号分隔" required />
                    <SmsTextInput label="报告类型" value={mandatoryForm.reportKind} onChange={(value) => setMandatoryForm((prev) => ({ ...prev, reportKind: value }))} required />
                    <SmsTextInput label="调查状态" value={mandatoryForm.investigationStatus} onChange={(value) => setMandatoryForm((prev) => ({ ...prev, investigationStatus: value }))} required />
                    <SmsTextInput label="报告人姓名" value={mandatoryForm.reporterName} onChange={(value) => setMandatoryForm((prev) => ({ ...prev, reporterName: value }))} required />
                    <SmsTextInput label="报告人职务" value={mandatoryForm.reporterPosition} onChange={(value) => setMandatoryForm((prev) => ({ ...prev, reporterPosition: value }))} required />
                    <SmsTextInput label="雇主名称" value={mandatoryForm.employerName} onChange={(value) => setMandatoryForm((prev) => ({ ...prev, employerName: value }))} required />
                    <SmsTextInput label="签署日期" value={mandatoryForm.reportDate} onChange={(value) => setMandatoryForm((prev) => ({ ...prev, reportDate: value }))} required />
                  </div>
                  <SmsTextArea label="事件描述" value={mandatoryForm.occurrenceDescription} onChange={(value) => setMandatoryForm((prev) => ({ ...prev, occurrenceDescription: value }))} required />
                  <SmsTextArea label="补齐说明" value={mandatoryComment} onChange={setMandatoryComment} />
                  <AttachmentCenter
                    businessType="report"
                    businessNo={selectedReport.reportNo}
                    stage="REPORT_SUPPLEMENT"
                    title="强制报告补齐附件"
                    description="上传补齐强制报告表单时需要随动作提交的材料。"
                    draftOnly
                    onDraftChange={setMandatoryDraftAttachments}
                  />
                  {mandatoryError ? <p className="text-sm text-destructive">{mandatoryError}</p> : null}
                  {mandatorySuccess ? <p className="text-sm text-emerald-700">{mandatorySuccess}</p> : null}
                </SectionBlock>
              ) : null}

              {mandatoryMeta ? <MandatoryReportDetail form={mandatoryMeta} /> : null}

              <AttachmentCenter
                businessType="report"
                businessNo={selectedReport.reportNo}
                title="已提交附件"
                description="只读查看已随报告提交或流程动作确认的附件；本次初审、分派附件请在对应处理区上传。"
                allowUpload={false}
                showDrafts={false}
              />

              <SectionBlock title="处理时间线" description="展示从提交、初审、部门流转、整改到关闭的完整处理轨迹。">
                <SmsTimeline items={timelineItems} emptyText="当前还没有时间线记录。" />
              </SectionBlock>
            </>
          ) : null}
      </SmsActionDrawer>
      <SmsConfirmModal
        open={pendingReviewDecision !== null}
        title={pendingReviewDecision === "APPROVE" ? "确认初审通过" : "确认驳回报告"}
        message={
          reviewDraftAttachments.length > 0
            ? `本次将一并提交 ${reviewDraftAttachments.length} 个初审附件：${reviewDraftAttachments.map((item) => item.fileName).join("、")}。提交后附件会进入初审记录，不能再撤回。`
            : "本次没有待提交的初审附件。确认继续提交初审处理？"
        }
        confirmText={pendingReviewDecision === "APPROVE" ? "确认通过" : "确认驳回"}
        cancelText="返回检查"
        danger={pendingReviewDecision === "REJECT"}
        loading={reviewSubmitting}
        onConfirm={() => {
          if (!pendingReviewDecision) {
            return;
          }
          const decision = pendingReviewDecision;
          setPendingReviewDecision(null);
          void handleReview(decision);
        }}
        onCancel={() => setPendingReviewDecision(null)}
      />
      <SmsConfirmModal
        open={pendingAssignConfirm}
        title="确认分派责任处室"
        message={`本次将一并提交 ${assignDraftAttachments.length} 个分派附件：${assignDraftAttachments.map((item) => item.fileName).join("、") || "无"}。提交后附件会进入分派记录，不能再撤回。`}
        confirmText="确认分派"
        cancelText="返回检查"
        loading={assignSubmitting}
        onConfirm={() => void handleAssign()}
        onCancel={() => setPendingAssignConfirm(false)}
      />
      <SmsConfirmModal
        open={pendingMandatoryConfirm}
        title="确认提交强制报告表单"
        message={
          mandatoryDraftAttachments.length > 0
            ? `本次将一并提交 ${mandatoryDraftAttachments.length} 个强制报告补齐附件：${mandatoryDraftAttachments.map((item) => item.fileName).join("、")}。提交后附件会进入补齐记录，不能再撤回。`
            : "本次没有待提交的强制报告补齐附件。确认提交表单？"
        }
        confirmText="确认提交"
        cancelText="返回检查"
        loading={mandatorySubmitting}
        onConfirm={() => void handleCompleteMandatoryForm()}
        onCancel={() => setPendingMandatoryConfirm(false)}
      />
    </div>
  );
}

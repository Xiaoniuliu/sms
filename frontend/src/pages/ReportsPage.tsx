import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LoaderCircle, RefreshCcw, Search } from "lucide-react";
import { AttachmentCenter } from "@/components/AttachmentCenter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import type { AssignReportPayload, CurrentUser, MandatoryReportForm, OrganizationNode, ReportDetail, ReportListItem, UserOption } from "@/lib/sms-types";

interface ReportsPageProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
}

const ROLE_LABELS: Record<string, string> = {
  SAFETY_ADMIN: "安全管理员",
  DEPARTMENT_CONTACT: "部门接口人",
  DEPARTMENT_MANAGER: "部门负责人",
  RECTIFICATION_OWNER: "整改责任人",
  REPORTER: "报告人",
  SYSTEM_ADMIN: "系统管理员",
  SYSTEM_CONFIG_VIEW: "系统配置查看",
};

function flattenOrganizations(nodes: OrganizationNode[]): Array<{ orgCode: string; orgName: string }> {
  return nodes.flatMap((node) => [{ orgCode: node.orgCode, orgName: node.orgName }, ...flattenOrganizations(node.children ?? [])]);
}

function joinValues(values?: Array<string | undefined | null>, separator = "、") {
  const joined = (values ?? []).filter((value): value is string => Boolean(value && String(value).trim())).join(separator);
  return joined || "-";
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
  UNDER_REVIEW: 20,
  DEPT_ASSIGNED: 30,
  ASSIGNED: 30,
  INTERNAL_DISPATCHED: 40,
  PLAN_PENDING_APPROVAL: 50,
  IMPLEMENTING: 60,
  RECTIFYING: 60,
  COMPLETION_PENDING_APPROVAL: 70,
  PENDING_VERIFICATION: 80,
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

function isReportActionableForCurrentUser(report: ReportListItem, currentUser: CurrentUser | null, permissions: ReadonlySet<SmsPermission>) {
  const currentUserId = String(currentUser?.userId ?? "");
  const canReview =
    permissions.has(SMS_PERMISSIONS.reportCenterReview) && report.status === "SUBMITTED" && String(report.currentAssigneeId) === currentUserId;
  const canAssign =
    permissions.has(SMS_PERMISSIONS.reportCenterAssignDepartment) && report.status === "UNDER_REVIEW" && String(report.currentAssigneeId) === currentUserId;
  const canAccept =
    permissions.has(SMS_PERMISSIONS.departmentWorkbenchAccept) && report.status === "DEPT_ASSIGNED" && String(report.departmentContactId) === currentUserId;
  const canViewDepartmentProgress =
    permissions.has(SMS_PERMISSIONS.reportCenterView) &&
    ["INTERNAL_DISPATCHED", "PLAN_PENDING_APPROVAL", "IMPLEMENTING", "COMPLETION_PENDING_APPROVAL", "PENDING_VERIFICATION"].includes(report.status) &&
    String(report.departmentContactId) === currentUserId;
  return canReview || canAssign || canAccept || canViewDepartmentProgress;
}

function getReportActionHint(report: ReportListItem, currentUser: CurrentUser | null, permissions: ReadonlySet<SmsPermission>) {
  const currentUserId = String(currentUser?.userId ?? "");
  if (permissions.has(SMS_PERMISSIONS.reportCenterReview) && report.status === "SUBMITTED" && String(report.currentAssigneeId) === currentUserId) {
    return "待我初审";
  }
  if (permissions.has(SMS_PERMISSIONS.reportCenterAssignDepartment) && report.status === "UNDER_REVIEW" && String(report.currentAssigneeId) === currentUserId) {
    return "待我分派";
  }
  if (permissions.has(SMS_PERMISSIONS.departmentWorkbenchAccept) && report.status === "DEPT_ASSIGNED" && String(report.departmentContactId) === currentUserId) {
    return "待部门接收";
  }
  if (
    permissions.has(SMS_PERMISSIONS.reportCenterView) &&
    ["INTERNAL_DISPATCHED", "PLAN_PENDING_APPROVAL", "IMPLEMENTING", "COMPLETION_PENDING_APPROVAL", "PENDING_VERIFICATION"].includes(report.status) &&
    String(report.departmentContactId) === currentUserId
  ) {
    return "待查看部门分派结果";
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

function roleText(roles?: string[]) {
  const values = (roles ?? []).map((role) => ROLE_LABELS[role] ?? role);
  return values.length > 0 ? values.join(" / ") : "未分配角色";
}

function resolveUserLabel(users: UserOption[], userId: string | number, organizationNameMap: Map<string, string>) {
  const normalizedUserId = String(userId ?? "");
  if (!normalizedUserId) {
    return "-";
  }
  const matched = users.find((user) => String(user.userId) === normalizedUserId);
  if (!matched) {
    return normalizedUserId;
  }
  const orgName = organizationNameMap.get(matched.orgCode) ?? matched.orgCode;
  return `${matched.displayName} / ${matched.username}${orgName ? ` / ${orgName}` : ""}`;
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
    <section className="space-y-4 rounded-[2rem] border border-slate-200 bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.04)]">
      <div>
        <h3 className="font-medium text-slate-900">{title}</h3>
        {description ? <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

function MandatorySection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-3 rounded-3xl border border-slate-200 bg-slate-50/70 p-4">
      <h4 className="font-medium text-slate-900">{title}</h4>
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
  const defaultReportScope = permissions.has(SMS_PERMISSIONS.reportCenterReview) || permissions.has(SMS_PERMISSIONS.reportCenterAssignDepartment) ? "all" : "related";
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
  const [selectedReport, setSelectedReport] = useState<ReportDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState("");
  const [assignmentForm, setAssignmentForm] = useState<AssignReportPayload>({
    assignedOrgCode: "",
    departmentContactUserId: "",
    departmentApproverUserId: "",
    comment: "",
  });
  const [assignSubmitting, setAssignSubmitting] = useState(false);
  const [assignError, setAssignError] = useState("");
  const [assignSuccess, setAssignSuccess] = useState("");
  const [organizations, setOrganizations] = useState<OrganizationNode[]>([]);
  const [organizationError, setOrganizationError] = useState("");
  const [users, setUsers] = useState<UserOption[]>([]);
  const [usersError, setUsersError] = useState("");
  const [usersLoading, setUsersLoading] = useState(false);

  const flattenedOrganizations = useMemo(() => flattenOrganizations(organizations), [organizations]);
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

  const departmentApproverCandidates = useMemo(
    () =>
      users.filter(
        (user) =>
          user.status !== "DISABLED" &&
          user.orgCode === assignmentForm.assignedOrgCode &&
          (user.roles ?? []).includes("DEPARTMENT_MANAGER"),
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

  const totalPages = Math.max(1, Math.ceil(sortedReports.length / pageSize));
  const pagedReports = useMemo(() => sortedReports.slice((currentPage - 1) * pageSize, currentPage * pageSize), [currentPage, sortedReports]);

  const canReview =
    permissions.has(SMS_PERMISSIONS.reportCenterReview) &&
    selectedReport?.allowedTransitions.includes("REVIEW_APPROVE") &&
    selectedReport?.allowedTransitions.includes("REVIEW_REJECT");
  const canAssign =
    permissions.has(SMS_PERMISSIONS.reportCenterAssignDepartment) &&
    (selectedReport?.allowedTransitions.includes("ASSIGN_TO_DEPT") || selectedReport?.allowedTransitions.includes("ASSIGN"));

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
      setAssignError("");
      setAssignSuccess("");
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
    void loadOrganizations();
    void loadUsers();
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
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  async function handleReview(decision: "APPROVE" | "REJECT") {
    if (!selectedReport || !currentUser) {
      setReviewError(currentUser ? "请先选择一条报告。" : "当前用户信息尚未加载完成。");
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
      });
      setReviewComment("");
      setReviewSuccess(decision === "APPROVE" ? "初审已通过，请继续分派责任部门。" : "报告已驳回。");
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
    if (!assignmentForm.assignedOrgCode || !assignmentForm.departmentContactUserId || !assignmentForm.departmentApproverUserId) {
      setAssignError("请选择责任部门、部门接口人和部门负责人。");
      return;
    }

    setAssignSubmitting(true);
    setAssignError("");
    setAssignSuccess("");
    try {
      await smsApi.assignReport(selectedReport.reportNo, assignmentForm);
      setAssignSuccess("责任部门已分派，任务进入部门接收阶段。");
      await refreshAfterAction(selectedReport.reportNo);
    } catch (error) {
      setAssignError(error instanceof Error ? error.message : "责任部门分派失败");
    } finally {
      setAssignSubmitting(false);
    }
  }

  return (
    <div className="grid gap-6 pb-20 xl:grid-cols-[minmax(0,1.35fr)_minmax(400px,1fr)] lg:pb-6">
      <Card className="rounded-[2rem] border-white/75 bg-white/92 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
        <CardHeader className="pb-4">
          <CardTitle className="text-2xl tracking-tight">报告中心</CardTitle>
          <CardDescription>统一查看报告列表，完成初审、分派责任部门，并跟踪后续处理状态。</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                className="h-12 rounded-2xl border-slate-200 bg-slate-50/70 pl-9"
                value={searchValue}
                onChange={(event) => setSearchValue(event.target.value)}
                placeholder="搜索报告编号、标题、类型、来源或阶段"
              />
            </div>
            <div className="grid h-12 grid-cols-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-1 text-sm">
              <button
                type="button"
                className={`rounded-xl px-3 transition ${reportScope === "related" ? "bg-white font-medium text-slate-900 shadow-sm" : "text-slate-500"}`}
                onClick={() => setReportScope("related")}
              >
                与我相关
              </button>
              <button
                type="button"
                className={`rounded-xl px-3 transition ${reportScope === "all" ? "bg-white font-medium text-slate-900 shadow-sm" : "text-slate-500"}`}
                onClick={() => setReportScope("all")}
              >
                全部报告
              </button>
            </div>
            <select className="h-12 rounded-2xl border border-slate-200 bg-white px-3 text-sm" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="ALL">全部状态</option>
              {Array.from(new Set(reports.map((report) => report.status))).map((status) => (
                <option key={status} value={status}>
                  {getReportStatusLabel(status)}
                </option>
              ))}
            </select>
            <select
              className="h-12 rounded-2xl border border-slate-200 bg-white px-3 text-sm"
              value={`${sortField}:${sortDirection}`}
              onChange={(event) => {
                const [field, direction] = event.target.value.split(":") as ["actionable" | "createdAt" | "status" | "reportNo", "asc" | "desc"];
                setSortField(field);
                setSortDirection(direction);
              }}
            >
              <option value="actionable:asc">待我处理优先</option>
              <option value="status:asc">状态优先</option>
              <option value="status:desc">状态倒序</option>
              <option value="createdAt:desc">最新创建</option>
              <option value="createdAt:asc">最早创建</option>
              <option value="reportNo:asc">编号升序</option>
              <option value="reportNo:desc">编号降序</option>
            </select>
            <Button variant="outline" className="h-12 rounded-2xl border-slate-200 bg-white hover:bg-slate-50" onClick={() => void loadReports(selectedReportNo)}>
              <RefreshCcw className="size-4" />
              刷新列表
            </Button>
          </div>

          {reportsError ? <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{reportsError}</div> : null}

          <div className="overflow-hidden rounded-3xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90">
                <tr>
                  <th className="px-4 py-3 font-medium text-slate-600">报告编号</th>
                  <th className="px-4 py-3 font-medium text-slate-600">标题</th>
                  <th className="px-4 py-3 font-medium text-slate-600">创建时间</th>
                  <th className="px-4 py-3 font-medium text-slate-600">状态</th>
                  <th className="px-4 py-3 font-medium text-slate-600">当前阶段</th>
                </tr>
              </thead>
              <tbody>
                {reportsLoading ? (
                  <tr className="border-t bg-white">
                    <td colSpan={5} className="px-4 py-12 text-center text-slate-500">
                      <span className="inline-flex items-center gap-2">
                        <LoaderCircle className="size-4 animate-spin" />
                        正在加载报告列表
                      </span>
                    </td>
                  </tr>
                ) : pagedReports.length === 0 ? (
                  <tr className="border-t bg-white">
                    <td colSpan={5} className="px-4 py-12 text-center text-slate-500">
                      当前没有可显示的报告
                    </td>
                  </tr>
                ) : (
                  pagedReports.map((report) => {
                    const isSelected = report.reportNo === selectedReportNo;
                    return (
                      <tr
                        key={report.reportNo}
                        className={`cursor-pointer border-t transition-colors ${isSelected ? "bg-amber-50/70" : "bg-white hover:bg-slate-50/80"}`}
                        onClick={() => setSelectedReportNo(report.reportNo)}
                      >
                        <td className="px-4 py-4 font-medium text-slate-900">{report.reportNo}</td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="font-medium text-slate-900">{report.title}</div>
                            {getReportActionHint(report, currentUser, permissions) ? (
                              <Badge variant="warning" className="rounded-full px-2 py-0.5 text-[11px]">
                                {getReportActionHint(report, currentUser, permissions)}
                              </Badge>
                            ) : null}
                          </div>
                          <div className="text-xs text-slate-500">{getReportTypeLabel(report.type)}</div>
                        </td>
                        <td className="px-4 py-4 text-slate-500">{formatDateTime(report.createdAt)}</td>
                        <td className="px-4 py-4">
                          <Badge variant={getStatusBadgeVariant(report.status)}>{getReportStatusLabel(report.status)}</Badge>
                        </td>
                        <td className="px-4 py-4 text-slate-500">{getReportStageLabel(report.currentStage)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between gap-3 text-sm text-slate-500">
            <span>
              共 {sortedReports.length} 条，第 {currentPage} / {totalPages} 页
            </span>
            <div className="flex gap-2">
              <Button variant="outline" className="rounded-2xl" disabled={currentPage <= 1} onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}>
                上一页
              </Button>
              <Button variant="outline" className="rounded-2xl" disabled={currentPage >= totalPages} onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}>
                下一页
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="h-fit rounded-[2rem] border-white/75 bg-white/92 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
        <CardHeader className="pb-4">
          <CardTitle className="text-2xl tracking-tight">报告详情</CardTitle>
          <CardDescription>查看报告内容、流程轨迹和当前处理节点，并在允许的阶段执行初审或分派。</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {currentUserError ? <div className="rounded-2xl border border-warning/20 bg-warning/5 px-4 py-3 text-sm text-warning">当前用户加载异常：{currentUserError}</div> : null}
          {organizationError ? <div className="rounded-2xl border border-warning/20 bg-warning/5 px-4 py-3 text-sm text-warning">{organizationError}</div> : null}
          {usersError ? <div className="rounded-2xl border border-warning/20 bg-warning/5 px-4 py-3 text-sm text-warning">{usersError}</div> : null}
          {detailError ? <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{detailError}</div> : null}

          {!selectedReportNo && !reportsLoading ? <p className="text-sm text-slate-500">请先从左侧选择一条报告查看详情。</p> : null}

          {detailLoading ? (
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-8 text-sm text-slate-500">
              <LoaderCircle className="size-4 animate-spin" />
              正在同步报告详情
            </div>
          ) : null}

          {selectedReport ? (
            <>
              <SectionBlock title="基础信息" description="这里展示报告主数据、当前阶段和责任分派信息。">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold tracking-tight text-slate-950">{selectedReport.title}</p>
                    <p className="mt-1 text-sm text-slate-500">{selectedReport.reportNo}</p>
                  </div>
                  <Badge variant={getStatusBadgeVariant(selectedReport.status)}>{getReportStatusLabel(selectedReport.status)}</Badge>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <DetailField label="报告类型" value={getReportTypeLabel(selectedReport.type)} />
                  <DetailField label="当前阶段" value={getReportStageLabel(selectedReport.currentStage)} />
                  <DetailField label="创建时间" value={selectedReportSummary?.createdAt ? formatDateTime(selectedReportSummary.createdAt) : "-"} />
                  <DetailField label="提交渠道" value={getSubmitChannelLabel(reports.find((item) => item.reportNo === selectedReport.reportNo)?.source ?? "")} />
                  <DetailField label="整改任务号" value={selectedReport.rectificationTaskNo || "-"} />
                  <DetailField label="当前处理人" value={resolveUserLabel(users, selectedReport.currentAssigneeId, organizationNameMap)} />
                  <DetailField label="部门接口人" value={resolveUserLabel(users, selectedReport.departmentContactId, organizationNameMap)} />
                  <DetailField label="部门负责人" value={resolveUserLabel(users, selectedReport.departmentApproverId, organizationNameMap)} />
                </div>
                <div>
                  <p className="text-sm text-slate-500">报告描述</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-800">{selectedReport.description}</p>
                </div>
                {selectedReport.latestPlanSummary ? (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm">
                    <p className="font-medium text-slate-900">最新整改计划</p>
                    <p className="mt-1 text-slate-600">{selectedReport.latestPlanSummary}</p>
                  </div>
                ) : null}
              </SectionBlock>

              {mandatoryMeta ? <MandatoryReportDetail form={mandatoryMeta} /> : null}

              <AttachmentCenter businessType="report" businessNo={selectedReport.reportNo} description="统一查看本条报告已上传的图片、说明材料和补充附件。" />

              {canReview ? (
                <SectionBlock title="初审处理" description="安全管理员在这里确认报告是否有效。通过后可继续分派责任部门，驳回后报告直接结束。">
                  <label className="space-y-2 text-sm">
                    <span className="text-slate-500">初审意见</span>
                    <textarea
                      className="min-h-24 w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-sm outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200"
                      placeholder="填写初审意见"
                      value={reviewComment}
                      onChange={(event) => setReviewComment(event.target.value)}
                    />
                  </label>
                  {reviewError ? <p className="text-sm text-destructive">{reviewError}</p> : null}
                  {reviewSuccess ? <p className="text-sm text-emerald-700">{reviewSuccess}</p> : null}
                  <div className="flex gap-3">
                    <Button disabled={reviewSubmitting || !currentUser} onClick={() => void handleReview("APPROVE")}>
                      {reviewSubmitting ? "提交中..." : "初审通过"}
                    </Button>
                    <Button variant="outline" disabled={reviewSubmitting || !currentUser} onClick={() => void handleReview("REJECT")}>
                      驳回报告
                    </Button>
                  </div>
                </SectionBlock>
              ) : null}

              {canAssign ? (
                <SectionBlock title="分派责任部门" description="请明确责任部门、部门接口人和部门负责人。分派完成后，任务会进入部门接收阶段。">
                  <div className="grid gap-3">
                    <label className="space-y-2 text-sm">
                      <span className="text-slate-500">责任部门</span>
                      <select
                        className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-3 text-sm outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200"
                        value={assignmentForm.assignedOrgCode}
                        onChange={(event) =>
                          setAssignmentForm((prev) => ({
                            ...prev,
                            assignedOrgCode: event.target.value,
                            departmentContactUserId: "",
                            departmentApproverUserId: "",
                          }))
                        }
                      >
                        <option value="">请选择责任部门</option>
                        {flattenedOrganizations.map((organization) => (
                          <option key={organization.orgCode} value={organization.orgCode}>
                            {organization.orgName}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-2 text-sm">
                      <span className="text-slate-500">部门接口人</span>
                      <select
                        className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-3 text-sm outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200"
                        value={assignmentForm.departmentContactUserId}
                        onChange={(event) => setAssignmentForm((prev) => ({ ...prev, departmentContactUserId: event.target.value }))}
                        disabled={!assignmentForm.assignedOrgCode}
                      >
                        <option value="">请选择部门接口人</option>
                        {departmentContactCandidates.map((user) => (
                          <option key={user.userId} value={user.userId}>
                            {`${user.displayName} / ${user.username} / ${roleText(user.roles)} / ${organizationNameMap.get(user.orgCode) ?? user.orgCode}`}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-2 text-sm">
                      <span className="text-slate-500">部门负责人</span>
                      <select
                        className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-3 text-sm outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200"
                        value={assignmentForm.departmentApproverUserId}
                        onChange={(event) => setAssignmentForm((prev) => ({ ...prev, departmentApproverUserId: event.target.value }))}
                        disabled={!assignmentForm.assignedOrgCode}
                      >
                        <option value="">请选择部门负责人</option>
                        {departmentApproverCandidates.map((user) => (
                          <option key={user.userId} value={user.userId}>
                            {`${user.displayName} / ${user.username} / ${roleText(user.roles)} / ${organizationNameMap.get(user.orgCode) ?? user.orgCode}`}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-2 text-sm">
                      <span className="text-slate-500">整改要求</span>
                      <textarea
                        className="min-h-24 w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-sm outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200"
                        placeholder="填写分派说明"
                        value={assignmentForm.comment}
                        onChange={(event) => setAssignmentForm((prev) => ({ ...prev, comment: event.target.value }))}
                      />
                    </label>
                  </div>
                  {usersLoading ? <p className="text-sm text-slate-500">正在加载部门用户...</p> : null}
                  {assignmentForm.assignedOrgCode && !usersLoading && departmentContactCandidates.length === 0 ? (
                    <p className="text-sm text-amber-700">当前部门还没有配置“部门接口人”角色，请先在用户管理中补齐。</p>
                  ) : null}
                  {assignmentForm.assignedOrgCode && !usersLoading && departmentApproverCandidates.length === 0 ? (
                    <p className="text-sm text-amber-700">当前部门还没有配置“部门负责人”角色，请先在用户管理中补齐。</p>
                  ) : null}
                  {assignError ? <p className="text-sm text-destructive">{assignError}</p> : null}
                  {assignSuccess ? <p className="text-sm text-emerald-700">{assignSuccess}</p> : null}
                  <Button disabled={assignSubmitting || !currentUser} onClick={() => void handleAssign()}>
                    {assignSubmitting ? "提交中..." : "分派责任部门"}
                  </Button>
                </SectionBlock>
              ) : null}

              <SectionBlock title="处理时间线" description="展示从提交、初审、部门流转、整改到关闭的完整处理轨迹。">
                <div className="space-y-3">
                  {selectedReport.timeline.length === 0 ? (
                    <p className="text-sm text-slate-500">当前还没有时间线记录。</p>
                  ) : (
                    selectedReport.timeline.map((item, index) => (
                      <div key={`${item.actionCode}-${item.createdAt}-${index}`} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-medium text-slate-900">{getWorkflowActionLabel(item.actionCode)}</span>
                          <span className="text-slate-500">{formatDateTime(item.createdAt)}</span>
                        </div>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          <p className="text-slate-600">
                            状态变更：{getReportStageLabel(item.fromStatus || "-")} → {getReportStageLabel(item.toStatus || "-")}
                          </p>
                          <p className="text-slate-600">处理结果：{getActionResultLabel(item.actionResult)}</p>
                          <p className="text-slate-600">操作人：{resolveUserLabel(users, item.operatorId ?? "", organizationNameMap)}</p>
                          <p className="text-slate-600">目标人员：{resolveUserLabel(users, item.targetUserId ?? "", organizationNameMap)}</p>
                        </div>
                        {item.comment ? <p className="mt-2 leading-6 text-slate-800">处理意见：{item.comment}</p> : null}
                      </div>
                    ))
                  )}
                </div>
              </SectionBlock>
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

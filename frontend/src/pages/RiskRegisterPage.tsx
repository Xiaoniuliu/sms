import { useEffect, useMemo, useState, type ReactNode } from "react";
import { RefreshCw } from "lucide-react";

import {
  SmsActionDrawer,
  SmsButton,
  SmsDataTable,
  SmsDetailSection,
  SmsFieldGrid,
  SmsFilterBar,
  SmsFormSection,
  SmsSelect,
  SmsStatusTag,
  SmsTableToolbar,
  SmsTextArea,
  SmsTextInput,
  type SmsFilterField,
  type SmsOption,
  type SmsStatusTone,
  type SmsTableColumn,
} from "@/components/sms";
import { WorkNotice, WorkRail, WorkSection, WorkSectionIntro } from "@/components/sms/work-surface";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { getRiskLevelLabel, getRiskSourceLabel, getRiskStatusLabel } from "@/lib/risk-display";
import { smsApi } from "@/lib/sms-api";
import type {
  CompanyUnitNode,
  CurrentUser,
  HazardSourceSummary,
  ReportListItem,
  RiskAssessmentPayload,
  RiskDetail,
  RiskSourcePayload,
  RiskSummary,
  UserOption,
} from "@/lib/sms-types";

interface RiskRegisterPageProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
}

type RiskTableRow = RiskSummary & {
  id: string;
};

function flattenUnits(nodes: CompanyUnitNode[]): CompanyUnitNode[] {
  return nodes.flatMap((node) => [node, ...flattenUnits(node.children ?? [])]);
}

function formatDateTime(value?: string | null) {
  if (!value) {
    return "-";
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short" }).format(parsed);
}

function riskStatusTone(status?: string | null): SmsStatusTone {
  if (!status) {
    return "default";
  }
  if (["ARCHIVED", "CLOSED"].includes(status)) {
    return "success";
  }
  if (["APPROVAL_PENDING", "REASSESSING"].includes(status)) {
    return "warning";
  }
  if (["REJECTED", "OVERDUE"].includes(status)) {
    return "danger";
  }
  if (["ASSESSING", "IDENTIFIED"].includes(status)) {
    return "processing";
  }
  return "default";
}

function scoreOptions(label: string): SmsOption[] {
  return [1, 2, 3, 4, 5].map((value) => ({ label: `${label} ${value}`, value: String(value) }));
}

function withEmptyOption(label: string, options: SmsOption[]): SmsOption[] {
  return [{ label, value: "" }, ...options];
}

function DetailField({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className="mt-1 text-sm font-medium text-slate-950">{value}</div>
    </div>
  );
}

const emptyCreateForm = {
  riskTitle: "",
  description: "",
  hazardNo: "",
  departmentCode: "",
  officeCode: "",
  ownerUsername: "",
  managerUsername: "",
};

const emptySourceForm: RiskSourcePayload & { reportNo?: string; findingNo?: string } = {
  reportNo: "",
  findingNo: "",
  hazardNo: "",
  departmentCode: "",
  officeCode: "",
  ownerUsername: "",
  managerUsername: "",
  description: "",
};

const emptyAssessmentForm: RiskAssessmentPayload = {
  severityScore: 3,
  likelihoodScore: 3,
  assessmentComment: "",
};

export function RiskRegisterPage({ currentUserError, permissions }: RiskRegisterPageProps) {
  const [risks, setRisks] = useState<RiskSummary[]>([]);
  const [hazards, setHazards] = useState<HazardSourceSummary[]>([]);
  const [units, setUnits] = useState<CompanyUnitNode[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [reports, setReports] = useState<ReportListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailReloadKey, setDetailReloadKey] = useState(0);
  const [selectedRiskNo, setSelectedRiskNo] = useState("");
  const [selectedRisk, setSelectedRisk] = useState<RiskDetail | null>(null);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [createForm, setCreateForm] = useState(emptyCreateForm);
  const [reportForm, setReportForm] = useState(emptySourceForm);
  const [auditForm, setAuditForm] = useState(emptySourceForm);
  const [assessmentForm, setAssessmentForm] = useState(emptyAssessmentForm);
  const [approvalComment, setApprovalComment] = useState("");
  const [archiveComment, setArchiveComment] = useState("");

  const canCreateRisk = permissions.has(SMS_PERMISSIONS.riskRegisterCreate);
  const canAssessRisk = permissions.has(SMS_PERMISSIONS.riskRegisterAssess);
  const canApproveRisk = permissions.has(SMS_PERMISSIONS.riskRegisterApprove);
  const canArchiveRisk = permissions.has(SMS_PERMISSIONS.riskRegisterArchive);

  async function loadData(preferredRiskNo?: string) {
    setLoading(true);
    setError("");
    try {
      const riskData = await smsApi.listRisks();
      const optionalResults = canCreateRisk
        ? await Promise.allSettled([
            smsApi.listRiskHazards(),
            smsApi.listCompanyStructure(),
            smsApi.listUsers(),
            smsApi.listReports(),
          ])
        : [];
      const hazardData = optionalResults[0]?.status === "fulfilled" ? optionalResults[0].value : [];
      const unitData = optionalResults[1]?.status === "fulfilled" ? optionalResults[1].value : [];
      const userData = optionalResults[2]?.status === "fulfilled" ? optionalResults[2].value : [];
      const reportData = optionalResults[3]?.status === "fulfilled" ? optionalResults[3].value : [];
      setRisks(riskData);
      setHazards(hazardData.filter((item) => item.status === "ACTIVE"));
      setUnits(unitData);
      setUsers(userData.filter((user) => user.status !== "DISABLED"));
      setReports(reportData);
      const nextRiskNo =
        preferredRiskNo && riskData.some((item) => item.riskNo === preferredRiskNo)
          ? preferredRiskNo
          : riskData[0]?.riskNo ?? "";
      setSelectedRiskNo(nextRiskNo);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "风险台账加载失败");
      setRisks([]);
      setSelectedRiskNo("");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData(selectedRiskNo);
  }, [canCreateRisk]);

  useEffect(() => {
    if (!detailOpen || !selectedRiskNo) {
      if (!detailOpen) {
        setSelectedRisk(null);
      }
      return;
    }
    let cancelled = false;
    async function loadDetail() {
      setDetailLoading(true);
      try {
        const detail = await smsApi.getRiskDetail(selectedRiskNo);
        if (!cancelled) {
          setSelectedRisk(detail);
          setAssessmentForm({
            severityScore: detail.severityScore ?? 3,
            likelihoodScore: detail.likelihoodScore ?? 3,
            assessmentComment: "",
          });
        }
      } catch (detailError) {
        if (!cancelled) {
          setSelectedRisk(null);
          setError(detailError instanceof Error ? detailError.message : "风险详情加载失败");
        }
      } finally {
        if (!cancelled) {
          setDetailLoading(false);
        }
      }
    }
    void loadDetail();
    return () => {
      cancelled = true;
    };
  }, [detailOpen, detailReloadKey, selectedRiskNo]);

  const flattenedUnits = useMemo(() => flattenUnits(units), [units]);
  const unitNameMap = useMemo(() => new Map(flattenedUnits.map((item) => [item.unitCode, item.unitName])), [flattenedUnits]);
  const departments = useMemo(() => flattenedUnits.filter((item) => item.unitType === "DEPARTMENT"), [flattenedUnits]);
  const offices = useMemo(
    () => flattenedUnits.filter((unit) => unit.unitType === "OFFICE" && (!createForm.departmentCode || unit.parentUnitCode === createForm.departmentCode)),
    [createForm.departmentCode, flattenedUnits],
  );
  const ownerCandidates = useMemo(
    () =>
      users.filter(
        (item) =>
          item.businessRoles?.includes("RECTIFICATION_OWNER") ||
          item.businessRoles?.includes("RECTIFICATION_EXECUTOR") ||
          item.businessRoles?.includes("REPORTER"),
      ),
    [users],
  );
  const managerCandidates = useMemo(
    () =>
      users.filter(
        (item) =>
          item.businessRoles?.includes("SAFETY_ADMIN") ||
          item.businessRoles?.includes("RISK_MANAGER") ||
          item.businessRoles?.includes("DEPARTMENT_MANAGER") ||
          item.structuralPosts?.includes("DEPARTMENT_LEADER") ||
          item.structuralPosts?.includes("COMPANY_LEADER"),
      ),
    [users],
  );

  const filteredRisks = useMemo(() => {
    return risks.filter((risk) => {
      const matchesKeyword =
        !searchKeyword.trim() ||
        [risk.riskNo, risk.riskTitle, risk.sourceNo, risk.sourceTitle, risk.ownerDisplayName, risk.managerDisplayName]
          .join(" ")
          .toLowerCase()
          .includes(searchKeyword.trim().toLowerCase());
      const matchesStatus = statusFilter === "ALL" || risk.riskStatus === statusFilter;
      const matchesSource = sourceFilter === "ALL" || risk.sourceType === sourceFilter;
      return matchesKeyword && matchesStatus && matchesSource;
    });
  }, [risks, searchKeyword, sourceFilter, statusFilter]);

  const tableRisks = useMemo<RiskTableRow[]>(
    () => filteredRisks.map((risk) => ({ ...risk, id: risk.riskNo })),
    [filteredRisks],
  );

  const statusOptions = useMemo<SmsOption[]>(
    () => [
      { label: "全部状态", value: "ALL" },
      ...Array.from(new Set(risks.map((risk) => risk.riskStatus))).map((status) => ({
        label: getRiskStatusLabel(status),
        value: status,
      })),
    ],
    [risks],
  );

  const sourceOptions = useMemo<SmsOption[]>(
    () => [
      { label: "全部来源", value: "ALL" },
      ...Array.from(new Set(risks.map((risk) => risk.sourceType))).map((sourceType) => ({
        label: getRiskSourceLabel(sourceType),
        value: sourceType,
      })),
    ],
    [risks],
  );

  const hazardOptions = useMemo(
    () => withEmptyOption("不关联危险源", hazards.map((hazard) => ({ label: `${hazard.hazardName}（${hazard.hazardNo}）`, value: hazard.hazardNo }))),
    [hazards],
  );
  const departmentOptions = useMemo(
    () => withEmptyOption("选择部门", departments.map((department) => ({ label: `${department.unitName}（${department.unitCode}）`, value: department.unitCode }))),
    [departments],
  );
  const officeOptions = useMemo(
    () => withEmptyOption("选择处室", offices.map((office) => ({ label: `${office.unitName}（${office.unitCode}）`, value: office.unitCode }))),
    [offices],
  );
  const ownerOptions = useMemo(
    () => withEmptyOption("选择风险责任人", ownerCandidates.map((user) => ({ label: `${user.displayName}（${user.username}）`, value: user.username }))),
    [ownerCandidates],
  );
  const managerOptions = useMemo(
    () => withEmptyOption("选择审批负责人", managerCandidates.map((user) => ({ label: `${user.displayName}（${user.username}）`, value: user.username }))),
    [managerCandidates],
  );
  const reportOptions = useMemo(
    () => withEmptyOption("选择安全报告", reports.map((report) => ({ label: `${report.title}（${report.reportNo}）`, value: report.reportNo }))),
    [reports],
  );

  const filterFields = useMemo<SmsFilterField[]>(
    () => [
      {
        type: "search",
        key: "keyword",
        label: "关键字",
        value: searchKeyword,
        placeholder: "风险标题、编号、来源、责任人",
        onChange: setSearchKeyword,
      },
      {
        type: "select",
        key: "status",
        label: "状态",
        value: statusFilter,
        options: statusOptions,
        onChange: setStatusFilter,
      },
      {
        type: "select",
        key: "source",
        label: "来源",
        value: sourceFilter,
        options: sourceOptions,
        onChange: setSourceFilter,
      },
    ],
    [searchKeyword, sourceFilter, sourceOptions, statusFilter, statusOptions],
  );

  function openRiskDetail(riskNo: string) {
    setSelectedRiskNo(riskNo);
    setDetailOpen(true);
  }

  async function refreshAfterAction(riskNo: string) {
    await loadData(riskNo);
    setSelectedRiskNo(riskNo);
    setDetailOpen(true);
    setDetailReloadKey((current) => current + 1);
  }

  async function handleCreateManualRisk() {
    if (!createForm.riskTitle.trim()) {
      setError("请填写风险标题");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const created = await smsApi.createRisk(createForm);
      setSuccess(`风险 ${created.riskNo} 已创建`);
      setCreateForm(emptyCreateForm);
      await refreshAfterAction(created.riskNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "手工创建风险失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateRiskFromReport() {
    if (!reportForm.reportNo?.trim()) {
      setError("请选择要转化的安全报告");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const created = await smsApi.createRiskFromReport(reportForm.reportNo, reportForm);
      setSuccess(`报告 ${reportForm.reportNo} 已转化为风险 ${created.riskNo}`);
      setReportForm(emptySourceForm);
      await refreshAfterAction(created.riskNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "报告转风险失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateRiskFromAudit() {
    if (!auditForm.findingNo?.trim()) {
      setError("请填写审核问题编号");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const created = await smsApi.createRiskFromAuditFinding(auditForm.findingNo, auditForm);
      setSuccess(`审核问题 ${auditForm.findingNo} 已转化为风险 ${created.riskNo}`);
      setAuditForm(emptySourceForm);
      await refreshAfterAction(created.riskNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "审核问题转风险失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleAssessmentSubmit() {
    if (!selectedRisk) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const updated = await smsApi.submitRiskAssessment(selectedRisk.riskNo, assessmentForm);
      setSuccess(`风险 ${updated.riskNo} 已提交评估`);
      await refreshAfterAction(updated.riskNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "风险评估提交失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleApprovalSubmit(approved: boolean) {
    if (!selectedRisk) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const updated = await smsApi.approveRisk(selectedRisk.riskNo, { approved, comment: approvalComment });
      setSuccess(`风险 ${updated.riskNo} 已${approved ? "通过" : "驳回"}高风险审批`);
      setApprovalComment("");
      await refreshAfterAction(updated.riskNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "高风险审批失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive() {
    if (!selectedRisk) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const archived = await smsApi.archiveRisk(selectedRisk.riskNo, { comment: archiveComment });
      setSuccess(`风险 ${archived.riskNo} 已归档`);
      setArchiveComment("");
      await refreshAfterAction(archived.riskNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "风险归档失败");
    } finally {
      setSaving(false);
    }
  }

  const canSubmitAssessment = selectedRisk && canAssessRisk && ["IDENTIFIED", "ASSESSING"].includes(selectedRisk.riskStatus);
  const canSubmitApproval = selectedRisk && canApproveRisk && selectedRisk.riskStatus === "APPROVAL_PENDING";
  const canSubmitArchive = selectedRisk && canArchiveRisk && selectedRisk.riskStatus === "REASSESSING";

  const riskColumns = useMemo<SmsTableColumn<RiskTableRow>[]>(
    () => [
      {
        key: "risk",
        title: "风险",
        width: 300,
        render: (risk) => (
          <button
            type="button"
            data-testid={`risk-row-${risk.riskNo}`}
            className="text-left"
            onClick={(event) => {
              event.stopPropagation();
              openRiskDetail(risk.riskNo);
            }}
          >
            <span className="block font-medium text-slate-950">{risk.riskTitle}</span>
            <span className="mt-1 block text-xs text-slate-500">{risk.riskNo}</span>
          </button>
        ),
      },
      {
        key: "source",
        title: "来源",
        width: 180,
        render: (risk) => (
          <div className="text-sm text-slate-600">
            <div>{getRiskSourceLabel(risk.sourceType)}</div>
            <div className="mt-1 text-xs text-slate-500">{risk.sourceNo || "-"}</div>
          </div>
        ),
      },
      {
        key: "level",
        title: "等级",
        width: 110,
        render: (risk) => getRiskLevelLabel(risk.riskLevel || ""),
      },
      {
        key: "status",
        title: "状态",
        width: 130,
        render: (risk) => <SmsStatusTag label={getRiskStatusLabel(risk.riskStatus)} tone={riskStatusTone(risk.riskStatus)} />,
      },
      {
        key: "owner",
        title: "责任人与负责人",
        width: 220,
        render: (risk) => (
          <div className="text-sm text-slate-600">
            <div>{risk.ownerDisplayName || risk.ownerUsername || "-"}</div>
            <div className="mt-1 text-xs text-slate-500">{risk.managerDisplayName || risk.managerUsername || "-"}</div>
          </div>
        ),
      },
      {
        key: "createdAt",
        title: "创建时间",
        width: 170,
        render: (risk) => formatDateTime(risk.createdAt),
      },
    ],
    [],
  );

  return (
    <div className="space-y-5 pb-20 lg:pb-6">
      {currentUserError ? <WorkNotice tone="warning">{currentUserError}</WorkNotice> : null}
      {error ? <WorkNotice tone="danger">{error}</WorkNotice> : null}
      {success ? <WorkNotice tone="success">{success}</WorkNotice> : null}

      <WorkSection className="p-0">
        <WorkSectionIntro
          title="风险台账"
          description="维护风险来源、评估状态、控制措施与复评归档。点击表格行查看详情和执行动作。"
          className="px-4 py-4"
          action={
            <SmsButton theme="light" type="tertiary" icon={<RefreshCw className="size-4" />} loading={loading} disabled={saving} onClick={() => void loadData(selectedRiskNo)}>
              刷新
            </SmsButton>
          }
        />
        <SmsTableToolbar
          meta={
            <div className="flex flex-wrap gap-2">
              <span>共 {risks.length} 项</span>
              <span>高风险 {risks.filter((item) => item.riskLevel === "HIGH").length} 项</span>
              <span>待审批 {risks.filter((item) => item.riskStatus === "APPROVAL_PENDING").length} 项</span>
              <span>待归档 {risks.filter((item) => item.riskStatus === "REASSESSING").length} 项</span>
            </div>
          }
        />
        <SmsFilterBar fields={filterFields} />
        <SmsDataTable
          rowKey="riskNo"
          columns={riskColumns}
          data={tableRisks}
          loading={loading}
          emptyText="当前没有匹配的风险记录。"
          selectedKey={selectedRiskNo}
          onRowSelect={(risk) => openRiskDetail(risk.riskNo)}
        />
      </WorkSection>

      <div className="grid gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
        <WorkRail>
          <WorkSection>
            <WorkSectionIntro title="风险创建入口" description="仅保留后端已有的手工创建、报告转风险、审核问题转风险。" />
            {!canCreateRisk ? <WorkNotice className="mt-4" tone="warning">当前用户没有创建风险权限。</WorkNotice> : null}

            <SmsFormSection title="手工创建风险" description="直接建立新的风险项，并指定责任人与管理负责人。">
              <div className="grid gap-3">
                <SmsTextInput label="风险标题" value={createForm.riskTitle} onChange={(riskTitle) => setCreateForm((current) => ({ ...current, riskTitle }))} placeholder="填写风险标题" testId="risk-create-title" />
                <SmsTextArea label="风险描述" value={createForm.description} onChange={(description) => setCreateForm((current) => ({ ...current, description }))} placeholder="填写风险描述" />
                <SmsSelect label="关联危险源" value={createForm.hazardNo || ""} onChange={(hazardNo) => setCreateForm((current) => ({ ...current, hazardNo }))} options={hazardOptions} testId="risk-create-hazard" />
                <SmsSelect
                  label="部门"
                  value={createForm.departmentCode || ""}
                  onChange={(departmentCode) => setCreateForm((current) => ({ ...current, departmentCode, officeCode: "" }))}
                  options={departmentOptions}
                  testId="risk-create-department"
                />
                <SmsSelect label="处室" value={createForm.officeCode || ""} onChange={(officeCode) => setCreateForm((current) => ({ ...current, officeCode }))} options={officeOptions} testId="risk-create-office" />
                <SmsSelect label="风险责任人" value={createForm.ownerUsername || ""} onChange={(ownerUsername) => setCreateForm((current) => ({ ...current, ownerUsername }))} options={ownerOptions} testId="risk-create-owner" />
                <SmsSelect label="审批负责人" value={createForm.managerUsername || ""} onChange={(managerUsername) => setCreateForm((current) => ({ ...current, managerUsername }))} options={managerOptions} testId="risk-create-manager" />
                <SmsButton data-testid="risk-create-submit" type="primary" theme="solid" loading={saving} disabled={!canCreateRisk} onClick={() => void handleCreateManualRisk()}>
                  创建风险
                </SmsButton>
              </div>
            </SmsFormSection>

            <SmsFormSection title="报告转风险" description="从安全信息报告生成风险项，保留来源报告编号。">
              <div className="grid gap-3">
                <SmsSelect label="安全报告" value={reportForm.reportNo || ""} onChange={(reportNo) => setReportForm((current) => ({ ...current, reportNo }))} options={reportOptions} testId="risk-from-report-select" />
                <SmsTextArea label="补充说明" value={reportForm.description || ""} onChange={(description) => setReportForm((current) => ({ ...current, description }))} placeholder="填写转风险补充说明" />
                <SmsButton data-testid="risk-from-report-submit" type="primary" theme="light" loading={saving} disabled={!canCreateRisk} onClick={() => void handleCreateRiskFromReport()}>
                  从报告创建风险
                </SmsButton>
              </div>
            </SmsFormSection>

            <SmsFormSection title="审核问题转风险" description="按审核问题编号转化为风险项。">
              <div className="grid gap-3">
                <SmsTextInput label="审核问题编号" value={auditForm.findingNo || ""} onChange={(findingNo) => setAuditForm((current) => ({ ...current, findingNo }))} placeholder="例如 AF-202604-0001" testId="risk-from-audit-id" />
                <SmsTextArea label="补充说明" value={auditForm.description || ""} onChange={(description) => setAuditForm((current) => ({ ...current, description }))} placeholder="填写转风险补充说明" />
                <SmsButton data-testid="risk-from-audit-submit" type="primary" theme="light" loading={saving} disabled={!canCreateRisk} onClick={() => void handleCreateRiskFromAudit()}>
                  从审核问题创建风险
                </SmsButton>
              </div>
            </SmsFormSection>
          </WorkSection>
        </WorkRail>

        <WorkSection>
          <WorkSectionIntro title="当前处理说明" description="风险详情和评估、审批、归档动作在右侧抽屉内处理，列表页保持筛选和追踪效率。" />
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <WorkNotice>风险评估：识别后由具备评估权限的用户提交严重度、可能性和说明。</WorkNotice>
            <WorkNotice>高风险审批：仅在待审批状态出现通过或驳回动作。</WorkNotice>
            <WorkNotice>复评归档：复评完成后由有权限用户归档关闭。</WorkNotice>
          </div>
        </WorkSection>
      </div>

      <SmsActionDrawer
        open={detailOpen}
        title={selectedRisk?.riskTitle ?? "风险详情"}
        description={selectedRisk ? `${selectedRisk.riskNo} / ${getRiskStatusLabel(selectedRisk.riskStatus)}` : "正在加载风险详情"}
        width={860}
        submitting={saving}
        onClose={() => setDetailOpen(false)}
      >
        {detailLoading ? <WorkNotice>正在加载风险详情</WorkNotice> : null}
        {!detailLoading && !selectedRisk ? <WorkNotice>请选择风险记录查看详情。</WorkNotice> : null}
        {selectedRisk ? (
          <>
            <SmsDetailSection title="基础信息" description="风险来源、归属、责任人和当前状态。">
              <SmsFieldGrid>
                <DetailField label="风险编号" value={selectedRisk.riskNo} />
                <DetailField label="风险标题" value={selectedRisk.riskTitle} />
                <DetailField label="当前状态" value={<SmsStatusTag label={getRiskStatusLabel(selectedRisk.riskStatus)} tone={riskStatusTone(selectedRisk.riskStatus)} />} />
                <DetailField label="风险等级" value={getRiskLevelLabel(selectedRisk.riskLevel)} />
                <DetailField label="来源对象" value={`${getRiskSourceLabel(selectedRisk.sourceType)} / ${selectedRisk.sourceNo || "-"}`} />
                <DetailField
                  label="归属单位"
                  value={`${selectedRisk.departmentCode ? unitNameMap.get(selectedRisk.departmentCode) ?? selectedRisk.departmentCode : "未指定部门"}${
                    selectedRisk.officeCode ? ` / ${unitNameMap.get(selectedRisk.officeCode) ?? selectedRisk.officeCode}` : ""
                  }`}
                />
                <DetailField label="责任人" value={selectedRisk.ownerDisplayName || selectedRisk.ownerUsername || "-"} />
                <DetailField label="审批负责人" value={selectedRisk.managerDisplayName || selectedRisk.managerUsername || "-"} />
                <DetailField label="创建时间" value={formatDateTime(selectedRisk.createdAt)} />
              </SmsFieldGrid>
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-sm leading-6 text-slate-600">
                {selectedRisk.description || "暂无风险描述"}
              </div>
            </SmsDetailSection>

            <SmsDetailSection title="评估记录">
              <div className="space-y-2">
                {selectedRisk.assessments.length === 0 ? (
                  <WorkNotice>暂无评估记录</WorkNotice>
                ) : (
                  selectedRisk.assessments.map((item) => (
                    <div key={item.assessmentNo} className="rounded-lg border border-slate-200 px-3 py-3 text-sm">
                      <div className="font-medium text-slate-950">{item.assessmentNo}</div>
                      <div className="mt-1 text-slate-500">
                        严重度 {item.severityScore} / 可能性 {item.likelihoodScore} / 等级 {getRiskLevelLabel(item.riskLevel)}
                      </div>
                      <div className="mt-1 text-slate-500">{item.assessmentComment || "暂无备注"}</div>
                    </div>
                  ))
                )}
              </div>
            </SmsDetailSection>

            <SmsDetailSection title="控制措施">
              <div className="space-y-2">
                {selectedRisk.actions.length === 0 ? (
                  <WorkNotice>暂无控制措施</WorkNotice>
                ) : (
                  selectedRisk.actions.map((item) => (
                    <div key={item.actionNo} className="rounded-lg border border-slate-200 px-3 py-3 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-slate-950">{item.actionTitle}</span>
                        <SmsStatusTag label={item.actionStatus} />
                      </div>
                      <div className="mt-1 text-slate-500">{item.actionNo}</div>
                      <div className="mt-1 text-slate-500">责任人：{item.responsibleDisplayName || item.responsibleUsername || "-"}</div>
                    </div>
                  ))
                )}
              </div>
            </SmsDetailSection>

            <SmsDetailSection title="复评记录">
              <div className="space-y-2">
                {selectedRisk.reviews.length === 0 ? (
                  <WorkNotice>暂无复评记录</WorkNotice>
                ) : (
                  selectedRisk.reviews.map((item) => (
                    <div key={item.reviewNo} className="rounded-lg border border-slate-200 px-3 py-3 text-sm">
                      <div className="font-medium text-slate-950">{item.reviewNo}</div>
                      <div className="mt-1 text-slate-500">残余等级：{getRiskLevelLabel(item.residualRiskLevel)}</div>
                      <div className="mt-1 text-slate-500">{item.reviewConclusion || "暂无结论"}</div>
                    </div>
                  ))
                )}
              </div>
            </SmsDetailSection>

            <SmsDetailSection title="提交风险评估" description="只在识别或评估中状态允许提交。">
              <div className="grid gap-3 md:grid-cols-2">
                <SmsSelect label="严重度" value={String(assessmentForm.severityScore)} onChange={(severityScore) => setAssessmentForm((current) => ({ ...current, severityScore: Number(severityScore) }))} options={scoreOptions("严重度")} testId="risk-assessment-severity" />
                <SmsSelect label="可能性" value={String(assessmentForm.likelihoodScore)} onChange={(likelihoodScore) => setAssessmentForm((current) => ({ ...current, likelihoodScore: Number(likelihoodScore) }))} options={scoreOptions("可能性")} testId="risk-assessment-likelihood" />
              </div>
              <div className="mt-3">
                <SmsTextArea label="评估说明" value={assessmentForm.assessmentComment || ""} onChange={(assessmentComment) => setAssessmentForm((current) => ({ ...current, assessmentComment }))} placeholder="填写评估说明" />
              </div>
              <SmsButton data-testid="risk-assessment-submit" className="mt-3" type="primary" theme="solid" loading={saving} disabled={!canSubmitAssessment} onClick={() => void handleAssessmentSubmit()}>
                提交评估
              </SmsButton>
            </SmsDetailSection>

            <SmsDetailSection title="高风险审批" description="只在待高风险审批状态允许审批。">
              <SmsTextArea label="审批说明" value={approvalComment} onChange={setApprovalComment} placeholder="填写审批说明" testId="risk-approval-comment" />
              <div className="mt-3 flex flex-wrap gap-2">
                <SmsButton data-testid="risk-approval-approve" type="primary" theme="solid" loading={saving} disabled={!canSubmitApproval} onClick={() => void handleApprovalSubmit(true)}>
                  审批通过
                </SmsButton>
                <SmsButton data-testid="risk-approval-reject" type="tertiary" theme="light" loading={saving} disabled={!canSubmitApproval} onClick={() => void handleApprovalSubmit(false)}>
                  驳回重评
                </SmsButton>
              </div>
            </SmsDetailSection>

            <SmsDetailSection title="风险归档" description="只在复评阶段允许归档关闭。">
              <SmsTextArea label="归档说明" value={archiveComment} onChange={setArchiveComment} placeholder="填写归档说明" />
              <SmsButton data-testid="risk-archive-submit" className="mt-3" type="primary" theme="solid" loading={saving} disabled={!canSubmitArchive} onClick={() => void handleArchive()}>
                归档风险
              </SmsButton>
            </SmsDetailSection>
          </>
        ) : null}
      </SmsActionDrawer>
    </div>
  );
}

import { useEffect, useMemo, useState } from "react";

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
  type SmsStatusTone,
  type SmsTableColumn,
} from "@/components/sms";
import { getAuditPlanStatusLabel } from "@/lib/audit-display";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { smsApi } from "@/lib/sms-api";
import type { AuditPlanPayload, AuditPlanSummary, AuditTemplateSummary, CompanyUnitNode, CurrentUser, UserOption } from "@/lib/sms-types";

interface AuditPlansPageProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
}

const emptyForm: AuditPlanPayload = {
  planTitle: "",
  planType: "专项",
  templateNo: "",
  departmentCode: "",
  officeCode: "",
  ownerUsername: "",
  description: "",
};

function flattenUnits(nodes: CompanyUnitNode[]): CompanyUnitNode[] {
  return nodes.flatMap((node) => [node, ...flattenUnits(node.children ?? [])]);
}

const dateTimeFormatter = new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short" });

function formatDateTime(value?: string | null) {
  if (!value) {
    return "-";
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : dateTimeFormatter.format(parsed);
}

function statusTone(status: string): SmsStatusTone {
  switch ((status || "").toUpperCase()) {
    case "RELEASED":
    case "IN_PROGRESS":
      return "warning";
    case "COMPLETED":
      return "success";
    case "VOIDED":
      return "danger";
    default:
      return "default";
  }
}

function DetailItem({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="space-y-1">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className="text-sm text-slate-900">{String(value || "-")}</div>
    </div>
  );
}

type AuditPlanTableRow = AuditPlanSummary & { id?: string | number };

export function AuditPlansPage({ currentUserError, permissions }: AuditPlansPageProps) {
  const [plans, setPlans] = useState<AuditPlanSummary[]>([]);
  const [templates, setTemplates] = useState<AuditTemplateSummary[]>([]);
  const [units, setUnits] = useState<CompanyUnitNode[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedPlanNo, setSelectedPlanNo] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingPlanNo, setEditingPlanNo] = useState("");
  const [form, setForm] = useState<AuditPlanPayload>(emptyForm);
  const [comment, setComment] = useState("");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const canEdit = permissions.has(SMS_PERMISSIONS.auditPlanEdit);

  async function loadPlans(preferredPlanNo?: string) {
    setLoading(true);
    setError("");
    try {
      const planData = await smsApi.listAuditPlans();
      setPlans(planData);
      const nextPlanNo = preferredPlanNo && planData.some((item) => item.planNo === preferredPlanNo) ? preferredPlanNo : selectedPlanNo;
      if (nextPlanNo) {
        setSelectedPlanNo(nextPlanNo);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "审核计划加载失败");
      setPlans([]);
      setSelectedPlanNo("");
    } finally {
      setLoading(false);
    }
  }

  async function loadLookups() {
    if (!canEdit || lookupLoading || (templates.length > 0 && units.length > 0 && users.length > 0)) {
      return;
    }
    setLookupLoading(true);
    setError("");
    try {
      const [templateData, unitData, userData] = await Promise.all([smsApi.listAuditTemplates(), smsApi.listCompanyStructure(), smsApi.listUsers()]);
      setTemplates(templateData);
      setUnits(unitData);
      setUsers(userData.filter((user) => user.status !== "I"));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "审核计划候选数据加载失败");
    } finally {
      setLookupLoading(false);
    }
  }

  useEffect(() => {
    void loadPlans();
  }, []);

  const flattenedUnits = useMemo(() => flattenUnits(units), [units]);
  const unitNameMap = useMemo(() => new Map(flattenedUnits.map((item) => [item.unitCode, item.unitName])), [flattenedUnits]);
  const departments = useMemo(() => flattenedUnits.filter((item) => item.unitType === "DEPARTMENT"), [flattenedUnits]);
  const offices = useMemo(
    () => flattenedUnits.filter((item) => item.unitType === "OFFICE" && (!form.departmentCode || item.parentUnitCode === form.departmentCode)),
    [flattenedUnits, form.departmentCode],
  );
  const selectedPlan = useMemo(() => plans.find((item) => item.planNo === selectedPlanNo) ?? null, [plans, selectedPlanNo]);
  const filteredPlans = useMemo(() => {
    const keyword = searchKeyword.trim().toLowerCase();
    return plans.filter((plan) => {
      const matchesKeyword =
        !keyword ||
        [plan.planNo, plan.planTitle, plan.planType, plan.ownerDisplayName, plan.ownerUsername, plan.templateName].filter(Boolean).join(" ").toLowerCase().includes(keyword);
      const matchesStatus = statusFilter === "ALL" || plan.planStatus === statusFilter;
      return matchesKeyword && matchesStatus;
    });
  }, [plans, searchKeyword, statusFilter]);
  const summaryItems = [
    { label: "计划总数", value: plans.length },
    { label: "草稿", value: plans.filter((item) => item.planStatus === "DRAFT").length },
    { label: "执行中", value: plans.filter((item) => item.planStatus === "IN_PROGRESS").length },
  ];

  function unitLabel(unitCode: string) {
    if (!unitCode) {
      return "未指定";
    }
    return unitNameMap.has(unitCode) ? `${unitNameMap.get(unitCode)}（${unitCode}）` : unitCode;
  }

  function openCreateDrawer() {
    setEditingPlanNo("");
    setForm(emptyForm);
    setComment("");
    setError("");
    setSuccess("");
    setDetailOpen(false);
    setFormOpen(true);
    void loadLookups();
  }

  function openEditDrawer(plan: AuditPlanSummary) {
    setEditingPlanNo(plan.planNo);
    setSelectedPlanNo(plan.planNo);
    setForm({
      planTitle: plan.planTitle,
      planType: plan.planType,
      templateNo: plan.templateNo || "",
      departmentCode: plan.departmentCode || "",
      officeCode: plan.officeCode || "",
      ownerUsername: plan.ownerUsername || "",
      description: "",
    });
    setComment("");
    setError("");
    setSuccess("");
    setDetailOpen(false);
    setFormOpen(true);
    void loadLookups();
  }

  async function handleSubmit() {
    if (!form.planTitle?.trim()) {
      setError("请填写审核计划标题");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const payload = {
        ...form,
        templateNo: form.templateNo || undefined,
        departmentCode: form.departmentCode || undefined,
        officeCode: form.officeCode || undefined,
        ownerUsername: form.ownerUsername || undefined,
        description: form.description || undefined,
      };
      const saved = editingPlanNo ? await smsApi.updateAuditPlan(editingPlanNo, payload) : await smsApi.createAuditPlan(payload);
      setSuccess(`审核计划 ${saved.planNo} 已${editingPlanNo ? "更新" : "创建"}`);
      setEditingPlanNo("");
      setForm(emptyForm);
      setFormOpen(false);
      setSelectedPlanNo(saved.planNo);
      setDetailOpen(true);
      await loadPlans(saved.planNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "审核计划保存失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleRelease() {
    if (!selectedPlan) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const released = await smsApi.releaseAuditPlan(selectedPlan.planNo, comment);
      setComment("");
      setSuccess(`审核计划 ${released.planNo} 已发布`);
      await loadPlans(released.planNo);
    } catch (releaseError) {
      setError(releaseError instanceof Error ? releaseError.message : "审核计划发布失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleClosePlan() {
    if (!selectedPlan) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const closed = await smsApi.closeAuditPlan(selectedPlan.planNo, comment);
      setComment("");
      setSuccess(`审核计划 ${closed.planNo} 已关闭`);
      await loadPlans(closed.planNo);
    } catch (closeError) {
      setError(closeError instanceof Error ? closeError.message : "审核计划关闭失败");
    } finally {
      setSaving(false);
    }
  }

  const columns: SmsTableColumn<AuditPlanTableRow>[] = [
    {
      key: "planTitle",
      title: "审核计划",
      width: 300,
      render: (plan) => (
        <div className="space-y-1">
          <div className="font-medium text-slate-950">{plan.planTitle}</div>
          <div className="text-xs text-slate-500">{plan.planNo}</div>
        </div>
      ),
    },
    {
      key: "planType",
      title: "类型 / 模板",
      width: 260,
      render: (plan) => (
        <div className="space-y-1 text-sm">
          <div>{plan.planType}</div>
          <div className="text-slate-500">{plan.templateName || plan.templateNo || "未绑定"}</div>
        </div>
      ),
    },
    {
      key: "owner",
      title: "负责人",
      width: 180,
      render: (plan) => <span className="text-sm text-slate-600">{plan.ownerDisplayName || plan.ownerUsername || "未指定"}</span>,
    },
    {
      key: "status",
      title: "状态",
      width: 120,
      render: (plan) => <SmsStatusTag label={getAuditPlanStatusLabel(plan.planStatus)} tone={statusTone(plan.planStatus)} />,
    },
    {
      key: "executionCount",
      title: "执行次数",
      width: 100,
      render: (plan) => <span className="text-sm text-slate-600">{plan.executionCount}</span>,
    },
    {
      key: "createdAt",
      title: "创建时间",
      width: 180,
      render: (plan) => <span className="text-sm text-slate-600">{formatDateTime(plan.createdAt)}</span>,
    },
  ];

  return (
    <div className="space-y-5 pb-20 lg:pb-6">
      <section className="grid border-y border-slate-200 bg-white md:grid-cols-3">
        {summaryItems.map((item) => (
          <div key={item.label} className="border-b border-slate-200 px-5 py-4 md:border-b-0 md:border-r last:md:border-r-0">
            <div className="text-xs font-medium text-slate-500">{item.label}</div>
            <div className="mt-1 text-2xl font-semibold text-slate-950">{item.value}</div>
          </div>
        ))}
      </section>

      {currentUserError ? <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">{currentUserError}</div> : null}
      {error ? <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}
      {success ? <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div> : null}

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <SmsFilterBar
          fields={[
            { type: "search", key: "keyword", label: "关键词", value: searchKeyword, placeholder: "计划、模板、负责人或编号", onChange: setSearchKeyword },
            {
              type: "select",
              key: "status",
              label: "状态",
              value: statusFilter,
              options: [
                { label: "全部状态", value: "ALL" },
                ...Array.from(new Set(plans.map((item) => item.planStatus))).map((status) => ({ label: getAuditPlanStatusLabel(status), value: status })),
              ],
              onChange: setStatusFilter,
            },
          ]}
        />
        <SmsTableToolbar
          meta={`共 ${filteredPlans.length} 条审核计划`}
          primaryActions={canEdit ? [{ key: "create", label: "新建计划", variant: "primary", onClick: openCreateDrawer }] : []}
          secondaryActions={[{ key: "refresh", label: "刷新", loading, disabled: saving, onClick: () => void loadPlans(selectedPlanNo) }]}
        />
        <SmsDataTable<AuditPlanTableRow>
          rowKey={(plan) => plan.planNo}
          columns={columns}
          data={filteredPlans}
          loading={loading}
          emptyText="当前没有匹配的审核计划。"
          selectedKey={selectedPlanNo}
          onRowSelect={(plan) => {
            setSelectedPlanNo(plan.planNo);
            setDetailOpen(true);
          }}
        />
      </section>

      <SmsActionDrawer
        open={Boolean(selectedPlan && detailOpen && !formOpen)}
        title={selectedPlan?.planTitle ?? "审核计划详情"}
        description={selectedPlan?.planNo}
        width={660}
        submitting={saving}
        onClose={() => setDetailOpen(false)}
      >
        {selectedPlan ? (
          <>
            <SmsDetailSection title="计划信息">
              <SmsFieldGrid className="sm:grid-cols-3">
                <DetailItem label="计划编号" value={selectedPlan.planNo} />
                <DetailItem label="计划状态" value={getAuditPlanStatusLabel(selectedPlan.planStatus)} />
                <DetailItem label="计划类型" value={selectedPlan.planType} />
                <DetailItem label="检查模板" value={selectedPlan.templateName || selectedPlan.templateNo || "未绑定"} />
                <DetailItem label="负责人" value={selectedPlan.ownerDisplayName || selectedPlan.ownerUsername || "未指定"} />
                <DetailItem label="执行次数" value={selectedPlan.executionCount} />
              </SmsFieldGrid>
            </SmsDetailSection>
            <SmsDetailSection title="适用范围">
              <SmsFieldGrid>
                <DetailItem label="部门" value={unitLabel(selectedPlan.departmentCode)} />
                <DetailItem label="处室" value={unitLabel(selectedPlan.officeCode)} />
              </SmsFieldGrid>
            </SmsDetailSection>
            <SmsFormSection title="计划动作" description="发布或关闭计划沿用现有后端流程。">
              <SmsTextArea label="发布或关闭备注" value={comment} minRows={3} onChange={setComment} />
              <div className="flex flex-wrap gap-2">
                <SmsButton data-testid="audit-plan-release" type="primary" disabled={!canEdit || saving || selectedPlan.planStatus !== "DRAFT"} loading={saving} onClick={() => void handleRelease()}>
                  发布计划
                </SmsButton>
                <SmsButton type="tertiary" theme="light" disabled={!canEdit || saving} onClick={() => openEditDrawer(selectedPlan)}>
                  编辑计划
                </SmsButton>
                <SmsButton data-testid="audit-plan-close" type="tertiary" theme="light" disabled={!canEdit || saving || !["RELEASED", "IN_PROGRESS"].includes(selectedPlan.planStatus)} onClick={() => void handleClosePlan()}>
                  关闭计划
                </SmsButton>
              </div>
            </SmsFormSection>
          </>
        ) : null}
      </SmsActionDrawer>

      <SmsActionDrawer
        open={formOpen}
        title={editingPlanNo ? `编辑计划 ${editingPlanNo}` : "新建审核计划"}
        description="填写审核计划名称、类型、适用范围和负责人，可选择绑定检查模板。"
        width={640}
        submitting={saving || lookupLoading}
        onClose={() => setFormOpen(false)}
        actions={[
          { key: "cancel", label: "取消", disabled: saving, onClick: () => setFormOpen(false) },
          { key: "submit", label: editingPlanNo ? "保存更新" : "创建计划", variant: "primary", loading: saving, testId: "audit-plan-submit", onClick: () => void handleSubmit() },
        ]}
      >
        <SmsFormSection title="计划维护">
          <SmsTextInput label="审核计划标题" required value={form.planTitle || ""} testId="audit-plan-title" onChange={(value) => setForm((current) => ({ ...current, planTitle: value }))} />
          <SmsFieldGrid>
            <SmsSelect
              label="计划类型"
              value={form.planType || "专项"}
              testId="audit-plan-type"
              options={["年度", "季度", "专项", "临时"].map((value) => ({ label: value, value }))}
              onChange={(value) => setForm((current) => ({ ...current, planType: value }))}
            />
            <SmsSelect
              label="检查模板"
              value={form.templateNo || ""}
              loading={lookupLoading}
              testId="audit-plan-template"
              options={[
                { label: "未绑定", value: "" },
                ...templates
                  .filter((template) => template.templateStatus === "ACTIVE" || template.templateNo === form.templateNo)
                  .map((template) => ({ label: `${template.templateName}（${template.templateNo}）`, value: template.templateNo })),
              ]}
              onChange={(value) => setForm((current) => ({ ...current, templateNo: value }))}
            />
          </SmsFieldGrid>
          <SmsFieldGrid>
            <SmsSelect
              label="适用部门"
              value={form.departmentCode || ""}
              loading={lookupLoading}
              testId="audit-plan-department"
              options={[{ label: "未指定", value: "" }, ...departments.map((department) => ({ label: `${department.unitName}（${department.unitCode}）`, value: department.unitCode }))]}
              onChange={(value) => setForm((current) => ({ ...current, departmentCode: value, officeCode: "" }))}
            />
            <SmsSelect
              label="适用处室"
              value={form.officeCode || ""}
              loading={lookupLoading}
              testId="audit-plan-office"
              options={[{ label: "未指定", value: "" }, ...offices.map((office) => ({ label: `${office.unitName}（${office.unitCode}）`, value: office.unitCode }))]}
              onChange={(value) => setForm((current) => ({ ...current, officeCode: value }))}
            />
          </SmsFieldGrid>
          <SmsSelect
            label="计划负责人"
            value={form.ownerUsername || ""}
            loading={lookupLoading}
            testId="audit-plan-owner"
            options={[{ label: "未指定", value: "" }, ...users.map((user) => ({ label: `${user.displayName}（${user.username}）`, value: user.username }))]}
            onChange={(value) => setForm((current) => ({ ...current, ownerUsername: value }))}
          />
          <SmsTextArea label="计划说明" value={form.description || ""} minRows={4} onChange={(value) => setForm((current) => ({ ...current, description: value }))} />
        </SmsFormSection>
      </SmsActionDrawer>
    </div>
  );
}

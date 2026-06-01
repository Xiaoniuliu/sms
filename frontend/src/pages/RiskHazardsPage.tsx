import { useEffect, useMemo, useState } from "react";

import {
  SmsActionDrawer,
  SmsButton,
  SmsDataTable,
  SmsDateTimeInput,
  SmsDetailSection,
  SmsFilterBar,
  SmsFieldGrid,
  SmsFormSection,
  SmsPageHeader,
  SmsSelect,
  SmsStatusTag,
  SmsTableToolbar,
  SmsTextArea,
  SmsTextInput,
  type SmsTableColumn,
} from "@/components/sms";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { smsApi } from "@/lib/sms-api";
import type { CompanyUnitNode, HazardSourceSummary, HazardUpsertPayload } from "@/lib/sms-types";

function flattenUnits(nodes: CompanyUnitNode[]): CompanyUnitNode[] {
  return nodes.flatMap((node) => [node, ...flattenUnits(node.children ?? [])]);
}

const emptyForm: HazardUpsertPayload = {
  hazardName: "",
  hazardCategory: "",
  hazardScene: "",
  hazardDescription: "",
  possibleConsequences: "",
  discoveryDate: "",
  preProbability: undefined,
  preSeverity: undefined,
  controlMeasures: "",
  postProbability: undefined,
  postSeverity: undefined,
  completionDate: "",
  source: "",
  responsibleSystem: "",
  nextReview: "",
  implementationStatus: "",
  responsiblePerson: "",
  departmentCode: "",
  officeCode: "",
  description: "",
  status: "ACTIVE",
};

const dateTimeFormatter = new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short" });

function formatDateTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value || "-" : dateTimeFormatter.format(date);
}

function statusLabel(status: string) {
  return status === "DISABLED" ? "停用" : "启用";
}

function statusTone(status: string) {
  return status === "DISABLED" ? "default" : "success";
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className="text-sm text-slate-900">{value || "-"}</div>
    </div>
  );
}

function formatOptionalDateTime(value?: string | null) {
  return value ? formatDateTime(value) : "-";
}

function formatRiskValue(score?: number | null, level?: string) {
  const scoreLabel = score == null ? "-" : String(score);
  return level ? `${scoreLabel} / ${level}` : scoreLabel;
}

function toOptionalNumber(value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : undefined;
}

interface RiskHazardsPageProps {
  permissions: Set<SmsPermission>;
}

type HazardTableRow = HazardSourceSummary & { id?: string | number };

export function RiskHazardsPage({ permissions }: RiskHazardsPageProps) {
  const canEdit = permissions.has(SMS_PERMISSIONS.riskHazardEdit);
  const [hazards, setHazards] = useState<HazardSourceSummary[]>([]);
  const [units, setUnits] = useState<CompanyUnitNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [unitsLoading, setUnitsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedHazardNo, setSelectedHazardNo] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingHazardNo, setEditingHazardNo] = useState("");
  const [form, setForm] = useState<HazardUpsertPayload>(emptyForm);

  async function loadHazards() {
    setLoading(true);
    setError("");
    try {
      setHazards(await smsApi.listRiskHazards());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "危险源库加载失败");
    } finally {
      setLoading(false);
    }
  }

  async function ensureUnitsLoaded() {
    if (units.length > 0 || unitsLoading) {
      return;
    }
    setUnitsLoading(true);
    try {
      setUnits(await smsApi.listCompanyStructure());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "组织结构加载失败");
    } finally {
      setUnitsLoading(false);
    }
  }

  useEffect(() => {
    void loadHazards();
  }, []);

  const flattenedUnits = useMemo(() => flattenUnits(units), [units]);
  const unitNameMap = useMemo(() => new Map(flattenedUnits.map((unit) => [unit.unitCode, unit.unitName])), [flattenedUnits]);
  const departments = useMemo(() => flattenedUnits.filter((unit) => unit.unitType === "DEPARTMENT"), [flattenedUnits]);
  const offices = useMemo(
    () => flattenedUnits.filter((unit) => unit.unitType === "OFFICE" && (!form.departmentCode || unit.parentUnitCode === form.departmentCode)),
    [flattenedUnits, form.departmentCode],
  );
  const selectedHazard = useMemo(() => hazards.find((hazard) => hazard.hazardNo === selectedHazardNo) ?? null, [hazards, selectedHazardNo]);
  const visibleHazards = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return hazards.filter((hazard) => {
      if (statusFilter !== "ALL" && hazard.status !== statusFilter) {
        return false;
      }
      if (!keyword) {
        return true;
      }
      return [hazard.hazardNo, hazard.hazardName, hazard.hazardCategory, hazard.hazardScene, hazard.hazardDescription, hazard.responsibleSystem, hazard.responsiblePerson, hazard.departmentCode, hazard.officeCode, hazard.description]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(keyword));
    });
  }, [hazards, search, statusFilter]);

  const summaryItems = useMemo(
    () => [
      { label: "危险源总数", value: hazards.length },
      { label: "启用", value: hazards.filter((item) => item.status === "ACTIVE").length },
      { label: "停用", value: hazards.filter((item) => item.status === "DISABLED").length },
    ],
    [hazards],
  );

  function unitLabel(unitCode: string) {
    if (!unitCode) {
      return "未指定";
    }
    return unitNameMap.has(unitCode) ? `${unitNameMap.get(unitCode)}（${unitCode}）` : unitCode;
  }

  function openCreateDrawer() {
    setEditingHazardNo("");
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setFormOpen(true);
    void ensureUnitsLoaded();
  }

  function openEditDrawer(hazard: HazardSourceSummary) {
    setEditingHazardNo(hazard.hazardNo);
    setForm({
      hazardName: hazard.hazardName,
      hazardCategory: hazard.hazardCategory,
      hazardScene: hazard.hazardScene,
      hazardDescription: hazard.hazardDescription || "",
      discoveryDate: hazard.discoveryDate || "",
      possibleConsequences: hazard.possibleConsequences || "",
      preProbability: hazard.preProbability ?? undefined,
      preSeverity: hazard.preSeverity ?? undefined,
      controlMeasures: hazard.controlMeasures || "",
      postProbability: hazard.postProbability ?? undefined,
      postSeverity: hazard.postSeverity ?? undefined,
      completionDate: hazard.completionDate || "",
      source: hazard.source || "",
      responsibleSystem: hazard.responsibleSystem || "",
      nextReview: hazard.nextReview || "",
      implementationStatus: hazard.implementationStatus || "",
      responsiblePerson: hazard.responsiblePerson || "",
      departmentCode: hazard.departmentCode || "",
      officeCode: hazard.officeCode || "",
      description: hazard.description || "",
      status: hazard.status || "ACTIVE",
    });
    setDetailOpen(false);
    setError("");
    setSuccess("");
    setFormOpen(true);
    void ensureUnitsLoaded();
  }

  function closeFormDrawer() {
    if (saving) {
      return;
    }
    setFormOpen(false);
    setEditingHazardNo("");
    setForm(emptyForm);
  }

  async function handleSubmit() {
    if (!form.hazardName?.trim() || !form.hazardCategory?.trim() || !form.hazardScene?.trim()) {
      setError("请填写危险源名称、类别和适用场景");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      if (editingHazardNo) {
        const updated = await smsApi.updateRiskHazard(editingHazardNo, form);
        setSuccess(`危险源 ${updated.hazardNo} 已更新`);
      } else {
        const created = await smsApi.createRiskHazard(form);
        setSuccess(`危险源 ${created.hazardNo} 已创建`);
      }
      setFormOpen(false);
      setEditingHazardNo("");
      setForm(emptyForm);
      await loadHazards();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "危险源保存失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleDisable(hazardNo: string) {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const disabled = await smsApi.disableRiskHazard(hazardNo);
      setSuccess(`危险源 ${disabled.hazardNo} 已停用`);
      await loadHazards();
    } catch (disableError) {
      setError(disableError instanceof Error ? disableError.message : "危险源停用失败");
    } finally {
      setSaving(false);
    }
  }

  const columns: SmsTableColumn<HazardTableRow>[] = [
    {
      key: "hazardName",
      title: "危险源",
      width: 260,
      render: (hazard) => (
        <div className="space-y-1">
          <div className="font-medium text-slate-950">{hazard.hazardName}</div>
          <div className="text-xs text-slate-500">{hazard.hazardNo}</div>
        </div>
      ),
    },
    {
      key: "category",
      title: "类别 / 场景",
      width: 280,
      render: (hazard) => (
        <div className="space-y-1 text-sm">
          <div>{hazard.hazardCategory}</div>
          <div className="text-slate-500">{hazard.hazardScene}</div>
        </div>
      ),
    },
    {
      key: "unit",
      title: "系统 / 来源",
      width: 240,
      render: (hazard) => (
        <div className="space-y-1 text-sm">
          <div>{hazard.responsibleSystem || unitLabel(hazard.departmentCode)}</div>
          <div className="text-slate-500">{hazard.source || unitLabel(hazard.officeCode)}</div>
        </div>
      ),
    },
    {
      key: "preRisk",
      title: "缓解前风险",
      width: 150,
      render: (hazard) => (
        <div className="space-y-1 text-sm">
          <div>{formatRiskValue(hazard.preRiskScore, hazard.preRiskLevel)}</div>
          <div className="text-xs text-slate-500">
            P {hazard.preProbability ?? "-"} / S {hazard.preSeverity ?? "-"}
          </div>
        </div>
      ),
    },
    {
      key: "postRisk",
      title: "缓解后风险",
      width: 150,
      render: (hazard) => (
        <div className="space-y-1 text-sm">
          <div>{formatRiskValue(hazard.postRiskScore, hazard.postRiskLevel)}</div>
          <div className="text-xs text-slate-500">
            P {hazard.postProbability ?? "-"} / S {hazard.postSeverity ?? "-"}
          </div>
        </div>
      ),
    },
    {
      key: "nextReview",
      title: "下次复查",
      width: 150,
      render: (hazard) => <span className="text-sm text-slate-600">{formatOptionalDateTime(hazard.nextReview)}</span>,
    },
    {
      key: "status",
      title: "状态",
      width: 100,
      render: (hazard) => <SmsStatusTag label={statusLabel(hazard.status)} tone={statusTone(hazard.status)} />,
    },
    {
      key: "createdAt",
      title: "创建时间",
      width: 180,
      render: (hazard) => <span className="text-sm text-slate-600">{formatDateTime(hazard.createdAt)}</span>,
    },
    {
      key: "actions",
      title: "操作",
      width: 160,
      render: (hazard) =>
        canEdit ? (
          <div className="flex items-center gap-2" onClick={(event) => event.stopPropagation()}>
            <SmsButton size="small" theme="light" type="tertiary" onClick={() => openEditDrawer(hazard)}>
              编辑
            </SmsButton>
            <SmsButton size="small" theme="light" type="tertiary" disabled={hazard.status === "DISABLED" || saving} onClick={() => void handleDisable(hazard.hazardNo)}>
              停用
            </SmsButton>
          </div>
        ) : (
          <span className="text-xs text-slate-400">只读</span>
        ),
    },
  ];

  return (
    <div className="space-y-5 pb-20 lg:pb-6">
      <SmsPageHeader title="危险源库" description="维护危险源名称、类别、适用场景和归属部门，为风险识别提供标准化基础数据。" />

      <section className="grid border-y border-slate-200 bg-white md:grid-cols-3">
        {summaryItems.map((item) => (
          <div key={item.label} className="border-b border-slate-200 px-5 py-4 md:border-b-0 md:border-r last:md:border-r-0">
            <div className="text-xs font-medium text-slate-500">{item.label}</div>
            <div className="mt-1 text-2xl font-semibold text-slate-950">{item.value}</div>
          </div>
        ))}
      </section>

      {error ? <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}
      {success ? <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div> : null}

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <SmsFilterBar
          fields={[
            { type: "search", key: "keyword", label: "关键词", value: search, placeholder: "编号、名称、类别、场景", onChange: setSearch },
            {
              type: "select",
              key: "status",
              label: "状态",
              value: statusFilter,
              options: [
                { label: "全部状态", value: "ALL" },
                { label: "启用", value: "ACTIVE" },
                { label: "停用", value: "DISABLED" },
              ],
              onChange: setStatusFilter,
            },
          ]}
        />
        <SmsTableToolbar
          meta={`共 ${visibleHazards.length} 条危险源`}
          primaryActions={canEdit ? [{ key: "create", label: "新增危险源", variant: "primary", onClick: openCreateDrawer }] : []}
          secondaryActions={[{ key: "refresh", label: "刷新", loading, disabled: saving, onClick: () => void loadHazards() }]}
        />
        <SmsDataTable<HazardTableRow>
          rowKey={(hazard) => hazard.hazardNo}
          columns={columns}
          data={visibleHazards}
          loading={loading}
          emptyText="当前没有匹配的危险源。"
          selectedKey={selectedHazardNo}
          onRowSelect={(hazard) => {
            setSelectedHazardNo(hazard.hazardNo);
            setDetailOpen(true);
          }}
        />
      </section>

      <SmsActionDrawer
        open={Boolean(selectedHazard && detailOpen && !formOpen)}
        title={selectedHazard ? selectedHazard.hazardName : "危险源详情"}
        description={selectedHazard?.hazardNo}
        width={560}
        onClose={() => setDetailOpen(false)}
        actions={
          selectedHazard && canEdit
            ? [
                { key: "edit", label: "编辑", variant: "primary", onClick: () => openEditDrawer(selectedHazard) },
                {
                  key: "disable",
                  label: "停用",
                  disabled: selectedHazard.status === "DISABLED" || saving,
                  loading: saving,
                  onClick: () => void handleDisable(selectedHazard.hazardNo),
                },
              ]
            : []
        }
      >
        {selectedHazard ? (
          <>
            <SmsDetailSection title="基础信息">
              <SmsFieldGrid>
                <DetailItem label="危险源编号" value={selectedHazard.hazardNo} />
                <DetailItem label="危险源名称" value={selectedHazard.hazardName} />
                <DetailItem label="类别" value={selectedHazard.hazardCategory} />
                <DetailItem label="适用场景" value={selectedHazard.hazardScene} />
                <DetailItem label="发现日期" value={formatOptionalDateTime(selectedHazard.discoveryDate)} />
                <DetailItem label="来源" value={selectedHazard.source || "-"} />
                <DetailItem label="状态" value={statusLabel(selectedHazard.status)} />
                <DetailItem label="创建时间" value={formatDateTime(selectedHazard.createdAt)} />
              </SmsFieldGrid>
            </SmsDetailSection>
            <SmsDetailSection title="危险源与后果">
              <div className="space-y-4">
                <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{selectedHazard.hazardDescription || "暂无危险源描述"}</p>
                <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{selectedHazard.possibleConsequences || "暂无可能后果"}</p>
              </div>
            </SmsDetailSection>
            <SmsDetailSection title="风险控制">
              <SmsFieldGrid>
                <DetailItem label="缓解前概率" value={selectedHazard.preProbability == null ? "-" : String(selectedHazard.preProbability)} />
                <DetailItem label="缓解前严重度" value={selectedHazard.preSeverity == null ? "-" : String(selectedHazard.preSeverity)} />
                <DetailItem label="缓解前风险值/等级" value={formatRiskValue(selectedHazard.preRiskScore, selectedHazard.preRiskLevel)} />
                <DetailItem label="缓解后概率" value={selectedHazard.postProbability == null ? "-" : String(selectedHazard.postProbability)} />
                <DetailItem label="缓解后严重度" value={selectedHazard.postSeverity == null ? "-" : String(selectedHazard.postSeverity)} />
                <DetailItem label="缓解后风险值/等级" value={formatRiskValue(selectedHazard.postRiskScore, selectedHazard.postRiskLevel)} />
              </SmsFieldGrid>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-700">{selectedHazard.controlMeasures || "暂无控制措施"}</p>
            </SmsDetailSection>
            <SmsDetailSection title="归属组织">
              <SmsFieldGrid>
                <DetailItem label="归属部门" value={unitLabel(selectedHazard.departmentCode)} />
                <DetailItem label="归属处室" value={unitLabel(selectedHazard.officeCode)} />
                <DetailItem label="责任系统" value={selectedHazard.responsibleSystem || "-"} />
                <DetailItem label="责任人" value={selectedHazard.responsiblePerson || "-"} />
                <DetailItem label="完成日期" value={formatOptionalDateTime(selectedHazard.completionDate)} />
                <DetailItem label="下次复查" value={formatOptionalDateTime(selectedHazard.nextReview)} />
                <DetailItem label="实施状态" value={selectedHazard.implementationStatus || "-"} />
              </SmsFieldGrid>
            </SmsDetailSection>
            <SmsDetailSection title="说明">
              <p className="text-sm leading-6 text-slate-700">{selectedHazard.description || "暂无补充说明"}</p>
            </SmsDetailSection>
          </>
        ) : null}
      </SmsActionDrawer>

      <SmsActionDrawer
        open={formOpen}
        title={editingHazardNo ? `编辑危险源 ${editingHazardNo}` : "新增危险源"}
        description="填写危险源基本信息，并指定适用部门、处室和描述说明。"
        width={620}
        submitting={saving}
        onClose={closeFormDrawer}
        actions={[
          { key: "cancel", label: "取消", disabled: saving, onClick: closeFormDrawer },
          { key: "submit", label: editingHazardNo ? "保存更新" : "创建危险源", variant: "primary", loading: saving, testId: "risk-hazard-submit", onClick: () => void handleSubmit() },
        ]}
      >
        <SmsFormSection title="危险源信息" description="字段保持与现有危险源 DTO 一致。">
          <SmsTextInput label="危险源名称" required value={form.hazardName || ""} testId="risk-hazard-name" onChange={(value) => setForm((current) => ({ ...current, hazardName: value }))} />
          <SmsFieldGrid>
            <SmsTextInput label="危险源类别" required value={form.hazardCategory || ""} testId="risk-hazard-category" onChange={(value) => setForm((current) => ({ ...current, hazardCategory: value }))} />
            <SmsTextInput label="适用场景" required value={form.hazardScene || ""} testId="risk-hazard-scene" onChange={(value) => setForm((current) => ({ ...current, hazardScene: value }))} />
          </SmsFieldGrid>
          <SmsTextArea label="危险源描述" value={form.hazardDescription || ""} minRows={3} testId="risk-hazard-hazard-description" onChange={(value) => setForm((current) => ({ ...current, hazardDescription: value }))} />
          <SmsTextArea label="可能后果" value={form.possibleConsequences || ""} minRows={3} testId="risk-hazard-possible-consequences" onChange={(value) => setForm((current) => ({ ...current, possibleConsequences: value }))} />
          <SmsFieldGrid>
            <SmsDateTimeInput label="发现日期" value={form.discoveryDate || ""} testId="risk-hazard-discovery-date" onChange={(value) => setForm((current) => ({ ...current, discoveryDate: value }))} />
            <SmsTextInput label="来源" value={form.source || ""} testId="risk-hazard-source" onChange={(value) => setForm((current) => ({ ...current, source: value }))} />
          </SmsFieldGrid>
          <SmsFieldGrid>
            <SmsTextInput
              label="缓解前概率"
              value={form.preProbability == null ? "" : String(form.preProbability)}
              testId="risk-hazard-pre-probability"
              onChange={(value) => setForm((current) => ({ ...current, preProbability: toOptionalNumber(value) }))}
            />
            <SmsTextInput
              label="缓解前严重度"
              value={form.preSeverity == null ? "" : String(form.preSeverity)}
              testId="risk-hazard-pre-severity"
              onChange={(value) => setForm((current) => ({ ...current, preSeverity: toOptionalNumber(value) }))}
            />
          </SmsFieldGrid>
          <SmsTextArea label="风险控制措施" value={form.controlMeasures || ""} minRows={3} testId="risk-hazard-control-measures" onChange={(value) => setForm((current) => ({ ...current, controlMeasures: value }))} />
          <SmsFieldGrid>
            <SmsTextInput
              label="缓解后概率"
              value={form.postProbability == null ? "" : String(form.postProbability)}
              testId="risk-hazard-post-probability"
              onChange={(value) => setForm((current) => ({ ...current, postProbability: toOptionalNumber(value) }))}
            />
            <SmsTextInput
              label="缓解后严重度"
              value={form.postSeverity == null ? "" : String(form.postSeverity)}
              testId="risk-hazard-post-severity"
              onChange={(value) => setForm((current) => ({ ...current, postSeverity: toOptionalNumber(value) }))}
            />
          </SmsFieldGrid>
          <SmsFieldGrid>
            <SmsSelect
              label="归属部门"
              value={form.departmentCode || ""}
              loading={unitsLoading}
              testId="risk-hazard-department"
              placeholder="选择部门"
              options={[{ label: "未指定", value: "" }, ...departments.map((department) => ({ label: `${department.unitName}（${department.unitCode}）`, value: department.unitCode }))]}
              onChange={(value) => setForm((current) => ({ ...current, departmentCode: value, officeCode: "" }))}
            />
            <SmsSelect
              label="归属处室"
              value={form.officeCode || ""}
              loading={unitsLoading}
              testId="risk-hazard-office"
              placeholder="选择处室"
              options={[{ label: "未指定", value: "" }, ...offices.map((office) => ({ label: `${office.unitName}（${office.unitCode}）`, value: office.unitCode }))]}
              onChange={(value) => setForm((current) => ({ ...current, officeCode: value }))}
            />
          </SmsFieldGrid>
          <SmsFieldGrid>
            <SmsTextInput label="责任系统" value={form.responsibleSystem || ""} testId="risk-hazard-responsible-system" onChange={(value) => setForm((current) => ({ ...current, responsibleSystem: value }))} />
            <SmsTextInput label="责任人" value={form.responsiblePerson || ""} testId="risk-hazard-responsible-person" onChange={(value) => setForm((current) => ({ ...current, responsiblePerson: value }))} />
          </SmsFieldGrid>
          <SmsFieldGrid>
            <SmsDateTimeInput label="完成日期" value={form.completionDate || ""} testId="risk-hazard-completion-date" onChange={(value) => setForm((current) => ({ ...current, completionDate: value }))} />
            <SmsDateTimeInput label="下次复查" value={form.nextReview || ""} testId="risk-hazard-next-review" onChange={(value) => setForm((current) => ({ ...current, nextReview: value }))} />
          </SmsFieldGrid>
          <SmsTextInput label="实施状态" value={form.implementationStatus || ""} testId="risk-hazard-implementation-status" onChange={(value) => setForm((current) => ({ ...current, implementationStatus: value }))} />
          <SmsSelect
            label="状态"
            value={form.status || "ACTIVE"}
            testId="risk-hazard-status"
            options={[
              { label: "启用", value: "ACTIVE" },
              { label: "停用", value: "DISABLED" },
            ]}
            onChange={(value) => setForm((current) => ({ ...current, status: value }))}
          />
          <SmsTextArea label="说明" value={form.description || ""} minRows={4} testId="risk-hazard-description" onChange={(value) => setForm((current) => ({ ...current, description: value }))} />
        </SmsFormSection>
      </SmsActionDrawer>
    </div>
  );
}

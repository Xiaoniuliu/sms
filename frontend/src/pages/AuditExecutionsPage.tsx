import { useEffect, useMemo, useState } from "react";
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
  type SmsOption,
  type SmsStatusTone,
  type SmsTableColumn,
} from "@/components/sms";
import { getAuditCheckResultLabel, getAuditExecutionStatusLabel, getAuditFindingLevelLabel, getAuditFindingStatusLabel } from "@/lib/audit-display";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { smsApi } from "@/lib/sms-api";
import type {
  AuditExecutionCreatePayload,
  AuditExecutionDetail,
  AuditExecutionItemPayload,
  AuditExecutionItemSummary,
  AuditExecutionSummary,
  AuditFindingCreatePayload,
  AuditPlanSummary,
  AuditTemplateSummary,
  CompanyUnitNode,
  CurrentUser,
  UserOption,
} from "@/lib/sms-types";

interface AuditExecutionsPageProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
}

type ExecutionRow = AuditExecutionSummary & { id: string };

const createEmptyExecutionForm = (): AuditExecutionCreatePayload => ({
  planNo: "",
  templateNo: "",
  executionTitle: "",
});

const createEmptyItemForm = (): AuditExecutionItemPayload => ({
  checkResult: "PENDING",
  remark: "",
  evidenceKey: "",
});

const createEmptyFindingForm = (): AuditFindingCreatePayload => ({
  itemNo: "",
  findingTitle: "",
  findingLevel: "MINOR",
  departmentCode: "",
  officeCode: "",
  responsibleUsername: "",
  managerUsername: "",
  description: "",
});

const checkResultOptions: SmsOption[] = [
  { label: "待检查", value: "PENDING" },
  { label: "符合", value: "CONFORMING" },
  { label: "不符合", value: "NON_CONFORMING" },
  { label: "观察项", value: "OBSERVATION" },
  { label: "改进建议", value: "SUGGESTION" },
];

const findingLevelOptions: SmsOption[] = [
  { label: "严重不符合", value: "MAJOR" },
  { label: "一般不符合", value: "MINOR" },
  { label: "观察项", value: "OBSERVATION" },
  { label: "改进建议", value: "SUGGESTION" },
];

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

function executionTone(status: string): SmsStatusTone {
  if (["FINISHED", "COMPLETED", "CLOSED"].includes(status)) return "success";
  if (status === "IN_PROGRESS") return "processing";
  if (status === "NOT_STARTED") return "warning";
  return "default";
}

function checkResultTone(status: string): SmsStatusTone {
  if (status === "CONFORMING") return "success";
  if (["NON_CONFORMING", "MAJOR"].includes(status)) return "danger";
  if (["OBSERVATION", "SUGGESTION"].includes(status)) return "warning";
  return "default";
}

function field(label: string, value: string | number | null | undefined) {
  const displayValue = value === null || value === undefined || value === "" ? "-" : value;
  return (
    <div className="min-w-0">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 truncate text-sm font-medium text-slate-900">{displayValue}</p>
    </div>
  );
}

export function AuditExecutionsPage({ currentUserError, permissions }: AuditExecutionsPageProps) {
  const [executions, setExecutions] = useState<AuditExecutionSummary[]>([]);
  const [plans, setPlans] = useState<AuditPlanSummary[]>([]);
  const [templates, setTemplates] = useState<AuditTemplateSummary[]>([]);
  const [units, setUnits] = useState<CompanyUnitNode[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [selectedExecutionNo, setSelectedExecutionNo] = useState("");
  const [selectedExecution, setSelectedExecution] = useState<AuditExecutionDetail | null>(null);
  const [selectedItem, setSelectedItem] = useState<AuditExecutionItemSummary | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [itemOpen, setItemOpen] = useState(false);
  const [findingOpen, setFindingOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [createForm, setCreateForm] = useState<AuditExecutionCreatePayload>(createEmptyExecutionForm);
  const [itemForm, setItemForm] = useState<AuditExecutionItemPayload>(createEmptyItemForm);
  const [findingForm, setFindingForm] = useState<AuditFindingCreatePayload>(createEmptyFindingForm);
  const canEdit = permissions.has(SMS_PERMISSIONS.auditExecutionEdit);

  async function loadExecutions(preferredExecutionNo?: string) {
    setLoading(true);
    setError("");
    try {
      const executionData = await smsApi.listAuditExecutions();
      setExecutions(executionData);
      const nextExecutionNo =
        preferredExecutionNo && executionData.some((item) => item.executionNo === preferredExecutionNo)
          ? preferredExecutionNo
          : selectedExecutionNo && executionData.some((item) => item.executionNo === selectedExecutionNo)
            ? selectedExecutionNo
            : executionData[0]?.executionNo ?? "";
      setSelectedExecutionNo(nextExecutionNo);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "现场检查加载失败");
      setExecutions([]);
      setSelectedExecutionNo("");
    } finally {
      setLoading(false);
    }
  }

  async function loadCreateLookups() {
    if (!canEdit || (plans.length > 0 && templates.length > 0)) {
      return;
    }
    setLookupLoading(true);
    try {
      const [planData, templateData] = await Promise.all([smsApi.listAuditPlans(), smsApi.listAuditTemplates()]);
      setPlans(planData.filter((plan) => ["RELEASED", "IN_PROGRESS"].includes(plan.planStatus)));
      setTemplates(templateData.filter((template) => template.templateStatus === "ACTIVE"));
    } catch (lookupError) {
      setError(lookupError instanceof Error ? lookupError.message : "现场检查候选数据加载失败");
    } finally {
      setLookupLoading(false);
    }
  }

  async function loadFindingLookups() {
    if (!canEdit || (units.length > 0 && users.length > 0)) {
      return;
    }
    setLookupLoading(true);
    try {
      const [unitData, userData] = await Promise.all([smsApi.listCompanyStructure(), smsApi.listUsers()]);
      setUnits(unitData);
      setUsers(userData.filter((user) => user.status !== "I"));
    } catch (lookupError) {
      setError(lookupError instanceof Error ? lookupError.message : "审核问题候选数据加载失败");
    } finally {
      setLookupLoading(false);
    }
  }

  async function loadDetail(executionNo: string) {
    setDetailLoading(true);
    setError("");
    try {
      const detail = await smsApi.getAuditExecutionDetail(executionNo);
      setSelectedExecution(detail);
      setSelectedExecutionNo(detail.executionNo);
    } catch (detailError) {
      setSelectedExecution(null);
      setError(detailError instanceof Error ? detailError.message : "现场检查详情加载失败");
    } finally {
      setDetailLoading(false);
    }
  }

  useEffect(() => {
    void loadExecutions();
  }, []);

  const flattenedUnits = useMemo(() => flattenUnits(units), [units]);
  const departments = useMemo(() => flattenedUnits.filter((item) => item.unitType === "DEPARTMENT"), [flattenedUnits]);
  const offices = useMemo(
    () => flattenedUnits.filter((item) => item.unitType === "OFFICE" && (!findingForm.departmentCode || item.parentUnitCode === findingForm.departmentCode)),
    [findingForm.departmentCode, flattenedUnits],
  );

  const statusOptions = useMemo(
    () => [
      { label: "全部状态", value: "ALL" },
      ...Array.from(new Set(executions.map((item) => item.executionStatus))).map((status) => ({
        label: getAuditExecutionStatusLabel(status),
        value: status,
      })),
    ],
    [executions],
  );

  const planOptions = useMemo<SmsOption[]>(
    () => [
      { label: "选择审核计划", value: "" },
      ...plans.map((plan) => ({ label: `${plan.planTitle}（${plan.planNo}）`, value: plan.planNo })),
    ],
    [plans],
  );

  const templateOptions = useMemo<SmsOption[]>(
    () => [
      { label: "使用计划绑定模板", value: "" },
      ...templates.map((template) => ({ label: `${template.templateName}（${template.templateNo}）`, value: template.templateNo })),
    ],
    [templates],
  );

  const departmentOptions = useMemo<SmsOption[]>(
    () => [
      { label: "选择责任部门", value: "" },
      ...departments.map((department) => ({ label: `${department.unitName}（${department.unitCode}）`, value: department.unitCode })),
    ],
    [departments],
  );

  const officeOptions = useMemo<SmsOption[]>(
    () => [
      { label: "选择责任处室", value: "" },
      ...offices.map((office) => ({ label: `${office.unitName}（${office.unitCode}）`, value: office.unitCode })),
    ],
    [offices],
  );

  const userOptions = useMemo<SmsOption[]>(
    () => [
      { label: "请选择用户", value: "" },
      ...users.map((user) => ({ label: `${user.displayName}（${user.username}）`, value: user.username })),
    ],
    [users],
  );

  const rows = useMemo<ExecutionRow[]>(() => {
    const keyword = searchKeyword.trim().toLowerCase();
    return executions
      .filter((execution) => {
        const matchesKeyword =
          !keyword || [execution.executionNo, execution.executionTitle, execution.planNo, execution.planTitle, execution.templateName].join(" ").toLowerCase().includes(keyword);
        const matchesStatus = statusFilter === "ALL" || execution.executionStatus === statusFilter;
        return matchesKeyword && matchesStatus;
      })
      .map((execution) => ({ ...execution, id: execution.executionNo }));
  }, [executions, searchKeyword, statusFilter]);

  const columns = useMemo<SmsTableColumn<ExecutionRow>[]>(
    () => [
      {
        key: "executionTitle",
        title: "现场检查",
        width: 300,
        render: (record) => (
          <button
            type="button"
            data-testid={`audit-execution-row-${record.executionNo}`}
            className="text-left font-medium text-slate-950 hover:text-primary"
            onClick={(event) => {
              event.stopPropagation();
              void openExecution(record.executionNo);
            }}
          >
            {record.executionTitle}
          </button>
        ),
      },
      {
        key: "plan",
        title: "审核计划/模板",
        render: (record) => (
          <div className="space-y-1">
            <p className="text-sm text-slate-700">{record.planTitle || record.planNo}</p>
            <p className="text-xs text-slate-500">{record.templateName || record.templateNo || "未绑定模板"}</p>
          </div>
        ),
      },
      {
        key: "executionStatus",
        title: "状态",
        width: 120,
        render: (record) => <SmsStatusTag label={getAuditExecutionStatusLabel(record.executionStatus)} tone={executionTone(record.executionStatus)} />,
      },
      { key: "findingCount", title: "问题数", width: 100, align: "right", render: (record) => record.findingCount },
      { key: "startedAt", title: "开始时间", width: 180, render: (record) => formatDateTime(record.startedAt) },
      { key: "completedAt", title: "完成时间", width: 180, render: (record) => formatDateTime(record.completedAt) },
    ],
    [],
  );

  const canCreateFinding =
    !!selectedExecution && !!selectedItem && !selectedItem.findingCreated && !["PENDING", "CONFORMING"].includes(itemForm.checkResult);

  async function openExecution(executionNo: string) {
    setSelectedExecutionNo(executionNo);
    setDetailOpen(true);
    setSelectedItem(null);
    await loadDetail(executionNo);
  }

  async function openCreateDrawer() {
    setCreateForm(createEmptyExecutionForm());
    setCreateOpen(true);
    setError("");
    setSuccess("");
    await loadCreateLookups();
  }

  function openItemDrawer(item: AuditExecutionItemSummary) {
    setSelectedItem(item);
    setItemForm({
      checkResult: item.checkResult || "PENDING",
      remark: item.remark || "",
      evidenceKey: item.evidenceKey || "",
    });
    setFindingForm({
      ...createEmptyFindingForm(),
      itemNo: item.itemNo,
      findingTitle: item.itemTitle,
    });
    setItemOpen(true);
    setError("");
    setSuccess("");
  }

  async function openFindingDrawer() {
    if (!selectedItem) {
      return;
    }
    setFindingOpen(true);
    await loadFindingLookups();
  }

  async function refreshSelectedExecution(executionNo: string) {
    const detail = await smsApi.getAuditExecutionDetail(executionNo);
    setSelectedExecution(detail);
    setSelectedExecutionNo(detail.executionNo);
    const nextSelectedItem = selectedItem ? detail.items.find((item) => item.itemNo === selectedItem.itemNo) ?? null : null;
    setSelectedItem(nextSelectedItem);
    if (nextSelectedItem) {
      setItemForm({
        checkResult: nextSelectedItem.checkResult || "PENDING",
        remark: nextSelectedItem.remark || "",
        evidenceKey: nextSelectedItem.evidenceKey || "",
      });
    }
    await loadExecutions(executionNo);
  }

  async function handleCreateExecution() {
    if (!createForm.planNo) {
      setError("请选择审核计划");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const created = await smsApi.createAuditExecution({
        ...createForm,
        templateNo: createForm.templateNo || undefined,
        executionTitle: createForm.executionTitle || undefined,
      });
      setCreateForm(createEmptyExecutionForm());
      setCreateOpen(false);
      setDetailOpen(true);
      setSuccess(`现场检查 ${created.executionNo} 已创建`);
      await refreshSelectedExecution(created.executionNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "现场检查创建失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleStartExecution() {
    if (!selectedExecution) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const started = await smsApi.startAuditExecution(selectedExecution.executionNo);
      setSuccess(`现场检查 ${started.executionNo} 已开始`);
      await refreshSelectedExecution(started.executionNo);
    } catch (startError) {
      setError(startError instanceof Error ? startError.message : "现场检查启动失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveItem() {
    if (!selectedExecution || !selectedItem) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const updated = await smsApi.updateAuditExecutionItem(selectedExecution.executionNo, selectedItem.itemNo, itemForm);
      setSuccess(`检查项 ${selectedItem.itemNo} 已更新`);
      await refreshSelectedExecution(updated.executionNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "检查项结果保存失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleFinishExecution() {
    if (!selectedExecution) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const finished = await smsApi.finishAuditExecution(selectedExecution.executionNo);
      setSuccess(`现场检查 ${finished.executionNo} 已完成`);
      await refreshSelectedExecution(finished.executionNo);
    } catch (finishError) {
      setError(finishError instanceof Error ? finishError.message : "现场检查完成失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateFinding() {
    if (!selectedExecution || !selectedItem) {
      return;
    }
    if (!findingForm.findingTitle.trim() || !findingForm.responsibleUsername || !findingForm.managerUsername) {
      setError("请填写问题标题、整改责任人和负责人");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const created = await smsApi.createAuditFinding(selectedExecution.executionNo, {
        ...findingForm,
        itemNo: selectedItem.itemNo,
        departmentCode: findingForm.departmentCode || undefined,
        officeCode: findingForm.officeCode || undefined,
        description: findingForm.description || undefined,
      });
      setSuccess(`审核问题 ${created.findingNo} 已生成`);
      setFindingForm(createEmptyFindingForm());
      setFindingOpen(false);
      await refreshSelectedExecution(selectedExecution.executionNo);
    } catch (findingError) {
      setError(findingError instanceof Error ? findingError.message : "审核问题生成失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-full bg-slate-50">
      <div className="space-y-4 p-4">
        <div className="grid gap-3 md:grid-cols-4">
          {field("执行总数", executions.length)}
          {field("未开始", executions.filter((item) => item.executionStatus === "NOT_STARTED").length)}
          {field("执行中", executions.filter((item) => item.executionStatus === "IN_PROGRESS").length)}
          {field("问题总数", executions.reduce((sum, item) => sum + item.findingCount, 0))}
        </div>

        {currentUserError ? <div className="border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">{currentUserError}</div> : null}
        {error ? <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}
        {success ? <div className="border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div> : null}

        <section className="border border-slate-200 bg-white">
          <SmsFilterBar
            fields={[
              {
                type: "search",
                key: "keyword",
                label: "关键字",
                value: searchKeyword,
                placeholder: "搜索检查标题、计划编号或模板",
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
            ]}
            actions={
              <SmsButton type="tertiary" theme="light" icon={<RefreshCw className="size-4" />} disabled={loading || saving} onClick={() => void loadExecutions(selectedExecutionNo)}>
                刷新
              </SmsButton>
            }
          />
          <SmsTableToolbar meta={`共 ${rows.length} 条现场检查`} primaryActions={[{ key: "create", label: "新建现场检查", variant: "primary", disabled: !canEdit || saving, onClick: () => void openCreateDrawer() }]} />
          <SmsDataTable<ExecutionRow>
            rowKey="id"
            data={rows}
            columns={columns}
            loading={loading}
            selectedKey={selectedExecutionNo}
            emptyText="当前没有匹配的现场检查。"
            onRowSelect={(record) => void openExecution(record.executionNo)}
          />
        </section>
      </div>

      <SmsActionDrawer
        open={createOpen}
        title="新建现场检查"
        description="从已发布的审核计划创建执行记录，可指定独立标题或直接复用计划标题。"
        width={560}
        submitting={saving}
        onClose={() => setCreateOpen(false)}
        actions={[
          { key: "create", label: "创建现场检查", variant: "primary", disabled: !canEdit || saving || lookupLoading, loading: saving, testId: "audit-execution-create", onClick: () => void handleCreateExecution() },
        ]}
      >
        <SmsFormSection title="执行信息">
          <SmsSelect label="审核计划" value={createForm.planNo || ""} options={planOptions} loading={lookupLoading} required testId="audit-execution-plan" onChange={(value) => setCreateForm((current) => ({ ...current, planNo: value }))} />
          <SmsSelect label="检查模板" value={createForm.templateNo || ""} options={templateOptions} loading={lookupLoading} testId="audit-execution-template" onChange={(value) => setCreateForm((current) => ({ ...current, templateNo: value }))} />
          <SmsTextInput label="现场检查标题" value={createForm.executionTitle || ""} placeholder="可选" testId="audit-execution-title" onChange={(value) => setCreateForm((current) => ({ ...current, executionTitle: value }))} />
        </SmsFormSection>
      </SmsActionDrawer>

      <SmsActionDrawer
        open={detailOpen}
        title={selectedExecution ? selectedExecution.executionTitle : "执行详情"}
        description="查看执行信息、检查项和已生成的问题。"
        width={860}
        submitting={saving || detailLoading}
        onClose={() => setDetailOpen(false)}
        actions={[
          {
            key: "start",
            label: "开始检查",
            variant: "primary",
            disabled: !canEdit || saving || !selectedExecution || selectedExecution.executionStatus !== "NOT_STARTED",
            loading: saving,
            testId: "audit-execution-start",
            onClick: () => void handleStartExecution(),
          },
          {
            key: "finish",
            label: "完成检查",
            disabled: !canEdit || saving || !selectedExecution || selectedExecution.executionStatus === "FINISHED",
            testId: "audit-execution-finish",
            onClick: () => void handleFinishExecution(),
          },
        ]}
      >
        {detailLoading ? (
          <div className="border border-slate-200 bg-slate-50 px-4 py-8 text-sm text-slate-500">正在加载执行详情</div>
        ) : selectedExecution ? (
          <>
            <SmsDetailSection title="执行信息">
              <SmsFieldGrid>
                {field("执行编号", selectedExecution.executionNo)}
                {field("执行状态", getAuditExecutionStatusLabel(selectedExecution.executionStatus))}
                {field("问题数量", selectedExecution.findingCount)}
                {field("审核计划", `${selectedExecution.planTitle}（${selectedExecution.planNo}）`)}
                {field("检查模板", selectedExecution.templateName || selectedExecution.templateNo || "未绑定")}
                {field("开始 / 完成", `${formatDateTime(selectedExecution.startedAt)} / ${formatDateTime(selectedExecution.completedAt)}`)}
              </SmsFieldGrid>
            </SmsDetailSection>

            <SmsDetailSection title="检查项">
              <div className="divide-y divide-slate-200 border border-slate-200">
                {selectedExecution.items.length === 0 ? (
                  <p className="px-3 py-4 text-sm text-slate-500">当前执行没有检查项。</p>
                ) : (
                  selectedExecution.items.map((item) => (
                    <button
                      key={item.itemNo}
                      type="button"
                      data-testid={`audit-execution-item-${item.itemNo}`}
                      className="grid w-full gap-1 px-3 py-3 text-left hover:bg-slate-50"
                      onClick={() => openItemDrawer(item)}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-slate-950">{item.itemTitle}</span>
                        <SmsStatusTag label={getAuditCheckResultLabel(item.checkResult)} tone={checkResultTone(item.checkResult)} />
                        {item.findingCreated ? <SmsStatusTag label="已生成问题" tone="warning" /> : null}
                      </div>
                      <p className="text-sm leading-6 text-slate-500">{item.itemRequirement || "暂无检查要求"}</p>
                    </button>
                  ))
                )}
              </div>
            </SmsDetailSection>

            <SmsDetailSection title="已生成问题">
              <div className="divide-y divide-slate-200 border border-slate-200">
                {selectedExecution.findings.length === 0 ? (
                  <p className="px-3 py-4 text-sm text-slate-500">当前执行尚未生成审核问题。</p>
                ) : (
                  selectedExecution.findings.map((finding) => (
                    <div key={finding.findingNo} className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-slate-950">{finding.findingTitle}</span>
                        <SmsStatusTag label={getAuditFindingStatusLabel(finding.findingStatus)} tone={executionTone(finding.findingStatus)} />
                        <SmsStatusTag label={getAuditFindingLevelLabel(finding.findingLevel)} tone={checkResultTone(finding.findingLevel)} />
                      </div>
                      <p className="mt-1 text-sm text-slate-500">
                        责任人：{finding.responsibleDisplayName || finding.responsibleUsername} / 负责人：{finding.managerDisplayName || finding.managerUsername}
                      </p>
                      <p className="text-sm text-slate-500">
                        整改任务：{finding.rectificationTaskNo || "未下发"} / 状态：{finding.rectificationStatus || "未生成"}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </SmsDetailSection>
          </>
        ) : (
          <div className="border border-dashed px-4 py-10 text-center text-sm text-slate-500">请选择现场检查查看详情。</div>
        )}
      </SmsActionDrawer>

      <SmsActionDrawer
        open={itemOpen}
        title={selectedItem ? selectedItem.itemTitle : "检查项结果"}
        description="记录检查项结果、备注和证据标识；不符合、观察项或建议可继续生成审核问题。"
        width={620}
        submitting={saving}
        onClose={() => setItemOpen(false)}
        actions={[
          { key: "save", label: "保存检查结果", variant: "primary", disabled: !canEdit || saving || !selectedItem, loading: saving, testId: "audit-execution-item-save", onClick: () => void handleSaveItem() },
          { key: "finding", label: "生成审核问题", disabled: !canEdit || saving || !canCreateFinding, onClick: () => void openFindingDrawer() },
        ]}
      >
        {selectedItem ? (
          <SmsFormSection title="检查项结果">
            <p className="text-sm leading-6 text-slate-500">{selectedItem.itemRequirement || "暂无要求说明"}</p>
            <SmsSelect label="检查结果" value={itemForm.checkResult || "PENDING"} options={checkResultOptions} testId="audit-execution-item-result" onChange={(value) => setItemForm((current) => ({ ...current, checkResult: value }))} />
            <SmsTextArea label="检查备注" value={itemForm.remark || ""} onChange={(value) => setItemForm((current) => ({ ...current, remark: value }))} />
            <SmsTextInput label="证据标识" value={itemForm.evidenceKey || ""} onChange={(value) => setItemForm((current) => ({ ...current, evidenceKey: value }))} />
          </SmsFormSection>
        ) : null}
      </SmsActionDrawer>

      <SmsActionDrawer
        open={findingOpen}
        title="生成审核问题"
        description="根据当前检查项生成审核问题，后续会进入问题整改复核流程。"
        width={640}
        submitting={saving}
        onClose={() => setFindingOpen(false)}
        actions={[
          { key: "create", label: "生成审核问题", variant: "primary", disabled: !canEdit || saving || lookupLoading || !canCreateFinding, loading: saving, testId: "audit-finding-create", onClick: () => void handleCreateFinding() },
        ]}
      >
        <SmsFormSection title="问题信息">
          <SmsTextInput label="问题标题" value={findingForm.findingTitle || ""} required testId="audit-finding-title" onChange={(value) => setFindingForm((current) => ({ ...current, findingTitle: value }))} />
          <SmsSelect label="问题级别" value={findingForm.findingLevel || "MINOR"} options={findingLevelOptions} testId="audit-finding-level" onChange={(value) => setFindingForm((current) => ({ ...current, findingLevel: value }))} />
          <SmsSelect
            label="责任部门"
            value={findingForm.departmentCode || ""}
            options={departmentOptions}
            loading={lookupLoading}
            onChange={(value) => setFindingForm((current) => ({ ...current, departmentCode: value, officeCode: "" }))}
          />
          <SmsSelect label="责任处室" value={findingForm.officeCode || ""} options={officeOptions} loading={lookupLoading} onChange={(value) => setFindingForm((current) => ({ ...current, officeCode: value }))} />
          <SmsSelect label="整改责任人" value={findingForm.responsibleUsername || ""} options={userOptions} loading={lookupLoading} required testId="audit-finding-responsible" onChange={(value) => setFindingForm((current) => ({ ...current, responsibleUsername: value }))} />
          <SmsSelect label="负责人" value={findingForm.managerUsername || ""} options={userOptions} loading={lookupLoading} required testId="audit-finding-manager" onChange={(value) => setFindingForm((current) => ({ ...current, managerUsername: value }))} />
          <SmsTextArea label="问题说明" value={findingForm.description || ""} onChange={(value) => setFindingForm((current) => ({ ...current, description: value }))} />
        </SmsFormSection>
      </SmsActionDrawer>
    </div>
  );
}

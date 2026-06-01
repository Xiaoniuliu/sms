import { useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw, Trash2 } from "lucide-react";

import {
  SmsActionDrawer,
  SmsButton,
  SmsDataTable,
  SmsDetailSection,
  SmsFieldGrid,
  SmsFilterBar,
  SmsFormSection,
  SmsStatusTag,
  SmsTableToolbar,
  SmsTextArea,
  SmsTextInput,
  type SmsStatusTone,
  type SmsTableColumn,
} from "@/components/sms";
import { getAuditTemplateStatusLabel } from "@/lib/audit-display";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { smsApi } from "@/lib/sms-api";
import type { AuditTemplateItemPayload, AuditTemplatePayload, AuditTemplateSummary, CurrentUser } from "@/lib/sms-types";

interface AuditTemplatesPageProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
}

type TemplateRow = AuditTemplateSummary & { id: string };

const emptyItem = (): AuditTemplateItemPayload => ({
  itemTitle: "",
  itemRequirement: "",
});

function createEmptyForm(): AuditTemplatePayload {
  return {
    templateName: "",
    templateType: "通用检查",
    applicableScope: "全公司",
    description: "",
    items: [emptyItem()],
  };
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

function templateStatusTone(status: string): SmsStatusTone {
  if (status === "ACTIVE") return "success";
  if (status === "DISABLED") return "default";
  return "processing";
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

export function AuditTemplatesPage({ currentUserError, permissions }: AuditTemplatesPageProps) {
  const [templates, setTemplates] = useState<AuditTemplateSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedTemplateNo, setSelectedTemplateNo] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTemplateNo, setEditingTemplateNo] = useState("");
  const [form, setForm] = useState<AuditTemplatePayload>(createEmptyForm);
  const [copyName, setCopyName] = useState("");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const canEdit = permissions.has(SMS_PERMISSIONS.auditTemplateEdit);

  async function loadData(preferredTemplateNo?: string) {
    setLoading(true);
    setError("");
    try {
      const templateData = await smsApi.listAuditTemplates();
      setTemplates(templateData);
      const nextTemplateNo =
        preferredTemplateNo && templateData.some((item) => item.templateNo === preferredTemplateNo)
          ? preferredTemplateNo
          : selectedTemplateNo && templateData.some((item) => item.templateNo === selectedTemplateNo)
            ? selectedTemplateNo
            : templateData[0]?.templateNo ?? "";
      setSelectedTemplateNo(nextTemplateNo);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "检查模板加载失败");
      setTemplates([]);
      setSelectedTemplateNo("");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const selectedTemplate = useMemo(() => templates.find((item) => item.templateNo === selectedTemplateNo) ?? null, [templates, selectedTemplateNo]);

  const statusOptions = useMemo(
    () => [
      { label: "全部状态", value: "ALL" },
      ...Array.from(new Set(templates.map((item) => item.templateStatus))).map((status) => ({
        label: getAuditTemplateStatusLabel(status),
        value: status,
      })),
    ],
    [templates],
  );

  const rows = useMemo<TemplateRow[]>(() => {
    const keyword = searchKeyword.trim().toLowerCase();
    return templates
      .filter((template) => {
        const matchesKeyword =
          !keyword || [template.templateNo, template.templateName, template.templateType, template.applicableScope].join(" ").toLowerCase().includes(keyword);
        const matchesStatus = statusFilter === "ALL" || template.templateStatus === statusFilter;
        return matchesKeyword && matchesStatus;
      })
      .map((template) => ({ ...template, id: template.templateNo }));
  }, [searchKeyword, statusFilter, templates]);

  const columns = useMemo<SmsTableColumn<TemplateRow>[]>(
    () => [
      {
        key: "templateName",
        title: "模板名称",
        width: 280,
        render: (record) => (
          <button
            type="button"
            data-testid={`audit-template-row-${record.templateNo}`}
            className="text-left font-medium text-slate-950 hover:text-primary"
            onClick={(event) => {
              event.stopPropagation();
              openDetail(record);
            }}
          >
            {record.templateName}
          </button>
        ),
      },
      {
        key: "templateType",
        title: "类型/范围",
        render: (record) => (
          <div className="space-y-1">
            <p className="text-sm text-slate-700">{record.templateType}</p>
            <p className="text-xs text-slate-500">{record.applicableScope || "未指定"}</p>
          </div>
        ),
      },
      {
        key: "templateStatus",
        title: "状态",
        width: 120,
        render: (record) => <SmsStatusTag label={getAuditTemplateStatusLabel(record.templateStatus)} tone={templateStatusTone(record.templateStatus)} />,
      },
      { key: "itemCount", title: "检查项", width: 100, align: "right", render: (record) => record.itemCount },
      { key: "createdAt", title: "创建时间", width: 180, render: (record) => formatDateTime(record.createdAt) },
    ],
    [],
  );

  function openDetail(template: AuditTemplateSummary) {
    setSelectedTemplateNo(template.templateNo);
    setCopyName("");
    setDetailOpen(true);
    setError("");
    setSuccess("");
  }

  function startCreate() {
    setEditingTemplateNo("");
    setForm(createEmptyForm());
    setFormOpen(true);
    setError("");
    setSuccess("");
  }

  function startEdit(template: AuditTemplateSummary) {
    setEditingTemplateNo(template.templateNo);
    setSelectedTemplateNo(template.templateNo);
    setForm({
      templateName: template.templateName,
      templateType: template.templateType,
      applicableScope: template.applicableScope,
      description: template.description,
      items: template.items.length
        ? template.items.map((item) => ({
            itemTitle: item.itemTitle,
            itemRequirement: item.itemRequirement,
          }))
        : [emptyItem()],
    });
    setFormOpen(true);
    setError("");
    setSuccess("");
  }

  function updateItem(index: number, patch: Partial<AuditTemplateItemPayload>) {
    setForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    }));
  }

  function addItem() {
    setForm((current) => ({ ...current, items: [...current.items, emptyItem()] }));
  }

  function removeItem(index: number) {
    setForm((current) => ({
      ...current,
      items: current.items.length === 1 ? [emptyItem()] : current.items.filter((_, itemIndex) => itemIndex !== index),
    }));
  }

  async function handleSubmit() {
    if (!form.templateName.trim()) {
      setError("请填写检查模板名称");
      return;
    }
    if (!form.items.some((item) => item.itemTitle.trim())) {
      setError("请至少填写一个检查项标题");
      return;
    }
    const payload: AuditTemplatePayload = {
      ...form,
      applicableScope: form.applicableScope || undefined,
      description: form.description || undefined,
      items: form.items.filter((item) => item.itemTitle.trim()),
    };
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const saved = editingTemplateNo ? await smsApi.updateAuditTemplate(editingTemplateNo, payload) : await smsApi.createAuditTemplate(payload);
      setSuccess(`检查模板 ${saved.templateNo} 已${editingTemplateNo ? "更新" : "创建"}`);
      setEditingTemplateNo("");
      setForm(createEmptyForm());
      setFormOpen(false);
      setDetailOpen(true);
      await loadData(saved.templateNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "检查模板保存失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleCopy() {
    if (!selectedTemplate) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const copied = await smsApi.copyAuditTemplate(selectedTemplate.templateNo, { templateName: copyName || undefined });
      setCopyName("");
      setSuccess(`检查模板 ${copied.templateNo} 已复制`);
      setDetailOpen(true);
      await loadData(copied.templateNo);
    } catch (copyError) {
      setError(copyError instanceof Error ? copyError.message : "检查模板复制失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(enable: boolean) {
    if (!selectedTemplate) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const updated = enable ? await smsApi.enableAuditTemplate(selectedTemplate.templateNo) : await smsApi.disableAuditTemplate(selectedTemplate.templateNo);
      setSuccess(`检查模板 ${updated.templateNo} 已${enable ? "启用" : "停用"}`);
      setDetailOpen(true);
      await loadData(updated.templateNo);
    } catch (toggleError) {
      setError(toggleError instanceof Error ? toggleError.message : "检查模板状态更新失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-full bg-slate-50">
      <div className="space-y-4 p-4">
        <div className="grid gap-3 md:grid-cols-3">
          {field("模板总数", templates.length)}
          {field("启用模板", templates.filter((item) => item.templateStatus === "ACTIVE").length)}
          {field("停用模板", templates.filter((item) => item.templateStatus === "DISABLED").length)}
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
                placeholder: "搜索模板名称、类型或范围",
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
              <SmsButton type="tertiary" theme="light" icon={<RefreshCw className="size-4" />} disabled={loading || saving} onClick={() => void loadData(selectedTemplateNo)}>
                刷新
              </SmsButton>
            }
          />
          <SmsTableToolbar meta={`共 ${rows.length} 个模板`} primaryActions={[{ key: "create", label: "新建模板", variant: "primary", disabled: !canEdit || saving, onClick: startCreate }]} />
          <SmsDataTable<TemplateRow>
            rowKey="id"
            data={rows}
            columns={columns}
            loading={loading}
            selectedKey={selectedTemplateNo}
            emptyText="当前没有匹配的检查模板。"
            onRowSelect={openDetail}
          />
        </section>
      </div>

      <SmsActionDrawer
        open={detailOpen}
        title={selectedTemplate ? selectedTemplate.templateName : "模板详情"}
        description="查看模板项、复制模板、启停模板和进入编辑。"
        width={680}
        submitting={saving}
        onClose={() => setDetailOpen(false)}
        actions={[
          { key: "copy", label: "复制模板", variant: "primary", disabled: !canEdit || !selectedTemplate || saving, loading: saving, testId: "audit-template-copy", onClick: () => void handleCopy() },
          { key: "edit", label: "编辑模板", disabled: !canEdit || !selectedTemplate || saving, onClick: () => selectedTemplate && startEdit(selectedTemplate) },
          {
            key: "disable",
            label: "停用模板",
            disabled: !canEdit || !selectedTemplate || saving || selectedTemplate.templateStatus === "DISABLED",
            testId: "audit-template-disable",
            onClick: () => void handleToggleStatus(false),
          },
          {
            key: "enable",
            label: "启用模板",
            disabled: !canEdit || !selectedTemplate || saving || selectedTemplate.templateStatus === "ACTIVE",
            testId: "audit-template-enable",
            onClick: () => void handleToggleStatus(true),
          },
        ]}
      >
        {selectedTemplate ? (
          <>
            <SmsDetailSection title="基础信息">
              <SmsFieldGrid>
                {field("模板编号", selectedTemplate.templateNo)}
                {field("模板状态", getAuditTemplateStatusLabel(selectedTemplate.templateStatus))}
                {field("模板类型", selectedTemplate.templateType)}
                {field("适用范围", selectedTemplate.applicableScope || "未指定")}
                {field("检查项数量", selectedTemplate.itemCount)}
                {field("创建时间", formatDateTime(selectedTemplate.createdAt))}
              </SmsFieldGrid>
            </SmsDetailSection>
            <SmsDetailSection title="模板说明">
              <p className="text-sm leading-6 text-slate-700">{selectedTemplate.description || "暂无模板说明"}</p>
            </SmsDetailSection>
            <SmsDetailSection title="检查项列表">
              <div className="divide-y divide-slate-200 border border-slate-200">
                {selectedTemplate.items.length === 0 ? (
                  <p className="px-3 py-4 text-sm text-slate-500">当前模板暂无检查项。</p>
                ) : (
                  selectedTemplate.items.map((item) => (
                    <div key={item.itemNo} className="px-3 py-3">
                      <p className="text-sm font-medium text-slate-950">
                        {item.sortNo}. {item.itemTitle}
                      </p>
                      <p className="mt-1 text-sm leading-6 text-slate-500">{item.itemRequirement || "暂无要求说明"}</p>
                    </div>
                  ))
                )}
              </div>
            </SmsDetailSection>
            <SmsDetailSection title="复制模板">
              <SmsTextInput
                label="复制后模板名称"
                value={copyName}
                placeholder="可选，不填则由系统生成"
                testId="audit-template-copy-name"
                onChange={setCopyName}
              />
            </SmsDetailSection>
          </>
        ) : (
          <div className="border border-dashed px-4 py-10 text-center text-sm text-slate-500">请选择模板查看详情。</div>
        )}
      </SmsActionDrawer>

      <SmsActionDrawer
        open={formOpen}
        title={editingTemplateNo ? `编辑模板 ${editingTemplateNo}` : "新建模板"}
        description="模板保存时同时提交检查项列表，后续可复制或启停。"
        width={720}
        submitting={saving}
        onClose={() => setFormOpen(false)}
        actions={[
          { key: "submit", label: editingTemplateNo ? "保存更新" : "创建模板", variant: "primary", disabled: !canEdit || saving, loading: saving, testId: "audit-template-submit", onClick: () => void handleSubmit() },
          { key: "reset", label: "重置", disabled: saving, onClick: () => setForm(createEmptyForm()) },
        ]}
      >
        <SmsFormSection title="模板信息">
          <SmsTextInput label="检查模板名称" value={form.templateName || ""} required testId="audit-template-name" onChange={(value) => setForm((current) => ({ ...current, templateName: value }))} />
          <div className="grid gap-4 md:grid-cols-2">
            <SmsTextInput label="模板类型" value={form.templateType || ""} onChange={(value) => setForm((current) => ({ ...current, templateType: value }))} />
            <SmsTextInput label="适用范围" value={form.applicableScope || ""} onChange={(value) => setForm((current) => ({ ...current, applicableScope: value }))} />
          </div>
          <SmsTextArea label="模板说明" value={form.description || ""} onChange={(value) => setForm((current) => ({ ...current, description: value }))} />
        </SmsFormSection>

        <SmsFormSection title="检查项" description="至少保留一个有标题的检查项。">
          <div className="mb-3 flex justify-end">
            <SmsButton type="tertiary" theme="light" icon={<Plus className="size-4" />} onClick={addItem}>
              添加检查项
            </SmsButton>
          </div>
          <div className="space-y-3">
            {form.items.map((item, index) => (
              <div key={`template-item-${index}`} className="border border-slate-200 bg-white p-3">
                <div className="grid gap-3">
                  <SmsTextInput
                    label={`检查项标题 ${index + 1}`}
                    value={item.itemTitle || ""}
                    testId={index === 0 ? "audit-template-item-title" : undefined}
                    onChange={(value) => updateItem(index, { itemTitle: value })}
                  />
                  <SmsTextArea label="检查项要求" value={item.itemRequirement || ""} minRows={2} onChange={(value) => updateItem(index, { itemRequirement: value })} />
                </div>
                <div className="mt-2 flex justify-end">
                  <SmsButton type="tertiary" theme="light" icon={<Trash2 className="size-4" />} disabled={form.items.length === 1} onClick={() => removeItem(index)}>
                    删除
                  </SmsButton>
                </div>
              </div>
            ))}
          </div>
        </SmsFormSection>
      </SmsActionDrawer>
    </div>
  );
}

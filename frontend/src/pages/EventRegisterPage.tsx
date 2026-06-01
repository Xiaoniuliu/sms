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
import { getEventLevelLabel, getEventStatusLabel } from "@/lib/event-display";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { smsApi } from "@/lib/sms-api";
import type { CompanyUnitNode, CurrentUser, EventCreatePayload, EventDetail, EventSummary, EventTriagePayload, UserOption } from "@/lib/sms-types";

interface EventRegisterPageProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
}

type EventRow = EventSummary & { id: string };

const eventLevelOptions: SmsOption[] = [
  { label: "一般", value: "GENERAL" },
  { label: "重大", value: "MAJOR" },
  { label: "严重", value: "SERIOUS" },
];

const createEmptyEventForm = (): EventCreatePayload => ({
  eventTitle: "",
  eventLevel: "GENERAL",
  eventCategory: "",
  description: "",
  departmentCode: "",
  officeCode: "",
  sourceReportNo: "",
});

const createEmptyTriageForm = (): EventTriagePayload => ({
  eventLevel: "GENERAL",
  teamLeaderUsername: "",
  comment: "",
});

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

function eventStatusTone(status: string): SmsStatusTone {
  if (["CLOSED", "ARCHIVED", "COMPLETED"].includes(status)) return "success";
  if (["REGISTERED", "TRIAGED"].includes(status)) return "warning";
  if (["INVESTIGATING", "REPORTING"].includes(status)) return "processing";
  if (["VOIDED", "REJECTED"].includes(status)) return "danger";
  return "default";
}

function eventLevelTone(level: string): SmsStatusTone {
  if (level === "SERIOUS") return "danger";
  if (level === "MAJOR") return "warning";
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

export function EventRegisterPage({ currentUserError, permissions }: EventRegisterPageProps) {
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [units, setUnits] = useState<CompanyUnitNode[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [selectedEventNo, setSelectedEventNo] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<EventDetail | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [triageOpen, setTriageOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [createForm, setCreateForm] = useState<EventCreatePayload>(createEmptyEventForm);
  const [triageForm, setTriageForm] = useState<EventTriagePayload>(createEmptyTriageForm);
  const canEdit = permissions.has(SMS_PERMISSIONS.eventCaseEdit);

  async function loadEvents(preferredEventNo?: string) {
    setLoading(true);
    setError("");
    try {
      const eventData = await smsApi.listEvents();
      setEvents(eventData);
      const nextEventNo =
        preferredEventNo && eventData.some((item) => item.eventNo === preferredEventNo)
          ? preferredEventNo
          : selectedEventNo && eventData.some((item) => item.eventNo === selectedEventNo)
            ? selectedEventNo
            : eventData[0]?.eventNo ?? "";
      setSelectedEventNo(nextEventNo);
    } catch (loadError) {
      setEvents([]);
      setSelectedEventNo("");
      setError(loadError instanceof Error ? loadError.message : "事件登记页面加载失败");
    } finally {
      setLoading(false);
    }
  }

  async function loadLookups() {
    if (!canEdit || (units.length > 0 && users.length > 0)) {
      return;
    }
    setLookupLoading(true);
    setError("");
    try {
      const [unitData, userData] = await Promise.all([smsApi.listCompanyStructure(), smsApi.listUsers()]);
      setUnits(unitData);
      setUsers(userData.filter((user) => user.status !== "I"));
    } catch (lookupError) {
      setError(lookupError instanceof Error ? lookupError.message : "事件候选数据加载失败");
    } finally {
      setLookupLoading(false);
    }
  }

  async function loadDetail(eventNo: string) {
    setDetailLoading(true);
    setError("");
    try {
      const detail = await smsApi.getEventDetail(eventNo);
      setSelectedEvent(detail);
      setSelectedEventNo(detail.eventNo);
      setTriageForm({
        eventLevel: detail.eventLevel || "GENERAL",
        teamLeaderUsername: detail.teamLeaderUsername || "",
        comment: detail.triageComment || "",
      });
    } catch (detailError) {
      setSelectedEvent(null);
      setError(detailError instanceof Error ? detailError.message : "事件详情加载失败");
    } finally {
      setDetailLoading(false);
    }
  }

  useEffect(() => {
    void loadEvents();
  }, []);

  const flattenedUnits = useMemo(() => flattenUnits(units), [units]);
  const departments = useMemo(() => flattenedUnits.filter((item) => item.unitType === "DEPARTMENT"), [flattenedUnits]);
  const offices = useMemo(
    () => flattenedUnits.filter((item) => item.unitType === "OFFICE" && (!createForm.departmentCode || item.parentUnitCode === createForm.departmentCode)),
    [flattenedUnits, createForm.departmentCode],
  );
  const unitNameMap = useMemo(() => new Map(flattenedUnits.map((item) => [item.unitCode, item.unitName])), [flattenedUnits]);

  const statusOptions = useMemo(
    () => [
      { label: "全部状态", value: "ALL" },
      ...Array.from(new Set(events.map((item) => item.eventStatus))).map((status) => ({ label: getEventStatusLabel(status), value: status })),
    ],
    [events],
  );

  const departmentOptions = useMemo<SmsOption[]>(
    () => [
      { label: "选择部门", value: "" },
      ...departments.map((department) => ({ label: `${department.unitName}（${department.unitCode}）`, value: department.unitCode })),
    ],
    [departments],
  );

  const officeOptions = useMemo<SmsOption[]>(
    () => [
      { label: "选择处室", value: "" },
      ...offices.map((office) => ({ label: `${office.unitName}（${office.unitCode}）`, value: office.unitCode })),
    ],
    [offices],
  );

  const userOptions = useMemo<SmsOption[]>(
    () => [
      { label: "选择调查组长", value: "" },
      ...users.map((user) => ({ label: `${user.displayName}（${user.username}）`, value: user.username })),
    ],
    [users],
  );

  const rows = useMemo<EventRow[]>(() => {
    const keyword = searchKeyword.trim().toLowerCase();
    return events
      .filter((event) => {
        const matchesKeyword =
          !keyword || [event.eventNo, event.eventTitle, event.eventCategory, event.sourceReportNo, event.teamLeaderDisplayName, event.teamLeaderUsername].join(" ").toLowerCase().includes(keyword);
        const matchesStatus = statusFilter === "ALL" || event.eventStatus === statusFilter;
        return matchesKeyword && matchesStatus;
      })
      .map((event) => ({ ...event, id: event.eventNo }));
  }, [events, searchKeyword, statusFilter]);

  const columns = useMemo<SmsTableColumn<EventRow>[]>(
    () => [
      {
        key: "eventTitle",
        title: "事件",
        width: 320,
        render: (record) => (
          <button
            type="button"
            data-testid={`event-register-row-${record.eventNo}`}
            className="text-left font-medium text-slate-950 hover:text-primary"
            onClick={(event) => {
              event.stopPropagation();
              void openEvent(record.eventNo);
            }}
          >
            {record.eventTitle}
          </button>
        ),
      },
      {
        key: "source",
        title: "来源/类别",
        render: (record) => (
          <div className="space-y-1">
            <p className="text-sm text-slate-700">{record.eventCategory || "未填写类别"}</p>
            <p className="text-xs text-slate-500">来源报告：{record.sourceReportNo || "无"}</p>
          </div>
        ),
      },
      {
        key: "status",
        title: "状态",
        width: 120,
        render: (record) => <SmsStatusTag label={getEventStatusLabel(record.eventStatus)} tone={eventStatusTone(record.eventStatus)} />,
      },
      {
        key: "level",
        title: "等级",
        width: 100,
        render: (record) => <SmsStatusTag label={getEventLevelLabel(record.eventLevel)} tone={eventLevelTone(record.eventLevel)} />,
      },
      { key: "teamLeader", title: "调查组长", width: 160, render: (record) => record.teamLeaderDisplayName || record.teamLeaderUsername || "未指定" },
      { key: "counts", title: "成员/措施", width: 120, align: "right", render: (record) => `${record.teamMemberCount} / ${record.actionCount}` },
      { key: "createdAt", title: "创建时间", width: 180, render: (record) => formatDateTime(record.createdAt) },
    ],
    [],
  );

  async function openEvent(eventNo: string) {
    setSelectedEventNo(eventNo);
    setDetailOpen(true);
    await loadDetail(eventNo);
  }

  async function openCreateDrawer() {
    setCreateForm(createEmptyEventForm());
    setCreateOpen(true);
    setError("");
    setSuccess("");
    await loadLookups();
  }

  async function openTriageDrawer() {
    if (!selectedEvent) {
      return;
    }
    setTriageOpen(true);
    await loadLookups();
  }

  async function refreshSelectedEvent(eventNo: string) {
    await loadDetail(eventNo);
    await loadEvents(eventNo);
  }

  async function handleCreateEvent() {
    if (!createForm.eventTitle?.trim()) {
      setError("请填写事件标题");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const created = await smsApi.createEvent({
        ...createForm,
        eventCategory: createForm.eventCategory || undefined,
        description: createForm.description || undefined,
        departmentCode: createForm.departmentCode || undefined,
        officeCode: createForm.officeCode || undefined,
        sourceReportNo: createForm.sourceReportNo || undefined,
      });
      setCreateForm(createEmptyEventForm());
      setCreateOpen(false);
      setDetailOpen(true);
      setSuccess(`事件 ${created.eventNo} 已创建`);
      await refreshSelectedEvent(created.eventNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "事件创建失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleTriage() {
    if (!selectedEvent) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const updated = await smsApi.triageEvent(selectedEvent.eventNo, {
        eventLevel: triageForm.eventLevel,
        teamLeaderUsername: triageForm.teamLeaderUsername || undefined,
        comment: triageForm.comment || undefined,
      });
      setTriageOpen(false);
      setSuccess(`事件 ${updated.eventNo} 已完成分级与组长指派`);
      await refreshSelectedEvent(updated.eventNo);
    } catch (triageError) {
      setError(triageError instanceof Error ? triageError.message : "事件分级失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-full bg-slate-50">
      <div className="space-y-4 p-4">
        <div className="grid gap-3 md:grid-cols-3">
          {field("事件总数", events.length)}
          {field("待分级", events.filter((item) => item.eventStatus === "REGISTERED").length)}
          {field("待组建调查组", events.filter((item) => item.eventStatus === "TRIAGED").length)}
        </div>

        {currentUserError ? <div className="border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">当前用户加载异常：{currentUserError}</div> : null}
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
                placeholder: "搜索事件编号、标题、类别、来源报告",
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
              <SmsButton type="tertiary" theme="light" icon={<RefreshCw className="size-4" />} disabled={loading || saving} onClick={() => void loadEvents(selectedEventNo)}>
                刷新
              </SmsButton>
            }
          />
          <SmsTableToolbar meta={`共 ${rows.length} 条事件`} primaryActions={[{ key: "create", label: "新建事件", variant: "primary", disabled: !canEdit || saving, onClick: () => void openCreateDrawer() }]} />
          <SmsDataTable<EventRow>
            rowKey="id"
            data={rows}
            columns={columns}
            loading={loading}
            selectedKey={selectedEventNo}
            emptyText="当前没有匹配的事件。"
            onRowSelect={(record) => void openEvent(record.eventNo)}
          />
        </section>
      </div>

      <SmsActionDrawer
        open={createOpen}
        title="新建事件"
        description="事件调查正式开始前，先完成事件登记，后续在调查台账中补充证据、原因和调查结论。"
        width={620}
        submitting={saving}
        onClose={() => setCreateOpen(false)}
        actions={[
          { key: "submit", label: "提交事件登记", variant: "primary", disabled: saving || !canEdit || lookupLoading, loading: saving, testId: "event-create-submit", onClick: () => void handleCreateEvent() },
        ]}
      >
        <SmsFormSection title="事件信息">
          <SmsTextInput label="事件标题" value={createForm.eventTitle || ""} required testId="event-create-title" onChange={(value) => setCreateForm((current) => ({ ...current, eventTitle: value }))} />
          <div className="grid gap-4 md:grid-cols-2">
            <SmsSelect label="事件等级" value={createForm.eventLevel || "GENERAL"} options={eventLevelOptions} testId="event-create-level" onChange={(value) => setCreateForm((current) => ({ ...current, eventLevel: value }))} />
            <SmsTextInput label="事件类别" value={createForm.eventCategory || ""} testId="event-create-category" onChange={(value) => setCreateForm((current) => ({ ...current, eventCategory: value }))} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <SmsSelect
              label="所属部门"
              value={createForm.departmentCode || ""}
              options={departmentOptions}
              loading={lookupLoading}
              testId="event-create-department"
              onChange={(value) => setCreateForm((current) => ({ ...current, departmentCode: value, officeCode: "" }))}
            />
            <SmsSelect label="所属处室" value={createForm.officeCode || ""} options={officeOptions} loading={lookupLoading} testId="event-create-office" onChange={(value) => setCreateForm((current) => ({ ...current, officeCode: value }))} />
          </div>
          <SmsTextInput label="来源报告编号" value={createForm.sourceReportNo || ""} testId="event-create-source-report" onChange={(value) => setCreateForm((current) => ({ ...current, sourceReportNo: value }))} />
          <SmsTextArea label="事件描述" value={createForm.description || ""} minRows={5} testId="event-create-description" onChange={(value) => setCreateForm((current) => ({ ...current, description: value }))} />
        </SmsFormSection>
      </SmsActionDrawer>

      <SmsActionDrawer
        open={detailOpen}
        title={selectedEvent ? selectedEvent.eventTitle : "事件详情"}
        description="查看事件基础信息、分级状态和调查进度。"
        width={760}
        submitting={saving || detailLoading}
        onClose={() => setDetailOpen(false)}
        actions={[{ key: "triage", label: "分级与指派", variant: "primary", disabled: !canEdit || saving || !selectedEvent, onClick: () => void openTriageDrawer() }]}
      >
        {detailLoading ? (
          <div className="border border-slate-200 bg-slate-50 px-4 py-8 text-sm text-slate-500">正在加载事件详情</div>
        ) : selectedEvent ? (
          <>
            <SmsDetailSection title="基础信息">
              <SmsFieldGrid>
                {field("事件编号", selectedEvent.eventNo)}
                {field("当前状态", getEventStatusLabel(selectedEvent.eventStatus))}
                {field("事件等级", getEventLevelLabel(selectedEvent.eventLevel))}
                {field("事件类别", selectedEvent.eventCategory || "未填写")}
                {field("来源报告", selectedEvent.sourceReportNo || "无")}
                {field("创建时间", formatDateTime(selectedEvent.createdAt))}
                {field("所属部门", selectedEvent.departmentCode ? unitNameMap.get(selectedEvent.departmentCode) ?? selectedEvent.departmentCode : "未填写")}
                {field("所属处室", selectedEvent.officeCode ? unitNameMap.get(selectedEvent.officeCode) ?? selectedEvent.officeCode : "未填写")}
                {field("调查组长", selectedEvent.teamLeaderDisplayName || selectedEvent.teamLeaderUsername || "未指定")}
              </SmsFieldGrid>
            </SmsDetailSection>
            <SmsDetailSection title="事件描述">
              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{selectedEvent.description || "未填写事件描述"}</p>
            </SmsDetailSection>
            <SmsDetailSection title="调查进度">
              <SmsFieldGrid>
                {field("团队成员", selectedEvent.teamMembers.length)}
                {field("证据材料", selectedEvent.evidences.length)}
                {field("时间线记录", selectedEvent.timelines.length)}
                {field("原因分析", selectedEvent.causes.length)}
                {field("调查报告", selectedEvent.reports.length)}
                {field("调查措施", selectedEvent.actions.length)}
              </SmsFieldGrid>
            </SmsDetailSection>
          </>
        ) : (
          <div className="border border-dashed px-4 py-10 text-center text-sm text-slate-500">请选择事件查看详情。</div>
        )}
      </SmsActionDrawer>

      <SmsActionDrawer
        open={triageOpen}
        title="事件分级与调查组长"
        description="确认事件等级，并指定后续调查负责人。"
        width={560}
        submitting={saving}
        onClose={() => setTriageOpen(false)}
        actions={[{ key: "save", label: "保存分级与指派", variant: "primary", disabled: saving || !canEdit || lookupLoading || !selectedEvent, loading: saving, testId: "event-triage-submit", onClick: () => void handleTriage() }]}
      >
        <SmsFormSection title="分级与指派">
          <SmsSelect label="事件等级" value={triageForm.eventLevel || "GENERAL"} options={eventLevelOptions} testId="event-triage-level" onChange={(value) => setTriageForm((current) => ({ ...current, eventLevel: value }))} />
          <SmsSelect label="调查组长" value={triageForm.teamLeaderUsername || ""} options={userOptions} loading={lookupLoading} testId="event-triage-team-leader" onChange={(value) => setTriageForm((current) => ({ ...current, teamLeaderUsername: value }))} />
          <SmsTextArea label="分级说明或调查范围" value={triageForm.comment || ""} minRows={4} testId="event-triage-comment" onChange={(value) => setTriageForm((current) => ({ ...current, comment: value }))} />
        </SmsFormSection>
      </SmsActionDrawer>
    </div>
  );
}

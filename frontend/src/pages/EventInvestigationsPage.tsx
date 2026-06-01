import { useEffect, useMemo, useState, type ReactNode } from "react";
import { RefreshCw } from "lucide-react";

import {
  SmsActionDrawer,
  SmsButton,
  SmsDataTable,
  SmsDateTimeInput,
  SmsDetailSection,
  SmsFieldGrid,
  SmsFilterBar,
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
import { WorkNotice, WorkSection, WorkSectionIntro } from "@/components/sms/work-surface";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { smsApi } from "@/lib/sms-api";
import type {
  CurrentUser,
  EventActionPayload,
  EventCausePayload,
  EventDetail,
  EventEvidencePayload,
  EventReportApprovalPayload,
  EventReportPayload,
  EventSummary,
  EventTeamPayload,
  EventTimelinePayload,
  UserOption,
} from "@/lib/sms-types";

interface EventInvestigationsPageProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
}

type EventTableRow = EventSummary & {
  id: string;
};

const emptyTeamForm: EventTeamPayload = {
  username: "",
  memberRole: "MEMBER",
};

const emptyEvidenceForm: EventEvidencePayload = {
  fileName: "",
  fileKey: "",
  description: "",
};

const emptyTimelineForm: EventTimelinePayload = {
  timelineStage: "调查启动",
  timelineDescription: "",
};

const emptyCauseForm: EventCausePayload = {
  causeCategory: "直接原因",
  causeDescription: "",
  correctiveProposal: "",
};

const emptyReportForm: EventReportPayload = {
  reportSummary: "",
  analysisConclusion: "",
  actionRecommendation: "",
};

const emptyActionForm: EventActionPayload = {
  actionTitle: "",
  actionDescription: "",
  responsibleUsername: "",
  managerUsername: "",
  dueDate: "",
};

const eventStatusLabels: Record<string, string> = {
  REGISTERED: "已登记",
  TRIAGED: "已分级",
  TEAM_ASSIGNED: "已指派调查组",
  INVESTIGATING: "调查中",
  REPORT_PENDING_APPROVAL: "调查报告待审批",
  ACTION_TRACKING: "调查措施跟踪中",
  FEEDBACK_PENDING: "待生成经验反馈",
  CLOSED: "已关闭",
  VOIDED: "已作废",
};

const eventLevelLabels: Record<string, string> = {
  GENERAL: "一般",
  MAJOR: "重大",
  SERIOUS: "严重",
};

const memberRoleLabels: Record<string, string> = {
  LEADER: "调查组长",
  MEMBER: "调查成员",
  OBSERVER: "观察员",
};

const reportStatusLabels: Record<string, string> = {
  DRAFT: "草稿",
  SUBMITTED: "待审批",
  APPROVED: "已批准",
  REJECTED: "已驳回",
};

const actionStatusLabels: Record<string, string> = {
  PENDING_PLAN_SUBMIT: "待提交措施计划",
  PENDING_PLAN_APPROVAL: "措施计划待审批",
  IMPLEMENTING: "措施执行中",
  RECTIFYING: "措施执行中",
  PENDING_COMPLETION_APPROVAL: "措施完成待审批",
  PENDING_VERIFICATION: "待安全侧处理",
  REJECTED_TO_IMPLEMENT: "驳回后重新执行",
  CLOSED: "已关闭",
};

function latestReport(detail: EventDetail | null) {
  if (!detail || detail.reports.length === 0) {
    return null;
  }
  return detail.reports[detail.reports.length - 1];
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

function eventStatusLabel(status: string) {
  return eventStatusLabels[(status || "").toUpperCase()] ?? status ?? "-";
}

function eventLevelLabel(level: string) {
  return eventLevelLabels[(level || "").toUpperCase()] ?? level ?? "-";
}

function memberRoleLabel(role: string) {
  return memberRoleLabels[(role || "").toUpperCase()] ?? role ?? "-";
}

function reportStatusLabel(status: string) {
  return reportStatusLabels[(status || "").toUpperCase()] ?? status ?? "-";
}

function actionStatusLabel(status: string) {
  return actionStatusLabels[(status || "").toUpperCase()] ?? status ?? "-";
}

function statusTone(status?: string | null): SmsStatusTone {
  const normalized = (status || "").toUpperCase();
  if (["CLOSED", "APPROVED"].includes(normalized)) {
    return "success";
  }
  if (["INVESTIGATING", "REPORT_PENDING_APPROVAL", "ACTION_TRACKING", "FEEDBACK_PENDING", "SUBMITTED", "PENDING_VERIFICATION"].includes(normalized)) {
    return "warning";
  }
  if (["REJECTED", "VOIDED", "SERIOUS"].includes(normalized)) {
    return "danger";
  }
  if (["REGISTERED", "TRIAGED", "TEAM_ASSIGNED"].includes(normalized)) {
    return "processing";
  }
  return "default";
}

function DetailField({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className="mt-1 text-sm font-medium text-slate-950">{value}</div>
    </div>
  );
}

function withEmptyOption(label: string, options: SmsOption[]): SmsOption[] {
  return [{ label, value: "" }, ...options];
}

export function EventInvestigationsPage({ currentUser, currentUserError, permissions }: EventInvestigationsPageProps) {
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [selectedEventNo, setSelectedEventNo] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<EventDetail | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailReloadKey, setDetailReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [teamForm, setTeamForm] = useState<EventTeamPayload>(emptyTeamForm);
  const [evidenceForm, setEvidenceForm] = useState<EventEvidencePayload>(emptyEvidenceForm);
  const [timelineForm, setTimelineForm] = useState<EventTimelinePayload>(emptyTimelineForm);
  const [causeForm, setCauseForm] = useState<EventCausePayload>(emptyCauseForm);
  const [reportForm, setReportForm] = useState<EventReportPayload>(emptyReportForm);
  const [reportApprovalComment, setReportApprovalComment] = useState("");
  const [actionForm, setActionForm] = useState<EventActionPayload>(emptyActionForm);

  const canTeamEdit = permissions.has(SMS_PERMISSIONS.eventTeamEdit);
  const canCauseEdit = permissions.has(SMS_PERMISSIONS.eventCauseEdit);
  const canReportEdit = permissions.has(SMS_PERMISSIONS.eventReportEdit);
  const canReportApprove = permissions.has(SMS_PERMISSIONS.eventReportApprove);
  const canActionEdit = permissions.has(SMS_PERMISSIONS.eventActionEdit);

  async function loadData(preferredEventNo?: string) {
    setLoading(true);
    setError("");
    try {
      const eventData = await smsApi.listEvents();
      setEvents(eventData);
      const nextEventNo =
        preferredEventNo && eventData.some((item) => item.eventNo === preferredEventNo)
          ? preferredEventNo
          : eventData[0]?.eventNo ?? "";
      setSelectedEventNo(nextEventNo);
    } catch (loadError) {
      setEvents([]);
      setSelectedEventNo("");
      setError(loadError instanceof Error ? loadError.message : "调查台账加载失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData(selectedEventNo);
  }, []);

  useEffect(() => {
    if (!detailOpen || !selectedEventNo) {
      if (!detailOpen) {
        setSelectedEvent(null);
      }
      return;
    }
    let cancelled = false;
    async function loadDetail() {
      setDetailLoading(true);
      try {
        const [detailResult, userResult] = await Promise.allSettled([
          smsApi.getEventDetail(selectedEventNo),
          canTeamEdit || canActionEdit ? smsApi.listUsers() : Promise.resolve<UserOption[]>([]),
        ]);
        if (detailResult.status === "rejected") {
          throw detailResult.reason;
        }
        if (!cancelled) {
          const detail = detailResult.value;
          setSelectedEvent(detail);
          if (userResult.status === "fulfilled") {
            setUsers(userResult.value.filter((user) => user.status !== "I" && user.status !== "DISABLED"));
          }
        }
      } catch (detailError) {
        if (!cancelled) {
          setSelectedEvent(null);
          setError(detailError instanceof Error ? detailError.message : "调查详情加载失败");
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
  }, [canActionEdit, canTeamEdit, detailOpen, detailReloadKey, selectedEventNo]);

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const keyword = searchKeyword.trim().toLowerCase();
      const matchesKeyword =
        !keyword ||
        [event.eventNo, event.eventTitle, event.eventCategory, event.teamLeaderDisplayName, event.teamLeaderUsername]
          .join(" ")
          .toLowerCase()
          .includes(keyword);
      const matchesStatus = statusFilter === "ALL" || event.eventStatus === statusFilter;
      return matchesKeyword && matchesStatus;
    });
  }, [events, searchKeyword, statusFilter]);

  const tableEvents = useMemo<EventTableRow[]>(
    () => filteredEvents.map((event) => ({ ...event, id: event.eventNo })),
    [filteredEvents],
  );

  const statusOptions = useMemo<SmsOption[]>(
    () => [
      { label: "全部状态", value: "ALL" },
      ...Array.from(new Set(events.map((event) => event.eventStatus))).map((status) => ({
        label: eventStatusLabel(status),
        value: status,
      })),
    ],
    [events],
  );

  const userOptions = useMemo(
    () => withEmptyOption("请选择人员", users.map((user) => ({ label: `${user.displayName}（${user.username}）`, value: user.username }))),
    [users],
  );

  const roleOptions: SmsOption[] = [
    { label: "调查组长", value: "LEADER" },
    { label: "调查成员", value: "MEMBER" },
    { label: "观察员", value: "OBSERVER" },
  ];

  const causeOptions: SmsOption[] = [
    { label: "直接原因", value: "直接原因" },
    { label: "间接原因", value: "间接原因" },
    { label: "管理原因", value: "管理原因" },
  ];

  const filterFields = useMemo<SmsFilterField[]>(
    () => [
      {
        type: "search",
        key: "keyword",
        label: "关键字",
        value: searchKeyword,
        placeholder: "事件编号、标题、类别、调查组长",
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
    ],
    [searchKeyword, statusFilter, statusOptions],
  );

  const currentReport = latestReport(selectedEvent);
  const isInvestigationParticipant =
    !!currentUser &&
    !!selectedEvent &&
    (selectedEvent.teamLeaderUsername === currentUser.username || selectedEvent.teamMembers.some((member) => member.username === currentUser.username));
  const canEditInvestigationMaterial = canTeamEdit || isInvestigationParticipant;
  const canEditInvestigationCause = canCauseEdit || isInvestigationParticipant;
  const canEditInvestigationBase = !!selectedEvent && !["ACTION_TRACKING", "FEEDBACK_PENDING", "CLOSED", "VOIDED"].includes(selectedEvent.eventStatus);
  const canSubmitInvestigationReport =
    !!selectedEvent && ["TEAM_ASSIGNED", "INVESTIGATING", "TRIAGED"].includes(selectedEvent.eventStatus) && (canReportEdit || isInvestigationParticipant);
  const canCreateAction =
    !!selectedEvent &&
    currentReport?.reportStatus === "APPROVED" &&
    !["FEEDBACK_PENDING", "CLOSED", "VOIDED"].includes(selectedEvent.eventStatus);

  function openEventDetail(eventNo: string) {
    setSelectedEventNo(eventNo);
    setDetailOpen(true);
  }

  async function reloadDetailWithSuccess(message: string, eventNo?: string) {
    setSuccess(message);
    await loadData(eventNo ?? selectedEventNo);
    if (eventNo ?? selectedEventNo) {
      setSelectedEventNo(eventNo ?? selectedEventNo);
      setDetailOpen(true);
      setDetailReloadKey((current) => current + 1);
    }
  }

  async function handleAddTeamMember() {
    if (!selectedEvent || !teamForm.username) {
      setError("请选择调查成员");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const updated = await smsApi.addEventTeamMember(selectedEvent.eventNo, teamForm);
      setTeamForm(emptyTeamForm);
      await reloadDetailWithSuccess(`事件 ${updated.eventNo} 已新增调查成员`, updated.eventNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "新增调查成员失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddEvidence() {
    if (!selectedEvent || !evidenceForm.fileName?.trim() || !evidenceForm.fileKey?.trim()) {
      setError("请填写证据文件名和文件标识");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const updated = await smsApi.addEventEvidence(selectedEvent.eventNo, {
        ...evidenceForm,
        description: evidenceForm.description || undefined,
      });
      setEvidenceForm(emptyEvidenceForm);
      await reloadDetailWithSuccess(`事件 ${updated.eventNo} 已新增证据`, updated.eventNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "新增证据失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddTimeline() {
    if (!selectedEvent || !timelineForm.timelineDescription?.trim()) {
      setError("请填写时间线说明");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const updated = await smsApi.addEventTimeline(selectedEvent.eventNo, timelineForm);
      setTimelineForm(emptyTimelineForm);
      await reloadDetailWithSuccess(`事件 ${updated.eventNo} 已记录时间线`, updated.eventNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "新增时间线失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddCause() {
    if (!selectedEvent || !causeForm.causeDescription?.trim()) {
      setError("请填写原因描述");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const updated = await smsApi.addEventCause(selectedEvent.eventNo, {
        ...causeForm,
        correctiveProposal: causeForm.correctiveProposal || undefined,
      });
      setCauseForm(emptyCauseForm);
      await reloadDetailWithSuccess(`事件 ${updated.eventNo} 已新增原因分析`, updated.eventNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "新增原因分析失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitReport() {
    if (!selectedEvent || !reportForm.reportSummary?.trim()) {
      setError("请填写调查报告摘要");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const updated = await smsApi.submitEventReport(selectedEvent.eventNo, {
        ...reportForm,
        analysisConclusion: reportForm.analysisConclusion || undefined,
        actionRecommendation: reportForm.actionRecommendation || undefined,
      });
      setReportForm(emptyReportForm);
      await reloadDetailWithSuccess(`事件 ${updated.eventNo} 已提交调查报告`, updated.eventNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "提交调查报告失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleApproveReport(approved: boolean) {
    if (!selectedEvent) {
      return;
    }
    setSaving(true);
    setError("");
    try {
      const updated = await smsApi.approveEventReport(selectedEvent.eventNo, {
        approved,
        comment: reportApprovalComment || undefined,
      } as EventReportApprovalPayload);
      setReportApprovalComment("");
      await reloadDetailWithSuccess(`事件 ${updated.eventNo} 调查报告已${approved ? "通过" : "驳回"}`, updated.eventNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "审批调查报告失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateAction() {
    if (!selectedEvent || !actionForm.actionTitle?.trim() || !actionForm.responsibleUsername || !actionForm.managerUsername) {
      setError("请填写调查措施标题、责任人和负责人");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const updated = await smsApi.createEventAction(selectedEvent.eventNo, {
        ...actionForm,
        actionDescription: actionForm.actionDescription || undefined,
        dueDate: actionForm.dueDate || undefined,
      });
      setActionForm(emptyActionForm);
      await reloadDetailWithSuccess(`事件 ${updated.eventNo} 已生成调查措施`, updated.eventNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "创建调查措施失败");
    } finally {
      setSaving(false);
    }
  }

  const eventColumns = useMemo<SmsTableColumn<EventTableRow>[]>(
    () => [
      {
        key: "event",
        title: "事件",
        width: 320,
        render: (event) => (
          <button
            type="button"
            data-testid={`event-investigation-row-${event.eventNo}`}
            className="text-left"
            onClick={(clickEvent) => {
              clickEvent.stopPropagation();
              openEventDetail(event.eventNo);
            }}
          >
            <span className="block font-medium text-slate-950">{event.eventTitle}</span>
            <span className="mt-1 block text-xs text-slate-500">{event.eventNo}</span>
          </button>
        ),
      },
      {
        key: "category",
        title: "类别",
        width: 140,
        render: (event) => event.eventCategory || "-",
      },
      {
        key: "level",
        title: "等级",
        width: 110,
        render: (event) => <SmsStatusTag label={eventLevelLabel(event.eventLevel)} tone={statusTone(event.eventLevel)} />,
      },
      {
        key: "status",
        title: "状态",
        width: 150,
        render: (event) => <SmsStatusTag label={eventStatusLabel(event.eventStatus)} tone={statusTone(event.eventStatus)} />,
      },
      {
        key: "leader",
        title: "调查组长",
        width: 160,
        render: (event) => event.teamLeaderDisplayName || event.teamLeaderUsername || "-",
      },
      {
        key: "counts",
        title: "措施 / 反馈",
        width: 140,
        render: (event) => `${event.actionCount} / ${event.feedbackNo || "未生成"}`,
      },
      {
        key: "createdAt",
        title: "创建时间",
        width: 170,
        render: (event) => formatDateTime(event.createdAt),
      },
    ],
    [],
  );

  return (
    <div className="space-y-5 pb-20 lg:pb-6">
      {currentUserError ? <WorkNotice tone="warning">当前用户加载异常：{currentUserError}</WorkNotice> : null}
      {error ? <WorkNotice tone="danger">{error}</WorkNotice> : null}
      {success ? <WorkNotice tone="success">{success}</WorkNotice> : null}

      <WorkSection className="p-0">
        <WorkSectionIntro
          title="调查台账"
          description="维护调查团队、证据、时间线、原因分析、调查报告和调查措施。点击事件行进入处理抽屉。"
          className="px-4 py-4"
          action={
            <SmsButton theme="light" type="tertiary" icon={<RefreshCw className="size-4" />} loading={loading} disabled={saving} onClick={() => void loadData(selectedEventNo)}>
              刷新
            </SmsButton>
          }
        />
        <SmsTableToolbar
          meta={
            <div className="flex flex-wrap gap-2">
              <span>事件 {events.length} 项</span>
              <span>调查中 {events.filter((item) => item.eventStatus === "INVESTIGATING").length} 项</span>
              <span>报告待审 {events.filter((item) => item.eventStatus === "REPORT_PENDING_APPROVAL").length} 项</span>
            </div>
          }
        />
        <SmsFilterBar fields={filterFields} />
        <SmsDataTable
          rowKey="eventNo"
          columns={eventColumns}
          data={tableEvents}
          loading={loading}
          emptyText="当前没有匹配的事件。"
          selectedKey={selectedEventNo}
          onRowSelect={(event) => openEventDetail(event.eventNo)}
        />
      </WorkSection>

      <WorkSection>
        <WorkSectionIntro title="处理说明" description="本页不新增业务能力，只把后端已有的调查团队、证据、原因、报告审批和调查措施动作收进统一抽屉。" />
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <WorkNotice>调查材料：团队、证据、时间线和原因分析在抽屉内维护。</WorkNotice>
          <WorkNotice>调查报告：报告提交后由具备审批权限的用户通过或驳回。</WorkNotice>
          <WorkNotice>调查措施：调查报告批准后生成措施，并联动整改任务。</WorkNotice>
        </div>
      </WorkSection>

      <SmsActionDrawer
        open={detailOpen}
        title={selectedEvent?.eventTitle ?? "调查详情"}
        description={selectedEvent ? `${selectedEvent.eventNo} / ${eventStatusLabel(selectedEvent.eventStatus)}` : "正在加载调查详情"}
        width={960}
        submitting={saving}
        onClose={() => setDetailOpen(false)}
      >
        {detailLoading ? <WorkNotice>正在加载调查详情</WorkNotice> : null}
        {!detailLoading && !selectedEvent ? <WorkNotice>请选择事件查看调查详情。</WorkNotice> : null}
        {selectedEvent ? (
          <>
            <SmsDetailSection title="基础信息" description="事件状态、等级、来源和调查归属。">
              <SmsFieldGrid>
                <DetailField label="事件编号" value={selectedEvent.eventNo} />
                <DetailField label="事件标题" value={selectedEvent.eventTitle} />
                <DetailField label="状态" value={<SmsStatusTag label={eventStatusLabel(selectedEvent.eventStatus)} tone={statusTone(selectedEvent.eventStatus)} />} />
                <DetailField label="等级" value={<SmsStatusTag label={eventLevelLabel(selectedEvent.eventLevel)} tone={statusTone(selectedEvent.eventLevel)} />} />
                <DetailField label="来源报告" value={selectedEvent.sourceReportNo || "-"} />
                <DetailField label="调查组长" value={selectedEvent.teamLeaderDisplayName || selectedEvent.teamLeaderUsername || "-"} />
                <DetailField label="反馈编号" value={selectedEvent.feedbackNo || "未生成"} />
                <DetailField label="创建时间" value={formatDateTime(selectedEvent.createdAt)} />
              </SmsFieldGrid>
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-sm leading-6 text-slate-600">
                {selectedEvent.description || "暂无事件描述"}
              </div>
            </SmsDetailSection>

            <SmsDetailSection title="调查团队">
              <div className="grid gap-3 md:grid-cols-[1fr_160px_auto]">
                <SmsSelect label="成员" value={teamForm.username || ""} onChange={(username) => setTeamForm((current) => ({ ...current, username }))} options={userOptions} testId="event-team-username" />
                <SmsSelect label="角色" value={teamForm.memberRole || "MEMBER"} onChange={(memberRole) => setTeamForm((current) => ({ ...current, memberRole }))} options={roleOptions} testId="event-team-role" />
                <div className="flex items-end">
                  <SmsButton data-testid="event-team-submit" type="primary" theme="light" loading={saving} disabled={!canTeamEdit || !canEditInvestigationBase} onClick={() => void handleAddTeamMember()}>
                    新增成员
                  </SmsButton>
                </div>
              </div>
              <div className="mt-3 space-y-2">
                {selectedEvent.teamMembers.length === 0 ? (
                  <WorkNotice>暂无调查团队成员。</WorkNotice>
                ) : (
                  selectedEvent.teamMembers.map((member) => (
                    <div key={member.memberNo} className="rounded-lg border border-slate-200 px-3 py-3 text-sm">
                      <span className="font-medium text-slate-950">{member.displayName || member.username}</span>
                      <span className="ml-2 text-slate-500">{memberRoleLabel(member.memberRole)}</span>
                    </div>
                  ))
                )}
              </div>
            </SmsDetailSection>

            <SmsDetailSection title="证据与时间线">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="grid gap-3">
                  <SmsTextInput label="证据文件名" value={evidenceForm.fileName || ""} onChange={(fileName) => setEvidenceForm((current) => ({ ...current, fileName }))} placeholder="填写证据文件名" testId="event-evidence-file-name" />
                  <SmsTextInput label="文件标识" value={evidenceForm.fileKey || ""} onChange={(fileKey) => setEvidenceForm((current) => ({ ...current, fileKey }))} placeholder="填写文件标识 / 存储键" testId="event-evidence-file-key" />
                  <SmsTextArea label="证据说明" value={evidenceForm.description || ""} onChange={(description) => setEvidenceForm((current) => ({ ...current, description }))} placeholder="填写证据说明" testId="event-evidence-description" />
                  <SmsButton data-testid="event-evidence-submit" type="primary" theme="light" loading={saving} disabled={!canEditInvestigationMaterial || !canEditInvestigationBase} onClick={() => void handleAddEvidence()}>
                    新增证据
                  </SmsButton>
                </div>
                <div className="grid gap-3">
                  <SmsTextInput label="时间线阶段" value={timelineForm.timelineStage} onChange={(timelineStage) => setTimelineForm((current) => ({ ...current, timelineStage }))} placeholder="填写时间线阶段" testId="event-timeline-stage" />
                  <SmsTextArea label="时间线说明" value={timelineForm.timelineDescription} onChange={(timelineDescription) => setTimelineForm((current) => ({ ...current, timelineDescription }))} placeholder="填写时间线说明" testId="event-timeline-description" />
                  <SmsButton data-testid="event-timeline-submit" type="primary" theme="light" loading={saving} disabled={!canEditInvestigationMaterial || !canEditInvestigationBase} onClick={() => void handleAddTimeline()}>
                    新增时间线
                  </SmsButton>
                </div>
              </div>
              <div className="mt-4 grid gap-2">
                {[...selectedEvent.evidences, ...selectedEvent.timelines].length === 0 ? <WorkNotice>暂无证据和时间线记录。</WorkNotice> : null}
                {selectedEvent.evidences.map((item) => (
                  <div key={item.evidenceNo} className="rounded-lg border border-slate-200 px-3 py-3 text-sm">
                    <span className="font-medium text-slate-950">{item.fileName}</span>
                    <span className="ml-2 text-slate-500">{item.evidenceNo}</span>
                    <div className="mt-1 text-slate-500">{item.description || "未填写说明"}</div>
                  </div>
                ))}
                {selectedEvent.timelines.map((item) => (
                  <div key={item.timelineNo} className="rounded-lg border border-slate-200 px-3 py-3 text-sm">
                    <span className="font-medium text-slate-950">{item.timelineStage}</span>
                    <span className="ml-2 text-slate-500">{formatDateTime(item.createdAt)}</span>
                    <div className="mt-1 text-slate-500">{item.timelineDescription}</div>
                  </div>
                ))}
              </div>
            </SmsDetailSection>

            <SmsDetailSection title="原因分析">
              <div className="grid gap-3 md:grid-cols-[180px_1fr]">
                <SmsSelect label="原因类别" value={causeForm.causeCategory} onChange={(causeCategory) => setCauseForm((current) => ({ ...current, causeCategory }))} options={causeOptions} testId="event-cause-category" />
                <SmsTextInput label="纠正建议" value={causeForm.correctiveProposal || ""} onChange={(correctiveProposal) => setCauseForm((current) => ({ ...current, correctiveProposal }))} placeholder="填写纠正建议（可选）" testId="event-cause-proposal" />
              </div>
              <div className="mt-3">
                <SmsTextArea label="原因描述" value={causeForm.causeDescription} onChange={(causeDescription) => setCauseForm((current) => ({ ...current, causeDescription }))} placeholder="填写原因描述" testId="event-cause-description" />
              </div>
              <SmsButton data-testid="event-cause-submit" className="mt-3" type="primary" theme="light" loading={saving} disabled={!canEditInvestigationCause || !canEditInvestigationBase} onClick={() => void handleAddCause()}>
                新增原因分析
              </SmsButton>
              <div className="mt-4 space-y-2">
                {selectedEvent.causes.length === 0 ? <WorkNotice>暂无原因分析。</WorkNotice> : null}
                {selectedEvent.causes.map((cause) => (
                  <div key={cause.causeNo} className="rounded-lg border border-slate-200 px-3 py-3 text-sm">
                    <span className="font-medium text-slate-950">{cause.causeCategory}</span>
                    <span className="ml-2 text-slate-500">{cause.causeNo}</span>
                    <div className="mt-1 text-slate-500">{cause.causeDescription}</div>
                    {cause.correctiveProposal ? <div className="mt-1 text-slate-500">纠正建议：{cause.correctiveProposal}</div> : null}
                  </div>
                ))}
              </div>
            </SmsDetailSection>

            <SmsDetailSection title="调查报告">
              <div className="grid gap-3">
                <SmsTextArea label="调查报告摘要" value={reportForm.reportSummary} onChange={(reportSummary) => setReportForm((current) => ({ ...current, reportSummary }))} placeholder="填写调查报告摘要" testId="event-report-summary" />
                <SmsTextArea label="原因分析结论" value={reportForm.analysisConclusion || ""} onChange={(analysisConclusion) => setReportForm((current) => ({ ...current, analysisConclusion }))} placeholder="填写原因分析结论" testId="event-report-analysis" />
                <SmsTextArea label="措施建议" value={reportForm.actionRecommendation || ""} onChange={(actionRecommendation) => setReportForm((current) => ({ ...current, actionRecommendation }))} placeholder="填写措施建议" testId="event-report-recommendation" />
                <SmsButton data-testid="event-report-submit" type="primary" theme="solid" loading={saving} disabled={!canSubmitInvestigationReport} onClick={() => void handleSubmitReport()}>
                  提交调查报告
                </SmsButton>
              </div>
              {currentReport ? (
                <div className="mt-4 rounded-lg border border-slate-200 px-3 py-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-slate-950">最新报告 {currentReport.reportNo}</span>
                    <SmsStatusTag label={reportStatusLabel(currentReport.reportStatus)} tone={statusTone(currentReport.reportStatus)} />
                  </div>
                  <div className="mt-2 text-slate-500">{currentReport.reportSummary}</div>
                  {currentReport.reportStatus === "SUBMITTED" ? (
                    <div className="mt-3 grid gap-3">
                      <SmsTextArea label="审批意见" value={reportApprovalComment} onChange={setReportApprovalComment} placeholder="填写审批意见" testId="event-report-approval-comment" />
                      <div className="flex flex-wrap gap-2">
                        <SmsButton data-testid="event-report-approve" type="primary" theme="solid" loading={saving} disabled={!canReportApprove} onClick={() => void handleApproveReport(true)}>
                          审批通过
                        </SmsButton>
                        <SmsButton data-testid="event-report-reject" type="tertiary" theme="light" loading={saving} disabled={!canReportApprove} onClick={() => void handleApproveReport(false)}>
                          驳回报告
                        </SmsButton>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </SmsDetailSection>

            <SmsDetailSection title="调查措施">
              <div className="grid gap-3 md:grid-cols-2">
                <SmsTextInput label="措施标题" value={actionForm.actionTitle} onChange={(actionTitle) => setActionForm((current) => ({ ...current, actionTitle }))} placeholder="填写措施标题" testId="event-action-title" />
                <SmsDateTimeInput label="措施截止时间" value={actionForm.dueDate || ""} onChange={(dueDate) => setActionForm((current) => ({ ...current, dueDate }))} placeholder="选择措施截止时间" testId="event-action-due-date" />
                <SmsSelect label="责任人" value={actionForm.responsibleUsername} onChange={(responsibleUsername) => setActionForm((current) => ({ ...current, responsibleUsername }))} options={userOptions} testId="event-action-responsible" />
                <SmsSelect label="负责人" value={actionForm.managerUsername} onChange={(managerUsername) => setActionForm((current) => ({ ...current, managerUsername }))} options={userOptions} testId="event-action-manager" />
              </div>
              <div className="mt-3">
                <SmsTextArea label="措施说明" value={actionForm.actionDescription || ""} onChange={(actionDescription) => setActionForm((current) => ({ ...current, actionDescription }))} placeholder="填写措施说明" testId="event-action-description" />
              </div>
              <SmsButton data-testid="event-action-submit" className="mt-3" type="primary" theme="solid" loading={saving} disabled={!canActionEdit || !canCreateAction} onClick={() => void handleCreateAction()}>
                生成调查措施
              </SmsButton>
              <div className="mt-4 space-y-2">
                {selectedEvent.actions.length === 0 ? <WorkNotice>暂无调查措施。</WorkNotice> : null}
                {selectedEvent.actions.map((action) => (
                  <div key={action.actionNo} className="rounded-lg border border-slate-200 px-3 py-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-slate-950">{action.actionTitle}</span>
                      <SmsStatusTag label={actionStatusLabel(action.actionStatus)} tone={statusTone(action.actionStatus)} />
                    </div>
                    <div className="mt-1 text-slate-500">{action.actionDescription || "未填写措施说明"}</div>
                    <div className="mt-1 text-slate-500">
                      责任人：{action.responsibleDisplayName || action.responsibleUsername || "-"} / 负责人：{action.managerDisplayName || action.managerUsername || "-"}
                    </div>
                    <div className="mt-1 text-slate-500">整改任务号：{action.rectificationTaskNo || "未生成"}</div>
                  </div>
                ))}
              </div>
            </SmsDetailSection>
          </>
        ) : null}
      </SmsActionDrawer>
    </div>
  );
}

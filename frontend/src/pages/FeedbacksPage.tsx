import { useEffect, useMemo, useState, type ReactNode } from "react";
import { RefreshCw } from "lucide-react";

import {
  SmsActionDrawer,
  SmsButton,
  SmsDataTable,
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
import type { CurrentUser, EventSummary, FeedbackCreatePayload, FeedbackSummary, FeedbackUpdatePayload, UserOption } from "@/lib/sms-types";

interface FeedbacksPageProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
}

type FeedbackTableRow = FeedbackSummary & {
  id: string;
};

const emptyFeedbackForm: FeedbackCreatePayload = {
  eventNo: "",
  feedbackTitle: "",
  feedbackContent: "",
  reviewerUsername: "",
  targetType: "",
  targetNo: "",
  nextFlowType: "",
  flowInstanceNo: "",
};

const emptyEditForm: FeedbackUpdatePayload = {
  feedbackTitle: "",
  feedbackContent: "",
  targetType: "",
  targetNo: "",
  nextFlowType: "",
  flowInstanceNo: "",
};

const feedbackStatusLabels: Record<string, string> = {
  DRAFT: "草稿",
  REVIEW_PENDING: "待审核",
  REVIEW_APPROVED: "审核通过",
  REJECTED: "已退回",
  PUBLISHED: "已发布",
  ARCHIVED: "已归档",
};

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

function feedbackStatusLabel(status: string) {
  return feedbackStatusLabels[(status || "").toUpperCase()] ?? status ?? "-";
}

function statusTone(status?: string | null): SmsStatusTone {
  const normalized = (status || "").toUpperCase();
  if (["REVIEW_APPROVED", "PUBLISHED", "ARCHIVED"].includes(normalized)) {
    return "success";
  }
  if (["REVIEW_PENDING"].includes(normalized)) {
    return "warning";
  }
  if (["REJECTED"].includes(normalized)) {
    return "danger";
  }
  if (["DRAFT"].includes(normalized)) {
    return "processing";
  }
  return "default";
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

export function FeedbacksPage({ currentUser, currentUserError, permissions }: FeedbacksPageProps) {
  const [feedbacks, setFeedbacks] = useState<FeedbackSummary[]>([]);
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [selectedFeedbackNo, setSelectedFeedbackNo] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [createForm, setCreateForm] = useState<FeedbackCreatePayload>(emptyFeedbackForm);
  const [editForm, setEditForm] = useState<FeedbackUpdatePayload>(emptyEditForm);
  const [reviewerUsername, setReviewerUsername] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [publishComment, setPublishComment] = useState("");
  const [archiveComment, setArchiveComment] = useState("");

  const canReview = permissions.has(SMS_PERMISSIONS.feedbackReview);
  const canPublish = permissions.has(SMS_PERMISSIONS.feedbackPublish);
  const isEventManager = Boolean(currentUser?.roles?.includes("EVENT_MANAGER") || currentUser?.businessRoles?.includes("EVENT_MANAGER"));
  const canCreateFeedback = isEventManager && permissions.has(SMS_PERMISSIONS.feedbackView);
  const canLoadFeedbackUsers = permissions.has(SMS_PERMISSIONS.userView) || canCreateFeedback || canPublish;

  async function loadData(preferredFeedbackNo?: string) {
    setLoading(true);
    setError("");
    try {
      const feedbackData = await smsApi.listFeedbacks();
      setFeedbacks(feedbackData);
      const nextFeedbackNo =
        preferredFeedbackNo && feedbackData.some((item) => item.feedbackNo === preferredFeedbackNo)
          ? preferredFeedbackNo
          : feedbackData[0]?.feedbackNo ?? "";
      setSelectedFeedbackNo(nextFeedbackNo);
    } catch (loadError) {
      setFeedbacks([]);
      setSelectedFeedbackNo("");
      setError(loadError instanceof Error ? loadError.message : "经验反馈加载失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData(selectedFeedbackNo);
  }, [canCreateFeedback, canLoadFeedbackUsers]);

  useEffect(() => {
    if (!createOpen && !detailOpen) {
      return;
    }
    let cancelled = false;
    async function loadReferenceData() {
      const [eventResult, userResult] = await Promise.allSettled([
        createOpen && canCreateFeedback ? smsApi.listEvents() : Promise.resolve<EventSummary[]>([]),
        canLoadFeedbackUsers ? smsApi.listUsers() : Promise.resolve<UserOption[]>([]),
      ]);
      if (cancelled) {
        return;
      }
      if (eventResult.status === "fulfilled") {
        setEvents(eventResult.value);
      }
      if (userResult.status === "fulfilled") {
        setUsers(userResult.value.filter((user) => user.status !== "I" && user.status !== "DISABLED"));
      }
    }
    void loadReferenceData();
    return () => {
      cancelled = true;
    };
  }, [canCreateFeedback, canLoadFeedbackUsers, createOpen, detailOpen]);

  const selectedFeedback = useMemo(
    () => feedbacks.find((item) => item.feedbackNo === selectedFeedbackNo) ?? null,
    [feedbacks, selectedFeedbackNo],
  );
  const isFeedbackEditor = Boolean(selectedFeedback?.editorUsername && selectedFeedback.editorUsername === currentUser?.username);
  const isEditableStatus = Boolean(selectedFeedback && ["DRAFT", "REJECTED"].includes(selectedFeedback.feedbackStatus));
  const canEditFeedback = isFeedbackEditor && isEditableStatus;
  const canManageFlowTarget = isEditableStatus && (isFeedbackEditor || isEventManager);
  const isAssignedReviewer = !selectedFeedback?.reviewerUsername || selectedFeedback.reviewerUsername === currentUser?.username;
  const canPublishFeedback = canPublish && isEventManager;

  const reviewerOptions = useMemo(() => {
    return users.filter(
      (user) =>
        user.businessRoles?.includes("EVENT_MANAGER") ||
        user.roles?.includes("EVENT_MANAGER") ||
        user.businessRoles?.includes("SAFETY_ADMIN") ||
        user.roles?.includes("SAFETY_ADMIN"),
    );
  }, [users]);

  const reviewerSelectOptions = useMemo(
    () => withEmptyOption("请选择审核人", reviewerOptions.map((user) => ({ label: `${user.displayName}（${user.username}）`, value: user.username }))),
    [reviewerOptions],
  );

  const eligibleEvents = useMemo(() => events.filter((event) => event.eventStatus === "FEEDBACK_PENDING"), [events]);
  const eligibleEventOptions = useMemo(
    () => withEmptyOption("选择来源事件", eligibleEvents.map((event) => ({ label: `${event.eventTitle}（${event.eventNo}）`, value: event.eventNo }))),
    [eligibleEvents],
  );

  useEffect(() => {
    if (!selectedFeedback) {
      setEditForm(emptyEditForm);
      setReviewerUsername("");
      return;
    }
    setEditForm({
      feedbackTitle: selectedFeedback.feedbackTitle,
      feedbackContent: selectedFeedback.feedbackContent,
      targetType: selectedFeedback.targetType,
      targetNo: selectedFeedback.targetNo,
      nextFlowType: selectedFeedback.nextFlowType,
      flowInstanceNo: selectedFeedback.flowInstanceNo,
    });
    setReviewerUsername(selectedFeedback.reviewerUsername || reviewerOptions[0]?.username || currentUser?.username || "");
  }, [currentUser?.username, reviewerOptions, selectedFeedback]);

  const filteredFeedbacks = useMemo(() => {
    return feedbacks.filter((feedback) => {
      const keyword = searchKeyword.trim().toLowerCase();
      const matchesKeyword =
        !keyword || [feedback.feedbackNo, feedback.feedbackTitle, feedback.eventTitle, feedback.sourceEventNo].join(" ").toLowerCase().includes(keyword);
      const matchesStatus = statusFilter === "ALL" || feedback.feedbackStatus === statusFilter;
      return matchesKeyword && matchesStatus;
    });
  }, [feedbacks, searchKeyword, statusFilter]);

  const tableFeedbacks = useMemo<FeedbackTableRow[]>(
    () => filteredFeedbacks.map((feedback) => ({ ...feedback, id: feedback.feedbackNo })),
    [filteredFeedbacks],
  );

  const statusOptions = useMemo<SmsOption[]>(
    () => [
      { label: "全部状态", value: "ALL" },
      ...Array.from(new Set(feedbacks.map((feedback) => feedback.feedbackStatus))).map((status) => ({
        label: feedbackStatusLabel(status),
        value: status,
      })),
    ],
    [feedbacks],
  );

  const filterFields = useMemo<SmsFilterField[]>(
    () => [
      {
        type: "search",
        key: "keyword",
        label: "关键字",
        value: searchKeyword,
        placeholder: "反馈编号、标题、来源事件",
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

  function openFeedback(feedbackNo: string) {
    setSelectedFeedbackNo(feedbackNo);
    setDetailOpen(true);
  }

  async function refreshAfterAction(feedbackNo: string) {
    await loadData(feedbackNo);
    setSelectedFeedbackNo(feedbackNo);
    setDetailOpen(true);
  }

  async function handleCreateFeedback() {
    if (!canCreateFeedback) {
      setError("当前账号没有创建经验反馈的权限。");
      return;
    }
    if (!createForm.eventNo) {
      setError("请选择来源事件");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const created = await smsApi.createFeedbackFromEvent(createForm.eventNo, {
        ...createForm,
        feedbackTitle: createForm.feedbackTitle || undefined,
        feedbackContent: createForm.feedbackContent || undefined,
        reviewerUsername: createForm.reviewerUsername || undefined,
        targetType: createForm.targetType || undefined,
        targetNo: createForm.targetNo || undefined,
        nextFlowType: createForm.nextFlowType || undefined,
        flowInstanceNo: createForm.flowInstanceNo || undefined,
      });
      setCreateForm(emptyFeedbackForm);
      setCreateOpen(false);
      await refreshAfterAction(created.feedbackNo);
      setSuccess(`经验反馈 ${created.feedbackNo} 已创建`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "创建经验反馈失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateFeedback() {
    if (!selectedFeedback) {
      return;
    }
    setSaving(true);
    setError("");
    try {
      const updated = await smsApi.updateFeedback(selectedFeedback.feedbackNo, {
        feedbackTitle: canEditFeedback ? editForm.feedbackTitle || undefined : undefined,
        feedbackContent: canEditFeedback ? editForm.feedbackContent || undefined : undefined,
        targetType: editForm.targetType ?? "",
        targetNo: editForm.targetNo ?? "",
        nextFlowType: editForm.nextFlowType ?? "",
        flowInstanceNo: editForm.flowInstanceNo ?? "",
      });
      await refreshAfterAction(updated.feedbackNo);
      setSuccess(`经验反馈 ${updated.feedbackNo} 已保存`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "保存经验反馈失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitReview() {
    if (!selectedFeedback || !currentUser) {
      return;
    }
    setSaving(true);
    setError("");
    try {
      const updated = await smsApi.submitFeedbackReview(selectedFeedback.feedbackNo, {
        reviewerUsername: reviewerUsername || undefined,
        comment: reviewComment || undefined,
      });
      setReviewComment("");
      await refreshAfterAction(updated.feedbackNo);
      setSuccess(`经验反馈 ${updated.feedbackNo} 已提交审核`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "提交经验反馈审核失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleReviewDecision(approved: boolean) {
    if (!selectedFeedback) {
      return;
    }
    setSaving(true);
    setError("");
    try {
      const updated = await smsApi.reviewFeedback(selectedFeedback.feedbackNo, {
        approved,
        comment: reviewComment || undefined,
      });
      setReviewComment("");
      await refreshAfterAction(updated.feedbackNo);
      setSuccess(`经验反馈 ${updated.feedbackNo} 已${approved ? "审核通过" : "退回修改"}`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "审核经验反馈失败");
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish() {
    if (!selectedFeedback) {
      return;
    }
    setSaving(true);
    setError("");
    try {
      const updated = await smsApi.publishFeedback(selectedFeedback.feedbackNo, {
        comment: publishComment || undefined,
      });
      setPublishComment("");
      await refreshAfterAction(updated.feedbackNo);
      setSuccess(`经验反馈 ${updated.feedbackNo} 已发布`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "发布经验反馈失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive() {
    if (!selectedFeedback) {
      return;
    }
    setSaving(true);
    setError("");
    try {
      const updated = await smsApi.archiveFeedback(selectedFeedback.feedbackNo, {
        comment: archiveComment || undefined,
      });
      setArchiveComment("");
      await refreshAfterAction(updated.feedbackNo);
      setSuccess(`经验反馈 ${updated.feedbackNo} 已归档`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "归档经验反馈失败");
    } finally {
      setSaving(false);
    }
  }

  const feedbackColumns = useMemo<SmsTableColumn<FeedbackTableRow>[]>(
    () => [
      {
        key: "feedback",
        title: "经验反馈",
        width: 320,
        render: (feedback) => (
          <button
            type="button"
            data-testid={`feedback-row-${feedback.feedbackNo}`}
            className="text-left"
            onClick={(event) => {
              event.stopPropagation();
              openFeedback(feedback.feedbackNo);
            }}
          >
            <span className="block font-medium text-slate-950">{feedback.feedbackTitle}</span>
            <span className="mt-1 block text-xs text-slate-500">{feedback.feedbackNo}</span>
          </button>
        ),
      },
      {
        key: "event",
        title: "来源事件",
        width: 260,
        render: (feedback) => (
          <div className="text-sm text-slate-600">
            <div>{feedback.eventTitle || "-"}</div>
            <div className="mt-1 text-xs text-slate-500">{feedback.sourceEventNo || "-"}</div>
          </div>
        ),
      },
      {
        key: "status",
        title: "状态",
        width: 130,
        render: (feedback) => <SmsStatusTag label={feedbackStatusLabel(feedback.feedbackStatus)} tone={statusTone(feedback.feedbackStatus)} />,
      },
      {
        key: "editor",
        title: "编辑 / 审核",
        width: 220,
        render: (feedback) => (
          <div className="text-sm text-slate-600">
            <div>{feedback.editorDisplayName || feedback.editorUsername || "-"}</div>
            <div className="mt-1 text-xs text-slate-500">{feedback.reviewerDisplayName || feedback.reviewerUsername || "-"}</div>
          </div>
        ),
      },
      {
        key: "target",
        title: "流出目标",
        width: 170,
        render: (feedback) => `${feedback.targetType || "-"} / ${feedback.targetNo || "-"}`,
      },
      {
        key: "createdAt",
        title: "创建时间",
        width: 170,
        render: (feedback) => formatDateTime(feedback.createdAt),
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
          title="经验反馈"
          description="从事件生成经验反馈，并完成审核、发布和归档。点击表格行进入详情抽屉。"
          className="px-4 py-4"
          action={
            <div className="flex flex-wrap items-center gap-2">
              {canCreateFeedback ? (
                <SmsButton type="primary" theme="solid" onClick={() => setCreateOpen(true)}>
                  新建反馈
                </SmsButton>
              ) : null}
              <SmsButton theme="light" type="tertiary" icon={<RefreshCw className="size-4" />} loading={loading} disabled={saving} onClick={() => void loadData(selectedFeedbackNo)}>
                刷新
              </SmsButton>
            </div>
          }
        />
        <SmsTableToolbar
          meta={
            <div className="flex flex-wrap gap-2">
              <span>反馈 {feedbacks.length} 项</span>
              <span>待审核 {feedbacks.filter((item) => item.feedbackStatus === "REVIEW_PENDING").length} 项</span>
              <span>已发布 {feedbacks.filter((item) => item.feedbackStatus === "PUBLISHED").length} 项</span>
            </div>
          }
        />
        <SmsFilterBar fields={filterFields} />
        <SmsDataTable
          rowKey="feedbackNo"
          columns={feedbackColumns}
          data={tableFeedbacks}
          loading={loading}
          emptyText="当前没有匹配的经验反馈。"
          selectedKey={selectedFeedbackNo}
          onRowSelect={(feedback) => openFeedback(feedback.feedbackNo)}
        />
      </WorkSection>

      <SmsActionDrawer
        open={createOpen}
        title="新建反馈"
        description="只从已进入经验反馈阶段的事件生成，不新增其他来源。"
        width={820}
        submitting={saving}
        onClose={() => setCreateOpen(false)}
      >
        {canCreateFeedback ? (
          <>
            <div className="grid gap-3 lg:grid-cols-2">
              <SmsSelect label="来源事件" value={createForm.eventNo || ""} onChange={(eventNo) => setCreateForm((current) => ({ ...current, eventNo }))} options={eligibleEventOptions} testId="feedback-create-event" />
              <SmsSelect label="审核人" value={createForm.reviewerUsername || ""} onChange={(reviewerUsername) => setCreateForm((current) => ({ ...current, reviewerUsername }))} options={reviewerSelectOptions} testId="feedback-create-reviewer" />
              <SmsTextInput label="反馈标题" value={createForm.feedbackTitle || ""} onChange={(feedbackTitle) => setCreateForm((current) => ({ ...current, feedbackTitle }))} placeholder="可选，留空由后端生成" testId="feedback-title" />
              <SmsTextInput label="流出对象类型" value={createForm.targetType || ""} onChange={(targetType) => setCreateForm((current) => ({ ...current, targetType }))} placeholder="可选" />
              <SmsTextInput label="流出对象编号" value={createForm.targetNo || ""} onChange={(targetNo) => setCreateForm((current) => ({ ...current, targetNo }))} placeholder="可选" />
              <SmsTextInput label="下一流程类型" value={createForm.nextFlowType || ""} onChange={(nextFlowType) => setCreateForm((current) => ({ ...current, nextFlowType }))} placeholder="可选" />
              <SmsTextInput label="流程实例号" value={createForm.flowInstanceNo || ""} onChange={(flowInstanceNo) => setCreateForm((current) => ({ ...current, flowInstanceNo }))} placeholder="可选" />
            </div>
            <div className="mt-3">
              <SmsTextArea label="反馈内容" value={createForm.feedbackContent || ""} onChange={(feedbackContent) => setCreateForm((current) => ({ ...current, feedbackContent }))} placeholder="可选，留空由后端生成" testId="feedback-content" />
            </div>
            <SmsButton data-testid="feedback-create-submit" className="mt-3" type="primary" theme="solid" loading={saving} onClick={() => void handleCreateFeedback()}>
              创建经验反馈
            </SmsButton>
          </>
        ) : (
          <WorkNotice tone="warning">当前账号没有创建经验反馈的权限。</WorkNotice>
        )}
      </SmsActionDrawer>

      <SmsActionDrawer
        open={detailOpen}
        title={selectedFeedback?.feedbackTitle ?? "反馈详情"}
        description={selectedFeedback ? `${selectedFeedback.feedbackNo} / ${feedbackStatusLabel(selectedFeedback.feedbackStatus)}` : "正在加载反馈详情"}
        width={860}
        submitting={saving}
        onClose={() => setDetailOpen(false)}
      >
        {!selectedFeedback ? <WorkNotice>请选择经验反馈查看详情。</WorkNotice> : null}
        {selectedFeedback ? (
          <>
            <SmsDetailSection title="基础信息" description="反馈来源、状态、编辑审核和流出目标。">
              <SmsFieldGrid>
                <DetailField label="反馈编号" value={selectedFeedback.feedbackNo} />
                <DetailField label="反馈标题" value={selectedFeedback.feedbackTitle} />
                <DetailField label="状态" value={<SmsStatusTag label={feedbackStatusLabel(selectedFeedback.feedbackStatus)} tone={statusTone(selectedFeedback.feedbackStatus)} />} />
                <DetailField label="来源事件" value={`${selectedFeedback.eventTitle || "-"} / ${selectedFeedback.sourceEventNo || "-"}`} />
                <DetailField label="编辑人" value={selectedFeedback.editorDisplayName || selectedFeedback.editorUsername || "-"} />
                <DetailField label="审核人" value={selectedFeedback.reviewerDisplayName || selectedFeedback.reviewerUsername || "-"} />
                <DetailField label="发布人" value={selectedFeedback.publisherDisplayName || selectedFeedback.publishedByDisplayName || selectedFeedback.publisherUsername || selectedFeedback.publishedByUsername || "-"} />
                <DetailField label="流出目标" value={`${selectedFeedback.targetType || "-"} / ${selectedFeedback.targetNo || "-"}`} />
                <DetailField label="下一流程" value={`${selectedFeedback.nextFlowType || "-"} / ${selectedFeedback.flowInstanceNo || "-"}`} />
                <DetailField label="创建时间" value={formatDateTime(selectedFeedback.createdAt)} />
              </SmsFieldGrid>
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-sm leading-6 text-slate-600">
                {selectedFeedback.feedbackContent || "暂无反馈内容"}
              </div>
            </SmsDetailSection>

            <SmsDetailSection title="反馈维护" description="草稿或退回状态下可维护正文；草稿或退回状态可维护流出目标。">
              <div className="grid gap-3">
                <SmsTextInput label="反馈标题" value={editForm.feedbackTitle || ""} onChange={(feedbackTitle) => setEditForm((current) => ({ ...current, feedbackTitle }))} placeholder="填写反馈标题" disabled={!canEditFeedback} testId="feedback-edit-title" />
                <SmsTextArea label="反馈内容" value={editForm.feedbackContent || ""} onChange={(feedbackContent) => setEditForm((current) => ({ ...current, feedbackContent }))} placeholder="填写反馈内容" disabled={!canEditFeedback} testId="feedback-edit-content" />
                <div className="grid gap-3 md:grid-cols-2">
                  <SmsTextInput label="流出对象类型" value={editForm.targetType || ""} onChange={(targetType) => setEditForm((current) => ({ ...current, targetType }))} placeholder="填写流出对象类型" disabled={!canManageFlowTarget} testId="feedback-target-type" />
                  <SmsTextInput label="流出对象编号" value={editForm.targetNo || ""} onChange={(targetNo) => setEditForm((current) => ({ ...current, targetNo }))} placeholder="填写流出对象编号" disabled={!canManageFlowTarget} testId="feedback-target-no" />
                  <SmsTextInput label="下一流程类型" value={editForm.nextFlowType || ""} onChange={(nextFlowType) => setEditForm((current) => ({ ...current, nextFlowType }))} placeholder="填写下一流程类型" disabled={!canManageFlowTarget} testId="feedback-next-flow-type" />
                  <SmsTextInput label="流程实例号" value={editForm.flowInstanceNo || ""} onChange={(flowInstanceNo) => setEditForm((current) => ({ ...current, flowInstanceNo }))} placeholder="填写流程实例号" disabled={!canManageFlowTarget} testId="feedback-flow-instance-no" />
                </div>
                <SmsButton data-testid="feedback-update-submit" type="primary" theme="light" loading={saving} disabled={!canManageFlowTarget} onClick={() => void handleUpdateFeedback()}>
                  保存反馈
                </SmsButton>
              </div>
            </SmsDetailSection>

            <SmsDetailSection title="提交与审核">
              <div className="grid gap-3 md:grid-cols-2">
                <SmsSelect label="审核人" value={reviewerUsername} onChange={setReviewerUsername} options={reviewerSelectOptions} testId="feedback-reviewer" />
                <SmsTextArea label="审核说明" value={reviewComment} onChange={setReviewComment} placeholder="填写审核说明" testId="feedback-review-comment" />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <SmsButton data-testid="feedback-review-submit" type="primary" theme="solid" loading={saving} disabled={!canEditFeedback || !reviewerUsername} onClick={() => void handleSubmitReview()}>
                  提交审核
                </SmsButton>
                <SmsButton data-testid="feedback-review-approve" type="primary" theme="light" loading={saving} disabled={!canReview || !isAssignedReviewer || selectedFeedback.feedbackStatus !== "REVIEW_PENDING"} onClick={() => void handleReviewDecision(true)}>
                  审核通过
                </SmsButton>
                <SmsButton data-testid="feedback-review-reject" type="tertiary" theme="light" loading={saving} disabled={!canReview || !isAssignedReviewer || selectedFeedback.feedbackStatus !== "REVIEW_PENDING"} onClick={() => void handleReviewDecision(false)}>
                  退回
                </SmsButton>
              </div>
            </SmsDetailSection>

            <SmsDetailSection title="发布与归档">
              <div className="grid gap-3 md:grid-cols-2">
                <SmsTextArea label="发布说明" value={publishComment} onChange={setPublishComment} placeholder="填写发布说明" testId="feedback-publish-comment" />
                <SmsTextArea label="归档说明" value={archiveComment} onChange={setArchiveComment} placeholder="填写归档说明" testId="feedback-archive-comment" />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <SmsButton data-testid="feedback-publish-submit" type="primary" theme="solid" loading={saving} disabled={!canPublishFeedback || selectedFeedback.feedbackStatus !== "REVIEW_APPROVED"} onClick={() => void handlePublish()}>
                  发布反馈
                </SmsButton>
                <SmsButton data-testid="feedback-archive-submit" type="tertiary" theme="light" loading={saving} disabled={!canPublishFeedback || selectedFeedback.feedbackStatus !== "PUBLISHED"} onClick={() => void handleArchive()}>
                  归档反馈
                </SmsButton>
              </div>
            </SmsDetailSection>
          </>
        ) : null}
      </SmsActionDrawer>
    </div>
  );
}

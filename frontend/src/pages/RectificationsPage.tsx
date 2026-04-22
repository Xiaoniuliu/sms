import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LoaderCircle, RefreshCcw } from "lucide-react";
import { AttachmentCenter } from "@/components/AttachmentCenter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { smsApi } from "@/lib/sms-api";
import {
  formatDateTime,
  getActionResultLabel,
  getRectificationApprovalStageLabel,
  getRectificationFeedbackTypeLabel,
  getRectificationStageLabel,
  getRectificationStatusLabel,
  getReportTypeLabel,
  getStatusBadgeVariant,
} from "@/lib/sms-display";
import type { CurrentUser, RectificationStatus, RectificationTaskDetail, RectificationTaskItem, UserOption } from "@/lib/sms-types";

interface RectificationsPageProps {
  mode: "rectification" | "department" | "verification";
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

function SectionBlock({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-[2rem] border border-slate-200 bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.04)]">
      <div>
        <h3 className="font-medium text-slate-900">{title}</h3>
        <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
      </div>
      {children}
    </section>
  );
}

function DetailField({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-medium text-slate-900">{value && String(value).trim() ? value : "-"}</p>
    </div>
  );
}

function roleText(roles?: string[]) {
  const values = (roles ?? []).map((role) => ROLE_LABELS[role] ?? role);
  return values.length > 0 ? values.join(" / ") : "未分配角色";
}

function formatUser(user: UserOption) {
  return `${user.displayName} / ${user.username} / ${roleText(user.roles)} / ${user.orgCode}`;
}

function resolveUser(users: UserOption[], userId: string | number) {
  const normalizedUserId = String(userId ?? "");
  if (!normalizedUserId) {
    return "-";
  }
  const matched = users.find((user) => String(user.userId) === normalizedUserId);
  return matched ? formatUser(matched) : normalizedUserId;
}

function viewCopy(mode: RectificationsPageProps["mode"]) {
  switch (mode) {
    case "department":
      return {
        title: "部门处理台",
        description: "聚焦部门接口人和部门负责人的接收、分发、计划审批与完工审批事项。",
      };
    case "verification":
      return {
        title: "安全验证",
        description: "只展示需要安全管理员完成最终验证与关闭归档的整改任务。",
      };
    default:
      return {
        title: "整改任务台",
        description: "聚焦整改责任人的计划提交、整改实施和结果提交流程。",
      };
  }
}

function taskMatchesMode(task: RectificationTaskItem, mode: RectificationsPageProps["mode"], currentUser: CurrentUser | null) {
  if (!currentUser) {
    return false;
  }
  const userId = String(currentUser.userId);
  if (mode === "department") {
    if (["PENDING_ACCEPT", "PENDING_INTERNAL_ASSIGN"].includes(task.status)) {
      return String(task.departmentContactId) === userId;
    }
    if (["PENDING_PLAN_APPROVAL", "PENDING_COMPLETION_APPROVAL"].includes(task.status)) {
      return String(task.departmentApproverId) === userId;
    }
    return false;
  }
  if (mode === "verification") {
    return task.status === "PENDING_VERIFICATION";
  }
  return String(task.assigneeId) === userId && ["PENDING_PLAN_SUBMIT", "IMPLEMENTING", "REJECTED_TO_IMPLEMENT", "RECTIFYING"].includes(task.status);
}

export function RectificationsPage({ mode, currentUser, currentUserError, permissions }: RectificationsPageProps) {
  const pageSize = 6;
  const [tasks, setTasks] = useState<RectificationTaskItem[]>([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [tasksError, setTasksError] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTaskNo, setSelectedTaskNo] = useState("");
  const [selectedTask, setSelectedTask] = useState<RectificationTaskDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [users, setUsers] = useState<UserOption[]>([]);
  const [usersError, setUsersError] = useState("");
  const [internalAssignForm, setInternalAssignForm] = useState({
    assigneeUserId: "",
    departmentApproverUserId: "",
    comment: "",
  });
  const [planForm, setPlanForm] = useState({
    planContent: "",
    planDueDate: "2026-04-30T18:00:00+08:00",
    evidenceKey: "",
  });
  const [resultForm, setResultForm] = useState({
    result: "",
    evidenceKey: "",
  });
  const [approvalComment, setApprovalComment] = useState("");
  const [completionComment, setCompletionComment] = useState("");
  const [verifyPassed, setVerifyPassed] = useState(true);
  const [verifyComment, setVerifyComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const inputClass =
    "h-11 w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-3 text-sm outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200";
  const textareaClass =
    "min-h-24 w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-sm outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200";

  const copy = viewCopy(mode);
  const selectedTaskSummary = useMemo(() => tasks.find((task) => task.taskNo === selectedTaskNo) ?? null, [selectedTaskNo, tasks]);
  const visibleTasks = useMemo(() => tasks.filter((task) => taskMatchesMode(task, mode, currentUser)), [tasks, mode, currentUser]);

  const stageCards = useMemo(
    () => [
      { key: "pending-dept", title: "待部门接收", count: visibleTasks.filter((task) => ["PENDING_ACCEPT", "PENDING_INTERNAL_ASSIGN"].includes(task.status)).length, variant: "default" as const },
      { key: "pending-plan", title: "待计划处理", count: visibleTasks.filter((task) => ["PENDING_PLAN_SUBMIT", "PENDING_PLAN_APPROVAL"].includes(task.status)).length, variant: "warning" as const },
      { key: "implementing", title: "整改实施中", count: visibleTasks.filter((task) => ["IMPLEMENTING", "REJECTED_TO_IMPLEMENT", "RECTIFYING"].includes(task.status)).length, variant: "warning" as const },
      { key: "pending-close", title: "待完工/验证", count: visibleTasks.filter((task) => ["PENDING_COMPLETION_APPROVAL", "PENDING_VERIFICATION"].includes(task.status)).length, variant: "default" as const },
      { key: "closed", title: "已关闭", count: visibleTasks.filter((task) => task.status === "CLOSED").length, variant: "success" as const },
    ],
    [visibleTasks],
  );

  const filteredTasks = useMemo(() => visibleTasks.filter((task) => statusFilter === "ALL" || task.status === statusFilter), [statusFilter, visibleTasks]);

  const sortedTasks = useMemo(() => {
    const data = [...filteredTasks];
    data.sort((left, right) => {
      const compared = left.taskNo.localeCompare(right.taskNo);
      return sortDirection === "asc" ? compared : -compared;
    });
    return data;
  }, [filteredTasks, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sortedTasks.length / pageSize));
  const pagedTasks = useMemo(() => sortedTasks.slice((currentPage - 1) * pageSize, currentPage * pageSize), [currentPage, sortedTasks]);

  const hasTransition = (transition: string) => selectedTask?.allowedTransitions.includes(transition as never) ?? false;
  const isDepartmentContact = currentUser && selectedTask ? String(selectedTask.departmentContactId) === String(currentUser.userId) : false;
  const isDepartmentApprover = currentUser && selectedTask ? String(selectedTask.departmentApproverId) === String(currentUser.userId) : false;
  const isAssignee = currentUser && selectedTask ? String(selectedTask.assigneeId) === String(currentUser.userId) : false;

  const canAccept = permissions.has(SMS_PERMISSIONS.departmentWorkbenchAccept) && hasTransition("DEPT_ACCEPT") && isDepartmentContact;
  const canInternalAssign = permissions.has(SMS_PERMISSIONS.departmentWorkbenchInternalAssign) && hasTransition("INTERNAL_ASSIGN") && isDepartmentContact;
  const canSubmitPlan = permissions.has(SMS_PERMISSIONS.rectificationTaskSubmitPlan) && hasTransition("SUBMIT_PLAN") && isAssignee;
  const canApprovePlan =
    permissions.has(SMS_PERMISSIONS.departmentWorkbenchApprovePlan) &&
    (hasTransition("APPROVE_PLAN") || hasTransition("REJECT_PLAN")) &&
    isDepartmentApprover;
  const canSubmitResult = permissions.has(SMS_PERMISSIONS.rectificationTaskSubmitResult) && hasTransition("SUBMIT_RESULT") && isAssignee;
  const canApproveCompletion =
    permissions.has(SMS_PERMISSIONS.departmentWorkbenchApproveCompletion) &&
    (hasTransition("APPROVE_COMPLETION") || hasTransition("REJECT_COMPLETION")) &&
    isDepartmentApprover;
  const canVerify = permissions.has(SMS_PERMISSIONS.safetyVerificationVerify) && (hasTransition("VERIFY_PASS") || hasTransition("VERIFY_REJECT"));
  const hasAction = canAccept || canInternalAssign || canSubmitPlan || canApprovePlan || canSubmitResult || canApproveCompletion || canVerify;

  const assigneeCandidates = useMemo(() => {
    const matched = users.filter(
      (user) => user.status !== "DISABLED" && ((user.roles ?? []).includes("RECTIFICATION_OWNER") || (user.roles ?? []).includes("DEPARTMENT_MANAGER")),
    );
    return matched.length > 0 ? matched : users.filter((user) => user.status !== "DISABLED" && !(user.roles ?? []).includes("SAFETY_ADMIN"));
  }, [users]);

  const approverCandidates = useMemo(() => {
    const matched = users.filter((user) => user.status !== "DISABLED" && (user.roles ?? []).includes("DEPARTMENT_MANAGER"));
    return matched.length > 0 ? matched : users.filter((user) => user.status !== "DISABLED" && !(user.roles ?? []).includes("SAFETY_ADMIN"));
  }, [users]);

  async function loadTasks(preferredTaskNo?: string) {
    setTasksLoading(true);
    try {
      const data = await smsApi.listRectifications();
      setTasks(data);
      setTasksError("");
      const availableTaskNo =
        preferredTaskNo && data.some((item) => item.taskNo === preferredTaskNo)
          ? preferredTaskNo
          : data.find((item) => taskMatchesMode(item, mode, currentUser))?.taskNo ?? "";
      setSelectedTaskNo(availableTaskNo);
    } catch (error) {
      setTasks([]);
      setSelectedTaskNo("");
      setTasksError(error instanceof Error ? error.message : "整改任务加载失败");
    } finally {
      setTasksLoading(false);
    }
  }

  async function loadTaskDetail(taskNo: string) {
    if (!taskNo) {
      setSelectedTask(null);
      setDetailError("");
      return;
    }

    setDetailLoading(true);
    try {
      const detail = await smsApi.getRectificationDetail(taskNo);
      setSelectedTask(detail);
      setDetailError("");
      setActionError("");
      setActionSuccess("");
      setPlanForm((prev) => ({ ...prev, planContent: detail.planContent || "", planDueDate: detail.planDueDate || prev.planDueDate }));
      setResultForm((prev) => ({ ...prev, result: detail.completionSummary || "" }));
    } catch (error) {
      setSelectedTask(null);
      setDetailError(error instanceof Error ? error.message : "整改任务详情加载失败");
    } finally {
      setDetailLoading(false);
    }
  }

  async function loadUsers() {
    try {
      const data = await smsApi.listUsers();
      setUsers(data);
      setUsersError("");
      setInternalAssignForm((prev) => ({
        ...prev,
        assigneeUserId: data.some((user) => String(user.userId) === prev.assigneeUserId) ? prev.assigneeUserId : "",
        departmentApproverUserId: data.some((user) => String(user.userId) === prev.departmentApproverUserId) ? prev.departmentApproverUserId : "",
      }));
    } catch (error) {
      setUsers([]);
      setUsersError(error instanceof Error ? error.message : "用户列表加载失败");
    }
  }

  async function refreshAfterAction(taskNo: string) {
    await loadTasks(taskNo);
    await loadTaskDetail(taskNo);
  }

  useEffect(() => {
    void loadTasks();
    void loadUsers();
  }, [mode, currentUser?.userId]);

  useEffect(() => {
    if (selectedTaskNo) {
      void loadTaskDetail(selectedTaskNo);
    } else {
      setSelectedTask(null);
    }
  }, [selectedTaskNo]);

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, sortDirection, mode]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (!selectedTaskNo || sortedTasks.some((task) => task.taskNo === selectedTaskNo)) {
      return;
    }
    setSelectedTaskNo(sortedTasks[0]?.taskNo ?? "");
  }, [selectedTaskNo, sortedTasks]);

  async function runAction(action: () => Promise<unknown>, successMessage: string) {
    if (!selectedTask) {
      setActionError("请先选择一条整改任务。");
      return;
    }

    setSubmitting(true);
    setActionError("");
    setActionSuccess("");
    try {
      await action();
      setActionSuccess(successMessage);
      await refreshAfterAction(selectedTask.taskNo);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "处理失败");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleInternalAssign() {
    if (!selectedTask) {
      setActionError("请先选择一条整改任务。");
      return;
    }
    if (!internalAssignForm.assigneeUserId || !internalAssignForm.departmentApproverUserId) {
      setActionError("请选择责任人和部门负责人。");
      return;
    }

    await runAction(
      () =>
        smsApi.internalAssignReport(selectedTask.sourceNo, {
          operatorId: String(currentUser?.userId ?? ""),
          assigneeUserId: internalAssignForm.assigneeUserId,
          departmentApproverUserId: internalAssignForm.departmentApproverUserId,
          comment: internalAssignForm.comment,
        }),
      "内部分发已完成，下一步请由责任人提交整改计划。",
    );
  }

  async function handleSubmitPlan() {
    if (!selectedTask) {
      setActionError("请先选择一条整改任务。");
      return;
    }

    const planContent = planForm.planContent.trim();
    const planDueDate = planForm.planDueDate.trim();
    const evidenceKey = planForm.evidenceKey.trim();

    if (!planContent) {
      setActionError("请填写整改计划。");
      return;
    }

    if (!planDueDate) {
      setActionError("请填写计划完成时间。");
      return;
    }

    await runAction(
      () =>
        smsApi.submitRectificationPlan(selectedTask.taskNo, {
          submittedBy: String(currentUser?.userId ?? ""),
          planContent,
          planDueDate,
          evidenceKey,
        }),
      "整改计划已提交，下一步请由部门负责人审批。",
    );
  }

  return (
    <div className="space-y-6 pb-20 lg:pb-6">
      <section className="grid gap-4 md:grid-cols-5">
        {stageCards.map((stage) => (
          <Card key={stage.key} className="rounded-[2rem] border-white/75 bg-white/92 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
            <CardContent className="pt-6">
              <div className="mb-3">
                <Badge variant={stage.variant}>{stage.title}</Badge>
              </div>
              <p className="text-3xl font-semibold tracking-tight text-slate-950">{stage.count}</p>
              <p className="mt-2 text-sm text-slate-500">当前处于该阶段的整改任务数量</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(380px,1fr)]">
        <Card className="rounded-[2rem] border-white/75 bg-white/92 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
          <CardHeader className="pb-4">
            <CardTitle className="text-2xl tracking-tight">{copy.title}</CardTitle>
            <CardDescription>{copy.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:justify-end">
              <select className="h-12 rounded-2xl border border-slate-200 bg-white px-3 text-sm" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="ALL">全部状态</option>
                {Array.from(new Set(visibleTasks.map((task) => task.status))).map((status) => (
                  <option key={status} value={status}>
                    {getRectificationStatusLabel(status)}
                  </option>
                ))}
              </select>
              <select className="h-12 rounded-2xl border border-slate-200 bg-white px-3 text-sm" value={sortDirection} onChange={(event) => setSortDirection(event.target.value as "asc" | "desc")}>
                <option value="desc">任务号降序</option>
                <option value="asc">任务号升序</option>
              </select>
              <Button variant="outline" className="h-12 rounded-2xl border-slate-200 bg-white hover:bg-slate-50" onClick={() => void loadTasks(selectedTaskNo)}>
                <RefreshCcw className="size-4" />
                刷新任务
              </Button>
            </div>

            {tasksError ? <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{tasksError}</div> : null}

            <div className="space-y-4">
              {tasksLoading ? (
                <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-10 text-sm text-slate-500">
                  <LoaderCircle className="size-4 animate-spin" />
                  正在加载整改任务
                </div>
              ) : pagedTasks.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 px-4 py-10 text-sm text-slate-500">当前没有与本视图匹配的整改任务。</div>
              ) : (
                pagedTasks.map((task) => {
                  const isSelected = task.taskNo === selectedTaskNo;
                  return (
                    <button
                      key={task.taskNo}
                      onClick={() => setSelectedTaskNo(task.taskNo)}
                      className={`flex w-full flex-col gap-4 rounded-[1.75rem] border p-5 text-left transition-colors lg:flex-row lg:items-center lg:justify-between ${
                        isSelected ? "border-amber-200 bg-amber-50/70 shadow-[0_8px_18px_rgba(15,23,42,0.04)]" : "border-slate-200 bg-white hover:bg-slate-50/80"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-slate-900">{task.reportTitle || task.sourceNo || task.taskNo}</span>
                          <Badge variant={getStatusBadgeVariant(task.status)}>{getRectificationStatusLabel(task.status)}</Badge>
                        </div>
                        <p className="text-sm text-slate-700">报告编号：{task.sourceNo}</p>
                        <p className="text-sm text-slate-500">任务编号：{task.taskNo}</p>
                        <p className="text-sm text-slate-500">当前阶段：{getRectificationStageLabel(task.currentStage)}</p>
                      </div>
                      <span className="text-sm text-slate-500">点击查看详情</span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between gap-3 text-sm text-slate-500">
              <span>
                共 {sortedTasks.length} 条，第 {currentPage} / {totalPages} 页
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

        <Card className="rounded-[2rem] border-white/75 bg-white/92 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
          <CardHeader className="pb-4">
            <CardTitle className="text-2xl tracking-tight">任务详情</CardTitle>
            <CardDescription>查看当前任务责任归属、审批记录和可执行动作。</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {currentUserError ? <div className="rounded-2xl border border-warning/20 bg-warning/5 px-4 py-3 text-sm text-warning">当前用户加载异常：{currentUserError}</div> : null}
            {usersError ? <div className="rounded-2xl border border-warning/20 bg-warning/5 px-4 py-3 text-sm text-warning">{usersError}</div> : null}
            {detailError ? <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{detailError}</div> : null}
            {actionError ? <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{actionError}</div> : null}
            {actionSuccess ? <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{actionSuccess}</div> : null}

            {!selectedTaskNo && !tasksLoading ? <p className="text-sm text-slate-500">请先从左侧选择一条整改任务。</p> : null}

              {detailLoading ? (
                <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-8 text-sm text-slate-500">
                  <LoaderCircle className="size-4 animate-spin" />
                  正在同步任务详情
                </div>
              ) : null}

            {selectedTask ? (
              <>
                <SectionBlock title="基础信息" description="这里展示当前任务归属、责任人和所处阶段。">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-semibold tracking-tight text-slate-950">{selectedTask.reportTitle || selectedTask.sourceNo || selectedTask.taskNo}</p>
                      <p className="mt-1 text-sm text-slate-500">报告编号：{selectedTask.sourceNo}</p>
                      <p className="mt-1 text-sm text-slate-500">任务编号：{selectedTask.taskNo}</p>
                    </div>
                    <Badge variant={getStatusBadgeVariant(selectedTask.status)}>{getRectificationStatusLabel(selectedTask.status)}</Badge>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <DetailField label="报告类型" value={getReportTypeLabel(selectedTask.reportType)} />
                    <DetailField label="当前阶段" value={getRectificationStageLabel(selectedTask.currentStage)} />
                    <DetailField label="计划完成时间" value={selectedTask.planDueDate ? formatDateTime(selectedTask.planDueDate) : selectedTaskSummary?.dueDate ? formatDateTime(selectedTaskSummary.dueDate) : "-"} />
                    <DetailField label="部门接口人" value={resolveUser(users, selectedTask.departmentContactId)} />
                    <DetailField label="部门负责人" value={resolveUser(users, selectedTask.departmentApproverId)} />
                    <DetailField label="整改责任人" value={resolveUser(users, selectedTask.assigneeId)} />
                    <DetailField label="任务状态" value={getRectificationStatusLabel(selectedTask.status)} />
                  </div>
                  {selectedTask.planContent ? (
                    <div>
                      <p className="text-sm text-slate-500">当前整改计划</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-800">{selectedTask.planContent}</p>
                    </div>
                  ) : null}
                  {selectedTask.completionSummary ? (
                    <div>
                      <p className="text-sm text-slate-500">当前整改结果</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-800">{selectedTask.completionSummary}</p>
                    </div>
                  ) : null}
                </SectionBlock>

                <AttachmentCenter
                  businessType="rectification"
                  businessNo={selectedTask.taskNo}
                  title="整改附件"
                  description="统一查看当前任务已上传的整改计划、整改结果和验证材料。"
                  allowUpload={false}
                />

                {canAccept ? (
                  <SectionBlock title="部门接收" description="部门接口人确认接单后，任务会进入内部分发阶段。">
                    <Button
                      disabled={submitting || !currentUser}
                      onClick={() =>
                        void runAction(
                          () =>
                            smsApi.acceptRectification(selectedTask.taskNo, {
                              operatorId: String(currentUser?.userId ?? ""),
                              comment: "部门已接收整改任务。",
                            }),
                          "部门已接收任务，下一步请进行内部分发。",
                        )
                      }
                    >
                      {submitting ? "提交中..." : "确认接收"}
                    </Button>
                  </SectionBlock>
                ) : null}

                {canInternalAssign ? (
                  <SectionBlock title="内部分发" description="请明确整改责任人和部门负责人，任务才会继续进入计划与审批流程。">
                    <div className="grid gap-3">
                      <label className="space-y-2 text-sm">
                        <span className="text-slate-500">整改责任人</span>
                        <select className={inputClass} value={internalAssignForm.assigneeUserId} onChange={(event) => setInternalAssignForm((prev) => ({ ...prev, assigneeUserId: event.target.value }))}>
                          <option value="">请选择整改责任人</option>
                          {assigneeCandidates.map((user) => (
                            <option key={user.userId} value={user.userId}>
                              {formatUser(user)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-2 text-sm">
                        <span className="text-slate-500">部门负责人</span>
                        <select
                          className={inputClass}
                          value={internalAssignForm.departmentApproverUserId}
                          onChange={(event) => setInternalAssignForm((prev) => ({ ...prev, departmentApproverUserId: event.target.value }))}
                        >
                          <option value="">请选择部门负责人</option>
                          {approverCandidates.map((user) => (
                            <option key={user.userId} value={user.userId}>
                              {formatUser(user)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-2 text-sm">
                        <span className="text-slate-500">分发说明</span>
                        <textarea className={textareaClass} value={internalAssignForm.comment} onChange={(event) => setInternalAssignForm((prev) => ({ ...prev, comment: event.target.value }))} />
                      </label>
                    </div>
                    <p className="text-xs text-slate-500">系统不再自动代选人员，避免任务误派到不具备职责的账号。</p>
                    <Button disabled={submitting || !currentUser} onClick={() => void handleInternalAssign()}>
                      {submitting ? "提交中..." : "提交内部分发"}
                    </Button>
                  </SectionBlock>
                ) : null}

                {canSubmitPlan ? (
                  <SectionBlock title="提交整改计划" description="责任人先提交整改计划，计划审批通过后才能继续实施整改。">
                    <label className="space-y-2 text-sm">
                      <span className="text-slate-500">整改计划</span>
                      <textarea className={textareaClass} value={planForm.planContent} onChange={(event) => setPlanForm((prev) => ({ ...prev, planContent: event.target.value }))} />
                    </label>
                    <label className="space-y-2 text-sm">
                      <span className="text-slate-500">计划完成时间</span>
                      <input className={inputClass} value={planForm.planDueDate} onChange={(event) => setPlanForm((prev) => ({ ...prev, planDueDate: event.target.value }))} />
                    </label>
                    <label className="space-y-2 text-sm">
                      <span className="text-slate-500">计划证据键</span>
                      <input className={inputClass} value={planForm.evidenceKey} onChange={(event) => setPlanForm((prev) => ({ ...prev, evidenceKey: event.target.value }))} />
                    </label>
                    <AttachmentCenter
                      businessType="rectification"
                      businessNo={selectedTask.taskNo}
                      title="计划附件"
                      description="责任人提交整改计划时，可在这里上传计划附件并回填证据键。"
                      onPickFileKey={(fileKey) => setPlanForm((prev) => ({ ...prev, evidenceKey: fileKey }))}
                    />
                    <Button
                      disabled={submitting || !currentUser}
                      onClick={() => void handleSubmitPlan()}
                    >
                      {submitting ? "提交中..." : "提交整改计划"}
                    </Button>
                  </SectionBlock>
                ) : null}

                {canApprovePlan ? (
                  <SectionBlock title="计划审批" description="部门负责人在这里审批整改计划。驳回后会退回责任人重新提交。">
                    <label className="space-y-2 text-sm">
                      <span className="text-slate-500">审批意见</span>
                      <textarea className={textareaClass} value={approvalComment} onChange={(event) => setApprovalComment(event.target.value)} />
                    </label>
                    <div className="flex gap-3">
                      <Button
                        disabled={submitting || !currentUser}
                        onClick={() =>
                          void runAction(
                            () =>
                              smsApi.approveRectificationPlan(selectedTask.taskNo, {
                                approver: String(currentUser?.userId ?? ""),
                                approved: true,
                                comment: approvalComment,
                              }),
                            "整改计划审批通过，责任人可以继续整改实施。",
                          )
                        }
                      >
                        {submitting ? "提交中..." : "审批通过"}
                      </Button>
                      <Button
                        variant="outline"
                        disabled={submitting || !currentUser}
                        onClick={() =>
                          void runAction(
                            () =>
                              smsApi.approveRectificationPlan(selectedTask.taskNo, {
                                approver: String(currentUser?.userId ?? ""),
                                approved: false,
                                comment: approvalComment,
                              }),
                            "整改计划已驳回，已退回责任人。",
                          )
                        }
                      >
                        驳回计划
                      </Button>
                    </div>
                  </SectionBlock>
                ) : null}

                {canSubmitResult ? (
                  <SectionBlock title="提交整改结果" description="整改实施完成后，由责任人提交结果并进入完工审批。">
                    <label className="space-y-2 text-sm">
                      <span className="text-slate-500">整改结果</span>
                      <textarea className={textareaClass} value={resultForm.result} onChange={(event) => setResultForm((prev) => ({ ...prev, result: event.target.value }))} />
                    </label>
                    <label className="space-y-2 text-sm">
                      <span className="text-slate-500">结果证据键</span>
                      <input className={inputClass} value={resultForm.evidenceKey} onChange={(event) => setResultForm((prev) => ({ ...prev, evidenceKey: event.target.value }))} />
                    </label>
                    <AttachmentCenter
                      businessType="rectification"
                      businessNo={selectedTask.taskNo}
                      title="结果附件"
                      description="责任人提交整改结果时，可在这里上传结果附件并回填证据键。"
                      onPickFileKey={(fileKey) => setResultForm((prev) => ({ ...prev, evidenceKey: fileKey }))}
                    />
                    <Button
                      disabled={submitting || !currentUser}
                      onClick={() =>
                        void runAction(
                          () =>
                            smsApi.submitRectificationResult(selectedTask.taskNo, {
                              submittedBy: String(currentUser?.userId ?? ""),
                              result: resultForm.result,
                              evidenceKey: resultForm.evidenceKey,
                            }),
                          "整改结果已提交，下一步请由部门负责人审批。",
                        )
                      }
                    >
                      {submitting ? "提交中..." : "提交整改结果"}
                    </Button>
                  </SectionBlock>
                ) : null}

                {canApproveCompletion ? (
                  <SectionBlock title="完工审批" description="部门负责人确认整改结果是否达到了提交安全验证的条件。">
                    <label className="space-y-2 text-sm">
                      <span className="text-slate-500">审批意见</span>
                      <textarea className={textareaClass} value={completionComment} onChange={(event) => setCompletionComment(event.target.value)} />
                    </label>
                    <div className="flex gap-3">
                      <Button
                        disabled={submitting || !currentUser}
                        onClick={() =>
                          void runAction(
                            () =>
                              smsApi.approveRectificationCompletion(selectedTask.taskNo, {
                                approver: String(currentUser?.userId ?? ""),
                                approved: true,
                                comment: completionComment,
                              }),
                            "完工审批通过，任务进入安全验证。",
                          )
                        }
                      >
                        {submitting ? "提交中..." : "完工通过"}
                      </Button>
                      <Button
                        variant="outline"
                        disabled={submitting || !currentUser}
                        onClick={() =>
                          void runAction(
                            () =>
                              smsApi.approveRectificationCompletion(selectedTask.taskNo, {
                                approver: String(currentUser?.userId ?? ""),
                                approved: false,
                                comment: completionComment,
                              }),
                            "完工审批已驳回，任务退回责任人继续整改。",
                          )
                        }
                      >
                        驳回结果
                      </Button>
                    </div>
                  </SectionBlock>
                ) : null}

                {canVerify ? (
                  <SectionBlock title="安全验证" description="安全管理员完成最终验证。通过后任务关闭，驳回后退回责任人继续整改。">
                    <label className="space-y-2 text-sm">
                      <span className="text-slate-500">验证结论</span>
                      <select className={inputClass} value={verifyPassed ? "pass" : "reject"} onChange={(event) => setVerifyPassed(event.target.value === "pass")}>
                        <option value="pass">验证通过</option>
                        <option value="reject">退回整改</option>
                      </select>
                    </label>
                    <label className="space-y-2 text-sm">
                      <span className="text-slate-500">验证意见</span>
                      <textarea className={textareaClass} value={verifyComment} onChange={(event) => setVerifyComment(event.target.value)} />
                    </label>
                    <Button
                      disabled={submitting || !currentUser}
                      onClick={() =>
                        void runAction(
                          () =>
                            smsApi.verifyRectification(selectedTask.taskNo, {
                              verifier: String(currentUser?.userId ?? ""),
                              passed: verifyPassed,
                              comment: verifyComment,
                            }),
                          verifyPassed ? "安全验证通过，任务已关闭。" : "安全验证已驳回，任务退回责任人。",
                        )
                      }
                    >
                      {submitting ? "提交中..." : "提交验证结果"}
                    </Button>
                  </SectionBlock>
                ) : null}

                {!hasAction ? (
                  <SectionBlock title="当前说明" description="当前账号可以查看本条任务，但本步骤没有可执行动作。">
                    <p className="text-sm leading-6 text-slate-600">如果这是你的待办却没有出现操作按钮，请先确认任务是否分派给了正确的部门接口人、部门负责人或整改责任人。</p>
                  </SectionBlock>
                ) : null}

                <SectionBlock title="审批记录" description="保留计划审批、完工审批和安全验证的处理轨迹。">
                  <div className="space-y-3">
                    {selectedTask.approvalHistory.length === 0 ? (
                      <p className="text-sm text-slate-500">暂无审批记录。</p>
                    ) : (
                      selectedTask.approvalHistory.map((item, index) => (
                        <div key={`${item.approvalStage}-${index}`} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-medium text-slate-900">
                              {getRectificationApprovalStageLabel(item.approvalStage)} / {getActionResultLabel(item.result)}
                            </span>
                            <span className="text-slate-500">{formatDateTime(item.createdAt)}</span>
                          </div>
                          <p className="mt-1 text-slate-600">
                            状态变更：{getRectificationStageLabel(item.fromStatus)} → {getRectificationStageLabel(item.toStatus)}
                          </p>
                          <p className="mt-1 text-slate-600">操作人：{resolveUser(users, item.operatorId)}</p>
                          {item.comment ? <p className="mt-2 leading-6 text-slate-800">处理意见：{item.comment}</p> : null}
                        </div>
                      ))
                    )}
                  </div>
                </SectionBlock>

                <SectionBlock title="反馈记录" description="展示整改计划、整改结果和证据键等过程留痕。">
                  <div className="space-y-3">
                    {selectedTask.feedbackHistory.length === 0 ? (
                      <p className="text-sm text-slate-500">暂无反馈记录。</p>
                    ) : (
                      selectedTask.feedbackHistory.map((item, index) => (
                        <div key={`${item.feedbackNo}-${index}`} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-medium text-slate-900">
                              {getRectificationFeedbackTypeLabel(item.feedbackType)} / {item.feedbackNo}
                            </span>
                            <span className="text-slate-500">{formatDateTime(item.submittedAt)}</span>
                          </div>
                          <p className="mt-1 text-slate-600">
                            状态变更：{getRectificationStageLabel(item.fromStatus)} → {getRectificationStageLabel(item.toStatus)}
                          </p>
                          <p className="mt-2 leading-6 text-slate-800">{item.result}</p>
                          <p className="mt-2 text-slate-600">提交人：{resolveUser(users, item.submittedBy)}</p>
                          {item.evidenceKey ? <p className="mt-2 text-xs text-slate-500">证据键：{item.evidenceKey}</p> : null}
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
    </div>
  );
}

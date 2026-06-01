import { useEffect, useMemo, useState } from "react";

import {
  SmsActionDrawer,
  SmsButton,
  SmsDataTable,
  SmsDateTimeInput,
  SmsDetailSection,
  SmsFieldGrid,
  SmsFilterBar,
  SmsFormSection,
  SmsPageHeader,
  SmsSelect,
  SmsStatusTag,
  SmsTableToolbar,
  SmsTextArea,
  SmsTextInput,
  type SmsStatusTone,
  type SmsTableColumn,
} from "@/components/sms";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { getRiskActionStatusLabel, getRiskStatusLabel } from "@/lib/risk-display";
import { smsApi } from "@/lib/sms-api";
import type { CurrentUser, RiskActionCreatePayload, RiskActionSummary, RiskDetail, RiskSummary, UserOption } from "@/lib/sms-types";

interface RiskActionsPageProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
}

const dateTimeFormatter = new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short" });

function formatDateTime(value?: string | null) {
  if (!value) {
    return "-";
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : dateTimeFormatter.format(parsed);
}

function actionStatusTone(status: string): SmsStatusTone {
  switch ((status || "").toUpperCase()) {
    case "RESULT_SUBMITTED":
    case "IN_PROGRESS":
      return "warning";
    case "VERIFIED":
    case "CLOSED":
      return "success";
    case "REJECTED":
      return "danger";
    default:
      return "default";
  }
}

function riskStatusTone(status: string): SmsStatusTone {
  switch ((status || "").toUpperCase()) {
    case "ACTION_IN_PROGRESS":
    case "VERIFY_PENDING":
    case "REASSESSING":
      return "warning";
    case "ARCHIVED":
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

const emptyCreateForm: RiskActionCreatePayload = {
  actionTitle: "",
  actionPlan: "",
  responsibleUsername: "",
  verifierUsername: "",
  dueDate: "",
};

type RiskActionTableRow = RiskActionSummary & { id?: string | number };

export function RiskActionsPage({ currentUser, currentUserError, permissions }: RiskActionsPageProps) {
  const [actions, setActions] = useState<RiskActionSummary[]>([]);
  const [risks, setRisks] = useState<RiskSummary[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [selectedActionNo, setSelectedActionNo] = useState("");
  const [selectedRisk, setSelectedRisk] = useState<RiskDetail | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [riskLoading, setRiskLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [actionRiskNo, setActionRiskNo] = useState("");
  const [createForm, setCreateForm] = useState<RiskActionCreatePayload>(emptyCreateForm);
  const [resultSummary, setResultSummary] = useState("");
  const [resultEvidenceKey, setResultEvidenceKey] = useState("");
  const [verifyComment, setVerifyComment] = useState("");
  const canCreateAction = permissions.has(SMS_PERMISSIONS.riskActionCreate);

  async function loadData(preferredActionNo?: string) {
    setLoading(true);
    setError("");
    try {
      const actionData = await smsApi.listRiskActions();
      setActions(actionData);
      const nextActionNo = preferredActionNo && actionData.some((item) => item.actionNo === preferredActionNo) ? preferredActionNo : selectedActionNo;
      if (nextActionNo) {
        setSelectedActionNo(nextActionNo);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "控制措施加载失败");
      setActions([]);
    } finally {
      setLoading(false);
    }
  }

  async function loadCreateLookups() {
    if (!canCreateAction || lookupLoading || (risks.length > 0 && users.length > 0)) {
      return;
    }
    setLookupLoading(true);
    setError("");
    try {
      const [riskData, userData] = await Promise.all([smsApi.listRisks(), smsApi.listUsers()]);
      setRisks(riskData);
      setUsers(userData.filter((user) => user.status !== "DISABLED"));
      setActionRiskNo(riskData.find((item) => ["ACTION_PENDING", "ACTION_IN_PROGRESS"].includes(item.riskStatus))?.riskNo || "");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "下发措施候选数据加载失败");
    } finally {
      setLookupLoading(false);
    }
  }

  async function loadRiskDetail(riskNo: string) {
    if (!riskNo) {
      setSelectedRisk(null);
      return;
    }
    setRiskLoading(true);
    setError("");
    try {
      setSelectedRisk(await smsApi.getRiskDetail(riskNo));
    } catch (detailError) {
      setSelectedRisk(null);
      setError(detailError instanceof Error ? detailError.message : "控制措施关联风险详情加载失败");
    } finally {
      setRiskLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const selectedAction = useMemo(() => actions.find((item) => item.actionNo === selectedActionNo) ?? null, [actions, selectedActionNo]);
  const assignableRisks = useMemo(() => risks.filter((risk) => ["ACTION_PENDING", "ACTION_IN_PROGRESS"].includes(risk.riskStatus)), [risks]);
  const filteredActions = useMemo(() => {
    const keyword = searchKeyword.trim().toLowerCase();
    return actions.filter((action) => {
      if (statusFilter !== "ALL" && action.actionStatus !== statusFilter) {
        return false;
      }
      if (!keyword) {
        return true;
      }
      return [action.actionNo, action.riskNo, action.riskTitle, action.actionTitle, action.responsibleDisplayName, action.verifierDisplayName]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(keyword);
    });
  }, [actions, searchKeyword, statusFilter]);

  const canSubmitResult =
    permissions.has(SMS_PERMISSIONS.riskActionSubmitResult) &&
    !!selectedAction &&
    !!currentUser &&
    currentUser.username === selectedAction.responsibleUsername &&
    ["PENDING", "IN_PROGRESS", "REJECTED"].includes(selectedAction.actionStatus);
  const canVerifyAction =
    permissions.has(SMS_PERMISSIONS.riskActionVerify) &&
    !!selectedAction &&
    !!currentUser &&
    currentUser.username === selectedAction.verifierUsername &&
    selectedAction.actionStatus === "RESULT_SUBMITTED";
  const summaryItems = [
    { label: "控制措施", value: actions.length },
    { label: "待执行", value: actions.filter((item) => item.actionStatus === "PENDING").length },
    { label: "待验证", value: actions.filter((item) => item.actionStatus === "RESULT_SUBMITTED").length },
  ];

  function openActionDetail(action: RiskActionSummary) {
    setSelectedActionNo(action.actionNo);
    setDetailOpen(true);
    setCreateOpen(false);
    setResultSummary("");
    setResultEvidenceKey("");
    setVerifyComment("");
    void loadRiskDetail(action.riskNo);
  }

  function openCreateDrawer() {
    setCreateForm(emptyCreateForm);
    setCreateOpen(true);
    setDetailOpen(false);
    setError("");
    setSuccess("");
    void loadCreateLookups();
  }

  async function handleCreateAction() {
    if (!actionRiskNo || !createForm.actionTitle.trim() || !createForm.actionPlan.trim() || !createForm.responsibleUsername || !createForm.verifierUsername) {
      setError("请完整填写措施标题、计划、责任人和验证人");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const created = await smsApi.createRiskAction(actionRiskNo, createForm);
      setSuccess(`控制措施 ${created.actionNo} 已下发`);
      setCreateForm(emptyCreateForm);
      setCreateOpen(false);
      setSelectedActionNo(created.actionNo);
      setDetailOpen(true);
      await loadData(created.actionNo);
      await loadRiskDetail(created.riskNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "下发控制措施失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitResult() {
    if (!selectedAction || !resultSummary.trim()) {
      setError("请填写措施执行结果");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const updated = await smsApi.submitRiskActionResult(selectedAction.actionNo, {
        resultSummary,
        evidenceKey: resultEvidenceKey,
      });
      setSuccess(`控制措施 ${updated.actionNo} 已提交执行结果`);
      setResultSummary("");
      setResultEvidenceKey("");
      await loadData(updated.actionNo);
      await loadRiskDetail(updated.riskNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "措施结果提交失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleVerifyAction(approved: boolean) {
    if (!selectedAction) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const updated = await smsApi.verifyRiskAction(selectedAction.actionNo, {
        approved,
        comment: verifyComment,
      });
      setSuccess(`控制措施 ${updated.actionNo} 已${approved ? "验证通过" : "驳回重做"}`);
      setVerifyComment("");
      await loadData(updated.actionNo);
      await loadRiskDetail(updated.riskNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "措施验证失败");
    } finally {
      setSaving(false);
    }
  }

  const columns: SmsTableColumn<RiskActionTableRow>[] = [
    {
      key: "actionTitle",
      title: "控制措施",
      width: 280,
      render: (action) => (
        <div className="space-y-1">
          <div className="font-medium text-slate-950">{action.actionTitle}</div>
          <div className="text-xs text-slate-500">{action.actionNo}</div>
        </div>
      ),
    },
    {
      key: "risk",
      title: "关联风险",
      width: 280,
      render: (action) => (
        <div className="space-y-1 text-sm">
          <div>{action.riskTitle}</div>
          <div className="text-slate-500">{action.riskNo}</div>
        </div>
      ),
    },
    {
      key: "status",
      title: "状态",
      width: 140,
      render: (action) => <SmsStatusTag label={getRiskActionStatusLabel(action.actionStatus)} tone={actionStatusTone(action.actionStatus)} />,
    },
    {
      key: "people",
      title: "责任 / 验证",
      width: 240,
      render: (action) => (
        <div className="space-y-1 text-sm text-slate-600">
          <div>{action.responsibleDisplayName || action.responsibleUsername}</div>
          <div className="text-slate-500">{action.verifierDisplayName || action.verifierUsername}</div>
        </div>
      ),
    },
    {
      key: "dueDate",
      title: "完成期限",
      width: 180,
      render: (action) => <span className="text-sm text-slate-600">{formatDateTime(action.dueDate)}</span>,
    },
    {
      key: "createdAt",
      title: "创建时间",
      width: 180,
      render: (action) => <span className="text-sm text-slate-600">{formatDateTime(action.createdAt)}</span>,
    },
  ];

  return (
    <div className="space-y-5 pb-20 lg:pb-6">
      <SmsPageHeader title="控制措施" description="下发控制措施、提交执行结果并完成验证，是风险管理闭环中的执行工作台。" />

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
            { type: "search", key: "keyword", label: "关键词", value: searchKeyword, placeholder: "措施、风险、人员或编号", onChange: setSearchKeyword },
            {
              type: "select",
              key: "status",
              label: "状态",
              value: statusFilter,
              options: [
                { label: "全部状态", value: "ALL" },
                ...Array.from(new Set(actions.map((item) => item.actionStatus))).map((status) => ({ label: getRiskActionStatusLabel(status), value: status })),
              ],
              onChange: setStatusFilter,
            },
          ]}
        />
        <SmsTableToolbar
          meta={`共 ${filteredActions.length} 条控制措施`}
          primaryActions={canCreateAction ? [{ key: "create", label: "下发控制措施", variant: "primary", onClick: openCreateDrawer }] : []}
          secondaryActions={[{ key: "refresh", label: "刷新", loading, disabled: saving, onClick: () => void loadData(selectedActionNo) }]}
        />
        <SmsDataTable<RiskActionTableRow>
          rowKey={(action) => action.actionNo}
          columns={columns}
          data={filteredActions}
          loading={loading}
          emptyText="当前没有匹配的控制措施。"
          selectedKey={selectedActionNo}
          onRowSelect={openActionDetail}
        />
      </section>

      <SmsActionDrawer open={createOpen} title="下发控制措施" description="选择已进入措施阶段的风险，并指派责任人和验证人。" width={640} submitting={saving || lookupLoading} onClose={() => setCreateOpen(false)}>
        <SmsFormSection title="控制措施信息" description="字段保持与现有控制措施 DTO 一致。">
          <SmsSelect
            label="关联风险"
            value={actionRiskNo}
            loading={lookupLoading}
            testId="risk-action-risk-select"
            placeholder="选择风险"
            options={[{ label: "选择风险", value: "" }, ...assignableRisks.map((risk) => ({ label: `${risk.riskTitle}（${risk.riskNo} / ${getRiskStatusLabel(risk.riskStatus)}）`, value: risk.riskNo }))]}
            onChange={setActionRiskNo}
          />
          <SmsTextInput label="措施标题" required value={createForm.actionTitle} testId="risk-action-title" onChange={(value) => setCreateForm((current) => ({ ...current, actionTitle: value }))} />
          <SmsTextArea label="措施计划" required value={createForm.actionPlan} minRows={4} onChange={(value) => setCreateForm((current) => ({ ...current, actionPlan: value }))} />
          <SmsFieldGrid>
            <SmsSelect
              label="责任人"
              value={createForm.responsibleUsername || ""}
              loading={lookupLoading}
              testId="risk-action-responsible"
              options={[{ label: "选择责任人", value: "" }, ...users.map((user) => ({ label: `${user.displayName}（${user.username}）`, value: user.username }))]}
              onChange={(value) => setCreateForm((current) => ({ ...current, responsibleUsername: value }))}
            />
            <SmsSelect
              label="验证人"
              value={createForm.verifierUsername || ""}
              loading={lookupLoading}
              testId="risk-action-verifier"
              options={[{ label: "选择验证人", value: "" }, ...users.map((user) => ({ label: `${user.displayName}（${user.username}）`, value: user.username }))]}
              onChange={(value) => setCreateForm((current) => ({ ...current, verifierUsername: value }))}
            />
          </SmsFieldGrid>
          <SmsDateTimeInput label="完成期限" value={createForm.dueDate || ""} testId="risk-action-due-date" onChange={(value) => setCreateForm((current) => ({ ...current, dueDate: value }))} />
          <SmsButton data-testid="risk-action-create-submit" type="primary" disabled={!canCreateAction || saving} loading={saving} onClick={() => void handleCreateAction()}>
            下发控制措施
          </SmsButton>
        </SmsFormSection>
      </SmsActionDrawer>

      <SmsActionDrawer open={Boolean(selectedAction && detailOpen && !createOpen)} title={selectedAction?.actionTitle ?? "控制措施详情"} description={selectedAction?.actionNo} width={720} submitting={saving || riskLoading} onClose={() => setDetailOpen(false)}>
        {selectedAction ? (
          <>
            <SmsDetailSection title="措施信息">
              <SmsFieldGrid className="sm:grid-cols-3">
                <DetailItem label="措施编号" value={selectedAction.actionNo} />
                <DetailItem label="措施状态" value={getRiskActionStatusLabel(selectedAction.actionStatus)} />
                <DetailItem label="完成期限" value={formatDateTime(selectedAction.dueDate)} />
                <DetailItem label="责任人" value={selectedAction.responsibleDisplayName || selectedAction.responsibleUsername} />
                <DetailItem label="验证人" value={selectedAction.verifierDisplayName || selectedAction.verifierUsername} />
                <DetailItem label="创建时间" value={formatDateTime(selectedAction.createdAt)} />
              </SmsFieldGrid>
              <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 px-3 py-3 text-sm leading-6 text-slate-700">
                {selectedAction.resultSummary || "尚未提交结果"}
                <div className="mt-2 text-slate-500">证据标识：{selectedAction.evidenceKey || "未填写"}</div>
              </div>
            </SmsDetailSection>

            <SmsDetailSection title="关联风险">
              {riskLoading ? (
                <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-500">正在加载关联风险</div>
              ) : selectedRisk ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-slate-950">{selectedRisk.riskTitle}</span>
                    <SmsStatusTag label={selectedRisk.riskNo} tone="default" />
                    <SmsStatusTag label={getRiskStatusLabel(selectedRisk.riskStatus)} tone={riskStatusTone(selectedRisk.riskStatus)} />
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-700">{selectedRisk.description || "暂无风险描述"}</p>
                </>
              ) : (
                <div className="rounded-md border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500">暂无关联风险详情。</div>
              )}
            </SmsDetailSection>

            <SmsFormSection title="提交执行结果" description="仅责任人且措施处于待执行、执行中或已驳回时可提交。">
              <SmsTextArea label="执行结果说明" value={resultSummary} minRows={4} testId="risk-action-result" onChange={setResultSummary} />
              <SmsTextInput label="证据标识" value={resultEvidenceKey} placeholder="可选" onChange={setResultEvidenceKey} />
              <SmsButton data-testid="risk-action-submit-result" type="primary" disabled={!canSubmitResult || saving} loading={saving} onClick={() => void handleSubmitResult()}>
                提交执行结果
              </SmsButton>
            </SmsFormSection>

            <SmsFormSection title="验证措施结果" description="仅验证人且措施处于结果待验证时可执行。">
              <SmsTextArea label="验证意见" value={verifyComment} minRows={3} onChange={setVerifyComment} />
              <div className="flex flex-wrap gap-2">
                <SmsButton data-testid="risk-action-verify-pass" type="primary" disabled={!canVerifyAction || saving} loading={saving} onClick={() => void handleVerifyAction(true)}>
                  验证通过
                </SmsButton>
                <SmsButton data-testid="risk-action-verify-reject" type="tertiary" theme="light" disabled={!canVerifyAction || saving} onClick={() => void handleVerifyAction(false)}>
                  驳回重做
                </SmsButton>
              </div>
            </SmsFormSection>
          </>
        ) : null}
      </SmsActionDrawer>
    </div>
  );
}

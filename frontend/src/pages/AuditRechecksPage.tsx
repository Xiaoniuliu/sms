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
  type SmsFilterField,
  type SmsOption,
  type SmsStatusTone,
  type SmsTableColumn,
} from "@/components/sms";
import { WorkNotice, WorkSection, WorkSectionIntro } from "@/components/sms/work-surface";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { smsApi } from "@/lib/sms-api";
import type {
  AuditFindingDetail,
  AuditFindingRectificationPayload,
  AuditFindingSummary,
  CompanyUnitNode,
  CurrentUser,
  UserOption,
} from "@/lib/sms-types";

interface AuditRechecksPageProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
}

type AuditFindingRow = AuditFindingSummary & {
  id: string;
};

const emptyRectificationForm: AuditFindingRectificationPayload = {
  measure: "",
  responsibleUsername: "",
  managerUsername: "",
  dueDate: "",
};

const findingStatusLabels: Record<string, string> = {
  OPEN: "待处理",
  ACTION_PENDING: "待下发整改",
  ACTION_IN_PROGRESS: "整改中",
  RECHECK_PENDING: "待复核",
  CLOSED: "已关闭",
  VOIDED: "已作废",
};

const findingLevelLabels: Record<string, string> = {
  MAJOR: "严重不符合",
  MINOR: "一般不符合",
  OBSERVATION: "观察项",
  SUGGESTION: "改进建议",
};

const rectificationStatusLabels: Record<string, string> = {
  PENDING_ASSIGNMENT: "待分派",
  PLAN_PENDING: "待计划处理",
  PLAN_APPROVAL_PENDING: "计划待审批",
  IMPLEMENTING: "整改实施中",
  PENDING_VERIFICATION: "待验证",
  VERIFIED: "已验证",
  CLOSED: "已关闭",
  REJECTED: "已驳回",
};

const recheckResultLabels: Record<string, string> = {
  PASSED: "复核通过",
  REJECTED: "复核驳回",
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

function statusLabel(status: string) {
  return findingStatusLabels[(status || "").toUpperCase()] ?? status ?? "-";
}

function levelLabel(level: string) {
  return findingLevelLabels[(level || "").toUpperCase()] ?? level ?? "-";
}

function rectificationStatusLabel(status?: string | null) {
  if (!status) {
    return "未生成";
  }
  return rectificationStatusLabels[(status || "").toUpperCase()] ?? status;
}

function recheckResultLabel(result: string) {
  return recheckResultLabels[(result || "").toUpperCase()] ?? result ?? "-";
}

function statusTone(status?: string | null): SmsStatusTone {
  const normalized = (status || "").toUpperCase();
  if (["CLOSED", "PASSED", "VERIFIED"].includes(normalized)) {
    return "success";
  }
  if (["ACTION_PENDING", "ACTION_IN_PROGRESS", "RECHECK_PENDING", "PENDING_VERIFICATION"].includes(normalized)) {
    return "warning";
  }
  if (["VOIDED", "REJECTED", "MAJOR"].includes(normalized)) {
    return "danger";
  }
  if (["OPEN"].includes(normalized)) {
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

export function AuditRechecksPage({ currentUserError, permissions }: AuditRechecksPageProps) {
  const [findings, setFindings] = useState<AuditFindingSummary[]>([]);
  const [units, setUnits] = useState<CompanyUnitNode[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [selectedFindingNo, setSelectedFindingNo] = useState("");
  const [selectedFinding, setSelectedFinding] = useState<AuditFindingDetail | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailReloadKey, setDetailReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [rectificationForm, setRectificationForm] = useState<AuditFindingRectificationPayload>(emptyRectificationForm);
  const [recheckComment, setRecheckComment] = useState("");

  const canLaunchRectification = permissions.has(SMS_PERMISSIONS.auditFindingRectification);
  const canRecheck = permissions.has(SMS_PERMISSIONS.auditFindingRecheck);

  async function loadData(preferredFindingNo?: string) {
    setLoading(true);
    setError("");
    try {
      const findingData = await smsApi.listAuditFindings();
      setFindings(findingData);
      const nextFindingNo =
        preferredFindingNo && findingData.some((item) => item.findingNo === preferredFindingNo)
          ? preferredFindingNo
          : findingData[0]?.findingNo ?? "";
      setSelectedFindingNo(nextFindingNo);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "问题复核加载失败");
      setFindings([]);
      setSelectedFindingNo("");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData(selectedFindingNo);
  }, [canLaunchRectification, canRecheck]);

  useEffect(() => {
    if (!detailOpen || !selectedFindingNo) {
      if (!detailOpen) {
        setSelectedFinding(null);
      }
      return;
    }
    let cancelled = false;
    async function loadDetail() {
      setDetailLoading(true);
      try {
        const [detailResult, unitResult, userResult] = await Promise.allSettled([
          smsApi.getAuditFindingDetail(selectedFindingNo),
          smsApi.listCompanyStructure(),
          canLaunchRectification ? smsApi.listUsers() : Promise.resolve<UserOption[]>([]),
        ]);
        if (detailResult.status === "rejected") {
          throw detailResult.reason;
        }
        if (!cancelled) {
          const detail = detailResult.value;
          setSelectedFinding(detail);
          if (unitResult.status === "fulfilled") {
            setUnits(unitResult.value);
          }
          if (userResult.status === "fulfilled") {
            setUsers(userResult.value.filter((user) => user.status !== "I" && user.status !== "DISABLED"));
          }
          setRectificationForm((current) => ({
            ...current,
            responsibleUsername: current.responsibleUsername || detail.responsibleUsername || "",
            managerUsername: current.managerUsername || detail.managerUsername || "",
          }));
        }
      } catch (detailError) {
        if (!cancelled) {
          setSelectedFinding(null);
          setError(detailError instanceof Error ? detailError.message : "问题详情加载失败");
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
  }, [canLaunchRectification, detailOpen, detailReloadKey, selectedFindingNo]);

  const flattenedUnits = useMemo(() => flattenUnits(units), [units]);
  const unitNameMap = useMemo(() => new Map(flattenedUnits.map((item) => [item.unitCode, item.unitName])), [flattenedUnits]);

  const filteredFindings = useMemo(() => {
    return findings.filter((finding) => {
      const keyword = searchKeyword.trim().toLowerCase();
      const matchesKeyword =
        !keyword ||
        [finding.findingNo, finding.planNo, finding.findingTitle, finding.responsibleDisplayName, finding.managerDisplayName, finding.rectificationTaskNo]
          .join(" ")
          .toLowerCase()
          .includes(keyword);
      const matchesStatus = statusFilter === "ALL" || finding.findingStatus === statusFilter;
      return matchesKeyword && matchesStatus;
    });
  }, [findings, searchKeyword, statusFilter]);

  const tableFindings = useMemo<AuditFindingRow[]>(
    () => filteredFindings.map((finding) => ({ ...finding, id: finding.findingNo })),
    [filteredFindings],
  );

  const statusOptions = useMemo<SmsOption[]>(
    () => [
      { label: "全部状态", value: "ALL" },
      ...Array.from(new Set(findings.map((finding) => finding.findingStatus))).map((status) => ({
        label: statusLabel(status),
        value: status,
      })),
    ],
    [findings],
  );

  const userOptions = useMemo(
    () => withEmptyOption("请选择人员", users.map((user) => ({ label: `${user.displayName}（${user.username}）`, value: user.username }))),
    [users],
  );

  const filterFields = useMemo<SmsFilterField[]>(
    () => [
      {
        type: "search",
        key: "keyword",
        label: "关键字",
        value: searchKeyword,
        placeholder: "问题标题、计划编号、任务号、责任人",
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

  function openFindingDetail(findingNo: string) {
    setSelectedFindingNo(findingNo);
    setDetailOpen(true);
  }

  async function refreshAfterAction(findingNo: string) {
    await loadData(findingNo);
    setSelectedFindingNo(findingNo);
    setDetailOpen(true);
    setDetailReloadKey((current) => current + 1);
  }

  const canSubmitRectification = !!selectedFinding && !selectedFinding.rectificationTaskNo;
  const canSubmitVerification = !!selectedFinding && selectedFinding.rectificationStatus === "PENDING_VERIFICATION";
  const canSubmitRecheck = !!selectedFinding && selectedFinding.findingStatus === "RECHECK_PENDING";

  async function handleLaunchRectification() {
    if (!selectedFinding) {
      return;
    }
    if (!rectificationForm.measure.trim() || !rectificationForm.responsibleUsername || !rectificationForm.managerUsername) {
      setError("请填写整改要求、整改责任人和负责人");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const launched = await smsApi.launchAuditFindingRectification(selectedFinding.findingNo, {
        ...rectificationForm,
        dueDate: rectificationForm.dueDate || undefined,
      });
      setSuccess(`审核问题 ${launched.findingNo} 已下发整改`);
      setRectificationForm(emptyRectificationForm);
      await refreshAfterAction(launched.findingNo);
    } catch (launchError) {
      setError(launchError instanceof Error ? launchError.message : "审核问题整改下发失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleRecheck(passed: boolean) {
    if (!selectedFinding) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const checked = await smsApi.recheckAuditFinding(selectedFinding.findingNo, {
        passed,
        comment: recheckComment || undefined,
      });
      setRecheckComment("");
      setSuccess(`审核问题 ${checked.findingNo} 已${passed ? "复核通过" : "驳回重改"}`);
      await refreshAfterAction(checked.findingNo);
    } catch (recheckError) {
      setError(recheckError instanceof Error ? recheckError.message : "审核问题复核失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleVerify(passed: boolean) {
    if (!selectedFinding) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const verified = await smsApi.verifyAuditFinding(selectedFinding.findingNo, {
        passed,
        comment: recheckComment || undefined,
      });
      setRecheckComment("");
      setSuccess(`审核问题 ${verified.findingNo} 已${passed ? "验证通过，进入抽查复核" : "验证驳回，退回整改"}`);
      await refreshAfterAction(verified.findingNo);
    } catch (verifyError) {
      setError(verifyError instanceof Error ? verifyError.message : "审核问题整改验证失败");
    } finally {
      setSaving(false);
    }
  }

  const findingColumns = useMemo<SmsTableColumn<AuditFindingRow>[]>(
    () => [
      {
        key: "finding",
        title: "审核问题",
        width: 300,
        render: (finding) => (
          <button
            type="button"
            data-testid={`audit-finding-row-${finding.findingNo}`}
            className="text-left"
            onClick={(event) => {
              event.stopPropagation();
              openFindingDetail(finding.findingNo);
            }}
          >
            <span className="block font-medium text-slate-950">{finding.findingTitle}</span>
            <span className="mt-1 block text-xs text-slate-500">{finding.findingNo}</span>
          </button>
        ),
      },
      {
        key: "plan",
        title: "来源计划",
        width: 150,
        render: (finding) => finding.planNo || "-",
      },
      {
        key: "level",
        title: "等级",
        width: 120,
        render: (finding) => <SmsStatusTag label={levelLabel(finding.findingLevel)} tone={statusTone(finding.findingLevel)} />,
      },
      {
        key: "status",
        title: "问题状态",
        width: 140,
        render: (finding) => <SmsStatusTag label={statusLabel(finding.findingStatus)} tone={statusTone(finding.findingStatus)} />,
      },
      {
        key: "rectification",
        title: "联动整改",
        width: 180,
        render: (finding) => (
          <div className="text-sm text-slate-600">
            <div>{finding.rectificationTaskNo || "未下发"}</div>
            <div className="mt-1 text-xs text-slate-500">{rectificationStatusLabel(finding.rectificationStatus)}</div>
          </div>
        ),
      },
      {
        key: "owner",
        title: "责任人与负责人",
        width: 220,
        render: (finding) => (
          <div className="text-sm text-slate-600">
            <div>{finding.responsibleDisplayName || finding.responsibleUsername || "-"}</div>
            <div className="mt-1 text-xs text-slate-500">{finding.managerDisplayName || finding.managerUsername || "-"}</div>
          </div>
        ),
      },
      {
        key: "createdAt",
        title: "创建时间",
        width: 170,
        render: (finding) => formatDateTime(finding.createdAt),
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
          title="问题复核"
          description="下发审核问题整改，跟踪联动整改状态，并在整改完成后执行验证、复核或驳回。"
          className="px-4 py-4"
          action={
            <SmsButton theme="light" type="tertiary" icon={<RefreshCw className="size-4" />} loading={loading} disabled={saving} onClick={() => void loadData(selectedFindingNo)}>
              刷新
            </SmsButton>
          }
        />
        <SmsTableToolbar
          meta={
            <div className="flex flex-wrap gap-2">
              <span>共 {findings.length} 项</span>
              <span>待下发 {findings.filter((item) => item.findingStatus === "ACTION_PENDING").length} 项</span>
              <span>整改中 {findings.filter((item) => item.findingStatus === "ACTION_IN_PROGRESS").length} 项</span>
              <span>待复核 {findings.filter((item) => item.findingStatus === "RECHECK_PENDING").length} 项</span>
            </div>
          }
        />
        <SmsFilterBar fields={filterFields} />
        <SmsDataTable
          rowKey="findingNo"
          columns={findingColumns}
          data={tableFindings}
          loading={loading}
          emptyText="当前没有匹配的审核问题。"
          selectedKey={selectedFindingNo}
          onRowSelect={(finding) => openFindingDetail(finding.findingNo)}
        />
      </WorkSection>

      <WorkSection>
        <WorkSectionIntro title="处理说明" description="本页只承载后端已有的问题整改联动、整改验证和问题复核动作。具体处理在右侧抽屉完成。" />
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <WorkNotice>未下发整改的问题，可在详情抽屉内填写整改要求并生成整改任务。</WorkNotice>
          <WorkNotice>整改任务进入待验证后，可执行验证通过或验证驳回。</WorkNotice>
          <WorkNotice>问题进入待复核后，可执行复核通过或驳回重改。</WorkNotice>
        </div>
      </WorkSection>

      <SmsActionDrawer
        open={detailOpen}
        title={selectedFinding?.findingTitle ?? "审核问题详情"}
        description={selectedFinding ? `${selectedFinding.findingNo} / ${statusLabel(selectedFinding.findingStatus)}` : "正在加载审核问题详情"}
        width={860}
        submitting={saving}
        onClose={() => setDetailOpen(false)}
      >
        {detailLoading ? <WorkNotice>正在加载问题详情</WorkNotice> : null}
        {!detailLoading && !selectedFinding ? <WorkNotice>请选择审核问题查看详情。</WorkNotice> : null}
        {selectedFinding ? (
          <>
            <SmsDetailSection title="基础信息" description="审核问题、联动整改任务和责任信息。">
              <SmsFieldGrid>
                <DetailField label="问题编号" value={selectedFinding.findingNo} />
                <DetailField label="问题标题" value={selectedFinding.findingTitle} />
                <DetailField label="问题状态" value={<SmsStatusTag label={statusLabel(selectedFinding.findingStatus)} tone={statusTone(selectedFinding.findingStatus)} />} />
                <DetailField label="问题等级" value={<SmsStatusTag label={levelLabel(selectedFinding.findingLevel)} tone={statusTone(selectedFinding.findingLevel)} />} />
                <DetailField label="所属计划 / 执行" value={`${selectedFinding.planNo} / ${selectedFinding.executionNo}`} />
                <DetailField
                  label="责任部门 / 处室"
                  value={`${selectedFinding.departmentCode ? unitNameMap.get(selectedFinding.departmentCode) ?? selectedFinding.departmentCode : "未指定部门"} / ${
                    selectedFinding.officeCode ? unitNameMap.get(selectedFinding.officeCode) ?? selectedFinding.officeCode : "未指定处室"
                  }`}
                />
                <DetailField label="责任人" value={selectedFinding.responsibleDisplayName || selectedFinding.responsibleUsername || "-"} />
                <DetailField label="负责人" value={selectedFinding.managerDisplayName || selectedFinding.managerUsername || "-"} />
                <DetailField label="整改任务" value={`${selectedFinding.rectificationTaskNo || "未下发"} / ${rectificationStatusLabel(selectedFinding.rectificationStatus)}`} />
                <DetailField label="创建时间" value={formatDateTime(selectedFinding.createdAt)} />
              </SmsFieldGrid>
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-sm leading-6 text-slate-600">
                {selectedFinding.description || "暂无问题说明"}
              </div>
            </SmsDetailSection>

            <SmsDetailSection title="下发整改" description="只在未生成整改任务时允许下发。">
              <SmsTextArea
                label="整改要求"
                value={rectificationForm.measure || ""}
                onChange={(measure) => setRectificationForm((current) => ({ ...current, measure }))}
                placeholder="填写整改要求"
                testId="audit-finding-measure"
              />
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <SmsSelect
                  label="整改责任人"
                  value={rectificationForm.responsibleUsername || ""}
                  onChange={(responsibleUsername) => setRectificationForm((current) => ({ ...current, responsibleUsername }))}
                  options={userOptions}
                  testId="audit-finding-rectification-owner"
                />
                <SmsSelect
                  label="负责人"
                  value={rectificationForm.managerUsername || ""}
                  onChange={(managerUsername) => setRectificationForm((current) => ({ ...current, managerUsername }))}
                  options={userOptions}
                  testId="audit-finding-rectification-manager"
                />
              </div>
              <div className="mt-3">
                <SmsDateTimeInput
                  label="整改截止时间"
                  value={rectificationForm.dueDate || ""}
                  onChange={(dueDate) => setRectificationForm((current) => ({ ...current, dueDate }))}
                  placeholder="选择整改截止时间"
                />
              </div>
              <SmsButton
                data-testid="audit-finding-launch-rectification"
                className="mt-3"
                type="primary"
                theme="solid"
                loading={saving}
                disabled={!canLaunchRectification || !canSubmitRectification}
                onClick={() => void handleLaunchRectification()}
              >
                下发整改
              </SmsButton>
            </SmsDetailSection>

            <SmsDetailSection title="验证与复核" description="按当前问题和整改状态显示可执行动作。">
              <SmsTextArea label="处理意见" value={recheckComment} onChange={setRecheckComment} placeholder="填写验证或复核意见" testId="audit-finding-recheck-comment" />
              <div className="mt-3 flex flex-wrap gap-2">
                <SmsButton data-testid="audit-finding-verify-pass" type="primary" theme="solid" loading={saving} disabled={!canRecheck || !canSubmitVerification} onClick={() => void handleVerify(true)}>
                  验证通过
                </SmsButton>
                <SmsButton data-testid="audit-finding-verify-reject" type="tertiary" theme="light" loading={saving} disabled={!canRecheck || !canSubmitVerification} onClick={() => void handleVerify(false)}>
                  验证驳回
                </SmsButton>
                <SmsButton data-testid="audit-finding-recheck-pass" type="primary" theme="light" loading={saving} disabled={!canRecheck || !canSubmitRecheck} onClick={() => void handleRecheck(true)}>
                  复核通过
                </SmsButton>
                <SmsButton data-testid="audit-finding-recheck-reject" type="tertiary" theme="light" loading={saving} disabled={!canRecheck || !canSubmitRecheck} onClick={() => void handleRecheck(false)}>
                  驳回重改
                </SmsButton>
              </div>
            </SmsDetailSection>

            <SmsDetailSection title="复核历史">
              <div className="space-y-2">
                {selectedFinding.rechecks.length === 0 ? (
                  <WorkNotice>当前问题暂无复核记录。</WorkNotice>
                ) : (
                  selectedFinding.rechecks.map((recheck) => (
                    <div key={recheck.recheckNo} className="rounded-lg border border-slate-200 px-3 py-3 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-slate-950">{recheck.recheckNo}</span>
                        <SmsStatusTag label={recheckResultLabel(recheck.recheckResult)} tone={statusTone(recheck.recheckResult)} />
                      </div>
                      <div className="mt-2 text-slate-500">复核人：{recheck.checkedByDisplayName || "未知"}</div>
                      <div className="text-slate-500">复核意见：{recheck.recheckComment || "无"}</div>
                      <div className="text-slate-500">重开任务：{recheck.reopenedTaskNo || "无"}</div>
                      <div className="text-slate-500">复核时间：{formatDateTime(recheck.createdAt)}</div>
                    </div>
                  ))
                )}
              </div>
            </SmsDetailSection>
          </>
        ) : null}
      </SmsActionDrawer>
    </div>
  );
}

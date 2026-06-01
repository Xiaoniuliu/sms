import { useEffect, useMemo, useState } from "react";
import { RefreshCcw } from "lucide-react";

import { AttachmentCenter } from "@/components/AttachmentCenter";
import {
  SmsActionDrawer,
  SmsButton,
  SmsDataTable,
  SmsDetailSection,
  SmsFieldGrid,
  SmsFilterBar,
  SmsStatusTag,
  SmsTableToolbar,
  type SmsStatusTone,
  type SmsTableColumn,
} from "@/components/sms";
import { smsApi } from "@/lib/sms-api";
import {
  formatDateTime,
  getActionResultLabel,
  getReportStageLabel,
  getReportStatusLabel,
  getReportTypeLabel,
  getSubmitChannelLabel,
  getWorkflowActionLabel,
} from "@/lib/sms-display";
import type { CurrentUser, ReportDetail, ReportListItem } from "@/lib/sms-types";

interface MyReportsPageProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
}

type ReportRow = ReportListItem & { id: string };

function reportStatusTone(status: string): SmsStatusTone {
  if (status === "CLOSED") return "success";
  if (["VOIDED", "REJECTED"].includes(status)) return "danger";
  if (["SUBMITTED", "UNDER_REVIEW", "PLAN_PENDING_APPROVAL", "PENDING_VERIFICATION"].includes(status)) return "warning";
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

export function MyReportsPage({ currentUser, currentUserError }: MyReportsPageProps) {
  const [reports, setReports] = useState<ReportListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [selectedReportNo, setSelectedReportNo] = useState("");
  const [selectedReport, setSelectedReport] = useState<ReportDetail | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const selectedReportSummary = useMemo(() => reports.find((report) => report.reportNo === selectedReport?.reportNo), [reports, selectedReport?.reportNo]);

  const visibleReports = useMemo(() => reports, [reports]);
  const ownReportCount = useMemo(() => {
    if (!currentUser) {
      return 0;
    }
    return reports.filter((report) => String(report.submitterId) === String(currentUser.userId)).length;
  }, [currentUser, reports]);

  async function loadReports(preferredReportNo?: string) {
    setLoading(true);
    try {
      const data = await smsApi.listReports({ type: "VOLUNTARY" });
      setReports(data);
      if (preferredReportNo && data.some((item) => item.reportNo === preferredReportNo)) {
        setSelectedReportNo(preferredReportNo);
      }
      setError("");
    } catch (loadError) {
      setReports([]);
      setSelectedReport(null);
      setSelectedReportNo("");
      setError(loadError instanceof Error ? loadError.message : "自愿报告加载失败");
    } finally {
      setLoading(false);
    }
  }

  async function openDetail(reportNo: string) {
    if (!reportNo) {
      return;
    }
    setSelectedReportNo(reportNo);
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError("");
    try {
      const detail = await smsApi.getReportDetail(reportNo);
      setSelectedReport(detail);
    } catch (loadError) {
      setSelectedReport(null);
      setDetailError(loadError instanceof Error ? loadError.message : "报告详情加载失败");
    } finally {
      setDetailLoading(false);
    }
  }

  useEffect(() => {
    void loadReports();
  }, []);

  const statusOptions = useMemo(
    () => [
      { label: "全部状态", value: "ALL" },
      ...Array.from(new Set(visibleReports.map((report) => report.status))).map((status) => ({ label: getReportStatusLabel(status), value: status })),
    ],
    [visibleReports],
  );

  const rows = useMemo<ReportRow[]>(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();
    const data = visibleReports
      .filter((report) => {
        const matchesStatus = statusFilter === "ALL" || report.status === statusFilter;
        const matchesKeyword =
          !normalizedKeyword || [report.reportNo, report.title, report.currentStage, report.source, report.type].some((value) => String(value).toLowerCase().includes(normalizedKeyword));
        return matchesStatus && matchesKeyword;
      })
      .map((report) => ({ ...report, id: report.reportNo }));
    data.sort((left, right) => {
      const compared = left.reportNo.localeCompare(right.reportNo);
      return sortDirection === "asc" ? compared : -compared;
    });
    return data;
  }, [keyword, visibleReports, sortDirection, statusFilter]);

  const columns = useMemo<SmsTableColumn<ReportRow>[]>(
    () => [
      {
        key: "title",
        title: "报告",
        width: 320,
        render: (record) => (
          <div className="text-left font-medium text-slate-950">
            <span className="block">{record.title}</span>
            <span className="mt-1 block text-xs font-normal text-slate-500">{record.reportNo}</span>
          </div>
        ),
      },
      {
        key: "type",
        title: "类型/渠道",
        width: 180,
        render: (record) => (
          <div className="space-y-1">
            <p className="text-sm text-slate-700">{getReportTypeLabel(record.type)}</p>
            <p className="text-xs text-slate-500">{getSubmitChannelLabel(record.source)}</p>
          </div>
        ),
      },
      { key: "stage", title: "当前阶段", width: 180, render: (record) => getReportStageLabel(record.currentStage) },
      {
        key: "status",
        title: "状态",
        width: 140,
        render: (record) => <SmsStatusTag label={getReportStatusLabel(record.status)} tone={reportStatusTone(record.status)} />,
      },
      { key: "createdAt", title: "创建时间", width: 180, render: (record) => formatDateTime(record.createdAt) },
      {
        key: "actions",
        title: "操作",
        width: 100,
        align: "right",
        render: (record) => (
          <SmsButton
            data-testid="reports-view-button"
            size="small"
            theme="light"
            type="tertiary"
            onClick={(event) => {
              event.stopPropagation();
              void openDetail(record.reportNo);
            }}
          >
            查看
          </SmsButton>
        ),
      },
    ],
    [],
  );

  return (
    <div className="min-h-full bg-slate-50">
      <div className="space-y-4 p-4">
        <div className="grid gap-3 md:grid-cols-3">
          {field("可查阅自愿报告", visibleReports.length)}
          {field("本人提交", ownReportCount)}
          {field("已关闭", visibleReports.filter((item) => item.status === "CLOSED").length)}
        </div>

        {currentUserError ? <div className="border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">当前用户加载异常：{currentUserError}</div> : null}
        {error ? <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}

        <section className="border border-slate-200 bg-white">
          <SmsFilterBar
            fields={[
              { type: "search", key: "keyword", label: "关键字", value: keyword, placeholder: "搜索报告编号、标题、阶段或来源", onChange: setKeyword },
              { type: "select", key: "status", label: "状态", value: statusFilter, options: statusOptions, onChange: setStatusFilter },
              {
                type: "select",
                key: "sort",
                label: "排序",
                value: sortDirection,
                options: [
                  { label: "编号降序", value: "desc" },
                  { label: "编号升序", value: "asc" },
                ],
                onChange: (value) => setSortDirection(value as "asc" | "desc"),
              },
            ]}
            actions={
              <SmsButton type="tertiary" theme="light" icon={<RefreshCcw className="size-4" />} disabled={loading} onClick={() => void loadReports(selectedReportNo)}>
                刷新
              </SmsButton>
            }
          />
          <SmsTableToolbar meta={`共 ${rows.length} 条自愿报告`} />
          <SmsDataTable<ReportRow>
            rowKey="id"
            data={rows}
            columns={columns}
            loading={loading}
            selectedKey={selectedReportNo}
            emptyText="当前没有匹配的自愿报告。"
            pagination={{ pageSize: 10, total: rows.length, showSizeChanger: false }}
            onRowSelect={(record) => setSelectedReportNo(record.reportNo)}
          />
        </section>
      </div>

      <SmsActionDrawer
        open={detailOpen}
        title={selectedReport ? selectedReport.title : "报告详情"}
        description={selectedReport?.reportNo}
        width={760}
        submitting={detailLoading}
        onClose={() => setDetailOpen(false)}
      >
        {detailError ? <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{detailError}</div> : null}
        {detailLoading ? <div className="border border-slate-200 bg-slate-50 px-4 py-8 text-sm text-slate-500">正在同步报告详情</div> : null}

        {selectedReport ? (
          <>
            <SmsDetailSection title="基础信息">
              <SmsFieldGrid>
                {field("报告类型", getReportTypeLabel(selectedReport.type))}
                {field("当前阶段", getReportStageLabel(selectedReport.currentStage))}
                {field("状态", getReportStatusLabel(selectedReport.status))}
                {field("创建时间", selectedReportSummary?.createdAt ? formatDateTime(selectedReportSummary.createdAt) : "-")}
                {field("发生时间", selectedReport.occurrenceTime ? formatDateTime(selectedReport.occurrenceTime) : "-")}
                {field("发生地点", selectedReport.occurrenceLocation)}
                {field("航班号", selectedReport.flightNo)}
                {field("机号", selectedReport.aircraftNo)}
                {field("货物类型", selectedReport.cargoType)}
                {field("危险品类别", selectedReport.dangerousGoodsClass)}
                {field("提交通道", getSubmitChannelLabel(selectedReportSummary?.source ?? ""))}
                {field("当前处理人", selectedReport.currentAssigneeName || "-")}
                {field("整改任务号", selectedReport.rectificationTaskNo || "-")}
              </SmsFieldGrid>
            </SmsDetailSection>
            {selectedReport.latestCauseAnalysis || selectedReport.latestPlanSummary ? (
              <SmsDetailSection title="整改处理内容">
                <div className="space-y-3">
                  {selectedReport.latestCauseAnalysis ? (
                    <div>
                      <p className="text-xs text-slate-500">原因分析</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{selectedReport.latestCauseAnalysis}</p>
                    </div>
                  ) : null}
                  {selectedReport.latestPlanSummary ? (
                    <div>
                      <p className="text-xs text-slate-500">整改计划</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{selectedReport.latestPlanSummary}</p>
                    </div>
                  ) : null}
                </div>
              </SmsDetailSection>
            ) : null}
            <SmsDetailSection title="报告描述">
              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{selectedReport.description || "-"}</p>
            </SmsDetailSection>
            {selectedReport.submitterIdentityVisible === false ? null : (
              <AttachmentCenter
                businessType="report"
                businessNo={selectedReport.reportNo}
                title="已提交附件"
                description="只读查看已随报告提交或流程动作确认的附件。"
                allowUpload={false}
                showDrafts={false}
              />
            )}
            <SmsDetailSection title="流转时间线">
              {selectedReport.timeline.length === 0 ? (
                <p className="text-sm text-slate-500">当前没有时间线记录。</p>
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200">
                  {selectedReport.timeline.map((item, index) => (
                    <div key={`${item.actionCode}-${item.createdAt}-${index}`} className="px-3 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="font-medium text-slate-900">{getWorkflowActionLabel(item.actionCode)}</p>
                        <span className="text-xs text-slate-500">{formatDateTime(item.createdAt)}</span>
                      </div>
                      <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                        <p className="text-slate-600">
                          状态变更：{getReportStageLabel(item.fromStatus || "-")} 到 {getReportStageLabel(item.toStatus || "-")}
                        </p>
                        <p className="text-slate-600">处理结果：{getActionResultLabel(item.actionResult)}</p>
                      </div>
                      {item.comment ? <p className="mt-2 text-sm text-slate-700">处理意见：{item.comment}</p> : null}
                    </div>
                  ))}
                </div>
              )}
            </SmsDetailSection>
          </>
        ) : null}
      </SmsActionDrawer>
    </div>
  );
}

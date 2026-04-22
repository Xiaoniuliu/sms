import { useEffect, useMemo, useState } from "react";
import { LoaderCircle, RefreshCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { smsApi } from "@/lib/sms-api";
import {
  formatDateTime,
  getActionResultLabel,
  getReportStageLabel,
  getReportStatusLabel,
  getReportTypeLabel,
  getStatusBadgeVariant,
  getSubmitChannelLabel,
  getWorkflowActionLabel,
} from "@/lib/sms-display";
import type { CurrentUser, ReportDetail, ReportListItem } from "@/lib/sms-types";

interface MyReportsPageProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
}

function DetailField({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-medium text-slate-900">{value && String(value).trim() ? value : "-"}</p>
    </div>
  );
}

export function MyReportsPage({ currentUser, currentUserError }: MyReportsPageProps) {
  const pageSize = 6;
  const [reports, setReports] = useState<ReportListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedReportNo, setSelectedReportNo] = useState("");
  const [selectedReport, setSelectedReport] = useState<ReportDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const myReports = useMemo(() => {
    if (!currentUser) {
      return [];
    }
    return reports.filter((report) => String(report.submitterId) === String(currentUser.userId));
  }, [currentUser, reports]);

  const filteredReports = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();
    return myReports.filter((report) => {
      const matchesStatus = statusFilter === "ALL" || report.status === statusFilter;
      const matchesKeyword =
        !normalizedKeyword ||
        [report.reportNo, report.title, report.currentStage, report.source, report.type].some((value) => String(value).toLowerCase().includes(normalizedKeyword));
      return matchesStatus && matchesKeyword;
    });
  }, [keyword, myReports, statusFilter]);

  const sortedReports = useMemo(() => {
    const data = [...filteredReports];
    data.sort((left, right) => {
      const compared = left.reportNo.localeCompare(right.reportNo);
      return sortDirection === "asc" ? compared : -compared;
    });
    return data;
  }, [filteredReports, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sortedReports.length / pageSize));
  const pagedReports = useMemo(() => sortedReports.slice((currentPage - 1) * pageSize, currentPage * pageSize), [currentPage, sortedReports]);

  async function loadReports(preferredReportNo?: string) {
    setLoading(true);
    try {
      const data = await smsApi.listReports();
      const nextSelected = preferredReportNo ?? selectedReportNo ?? data.find((report) => String(report.submitterId) === String(currentUser?.userId))?.reportNo ?? "";
      let nextDetail: ReportDetail | null = null;
      setDetailLoading(Boolean(nextSelected));
      if (nextSelected) {
        try {
          nextDetail = await smsApi.getReportDetail(nextSelected);
          setDetailError("");
        } catch (detailLoadError) {
          setDetailError(detailLoadError instanceof Error ? detailLoadError.message : "报告详情加载失败");
        }
      } else {
        setDetailError("");
      }
      setReports(data);
      setSelectedReport(nextDetail);
      setSelectedReportNo(nextSelected);
      setError("");
    } catch (loadError) {
      setReports([]);
      setSelectedReport(null);
      setSelectedReportNo("");
      setError(loadError instanceof Error ? loadError.message : "我的报告加载失败");
    } finally {
      setDetailLoading(false);
      setLoading(false);
    }
  }

  async function loadDetail(reportNo: string) {
    if (!reportNo) {
      setSelectedReport(null);
      setDetailError("");
      return;
    }

    setDetailLoading(true);
    try {
      const detail = await smsApi.getReportDetail(reportNo);
      setSelectedReport(detail);
      setDetailError("");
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

  useEffect(() => {
    setCurrentPage(1);
  }, [keyword, statusFilter, sortDirection]);

  useEffect(() => {
    const selectedStillVisible = sortedReports.some((report) => report.reportNo === selectedReportNo);
    if (!selectedStillVisible) {
      setSelectedReportNo(sortedReports[0]?.reportNo ?? "");
    }
  }, [selectedReportNo, sortedReports]);

  useEffect(() => {
    if (selectedReportNo) {
      if (selectedReport?.reportNo === selectedReportNo) {
        return;
      }
      void loadDetail(selectedReportNo);
    } else {
      setSelectedReport(null);
    }
  }, [selectedReport, selectedReportNo]);

  return (
    <div className="grid gap-6 pb-20 xl:grid-cols-[minmax(0,1.35fr)_minmax(340px,1fr)] lg:pb-6">
      <Card className="rounded-[2rem] border-white/75 bg-white/92 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
        <CardHeader>
          <CardTitle>我的报告</CardTitle>
          <CardDescription>展示当前用户本人提交的报告，支持查看状态、阶段、内容和流程轨迹。</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {currentUserError ? <div className="rounded-xl border border-warning/20 bg-warning/5 px-4 py-3 text-sm text-warning">当前用户加载异常：{currentUserError}</div> : null}
          <div className="flex flex-col gap-3 lg:flex-row">
            <Input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索报告编号、标题、阶段或来源" />
            <select className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="ALL">全部状态</option>
              {Array.from(new Set(myReports.map((report) => report.status))).map((status) => (
                <option key={status} value={status}>
                  {getReportStatusLabel(status)}
                </option>
              ))}
            </select>
            <select className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm" value={sortDirection} onChange={(event) => setSortDirection(event.target.value as "asc" | "desc")}>
              <option value="desc">编号降序</option>
              <option value="asc">编号升序</option>
            </select>
            <Button variant="outline" onClick={() => void loadReports(selectedReportNo)}>
              <RefreshCcw className="size-4" />
              刷新
            </Button>
          </div>

          {error ? <div className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</div> : null}

          <div className="grid gap-4 md:grid-cols-3">
            <Card className="bg-secondary/30">
              <CardContent className="pt-6">
                <p className="text-muted-foreground text-sm">我的报告总数</p>
                <p className="mt-2 text-3xl font-semibold">{myReports.length}</p>
              </CardContent>
            </Card>
            <Card className="bg-secondary/30">
              <CardContent className="pt-6">
                <p className="text-muted-foreground text-sm">处理中</p>
                <p className="mt-2 text-3xl font-semibold">{myReports.filter((item) => !["CLOSED", "VOIDED"].includes(item.status)).length}</p>
              </CardContent>
            </Card>
            <Card className="bg-secondary/30">
              <CardContent className="pt-6">
                <p className="text-muted-foreground text-sm">已关闭</p>
                <p className="mt-2 text-3xl font-semibold">{myReports.filter((item) => item.status === "CLOSED").length}</p>
              </CardContent>
            </Card>
          </div>

          {loading ? (
            <div className="flex items-center gap-2 rounded-xl border bg-secondary/30 px-4 py-8 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" />
              正在加载我的报告
            </div>
          ) : pagedReports.length === 0 ? (
            <div className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">当前没有匹配的个人报告。</div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-4 xl:grid-cols-2">
                {pagedReports.map((report) => (
                  <button
                    key={report.reportNo}
                    type="button"
                    onClick={() => setSelectedReportNo(report.reportNo)}
                    className={`rounded-2xl border bg-background p-5 text-left transition-colors ${
                      selectedReportNo === report.reportNo ? "border-amber-200 bg-amber-50/70" : "border-border hover:bg-slate-50/80"
                    }`}
                  >
                    <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{report.title}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{report.reportNo}</p>
                      </div>
                      <Badge variant={getStatusBadgeVariant(report.status)}>{getReportStatusLabel(report.status)}</Badge>
                    </div>
                    <div className="grid gap-3 text-sm sm:grid-cols-2">
                      <div>
                        <p className="text-muted-foreground">报告类型</p>
                        <p className="mt-1">{getReportTypeLabel(report.type)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">当前阶段</p>
                        <p className="mt-1">{getReportStageLabel(report.currentStage)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">提交渠道</p>
                        <p className="mt-1">{getSubmitChannelLabel(report.source)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">创建时间</p>
                        <p className="mt-1">{formatDateTime(report.createdAt)}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
                <span>
                  共 {sortedReports.length} 条，第 {currentPage} / {totalPages} 页
                </span>
                <div className="flex gap-2">
                  <Button variant="outline" disabled={currentPage <= 1} onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}>
                    上一页
                  </Button>
                  <Button variant="outline" disabled={currentPage >= totalPages} onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}>
                    下一页
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-[2rem] border-white/75 bg-white/92 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
        <CardHeader>
          <CardTitle>报告详情</CardTitle>
          <CardDescription>查看本人报告的具体内容、当前状态和处理时间线。</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {detailError ? <div className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{detailError}</div> : null}
          {!selectedReportNo && !loading ? <p className="text-sm text-muted-foreground">请先选择左侧一条报告查看详情。</p> : null}
          {detailLoading ? (
            <div className="flex items-center gap-2 rounded-xl border bg-secondary/30 px-4 py-8 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" />
              正在同步报告详情
            </div>
          ) : null}

          {selectedReport ? (
            <>
              <section className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold tracking-tight text-slate-950">{selectedReport.title}</p>
                    <p className="mt-1 text-sm text-slate-500">{selectedReport.reportNo}</p>
                  </div>
                  <Badge variant={getStatusBadgeVariant(selectedReport.status)}>{getReportStatusLabel(selectedReport.status)}</Badge>
                </div>
                <div className="grid gap-3 text-sm sm:grid-cols-2">
                  <DetailField label="报告类型" value={getReportTypeLabel(selectedReport.type)} />
                  <DetailField label="当前阶段" value={getReportStageLabel(selectedReport.currentStage)} />
                  <DetailField label="当前处理人" value={String(selectedReport.currentAssigneeId || "-")} />
                  <DetailField label="整改任务号" value={selectedReport.rectificationTaskNo || "-"} />
                </div>
                <div>
                  <p className="text-slate-500">报告描述</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-800">{selectedReport.description || "-"}</p>
                </div>
              </section>

              <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
                <div>
                  <h3 className="font-medium text-slate-900">流转时间线</h3>
                  <p className="mt-1 text-sm text-slate-500">展示报告从提交、初审、部门处理到关闭的流转轨迹。</p>
                </div>
                {selectedReport.timeline.length === 0 ? (
                  <p className="text-sm text-slate-500">当前没有时间线记录。</p>
                ) : (
                  <div className="space-y-3">
                    {selectedReport.timeline.map((item, index) => (
                      <div key={`${item.actionCode}-${item.createdAt}-${index}`} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="font-medium text-slate-900">{getWorkflowActionLabel(item.actionCode)}</p>
                          <span className="text-xs text-slate-500">{formatDateTime(item.createdAt)}</span>
                        </div>
                        <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                          <p className="text-slate-600">
                            状态变更：{getReportStageLabel(item.fromStatus || "-")} → {getReportStageLabel(item.toStatus || "-")}
                          </p>
                          <p className="text-slate-600">处理结果：{getActionResultLabel(item.actionResult)}</p>
                        </div>
                        {item.comment ? <p className="mt-2 text-sm text-slate-700">处理意见：{item.comment}</p> : null}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

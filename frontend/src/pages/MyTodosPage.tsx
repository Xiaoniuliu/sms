import { useEffect, useMemo, useState } from "react";
import { LoaderCircle, RefreshCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { smsApi } from "@/lib/sms-api";
import {
  formatDateTime,
  getRectificationStageLabel,
  getRectificationStatusLabel,
  getReportStageLabel,
  getReportStatusLabel,
  getStatusBadgeVariant,
} from "@/lib/sms-display";
import { buildWorkflowTodos, canLoadRectificationTodos } from "@/lib/workflow-todos";
import type { CurrentUser, RectificationStatus, RectificationTaskItem, ReportListItem } from "@/lib/sms-types";

interface MyTodosPageProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
}

export function MyTodosPage({ currentUser, currentUserError, permissions }: MyTodosPageProps) {
  const pageSize = 6;
  const [reports, setReports] = useState<ReportListItem[]>([]);
  const [tasks, setTasks] = useState<RectificationTaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);

  const myTodos = useMemo(() => buildWorkflowTodos(reports, tasks, currentUser, permissions), [reports, tasks, currentUser, permissions]);

  const filteredTodos = useMemo(() => myTodos.filter((item) => roleFilter === "ALL" || item.roleHint === roleFilter), [myTodos, roleFilter]);

  const sortedTodos = useMemo(() => {
    const data = [...filteredTodos];
    data.sort((left, right) => {
      const leftSortNo = left.taskNo ?? left.reportNo;
      const rightSortNo = right.taskNo ?? right.reportNo;
      const compared = leftSortNo.localeCompare(rightSortNo);
      return sortDirection === "asc" ? compared : -compared;
    });
    return data;
  }, [filteredTodos, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sortedTodos.length / pageSize));
  const pagedTodos = useMemo(() => sortedTodos.slice((currentPage - 1) * pageSize, currentPage * pageSize), [currentPage, sortedTodos]);

  async function loadTodos() {
    setLoading(true);
    try {
      const [reportResult, rectificationResult] = await Promise.allSettled([
        permissions.has(SMS_PERMISSIONS.reportCenterView) || permissions.has(SMS_PERMISSIONS.myReportView) ? smsApi.listReports() : Promise.resolve([] as ReportListItem[]),
        canLoadRectificationTodos(permissions) ? smsApi.listRectifications() : Promise.resolve([] as RectificationTaskItem[]),
      ]);

      setReports(reportResult.status === "fulfilled" ? reportResult.value : []);
      setTasks(rectificationResult.status === "fulfilled" ? rectificationResult.value : []);
      const firstError =
        (reportResult.status === "rejected" ? reportResult.reason : null) ?? (rectificationResult.status === "rejected" ? rectificationResult.reason : null);
      setError(firstError instanceof Error ? firstError.message : "");
    } catch (loadError) {
      setReports([]);
      setTasks([]);
      setError(loadError instanceof Error ? loadError.message : "我的待办加载失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadTodos();
  }, [permissions]);

  useEffect(() => {
    setCurrentPage(1);
  }, [roleFilter, sortDirection]);

  return (
    <div className="space-y-6 pb-20 lg:pb-6">
      <Card>
        <CardHeader>
          <CardTitle>我的待办</CardTitle>
          <CardDescription>按当前用户在报告流转和整改闭环中的职责，汇总真正需要本人处理的事项。</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {currentUserError ? <div className="rounded-xl border border-warning/20 bg-warning/5 px-4 py-3 text-sm text-warning">当前用户加载异常：{currentUserError}</div> : null}

          <div className="flex flex-col gap-3 lg:flex-row lg:justify-end">
            <select className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
              <option value="ALL">全部职责</option>
              {Array.from(new Set(myTodos.map((item) => item.roleHint))).map((roleHint) => (
                <option key={roleHint} value={roleHint}>
                  {roleHint}
                </option>
              ))}
            </select>
            <select className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm" value={sortDirection} onChange={(event) => setSortDirection(event.target.value as "asc" | "desc")}>
              <option value="desc">编号降序</option>
              <option value="asc">编号升序</option>
            </select>
            <Button variant="outline" onClick={() => void loadTodos()}>
              <RefreshCcw className="size-4" />
              刷新
            </Button>
          </div>

          {error ? <div className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</div> : null}

          <div className="grid gap-4 md:grid-cols-3">
            <Card className="bg-secondary/30">
              <CardContent className="pt-6">
                <p className="text-muted-foreground text-sm">待办总数</p>
                <p className="mt-2 text-3xl font-semibold">{myTodos.length}</p>
              </CardContent>
            </Card>
            <Card className="bg-secondary/30">
              <CardContent className="pt-6">
                <p className="text-muted-foreground text-sm">报告流转类</p>
                <p className="mt-2 text-3xl font-semibold">{myTodos.filter((item) => item.kind === "report").length}</p>
              </CardContent>
            </Card>
            <Card className="bg-secondary/30">
              <CardContent className="pt-6">
                <p className="text-muted-foreground text-sm">整改闭环类</p>
                <p className="mt-2 text-3xl font-semibold">{myTodos.filter((item) => item.kind === "rectification").length}</p>
              </CardContent>
            </Card>
          </div>

          {loading ? (
            <div className="flex items-center gap-2 rounded-xl border bg-secondary/30 px-4 py-8 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" />
              正在加载我的待办
            </div>
          ) : pagedTodos.length === 0 ? (
            <div className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">当前没有匹配到个人待办。</div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-4 xl:grid-cols-2">
                {pagedTodos.map((item) => (
                  <div key={item.key} className="rounded-2xl border bg-background p-5">
                    <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{item.title}</p>
                        <p className="mt-1 text-sm text-slate-500">报告编号：{item.reportNo}</p>
                        {item.taskNo ? <p className="mt-1 text-sm text-slate-500">任务编号：{item.taskNo}</p> : null}
                      </div>
                      <Badge variant={getStatusBadgeVariant(item.status)}>
                        {item.kind === "report" ? getReportStatusLabel(item.status as never) : getRectificationStatusLabel(item.status as RectificationStatus)}
                      </Badge>
                    </div>
                    <div className="grid gap-3 text-sm sm:grid-cols-2">
                      <div>
                        <p className="text-muted-foreground">职责视角</p>
                        <p className="mt-1">{item.roleHint}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">当前阶段</p>
                        <p className="mt-1">{item.kind === "report" ? getReportStageLabel(item.stage) : getRectificationStageLabel(item.stage)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">{item.kind === "report" ? "提交时间" : "要求完成时间"}</p>
                        <p className="mt-1">{item.dueDate ? formatDateTime(item.dueDate) : "未设置"}</p>
                      </div>
                    </div>
                    <div className="mt-4">
                      <Button variant="outline" onClick={() => (window.location.hash = item.actionHash)}>
                        {item.actionLabel}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
                <span>
                  共 {sortedTodos.length} 条，第 {currentPage} / {totalPages} 页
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
    </div>
  );
}

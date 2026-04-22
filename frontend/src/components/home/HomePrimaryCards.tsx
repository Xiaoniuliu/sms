import { useEffect, useMemo, useState } from "react";
import { FileText, LoaderCircle, Shield, Smartphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { smsApi } from "@/lib/sms-api";
import {
  formatDateTime,
  getRectificationStatusLabel,
  getReportStageLabel,
  getReportStatusLabel,
  getReportTypeLabel,
  getStatusBadgeVariant,
} from "@/lib/sms-display";
import { buildWorkflowTodos, canLoadRectificationTodos } from "@/lib/workflow-todos";
import type { CurrentUser, RectificationStatus, RectificationTaskItem, ReportListItem } from "@/lib/sms-types";

interface HomePrimaryCardsProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
}

export function HomePrimaryCards({ currentUser, currentUserError, permissions }: HomePrimaryCardsProps) {
  const [reports, setReports] = useState<ReportListItem[]>([]);
  const [tasks, setTasks] = useState<RectificationTaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const myReports = useMemo(() => {
    if (!currentUser) {
      return [];
    }
    return reports.filter((report) => String(report.submitterId) === String(currentUser.userId)).slice(0, 3);
  }, [currentUser, reports]);

  const myTodos = useMemo(() => buildWorkflowTodos(reports, tasks, currentUser, permissions).slice(0, 3), [reports, tasks, currentUser, permissions]);

  useEffect(() => {
    let cancelled = false;

    async function loadHomeData() {
      if (!currentUser) {
        setReports([]);
        setTasks([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      const [reportResult, taskResult] = await Promise.allSettled([
        permissions.has(SMS_PERMISSIONS.reportCenterView) || permissions.has(SMS_PERMISSIONS.myReportView) ? smsApi.listReports() : Promise.resolve([] as ReportListItem[]),
        canLoadRectificationTodos(permissions) ? smsApi.listRectifications() : Promise.resolve([] as RectificationTaskItem[]),
      ]);

      if (cancelled) {
        return;
      }

      setReports(reportResult.status === "fulfilled" ? reportResult.value : []);
      setTasks(taskResult.status === "fulfilled" ? taskResult.value : []);
      const firstError =
        (reportResult.status === "rejected" ? reportResult.reason : null) ?? (taskResult.status === "rejected" ? taskResult.reason : null);
      setError(firstError instanceof Error ? firstError.message : "");
      setLoading(false);
    }

    void loadHomeData();
    return () => {
      cancelled = true;
    };
  }, [currentUser, permissions]);

  return (
    <section className="grid gap-6 xl:grid-cols-[1.2fr_1fr_0.9fr]">
      <Card>
        <CardHeader>
          <CardTitle>我的待办</CardTitle>
          <CardDescription>首页直接汇总当前账号真正需要处理的报告流转和整改闭环事项。</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {currentUserError ? <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">{currentUserError}</div> : null}
          {error ? <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}
          {loading ? (
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-500">
              <LoaderCircle className="size-4 animate-spin" />
              正在加载我的待办
            </div>
          ) : myTodos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">当前没有匹配到我的待办。</div>
          ) : (
            myTodos.map((item) => (
              <div key={item.key} className="rounded-2xl border bg-background p-4">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{item.title}</p>
                    <p className="mt-1 text-sm text-slate-500">报告编号：{item.reportNo}</p>
                    {item.taskNo ? <p className="mt-1 text-sm text-slate-500">任务编号：{item.taskNo}</p> : null}
                  </div>
                  <Badge variant={getStatusBadgeVariant(item.status)}>
                    {item.kind === "report" ? getReportStatusLabel(item.status as never) : getRectificationStatusLabel(item.status as RectificationStatus)}
                  </Badge>
                </div>
                <div className="flex items-center justify-between gap-3 text-sm text-slate-600">
                  <span>{item.roleHint}</span>
                  <span>{item.dueDate ? formatDateTime(item.dueDate) : "未设置"}</span>
                </div>
                <div className="mt-3">
                  <Button variant="outline" className="rounded-xl" onClick={() => (window.location.hash = item.actionHash)}>
                    {item.actionLabel}
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>我的报告</CardTitle>
          <CardDescription>首页展示本人最新提交的报告，方便快速查看当前阶段和状态。</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-500">
              <LoaderCircle className="size-4 animate-spin" />
              正在加载我的报告
            </div>
          ) : myReports.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">当前没有匹配到我的报告。</div>
          ) : (
            myReports.map((item) => (
              <div key={item.reportNo} className="rounded-2xl border bg-background p-4">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{item.title}</p>
                    <p className="mt-1 text-xs text-slate-500">{item.reportNo}</p>
                  </div>
                  <Badge variant={getStatusBadgeVariant(item.status)}>{getReportStatusLabel(item.status)}</Badge>
                </div>
                <p className="text-sm text-slate-500">报告类型：{getReportTypeLabel(item.type)}</p>
                <p className="mt-1 text-sm text-slate-500">当前阶段：{getReportStageLabel(item.currentStage || item.status)}</p>
                <div className="mt-3">
                  <Button variant="outline" className="rounded-xl" onClick={() => (window.location.hash = "#/my-reports")}>
                    查看我的报告
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>快捷入口</CardTitle>
          <CardDescription>保留高频业务入口，优先服务一期闭环主链路。</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {[
            { label: "填报入口", value: "安全报告统一入口", icon: Shield },
            { label: "流程主轴", value: "双审批整改闭环", icon: FileText },
            { label: "外部接入", value: "钉钉入口预留", icon: Smartphone },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="rounded-2xl bg-secondary p-4">
                <div className="mb-3 flex items-center gap-3">
                  <div className="rounded-xl bg-card p-2 shadow-sm">
                    <Icon className="size-4 text-primary" />
                  </div>
                  <span className="text-sm font-medium">{item.label}</span>
                </div>
                <div className="text-lg font-semibold">{item.value}</div>
              </div>
            );
          })}
          <div className="grid gap-2 pt-1">
            {[
              { label: "提交自愿报告", hash: "#/voluntary-report" },
              { label: "提交强制报告", hash: "#/mandatory-report" },
              { label: "进入报告中心", hash: "#/report-center" },
              { label: "进入整改任务台", hash: "#/rectification-tasks" },
            ].map((item) => (
              <Button key={item.label} variant="outline" className="justify-start rounded-xl" onClick={() => (window.location.hash = item.hash)}>
                {item.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

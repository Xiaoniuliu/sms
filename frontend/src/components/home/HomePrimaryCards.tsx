import { useEffect, useMemo, useState } from "react";
import { FileText, LoaderCircle, Shield, Smartphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { smsApi } from "@/lib/sms-api";
import {
  formatDateTime,
  getReportStageLabel,
  getReportStatusLabel,
  getReportTypeLabel,
  getStatusBadgeVariant,
} from "@/lib/sms-display";
import type { CurrentUser, ReportListItem, WorkbenchTodoItem } from "@/lib/sms-types";
import { resolveWorkbenchActionLabel, resolveWorkbenchStageLabel, resolveWorkbenchStatusLabel } from "@/lib/workbench-todo-display";

interface HomePrimaryCardsProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
}

function toDateSortValue(value?: string | null) {
  if (!value) {
    return Number.MAX_SAFE_INTEGER;
  }
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? Number.MAX_SAFE_INTEGER : parsed;
}

export function HomePrimaryCards({ currentUser, currentUserError, permissions }: HomePrimaryCardsProps) {
  const [myReports, setMyReports] = useState<ReportListItem[]>([]);
  const [todos, setTodos] = useState<WorkbenchTodoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [todoError, setTodoError] = useState("");
  const [reportError, setReportError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadHomeData() {
      if (!currentUser) {
        setMyReports([]);
        setTodos([]);
        setTodoError("");
        setReportError("");
        setLoading(false);
        return;
      }

      setLoading(true);
      setTodoError("");
      setReportError("");
      const [todoResult, reportResult] = await Promise.allSettled([
        permissions.has(SMS_PERMISSIONS.todoView) ? smsApi.getWorkbenchTodos() : Promise.resolve([] as WorkbenchTodoItem[]),
        permissions.has(SMS_PERMISSIONS.myReportView) ? smsApi.listReports({ onlyMine: true }) : Promise.resolve([] as ReportListItem[]),
      ]);

      if (cancelled) {
        return;
      }

      const todoData = todoResult.status === "fulfilled" ? todoResult.value : [];
      const reportData = reportResult.status === "fulfilled" ? reportResult.value : [];
      const sortedTodos = [...todoData].sort((left, right) => {
        const dueDateCompared = toDateSortValue(left.dueDate) - toDateSortValue(right.dueDate);
        if (dueDateCompared !== 0) {
          return dueDateCompared;
        }
        const leftSortNo = left.taskNo || left.bizNo;
        const rightSortNo = right.taskNo || right.bizNo;
        return leftSortNo.localeCompare(rightSortNo, "zh-CN", { numeric: true, sensitivity: "base" });
      });
      const sortedReports = reportData
        .filter((item) => String(item.submitterId) === String(currentUser.userId))
        .sort((left, right) => {
          const createdCompared = Date.parse(right.createdAt) - Date.parse(left.createdAt);
          if (!Number.isNaN(createdCompared) && createdCompared !== 0) {
            return createdCompared;
          }
          return right.reportNo.localeCompare(left.reportNo, "zh-CN", { numeric: true, sensitivity: "base" });
        });
      setTodos(sortedTodos.slice(0, 3));
      setMyReports(sortedReports.slice(0, 3));
      setTodoError(todoResult.status === "rejected" && todoResult.reason instanceof Error ? todoResult.reason.message : "");
      setReportError(reportResult.status === "rejected" && reportResult.reason instanceof Error ? reportResult.reason.message : "");
      setLoading(false);
    }

    void loadHomeData();
    return () => {
      cancelled = true;
    };
  }, [currentUser, permissions]);

  const hasTodoAccess = useMemo(() => permissions.has(SMS_PERMISSIONS.todoView), [permissions]);

  return (
    <section className="grid gap-6 xl:grid-cols-[1.2fr_1fr_0.9fr]">
      <Card>
        <CardHeader>
          <CardTitle>我的待办</CardTitle>
          <CardDescription>首页直接汇总服务端统一待办接口返回的结果，不再由前端拼装多张业务列表。</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {currentUserError ? <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">当前用户加载异常：{currentUserError}</div> : null}
          {todoError ? <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{todoError}</div> : null}
          {loading ? (
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-500">
              <LoaderCircle className="size-4 animate-spin" />
              正在加载我的待办
            </div>
          ) : !hasTodoAccess || todos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">当前没有匹配到我的待办。</div>
          ) : (
            todos.map((item) => (
              <div key={`${item.bizNo}-${item.taskNo || "NA"}-${item.roleHint}`} className="rounded-2xl border bg-background p-4">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{item.bizTitle}</p>
                    <p className="mt-1 text-sm text-slate-500">业务编号：{item.bizNo}</p>
                    {item.sourceNo && item.sourceNo !== item.bizNo ? <p className="mt-1 text-sm text-slate-500">来源编号：{item.sourceNo}</p> : null}
                    {item.taskNo ? <p className="mt-1 text-sm text-slate-500">任务编号：{item.taskNo}</p> : null}
                  </div>
                  <Badge variant={getStatusBadgeVariant(item.status)}>{resolveWorkbenchStatusLabel(item)}</Badge>
                </div>
                <div className="grid gap-2 text-sm text-slate-600 md:grid-cols-2">
                  <span>角色提示：{item.roleHint}</span>
                  <span>当前阶段：{resolveWorkbenchStageLabel(item)}</span>
                  <span>到期时间：{item.dueDate ? formatDateTime(item.dueDate) : "未设置"}</span>
                </div>
                <div className="mt-3">
                  <Button variant="outline" className="rounded-xl" onClick={() => (window.location.hash = `#${item.actionTarget}`)}>
                    {resolveWorkbenchActionLabel(item.actionTarget)}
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
          <CardDescription>首页展示本人最新提交的报告，便于快速查看当前阶段和状态。</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {reportError ? <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{reportError}</div> : null}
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
                <p className="mt-1 text-sm text-slate-500">创建时间：{formatDateTime(item.createdAt)}</p>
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
          <CardDescription>保留高频业务入口，优先服务一期闭环主链路和二期核心功能。</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {[
            { label: "填报入口", value: "安全报告统一入口", icon: Shield },
            { label: "流程主轴", value: "双审批整改闭环", icon: FileText },
            { label: "外部接入", value: "钉钉同步与登录", icon: Smartphone },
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
              { label: "提交自愿报告", hash: "#/reports/voluntary", requiredPermission: SMS_PERMISSIONS.reportVoluntarySubmit },
              { label: "提交强制报告", hash: "#/reports/mandatory", requiredPermission: SMS_PERMISSIONS.reportMandatorySubmit },
              { label: "进入报告中心", hash: "#/reports/center", requiredPermission: SMS_PERMISSIONS.reportCenterView },
              { label: "进入事件调查", hash: "#/events/register", requiredPermission: SMS_PERMISSIONS.eventCaseView },
            ]
              .filter((item) => permissions.has(item.requiredPermission))
              .map((item) => (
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

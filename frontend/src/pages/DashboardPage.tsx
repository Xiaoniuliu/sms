import { useEffect, useMemo, useState } from "react";
import {
  SmsDataTable,
  SmsFilterBar,
  SmsPageHeader,
  SmsStageTag,
  SmsStatusTag,
  SmsTableToolbar,
  type SmsStatusTone,
  type SmsTableColumn,
} from "@/components/sms";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { smsApi } from "@/lib/sms-api";
import { formatDateTime, getReportStageLabel, getReportStatusLabel, getReportTypeLabel, getStatusBadgeVariant } from "@/lib/sms-display";
import type { CurrentUser, ReportListItem, WorkbenchSummary, WorkbenchTodoItem } from "@/lib/sms-types";
import { resolveWorkbenchActionLabel, resolveWorkbenchStageLabel, resolveWorkbenchStatusLabel } from "@/lib/workbench-todo-display";
import { MyReportsPage } from "@/pages/MyReportsPage";
import { MyTodosPage } from "@/pages/MyTodosPage";

type HomeSectionView = "workbench" | "my-todos" | "my-reports";

interface DashboardPageProps {
  activeView: HomeSectionView;
  onSectionChange: (view: HomeSectionView) => void;
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
}

interface HomeSection {
  id: HomeSectionView;
  title: string;
  description: string;
  visible: boolean;
}

function toSmsTone(status: string): SmsStatusTone {
  const variant = getStatusBadgeVariant(status);
  if (variant === "success") return "success";
  if (variant === "danger") return "danger";
  if (variant === "warning") return "warning";
  if (variant === "default") return "processing";
  return "default";
}

function formatOptionalDateTime(value: string | null | undefined) {
  return value ? formatDateTime(value) : "未设置";
}

function navigateToHash(hash: string) {
  window.location.hash = hash.startsWith("#") ? hash : `#${hash}`;
}

export function DashboardPage({ activeView, onSectionChange, currentUser, currentUserError, permissions }: DashboardPageProps) {
  const canViewTodos = permissions.has(SMS_PERMISSIONS.todoView);
  const canViewMyReports = permissions.has(SMS_PERMISSIONS.myReportView);
  const effectiveActiveView: HomeSectionView =
    (activeView === "my-todos" && !canViewTodos) || (activeView === "my-reports" && !canViewMyReports) ? "workbench" : activeView;

  const sections: HomeSection[] = [
    {
      id: "workbench",
      title: "首页概览",
      description: "查看首页总览、统计信息和快捷入口。",
      visible: true,
    },
    {
      id: "my-todos",
      title: "我的待办",
      description: "集中处理当前需要我参与的业务事项。",
      visible: canViewTodos,
    },
    {
      id: "my-reports",
      title: "我的报告",
      description: "查看本人提交的报告和最新流转进度。",
      visible: canViewMyReports,
    },
  ].filter((section): section is HomeSection => section.visible);

  const activeSection = sections.find((section) => section.id === effectiveActiveView);

  useEffect(() => {
    if (effectiveActiveView !== activeView) {
      onSectionChange(effectiveActiveView);
    }
  }, [activeView, effectiveActiveView, onSectionChange]);

  return (
    <div className="space-y-4 pb-20 lg:pb-6">
      <SmsPageHeader
        title="首页工作台"
        description={activeSection?.description ?? "集中查看当前登录用户的待办、报告和运行统计。"}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {sections.map((section) => (
              <button
                key={section.id}
                type="button"
                className={`h-8 border px-3 text-sm font-medium transition-colors ${
                  effectiveActiveView === section.id
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
                onClick={() => onSectionChange(section.id)}
              >
                {section.title}
              </button>
            ))}
          </div>
        }
      />

      {effectiveActiveView === "workbench" ? (
        <WorkbenchHome
          currentUser={currentUser}
          currentUserError={currentUserError}
          permissions={permissions}
          onSectionChange={onSectionChange}
        />
      ) : null}

      {effectiveActiveView === "my-todos" ? (
        <MyTodosPage currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />
      ) : null}
      {effectiveActiveView === "my-reports" ? <MyReportsPage currentUser={currentUser} currentUserError={currentUserError} /> : null}
    </div>
  );
}

interface WorkbenchHomeProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
  onSectionChange: (view: HomeSectionView) => void;
}

type WorkbenchTodoRow = WorkbenchTodoItem & { id: string };
type ReportRow = ReportListItem & { id: string };

function WorkbenchHome({ currentUser, currentUserError, permissions, onSectionChange }: WorkbenchHomeProps) {
  const canViewTodos = permissions.has(SMS_PERMISSIONS.todoView);
  const canViewMyReports = permissions.has(SMS_PERMISSIONS.myReportView);
  const [summary, setSummary] = useState<WorkbenchSummary | null>(null);
  const [todos, setTodos] = useState<WorkbenchTodoItem[]>([]);
  const [reports, setReports] = useState<ReportListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [todoTypeFilter, setTodoTypeFilter] = useState("ALL");
  const [reportStatusFilter, setReportStatusFilter] = useState("ALL");

  async function loadWorkbench() {
    setLoading(true);
    try {
      const [nextSummary, nextTodos, nextReports] = await Promise.all([
        smsApi.getWorkbenchSummary(),
        canViewTodos ? smsApi.getWorkbenchTodos() : Promise.resolve([] as WorkbenchTodoItem[]),
        canViewMyReports ? smsApi.listReports({ onlyMine: true }) : Promise.resolve([] as ReportListItem[]),
      ]);
      setSummary(nextSummary);
      setTodos(nextTodos);
      setReports(nextReports);
      setError("");
    } catch (loadError) {
      setSummary(null);
      setTodos([]);
      setReports([]);
      setError(loadError instanceof Error ? loadError.message : "首页工作台加载失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadWorkbench();
  }, [canViewMyReports, canViewTodos]);

  const filteredTodos = useMemo(
    () => todos.filter((item) => todoTypeFilter === "ALL" || item.todoType === todoTypeFilter),
    [todoTypeFilter, todos],
  );

  const todoRows = useMemo<WorkbenchTodoRow[]>(
    () => filteredTodos.map((item) => ({ ...item, id: `${item.bizNo}-${item.taskNo || item.roleHint}` })),
    [filteredTodos],
  );

  const filteredReports = useMemo(
    () => reports.filter((item) => reportStatusFilter === "ALL" || item.status === reportStatusFilter),
    [reportStatusFilter, reports],
  );

  const reportRows = useMemo<ReportRow[]>(
    () => filteredReports.map((item) => ({ ...item, id: item.reportNo })),
    [filteredReports],
  );

  const todoTypeOptions = useMemo(
    () => [
      { label: "全部类型", value: "ALL" },
      ...Array.from(new Set(todos.map((item) => item.todoType))).map((type) => ({ label: type, value: type })),
    ],
    [todos],
  );

  const reportStatusOptions = useMemo(
    () => [
      { label: "全部状态", value: "ALL" },
      ...Array.from(new Set(reports.map((item) => item.status))).map((status) => ({
        label: getReportStatusLabel(status),
        value: status,
      })),
    ],
    [reports],
  );

  const todoColumns = useMemo<SmsTableColumn<WorkbenchTodoRow>[]>(
    () => [
      {
        key: "bizTitle",
        title: "待办事项",
        render: (item) => (
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-950">{item.bizTitle || "-"}</p>
            <p className="mt-1 text-xs text-slate-500">{item.bizNo}</p>
          </div>
        ),
      },
      {
        key: "stage",
        title: "当前阶段",
        width: 160,
        render: (item) => <SmsStageTag label={resolveWorkbenchStageLabel(item)} tone={toSmsTone(item.status)} />,
      },
      {
        key: "status",
        title: "状态",
        width: 140,
        render: (item) => <SmsStatusTag label={resolveWorkbenchStatusLabel(item)} tone={toSmsTone(item.status)} />,
      },
      {
        key: "roleHint",
        title: "办理提示",
        width: 150,
        render: (item) => item.roleHint || "-",
      },
      {
        key: "dueDate",
        title: "到期时间",
        width: 170,
        render: (item) => formatOptionalDateTime(item.dueDate),
      },
      {
        key: "action",
        title: "操作",
        width: 130,
        render: (item) => (
          <button className="text-sm font-medium text-slate-900 hover:text-blue-700" type="button" onClick={() => navigateToHash(item.actionTarget)}>
            {resolveWorkbenchActionLabel(item.actionTarget)}
          </button>
        ),
      },
    ],
    [],
  );

  const reportColumns = useMemo<SmsTableColumn<ReportRow>[]>(
    () => [
      {
        key: "title",
        title: "报告标题",
        render: (report) => (
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-950">{report.title || "-"}</p>
            <p className="mt-1 text-xs text-slate-500">{report.reportNo}</p>
          </div>
        ),
      },
      {
        key: "type",
        title: "类型",
        width: 120,
        render: (report) => getReportTypeLabel(report.type),
      },
      {
        key: "currentStage",
        title: "当前阶段",
        width: 160,
        render: (report) => <SmsStageTag label={getReportStageLabel(report.currentStage)} tone={toSmsTone(report.status)} />,
      },
      {
        key: "status",
        title: "状态",
        width: 140,
        render: (report) => <SmsStatusTag label={getReportStatusLabel(report.status)} tone={toSmsTone(report.status)} />,
      },
      {
        key: "createdAt",
        title: "提交时间",
        width: 170,
        render: (report) => formatDateTime(report.createdAt),
      },
    ],
    [],
  );

  const summaryItems = [
    { label: "我的待办", value: summary?.todoCount ?? todos.length },
    { label: "我的报告", value: summary?.myReportCount ?? reports.length },
    { label: "今日新增报告", value: summary?.todayNewReports ?? 0 },
    { label: "待安全侧处理", value: summary?.pendingVerificationCount ?? 0 },
  ];

  return (
    <div className="space-y-4">
      {currentUserError ? (
        <div className="border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">当前用户加载异常：{currentUserError}</div>
      ) : null}
      {error ? <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}

      <section className="grid border-y border-slate-200 bg-white md:grid-cols-4">
        {summaryItems.map((item) => (
          <div key={item.label} className="border-b border-slate-200 px-4 py-3 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0">
            <p className="text-xs font-medium text-slate-500">{item.label}</p>
            <p className="mt-1 text-2xl font-semibold text-slate-950">{item.value}</p>
          </div>
        ))}
      </section>

      <section className="border-y border-slate-200 bg-white">
        <SmsFilterBar
          fields={[
            {
              type: "select",
              key: "todoType",
              label: "待办类型",
              value: todoTypeFilter,
              options: todoTypeOptions,
              onChange: setTodoTypeFilter,
            },
          ]}
        />
        <SmsTableToolbar
          meta={`我的待办：${filteredTodos.length} 条${currentUser?.displayName ? `，当前用户：${currentUser.displayName}` : ""}`}
          primaryActions={[
            {
              key: "viewTodos",
              label: "进入我的待办",
              disabled: !canViewTodos,
              variant: "primary",
              onClick: () => onSectionChange("my-todos"),
            },
          ]}
          secondaryActions={[
            {
              key: "refreshTodos",
              label: "刷新",
              loading,
              onClick: () => void loadWorkbench(),
            },
          ]}
        />
        <SmsDataTable
          rowKey="id"
          columns={todoColumns}
          data={canViewTodos ? todoRows.slice(0, 8) : []}
          loading={loading}
          emptyText={canViewTodos ? "当前没有待处理事项。" : "当前用户无我的待办查看权限。"}
          pagination={false}
        />
      </section>

      <section className="border-y border-slate-200 bg-white">
        <SmsFilterBar
          fields={[
            {
              type: "select",
              key: "reportStatus",
              label: "报告状态",
              value: reportStatusFilter,
              options: reportStatusOptions,
              onChange: setReportStatusFilter,
            },
          ]}
        />
        <SmsTableToolbar
          meta={`我的报告：${filteredReports.length} 条`}
          primaryActions={[
            {
              key: "viewReports",
              label: "进入我的报告",
              disabled: !canViewMyReports,
              variant: "primary",
              onClick: () => onSectionChange("my-reports"),
            },
          ]}
        />
        <SmsDataTable
          rowKey="id"
          columns={reportColumns}
          data={canViewMyReports ? reportRows.slice(0, 6) : []}
          loading={loading}
          emptyText={canViewMyReports ? "当前没有本人报告。" : "当前用户无我的报告查看权限。"}
          pagination={false}
        />
      </section>
    </div>
  );
}

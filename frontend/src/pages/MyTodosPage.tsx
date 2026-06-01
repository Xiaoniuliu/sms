import { useEffect, useMemo, useState } from "react";
import { RefreshCcw } from "lucide-react";

import {
  SmsButton,
  SmsDataTable,
  SmsFilterBar,
  SmsStatusTag,
  SmsTableToolbar,
  type SmsStatusTone,
  type SmsTableColumn,
} from "@/components/sms";
import type { SmsPermission } from "@/lib/sms-access";
import { smsApi } from "@/lib/sms-api";
import { formatDateTime } from "@/lib/sms-display";
import type { CurrentUser, WorkbenchTodoItem } from "@/lib/sms-types";
import { resolveWorkbenchActionLabel, resolveWorkbenchStageLabel, resolveWorkbenchStatusLabel } from "@/lib/workbench-todo-display";

interface MyTodosPageProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
}

type TodoRow = WorkbenchTodoItem & { id: string };

function todoTone(status: string): SmsStatusTone {
  if (["CLOSED", "COMPLETED", "PUBLISHED"].includes(status)) return "success";
  if (["REJECTED", "VOIDED", "OVERDUE"].includes(status)) return "danger";
  if (["PENDING", "WAITING", "SUBMITTED"].some((part) => status.includes(part))) return "warning";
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

export function MyTodosPage({ currentUserError }: MyTodosPageProps) {
  const [todos, setTodos] = useState<WorkbenchTodoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  async function loadTodos() {
    setLoading(true);
    try {
      const data = await smsApi.getWorkbenchTodos();
      setTodos(data);
      setError("");
    } catch (loadError) {
      setTodos([]);
      setError(loadError instanceof Error ? loadError.message : "我的待办加载失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadTodos();
  }, []);

  const roleOptions = useMemo(
    () => [
      { label: "全部角色提示", value: "ALL" },
      ...Array.from(new Set(todos.map((item) => item.roleHint)))
        .filter(Boolean)
        .map((roleHint) => ({ label: roleHint, value: roleHint })),
    ],
    [todos],
  );

  const typeOptions = useMemo(
    () => [
      { label: "全部模块", value: "ALL" },
      ...Array.from(new Set(todos.map((item) => item.todoType))).map((type) => ({ label: type, value: type })),
    ],
    [todos],
  );

  const rows = useMemo<TodoRow[]>(() => {
    const data = todos
      .filter((item) => roleFilter === "ALL" || item.roleHint === roleFilter)
      .filter((item) => typeFilter === "ALL" || item.todoType === typeFilter)
      .map((item) => ({
        ...item,
        id: `${item.bizNo}-${item.taskNo || "NA"}-${item.roleHint}`,
      }));
    data.sort((left, right) => {
      const leftSortNo = left.taskNo || left.bizNo;
      const rightSortNo = right.taskNo || right.bizNo;
      const compared = leftSortNo.localeCompare(rightSortNo);
      return sortDirection === "asc" ? compared : -compared;
    });
    return data;
  }, [roleFilter, sortDirection, todos, typeFilter]);

  const columns = useMemo<SmsTableColumn<TodoRow>[]>(
    () => [
      {
        key: "bizTitle",
        title: "待办事项",
        width: 260,
        render: (record) => (
          <div className="space-y-1">
            <p className="font-medium text-slate-950">{record.bizTitle}</p>
            <p className="text-xs text-slate-500">业务编号：{record.bizNo}</p>
            {record.taskNo ? <p className="text-xs text-slate-500">任务编号：{record.taskNo}</p> : null}
          </div>
        ),
      },
      {
        key: "module",
        title: "来源模块",
        width: 120,
        render: (record) => (
          <div className="space-y-1">
            <p className="text-sm text-slate-700">{record.todoType}</p>
            <p className="text-xs text-slate-500">{record.sourceNo && record.sourceNo !== record.bizNo ? `来源：${record.sourceNo}` : record.sourceType}</p>
          </div>
        ),
      },
      { key: "stage", title: "当前阶段", width: 150, render: (record) => resolveWorkbenchStageLabel(record) },
      { key: "roleHint", title: "角色提示", width: 140, render: (record) => record.roleHint || "-" },
      {
        key: "status",
        title: "状态",
        width: 120,
        render: (record) => <SmsStatusTag label={resolveWorkbenchStatusLabel(record)} tone={todoTone(record.status)} />,
      },
      { key: "dueDate", title: "到期时间", width: 140, render: (record) => (record.dueDate ? formatDateTime(record.dueDate) : "未设置") },
      {
        key: "action",
        title: "操作",
        width: 120,
        align: "right",
        render: (record) => (
          <SmsButton type="primary" theme="light" size="small" onClick={() => (window.location.hash = `#${record.actionTarget}`)}>
            {resolveWorkbenchActionLabel(record.actionTarget)}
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
          {field("待办总数", todos.length)}
          {field("报告流转类", todos.filter((item) => item.todoType === "REPORT").length)}
          {field("整改/事件类", todos.filter((item) => item.todoType !== "REPORT").length)}
        </div>

        {currentUserError ? <div className="border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">当前用户加载异常：{currentUserError}</div> : null}
        {error ? <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}

        <section className="border border-slate-200 bg-white">
          <SmsFilterBar
            fields={[
              { type: "select", key: "role", label: "角色提示", value: roleFilter, options: roleOptions, onChange: setRoleFilter },
              { type: "select", key: "type", label: "来源模块", value: typeFilter, options: typeOptions, onChange: setTypeFilter },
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
              <SmsButton type="tertiary" theme="light" icon={<RefreshCcw className="size-4" />} disabled={loading} onClick={() => void loadTodos()}>
                刷新
              </SmsButton>
            }
          />
          <SmsTableToolbar meta={`共 ${rows.length} 条个人待办`} />
          <SmsDataTable<TodoRow>
            rowKey="id"
            data={rows}
            columns={columns}
            loading={loading}
            emptyText="当前没有匹配到个人待办。"
            pagination={{ pageSize: 10, total: rows.length, showSizeChanger: false }}
          />
        </section>
      </div>
    </div>
  );
}

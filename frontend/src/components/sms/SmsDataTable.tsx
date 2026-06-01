import { Table } from "@douyinfe/semi-ui";

import type { SmsTableColumn, SmsTablePagination } from "./types";

export type SmsDataTableProps<T extends { id?: string | number }> = {
  rowKey: keyof T | ((record: T) => string);
  columns: SmsTableColumn<T>[];
  data: T[];
  loading?: boolean;
  emptyText?: string;
  selectedKey?: string;
  pagination?: SmsTablePagination;
  onRowSelect?: (record: T) => void;
};

export function SmsDataTable<T extends { id?: string | number }>({
  rowKey,
  columns,
  data,
  loading = false,
  emptyText = "当前没有匹配的数据。",
  selectedKey,
  pagination = false,
  onRowSelect,
}: SmsDataTableProps<T>) {
  const semiColumns = columns.map((column) => ({
    dataIndex: column.dataIndex ?? column.key,
    title: column.title,
    width: column.width,
    align: column.align,
    render: (_value: unknown, record: T, index: number) => column.render(record, index),
  }));

  const getKey = (record: T) => (typeof rowKey === "function" ? rowKey(record) : String(record[rowKey] ?? ""));
  const isInteractiveClick = (target: EventTarget | null) =>
    target instanceof HTMLElement &&
    Boolean(
      target.closest(
        "button,a,input,select,textarea,[role='button'],[role='link'],.semi-button,.semi-select,.semi-input-wrapper,.semi-checkbox,.semi-radio,.semi-switch",
      ),
    );

  return (
    <Table
      rowKey={(record) => getKey(record as T)}
      columns={semiColumns}
      dataSource={data}
      loading={loading}
      pagination={pagination}
      empty={emptyText}
      size="small"
      bordered
      onRow={(record) => ({
        onClick: (event) => {
          if (!onRowSelect || isInteractiveClick(event.target)) {
            return;
          }
          onRowSelect(record as T);
        },
        className: selectedKey && getKey(record as T) === selectedKey ? "bg-slate-50" : "",
      })}
    />
  );
}

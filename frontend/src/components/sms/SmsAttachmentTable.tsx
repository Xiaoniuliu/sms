import type { ReactNode } from "react";

import { SmsDataTable } from "./SmsDataTable";
import type { SmsTableColumn } from "./types";

type SmsAttachmentItem = {
  id: string;
  name: string;
  type?: string;
  uploadedAt?: string;
  uploadedBy?: string;
  uploadedByName?: string;
};

type SmsAttachmentTableProps = {
  data: SmsAttachmentItem[];
  loading?: boolean;
  actions?: (record: SmsAttachmentItem) => ReactNode;
};

export function SmsAttachmentTable({ data, loading = false, actions }: SmsAttachmentTableProps) {
  const columns: SmsTableColumn<SmsAttachmentItem>[] = [
    {
      key: "name",
      title: "附件名称",
      render: (record) => <span className="font-medium text-slate-900">{record.name}</span>,
    },
    {
      key: "type",
      title: "类型",
      width: 120,
      render: (record) => record.type || "-",
    },
    {
      key: "uploadedBy",
      title: "上传人",
      width: 140,
      render: (record) => record.uploadedByName || "-",
    },
    {
      key: "uploadedAt",
      title: "上传时间",
      width: 180,
      render: (record) => record.uploadedAt || "-",
    },
  ];

  if (actions) {
    columns.push({
      key: "actions",
      title: "操作",
      width: 120,
      align: "right",
      render: (record) => actions(record),
    });
  }

  return <SmsDataTable rowKey="id" columns={columns} data={data} loading={loading} emptyText="暂无附件。" />;
}

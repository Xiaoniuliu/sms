import type { ReactNode } from "react";

export type SmsOption = {
  label: string;
  value: string;
};

export type SmsTableColumn<T> = {
  key: string;
  dataIndex?: Extract<keyof T, string>;
  title: string;
  width?: number | string;
  align?: "left" | "center" | "right";
  render: (record: T, index: number) => ReactNode;
};

export type SmsTablePagination =
  | false
  | {
      currentPage?: number;
      pageSize?: number;
      total?: number;
      showSizeChanger?: boolean;
      pageSizeOpts?: number[];
      onPageChange?: (page: number) => void;
      onPageSizeChange?: (pageSize: number) => void;
    };

export type SmsFilterField =
  | {
      type: "search";
      key: string;
      label: string;
      value: string;
      placeholder?: string;
      onChange: (value: string) => void;
    }
  | {
      type: "select";
      key: string;
      label: string;
      value: string;
      options: SmsOption[];
      onChange: (value: string) => void;
    }
  | {
      type: "date";
      key: string;
      label: string;
      value: string;
      onChange: (value: string) => void;
    };

export type SmsToolbarAction = {
  key: string;
  label: string;
  testId?: string;
  disabled?: boolean;
  loading?: boolean;
  variant?: "primary" | "secondary" | "danger";
  onClick: () => void;
};

export type SmsDrawerAction = SmsToolbarAction;

export type SmsStatusTone = "default" | "processing" | "warning" | "success" | "danger";

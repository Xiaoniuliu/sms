import type { ReactNode } from "react";
import { DatePicker, Input, Select } from "@douyinfe/semi-ui";

import { cn } from "@/lib/utils";
import type { SmsFilterField } from "./types";

type SmsFilterBarProps = {
  fields: SmsFilterField[];
  actions?: ReactNode;
  className?: string;
};

export function SmsFilterBar({ fields, actions, className }: SmsFilterBarProps) {
  return (
    <div className={cn("flex flex-wrap items-end gap-3 border-b border-slate-200 bg-white px-4 py-3", className)}>
      {fields.map((field) => (
        <label key={field.key} className="grid min-w-[180px] gap-1 text-xs font-medium text-slate-500">
          <span>{field.label}</span>
          {field.type === "search" ? (
            <Input value={field.value} placeholder={field.placeholder} onChange={field.onChange} size="small" />
          ) : null}
          {field.type === "select" ? (
            <Select
              value={field.value}
              optionList={field.options}
              onChange={(value) => field.onChange(String(value ?? ""))}
              size="small"
              style={{ width: "100%" }}
            />
          ) : null}
          {field.type === "date" ? (
            <DatePicker
              value={field.value || undefined}
              type="date"
              onChange={(_, value) => field.onChange(String(value ?? ""))}
              size="small"
              style={{ width: "100%" }}
            />
          ) : null}
        </label>
      ))}
      {actions ? <div className="ml-auto flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}

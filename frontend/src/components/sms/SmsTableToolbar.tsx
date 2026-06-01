import type { ReactNode } from "react";
import { Button } from "@douyinfe/semi-ui";

import type { SmsToolbarAction } from "./types";

type SmsTableToolbarProps = {
  selectedCount?: number;
  primaryActions?: SmsToolbarAction[];
  secondaryActions?: SmsToolbarAction[];
  meta?: ReactNode;
};

function buttonType(action: SmsToolbarAction): "primary" | "tertiary" | "danger" {
  if (action.variant === "primary") return "primary";
  if (action.variant === "danger") return "danger";
  return "tertiary";
}

function buttonTheme(action: SmsToolbarAction): "solid" | "light" {
  return action.variant === "primary" || action.variant === "danger" ? "solid" : "light";
}

export function SmsTableToolbar({
  selectedCount = 0,
  primaryActions = [],
  secondaryActions = [],
  meta,
}: SmsTableToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
      <div className="text-sm text-slate-500">{selectedCount > 0 ? `已选择 ${selectedCount} 项` : meta ?? "未选择数据"}</div>
      <div className="flex items-center gap-2">
        {[...secondaryActions, ...primaryActions].map((action) => (
          <Button
            key={action.key}
            data-testid={action.testId}
            type={buttonType(action)}
            theme={buttonTheme(action)}
            disabled={action.disabled}
            loading={action.loading}
            onClick={action.onClick}
            size="small"
          >
            {action.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

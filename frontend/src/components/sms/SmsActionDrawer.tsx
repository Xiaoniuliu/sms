import type { ReactNode } from "react";
import { Button, SideSheet } from "@douyinfe/semi-ui";

import type { SmsDrawerAction } from "./types";

type SmsActionDrawerProps = {
  open: boolean;
  title: string;
  description?: string;
  width?: number;
  submitting?: boolean;
  disableClose?: boolean;
  onClose: () => void;
  children: ReactNode;
  actions?: SmsDrawerAction[];
};

function buttonTheme(action: SmsDrawerAction): "solid" | "light" {
  return action.variant === "primary" || action.variant === "danger" ? "solid" : "light";
}

function buttonType(action: SmsDrawerAction): "primary" | "danger" | "tertiary" {
  if (action.variant === "primary") return "primary";
  if (action.variant === "danger") return "danger";
  return "tertiary";
}

export function SmsActionDrawer({
  open,
  title,
  description,
  width = 520,
  submitting = false,
  disableClose = false,
  onClose,
  children,
  actions = [],
}: SmsActionDrawerProps) {
  const closeDisabled = submitting || disableClose;
  const handleClose = () => {
    if (!closeDisabled) {
      onClose();
    }
  };

  return (
    <SideSheet
      visible={open}
      title={title}
      width={width}
      onCancel={handleClose}
      closeOnEsc={!closeDisabled}
      maskClosable={!closeDisabled}
      className="sms-action-drawer"
      bodyStyle={{
        padding: 0,
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
      }}
      footer={
        actions.length > 0 ? (
          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:justify-end sm:px-6">
            {actions.map((action) => {
              const actionBusy = submitting || action.loading;
              return (
                <Button
                  key={action.key}
                  data-testid={action.testId ?? `sms-drawer-action-${action.key}`}
                  type={buttonType(action)}
                  theme={buttonTheme(action)}
                  disabled={action.disabled || actionBusy}
                  loading={action.loading || (submitting && action.variant === "primary")}
                  onClick={actionBusy ? undefined : action.onClick}
                  className="w-full sm:w-auto"
                >
                  {action.label}
                </Button>
              );
            })}
          </div>
        ) : null
      }
    >
      <div className="max-h-[calc(100dvh-7rem)] overflow-y-auto px-4 py-4 sm:max-h-none sm:px-6 sm:py-5">
        {description ? <p className="mb-4 text-sm leading-6 text-slate-500">{description}</p> : null}
        <div className="min-w-0 space-y-4">{children}</div>
      </div>
    </SideSheet>
  );
}

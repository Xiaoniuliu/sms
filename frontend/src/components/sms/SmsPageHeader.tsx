import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type SmsPageHeaderProps = {
  title: string;
  description?: string;
  breadcrumb?: ReactNode;
  actions?: ReactNode;
  className?: string;
};

export function SmsPageHeader({ title, description, breadcrumb, actions, className }: SmsPageHeaderProps) {
  return (
    <header
      className={cn(
        "flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4",
        className,
      )}
    >
      <div className="min-w-0 space-y-1">
        {breadcrumb ? <div className="text-xs text-slate-500">{breadcrumb}</div> : null}
        <h1 className="truncate text-xl font-semibold tracking-tight text-slate-950">{title}</h1>
        {description ? <p className="max-w-3xl text-sm leading-6 text-slate-500">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </header>
  );
}

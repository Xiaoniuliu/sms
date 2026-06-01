import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type SmsSectionProps = {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
};

export function SmsDetailSection({ title, description, children, className }: SmsSectionProps) {
  return (
    <section className={cn("border-b border-slate-200 py-5", className)}>
      <div className="mb-4">
        <h2 className="text-base font-semibold text-slate-950">{title}</h2>
        {description ? <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

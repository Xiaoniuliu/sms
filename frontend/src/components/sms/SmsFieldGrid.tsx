import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type SmsFieldGridProps = {
  children: ReactNode;
  className?: string;
};

export function SmsFieldGrid({ children, className }: SmsFieldGridProps) {
  return <div className={cn("grid gap-x-6 gap-y-4 md:grid-cols-2 xl:grid-cols-3", className)}>{children}</div>;
}

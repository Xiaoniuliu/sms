import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type SmsSubmitRailProps = {
  children: ReactNode;
  className?: string;
};

export function SmsSubmitRail({ children, className }: SmsSubmitRailProps) {
  return <aside className={cn("border-l border-slate-200 bg-white px-4 py-5", className)}>{children}</aside>;
}

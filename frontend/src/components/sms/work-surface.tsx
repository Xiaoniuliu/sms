import { cn } from "@/lib/utils";

export function WorkSection({
  className,
  children,
  ...props
}: React.ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "rounded-lg border border-slate-200 bg-white px-5 py-5",
        className,
      )}
      {...props}
    >
      {children}
    </section>
  );
}

export function WorkSectionIntro({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-3", className)}>
      <div className="space-y-1">
        <h3 className="text-base font-semibold tracking-tight text-slate-950">{title}</h3>
        {description ? <p className="text-sm leading-6 text-slate-500">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function WorkFieldGrid({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div className={cn("grid gap-3 sm:grid-cols-2", className)} {...props}>
      {children}
    </div>
  );
}

export function WorkRail({
  className,
  children,
  ...props
}: React.ComponentProps<"aside">) {
  return (
    <aside className={cn("space-y-4 xl:sticky xl:top-6", className)} {...props}>
      {children}
    </aside>
  );
}

export function WorkNotice({
  tone = "default",
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & { tone?: "default" | "danger" | "warning" | "success" }) {
  const toneClassName =
    tone === "danger"
      ? "border-destructive/20 bg-destructive/5 text-destructive"
      : tone === "warning"
        ? "border-warning/20 bg-warning/5 text-warning"
        : tone === "success"
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-slate-200 bg-slate-50 text-slate-600";

  return (
    <div className={cn("rounded-lg border px-4 py-3 text-sm", toneClassName, className)} {...props}>
      {children}
    </div>
  );
}

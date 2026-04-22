import { ChevronRight, LogOut, Menu, PanelLeft, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import logoSrc from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import { isViewEnabled, menuSections, sectionIconMap, viewMeta, type AppView, type SmsPermission } from "@/lib/sms-access";
import type { CurrentUser } from "@/lib/sms-types";
import { cn } from "@/lib/utils";

interface AppShellProps {
  activeView: AppView;
  onViewChange: (view: AppView) => void;
  children: React.ReactNode;
  permissions?: Set<SmsPermission>;
  currentUser?: CurrentUser | null;
  onLogout?: () => void;
}

export function AppShell({ activeView, onViewChange, children, permissions, currentUser, onLogout }: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const current = useMemo(() => viewMeta[activeView], [activeView]);

  const visibleMenuSections = useMemo(() => {
    const filteredByPermission =
      !permissions || permissions.size === 0
        ? menuSections
        : menuSections
            .map((section) => ({
              ...section,
              items: section.items.filter((item) => item.id !== "anonymous-report" && permissions.has(item.requiredPermission)),
            }))
            .filter((section) => section.items.length > 0);

    return filteredByPermission
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => item.id !== "anonymous-report" && item.implemented !== false && isViewEnabled(item.id)),
      }))
      .filter((section) => section.items.length > 0);
  }, [permissions]);

  const sectionIdByView = useMemo(() => {
    const mapping = new Map<AppView, string>();
    for (const section of visibleMenuSections) {
      for (const item of section.items) {
        mapping.set(item.id, section.id);
      }
    }
    return mapping;
  }, [visibleMenuSections]);

  const defaultExpandedSectionId = useMemo(
    () => sectionIdByView.get(activeView) ?? visibleMenuSections[0]?.id ?? null,
    [activeView, sectionIdByView, visibleMenuSections],
  );

  const [expandedSectionId, setExpandedSectionId] = useState<string | null>(defaultExpandedSectionId);

  useEffect(() => {
    if (!visibleMenuSections.some((section) => section.id === expandedSectionId)) {
      setExpandedSectionId(defaultExpandedSectionId);
    }
  }, [defaultExpandedSectionId, expandedSectionId, visibleMenuSections]);

  function handleNavigate(view: AppView) {
    const nextSectionId = sectionIdByView.get(view);
    if (nextSectionId) {
      setExpandedSectionId(nextSectionId);
    }
    onViewChange(view);
    setMobileSidebarOpen(false);
  }

  function toggleSection(sectionId: string) {
    setExpandedSectionId((currentSectionId) => (currentSectionId === sectionId ? null : sectionId));
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="border-b border-sidebar-border/80 px-4 py-5">
        <div className={cn("flex", sidebarOpen ? "items-start justify-between gap-3" : "flex-col items-center gap-4")}>
          <div className={cn("flex min-w-0 items-center gap-3", !sidebarOpen && "flex-col")}>
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[var(--sidebar-border)] bg-white shadow-[0_10px_24px_rgba(15,23,42,0.08)]">
              <img src={logoSrc} alt="Cargo Air SMS Logo" className="h-10 w-10 object-contain" />
            </div>
            {sidebarOpen ? (
              <div className="min-w-0">
                <div className="truncate text-lg font-bold tracking-[0.01em] text-[var(--primary-ink)]">货运航空 SMS</div>
                <div className="mt-1 text-sm text-slate-500">一期闭环正式版</div>
              </div>
            ) : null}
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="rounded-2xl border border-slate-200 bg-white/90 text-slate-500 shadow-sm hover:text-[var(--primary-ink)]"
            onClick={() => setSidebarOpen((value) => !value)}
          >
            <PanelLeft className="size-4" />
          </Button>
        </div>
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-5">
        {visibleMenuSections.map((section) => {
          const SectionIcon = section.icon;
          const isExpanded = expandedSectionId === section.id;
          const activeItem = section.items.find((item) => item.id === activeView) ?? null;
          const isSectionActive = activeItem !== null;

          return (
            <section key={section.id} className="space-y-2.5">
              <button
                type="button"
                onClick={() => toggleSection(section.id)}
                title={section.title}
                className={cn(
                  "flex w-full items-center rounded-2xl border transition",
                  sidebarOpen ? "gap-3 px-3.5 py-3" : "justify-center px-0 py-3",
                  isExpanded || isSectionActive
                    ? "border-[var(--primary-ink)]/15 bg-[var(--primary-soft)] text-[var(--primary-ink)]"
                    : "border-slate-200/80 bg-slate-50/85 text-slate-700 hover:border-slate-300 hover:bg-white",
                )}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white shadow-sm">
                  <SectionIcon className={cn("size-4", isExpanded || isSectionActive ? "text-[var(--primary-ink)]" : "text-slate-500")} />
                </div>

                {sidebarOpen ? (
                  <>
                    <div className="min-w-0 flex-1 text-left">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[15px] font-semibold leading-6">{section.title}</span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-500 shadow-sm">{section.items.length} 项</span>
                      </div>
                      {!isExpanded && activeItem ? (
                        <div className="mt-0.5 truncate text-sm text-slate-500">当前页：{activeItem.title}</div>
                      ) : (
                        <div className="mt-0.5 truncate text-sm text-slate-500">点击展开查看本组页面</div>
                      )}
                    </div>
                    <ChevronRight className={cn("size-4 shrink-0 transition-transform", isExpanded && "rotate-90")} />
                  </>
                ) : null}
              </button>

              {sidebarOpen ? (
                <div className={cn("grid transition-all duration-200 ease-out", isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                  <div className="overflow-hidden">
                    <div className="ml-5 border-l border-slate-200 pl-4 pt-1">
                      <div className="space-y-1.5">
                        {section.items.map((item) => {
                          const isActive = item.id === activeView;
                          const Icon = sectionIconMap[item.id];
                          return (
                            <button
                              key={item.id}
                              type="button"
                              title={item.title}
                              onClick={() => handleNavigate(item.id)}
                              className={cn(
                                "flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition",
                                isActive
                                  ? "border-[var(--primary-ink)] bg-[var(--primary-ink)] text-white shadow-[0_10px_30px_rgba(50,20,101,0.16)]"
                                  : "border-transparent bg-transparent text-slate-700 hover:border-slate-200 hover:bg-white/90 hover:text-[var(--primary-ink)]",
                              )}
                            >
                              <Icon className={cn("size-4 shrink-0", isActive ? "text-current" : "text-slate-400")} />
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-[15px] font-semibold leading-5">{item.title}</div>
                                <div className={cn("truncate pt-0.5 text-sm leading-5", isActive ? "text-slate-200" : "text-slate-500")}>{item.subtitle}</div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </section>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen text-foreground">
      <div className="flex min-h-screen">
        <aside
          className={cn(
            "hidden border-r border-sidebar-border/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,244,255,0.94))] backdrop-blur lg:flex lg:flex-col",
            sidebarOpen ? "lg:w-80" : "lg:w-24",
          )}
        >
          {sidebarContent}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-white/70 bg-white/78 backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 lg:px-8">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <span>系统导航</span>
                  <ChevronRight className="size-4" />
                  <span>{current.breadcrumb}</span>
                  <ChevronRight className="size-4" />
                  <span className="text-[var(--primary-ink)]">{current.title}</span>
                </div>
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight text-[var(--primary-ink)]">{current.title}</h1>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{current.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="hidden rounded-2xl border border-[var(--border)] bg-white/95 px-4 py-2 text-right shadow-sm md:block">
                  <div className="text-sm font-medium text-slate-900">{currentUser ? `${currentUser.displayName} / ${currentUser.orgName}` : "本地账号"}</div>
                  <div className="text-xs text-slate-500">一期流程中心 / 正式联调视图</div>
                </div>
                {onLogout ? (
                  <Button variant="outline" className="rounded-2xl border-[var(--border)] bg-white/90 text-slate-700 hover:bg-[var(--primary-soft)] hover:text-[var(--primary-ink)]" onClick={onLogout}>
                    <LogOut className="size-4" />
                    退出登录
                  </Button>
                ) : null}
                <Button variant="ghost" size="icon" className="rounded-2xl lg:hidden" onClick={() => setMobileSidebarOpen(true)}>
                  <Menu className="size-4" />
                </Button>
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 lg:px-8">{children}</main>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/70 bg-white/92 backdrop-blur lg:hidden">
        <div className="grid grid-cols-5">
          {visibleMenuSections.map((section) => {
            const Icon = section.icon;
            const firstItem = section.items[0];
            const isActive = section.items.some((item) => item.id === activeView);
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => handleNavigate(firstItem.id)}
                className={cn("flex flex-col items-center gap-1 py-3 text-xs transition", isActive ? "text-[var(--primary-ink)]" : "text-slate-500")}
              >
                <Icon className="size-4" />
                <span>{section.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {mobileSidebarOpen ? (
        <div className="fixed inset-0 z-40 bg-slate-950/26 backdrop-blur-[1px] lg:hidden">
          <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col border-r border-sidebar-border/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.99),rgba(248,244,255,0.95))]">
            <div className="flex items-center justify-end px-4 pt-4">
              <Button variant="ghost" size="icon" className="rounded-2xl" onClick={() => setMobileSidebarOpen(false)}>
                <X className="size-4" />
              </Button>
            </div>
            {sidebarContent}
          </div>
        </div>
      ) : null}
    </div>
  );
}

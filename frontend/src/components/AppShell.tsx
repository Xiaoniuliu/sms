import { ChevronRight, LogOut, Menu, PanelLeft, X } from "lucide-react";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import logoSrc from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import { isViewEnabled, menuSections, sectionIconMap, viewMeta, type AppMenuSection, type AppView, type SmsPermission } from "@/lib/sms-access";
import type { CurrentUser } from "@/lib/sms-types";
import { cn } from "@/lib/utils";

interface AppShellProps {
  activeView: AppView;
  onViewChange: (view: AppView) => void;
  children: React.ReactNode;
  permissions?: Set<SmsPermission>;
  permissionsReady?: boolean;
  mobileNavigationMode?: "loading" | "ready" | "unavailable";
  currentUser?: CurrentUser | null;
  onLogout?: () => void;
}

function resolveUnitName(currentUser?: CurrentUser | null) {
  if (!currentUser) {
    return "本地账号";
  }
  return currentUser.officeName || currentUser.departmentName || currentUser.companyName || currentUser.orgName || "未绑定单元";
}

function resolveAccountLabel(currentUser?: CurrentUser | null) {
  if (!currentUser) {
    return "本地账号";
  }
  return `${currentUser.username} / ${resolveUnitName(currentUser)}`;
}

interface SidebarSectionProps {
  section: AppMenuSection;
  sidebarOpen: boolean;
  isExpanded: boolean;
  isSectionActive: boolean;
  activeItemId: AppView | null;
  currentTitle: string;
  onNavigate: (view: AppView) => void;
  onToggle: (sectionId: string) => void;
}

const SidebarSection = memo(function SidebarSection({
  section,
  sidebarOpen,
  isExpanded,
  isSectionActive,
  activeItemId,
  currentTitle,
  onNavigate,
  onToggle,
}: SidebarSectionProps) {
  const SectionIcon = section.icon;
  const isStandaloneSection = section.id === "home";

  if (isStandaloneSection) {
    return (
      <section className="space-y-1">
        <button
          type="button"
          onClick={() => onNavigate("workbench")}
          title={section.title}
          className={cn(
            "flex w-full items-center rounded-md transition",
            sidebarOpen ? "gap-2.5 px-2.5 py-2" : "justify-center px-0 py-2",
            isSectionActive
              ? "bg-[var(--primary-soft)] text-[var(--primary-ink)]"
              : "text-slate-700 hover:bg-slate-50 hover:text-[var(--primary-ink)]",
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white">
            <SectionIcon className={cn("size-4", isSectionActive ? "text-[var(--primary-ink)]" : "text-slate-500")} />
          </div>

          {sidebarOpen ? (
            <div className="min-w-0 flex-1 text-left">
              <div className="truncate text-[15px] font-semibold leading-6">{section.title}</div>
              <div className="mt-0.5 truncate text-sm text-slate-500">首页内统一承载我的待办、我的报告和快捷入口</div>
            </div>
          ) : null}
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-1">
      <button
        type="button"
        onClick={() => onToggle(section.id)}
        title={section.title}
        className={cn(
          "flex w-full items-center rounded-md transition",
          sidebarOpen ? "gap-2.5 px-2.5 py-2" : "justify-center px-0 py-2",
          isSectionActive
            ? "bg-[var(--primary-soft)] text-[var(--primary-ink)]"
            : isExpanded
              ? "bg-slate-50 text-slate-800"
            : "text-slate-700 hover:bg-slate-50 hover:text-[var(--primary-ink)]",
        )}
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white">
          <SectionIcon className={cn("size-4", isSectionActive ? "text-[var(--primary-ink)]" : isExpanded ? "text-slate-600" : "text-slate-500")} />
        </div>

        {sidebarOpen ? (
          <>
            <div className="min-w-0 flex-1 text-left">
              <div className="flex items-center gap-2">
                <span className="truncate text-[15px] font-semibold leading-6">{section.title}</span>
                <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-xs font-medium text-slate-500">{section.items.length} 项</span>
              </div>
              {!isExpanded && currentTitle ? (
                <div className="mt-0.5 truncate text-sm text-slate-500">当前页面：{currentTitle}</div>
              ) : (
                <div className="mt-0.5 truncate text-sm text-slate-500">点击展开查看本组页面</div>
              )}
            </div>
            <ChevronRight className={cn("size-4 shrink-0 transition-transform", isExpanded && "rotate-90")} />
          </>
        ) : null}
      </button>

      {sidebarOpen ? (
        <div
          aria-hidden={!isExpanded}
          className={cn(
            "grid transition-all duration-200 ease-out",
            isExpanded ? "pointer-events-auto grid-rows-[1fr] opacity-100" : "pointer-events-none grid-rows-[0fr] opacity-0",
          )}
        >
          <div className="overflow-hidden">
            <div className="ml-4 border-l border-slate-200 pl-3 pt-1">
              <div className="space-y-1">
                {section.items.map((item) => {
                  const isActive = item.id === activeItemId;
                  const Icon = sectionIconMap[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={item.title}
                      onClick={() => onNavigate(item.id)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-left transition",
                        isActive
                          ? "border-[var(--primary-ink)] bg-[var(--primary-ink)] text-white"
                          : "border-transparent bg-transparent text-slate-700 hover:border-slate-200 hover:bg-slate-50 hover:text-[var(--primary-ink)]",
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
});

export function AppShell({
  activeView,
  onViewChange,
  children,
  permissions,
  permissionsReady = false,
  mobileNavigationMode = "unavailable",
  currentUser,
  onLogout,
}: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const mobileNavScrollRef = useRef<HTMLDivElement | null>(null);
  const current = useMemo(() => viewMeta[activeView], [activeView]);
  const homeAliasViews = useMemo<AppView[]>(() => ["workbench", "my-todos", "my-reports"], []);

  const visibleMenuSections = useMemo(() => {
    if (!permissionsReady || !permissions || permissions.size === 0) {
      return [];
    }

    const filteredByPermission = menuSections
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
  }, [permissions, permissionsReady]);

  const sectionIdByView = useMemo(() => {
    const mapping = new Map<AppView, string>();
    for (const section of visibleMenuSections) {
      for (const item of section.items) {
        mapping.set(item.id, section.id);
      }
    }
    return mapping;
  }, [visibleMenuSections]);

  const defaultExpandedSectionId = useMemo(() => {
    if (homeAliasViews.includes(activeView)) {
      return "home";
    }
    return sectionIdByView.get(activeView) ?? visibleMenuSections[0]?.id ?? null;
  }, [activeView, homeAliasViews, sectionIdByView, visibleMenuSections]);

  const [expandedSectionId, setExpandedSectionId] = useState<string | null>(defaultExpandedSectionId);
  const mobileMenuSections = useMemo(() => {
    if (mobileNavigationMode === "ready") {
      return visibleMenuSections;
    }
    if (mobileNavigationMode === "unavailable") {
      return [];
    }

    return menuSections
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => item.id !== "anonymous-report" && item.implemented !== false && isViewEnabled(item.id)),
      }))
      .filter((section) => section.items.length > 0);
  }, [mobileNavigationMode, visibleMenuSections]);
  const breadcrumbItems = useMemo(() => {
    const items = [current.breadcrumb, current.title].filter(Boolean);
    return items.filter((item, index) => items.indexOf(item) === index);
  }, [current.breadcrumb, current.title]);

  useEffect(() => {
    if (!visibleMenuSections.some((section) => section.id === expandedSectionId)) {
      setExpandedSectionId(defaultExpandedSectionId);
    }
  }, [defaultExpandedSectionId, expandedSectionId, visibleMenuSections]);

  useEffect(() => {
    if (mobileMenuSections.length === 0) {
      return;
    }

    const activeButton = mobileNavScrollRef.current?.querySelector<HTMLButtonElement>('[data-mobile-nav-active="true"]');
    activeButton?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
  }, [activeView, mobileMenuSections]);

  const handleNavigate = useCallback((view: AppView) => {
    const nextSectionId = sectionIdByView.get(view) ?? (homeAliasViews.includes(view) ? "home" : null);
    if (nextSectionId) {
      setExpandedSectionId(nextSectionId);
    }
    onViewChange(view);
    setMobileSidebarOpen(false);
  }, [homeAliasViews, onViewChange, sectionIdByView]);

  const toggleSection = useCallback((sectionId: string) => {
    setExpandedSectionId((currentSectionId) => (currentSectionId === sectionId ? null : sectionId));
  }, []);

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="border-b border-sidebar-border/80 px-3 py-3">
        <div className={cn("flex", sidebarOpen ? "items-start justify-between gap-3" : "flex-col items-center gap-4")}>
          <div className={cn("flex min-w-0 items-center gap-3", !sidebarOpen && "flex-col")}>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[var(--sidebar-border)] bg-white">
              <img src={logoSrc} alt="Cargo Air SMS Logo" className="h-10 w-10 object-contain" />
            </div>
            {sidebarOpen ? (
              <div className="min-w-0">
                <div className="truncate text-lg font-bold tracking-[0.01em] text-[var(--primary-ink)]">货运航空 SMS</div>
                <div className="mt-0.5 text-sm text-slate-500">一期正式版 / 二期 Gate 建设中</div>
              </div>
            ) : null}
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="rounded-md border border-slate-200 bg-white/90 text-slate-500 hover:text-[var(--primary-ink)]"
            onClick={() => setSidebarOpen((value) => !value)}
          >
            <PanelLeft className="size-4" />
          </Button>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
        {visibleMenuSections.map((section) => {
          const isExpanded = expandedSectionId === section.id;
          const matchedItem = section.items.find((item) => item.id === activeView) ?? null;
          const activeItemId = matchedItem?.id ?? (section.id === "home" && homeAliasViews.includes(activeView) ? "workbench" : null);
          const isSectionActive = activeItemId !== null;
          const currentTitle = matchedItem?.title ?? (section.id === "home" && activeItemId === "workbench" ? current.title : "");
          return (
            <SidebarSection
              key={section.id}
              section={section}
              sidebarOpen={sidebarOpen}
              isExpanded={isExpanded}
              isSectionActive={isSectionActive}
              activeItemId={activeItemId}
              currentTitle={currentTitle}
              onNavigate={handleNavigate}
              onToggle={toggleSection}
            />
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
            "hidden border-r border-sidebar-border/80 bg-white lg:flex lg:flex-col",
            sidebarOpen ? "lg:w-72" : "lg:w-20",
          )}
        >
          {sidebarContent}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 lg:px-8">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <span>系统导航</span>
                  {breadcrumbItems.map((item, index) => (
                    <div key={`${item}-${index}`} className="flex items-center gap-2">
                      <ChevronRight className="size-4" />
                      <span className={index === breadcrumbItems.length - 1 ? "text-[var(--primary-ink)]" : ""}>{item}</span>
                    </div>
                  ))}
                </div>
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight text-[var(--primary-ink)]">{current.title}</h1>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{current.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="hidden rounded-md border border-[var(--border)] bg-white/95 px-4 py-2 text-right md:block">
                  <div className="text-sm font-medium text-slate-900">{resolveAccountLabel(currentUser)}</div>
                  <div className="text-xs text-slate-500">一期稳定运行 / 二期 Gate 持续迭代</div>
                </div>
                {onLogout ? (
                  <Button
                    variant="outline"
                    className="rounded-md border-[var(--border)] bg-white/90 text-slate-700 hover:bg-[var(--primary-soft)] hover:text-[var(--primary-ink)]"
                    onClick={onLogout}
                  >
                    <LogOut className="size-4" />
                    退出登录
                  </Button>
                ) : null}
                <Button variant="ghost" size="icon" className="rounded-md lg:hidden" onClick={() => setMobileSidebarOpen(true)}>
                  <Menu className="size-4" />
                </Button>
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 lg:px-8">{children}</main>
        </div>
      </div>

      {mobileMenuSections.length > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/70 bg-white/92 backdrop-blur lg:hidden">
          <div ref={mobileNavScrollRef} className="overflow-x-auto px-2 pb-[max(env(safe-area-inset-bottom),0.25rem)]">
            <div className="flex min-w-max items-stretch gap-1.5">
              {mobileMenuSections.map((section) => {
                const Icon = section.icon;
                const firstItem = section.items[0];
                const activeItem = section.items.find((item) => item.id === activeView) ?? null;
                const isActive = section.items.some((item) => item.id === activeView) || (section.id === "home" && homeAliasViews.includes(activeView));
                const activeChildTitle = activeItem?.title ?? (section.id === "home" && homeAliasViews.includes(activeView) ? current.title : null);

                function handleMobileSectionClick() {
                  if (mobileNavigationMode !== "ready") {
                    return;
                  }
                  if (isActive && section.items.length > 1) {
                    setExpandedSectionId(section.id);
                    setMobileSidebarOpen(true);
                    return;
                  }
                  handleNavigate(firstItem.id);
                }

                return (
                  <button
                    key={section.id}
                    type="button"
                    disabled={mobileNavigationMode !== "ready"}
                    data-mobile-nav-active={isActive ? "true" : "false"}
                    onClick={handleMobileSectionClick}
                    className={cn(
                      "flex min-w-[5.25rem] shrink-0 flex-col items-center gap-1 rounded-md px-3 py-3 text-xs transition",
                      isActive ? "bg-[var(--primary-soft)] text-[var(--primary-ink)]" : "text-slate-500 hover:bg-slate-100/90",
                      mobileNavigationMode !== "ready" && "cursor-default opacity-50 hover:bg-transparent",
                    )}
                  >
                    <Icon className="size-4" />
                    <span className="whitespace-nowrap">{section.title}</span>
                    {activeChildTitle ? <span className="max-w-[4.5rem] truncate text-[10px] leading-4">{activeChildTitle}</span> : null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {mobileSidebarOpen ? (
        <div className="fixed inset-0 z-40 bg-slate-950/26 backdrop-blur-[1px] lg:hidden">
          <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col border-r border-sidebar-border/80 bg-white">
            <div className="flex items-center justify-end px-4 pt-4">
              <Button variant="ghost" size="icon" className="rounded-md" onClick={() => setMobileSidebarOpen(false)}>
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

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { AppShell } from "@/components/AppShell";
import { clearStoredAuthSession, getStoredAuthSession } from "@/lib/auth-storage";
import { canAccessView, isViewEnabled, menuSections, type AppView, type SmsPermission } from "@/lib/sms-access";
import { smsApi, ApiRequestError } from "@/lib/sms-api";
import { getViewPath, resolveViewFromPathname } from "@/lib/sms-routes";
import type { CurrentUser } from "@/lib/sms-types";
import { DashboardPage } from "@/pages/DashboardPage";
import { DingTalkSyncPage } from "@/pages/DingTalkSyncPage";
import { FlowShowcasePage } from "@/pages/FlowShowcasePage";
import { LoginPage } from "@/pages/LoginPage";
import { MyReportsPage } from "@/pages/MyReportsPage";
import { MyTodosPage } from "@/pages/MyTodosPage";
import { CompanyStructurePage } from "@/pages/CompanyStructurePage";
import { AuditExecutionsPage } from "@/pages/AuditExecutionsPage";
import { AuditPlansPage } from "@/pages/AuditPlansPage";
import { AuditRechecksPage } from "@/pages/AuditRechecksPage";
import { AuditTemplatesPage } from "@/pages/AuditTemplatesPage";
import { RiskActionsPage } from "@/pages/RiskActionsPage";
import { RiskHazardsPage } from "@/pages/RiskHazardsPage";
import { RiskRegisterPage } from "@/pages/RiskRegisterPage";
import { RiskReviewsPage } from "@/pages/RiskReviewsPage";
import { EventRegisterPage } from "@/pages/EventRegisterPage";
import { EventInvestigationsPage } from "@/pages/EventInvestigationsPage";
import { FeedbacksPage } from "@/pages/FeedbacksPage";
import { DictionaryConfigPage, NumberRulesPage, RolePermissionsPage } from "@/pages/FoundationConfigPages";
import { ReportsPage } from "@/pages/ReportsPage";
import { ReportSubmissionPage } from "@/pages/ReportSubmissionPage";
import { RectificationsPage } from "@/pages/RectificationsPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { UserManagementPage } from "@/pages/UserManagementPage";

function AuthenticatedApp() {
  const location = useLocation();
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  const currentUserRef = useRef<CurrentUser | null>(null);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [currentUserError, setCurrentUserError] = useState("");
  const [sessionUsername, setSessionUsername] = useState(() => getStoredAuthSession()?.username || "");
  const [authState, setAuthState] = useState<"loading" | "ready" | "error">(() => (getStoredAuthSession()?.username ? "loading" : "ready"));
  const [authReloadVersion, setAuthReloadVersion] = useState(0);

  const activeView = useMemo<AppView>(() => resolveViewFromPathname(location.pathname) ?? "workbench", [location.pathname]);
  const permissions = useMemo(() => new Set((currentUser?.permissions ?? []) as SmsPermission[]), [currentUser]);
  const hasResolvedCurrentUser = authState === "ready" && currentUser !== null;
  const hasUsablePermissions = hasResolvedCurrentUser && permissions.size > 0;
  const isBlockingAuthLoad = authState === "loading" && currentUser === null;
  const mobileNavigationMode: "loading" | "ready" | "unavailable" = isBlockingAuthLoad ? "loading" : hasUsablePermissions ? "ready" : "unavailable";
  const handleShellViewChange = useCallback((view: AppView) => navigate(getViewPath(view)), [navigate]);
  const fallbackView = useMemo<AppView>(() => {
    if (canAccessView(permissions, "workbench")) {
      return "workbench";
    }

    return (
      menuSections
        .flatMap((section) => section.items)
        .find((item) => item.implemented !== false && isViewEnabled(item.id) && canAccessView(permissions, item.id))?.id ?? "workbench"
    );
  }, [permissions]);
  const fallbackPath = getViewPath(fallbackView);
  const renderProtectedView = useCallback(
    (view: AppView, element: JSX.Element) => (canAccessView(permissions, view) ? element : <Navigate to={fallbackPath} replace />),
    [fallbackPath, permissions],
  );

  useEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  useEffect(() => {
    if (!sessionUsername) {
      setCurrentUser(null);
      setAuthState("ready");
      return;
    }

    let cancelled = false;
    if (currentUserRef.current === null) {
      setAuthState("loading");
    }
    smsApi
      .getCurrentUser()
      .then((user) => {
        if (!cancelled) {
          setCurrentUser(user);
          setCurrentUserError("");
          setAuthState("ready");
        }
      })
      .catch((error: Error) => {
        if (cancelled) {
          return;
        }
        if (error instanceof ApiRequestError && error.status === 401) {
          clearStoredAuthSession();
          setSessionUsername("");
          setCurrentUser(null);
          setCurrentUserError("");
          setAuthState("ready");
          navigateRef.current("/login", { replace: true });
          return;
        }
        setCurrentUser(null);
        setCurrentUserError(error.message);
        setAuthState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [authReloadVersion, sessionUsername]);

  useEffect(() => {
    if (!sessionUsername) {
      navigate("/login", { replace: true });
      return;
    }
    if (!hasUsablePermissions) {
      return;
    }
    if (canAccessView(permissions, activeView)) {
      return;
    }

    navigate(fallbackPath, { replace: true });
  }, [activeView, fallbackPath, hasUsablePermissions, navigate, permissions, sessionUsername]);

  function handleLoggedIn(username: string) {
    setSessionUsername(username);
    setCurrentUserError("");
    setAuthState("loading");
    navigate(getViewPath("workbench"), { replace: true });
  }

  function handleLogout() {
    clearStoredAuthSession();
    setSessionUsername("");
    setCurrentUser(null);
    setCurrentUserError("");
    setAuthState("ready");
    navigate("/login", { replace: true });
  }

  function handleReloadPermissions() {
    setCurrentUserError("");
    setAuthReloadVersion((value) => value + 1);
  }

  if (!sessionUsername) {
    return <LoginPage onLoggedIn={handleLoggedIn} />;
  }

  const shellContent =
    isBlockingAuthLoad ? (
      <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_10px_24px_rgba(15,23,42,0.04)]">
        <div className="text-base font-medium text-slate-900">正在校验当前账号权限</div>
        <p className="mt-2 text-sm leading-6 text-slate-500">系统正在同步当前用户、角色和可访问页面，稍后会自动进入可用工作区。</p>
      </div>
    ) : authState === "error" ? (
      <div className="rounded-[2rem] border border-amber-200 bg-amber-50 p-6 shadow-[0_10px_24px_rgba(15,23,42,0.04)]">
        <div className="text-base font-medium text-amber-900">当前账号权限加载失败</div>
        <p className="mt-2 text-sm leading-6 text-amber-800">{currentUserError || "暂时无法读取当前账号的权限信息，请稍后重试。"}</p>
        <div className="mt-4">
          <button
            type="button"
            className="rounded-2xl border border-amber-300 bg-white px-4 py-2 text-sm font-medium text-amber-900 transition hover:bg-amber-100"
            onClick={handleReloadPermissions}
          >
            重新加载
          </button>
        </div>
      </div>
    ) : hasResolvedCurrentUser && permissions.size === 0 ? (
      <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_10px_24px_rgba(15,23,42,0.04)]">
        <div className="text-base font-medium text-slate-900">当前账号尚未分配可访问页面</div>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          系统已经识别到当前登录账号，但还没有为它下发任何前端可访问权限。请联系管理员分配角色后重新登录，或先切换到可用演示账号。
        </p>
        <div className="mt-4">
          <button
            type="button"
            className="rounded-2xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 transition hover:bg-slate-100"
            onClick={handleLogout}
          >
            返回登录页
          </button>
        </div>
      </div>
    ) : (
      !canAccessView(permissions, activeView) ? (
        <Navigate to={fallbackPath} replace />
      ) : (
        <Routes>
          <Route path="/" element={<Navigate to={fallbackPath} replace />} />
          <Route
            path={getViewPath("workbench")}
            element={<DashboardPage activeView="workbench" onSectionChange={handleShellViewChange} currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />}
          />
          <Route
            path={getViewPath("my-todos")}
            element={renderProtectedView(
              "my-todos",
              <MyTodosPage currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />,
            )}
          />
          <Route
            path={getViewPath("my-reports")}
            element={renderProtectedView(
              "my-reports",
              <MyReportsPage currentUser={currentUser} currentUserError={currentUserError} />,
            )}
          />
          <Route path={getViewPath("voluntary-report")} element={<ReportSubmissionPage variant="VOLUNTARY" currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />} />
          <Route path={getViewPath("mandatory-report")} element={<ReportSubmissionPage variant="MANDATORY" currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />} />
          <Route path={getViewPath("anonymous-report")} element={<ReportSubmissionPage variant="ANONYMOUS" currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />} />
          <Route
            path={getViewPath("report-center")}
            element={renderProtectedView("report-center", <ReportsPage currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />)}
          />
          <Route
            path={getViewPath("rectification-tasks")}
            element={renderProtectedView("rectification-tasks", <RectificationsPage mode="rectification" currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />)}
          />
          <Route
            path={getViewPath("department-workbench")}
            element={renderProtectedView("department-workbench", <RectificationsPage mode="department" currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />)}
          />
          <Route
            path={getViewPath("safety-verification")}
            element={renderProtectedView("safety-verification", <RectificationsPage mode="verification" currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />)}
          />
          <Route path={getViewPath("risk-hazards")} element={<RiskHazardsPage permissions={permissions} />} />
          <Route path={getViewPath("risk-register")} element={<RiskRegisterPage currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />} />
          <Route path={getViewPath("risk-actions")} element={<RiskActionsPage currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />} />
          <Route path={getViewPath("risk-reviews")} element={<RiskReviewsPage currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />} />
          <Route path={getViewPath("audit-plans")} element={<AuditPlansPage currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />} />
          <Route path={getViewPath("audit-templates")} element={<AuditTemplatesPage currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />} />
          <Route path={getViewPath("audit-executions")} element={<AuditExecutionsPage currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />} />
          <Route path={getViewPath("audit-rechecks")} element={<AuditRechecksPage currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />} />
          <Route path={getViewPath("event-register")} element={<EventRegisterPage currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />} />
          <Route path={getViewPath("event-investigations")} element={<EventInvestigationsPage currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />} />
          <Route path={getViewPath("feedbacks")} element={<FeedbacksPage currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />} />
          <Route path={getViewPath("organizations")} element={<CompanyStructurePage permissions={permissions} />} />
          <Route path={getViewPath("users")} element={<UserManagementPage permissions={permissions} />} />
          <Route path={getViewPath("roles")} element={<RolePermissionsPage permissions={permissions} />} />
          <Route path={getViewPath("dictionaries")} element={<DictionaryConfigPage permissions={permissions} />} />
          <Route path={getViewPath("number-rules")} element={<NumberRulesPage permissions={permissions} />} />
          <Route path={getViewPath("dingtalk-sync")} element={<DingTalkSyncPage permissions={permissions} />} />
          <Route path={getViewPath("operation-logs")} element={<SettingsPage view="operation-logs" permissions={permissions} />} />
          <Route path={getViewPath("message-templates")} element={<SettingsPage view="message-templates" permissions={permissions} />} />
          <Route path={getViewPath("flow-showcase")} element={<FlowShowcasePage />} />
          <Route path="*" element={<Navigate to={fallbackPath} replace />} />
        </Routes>
      )
    );

  return (
    <AppShell
      activeView={activeView}
      onViewChange={handleShellViewChange}
      permissions={permissions}
      permissionsReady={hasUsablePermissions}
      mobileNavigationMode={mobileNavigationMode}
      currentUser={currentUser}
      onLogout={handleLogout}
    >
      {shellContent}
    </AppShell>
  );
}

function AnonymousRoute() {
  return <ReportSubmissionPage variant="ANONYMOUS" currentUser={null} currentUserError="" permissions={new Set<SmsPermission>()} publicMode />;
}

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/public/anonymous-report" element={<AnonymousRoute />} />
        <Route path="/*" element={<AuthenticatedApp />} />
      </Routes>
    </HashRouter>
  );
}

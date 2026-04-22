import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { clearStoredAuthSession, getStoredAuthSession } from "@/lib/auth-storage";
import { canAccessView, isViewEnabled, menuSections, SMS_PERMISSIONS, viewMeta, type AppView, type SmsPermission } from "@/lib/sms-access";
import { ApiRequestError, smsApi } from "@/lib/sms-api";
import type { CurrentUser } from "@/lib/sms-types";
import { DashboardPage } from "@/pages/DashboardPage";
import { FlowShowcasePage } from "@/pages/FlowShowcasePage";
import { LoginPage } from "@/pages/LoginPage";
import { MyReportsPage } from "@/pages/MyReportsPage";
import { MyTodosPage } from "@/pages/MyTodosPage";
import { ReportsPage } from "@/pages/ReportsPage";
import { ReportSubmissionPage } from "@/pages/ReportSubmissionPage";
import { RectificationsPage } from "@/pages/RectificationsPage";
import { SettingsPage } from "@/pages/SettingsPage";

const PUBLIC_ANONYMOUS_HASH = "#/public/anonymous-report";

function parseHashView(hash: string): AppView | null {
  const normalized = hash.replace(/^#\//, "");
  if (!normalized) {
    return null;
  }
  if (Object.prototype.hasOwnProperty.call(viewMeta, normalized)) {
    const candidate = normalized as AppView;
    return isViewEnabled(candidate) ? candidate : null;
  }
  return null;
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>(() => parseHashView(window.location.hash) ?? "workbench");
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [currentUserError, setCurrentUserError] = useState("");
  const [sessionUsername, setSessionUsername] = useState(() => getStoredAuthSession()?.username || "");
  const [publicAnonymousMode, setPublicAnonymousMode] = useState(() => window.location.hash === PUBLIC_ANONYMOUS_HASH);
  const permissions = new Set((currentUser?.permissions ?? []) as SmsPermission[]);

  useEffect(() => {
    const applyHashState = () => {
      const isPublic = window.location.hash === PUBLIC_ANONYMOUS_HASH;
      setPublicAnonymousMode(isPublic);
      if (isPublic) {
        return;
      }
      const nextView = parseHashView(window.location.hash);
      if (nextView) {
        setActiveView(nextView);
      }
    };

    applyHashState();
    window.addEventListener("hashchange", applyHashState);
    return () => window.removeEventListener("hashchange", applyHashState);
  }, []);

  useEffect(() => {
    if (publicAnonymousMode || !sessionUsername) {
      return;
    }
    if (window.location.hash !== `#/${activeView}`) {
      window.location.hash = `#/${activeView}`;
    }
  }, [activeView, publicAnonymousMode, sessionUsername]);

  useEffect(() => {
    if (publicAnonymousMode || !sessionUsername) {
      setCurrentUser(null);
      return;
    }

    let cancelled = false;

    smsApi
      .getCurrentUser()
      .then((user) => {
        if (!cancelled) {
          setCurrentUser(user);
          setCurrentUserError("");
        }
      })
      .catch((error: Error) => {
        if (!cancelled) {
          if (error instanceof ApiRequestError && error.status === 401) {
            clearStoredAuthSession();
            setSessionUsername("");
            setCurrentUser(null);
            setCurrentUserError("");
            return;
          }
          setCurrentUser(null);
          setCurrentUserError(error.message);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [publicAnonymousMode, sessionUsername]);

  useEffect(() => {
    if (publicAnonymousMode || !currentUser || permissions.size === 0) {
      return;
    }

    if (canAccessView(permissions, activeView)) {
      return;
    }

    const firstAccessibleView = menuSections
      .flatMap((section) => section.items)
      .find((item) => item.implemented !== false && isViewEnabled(item.id) && permissions.has(item.requiredPermission))?.id;
    if (permissions.has(SMS_PERMISSIONS.workbenchView)) {
      setActiveView("workbench");
      return;
    }
    if (firstAccessibleView) {
      setActiveView(firstAccessibleView);
    }
  }, [activeView, currentUser, permissions, publicAnonymousMode]);

  function handleLoggedIn(username: string) {
    setSessionUsername(username);
    setCurrentUserError("");
    window.location.hash = "#/workbench";
  }

  function handleLogout() {
    clearStoredAuthSession();
    setSessionUsername("");
    setCurrentUser(null);
    setCurrentUserError("");
    window.location.hash = "";
  }

  if (publicAnonymousMode) {
    return <ReportSubmissionPage variant="ANONYMOUS" currentUser={null} currentUserError="" publicMode />;
  }

  if (!sessionUsername) {
    return <LoginPage onLoggedIn={handleLoggedIn} />;
  }

  return (
    <AppShell activeView={activeView} onViewChange={setActiveView} permissions={permissions} currentUser={currentUser} onLogout={handleLogout}>
      {activeView === "workbench" ? <DashboardPage currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} /> : null}
      {activeView === "my-todos" ? <MyTodosPage currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} /> : null}
      {activeView === "my-reports" ? <MyReportsPage currentUser={currentUser} currentUserError={currentUserError} /> : null}
      {activeView === "voluntary-report" ? <ReportSubmissionPage variant="VOLUNTARY" currentUser={currentUser} currentUserError={currentUserError} /> : null}
      {activeView === "mandatory-report" ? <ReportSubmissionPage variant="MANDATORY" currentUser={currentUser} currentUserError={currentUserError} /> : null}
      {activeView === "anonymous-report" ? <ReportSubmissionPage variant="ANONYMOUS" currentUser={currentUser} currentUserError={currentUserError} /> : null}
      {activeView === "report-center" ? <ReportsPage currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} /> : null}
      {activeView === "rectification-tasks" ? <RectificationsPage mode="rectification" currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} /> : null}
      {activeView === "department-workbench" ? <RectificationsPage mode="department" currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} /> : null}
      {activeView === "safety-verification" ? <RectificationsPage mode="verification" currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} /> : null}
      {activeView === "organizations" ? <SettingsPage view="organizations" /> : null}
      {activeView === "users" ? <SettingsPage view="users" /> : null}
      {activeView === "roles" ? <SettingsPage view="roles" /> : null}
      {activeView === "dictionaries" ? <SettingsPage view="dictionaries" /> : null}
      {activeView === "number-rules" ? <SettingsPage view="number-rules" /> : null}
      {activeView === "operation-logs" ? <SettingsPage view="operation-logs" /> : null}
      {activeView === "message-templates" ? <SettingsPage view="message-templates" /> : null}
      {activeView === "flow-showcase" ? <FlowShowcasePage /> : null}
    </AppShell>
  );
}

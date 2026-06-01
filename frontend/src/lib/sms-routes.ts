import type { AppView } from "@/lib/sms-access";

export const viewRouteMap: Record<AppView, string> = {
  workbench: "/workbench",
  "my-todos": "/my-todos",
  "my-reports": "/my-reports",
  "voluntary-report": "/reports/voluntary",
  "mandatory-report": "/reports/mandatory",
  "anonymous-report": "/reports/anonymous",
  "report-center": "/reports/center",
  "rectification-tasks": "/rectification/tasks",
  "department-workbench": "/rectification/department",
  "safety-verification": "/rectification/verification",
  "risk-hazards": "/risk/hazards",
  "risk-register": "/risk/register",
  "risk-actions": "/risk/actions",
  "risk-reviews": "/risk/reviews",
  "audit-plans": "/audit/plans",
  "audit-templates": "/audit/templates",
  "audit-executions": "/audit/executions",
  "audit-rechecks": "/audit/rechecks",
  "event-register": "/events/register",
  "event-investigations": "/events/investigations",
  feedbacks: "/events/feedbacks",
  organizations: "/foundation/company-structure",
  users: "/foundation/users",
  roles: "/foundation/roles",
  dictionaries: "/foundation/dictionaries",
  "number-rules": "/foundation/number-rules",
  "dingtalk-sync": "/foundation/dingtalk-sync",
  "operation-logs": "/system/operation-logs",
  "message-templates": "/system/message-templates",
  "flow-showcase": "/system/flow-showcase",
};

const pathViewEntries = Object.entries(viewRouteMap) as Array<[AppView, string]>;

export function resolveViewFromPathname(pathname: string): AppView | null {
  const normalized = pathname === "/" ? "/workbench" : pathname.replace(/\/+$/, "") || "/";
  const matched = pathViewEntries.find(([, path]) => path === normalized);
  return matched?.[0] ?? null;
}

export function getViewPath(view: AppView) {
  return viewRouteMap[view];
}

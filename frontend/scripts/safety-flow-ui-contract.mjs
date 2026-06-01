import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function assertIncludes(source, needle, label) {
  if (!source.includes(needle)) {
    throw new Error(`${label}: missing ${needle}`);
  }
}

function assertNotIncludes(source, needle, label) {
  if (source.includes(needle)) {
    throw new Error(`${label}: unexpected ${needle}`);
  }
}

const reportsPage = read("src/pages/ReportsPage.tsx");
const rectificationsPage = read("src/pages/RectificationsPage.tsx");
const smsApi = read("src/lib/sms-api.ts");
const smsTypes = read("src/lib/sms-types.ts");

assertIncludes(reportsPage, 'drawerMode, setDrawerMode', "report center drawer mode");
assertIncludes(reportsPage, 'data-testid="reports-view-button"', "report center view action");
assertIncludes(reportsPage, 'data-testid="reports-handle-button"', "report center handle action");
assertIncludes(reportsPage, "setSelectedReportNo(report.reportNo)", "report row selection");
assertNotIncludes(reportsPage, "onRowSelect={(report) => openReport(report.reportNo)}", "report row must not open drawer");
assertIncludes(reportsPage, "startMandatoryReport", "report review downstream split");
assertIncludes(reportsPage, "startRiskAssessment", "report review downstream split");
assertIncludes(reportsPage, "startEventInvestigation", "report review downstream split");
assertIncludes(reportsPage, "completeMandatoryReportForm", "mandatory form completion action");

assertIncludes(smsApi, "completeMandatoryReportForm", "mandatory form API");
assertIncludes(smsTypes, "MANDATORY_FORM_PENDING", "mandatory pending status type");

assertIncludes(rectificationsPage, 'drawerMode === "detail"', "rectification detail drawer");
assertIncludes(rectificationsPage, 'drawerMode === "action"', "rectification action drawer");
assertIncludes(rectificationsPage, 'data-testid="rectification-view-button"', "rectification view action");
assertIncludes(rectificationsPage, 'data-testid="rectification-handle-button"', "rectification handle action");
assertIncludes(rectificationsPage, "accepted: false", "rectification non-system responsibility return");
assertIncludes(rectificationsPage, "assignRectificationSafetyAuditor", "safety contact assignment action");
assertIncludes(rectificationsPage, "approveRectificationSystemOwnerClose", "system owner close action");

console.log("safety flow UI contract passed");

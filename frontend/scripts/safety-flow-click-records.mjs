import fs from "node:fs";
import path from "node:path";

const frontendRoot = path.resolve(import.meta.dirname, "..");
const repoRoot = path.resolve(frontendRoot, "..");
const targetRoot = path.join(repoRoot, "target");

function fail(message) {
  throw new Error(message);
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function findLatestRunDir() {
  if (!fs.existsSync(targetRoot)) {
    fail(`target directory not found: ${targetRoot}`);
  }
  const candidates = fs
    .readdirSync(targetRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.startsWith("playwright-safety-flow-click-"))
    .map((entry) => {
      const fullPath = path.join(targetRoot, entry.name);
      return { fullPath, mtimeMs: fs.statSync(fullPath).mtimeMs };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs);
  if (candidates.length === 0) {
    fail("no playwright-safety-flow-click-* directory found under target");
  }
  return candidates[0].fullPath;
}

const runDir = process.argv[2] ? path.resolve(process.argv[2]) : findLatestRunDir();
const summaryPath = path.join(runDir, "summary.json");

if (!fs.existsSync(summaryPath)) {
  fail(`summary.json not found: ${summaryPath}`);
}

const summary = readJson(summaryPath);
const records = Array.isArray(summary.records) ? summary.records : [];
const uiChecks = Array.isArray(summary.uiChecks) ? summary.uiChecks : [];
const uiSubmissions = Array.isArray(summary.uiSubmissions) ? summary.uiSubmissions : [];
const apiResponses = Array.isArray(summary.apiResponses) ? summary.apiResponses : [];
const browserErrors = Array.isArray(summary.browserErrors) ? summary.browserErrors : [];

function requireRecord(role, account, matcher) {
  const found = records.find((record) => {
    const roleMatches = record.role === role && record.account === account;
    return roleMatches && (!matcher || matcher(record));
  });
  if (!found) {
    fail(`missing acceptance record for ${role} / ${account}`);
  }
  return found;
}

function requireStatus(status) {
  if (!records.some((record) => record.nextStatus === status)) {
    fail(`missing nextStatus evidence: ${status}`);
  }
}

function requireSample(key) {
  if (!summary.samples?.[key]) {
    fail(`missing sample business number: ${key}`);
  }
}

function requireFile(pattern, label) {
  const found = fs.readdirSync(runDir).some((name) => pattern.test(name) && fs.statSync(path.join(runDir, name)).size > 0);
  if (!found) {
    fail(`missing ${label} in ${runDir}`);
  }
}

const expectedRoles = [
  ["报告提交人", "cargo.supervisor"],
  ["信息管理员", "sms.admin"],
  ["系统接口人", "cargo.contact"],
  ["普通责任人", "cargo.supervisor"],
  ["处室负责人", "cargo.officelead"],
  ["安全处室负责人", "safety.officelead"],
  ["系统负责人", "cargo.manager"],
  ["安全系统接口人", "safety.contact"],
  ["安全审计员", "safety.auditor"],
];

for (const [role, account] of expectedRoles) {
  requireRecord(role, account);
}

requireRecord("信息管理员", "sms.admin", (record) => record.action === "invalid" && record.nextStatus === "VOIDED");
requireRecord("信息管理员", "sms.admin", (record) => record.action === "mandatory" && Boolean(record.linkedNo));
requireRecord("信息管理员", "sms.admin", (record) => record.action === "mandatory-form" && record.nextStatus === "SUBMITTED");
requireRecord("信息管理员", "sms.admin", (record) => record.action === "risk" && Boolean(record.linkedNo));
requireRecord("信息管理员", "sms.admin", (record) => record.action === "event" && Boolean(record.linkedNo));
requireRecord("系统接口人", "cargo.contact", (record) => record.action === "退回重新分发");
requireRecord("安全审计员", "safety.auditor", (record) => record.nextStatus === "PENDING_DEPARTMENT_JUDGMENT");
requireRecord("安全审计员", "safety.auditor", (record) => record.nextStatus === "PENDING_OFFICE_LEADER_FINAL_APPROVAL");
requireRecord("系统负责人", "cargo.manager", (record) => record.nextStatus === "CLOSED");

for (const key of [
  "voluntaryReportNo",
  "mandatoryReportNo",
  "riskNo",
  "eventNo",
  "rectificationTaskNo",
]) {
  requireSample(key);
}

for (const status of [
  "VOIDED",
  "CLOSED",
  "DEPT_ASSIGNED",
  "RETURNED_TO_ASSIGNMENT",
  "PENDING_INTERNAL_ASSIGN",
  "PENDING_PLAN_SUBMIT",
  "PENDING_PLAN_APPROVAL",
  "PENDING_SAFETY_OFFICE_PLAN_APPROVAL",
  "IMPLEMENTING",
  "PENDING_COMPLETION_APPROVAL",
  "PENDING_DEPARTMENT_JUDGMENT",
  "PENDING_DEPARTMENT_OWNER_APPROVAL",
  "PENDING_SAFETY_AUDITOR_ASSIGNMENT",
  "PENDING_SAFETY_AUDITOR_CERTIFICATION",
  "PENDING_OFFICE_LEADER_FINAL_APPROVAL",
  "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL",
]) {
  requireStatus(status);
}

const badApiResponses = apiResponses.filter((response) => response.status >= 400);
if (badApiResponses.length > 0) {
  fail(`found ${badApiResponses.length} API responses with status >= 400`);
}

if (browserErrors.length > 0) {
  fail(`found ${browserErrors.length} browser errors`);
}

const recordText = JSON.stringify(records);
for (const forbidden of ["actionNo", "attachmentNo", "fileKey", "evidenceKey"]) {
  if (recordText.includes(forbidden)) {
    fail(`acceptance records expose technical field: ${forbidden}`);
  }
}

if (uiChecks.length > 0) {
  const checksWithLeaks = uiChecks.filter((check) => Array.isArray(check.visibleLeaks) && check.visibleLeaks.length > 0);
  if (checksWithLeaks.length > 0) {
    fail(`found ${checksWithLeaks.length} UI checks with visible technical field leaks`);
  }
  const missingRowClickGuard = uiChecks.filter((check) => check.page !== "自愿报告" && check.rowClickOnlySelected !== true);
  if (missingRowClickGuard.length > 0) {
    fail(`found ${missingRowClickGuard.length} UI checks where row click did not stay selection-only`);
  }
  const missingHandle = uiChecks.filter((check) => check.page !== "自愿报告" && check.handleVisible !== true);
  if (missingHandle.length > 0) {
    fail(`found ${missingHandle.length} UI checks without a visible handle button`);
  }
  const missingDrawer = uiChecks.filter((check) => check.page !== "自愿报告" && check.drawerOpened !== true);
  if (missingDrawer.length > 0) {
    fail(`found ${missingDrawer.length} UI checks without an opened action drawer`);
  }
  const missingFooter = uiChecks.filter((check) => check.page !== "自愿报告" && check.drawerFooterPresent !== true);
  if (missingFooter.length > 0) {
    fail(`found ${missingFooter.length} UI checks without a drawer footer`);
  }
  for (const check of uiChecks) {
    if (!check.screenshot || !fs.existsSync(path.join(runDir, check.screenshot))) {
      fail(`missing UI check screenshot for ${check.role} / ${check.account} / ${check.action}`);
    }
  }
}

if (uiSubmissions.length > 0) {
  const invalidReviewSubmission = uiSubmissions.find(
    (submission) =>
      submission.role === "信息管理员" &&
      submission.account === "sms.admin" &&
      submission.action === "初审无效关闭 UI 提交" &&
      submission.nextStatus === "VOIDED",
  );
  if (!invalidReviewSubmission) {
    fail("missing UI submission evidence for information-admin invalid initial review");
  }
  const assignmentSubmission = uiSubmissions.find(
    (submission) =>
      submission.role === "信息管理员" &&
      submission.account === "sms.admin" &&
      submission.action === "责任分发 UI 提交" &&
      submission.nextStatus === "DEPT_ASSIGNED" &&
      Boolean(submission.taskNo),
  );
  if (!assignmentSubmission) {
    fail("missing UI submission evidence for information-admin responsibility assignment");
  }
  const mandatorySubmission = uiSubmissions.find(
    (submission) =>
      submission.role === "信息管理员" &&
      submission.account === "sms.admin" &&
      submission.action === "初审通过 UI 提交-mandatory" &&
      submission.nextStatus === "CLOSED" &&
      Boolean(submission.linkedNo),
  );
  if (!mandatorySubmission) {
    fail("missing UI submission evidence for starting mandatory report");
  }
  const mandatoryFormSubmission = uiSubmissions.find(
    (submission) =>
      submission.role === "信息管理员" &&
      submission.account === "sms.admin" &&
      submission.action === "强制报告表单补齐 UI 提交" &&
      submission.nextStatus === "SUBMITTED",
  );
  if (!mandatoryFormSubmission) {
    fail("missing UI submission evidence for completing mandatory report form");
  }
  const riskSubmission = uiSubmissions.find(
    (submission) =>
      submission.role === "信息管理员" &&
      submission.account === "sms.admin" &&
      submission.action === "初审通过 UI 提交-risk" &&
      submission.nextStatus === "CLOSED" &&
      Boolean(submission.linkedNo),
  );
  if (!riskSubmission) {
    fail("missing UI submission evidence for starting risk assessment");
  }
  const eventSubmission = uiSubmissions.find(
    (submission) =>
      submission.role === "信息管理员" &&
      submission.account === "sms.admin" &&
      submission.action === "初审通过 UI 提交-event" &&
      submission.nextStatus === "CLOSED" &&
      Boolean(submission.linkedNo),
  );
  if (!eventSubmission) {
    fail("missing UI submission evidence for starting event investigation");
  }
  for (const requiredSubmission of [
    ["系统接口人", "cargo.contact", "退回重新分发 UI 提交", "RETURNED_TO_ASSIGNMENT"],
    ["系统接口人", "cargo.contact", "确认本系统责任 UI 提交", "PENDING_INTERNAL_ASSIGN"],
    ["系统接口人", "cargo.contact", "提交内部分发 UI 提交", "PENDING_PLAN_SUBMIT"],
    ["普通责任人", "cargo.supervisor", "提交整改计划 UI 提交", "PENDING_PLAN_APPROVAL"],
    ["处室负责人", "cargo.officelead", "审批通过 UI 提交", "PENDING_SAFETY_OFFICE_PLAN_APPROVAL"],
    ["安全处室负责人", "safety.officelead", "安全复核驳回 UI 提交", "PENDING_PLAN_SUBMIT"],
    ["安全处室负责人", "safety.officelead", "安全复核通过 UI 提交", "IMPLEMENTING"],
    ["普通责任人", "cargo.supervisor", "提交整改结果 UI 提交", "PENDING_COMPLETION_APPROVAL"],
    ["处室负责人", "cargo.officelead", "驳回结果 UI 提交", "IMPLEMENTING"],
    ["处室负责人", "cargo.officelead", "完工通过 UI 提交", "PENDING_DEPARTMENT_JUDGMENT"],
    ["系统接口人", "cargo.contact", "判断不通过 UI 提交", "PENDING_COMPLETION_APPROVAL"],
    ["系统接口人", "cargo.contact", "判断通过 UI 提交", "PENDING_DEPARTMENT_OWNER_APPROVAL"],
    ["系统负责人", "cargo.manager", "系统负责人驳回 UI 提交", "IMPLEMENTING"],
    ["系统负责人", "cargo.manager", "系统负责人通过 UI 提交", "PENDING_SAFETY_AUDITOR_ASSIGNMENT"],
    ["安全系统接口人", "safety.contact", "指派安全审计员 UI 提交", "PENDING_SAFETY_AUDITOR_CERTIFICATION"],
    ["安全审计员", "safety.auditor", "提交再认证结果 UI 提交", "PENDING_DEPARTMENT_JUDGMENT"],
    ["安全审计员", "safety.auditor", "提交再认证结果 UI 提交", "PENDING_OFFICE_LEADER_FINAL_APPROVAL"],
    ["处室负责人", "cargo.officelead", "处室负责人驳回 UI 提交", "PENDING_SAFETY_AUDITOR_CERTIFICATION"],
    ["处室负责人", "cargo.officelead", "处室负责人通过 UI 提交", "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL"],
    ["系统负责人", "cargo.manager", "关闭审批驳回 UI 提交", "PENDING_SAFETY_AUDITOR_CERTIFICATION"],
    ["系统负责人", "cargo.manager", "关闭归档 UI 提交", "CLOSED"],
  ]) {
    const [role, account, action, nextStatus] = requiredSubmission;
    const matched = uiSubmissions.find(
      (submission) => submission.role === role && submission.account === account && submission.action === action && submission.nextStatus === nextStatus,
    );
    if (!matched) {
      fail(`missing UI submission evidence for ${role} ${action} -> ${nextStatus}`);
    }
  }
  for (const submission of uiSubmissions) {
    if (!submission.screenshot || !fs.existsSync(path.join(runDir, submission.screenshot))) {
      fail(`missing UI submission screenshot for ${submission.role} / ${submission.account} / ${submission.action}`);
    }
    if (!submission.confirmText || !submission.confirmText.includes("附件")) {
      fail(`missing attachment confirmation text for UI submission ${submission.role} / ${submission.action}`);
    }
    if (!submission.uploadFileName || !submission.confirmText.includes(submission.uploadFileName)) {
      fail(`missing uploaded draft file name in confirmation text for UI submission ${submission.role} / ${submission.action}`);
    }
    if (submission.text) {
      const submissionTextPath = path.join(runDir, submission.text);
      if (!fs.existsSync(submissionTextPath)) {
        fail(`missing UI submission text capture for ${submission.role} / ${submission.account} / ${submission.action}`);
      }
      const submissionText = fs.readFileSync(submissionTextPath, "utf8");
      for (const forbidden of ["actionNo", "attachmentNo", "fileKey", "evidenceKey"]) {
        if (submissionText.includes(forbidden)) {
          fail(`UI submission text exposes technical field ${forbidden} for ${submission.role} / ${submission.action}`);
        }
      }
      if (submissionText.includes("DRAFT")) {
        fail(`UI submission text exposes DRAFT status for ${submission.role} / ${submission.action}`);
      }
    }
  }
}

requireFile(/\.png$/i, "screenshot files");
for (const account of [
  "cargo-supervisor",
  "sms-admin",
  "cargo-contact",
  "cargo-officelead",
  "safety-officelead",
  "cargo-manager",
  "safety-contact",
  "safety-auditor",
]) {
  requireFile(new RegExp(`^${account}-trace\\.zip$`, "i"), `${account} trace`);
}

const uniqueAccounts = new Set(expectedRoles.map(([, account]) => account));

console.log("safety flow click records passed");
console.log(`runDir=${runDir}`);
console.log(`records=${records.length}`);
console.log(`uiChecks=${uiChecks.length}`);
console.log(`uiSubmissions=${uiSubmissions.length}`);
console.log(`roles=${expectedRoles.length}`);
console.log(`accounts=${uniqueAccounts.size}`);
console.log(`apiResponses=${apiResponses.length}`);
console.log(`browserErrors=${browserErrors.length}`);
console.log(`samples=${JSON.stringify(summary.samples)}`);

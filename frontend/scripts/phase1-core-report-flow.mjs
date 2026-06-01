import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = "http://localhost:4174";
const BACKEND_URL = "http://localhost:8080";
const PASSWORD = "admin123";
const OUTPUT_DIR = "D:/sms/target/playwright-phase1-core";

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function apiRequest(pathname, init = {}) {
  const response = await fetch(`${BACKEND_URL}${pathname}`, init);
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.success) {
    throw new Error(`${pathname} failed: ${body?.message ?? response.statusText}`);
  }
  return body.data;
}

async function login(username) {
  const data = await apiRequest("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password: PASSWORD }),
  });
  return data.token;
}

async function fetchUserDirectory(adminToken) {
  const users = await apiRequest("/api/users", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  return new Map(users.map((user) => [user.username, user]));
}

function requireUser(userDirectory, username) {
  const user = userDirectory.get(username);
  assert.ok(user, `missing test user: ${username}`);
  return user;
}

function createReportPayload(title) {
  return {
    type: "HAZARD",
    title,
    description: "用于验证一期安全信息报告闭环在二期开工后仍然可以完整运行。",
    occurrenceTime: new Date().toISOString(),
    occurrenceLocation: "货站现场",
    flightNo: "CK2401",
    aircraftNo: "B-2401",
    cargoType: "普通货物",
    dangerousGoodsClass: "",
    channel: "WEB",
  };
}

async function createSession(browser, username, token) {
  const context = await browser.newContext({
    baseURL: FRONTEND_URL,
    viewport: { width: 1600, height: 1200 },
  });
  await context.addInitScript(
    ({ savedUsername, savedToken }) => {
      window.localStorage.setItem("sms.auth.username", savedUsername);
      window.localStorage.setItem("sms.auth.token", savedToken);
    },
    { savedUsername: username, savedToken: token },
  );
  const page = await context.newPage();
  return { context, page };
}

async function main() {
  await ensureDir(OUTPUT_DIR);

  const timestamp = Date.now().toString().slice(-6);
  const happyTitle = `一期闭环回归-${timestamp}`;
  const rejectTitle = `一期驳回回归-${timestamp}`;

  const supervisorToken = await login("cargo.supervisor");
  const adminToken = await login("sms.admin");
  const contactToken = await login("cargo.contact");
  const officeLeadToken = await login("cargo.officelead");
  const userDirectory = await fetchUserDirectory(adminToken);
  const adminUser = requireUser(userDirectory, "sms.admin");
  const supervisorUser = requireUser(userDirectory, "cargo.supervisor");
  const contactUser = requireUser(userDirectory, "cargo.contact");
  const officeLeadUser = requireUser(userDirectory, "cargo.officelead");

  const rejectReport = await apiRequest("/api/reports", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${supervisorToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(createReportPayload(rejectTitle)),
  });

  await apiRequest(`/api/reports/${rejectReport.reportNo}/review`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      reviewer: String(adminUser.userId),
      decision: "REJECT",
      comment: "一期驳回链路回归校验",
    }),
  });

  const happyReport = await apiRequest("/api/reports", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${supervisorToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(createReportPayload(happyTitle)),
  });

  await apiRequest(`/api/reports/${happyReport.reportNo}/review`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      reviewer: String(adminUser.userId),
      decision: "APPROVE",
      comment: "一期闭环回归初审通过",
    }),
  });

  const assigned = await apiRequest(`/api/reports/${happyReport.reportNo}/assign`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      assignedOrgCode: "CARGO-HANDLING-OPS",
      departmentContactUserId: String(contactUser.userId),
      comment: "一期闭环回归分派",
    }),
  });

  const taskNo = assigned.rectificationTaskNo;
  assert.ok(taskNo, "完整闭环报告分派后应生成整改任务");

  await apiRequest(`/api/rectifications/${taskNo}/accept`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${contactToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      operatorId: String(contactUser.userId),
      comment: "一期闭环回归：部门接收",
    }),
  });

  await apiRequest(`/api/reports/${happyReport.reportNo}/internal-assign`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${contactToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      operatorId: String(contactUser.userId),
      assigneeUserId: String(supervisorUser.userId),
      departmentApproverUserId: String(officeLeadUser.userId),
      comment: "一期闭环回归：内部分派",
    }),
  });

  await apiRequest(`/api/rectifications/${taskNo}/plan`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${supervisorToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      submittedBy: String(supervisorUser.userId),
      planContent: "一期闭环回归整改计划：更新检查单并组织班前提醒。",
      planDueDate: "2026-04-30T18:00:00+08:00",
      evidenceKey: "phase1-plan-evidence",
    }),
  });

  await apiRequest(`/api/rectifications/${taskNo}/plan-approval`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${officeLeadToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      approver: String(officeLeadUser.userId),
      approved: true,
      comment: "一期闭环回归：计划审批通过",
    }),
  });

  await apiRequest(`/api/rectifications/${taskNo}/result`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${supervisorToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      submittedBy: String(supervisorUser.userId),
      result: "一期闭环回归：已完成现场整改并补充证明材料。",
      evidenceKey: "phase1-result-evidence",
    }),
  });

  await apiRequest(`/api/rectifications/${taskNo}/completion-approval`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${officeLeadToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      approver: String(officeLeadUser.userId),
      approved: true,
      comment: "一期闭环回归：完工审批通过",
    }),
  });

  await apiRequest(`/api/rectifications/${taskNo}/verify`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      verifier: String(adminUser.userId),
      passed: true,
      comment: "一期闭环回归：安全验证通过",
    }),
  });

  const happyDetail = await apiRequest(`/api/reports/${happyReport.reportNo}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const rejectDetail = await apiRequest(`/api/reports/${rejectReport.reportNo}`, {
    headers: { Authorization: `Bearer ${supervisorToken}` },
  });
  const taskDetail = await apiRequest(`/api/rectifications/${taskNo}`, {
    headers: { Authorization: `Bearer ${officeLeadToken}` },
  });

  assert.equal(happyDetail.status, "CLOSED", "一期闭环报告最终状态应为 CLOSED");
  assert.equal(taskDetail.status, "CLOSED", "一期闭环任务最终状态应为 CLOSED");
  assert.equal(rejectDetail.status, "VOIDED", "驳回报告应保持驳回关闭状态");
  assert.ok((happyDetail.timeline ?? []).length >= 9, "完整闭环时间线应至少包含 9 条记录");

  const browser = await chromium.launch({ headless: true });
  const supervisorSession = await createSession(browser, "cargo.supervisor", supervisorToken);

  await supervisorSession.page.goto(`${FRONTEND_URL}/#/my-reports`, { waitUntil: "networkidle" });
  await supervisorSession.page.getByText(rejectTitle, { exact: false }).first().waitFor({ timeout: 15000 });
  await supervisorSession.page.getByText(happyTitle, { exact: false }).first().waitFor({ timeout: 15000 });
  await supervisorSession.page.screenshot({
    path: path.join(OUTPUT_DIR, "supervisor-my-reports.png"),
    fullPage: true,
  });

  await fs.writeFile(
    path.join(OUTPUT_DIR, "summary.json"),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        happyReportNo: happyReport.reportNo,
        happyTaskNo: taskNo,
        rejectReportNo: rejectReport.reportNo,
        finalReportStatus: happyDetail.status,
        finalTaskStatus: taskDetail.status,
        rejectReportStatus: rejectDetail.status,
        timelineCount: (happyDetail.timeline ?? []).length,
      },
      null,
      2,
    ),
    "utf8",
  );

  await supervisorSession.context.close();
  await browser.close();

  console.log(`phase1 core flow passed: ${happyReport.reportNo} / ${taskNo}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


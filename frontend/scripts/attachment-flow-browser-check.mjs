import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = process.env.SMS_ATTACHMENT_FRONTEND_URL ?? "http://localhost:5173";
const BACKEND_URL = process.env.SMS_ATTACHMENT_BACKEND_URL ?? "http://localhost:8080";
const OUTPUT_DIR = "D:/sms/target/playwright-attachment-flow";
const PASSWORD = "admin123";

const forbiddenVisibleTokens = ["actionNo", "attachmentNo", "fileKey", "evidenceKey"];

const routeChecks = [
  { name: "report-center-admin", username: "sms.admin", hash: "#/reports/center", type: "report" },
  { name: "rectification-supervisor", username: "cargo.supervisor", hash: "#/rectification/tasks", type: "rectification" },
  { name: "department-contact", username: "cargo.contact", hash: "#/rectification/department", type: "rectification" },
  { name: "department-officelead", username: "cargo.officelead", hash: "#/rectification/department", type: "rectification" },
  { name: "department-system-owner", username: "cargo.manager", hash: "#/rectification/department", type: "rectification" },
  { name: "safety-officelead", username: "safety.officelead", hash: "#/rectification/verification", type: "rectification" },
  { name: "safety-contact", username: "safety.contact", hash: "#/rectification/verification", type: "rectification" },
  { name: "safety-auditor", username: "safety.auditor", hash: "#/rectification/verification", type: "rectification" },
];

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function api(username, pathName, init = {}) {
  const token = await login(username);
  const response = await fetch(`${BACKEND_URL}${pathName}`, {
    ...init,
    headers: {
      ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      Authorization: `Bearer ${token}`,
      ...(init.headers ?? {}),
    },
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.success) {
    throw new Error(`${username} ${init.method ?? "GET"} ${pathName} failed: ${response.status} ${body?.message ?? ""}`);
  }
  return body.data;
}

const tokenCache = new Map();

async function login(username) {
  if (tokenCache.has(username)) {
    return tokenCache.get(username);
  }
  const response = await fetch(`${BACKEND_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password: PASSWORD }),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.success) {
    throw new Error(`Login failed for ${username}: ${response.status} ${body?.message ?? ""}`);
  }
  tokenCache.set(username, body.data.token);
  return body.data.token;
}

async function getUserId(username) {
  const me = await api(username, "/api/auth/me");
  return String(me.userId);
}

async function upload(username, businessType, businessNo, stage, fileName) {
  const form = new FormData();
  form.append("businessType", businessType);
  form.append("businessNo", businessNo);
  form.append("stage", stage);
  form.append("file", new Blob([`attachment check ${fileName}`], { type: "text/plain" }), fileName);
  const result = await api(username, "/api/files/upload", { method: "POST", body: form });
  if (!result?.attachmentNo) {
    throw new Error(`Upload for ${stage} did not return attachmentNo`);
  }
  return result.attachmentNo;
}

async function createClosedFlow() {
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const title = `PW附件闭环验收-${suffix}`;
  const draftNo = `u10002-pw-report-draft-${suffix}`;
  const safetyOfficeLeadId = await getUserId("safety.officelead");
  const safetyContactId = await getUserId("safety.contact");
  const safetyAuditorId = await getUserId("safety.auditor");
  const systemOwnerId = await getUserId("cargo.manager");

  const reportSubmit = await upload("cargo.supervisor", "report-draft", draftNo, "REPORT_SUBMIT", "01-report-submit.txt");
  const report = await api("cargo.supervisor", "/api/reports", {
    method: "POST",
    body: JSON.stringify({
      type: "HAZARD",
      title,
      description: "Playwright 附件闭环验收数据。",
      occurrenceTime: "2026-05-25T09:30:00+08:00",
      occurrenceLocation: "浦东货站",
      flightNo: "CK9981",
      aircraftNo: "B-2201",
      cargoType: "普货",
      dangerousGoodsClass: "",
      channel: "WEB",
      attachmentDraftNo: draftNo,
    }),
  });
  const reportNo = report.reportNo;

  const reportReview = await upload("sms.admin", "report", reportNo, "REPORT_REVIEW", "02-report-review.txt");
  await api("sms.admin", `/api/reports/${encodeURIComponent(reportNo)}/review`, {
    method: "POST",
    body: JSON.stringify({
      reviewer: "10001",
      decision: "APPROVE",
      comment: "Playwright 初审附件确认",
      attachmentNos: [reportReview],
    }),
  });

  const reportAssign = await upload("sms.admin", "report", reportNo, "REPORT_ASSIGN_DEPARTMENT", "03-report-assign.txt");
  const assignment = await api("sms.admin", `/api/reports/${encodeURIComponent(reportNo)}/assign-department`, {
    method: "POST",
    body: JSON.stringify({
      assignedOrgCode: "CARGO-HANDLING-OPS",
      departmentContactUserId: "10003",
      comment: "Playwright 分派附件确认",
      attachmentNos: [reportAssign],
    }),
  });
  const taskNo = assignment.rectificationTaskNo;

  const stages = [
    ["cargo.contact", "rectification", taskNo, "RECTIFICATION_ACCEPT", "04-accept.txt", () => api("cargo.contact", `/api/rectifications/${encodeURIComponent(taskNo)}/accept`, {
      method: "POST",
      body: JSON.stringify({ operatorId: "10003", accepted: true, comment: "接收", attachmentNos: [attachments.RECTIFICATION_ACCEPT] }),
    })],
    ["cargo.contact", "rectification", taskNo, "RECTIFICATION_INTERNAL_ASSIGN", "05-internal-assign.txt", () => api("cargo.contact", `/api/rectifications/${encodeURIComponent(taskNo)}/internal-assign`, {
      method: "POST",
      body: JSON.stringify({ operatorId: "10003", assigneeUserId: "10002", comment: "内部分派", attachmentNos: [attachments.RECTIFICATION_INTERNAL_ASSIGN] }),
    })],
    ["cargo.supervisor", "rectification", taskNo, "RECTIFICATION_PLAN", "06-plan.txt", () => api("cargo.supervisor", `/api/rectifications/${encodeURIComponent(taskNo)}/plan`, {
      method: "POST",
      body: JSON.stringify({
        submittedBy: "10002",
        planContent: "提交整改计划并确认附件。",
        planDueDate: "2026-05-25T18:00:00+08:00",
        evidenceKey: "",
        attachmentNos: [attachments.RECTIFICATION_PLAN],
      }),
    })],
    ["cargo.officelead", "rectification", taskNo, "RECTIFICATION_PLAN_APPROVAL", "07-plan-approval.txt", () => api("cargo.officelead", `/api/rectifications/${encodeURIComponent(taskNo)}/plan-approval`, {
      method: "POST",
      body: JSON.stringify({ approver: "10005", approved: true, comment: "计划审批", attachmentNos: [attachments.RECTIFICATION_PLAN_APPROVAL] }),
    })],
    ["safety.officelead", "rectification", taskNo, "RECTIFICATION_SAFETY_OFFICE_PLAN", "08-safety-office-plan.txt", () => api("safety.officelead", `/api/rectifications/${encodeURIComponent(taskNo)}/safety-office-plan-approval`, {
      method: "POST",
      body: JSON.stringify({ approver: safetyOfficeLeadId, approved: true, comment: "安全处室负责人审批", attachmentNos: [attachments.RECTIFICATION_SAFETY_OFFICE_PLAN] }),
    })],
    ["cargo.supervisor", "rectification", taskNo, "RECTIFICATION_RESULT", "09-result.txt", () => api("cargo.supervisor", `/api/rectifications/${encodeURIComponent(taskNo)}/result`, {
      method: "POST",
      body: JSON.stringify({ submittedBy: "10002", result: "提交整改结果并确认附件。", evidenceKey: "", attachmentNos: [attachments.RECTIFICATION_RESULT] }),
    })],
    ["cargo.officelead", "rectification", taskNo, "RECTIFICATION_COMPLETION_APPROVAL", "10-completion-approval.txt", () => api("cargo.officelead", `/api/rectifications/${encodeURIComponent(taskNo)}/completion-approval`, {
      method: "POST",
      body: JSON.stringify({ approver: "10005", approved: true, comment: "完工审批", attachmentNos: [attachments.RECTIFICATION_COMPLETION_APPROVAL] }),
    })],
    ["cargo.contact", "rectification", taskNo, "RECTIFICATION_SYSTEM_JUDGMENT", "11-system-judgment.txt", () => api("cargo.contact", `/api/rectifications/${encodeURIComponent(taskNo)}/department-judgment`, {
      method: "POST",
      body: JSON.stringify({ operatorId: "10003", passed: true, comment: "系统接口人判断", attachmentNos: [attachments.RECTIFICATION_SYSTEM_JUDGMENT] }),
    })],
    ["cargo.manager", "rectification", taskNo, "RECTIFICATION_SYSTEM_OWNER_APPROVAL", "12-system-owner-approval.txt", () => api("cargo.manager", `/api/rectifications/${encodeURIComponent(taskNo)}/system-owner-approval`, {
      method: "POST",
      body: JSON.stringify({ approver: systemOwnerId, approved: true, comment: "系统负责人审批", attachmentNos: [attachments.RECTIFICATION_SYSTEM_OWNER_APPROVAL] }),
    })],
    ["safety.contact", "rectification", taskNo, "RECTIFICATION_SAFETY_AUDITOR_ASSIGNMENT", "13-safety-contact-assign.txt", () => api("safety.contact", `/api/rectifications/${encodeURIComponent(taskNo)}/safety-auditor-assignment`, {
      method: "POST",
      body: JSON.stringify({ operatorId: safetyContactId, auditorUserId: safetyAuditorId, comment: "安全系统接口人分发", attachmentNos: [attachments.RECTIFICATION_SAFETY_AUDITOR_ASSIGNMENT] }),
    })],
    ["safety.auditor", "rectification", taskNo, "RECTIFICATION_VERIFY", "14-auditor-verify.txt", () => api("safety.auditor", `/api/rectifications/${encodeURIComponent(taskNo)}/verify`, {
      method: "POST",
      body: JSON.stringify({ verifier: safetyAuditorId, passed: true, comment: "安全审计员再认证", attachmentNos: [attachments.RECTIFICATION_VERIFY] }),
    })],
    ["cargo.officelead", "rectification", taskNo, "RECTIFICATION_OFFICE_LEADER_FINAL_APPROVAL", "15-office-final.txt", () => api("cargo.officelead", `/api/rectifications/${encodeURIComponent(taskNo)}/office-leader-final-approval`, {
      method: "POST",
      body: JSON.stringify({ approver: "10005", approved: true, comment: "处室负责人审批", attachmentNos: [attachments.RECTIFICATION_OFFICE_LEADER_FINAL_APPROVAL] }),
    })],
    ["cargo.manager", "rectification", taskNo, "RECTIFICATION_SYSTEM_OWNER_CLOSE_APPROVAL", "16-system-owner-close.txt", () => api("cargo.manager", `/api/rectifications/${encodeURIComponent(taskNo)}/system-owner-close-approval`, {
      method: "POST",
      body: JSON.stringify({ approver: systemOwnerId, approved: true, comment: "系统负责人关闭审批", attachmentNos: [attachments.RECTIFICATION_SYSTEM_OWNER_CLOSE_APPROVAL] }),
    })],
  ];

  const attachments = {
    REPORT_SUBMIT: reportSubmit,
    REPORT_REVIEW: reportReview,
    REPORT_ASSIGN_DEPARTMENT: reportAssign,
  };
  for (const [username, businessType, businessNo, stage, fileName, action] of stages) {
    attachments[stage] = await upload(username, businessType, businessNo, stage, fileName);
    await action();
  }

  const draftOnly = await upload("cargo.supervisor", "rectification", taskNo, "RECTIFICATION_RESULT", "draft-only-hidden.txt");
  return { title, reportNo, taskNo, attachments, draftOnly };
}

async function captureRole(browser, route, data) {
  const token = await login(route.username);
  const context = await browser.newContext({ viewport: { width: 1440, height: 1200 }, baseURL: FRONTEND_URL });
  await context.addInitScript(
    ({ username, tokenValue }) => {
      window.localStorage.setItem("sms.auth.username", username);
      window.localStorage.setItem("sms.auth.token", tokenValue);
    },
    { username: route.username, tokenValue: token },
  );
  const page = await context.newPage();
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push({ type: "console", text: message.text() });
    }
  });
  page.on("pageerror", (error) => errors.push({ type: "pageerror", text: String(error) }));
  page.on("response", (response) => {
    if (response.status() >= 400 && response.url().includes("/api/")) {
      errors.push({ type: "response", status: response.status(), url: response.url() });
    }
  });

  await page.goto(`${FRONTEND_URL}/${route.hash}`, { waitUntil: "networkidle" });
  const viewButton = page.getByTestId(route.type === "report" ? "reports-view-button" : "rectification-view-button").first();
  if (await viewButton.isVisible().catch(() => false)) {
    await viewButton.click();
    await page.waitForTimeout(500);
  }

  const detailPath = route.type === "report"
    ? `/api/reports/${encodeURIComponent(data.reportNo)}`
    : `/api/rectifications/${encodeURIComponent(data.taskNo)}`;
  const detailCheck = await page.evaluate(
    async ({ pathName, tokenValue }) => {
      const response = await fetch(pathName, { headers: { Authorization: `Bearer ${tokenValue}` } });
      const body = await response.json().catch(() => null);
      return { status: response.status, success: body?.success ?? false, data: body?.data ?? null, message: body?.message ?? "" };
    },
    { pathName: detailPath, tokenValue: token },
  );
  if (!detailCheck.success) {
    errors.push({ type: "detail-api", status: detailCheck.status, message: detailCheck.message });
  }

  const bodyText = await page.locator("body").innerText();
  const visibleLeaks = forbiddenVisibleTokens.filter((tokenName) => bodyText.includes(tokenName));
  const detailJson = JSON.stringify(detailCheck.data ?? {});
  const confirmedAttachmentCount = route.type === "report"
    ? (detailCheck.data?.timeline ?? []).reduce((count, item) => count + (item.attachments ?? []).length, 0)
    : (detailCheck.data?.flowAttachments ?? []).length;
  const draftVisibleInReadOnly = detailJson.includes(data.draftOnly);

  await page.screenshot({ path: path.join(OUTPUT_DIR, `${route.name}.png`), fullPage: true });
  await fs.writeFile(path.join(OUTPUT_DIR, `${route.name}.txt`), bodyText, "utf8");
  await fs.writeFile(path.join(OUTPUT_DIR, `${route.name}.json`), JSON.stringify({ ...route, errors, detailCheck, visibleLeaks, confirmedAttachmentCount, draftVisibleInReadOnly }, null, 2), "utf8");
  await context.close();
  return { ...route, errors, visibleLeaks, confirmedAttachmentCount, draftVisibleInReadOnly };
}

async function main() {
  await ensureDir(OUTPUT_DIR);
  const data = await createClosedFlow();
  await fs.writeFile(path.join(OUTPUT_DIR, "created-flow.json"), JSON.stringify(data, null, 2), "utf8");

  const browser = await chromium.launch({ headless: true });
  const roleResults = [];
  try {
    for (const route of routeChecks) {
      const result = await captureRole(browser, route, data);
      roleResults.push(result);
      console.log(`checked ${route.name}: attachments=${result.confirmedAttachmentCount}, leaks=${result.visibleLeaks.join(",") || "none"}`);
    }
  } finally {
    await browser.close();
  }

  const summary = { data, roleResults, outputDir: OUTPUT_DIR };
  await fs.writeFile(path.join(OUTPUT_DIR, "summary.json"), JSON.stringify(summary, null, 2), "utf8");

  const failures = roleResults.filter((result) =>
    result.errors.length > 0 ||
    result.visibleLeaks.length > 0 ||
    result.draftVisibleInReadOnly ||
    result.confirmedAttachmentCount <= 0
  );
  if (failures.length > 0) {
    console.error(JSON.stringify(failures, null, 2));
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

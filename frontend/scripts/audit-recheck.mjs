import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = "http://localhost:4174";
const BACKEND_URL = "http://localhost:8080";
const PASSWORD = "admin123";
const OUTPUT_DIR = "D:/sms/target/playwright-audit-recheck";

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

async function createSession(browser, username, token) {
  const context = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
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

async function waitForSuccess(page) {
  await page.waitForSelector(".border-emerald-200", { timeout: 15000 });
}

async function waitForCondition(checker, timeoutMs = 15000, intervalMs = 500) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    const result = await checker();
    if (result) {
      return result;
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  throw new Error("Timed out while waiting for expected audit recheck state");
}

async function main() {
  await ensureDir(OUTPUT_DIR);
  const runId = Date.now().toString().slice(-6);
  const templateName = `复核模板-${runId}`;
  const planTitle = `复核计划-${runId}`;
  const executionTitle = `复核执行-${runId}`;
  const findingTitle = `复核问题-${runId}`;

  const adminToken = await login("sms.admin");
  const supervisorToken = await login("cargo.supervisor");
  const officeLeadToken = await login("cargo.officelead");

  const template = await apiRequest("/api/audits/templates", {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      templateName,
      templateType: "专项检查",
      applicableScope: "货运操作中心",
      description: "用于 Playwright 复核验收",
      items: [{ itemTitle: "检查防撞设施", itemRequirement: "防撞设施应完整有效" }],
    }),
  });

  const plan = await apiRequest("/api/audits/plans", {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      planTitle,
      planType: "专项",
      templateNo: template.templateNo,
      departmentCode: "CARGO-HANDLING",
      ownerUsername: "sms.admin",
      description: "用于 Playwright 审核复核验收",
    }),
  });

  await apiRequest(`/api/audits/plans/${plan.planNo}/release`, {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ comment: "发布复核验收计划" }),
  });

  const execution = await apiRequest("/api/audits/executions", {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      planNo: plan.planNo,
      templateNo: template.templateNo,
      executionTitle,
    }),
  });

  await apiRequest(`/api/audits/executions/${execution.executionNo}/start`, {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}` },
  });

  const executionDetail = await apiRequest(`/api/audits/executions/${execution.executionNo}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const item = executionDetail.items[0];
  assert.ok(item?.itemNo, "复核验收应存在检查项");

  await apiRequest(`/api/audits/executions/${execution.executionNo}/items/${item.itemNo}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      checkResult: "NON_CONFORMING",
      remark: "防撞设施磨损严重",
      evidenceKey: `audit-evidence-${runId}`,
    }),
  });

  const finding = await apiRequest(`/api/audits/executions/${execution.executionNo}/findings`, {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      itemNo: item.itemNo,
      findingTitle,
      findingLevel: "MAJOR",
      departmentCode: "CARGO-HANDLING",
      responsibleUsername: "cargo.supervisor",
      managerUsername: "cargo.officelead",
      description: "现场检查发现防撞设施磨损严重，需要更换并复核",
    }),
  });

  const browser = await chromium.launch({ headless: true });
  const { context, page } = await createSession(browser, "sms.admin", adminToken);

  await page.goto(`${FRONTEND_URL}/#/audit/rechecks`, { waitUntil: "networkidle" });
  await page.getByTestId(`audit-finding-row-${finding.findingNo}`).waitFor({ timeout: 15000 });
  await page.getByTestId(`audit-finding-row-${finding.findingNo}`).click();
  await page.getByTestId("audit-finding-measure").fill("更换损坏的防撞设施，并完成现场复核");
  await page.getByTestId("audit-finding-rectification-owner").selectOption("cargo.supervisor");
  await page.getByTestId("audit-finding-rectification-manager").selectOption("cargo.officelead");
  await page.getByTestId("audit-finding-launch-rectification").click();
  const launchedFinding = await waitForCondition(async () => {
    const detail = await apiRequest(`/api/audits/findings/${finding.findingNo}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    return detail.rectificationTaskNo ? detail : null;
  });
  assert.ok(launchedFinding.rectificationTaskNo, "审核问题下发整改后应生成整改任务");

  const taskNo = launchedFinding.rectificationTaskNo;
  await apiRequest(`/api/rectifications/${taskNo}/plan`, {
    method: "POST",
    headers: { Authorization: `Bearer ${supervisorToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      submittedBy: "cargo.supervisor",
      planContent: "先更换防撞设施，再完成现场确认",
      planDueDate: "2026-05-20T18:00:00+08:00",
      evidenceKey: `audit-plan-${runId}`,
    }),
  });
  await apiRequest(`/api/rectifications/${taskNo}/plan-approval`, {
    method: "POST",
    headers: { Authorization: `Bearer ${officeLeadToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      approver: "cargo.officelead",
      approved: true,
      comment: "审核问题整改计划通过",
    }),
  });
  await apiRequest(`/api/rectifications/${taskNo}/result`, {
    method: "POST",
    headers: { Authorization: `Bearer ${supervisorToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      submittedBy: "cargo.supervisor",
      result: "已完成设施更换并补充照片",
      evidenceKey: `audit-result-${runId}`,
    }),
  });
  await apiRequest(`/api/rectifications/${taskNo}/completion-approval`, {
    method: "POST",
    headers: { Authorization: `Bearer ${officeLeadToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      approver: "cargo.officelead",
      approved: true,
      comment: "审核问题整改完成",
    }),
  });

  await page.reload({ waitUntil: "networkidle" });
  await page.getByTestId(`audit-finding-row-${finding.findingNo}`).click();
  await page.getByTestId("audit-finding-recheck-comment").fill("现场复核通过，问题关闭");
  await page.getByTestId("audit-finding-recheck-pass").click();
  const closedFinding = await waitForCondition(async () => {
    const detail = await apiRequest(`/api/audits/findings/${finding.findingNo}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    return detail.findingStatus === "CLOSED" ? detail : null;
  });
  assert.equal(closedFinding.findingStatus, "CLOSED", "审核问题复核通过后状态应为 CLOSED");
  assert.equal(closedFinding.rectificationStatus, "CLOSED", "联动整改完成后状态应为 CLOSED");
  assert.ok((closedFinding.rechecks ?? []).length >= 1, "复核通过后应有复核记录");

  await page.screenshot({ path: path.join(OUTPUT_DIR, `audit-recheck-${runId}.png`), fullPage: true });
  await fs.writeFile(
    path.join(OUTPUT_DIR, `summary-${runId}.json`),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        findingNo: finding.findingNo,
        taskNo,
        finalFindingStatus: closedFinding.findingStatus,
        finalRectificationStatus: closedFinding.rectificationStatus,
      },
      null,
      2,
    ),
    "utf8",
  );

  await context.close();
  await browser.close();
  console.log(`audit recheck passed: ${finding.findingNo}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


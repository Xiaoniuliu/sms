import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = "http://localhost:4174";
const BACKEND_URL = "http://localhost:8080";
const PASSWORD = "admin123";
const OUTPUT_DIR = "D:/sms/target/playwright-risk-register";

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
  const context = await browser.newContext({ viewport: { width: 1600, height: 1300 } });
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
  const runId = Date.now().toString().slice(-6);
  const manualTitle = `风险台账手工样例-${runId}`;
  const auditFindingNo = `AF-202604-${runId}`;
  const reportTitle = `风险转化报告-${runId}`;

  const adminToken = await login("sms.admin");
  const supervisorToken = await login("cargo.supervisor");
  const managerToken = await login("cargo.manager");

  const createdReport = await apiRequest("/api/reports", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${supervisorToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      type: "VOLUNTARY",
      title: reportTitle,
      description: "Playwright 验收：安全报告转风险",
      occurrenceTime: new Date().toISOString(),
      occurrenceLocation: "货站现场",
      flightNo: "CK5001",
      aircraftNo: "B-5001",
      cargoType: "普通货物",
      dangerousGoodsClass: "",
      channel: "WEB",
    }),
  });

  const browser = await chromium.launch({ headless: true });

  const adminSession = await createSession(browser, "sms.admin", adminToken);
  await adminSession.page.goto(`${FRONTEND_URL}/#/risk/register`, { waitUntil: "networkidle" });
  await adminSession.page.locator("h1", { hasText: "风险台账" }).waitFor({ timeout: 15000 });

  await adminSession.page.getByTestId("risk-create-title").fill(manualTitle);
  await adminSession.page.getByTestId("risk-create-department").selectOption("CARGO-HANDLING");
  await adminSession.page.getByTestId("risk-create-owner").selectOption("cargo.supervisor");
  await adminSession.page.getByTestId("risk-create-manager").selectOption("cargo.manager");
  await adminSession.page.getByTestId("risk-create-submit").click();
  await adminSession.page.getByText("已创建", { exact: false }).waitFor({ timeout: 15000 });

  const currentRisks = await apiRequest("/api/risks", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const manualRisk = currentRisks.find((item) => item.riskTitle === manualTitle);
  assert.ok(manualRisk, "应该能找到手工创建的风险");

  await adminSession.page.getByTestId("risk-from-report-select").selectOption(createdReport.reportNo);
  await adminSession.page.getByTestId("risk-from-report-submit").click();
  await adminSession.page.getByText("已转化为风险", { exact: false }).waitFor({ timeout: 15000 });

  const risksAfterReport = await apiRequest("/api/risks", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const reportRisk = risksAfterReport.find((item) => item.sourceNo === createdReport.reportNo);
  assert.ok(reportRisk, "报告转风险后应能找到来源编号对应的风险项");

  await adminSession.page.getByTestId("risk-from-audit-id").fill(auditFindingNo);
  await adminSession.page.getByTestId("risk-from-audit-submit").click();
  await adminSession.page.getByText("已转化为风险", { exact: false }).waitFor({ timeout: 15000 });

  const risksAfterAudit = await apiRequest("/api/risks", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const auditRisk = risksAfterAudit.find((item) => item.sourceNo === auditFindingNo);
  assert.ok(auditRisk, "审核问题转风险后应能找到来源编号对应的风险项");

  await adminSession.page.getByTestId(`risk-row-${manualRisk.riskNo}`).click();
  await adminSession.page.waitForTimeout(800);
  await adminSession.page.getByTestId("risk-assessment-severity").selectOption("5");
  await adminSession.page.getByTestId("risk-assessment-likelihood").selectOption("4");
  await adminSession.page.getByTestId("risk-assessment-submit").click();
  await adminSession.page.getByText("已提交评估", { exact: false }).waitFor({ timeout: 15000 });

  const assessedRisk = await apiRequest(`/api/risks/${manualRisk.riskNo}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(assessedRisk.riskStatus, "APPROVAL_PENDING", "高风险评估后应进入 APPROVAL_PENDING");

  const managerSession = await createSession(browser, "cargo.manager", managerToken);
  await managerSession.page.goto(`${FRONTEND_URL}/#/risk/register`, { waitUntil: "networkidle" });
  await managerSession.page.locator("h1", { hasText: "风险台账" }).waitFor({ timeout: 15000 });
  await managerSession.page.getByTestId(`risk-row-${manualRisk.riskNo}`).click();
  await managerSession.page.waitForTimeout(800);
  await managerSession.page.getByTestId("risk-approval-comment").fill("Playwright 验收：高风险审批通过");
  await managerSession.page.getByTestId("risk-approval-approve").click();
  await managerSession.page.getByText("已通过高风险审批", { exact: false }).waitFor({ timeout: 15000 });

  const approvedRisk = await apiRequest(`/api/risks/${manualRisk.riskNo}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(approvedRisk.riskStatus, "ACTION_PENDING", "审批通过后风险应进入 ACTION_PENDING");

  await adminSession.page.screenshot({ path: path.join(OUTPUT_DIR, `risk-register-admin-${runId}.png`), fullPage: true });
  await managerSession.page.screenshot({ path: path.join(OUTPUT_DIR, `risk-register-manager-${runId}.png`), fullPage: true });
  await fs.writeFile(
    path.join(OUTPUT_DIR, `summary-${runId}.json`),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        manualRiskNo: manualRisk.riskNo,
        reportRiskNo: reportRisk.riskNo,
        auditRiskNo: auditRisk.riskNo,
        reportNo: createdReport.reportNo,
        auditFindingNo,
        finalStatus: approvedRisk.riskStatus,
      },
      null,
      2,
    ),
    "utf8",
  );

  await adminSession.context.close();
  await managerSession.context.close();
  await browser.close();
  console.log(`risk register passed: ${manualRisk.riskNo}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


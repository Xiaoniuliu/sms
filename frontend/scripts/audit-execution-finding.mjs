import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = "http://localhost:4174";
const BACKEND_URL = "http://localhost:8080";
const PASSWORD = "admin123";
const OUTPUT_DIR = "D:/sms/target/playwright-audit-execution";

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

async function main() {
  await ensureDir(OUTPUT_DIR);
  const runId = Date.now().toString().slice(-6);
  const templateName = `执行模板-${runId}`;
  const planTitle = `执行计划-${runId}`;
  const executionTitle = `现场检查-${runId}`;
  const findingTitle = `审核问题-${runId}`;

  const adminToken = await login("sms.admin");

  const template = await apiRequest("/api/audits/templates", {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      templateName,
      templateType: "现场检查",
      applicableScope: "货运操作中心",
      description: "用于 Playwright 现场检查验收",
      items: [{ itemTitle: "检查防护围挡", itemRequirement: "围挡应完整有效" }],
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
      description: "用于 Playwright 审核执行验收",
    }),
  });

  await apiRequest(`/api/audits/plans/${plan.planNo}/release`, {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ comment: "发布执行计划" }),
  });

  const browser = await chromium.launch({ headless: true });
  const { context, page } = await createSession(browser, "sms.admin", adminToken);

  await page.goto(`${FRONTEND_URL}/#/audit/executions`, { waitUntil: "networkidle" });
  await page.getByTestId("audit-execution-plan").waitFor({ timeout: 15000 });
  await page.getByTestId("audit-execution-plan").selectOption(plan.planNo);
  await page.getByTestId("audit-execution-template").selectOption(template.templateNo);
  await page.getByTestId("audit-execution-title").fill(executionTitle);
  await page.getByTestId("audit-execution-create").click();
  await waitForSuccess(page);

  const executions = await apiRequest("/api/audits/executions", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const execution = executions.find((item) => item.executionTitle === executionTitle);
  assert.ok(execution, "应能找到新建的现场检查");

  await page.getByTestId(`audit-execution-row-${execution.executionNo}`).click();
  await page.getByTestId("audit-execution-start").click();
  await waitForSuccess(page);

  const detail = await apiRequest(`/api/audits/executions/${execution.executionNo}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const firstItem = detail.items[0];
  assert.ok(firstItem?.itemNo, "现场检查应生成检查项");

  await page.getByTestId(`audit-execution-item-${firstItem.itemNo}`).click();
  await page.getByTestId("audit-execution-item-result").selectOption("NON_CONFORMING");
  await page.getByTestId("audit-execution-item-save").click();
  await waitForSuccess(page);

  await page.getByTestId("audit-finding-title").fill(findingTitle);
  await page.getByTestId("audit-finding-level").selectOption("MAJOR");
  await page.getByTestId("audit-finding-responsible").selectOption("cargo.supervisor");
  await page.getByTestId("audit-finding-manager").selectOption("cargo.officelead");
  await page.getByTestId("audit-finding-create").click();
  await waitForSuccess(page);

  await page.getByTestId("audit-execution-finish").click();
  await waitForSuccess(page);

  const findings = await apiRequest("/api/audits/findings", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const finding = findings.find((item) => item.findingTitle === findingTitle);
  assert.ok(finding, "应能找到新建的审核问题");
  assert.equal(finding.findingStatus, "OPEN", "新建审核问题状态应为 OPEN");

  await page.screenshot({ path: path.join(OUTPUT_DIR, `audit-execution-${runId}.png`), fullPage: true });
  await fs.writeFile(
    path.join(OUTPUT_DIR, `summary-${runId}.json`),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        planNo: plan.planNo,
        executionNo: execution.executionNo,
        findingNo: finding.findingNo,
      },
      null,
      2,
    ),
    "utf8",
  );

  await context.close();
  await browser.close();
  console.log(`audit execution/finding passed: ${finding.findingNo}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


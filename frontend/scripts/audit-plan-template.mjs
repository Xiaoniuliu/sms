import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = "http://localhost:4174";
const BACKEND_URL = "http://localhost:8080";
const PASSWORD = "admin123";
const OUTPUT_DIR = "D:/sms/target/playwright-audit-plan-template";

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
  const templateName = `审核模板-${runId}`;
  const copiedTemplateName = `${templateName}-复制`;
  const planTitle = `审核计划-${runId}`;

  const adminToken = await login("sms.admin");
  const browser = await chromium.launch({ headless: true });
  const { context, page } = await createSession(browser, "sms.admin", adminToken);

  await page.goto(`${FRONTEND_URL}/#/audit/templates`, { waitUntil: "networkidle" });
  await page.getByTestId("audit-template-name").waitFor({ timeout: 15000 });
  await page.getByTestId("audit-template-name").fill(templateName);
  await page.getByTestId("audit-template-item-title").fill("检查现场防护设施");
  await page.getByTestId("audit-template-submit").click();
  await waitForSuccess(page);

  const templates = await apiRequest("/api/audits/templates", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const createdTemplate = templates.find((item) => item.templateName === templateName);
  assert.ok(createdTemplate, "应能找到新建的检查模板");
  assert.equal(createdTemplate.itemCount, 1, "新建模板应包含 1 个检查项");

  await page.getByTestId("audit-template-copy-name").fill(copiedTemplateName);
  await page.getByTestId("audit-template-copy").click();
  await waitForSuccess(page);

  const templatesAfterCopy = await apiRequest("/api/audits/templates", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const copiedTemplate = templatesAfterCopy.find((item) => item.templateName === copiedTemplateName);
  assert.ok(copiedTemplate, "应能找到复制后的检查模板");

  await page.getByTestId("audit-template-disable").click();
  await waitForSuccess(page);
  let copiedDetail = await apiRequest(`/api/audits/templates`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const disabledTemplate = copiedDetail.find((item) => item.templateNo === copiedTemplate.templateNo);
  assert.equal(disabledTemplate?.templateStatus, "DISABLED", "复制模板停用后状态应为 DISABLED");

  await page.getByTestId("audit-template-enable").click();
  await waitForSuccess(page);
  copiedDetail = await apiRequest(`/api/audits/templates`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const enabledTemplate = copiedDetail.find((item) => item.templateNo === copiedTemplate.templateNo);
  assert.equal(enabledTemplate?.templateStatus, "ACTIVE", "复制模板重新启用后状态应为 ACTIVE");

  await page.goto(`${FRONTEND_URL}/#/audit/plans`, { waitUntil: "networkidle" });
  await page.getByTestId("audit-plan-title").waitFor({ timeout: 15000 });
  await page.getByTestId("audit-plan-title").fill(planTitle);
  await page.getByTestId("audit-plan-type").selectOption("专项");
  await page.getByTestId("audit-plan-template").selectOption(createdTemplate.templateNo);
  await page.getByTestId("audit-plan-department").selectOption("CARGO-HANDLING");
  await page.getByTestId("audit-plan-owner").selectOption("sms.admin");
  await page.getByTestId("audit-plan-submit").click();
  await waitForSuccess(page);

  const plans = await apiRequest("/api/audits/plans", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const createdPlan = plans.find((item) => item.planTitle === planTitle);
  assert.ok(createdPlan, "应能找到新建的审核计划");
  assert.equal(createdPlan.planStatus, "DRAFT", "新建审核计划状态应为 DRAFT");

  await page.getByTestId(`audit-plan-row-${createdPlan.planNo}`).click();
  await page.getByTestId("audit-plan-release").click();
  await waitForSuccess(page);

  const releasedPlans = await apiRequest("/api/audits/plans", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const releasedPlan = releasedPlans.find((item) => item.planNo === createdPlan.planNo);
  assert.equal(releasedPlan?.planStatus, "RELEASED", "发布后审核计划状态应为 RELEASED");

  await page.screenshot({ path: path.join(OUTPUT_DIR, `audit-plan-template-${runId}.png`), fullPage: true });
  await fs.writeFile(
    path.join(OUTPUT_DIR, `summary-${runId}.json`),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        templateNo: createdTemplate.templateNo,
        copiedTemplateNo: copiedTemplate.templateNo,
        planNo: createdPlan.planNo,
      },
      null,
      2,
    ),
    "utf8",
  );

  await context.close();
  await browser.close();
  console.log(`audit plan/template passed: ${createdPlan.planNo}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


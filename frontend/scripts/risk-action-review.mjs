import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = "http://localhost:4174";
const BACKEND_URL = "http://localhost:8080";
const PASSWORD = "admin123";
const OUTPUT_DIR = "D:/sms/target/playwright-risk-actions";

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

async function poll(check, message, timeoutMs = 15000, intervalMs = 500) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    const result = await check();
    if (result) {
      return result;
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  throw new Error(message);
}

async function selectDateTime(page, testId) {
  await page.getByTestId(testId).click();
  await page.getByRole("button", { name: "今天" }).click();
  await page.getByRole("button", { name: "确认" }).click();
}

async function listRiskActions(token) {
  return apiRequest("/api/risks/actions", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

async function listRiskReviews(token) {
  return apiRequest("/api/risks/reviews", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

async function getRiskDetail(token, riskNo) {
  return apiRequest(`/api/risks/${encodeURIComponent(riskNo)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

async function waitForAction(token, predicate, message) {
  return poll(async () => {
    const actions = await listRiskActions(token);
    return actions.find(predicate) ?? null;
  }, message);
}

async function waitForRiskStatus(token, riskNo, expectedStatus) {
  return poll(async () => {
    const risk = await getRiskDetail(token, riskNo);
    return risk.riskStatus === expectedStatus ? risk : null;
  }, `risk ${riskNo} did not reach ${expectedStatus}`);
}

async function main() {
  await ensureDir(OUTPUT_DIR);
  const runId = Date.now().toString().slice(-6);
  const riskTitle = `风险措施样例-${runId}`;
  const actionTitle = `控制措施-${runId}`;

  const adminToken = await login("sms.admin");
  const supervisorToken = await login("cargo.supervisor");
  const managerToken = await login("cargo.manager");

  const createdRisk = await apiRequest("/api/risks", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      riskTitle,
      description: "Playwright 验收：控制措施、验证、复评、归档",
      departmentCode: "CARGO-HANDLING",
      ownerUsername: "cargo.supervisor",
      managerUsername: "cargo.manager",
    }),
  });

  await apiRequest(`/api/risks/${createdRisk.riskNo}/assessments`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      severityScore: 5,
      likelihoodScore: 4,
      assessmentComment: "Playwright 验收：高风险进入审批",
    }),
  });

  await apiRequest(`/api/risks/${createdRisk.riskNo}/approve`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${managerToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      approved: true,
      comment: "Playwright 验收：审批通过进入措施阶段",
    }),
  });

  const browser = await chromium.launch({ headless: true });
  const adminSession = await createSession(browser, "sms.admin", adminToken);
  const supervisorSession = await createSession(browser, "cargo.supervisor", supervisorToken);
  const managerSession = await createSession(browser, "cargo.manager", managerToken);

  await adminSession.page.goto(`${FRONTEND_URL}/#/risk/actions`, { waitUntil: "networkidle" });
  await adminSession.page.getByTestId("risk-action-risk-select").waitFor({ timeout: 15000 });
  await poll(
    async () => (await adminSession.page.getByTestId("risk-action-risk-select").locator("option").count()) > 1,
    "risk action create form options did not load",
  );
  await adminSession.page.getByTestId("risk-action-risk-select").selectOption(createdRisk.riskNo);
  await adminSession.page.getByTestId("risk-action-title").fill(actionTitle);
  await adminSession.page.locator("textarea").first().fill("Playwright 验收：现场优化与验证");
  await adminSession.page.getByTestId("risk-action-responsible").selectOption("cargo.supervisor");
  await adminSession.page.getByTestId("risk-action-verifier").selectOption("cargo.manager");
  await selectDateTime(adminSession.page, "risk-action-due-date");
  await adminSession.page.getByTestId("risk-action-create-submit").click();

  const createdAction = await waitForAction(
    adminToken,
    (item) => item.actionTitle === actionTitle && item.riskNo === createdRisk.riskNo,
    "created risk action not found",
  );

  await supervisorSession.page.goto(`${FRONTEND_URL}/#/risk/actions`, { waitUntil: "networkidle" });
  await supervisorSession.page.getByTestId(`risk-action-row-${createdAction.actionNo}`).waitFor({ timeout: 15000 });
  await supervisorSession.page.getByTestId(`risk-action-row-${createdAction.actionNo}`).click();
  await supervisorSession.page.getByTestId("risk-action-result").fill("Playwright 验收：已完成现场控制措施并提交执行结果");
  await supervisorSession.page.getByTestId("risk-action-submit-result").click();

  const submittedAction = await waitForAction(
    managerToken,
    (item) => item.actionNo === createdAction.actionNo && item.actionStatus === "RESULT_SUBMITTED",
    "risk action result was not submitted",
  );
  assert.equal(submittedAction.actionStatus, "RESULT_SUBMITTED");

  await managerSession.page.goto(`${FRONTEND_URL}/#/risk/actions`, { waitUntil: "networkidle" });
  await managerSession.page.getByTestId(`risk-action-row-${createdAction.actionNo}`).waitFor({ timeout: 15000 });
  await managerSession.page.getByTestId(`risk-action-row-${createdAction.actionNo}`).click();
  await managerSession.page
    .getByTestId("risk-action-verify-pass")
    .locator("xpath=ancestor::div[contains(@class,'rounded-2xl')]//textarea")
    .fill("Playwright 验收：控制措施有效");
  await managerSession.page.getByTestId("risk-action-verify-pass").click();

  const reassessingRisk = await waitForRiskStatus(adminToken, createdRisk.riskNo, "REASSESSING");
  assert.equal(reassessingRisk.riskStatus, "REASSESSING");

  await managerSession.page.goto(`${FRONTEND_URL}/#/risk/reviews`, { waitUntil: "networkidle" });
  await managerSession.page.getByTestId(`risk-review-risk-${createdRisk.riskNo}`).waitFor({ timeout: 15000 });
  await managerSession.page.getByTestId(`risk-review-risk-${createdRisk.riskNo}`).click();
  await managerSession.page.getByTestId("risk-review-severity").selectOption("2");
  await managerSession.page.getByTestId("risk-review-likelihood").selectOption("2");
  await managerSession.page.getByTestId("risk-review-conclusion").fill("Playwright 验收：残余风险可接受，建议归档");
  await managerSession.page.getByTestId("risk-review-archive-recommended").check();
  await managerSession.page.getByTestId("risk-review-submit").click();

  const createdReview = await poll(async () => {
    const reviews = await listRiskReviews(adminToken);
    return reviews.find((item) => item.riskNo === createdRisk.riskNo) ?? null;
  }, "risk review was not created");
  assert.equal(createdReview.riskNo, createdRisk.riskNo);

  await adminSession.page.goto(`${FRONTEND_URL}/#/risk/reviews`, { waitUntil: "networkidle" });
  await adminSession.page.getByTestId(`risk-review-risk-${createdRisk.riskNo}`).waitFor({ timeout: 15000 });
  await adminSession.page.getByTestId(`risk-review-risk-${createdRisk.riskNo}`).click();
  await adminSession.page.getByTestId("risk-archive-comment").fill("Playwright 验收：风险闭环完成，执行归档");
  await adminSession.page.getByTestId("risk-archive-submit").click();

  const archivedRisk = await waitForRiskStatus(adminToken, createdRisk.riskNo, "ARCHIVED");
  assert.equal(archivedRisk.riskStatus, "ARCHIVED");

  await adminSession.page.screenshot({ path: path.join(OUTPUT_DIR, `risk-actions-admin-${runId}.png`), fullPage: true });
  await managerSession.page.screenshot({ path: path.join(OUTPUT_DIR, `risk-actions-manager-${runId}.png`), fullPage: true });
  await fs.writeFile(
    path.join(OUTPUT_DIR, `summary-${runId}.json`),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        riskNo: createdRisk.riskNo,
        actionNo: createdAction.actionNo,
        reviewNo: createdReview.reviewNo,
        finalRiskStatus: archivedRisk.riskStatus,
      },
      null,
      2,
    ),
    "utf8",
  );

  await adminSession.context.close();
  await supervisorSession.context.close();
  await managerSession.context.close();
  await browser.close();
  console.log(`risk action and review passed: ${createdRisk.riskNo}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


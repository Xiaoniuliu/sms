import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = "http://localhost:5173";
const BACKEND_URL = "http://localhost:8080";
const OUTPUT_DIR = "D:/sms/target/playwright-full-audit";
const PASSWORD = "Sms@123456";
const RUN_ID = new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);

const TEMP_ROOT_ORG_CODE = `PWROOT${RUN_ID.slice(-6)}`;
const TEMP_CHILD_ORG_CODE = `PWOFF${RUN_ID.slice(-6)}`;
const TEMP_USERNAME = `pw.user.${RUN_ID.slice(-6)}`;
const TEMP_USER_DISPLAY = `\u5de1\u68c0\u7528\u6237${RUN_ID.slice(-4)}`;
const TEMP_USER_EMPLOYEE_NO = `PW${RUN_ID.slice(-6)}`;
const REJECT_TITLE = `\u5de1\u68c0\u9a73\u56de\u62a5\u544a-${RUN_ID}`;
const HAPPY_TITLE = `\u5de1\u68c0\u95ed\u73af\u62a5\u544a-${RUN_ID}`;

const TEXT = {
  enterSystem: "\u8fdb\u5165\u7cfb\u7edf",
  cancel: "\u53d6\u6d88",
  confirmCreate: "\u786e\u8ba4\u65b0\u589e",
  today: "\u4eca\u5929",
  confirm: "\u786e\u8ba4",
  submitVoluntary: "\u63d0\u4ea4\u81ea\u613f\u62a5\u544a",
  rejectReport: "\u9a73\u56de\u62a5\u544a",
  approveReview: "\u521d\u5ba1\u901a\u8fc7",
  assignDepartment: "\u5206\u6d3e\u8d23\u4efb\u90e8\u95e8",
  acceptTask: "\u786e\u8ba4\u63a5\u6536",
  internalAssign: "\u63d0\u4ea4\u5185\u90e8\u5206\u53d1",
  submitPlan: "\u63d0\u4ea4\u6574\u6539\u8ba1\u5212",
  approvePass: "\u5ba1\u6279\u901a\u8fc7",
  submitResult: "\u63d0\u4ea4\u6574\u6539\u7ed3\u679c",
  completionPass: "\u5b8c\u5de5\u901a\u8fc7",
  submitVerify: "\u63d0\u4ea4\u9a8c\u8bc1\u7ed3\u679c",
};

const ENGLISH_WARNING_TERMS = [
  "Mock",
  "RBAC",
  "Mermaid",
  "Rectification",
  "Department",
  "Report",
  "Workflow",
  "General Cargo",
  "CLASS ",
  "Occurrence Report",
  "Page 1",
];
const LOADING_WARNING_TERMS = ["正在加载任务详情", "正在加载报告详情", "正在加载当前页面数据"];

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function apiLogin(username) {
  const response = await fetch(`${BACKEND_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password: PASSWORD }),
  });
  const body = await response.json();
  if (!response.ok || !body?.success) {
    throw new Error(`Login failed for ${username}: ${body?.message ?? response.statusText}`);
  }
  return body.data.token;
}

async function apiRequest(token, method, apiPath, payload) {
  const response = await fetch(`${BACKEND_URL}/api${apiPath}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.success) {
    throw new Error(`${method} ${apiPath} failed: ${body?.message ?? response.statusText}`);
  }
  return body.data;
}

async function createSession(browser, username) {
  const token = await apiLogin(username);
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
  return { context, page, token, username };
}

async function createPublicSession(browser) {
  const context = await browser.newContext({
    baseURL: FRONTEND_URL,
    viewport: { width: 1600, height: 1200 },
  });
  const page = await context.newPage();
  return { context, page };
}

async function gotoHash(page, hash) {
  await page.goto(`${FRONTEND_URL}/${hash}`, { waitUntil: "networkidle" });
  await waitForPageReady(page, hash);
}

async function waitForPageReady(page, hash) {
  const settingsHashes = new Set([
    "#/organizations",
    "#/users",
    "#/roles",
    "#/dictionaries",
    "#/number-rules",
    "#/operation-logs",
    "#/message-templates",
  ]);

  if (settingsHashes.has(hash)) {
    await page
      .waitForFunction(() => !document.body.innerText.includes("正在加载当前页面数据"), undefined, {
        timeout: 15000,
      })
      .catch(() => null);
    await page.waitForTimeout(500);
    return;
  }

  if (hash === "#/flow-showcase") {
    await page
      .waitForFunction(() => document.querySelectorAll("svg").length > 3, undefined, {
        timeout: 15000,
      })
      .catch(() => null);
    await page.waitForTimeout(500);
    return;
  }

  const detailHashes = new Set(["#/my-reports", "#/report-center", "#/rectification-tasks", "#/department-workbench", "#/safety-verification"]);
  if (detailHashes.has(hash)) {
    await page
      .waitForFunction(
        () =>
          !document.body.innerText.includes("正在加载任务详情") &&
          !document.body.innerText.includes("正在加载报告详情") &&
          !document.body.innerText.includes("正在加载当前页面数据"),
        undefined,
        {
          timeout: 15000,
        },
      )
      .catch(() => null);
    await page.waitForTimeout(500);
    return;
  }

  await page.waitForTimeout(350);
}

async function capture(page, name) {
  const screenshotPath = path.join(OUTPUT_DIR, `${name}.png`);
  const textPath = path.join(OUTPUT_DIR, `${name}.txt`);
  const text = await page.locator("body").innerText();
  await page.screenshot({ path: screenshotPath, fullPage: true });
  await fs.writeFile(textPath, text, "utf8");
  return text;
}

function collectWarnings(text, allowMandatory = false) {
  const warnings = LOADING_WARNING_TERMS.filter((term) => text.includes(term));
  if (allowMandatory) {
    return warnings;
  }
  return [...warnings, ...ENGLISH_WARNING_TERMS.filter((term) => text.includes(term))];
}

function pushScreen(summary, name, text, extra = {}) {
  summary.screens.push({
    name,
    warnings: collectWarnings(text, Boolean(extra.allowMandatory)),
    ...extra,
  });
}

async function uiLoginAdmin(browser, summary) {
  const context = await browser.newContext({
    baseURL: FRONTEND_URL,
    viewport: { width: 1600, height: 1200 },
  });
  const page = await context.newPage();
  await gotoHash(page, "");
  await page.locator("input").nth(0).fill("sms.admin");
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: new RegExp(TEXT.enterSystem) }).click();
  await page.waitForURL(/#\/workbench$/, { timeout: 15000 });
  const text = await capture(page, "login-admin-ui");
  pushScreen(summary, "login-admin-ui", text, { username: "sms.admin" });
  return { context, page, username: "sms.admin" };
}

async function coverRoutes(session, routes, summary, prefix, allowMandatory = false) {
  for (const route of routes) {
    await gotoHash(session.page, route.hash);
    const text = await capture(session.page, `${prefix}-${route.name}`);
    pushScreen(summary, `${prefix}-${route.name}`, text, {
      hash: route.hash,
      username: session.username,
      allowMandatory: allowMandatory || route.hash.includes("mandatory-report"),
    });
  }
}

async function closeDrawer(page) {
  const cancelButton = page.getByRole("button", { name: TEXT.cancel, exact: true });
  if (await cancelButton.count()) {
    await cancelButton.last().click();
    await page.waitForTimeout(300);
    return;
  }
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
}

async function waitForDrawerToClose(page) {
  await page
    .locator('[data-testid="organization-form-org-code"], [data-testid="user-form-username"]')
    .first()
    .waitFor({ state: "hidden", timeout: 10000 })
    .catch(() => null);
  await page.waitForTimeout(250);
}

async function openAndCaptureDrawer(page, hash, opener, screenName) {
  await gotoHash(page, hash);
  await opener();
  const text = await capture(page, screenName);
  await closeDrawer(page);
  return text;
}

async function createOrganizationThroughUi(page, code, name, parentCode = "") {
  await gotoHash(page, "#/organizations");
  if (parentCode) {
    await page.getByText(parentCode, { exact: false }).first().click();
    await page.waitForTimeout(300);
    await page.getByTestId("organization-create-child").click();
  } else {
    await page.getByTestId("organization-create-root").click();
  }
  await page.getByTestId("organization-form-org-code").fill(code);
  await page.getByTestId("organization-form-org-name").fill(name);
  if (parentCode) {
    const parentSelect = page.getByTestId("organization-form-parent-code");
    if ((await parentSelect.inputValue()) !== parentCode) {
      await parentSelect.selectOption(parentCode);
    }
  }
  await page.getByRole("button", { name: TEXT.confirmCreate, exact: true }).click();
  await waitForDrawerToClose(page);
  await page.getByText(code, { exact: false }).first().waitFor({ timeout: 10000 });
}

async function createUserThroughUi(page, options) {
  await gotoHash(page, "#/users");
  await page.getByTestId("user-create").click();
  await page.getByTestId("user-form-username").fill(options.username);
  await page.getByTestId("user-form-display-name").fill(options.displayName);
  await page.getByTestId("user-form-employee-no").fill(options.employeeNo);
  await page.getByTestId("user-form-password").fill(PASSWORD);
  await page.getByTestId("user-form-org-code").selectOption(options.orgCode);
  await page.getByTestId("user-form-post-name").fill("\u5de1\u68c0\u5c97\u4f4d");
  await page.getByTestId("user-form-mobile").fill("13900000000");
  await page.getByTestId("user-form-email").fill(`${options.username}@example.com`);
  await page.getByTestId("user-form-role-REPORTER").check();
  await page.getByRole("button", { name: TEXT.confirmCreate, exact: true }).click();
  await waitForDrawerToClose(page);
  await page.getByText(options.displayName, { exact: false }).first().waitFor({ timeout: 10000 });
}

async function submitVoluntaryReportViaUi(page, title, description) {
  await gotoHash(page, "#/voluntary-report");
  await page.locator("input:visible").nth(0).fill(title);
  await page.getByRole("button", { name: new RegExp(`\\u53d1\\u751f\\u65f6\\u95f4|\\u8bf7\\u9009\\u62e9\\u53d1\\u751f\\u65f6\\u95f4`) }).first().click();
  await page.getByRole("button", { name: TEXT.today }).click();
  await page.getByRole("button", { name: TEXT.confirm, exact: true }).click();
  await page.locator("input:visible").nth(1).fill("CK2025");
  await page.locator("input:visible").nth(2).fill("\u8d27\u7ad9\u4f5c\u4e1a\u533a");
  await page.locator("textarea:visible").nth(0).fill(description);
  await page.getByRole("button", { name: new RegExp(TEXT.submitVoluntary) }).click();
  await page.waitForTimeout(800);
  const body = await page.locator("body").innerText();
  const reportNo = body.match(/SR-\d{6}-\d{4}/)?.[0];
  assert.ok(reportNo, "Unable to extract report number from submit result");
  return reportNo;
}

async function selectReportInCenter(page, reportNo) {
  await gotoHash(page, "#/report-center");
  await page.getByText(reportNo, { exact: false }).first().click();
  await page.waitForTimeout(500);
}

async function rejectReportViaUi(page, reportNo) {
  await selectReportInCenter(page, reportNo);
  await page.locator("textarea:visible").nth(0).fill("\u5de1\u68c0\u9a73\u56de\uff1a\u7528\u4e8e\u9a8c\u8bc1\u62a5\u544a\u4eba\u53ef\u4ee5\u7ee7\u7eed\u67e5\u770b\u672c\u4eba\u62a5\u544a\u548c\u9a73\u56de\u72b6\u6001\u3002");
  await page.getByRole("button", { name: new RegExp(TEXT.rejectReport) }).click();
  await page.waitForTimeout(800);
}

async function approveAndAssignReportViaUi(page, reportNo, orgCode, contactUserId, managerUserId) {
  await selectReportInCenter(page, reportNo);
  await page.locator("textarea:visible").nth(0).fill("\u5de1\u68c0\u901a\u8fc7\uff1a\u8fdb\u5165\u90e8\u95e8\u5904\u7406\u6d41\u8f6c\u3002");
  await page.getByRole("button", { name: new RegExp(TEXT.approveReview) }).click();
  await page.waitForTimeout(800);

  const selects = page.locator("select:visible");
  const selectCount = await selects.count();
  assert.ok(selectCount >= 3, "Report center assign area selects are missing");
  await selects.nth(selectCount - 3).selectOption(orgCode);
  await selects.nth(selectCount - 2).selectOption(String(contactUserId));
  await selects.nth(selectCount - 1).selectOption(String(managerUserId));
  await page.locator("textarea:visible").last().fill("\u5de1\u68c0\u5206\u6d3e\uff1a\u8bf7\u6309\u4e00\u671f\u53cc\u5ba1\u6279\u6d41\u7a0b\u7ee7\u7eed\u63a8\u8fdb\u3002");
  await page.getByRole("button", { name: new RegExp(TEXT.assignDepartment) }).click();
  await page.waitForTimeout(1000);
}

async function selectTask(page, hash, taskNo) {
  await gotoHash(page, hash);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  await page.getByText(taskNo, { exact: false }).first().click();
  await page.waitForTimeout(600);
}

async function acceptTaskViaUi(page, taskNo) {
  await selectTask(page, "#/department-workbench", taskNo);
  await page.getByRole("button", { name: new RegExp(TEXT.acceptTask) }).click();
  await page.waitForTimeout(800);
}

async function internalAssignViaUi(page, taskNo, assigneeUserId, managerUserId) {
  await selectTask(page, "#/department-workbench", taskNo);
  const selects = page.locator("select:visible");
  const selectCount = await selects.count();
  assert.ok(selectCount >= 2, "Department workbench internal assign selects are missing");
  await selects.nth(selectCount - 2).selectOption(String(assigneeUserId));
  await selects.nth(selectCount - 1).selectOption(String(managerUserId));
  await page.locator("textarea:visible").nth(0).fill("\u5de1\u68c0\u5185\u90e8\u5206\u53d1\uff1a\u6307\u5b9a\u6574\u6539\u8d23\u4efb\u4eba\u548c\u90e8\u95e8\u8d1f\u8d23\u4eba\u3002");
  await page.getByRole("button", { name: new RegExp(TEXT.internalAssign) }).click();
  await page.waitForTimeout(1000);
}

async function submitPlanViaUi(page, taskNo) {
  await selectTask(page, "#/rectification-tasks", taskNo);
  await page.locator("textarea:visible").nth(0).fill("\u5de1\u68c0\u6574\u6539\u8ba1\u5212\uff1a\u5b8c\u6210\u73b0\u573a\u590d\u6838\u3001\u8865\u5145\u4f5c\u4e1a\u63d0\u793a\u5e76\u66f4\u65b0\u8bb0\u5f55\u3002");
  await page.locator("input:visible").last().fill("PLAN-EVIDENCE");
  await page.getByRole("button", { name: TEXT.submitPlan, exact: true }).click();
  await page.waitForTimeout(1000);
}

async function approvePlanViaUi(page, taskNo) {
  await selectTask(page, "#/department-workbench", taskNo);
  await page.locator("textarea:visible").nth(0).fill("\u5de1\u68c0\u5ba1\u6279\uff1a\u6574\u6539\u8ba1\u5212\u5408\u7406\uff0c\u540c\u610f\u5b9e\u65bd\u3002");
  await page.getByRole("button", { name: TEXT.approvePass, exact: true }).click();
  await page.waitForTimeout(1000);
}

async function submitResultViaUi(page, taskNo) {
  await selectTask(page, "#/rectification-tasks", taskNo);
  await page.locator("textarea:visible").nth(0).fill("\u5de1\u68c0\u6574\u6539\u7ed3\u679c\uff1a\u5df2\u5b8c\u6210\u73b0\u573a\u63d0\u793a\u8865\u5145\u3001\u8bb0\u5f55\u66f4\u65b0\u548c\u590d\u6838\u786e\u8ba4\u3002");
  await page.locator("input:visible").last().fill("RESULT-EVIDENCE");
  await page.getByRole("button", { name: TEXT.submitResult, exact: true }).click();
  await page.waitForTimeout(1000);
}

async function approveCompletionViaUi(page, taskNo) {
  await selectTask(page, "#/department-workbench", taskNo);
  await page.locator("textarea:visible").nth(0).fill("\u5de1\u68c0\u5ba1\u6279\uff1a\u6574\u6539\u7ed3\u679c\u8fbe\u5230\u5b8c\u5de5\u8981\u6c42\u3002");
  await page.getByRole("button", { name: TEXT.completionPass, exact: true }).click();
  await page.waitForTimeout(1000);
}

async function verifyPassViaUi(page, taskNo) {
  await selectTask(page, "#/safety-verification", taskNo);
  const selects = page.locator("select:visible");
  if ((await selects.count()) > 0) {
    await selects.last().selectOption("pass");
  }
  await page.locator("textarea:visible").nth(0).fill("\u5de1\u68c0\u9a8c\u8bc1\uff1a\u6574\u6539\u95ed\u73af\u5b8c\u6210\uff0c\u5141\u8bb8\u5173\u95ed\u5f52\u6863\u3002");
  await page.getByRole("button", { name: TEXT.submitVerify, exact: true }).click();
  await page.waitForTimeout(1000);
}

async function expectVisible(page, hash, text) {
  await gotoHash(page, hash);
  await page.getByText(text, { exact: false }).first().waitFor({ timeout: 10000 });
}

async function coverSettingsButtons(page, summary) {
  const rootText = await openAndCaptureDrawer(page, "#/organizations", () => page.getByTestId("organization-create-root").click(), "settings-organizations-root-drawer");
  pushScreen(summary, "settings-organizations-root-drawer", rootText, { username: "sms.admin", hash: "#/organizations" });

  const childText = await openAndCaptureDrawer(page, "#/organizations", () => page.getByTestId("organization-create-child").click(), "settings-organizations-child-drawer");
  pushScreen(summary, "settings-organizations-child-drawer", childText, { username: "sms.admin", hash: "#/organizations" });

  const userText = await openAndCaptureDrawer(page, "#/users", () => page.getByTestId("user-create").click(), "settings-users-create-drawer");
  pushScreen(summary, "settings-users-create-drawer", userText, { username: "sms.admin", hash: "#/users" });

  const roleText = await openAndCaptureDrawer(page, "#/roles", () => page.getByTestId("role-create").click(), "settings-roles-create-drawer");
  pushScreen(summary, "settings-roles-create-drawer", roleText, { username: "sms.admin", hash: "#/roles" });

  const dictTypeText = await openAndCaptureDrawer(page, "#/dictionaries", () => page.getByTestId("dict-type-create").click(), "settings-dict-type-create-drawer");
  pushScreen(summary, "settings-dict-type-create-drawer", dictTypeText, { username: "sms.admin", hash: "#/dictionaries" });

  const dictItemText = await openAndCaptureDrawer(page, "#/dictionaries", () => page.getByTestId("dict-item-create").click(), "settings-dict-item-create-drawer");
  pushScreen(summary, "settings-dict-item-create-drawer", dictItemText, { username: "sms.admin", hash: "#/dictionaries" });

  const ruleText = await openAndCaptureDrawer(page, "#/number-rules", () => page.getByTestId("number-rule-create").click(), "settings-number-rule-create-drawer");
  pushScreen(summary, "settings-number-rule-create-drawer", ruleText, { username: "sms.admin", hash: "#/number-rules" });

  const templateText = await openAndCaptureDrawer(page, "#/message-templates", () => page.getByTestId("message-template-create").click(), "settings-message-template-create-drawer");
  pushScreen(summary, "settings-message-template-create-drawer", templateText, { username: "sms.admin", hash: "#/message-templates" });
}

async function runAudit() {
  await ensureDir(OUTPUT_DIR);
  const browser = await chromium.launch({ headless: true });
  const summary = {
    runId: RUN_ID,
    createdAt: new Date().toISOString(),
    screens: [],
    workflow: {},
  };

  try {
    const adminUi = await uiLoginAdmin(browser, summary);

    await coverRoutes(
      { ...adminUi, token: "", username: "sms.admin" },
      [
        { name: "admin-workbench", hash: "#/workbench" },
        { name: "admin-my-todos", hash: "#/my-todos" },
        { name: "admin-my-reports", hash: "#/my-reports" },
        { name: "admin-report-center", hash: "#/report-center" },
        { name: "admin-safety-verification", hash: "#/safety-verification" },
        { name: "admin-organizations", hash: "#/organizations" },
        { name: "admin-users", hash: "#/users" },
        { name: "admin-roles", hash: "#/roles" },
        { name: "admin-dictionaries", hash: "#/dictionaries" },
        { name: "admin-number-rules", hash: "#/number-rules" },
        { name: "admin-message-templates", hash: "#/message-templates" },
        { name: "admin-operation-logs", hash: "#/operation-logs" },
        { name: "admin-flow-showcase", hash: "#/flow-showcase" },
      ],
      summary,
      "coverage",
    );

    await coverSettingsButtons(adminUi.page, summary);

    const publicSession = await createPublicSession(browser);
    await gotoHash(publicSession.page, "#/public/anonymous-report");
    const anonymousText = await capture(publicSession.page, "public-anonymous-report");
    pushScreen(summary, "public-anonymous-report", anonymousText, { hash: "#/public/anonymous-report" });
    await publicSession.context.close();

    const adminSession = await createSession(browser, "sms.admin");
    const supervisorSession = await createSession(browser, "cargo.supervisor");
    const contactSession = await createSession(browser, "cargo.contact");
    const managerSession = await createSession(browser, "cargo.manager");

    await coverRoutes(
      supervisorSession,
      [
        { name: "supervisor-workbench", hash: "#/workbench" },
        { name: "supervisor-my-todos", hash: "#/my-todos" },
        { name: "supervisor-my-reports", hash: "#/my-reports" },
        { name: "supervisor-voluntary", hash: "#/voluntary-report" },
        { name: "supervisor-mandatory", hash: "#/mandatory-report" },
        { name: "supervisor-rectification", hash: "#/rectification-tasks" },
      ],
      summary,
      "coverage",
      true,
    );
    await coverRoutes(
      contactSession,
      [
        { name: "contact-workbench", hash: "#/workbench" },
        { name: "contact-my-todos", hash: "#/my-todos" },
        { name: "contact-report-center", hash: "#/report-center" },
        { name: "contact-department-workbench", hash: "#/department-workbench" },
      ],
      summary,
      "coverage",
    );
    await coverRoutes(
      managerSession,
      [
        { name: "manager-workbench", hash: "#/workbench" },
        { name: "manager-my-todos", hash: "#/my-todos" },
        { name: "manager-department-workbench", hash: "#/department-workbench" },
      ],
      summary,
      "coverage",
    );

    await createOrganizationThroughUi(adminUi.page, TEMP_ROOT_ORG_CODE, `\u5de1\u68c0\u5206\u516c\u53f8\u90e8\u95e8${RUN_ID.slice(-4)}`);
    await createOrganizationThroughUi(adminUi.page, TEMP_CHILD_ORG_CODE, `\u5de1\u68c0\u5904\u5ba4${RUN_ID.slice(-4)}`, TEMP_ROOT_ORG_CODE);
    await createUserThroughUi(adminUi.page, {
      username: TEMP_USERNAME,
      displayName: TEMP_USER_DISPLAY,
      employeeNo: TEMP_USER_EMPLOYEE_NO,
      orgCode: TEMP_CHILD_ORG_CODE,
    });
    summary.workflow.tempRootOrgCode = TEMP_ROOT_ORG_CODE;
    summary.workflow.tempChildOrgCode = TEMP_CHILD_ORG_CODE;
    summary.workflow.tempUsername = TEMP_USERNAME;

    const users = await apiRequest(adminSession.token, "GET", "/users");
    const contactUser = users.find((item) => item.username === "cargo.contact");
    const managerUser = users.find((item) => item.username === "cargo.manager");
    const supervisorUser = users.find((item) => item.username === "cargo.supervisor");
    assert.ok(contactUser && managerUser && supervisorUser, "Missing required workflow users");

    const rejectReportNo = await submitVoluntaryReportViaUi(
      supervisorSession.page,
      REJECT_TITLE,
      "\u5de1\u68c0\u9a73\u56de\u94fe\u8def\uff1a\u7528\u4e8e\u9a8c\u8bc1\u6211\u7684\u62a5\u544a\u3001\u7ba1\u7406\u5458\u5f85\u529e\u548c\u9a73\u56de\u540e\u56de\u770b\u72b6\u6001\u3002",
    );
    summary.workflow.rejectReportNo = rejectReportNo;
    await expectVisible(supervisorSession.page, "#/my-reports", rejectReportNo);
    await expectVisible(adminSession.page, "#/my-todos", rejectReportNo);
    await rejectReportViaUi(adminSession.page, rejectReportNo);
    const rejectedDetail = await apiRequest(adminSession.token, "GET", `/reports/${rejectReportNo}`);
    assert.equal(rejectedDetail.status, "VOIDED");
    await expectVisible(supervisorSession.page, "#/my-reports", rejectReportNo);

    const happyReportNo = await submitVoluntaryReportViaUi(
      supervisorSession.page,
      HAPPY_TITLE,
      "\u5de1\u68c0\u95ed\u73af\u94fe\u8def\uff1a\u7528\u4e8e\u9a8c\u8bc1\u5b89\u5168\u4fe1\u606f\u62a5\u544a\u4ece\u63d0\u4ea4\u5230\u5173\u95ed\u53ef\u5b8c\u6574\u8dd1\u901a\u3002",
    );
    summary.workflow.happyReportNo = happyReportNo;
    await expectVisible(supervisorSession.page, "#/my-reports", happyReportNo);
    await expectVisible(adminSession.page, "#/my-todos", happyReportNo);
    await approveAndAssignReportViaUi(adminSession.page, happyReportNo, contactUser.orgCode, contactUser.userId, managerUser.userId);

    const tasksAfterAssign = await apiRequest(contactSession.token, "GET", "/rectifications");
    const happyTask = tasksAfterAssign.find((item) => item.sourceNo === happyReportNo);
    assert.ok(happyTask, "Rectification task was not created after assignment");
    summary.workflow.happyTaskNo = happyTask.taskNo;

    await expectVisible(contactSession.page, "#/my-todos", happyReportNo);
    await acceptTaskViaUi(contactSession.page, happyTask.taskNo);
    await internalAssignViaUi(contactSession.page, happyTask.taskNo, supervisorUser.userId, managerUser.userId);
    await expectVisible(supervisorSession.page, "#/my-todos", happyTask.taskNo);

    await submitPlanViaUi(supervisorSession.page, happyTask.taskNo);
    await approvePlanViaUi(managerSession.page, happyTask.taskNo);
    await submitResultViaUi(supervisorSession.page, happyTask.taskNo);
    await approveCompletionViaUi(managerSession.page, happyTask.taskNo);
    await verifyPassViaUi(adminSession.page, happyTask.taskNo);

    const finalReport = await apiRequest(adminSession.token, "GET", `/reports/${happyReportNo}`);
    const finalTask = await apiRequest(adminSession.token, "GET", `/rectifications/${happyTask.taskNo}`);
    assert.equal(finalReport.status, "CLOSED");
    assert.equal(finalTask.status, "CLOSED");
    summary.workflow.finalReportStatus = finalReport.status;
    summary.workflow.finalTaskStatus = finalTask.status;

    await expectVisible(supervisorSession.page, "#/my-reports", happyReportNo);
    pushScreen(summary, "workflow-supervisor-my-reports", await capture(supervisorSession.page, "workflow-supervisor-my-reports"), {
      username: "cargo.supervisor",
      hash: "#/my-reports",
    });
    await gotoHash(adminSession.page, "#/report-center");
    pushScreen(summary, "workflow-admin-report-center-final", await capture(adminSession.page, "workflow-admin-report-center-final"), {
      username: "sms.admin",
      hash: "#/report-center",
    });
    await gotoHash(contactSession.page, "#/department-workbench");
    pushScreen(summary, "workflow-contact-department-workbench-final", await capture(contactSession.page, "workflow-contact-department-workbench-final"), {
      username: "cargo.contact",
      hash: "#/department-workbench",
    });
    await gotoHash(managerSession.page, "#/department-workbench");
    pushScreen(summary, "workflow-manager-department-workbench-final", await capture(managerSession.page, "workflow-manager-department-workbench-final"), {
      username: "cargo.manager",
      hash: "#/department-workbench",
    });
    await gotoHash(adminSession.page, "#/safety-verification");
    pushScreen(summary, "workflow-admin-safety-verification-final", await capture(adminSession.page, "workflow-admin-safety-verification-final"), {
      username: "sms.admin",
      hash: "#/safety-verification",
    });

    await fs.writeFile(path.join(OUTPUT_DIR, "summary.json"), JSON.stringify(summary, null, 2), "utf8");

    await adminUi.context.close();
    await adminSession.context.close();
    await supervisorSession.context.close();
    await contactSession.context.close();
    await managerSession.context.close();
  } finally {
    await browser.close();
  }
}

runAudit().catch((error) => {
  console.error(error);
  process.exit(1);
});

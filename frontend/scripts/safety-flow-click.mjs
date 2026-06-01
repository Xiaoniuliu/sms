import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = process.env.SMS_SAFETY_FLOW_FRONTEND_URL ?? "http://localhost:5173";
const BACKEND_URL = process.env.SMS_SAFETY_FLOW_BACKEND_URL ?? "http://localhost:8080";
const PASSWORD = process.env.SMS_SAFETY_FLOW_PASSWORD ?? "admin123";
const RECTIFICATION_ONLY = process.env.SMS_SAFETY_FLOW_RECTIFICATION_ONLY === "1";
const runId = new Date().toISOString().replace(/[:.]/g, "-");
const fileRunTag = runId.replace(/[^A-Za-z0-9-]+/g, "-").slice(0, 32);
const outputDir = path.resolve("D:/sms/target", `playwright-safety-flow-click-${runId}`);

const tokenCache = new Map();
const userCache = new Map();
const apiResponses = [];
const browserErrors = [];
const records = [];
const uiChecks = [];
const uiSubmissions = [];
let activeBrowser = null;
let uiCheckIndex = 0;
let uiSubmissionIndex = 0;

const forbiddenVisibleTokens = ["actionNo", "attachmentNo", "fileKey", "evidenceKey"];

const roleRoutes = [
  ["报告提交人", "cargo.supervisor", "#/my-reports", "reports"],
  ["信息管理员", "sms.admin", "#/reports/center", "reports"],
  ["系统接口人", "cargo.contact", "#/rectification/department", "rectification"],
  ["普通责任人", "cargo.supervisor", "#/rectification/tasks", "rectification"],
  ["处室负责人", "cargo.officelead", "#/rectification/department", "rectification"],
  ["安全处室负责人", "safety.officelead", "#/rectification/verification", "rectification"],
  ["系统负责人", "cargo.manager", "#/rectification/department", "rectification"],
  ["安全系统接口人", "safety.contact", "#/rectification/verification", "rectification"],
  ["安全审计员", "safety.auditor", "#/rectification/verification", "rectification"],
  ["安全系统负责人", "safety.owner", "#/rectification/verification", "rectification"],
];

function routeForPage(pageName) {
  if (pageName === "自愿报告") return ["#/my-reports", "reports"];
  if (pageName === "报告中心") return ["#/reports/center", "reports"];
  if (pageName === "整改任务台") return ["#/rectification/tasks", "rectification"];
  if (pageName === "安全侧处理") return ["#/rectification/verification", "rectification"];
  return ["#/rectification/department", "rectification"];
}

function safeName(value) {
  return String(value)
    .replace(/[^\p{Letter}\p{Number}._-]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function encoded(value) {
  return encodeURIComponent(value);
}

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function login(username) {
  if (tokenCache.has(username)) return tokenCache.get(username);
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

async function me(username) {
  if (userCache.has(username)) return userCache.get(username);
  const data = await api(username, "/api/auth/me");
  const normalized = { ...data, userId: String(data.userId) };
  userCache.set(username, normalized);
  return normalized;
}

async function api(username, pathName, init = {}) {
  const token = await login(username);
  const requestBody = typeof init.body === "string" ? init.body : "";
  const response = await fetch(`${BACKEND_URL}${pathName}`, {
    ...init,
    headers: {
      ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      Authorization: `Bearer ${token}`,
      ...(init.headers ?? {}),
    },
  });
  const body = await response.json().catch(() => null);
  apiResponses.push({ urlPart: pathName, status: response.status, body, requestBody });
  if (!response.ok || !body?.success) {
    throw new Error(`${username} ${init.method ?? "GET"} ${pathName} failed: ${response.status} ${body?.message ?? ""}`);
  }
  return body.data;
}

async function upload(username, businessType, businessNo, stage, fileName) {
  const form = new FormData();
  form.append("businessType", businessType);
  form.append("businessNo", businessNo);
  form.append("stage", stage);
  form.append("file", new Blob([`${stage} ${fileName}`], { type: "text/plain" }), fileName);
  const result = await api(username, "/api/files/upload", { method: "POST", body: form });
  if (!result?.attachmentNo) {
    throw new Error(`Upload did not return attachmentNo for ${stage}`);
  }
  return result.attachmentNo;
}

async function withAuthenticatedPage(username, callback) {
  if (!activeBrowser) {
    throw new Error("UI browser is not initialized");
  }
  const token = await login(username);
  const context = await activeBrowser.newContext({ viewport: { width: 1440, height: 1200 }, baseURL: FRONTEND_URL });
  await context.addInitScript(
    ({ account, tokenValue }) => {
      window.localStorage.setItem("sms.auth.username", account);
      window.localStorage.setItem("sms.auth.token", tokenValue);
    },
    { account: username, tokenValue: token },
  );
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error") browserErrors.push({ account: username, type: "console", text: message.text() });
  });
  page.on("pageerror", (error) => browserErrors.push({ account: username, type: "pageerror", text: String(error) }));
  page.on("response", (response) => {
    if (response.status() >= 400 && response.url().includes("/api/")) {
      browserErrors.push({ account: username, type: "response", status: response.status(), url: response.url() });
    }
  });
  try {
    return await callback(page);
  } finally {
    await context.close();
  }
}

async function checkUiBeforeAction({ role, account, pageName, buttons, action, businessNo, requireHandle = true }) {
  const [hash, type] = routeForPage(pageName);
  const index = String(++uiCheckIndex).padStart(2, "0");
  const handleTestId = type === "reports" ? "reports-handle-button" : "rectification-handle-button";
  const viewTestId = type === "reports" ? "reports-view-button" : "rectification-view-button";
  const screenshotName = `ui-${index}-${safeName(account)}-${safeName(action)}.png`;
  const textName = `ui-${index}-${safeName(account)}-${safeName(action)}.txt`;

  const result = await withAuthenticatedPage(account, async (page) => {
    await page.goto(`${FRONTEND_URL}/${hash}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);

    const firstRow = page.locator("tbody tr").first();
    const rowVisible = await firstRow.isVisible().catch(() => false);
    if (rowVisible) {
      await firstRow.click();
      await page.waitForTimeout(200);
    }
    const drawerAfterRowClick = await page.locator(".sms-action-drawer").first().isVisible().catch(() => false);
    if (drawerAfterRowClick) {
      throw new Error(`${account} ${pageName} row click opened drawer before ${action}`);
    }

    const viewButton = page.getByTestId(viewTestId).first();
    const handleButton = page.getByTestId(handleTestId).first();
    const viewVisible = await viewButton.isVisible().catch(() => false);
    const handleVisible = await handleButton.isVisible().catch(() => false);
    if (requireHandle && !handleVisible) {
      throw new Error(`${account} ${pageName} missing handle button before ${action} (${businessNo})`);
    }

    let drawerOpened = false;
    let drawerFooterPresent = false;
    let visibleActionText = "";
    if (handleVisible) {
      await handleButton.click();
      await page.waitForTimeout(500);
      const drawer = page.locator(".sms-action-drawer").first();
      drawerOpened = await drawer.isVisible().catch(() => false);
      drawerFooterPresent = await page.locator(".sms-action-drawer .semi-sidesheet-footer").first().isVisible().catch(() => false);
      visibleActionText = drawerOpened ? await drawer.innerText().catch(() => "") : "";
    } else if (viewVisible) {
      await viewButton.click();
      await page.waitForTimeout(500);
      drawerOpened = await page.locator(".sms-action-drawer").first().isVisible().catch(() => false);
    }

    const bodyText = await page.locator("body").innerText();
    const visibleLeaks = forbiddenVisibleTokens.filter((token) => bodyText.includes(token));
    if (visibleLeaks.length > 0) {
      throw new Error(`${account} ${pageName} exposes technical fields before ${action}: ${visibleLeaks.join(", ")}`);
    }

    const screenshot = path.join(outputDir, screenshotName);
    await page.screenshot({ path: screenshot, fullPage: true });
    await fs.writeFile(path.join(outputDir, textName), bodyText, "utf8");

    return {
      role,
      account,
      page: pageName,
      route: hash,
      businessNo,
      buttons,
      action,
      rowClickOnlySelected: rowVisible && !drawerAfterRowClick,
      viewVisible,
      handleVisible,
      drawerOpened,
      drawerFooterPresent,
      visibleLeaks,
      visibleActionText: visibleActionText.slice(0, 500),
      screenshot: screenshotName,
      text: textName,
    };
  });

  uiChecks.push(result);
  return result;
}

async function chooseSemiOption(page, testId, optionText) {
  await page.getByTestId(testId).click();
  const option = page.locator(".semi-select-option").filter({ hasText: optionText }).first();
  await option.waitFor({ state: "visible", timeout: 5000 }).catch(async (error) => {
    const options = await page.locator(".semi-select-option").allInnerTexts().catch(() => []);
    throw new Error(`未找到下拉选项 ${testId} / ${optionText}。当前可见选项：${options.join(" | ")}。${error.message}`);
  });
  await option.click();
}

async function flattenOrganizationUnits(username) {
  const data = await api(username, "/api/company-structure/tree");
  const flatten = (nodes) =>
    nodes.flatMap((node) => [
      {
        code: node.unitCode,
        name: node.unitName,
        type: node.unitType,
      },
      ...flatten(node.children ?? []),
    ]);
  return flatten(data ?? []);
}

async function departmentContactAssignmentTarget() {
  const [units, users] = await Promise.all([
    flattenOrganizationUnits("sms.admin"),
    api("sms.admin", "/api/users"),
  ]);
  const contact = (users ?? []).find((user) => user.username === "cargo.contact");
  if (!contact) {
    throw new Error("未找到账号 cargo.contact，无法完成责任分发视觉验收。");
  }
  const organization = units.find((unit) => unit.code === contact.orgCode);
  if (!organization) {
    throw new Error(`未找到 cargo.contact 所属组织 ${contact.orgCode}，无法完成责任分发视觉验收。`);
  }
  return {
    orgOptionText: organization.name,
    contactOptionText: contact.username,
  };
}

async function uploadDraftThroughUi(page, drawer, fileName, contextLabel) {
  const fileInputs = drawer.locator('input[type="file"]');
  const inputCount = await fileInputs.count();
  if (inputCount !== 1) {
    const debugScreenshot = `ui-upload-input-count-${safeName(contextLabel)}.png`;
    const debugText = `ui-upload-input-count-${safeName(contextLabel)}.txt`;
    await page.screenshot({ path: path.join(outputDir, debugScreenshot), fullPage: true });
    await fs.writeFile(path.join(outputDir, debugText), await page.locator("body").innerText(), "utf8");
    throw new Error(`${contextLabel} 动作上传入口数量应为 1，实际为 ${inputCount}，已保存 ${debugScreenshot} / ${debugText}`);
  }

  const responsePromise = page
    .waitForResponse((response) => response.url().includes("/api/files/upload") && response.request().method() === "POST", { timeout: 15000 })
    .catch((error) => error);
  await fileInputs.first().setInputFiles({
    name: fileName,
    mimeType: "text/plain",
    buffer: Buffer.from(`${contextLabel}\n${fileName}\n`, "utf8"),
  });
  const responseOrError = await responsePromise;
  if (responseOrError instanceof Error) {
    const debugScreenshot = `ui-upload-timeout-${safeName(contextLabel)}.png`;
    const debugText = `ui-upload-timeout-${safeName(contextLabel)}.txt`;
    await page.screenshot({ path: path.join(outputDir, debugScreenshot), fullPage: true });
    await fs.writeFile(path.join(outputDir, debugText), await page.locator("body").innerText(), "utf8");
    throw new Error(`${contextLabel} UI 上传未发出 /api/files/upload 请求，已保存 ${debugScreenshot} / ${debugText}: ${responseOrError.message}`);
  }

  const response = responseOrError;
  const body = await response.json().catch(() => null);
  apiResponses.push({ urlPart: "/api/files/upload", status: response.status(), body, requestBody: "ui-upload" });
  if (!response.ok() || !body?.success) {
    throw new Error(`${contextLabel} UI 上传失败：${response.status()} ${body?.message ?? ""}`);
  }

  const uploadedRow = drawer.getByTestId("sms-attachment-row").filter({ hasText: fileName }).first();
  await uploadedRow.waitFor({ state: "visible", timeout: 8000 }).catch(async (error) => {
    const debugScreenshot = `ui-upload-row-missing-${safeName(contextLabel)}.png`;
    const debugText = `ui-upload-row-missing-${safeName(contextLabel)}.txt`;
    await page.screenshot({ path: path.join(outputDir, debugScreenshot), fullPage: true });
    await fs.writeFile(path.join(outputDir, debugText), await page.locator("body").innerText(), "utf8");
    throw new Error(`${contextLabel} UI 上传后未在当前动作草稿区看到文件 ${fileName}，已保存 ${debugScreenshot} / ${debugText}: ${error.message}`);
  });
  const rowText = await uploadedRow.innerText();
  if (!rowText.includes("未提交") && !rowText.includes("DRAFT")) {
    throw new Error(`${contextLabel} UI 上传后当前动作区未显示草稿/未提交状态：${rowText}`);
  }
  return fileName;
}

async function findReportTableRow(page, reportNo, contextLabel) {
  const row = page.locator("tbody tr").filter({ hasText: reportNo }).first();
  await row.waitFor({ state: "visible", timeout: 8000 }).catch(async (error) => {
    const debugScreenshot = `ui-find-report-row-${safeName(contextLabel)}-${safeName(reportNo)}.png`;
    const debugText = `ui-find-report-row-${safeName(contextLabel)}-${safeName(reportNo)}.txt`;
    await page.screenshot({ path: path.join(outputDir, debugScreenshot), fullPage: true });
    await fs.writeFile(path.join(outputDir, debugText), await page.locator("body").innerText(), "utf8");
    throw new Error(`报告中心未找到目标报告行 ${reportNo}（${contextLabel}），已保存 ${debugScreenshot} / ${debugText}: ${error.message}`);
  });
  return row;
}

async function findRectificationTableRow(page, taskNo, contextLabel) {
  const row = page.locator("tbody tr").filter({ hasText: taskNo }).first();
  await row.waitFor({ state: "visible", timeout: 8000 }).catch(async (error) => {
    const debugScreenshot = `ui-find-rectification-row-${safeName(contextLabel)}-${safeName(taskNo)}.png`;
    const debugText = `ui-find-rectification-row-${safeName(contextLabel)}-${safeName(taskNo)}.txt`;
    await page.screenshot({ path: path.join(outputDir, debugScreenshot), fullPage: true });
    await fs.writeFile(path.join(outputDir, debugText), await page.locator("body").innerText(), "utf8");
    throw new Error(`整改工作台未找到目标任务行 ${taskNo}（${contextLabel}），已保存 ${debugScreenshot} / ${debugText}: ${error.message}`);
  });
  return row;
}

async function rejectReportThroughUi(reportNo, actionLabel) {
  const index = String(++uiSubmissionIndex).padStart(2, "0");
  const screenshotName = `ui-submit-${index}-sms-admin-review-reject-${safeName(reportNo)}.png`;
  const textName = `ui-submit-${index}-sms-admin-review-reject-${safeName(reportNo)}.txt`;

  const result = await withAuthenticatedPage("sms.admin", async (page) => {
    await page.goto(`${FRONTEND_URL}/#/reports/center`, { waitUntil: "networkidle" });
    const searchInput = page.getByPlaceholder("搜索报告编号、标题、阶段或来源");
    if (await searchInput.isVisible().catch(() => false)) {
      await searchInput.fill(reportNo);
      await page.waitForTimeout(700);
    }

    const firstRow = await findReportTableRow(page, reportNo, "review-reject");

    await firstRow.click();
    await page.waitForTimeout(200);
    const drawerAfterRowClick = await page.locator(".sms-action-drawer").first().isVisible().catch(() => false);
    if (drawerAfterRowClick) {
      throw new Error(`sms.admin 报告中心行单击直接打开抽屉：${reportNo}`);
    }

    await firstRow.getByTestId("reports-handle-button").click();
    const drawer = page.locator(".sms-action-drawer").first();
    await drawer.waitFor({ state: "visible", timeout: 5000 });
    await drawer.getByTestId("report-review-comment").fill(`真实 UI 点击初审无效关闭-${actionLabel}`);
    const uploadFileName = `02-review-reject-${safeName(actionLabel)}.txt`;
    await uploadDraftThroughUi(page, drawer, uploadFileName, `初审无效关闭-${reportNo}`);
    await page.getByTestId("sms-drawer-action-review-reject").click();

    const modal = page.locator(".semi-modal").first();
    await modal.waitFor({ state: "visible", timeout: 5000 }).catch(async (error) => {
      const debugScreenshot = `ui-submit-${index}-sms-admin-review-reject-no-modal-${safeName(reportNo)}.png`;
      const debugText = `ui-submit-${index}-sms-admin-review-reject-no-modal-${safeName(reportNo)}.txt`;
      await page.screenshot({ path: path.join(outputDir, debugScreenshot), fullPage: true });
      await fs.writeFile(path.join(outputDir, debugText), await page.locator("body").innerText(), "utf8");
      throw new Error(`UI 初审驳回未打开确认弹窗，已保存 ${debugScreenshot} / ${debugText}: ${error.message}`);
    });

    const responsePromise = page
      .waitForResponse((item) => item.url().includes(`/api/reports/${reportNo}/review`) && item.request().method() === "POST", { timeout: 10000 })
      .catch((error) => error);
    const modalText = await modal.innerText();
    if (!modalText.includes(uploadFileName)) {
      throw new Error(`UI 初审驳回确认弹窗未列出草稿附件文件名：${uploadFileName}`);
    }
    await page.locator(".semi-modal-footer button").filter({ hasText: "确认驳回" }).first().click();
    const responseOrError = await responsePromise;
    if (responseOrError instanceof Error) {
      const debugScreenshot = `ui-submit-${index}-sms-admin-review-reject-timeout-${safeName(reportNo)}.png`;
      const debugText = `ui-submit-${index}-sms-admin-review-reject-timeout-${safeName(reportNo)}.txt`;
      await page.screenshot({ path: path.join(outputDir, debugScreenshot), fullPage: true });
      await fs.writeFile(path.join(outputDir, debugText), await page.locator("body").innerText(), "utf8");
      throw new Error(`UI 初审驳回未发出 review 请求，已保存 ${debugScreenshot} / ${debugText}: ${responseOrError.message}`);
    }
    const response = responseOrError;
    const body = await response.json().catch(() => null);
    apiResponses.push({ urlPart: `/api/reports/${reportNo}/review`, status: response.status(), body, requestBody: "ui-submission" });
    if (!response.ok() || !body?.success) {
      throw new Error(`UI 初审驳回提交失败：${response.status()} ${body?.message ?? ""}`);
    }

    await page.waitForTimeout(600);
    const bodyText = await page.locator("body").innerText();
    const visibleLeaks = forbiddenVisibleTokens.filter((token) => bodyText.includes(token));
    if (visibleLeaks.length > 0) {
      throw new Error(`sms.admin UI 初审驳回后页面泄漏技术字段：${visibleLeaks.join(", ")}`);
    }
    await page.screenshot({ path: path.join(outputDir, screenshotName), fullPage: true });
    await fs.writeFile(path.join(outputDir, textName), bodyText, "utf8");

    return {
      role: "信息管理员",
      account: "sms.admin",
      page: "报告中心",
      action: "初审无效关闭 UI 提交",
      businessNo: reportNo,
      nextStatus: body.data?.nextStatus ?? "",
      responseStatus: response.status(),
      screenshot: screenshotName,
      text: textName,
      confirmText: modalText,
      uploadFileName,
    };
  });

  uiSubmissions.push(result);
  return { nextStatus: result.nextStatus };
}

async function approveReportThroughUi(reportNo, actionLabel, reviewOptions = {}) {
  const index = String(++uiSubmissionIndex).padStart(2, "0");
  const screenshotName = `ui-submit-${index}-sms-admin-review-approve-${safeName(actionLabel)}-${safeName(reportNo)}.png`;
  const textName = `ui-submit-${index}-sms-admin-review-approve-${safeName(actionLabel)}-${safeName(reportNo)}.txt`;

  const result = await withAuthenticatedPage("sms.admin", async (page) => {
    await page.goto(`${FRONTEND_URL}/#/reports/center`, { waitUntil: "networkidle" });
    const searchInput = page.getByPlaceholder("搜索报告编号、标题、阶段或来源");
    if (await searchInput.isVisible().catch(() => false)) {
      await searchInput.fill(reportNo);
      await page.waitForTimeout(700);
    }

    const firstRow = await findReportTableRow(page, reportNo, `review-approve-${actionLabel}`);
    await firstRow.click();
    await page.waitForTimeout(200);
    if (await page.locator(".sms-action-drawer").first().isVisible().catch(() => false)) {
      throw new Error(`sms.admin 报告中心初审通过行单击直接打开抽屉：${reportNo}`);
    }

    await firstRow.getByTestId("reports-handle-button").click();
    const drawer = page.locator(".sms-action-drawer").first();
    await drawer.waitFor({ state: "visible", timeout: 5000 });
    if (reviewOptions.startMandatoryReport) {
      await drawer.getByTestId("report-review-start-mandatory").click();
    }
    if (reviewOptions.startRiskAssessment) {
      await drawer.getByTestId("report-review-start-risk").click();
    }
    if (reviewOptions.startEventInvestigation) {
      await drawer.getByTestId("report-review-start-event").click();
    }
    await drawer.getByTestId("report-review-comment").fill(`真实 UI 点击初审通过-${actionLabel}`);
    const uploadFileName = `02-review-approve-${safeName(actionLabel)}-${fileRunTag}.txt`;
    await uploadDraftThroughUi(page, drawer, uploadFileName, `初审通过-${actionLabel}-${reportNo}`);
    await page.getByTestId("sms-drawer-action-review-approve").click();

    const modal = page.locator(".semi-modal").first();
    await modal.waitFor({ state: "visible", timeout: 5000 });
    const modalText = await modal.innerText();
    if (!modalText.includes(uploadFileName)) {
      throw new Error(`UI 初审通过确认弹窗未列出草稿附件文件名：${uploadFileName}`);
    }
    const responsePromise = page
      .waitForResponse((item) => item.url().includes(`/api/reports/${reportNo}/review`) && item.request().method() === "POST", { timeout: 10000 })
      .catch((error) => error);
    await page.locator(".semi-modal-footer button").filter({ hasText: "确认通过" }).first().click();
    const responseOrError = await responsePromise;
    if (responseOrError instanceof Error) {
      const debugScreenshot = `ui-submit-${index}-sms-admin-review-approve-timeout-${safeName(actionLabel)}-${safeName(reportNo)}.png`;
      const debugText = `ui-submit-${index}-sms-admin-review-approve-timeout-${safeName(actionLabel)}-${safeName(reportNo)}.txt`;
      await page.screenshot({ path: path.join(outputDir, debugScreenshot), fullPage: true });
      await fs.writeFile(path.join(outputDir, debugText), await page.locator("body").innerText(), "utf8");
      throw new Error(`UI 初审通过未发出 review 请求，已保存 ${debugScreenshot} / ${debugText}: ${responseOrError.message}`);
    }
    const response = responseOrError;
    const body = await response.json().catch(() => null);
    apiResponses.push({ urlPart: `/api/reports/${reportNo}/review`, status: response.status(), body, requestBody: "ui-submission" });
    if (!response.ok() || !body?.success) {
      throw new Error(`UI 初审通过提交失败：${response.status()} ${body?.message ?? ""}`);
    }

    await page.waitForTimeout(600);
    const bodyText = await page.locator("body").innerText();
    const visibleLeaks = forbiddenVisibleTokens.filter((token) => bodyText.includes(token));
    if (visibleLeaks.length > 0) {
      throw new Error(`sms.admin UI 初审通过后页面泄漏技术字段：${visibleLeaks.join(", ")}`);
    }
    await page.screenshot({ path: path.join(outputDir, screenshotName), fullPage: true });
    await fs.writeFile(path.join(outputDir, textName), bodyText, "utf8");

    return {
      role: "信息管理员",
      account: "sms.admin",
      page: "报告中心",
      action: `初审通过 UI 提交-${actionLabel}`,
      businessNo: reportNo,
      nextStatus: body.data?.nextStatus ?? "",
      linkedNo: body.data?.mandatoryReportNo ?? body.data?.riskNo ?? body.data?.eventNo ?? "",
      responseStatus: response.status(),
      screenshot: screenshotName,
      text: textName,
      confirmText: modalText,
      uploadFileName,
    };
  });

  uiSubmissions.push(result);
  return result;
}

async function submitRectificationThroughUi({
  username,
  role,
  pageName,
  taskNo,
  buttons,
  action,
  buttonKey,
  responsePath,
  textFields = [],
  selectFields = [],
  expectsUpload = true,
}) {
  const [hash] = routeForPage(pageName);
  const index = String(++uiSubmissionIndex).padStart(2, "0");
  const screenshotName = `ui-submit-${index}-${safeName(username)}-${safeName(action)}-${safeName(taskNo)}.png`;
  const textName = `ui-submit-${index}-${safeName(username)}-${safeName(action)}-${safeName(taskNo)}.txt`;
  const uploadFileName = `ui-action-${index}-${safeName(action)}-${fileRunTag}.txt`;

  const result = await withAuthenticatedPage(username, async (page) => {
    await page.goto(`${FRONTEND_URL}/${hash}`, { waitUntil: "networkidle" });
    const searchInput = page.getByPlaceholder("搜索整改编号、来源、标题或阶段");
    if (await searchInput.isVisible().catch(() => false)) {
      await searchInput.fill(taskNo);
      await page.waitForTimeout(700);
    }

    const firstRow = await findRectificationTableRow(page, taskNo, action);
    await firstRow.click();
    await page.waitForTimeout(200);
    if (await page.locator(".sms-action-drawer").first().isVisible().catch(() => false)) {
      throw new Error(`${username} ${pageName} 行单击直接打开抽屉：${taskNo}`);
    }

    await firstRow.getByTestId("rectification-handle-button").click();
    const drawer = page.locator(".sms-action-drawer").first();
    await drawer.waitFor({ state: "visible", timeout: 8000 });
    const actionButton = page.getByTestId(`sms-drawer-action-${buttonKey}`);
    await actionButton.waitFor({ state: "visible", timeout: 8000 });

    for (const field of textFields) {
      const input = drawer.getByTestId(field.testId);
      await input.waitFor({ state: "visible", timeout: 5000 });
      await input.fill(field.value);
    }
    for (const field of selectFields) {
      await drawer.getByTestId(field.testId).waitFor({ state: "visible", timeout: 5000 });
      await chooseSemiOption(page, field.testId, field.optionText);
    }
    if (selectFields.length > 0) {
      await page.waitForTimeout(700);
    }
    if (expectsUpload) {
      await uploadDraftThroughUi(page, drawer, uploadFileName, `${username}-${action}-${taskNo}`);
    } else {
      const fileInputCount = await drawer.locator('input[type="file"]').count();
      if (fileInputCount !== 0) {
        throw new Error(`${username} ${action} 属于审批节点，不应显示上传入口，实际为 ${fileInputCount} 个：${taskNo}`);
      }
    }
    await page.waitForFunction(
      (key) => {
        const element = document.querySelector(`[data-testid="sms-drawer-action-${key}"]`);
        if (!element) return false;
        const className = String(element.getAttribute("class") ?? "");
        return !element.hasAttribute("disabled") && element.getAttribute("aria-disabled") !== "true" && !className.includes("disabled");
      },
      buttonKey,
      { timeout: 5000 },
    );

    const responsePromise = page
      .waitForResponse(
        (response) => response.url().includes(`/api/rectifications/${encoded(taskNo)}${responsePath}`) && response.request().method() === "POST",
        { timeout: 15000 },
      )
      .catch((error) => error);
    await actionButton.click();
    let modalText = "";
    const modal = page.locator(".semi-modal").filter({ hasText: "确认提交" }).first();
    if (expectsUpload) {
      await modal.waitFor({ state: "visible", timeout: 5000 }).catch(async (error) => {
        const debugScreenshot = `ui-submit-${index}-${safeName(username)}-${safeName(action)}-no-modal-${safeName(taskNo)}.png`;
        const debugText = `ui-submit-${index}-${safeName(username)}-${safeName(action)}-no-modal-${safeName(taskNo)}.txt`;
        await page.screenshot({ path: path.join(outputDir, debugScreenshot), fullPage: true });
        await fs.writeFile(path.join(outputDir, debugText), await page.locator("body").innerText(), "utf8");
        throw new Error(`${username} ${action} UI 提交未打开附件确认弹窗，已保存 ${debugScreenshot} / ${debugText}: ${error.message}`);
      });
      modalText = await modal.innerText();
      if (!modalText.includes("草稿附件")) {
        throw new Error(`${username} ${action} 提交前未展示附件确认草稿数量：${taskNo}`);
      }
      if (!modalText.includes(uploadFileName)) {
        throw new Error(`${username} ${action} 提交前确认弹窗未列出草稿附件文件名：${uploadFileName}`);
      }
      await page.locator(".semi-modal-footer button").filter({ hasText: "确认提交" }).first().click();
    } else if (await modal.isVisible().catch(() => false)) {
      modalText = await modal.innerText();
      if (modalText.includes(uploadFileName)) {
        throw new Error(`${username} ${action} 审批节点确认弹窗不应列出上传附件：${uploadFileName}`);
      }
      await page.locator(".semi-modal-footer button").filter({ hasText: "确认提交" }).first().click();
    }
    const responseOrError = await responsePromise;
    if (responseOrError instanceof Error) {
      const debugScreenshot = `ui-submit-${index}-${safeName(username)}-${safeName(action)}-timeout-${safeName(taskNo)}.png`;
      const debugText = `ui-submit-${index}-${safeName(username)}-${safeName(action)}-timeout-${safeName(taskNo)}.txt`;
      await page.screenshot({ path: path.join(outputDir, debugScreenshot), fullPage: true });
      await fs.writeFile(path.join(outputDir, debugText), await page.locator("body").innerText(), "utf8");
      throw new Error(`${username} ${action} UI 提交未发出 ${responsePath} 请求，已保存 ${debugScreenshot} / ${debugText}: ${responseOrError.message}`);
    }
    const response = responseOrError;
    const body = await response.json();
    apiResponses.push({ urlPart: `/api/rectifications/${taskNo}${responsePath}`, status: response.status(), body, requestBody: "ui-submission" });
    if (!response.ok()) {
      throw new Error(`${username} ${action} UI 提交失败：${response.status()} ${JSON.stringify(body)}`);
    }
    const responseData = body?.data ?? body;

    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(outputDir, screenshotName), fullPage: true });
    const text = await page.locator("body").innerText();
    await fs.writeFile(path.join(outputDir, textName), text, "utf8");
    return {
      role,
      account: username,
      page: pageName,
      buttons,
      action: `${action} UI 提交`,
      businessNo: taskNo,
      nextStatus: responseData?.nextStatus ?? responseData?.status ?? "",
      screenshot: screenshotName,
      text: textName,
      confirmText: modalText,
      uploadFileName: expectsUpload ? uploadFileName : "",
    };
  });

  uiSubmissions.push(result);
  record(role, username, pageName, buttons, action, result.nextStatus, taskNo);
  return result;
}

async function assignReportThroughUi(reportNo, label) {
  const index = String(++uiSubmissionIndex).padStart(2, "0");
  const screenshotName = `ui-submit-${index}-sms-admin-assign-${safeName(reportNo)}.png`;
  const textName = `ui-submit-${index}-sms-admin-assign-${safeName(reportNo)}.txt`;

  const result = await withAuthenticatedPage("sms.admin", async (page) => {
    await page.goto(`${FRONTEND_URL}/#/reports/center`, { waitUntil: "networkidle" });
    const searchInput = page.getByPlaceholder("搜索报告编号、标题、阶段或来源");
    if (await searchInput.isVisible().catch(() => false)) {
      await searchInput.fill(reportNo);
      await page.waitForTimeout(700);
    }

    const firstRow = await findReportTableRow(page, reportNo, "assign");
    await firstRow.click();
    await page.waitForTimeout(200);
    if (await page.locator(".sms-action-drawer").first().isVisible().catch(() => false)) {
      throw new Error(`sms.admin 报告中心责任分发行单击直接打开抽屉：${reportNo}`);
    }

    await firstRow.getByTestId("reports-handle-button").click();
    const drawer = page.locator(".sms-action-drawer").first();
    await drawer.waitFor({ state: "visible", timeout: 5000 });
    const assignmentTarget = await departmentContactAssignmentTarget();
    await chooseSemiOption(page, "report-assign-org", assignmentTarget.orgOptionText);
    await page.waitForTimeout(700);
    await chooseSemiOption(page, "report-assign-contact", assignmentTarget.contactOptionText);
    await drawer.getByTestId("report-assign-comment").fill(`真实 UI 点击责任分发-${label}`);
    const uploadFileName = `03-assign-${safeName(label)}-${fileRunTag}.txt`;
    await uploadDraftThroughUi(page, drawer, uploadFileName, `责任分发-${reportNo}-${label}`);
    await page.getByTestId("sms-drawer-action-assign-department").click();

    const modal = page.locator(".semi-modal").first();
    await modal.waitFor({ state: "visible", timeout: 5000 });
    const modalText = await modal.innerText();
    if (!modalText.includes(uploadFileName)) {
      throw new Error(`UI 责任分发确认弹窗未列出草稿附件文件名：${uploadFileName}`);
    }
    const responsePromise = page
      .waitForResponse((item) => item.url().includes(`/api/reports/${reportNo}/assign-department`) && item.request().method() === "POST", { timeout: 10000 })
      .catch((error) => error);
    await page.locator(".semi-modal-footer button").filter({ hasText: "确认分派" }).first().click();
    const responseOrError = await responsePromise;
    if (responseOrError instanceof Error) {
      const debugScreenshot = `ui-submit-${index}-sms-admin-assign-timeout-${safeName(reportNo)}.png`;
      const debugText = `ui-submit-${index}-sms-admin-assign-timeout-${safeName(reportNo)}.txt`;
      await page.screenshot({ path: path.join(outputDir, debugScreenshot), fullPage: true });
      await fs.writeFile(path.join(outputDir, debugText), await page.locator("body").innerText(), "utf8");
      throw new Error(`UI 责任分发未发出 assign-department 请求，已保存 ${debugScreenshot} / ${debugText}: ${responseOrError.message}`);
    }
    const response = responseOrError;
    const body = await response.json().catch(() => null);
    apiResponses.push({ urlPart: `/api/reports/${reportNo}/assign-department`, status: response.status(), body, requestBody: "ui-submission" });
    if (!response.ok() || !body?.success) {
      throw new Error(`UI 责任分发提交失败：${response.status()} ${body?.message ?? ""}`);
    }

    await page.waitForTimeout(600);
    const bodyText = await page.locator("body").innerText();
    const visibleLeaks = forbiddenVisibleTokens.filter((token) => bodyText.includes(token));
    if (visibleLeaks.length > 0) {
      throw new Error(`sms.admin UI 责任分发后页面泄漏技术字段：${visibleLeaks.join(", ")}`);
    }
    await page.screenshot({ path: path.join(outputDir, screenshotName), fullPage: true });
    await fs.writeFile(path.join(outputDir, textName), bodyText, "utf8");

    return {
      role: "信息管理员",
      account: "sms.admin",
      page: "报告中心",
      action: "责任分发 UI 提交",
      businessNo: reportNo,
      taskNo: body.data?.rectificationTaskNo ?? "",
      nextStatus: body.data?.nextStatus ?? "",
      responseStatus: response.status(),
      screenshot: screenshotName,
      text: textName,
      confirmText: modalText,
      uploadFileName,
    };
  });

  uiSubmissions.push(result);
  record("信息管理员", "sms.admin", "报告中心", "分派责任处室", "责任分发", result.nextStatus, reportNo, { taskNo: result.taskNo });
  return result.taskNo;
}

async function completeMandatoryFormThroughUi(reportNo) {
  const index = String(++uiSubmissionIndex).padStart(2, "0");
  const screenshotName = `ui-submit-${index}-sms-admin-complete-mandatory-${safeName(reportNo)}.png`;
  const textName = `ui-submit-${index}-sms-admin-complete-mandatory-${safeName(reportNo)}.txt`;

  const result = await withAuthenticatedPage("sms.admin", async (page) => {
    await page.goto(`${FRONTEND_URL}/#/reports/center`, { waitUntil: "networkidle" });
    const searchInput = page.getByPlaceholder("搜索报告编号、标题、类型、来源或阶段");
    if (await searchInput.isVisible().catch(() => false)) {
      await searchInput.fill(reportNo);
      await page.waitForTimeout(700);
    }

    const firstRow = await findReportTableRow(page, reportNo, "complete-mandatory-form");
    await firstRow.click();
    await page.waitForTimeout(200);
    const drawerAfterRowClick = await page.locator(".sms-action-drawer").first().isVisible().catch(() => false);
    if (drawerAfterRowClick) {
      throw new Error(`sms.admin 报告中心行单击直接打开抽屉：${reportNo}`);
    }

    await firstRow.getByTestId("reports-handle-button").click();
    const drawer = page.locator(".sms-action-drawer").first();
    await drawer.waitFor({ state: "visible", timeout: 5000 });

    await drawer.getByLabel("机型及系列").fill("B737-800BCF");
    await drawer.getByLabel("注册号").fill("B-2525");
    await drawer.getByLabel("运营人").fill("货运航空");
    await drawer.getByLabel("事件日期").fill("2026-05-25");
    await drawer.getByLabel("起点").fill("PVG");
    await drawer.getByLabel("终点").fill("CAN");
    await drawer.getByLabel("飞行阶段").fill("Cargo Loading");
    await drawer.getByLabel("飞行性质").fill("Cargo");
    await drawer.getByLabel("报告类型").fill("Original");
    await drawer.getByLabel("调查状态").fill("Initial");
    await drawer.getByLabel("报告人姓名").fill("信息管理员");
    await drawer.getByLabel("报告人职务").fill("SMS 信息管理员");
    await drawer.getByLabel("雇主名称").fill("货运航空");
    await drawer.getByLabel("签署日期").fill("2026-05-25");
    await drawer.getByLabel("事件描述").fill(`强制报告 ${reportNo} 表单补齐，真实 MySQL 点击验收。`);
    await drawer.getByLabel("补齐说明").fill("信息管理员补齐关联强制报告表单。");

    const uploadFileName = `04-mandatory-form-${safeName(reportNo)}.txt`;
    await uploadDraftThroughUi(page, drawer, uploadFileName, `强制报告表单补齐-${reportNo}`);
    await page.getByTestId("sms-drawer-action-complete-mandatory-form").click();

    const modal = page.locator(".semi-modal").first();
    await modal.waitFor({ state: "visible", timeout: 5000 }).catch(async (error) => {
      const debugScreenshot = `ui-submit-${index}-sms-admin-complete-mandatory-no-modal-${safeName(reportNo)}.png`;
      const debugText = `ui-submit-${index}-sms-admin-complete-mandatory-no-modal-${safeName(reportNo)}.txt`;
      await page.screenshot({ path: path.join(outputDir, debugScreenshot), fullPage: true });
      await fs.writeFile(path.join(outputDir, debugText), await page.locator("body").innerText(), "utf8");
      throw new Error(`UI 强制报告补齐未打开确认弹窗，已保存 ${debugScreenshot} / ${debugText}: ${error.message}`);
    });

    const modalText = await modal.innerText();
    if (!modalText.includes(uploadFileName)) {
      throw new Error(`UI 强制报告补齐确认弹窗未列出草稿附件文件名：${uploadFileName}`);
    }

    const responsePromise = page
      .waitForResponse((item) => item.url().includes(`/api/reports/${reportNo}/mandatory-form`) && item.request().method() === "POST", { timeout: 10000 })
      .catch((error) => error);
    await page.locator(".semi-modal-footer button").filter({ hasText: "确认提交" }).first().click();
    const responseOrError = await responsePromise;
    if (responseOrError instanceof Error) {
      const debugScreenshot = `ui-submit-${index}-sms-admin-complete-mandatory-timeout-${safeName(reportNo)}.png`;
      const debugText = `ui-submit-${index}-sms-admin-complete-mandatory-timeout-${safeName(reportNo)}.txt`;
      await page.screenshot({ path: path.join(outputDir, debugScreenshot), fullPage: true });
      await fs.writeFile(path.join(outputDir, debugText), await page.locator("body").innerText(), "utf8");
      throw new Error(`UI 强制报告补齐未发出 mandatory-form 请求，已保存 ${debugScreenshot} / ${debugText}: ${responseOrError.message}`);
    }

    const response = responseOrError;
    const body = await response.json().catch(() => null);
    apiResponses.push({ urlPart: `/api/reports/${reportNo}/mandatory-form`, status: response.status(), body, requestBody: "ui-submission" });
    if (!response.ok() || !body?.success) {
      throw new Error(`UI 强制报告补齐失败：${response.status()} ${body?.message ?? ""}`);
    }

    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(outputDir, screenshotName), fullPage: true });
    await fs.writeFile(path.join(outputDir, textName), await page.locator("body").innerText(), "utf8");

    return {
      role: "信息管理员",
      account: "sms.admin",
      page: "报告中心",
      action: "强制报告表单补齐 UI 提交",
      businessNo: reportNo,
      nextStatus: body.data?.nextStatus ?? "SUBMITTED",
      responseStatus: response.status(),
      screenshot: screenshotName,
      text: textName,
      confirmText: modalText,
      uploadFileName,
    };
  });

  uiSubmissions.push(result);
  record("信息管理员", "sms.admin", "报告中心", "提交强制报告表单", "mandatory-form", result.nextStatus, reportNo);
  return result;
}

async function submitReport(title, attachmentLabel = "01-report-submit.txt") {
  const index = String(++uiSubmissionIndex).padStart(2, "0");
  const screenshotName = `ui-submit-${index}-cargo-supervisor-submit-report-${safeName(title)}.png`;
  const textName = `ui-submit-${index}-cargo-supervisor-submit-report-${safeName(title)}.txt`;

  const result = await withAuthenticatedPage("cargo.supervisor", async (page) => {
    await page.goto(`${FRONTEND_URL}/#/reports/voluntary`, { waitUntil: "networkidle" });
    await page.getByPlaceholder("请填写报告标题").fill(title);
    await page.getByPlaceholder("请选择发生时间").fill("2026-05-25 10:30");
    await page.keyboard.press("Tab").catch(() => {});
    await page.getByPlaceholder("如 CK2021").fill("CK9251");
    await page.getByPlaceholder("如 B-2208").fill("B-2525");
    await page.getByPlaceholder("如货站、停机坪、作业区").fill("浦东货站真实点击区");
    await page.getByPlaceholder("请描述发现的问题、隐患或建议").fill(`${title}：真实 MySQL 验收数据。`);
    await page.getByPlaceholder("如普货、危险品、特种货物").fill("普货");

    const uploadFileName = attachmentLabel;
    await uploadDraftThroughUi(page, page.locator("body"), uploadFileName, `提交自愿报告-${title}`);
    await page.getByRole("button", { name: "提交自愿报告" }).first().click();

    const modal = page.locator(".semi-modal").first();
    await modal.waitFor({ state: "visible", timeout: 5000 }).catch(async (error) => {
      const debugScreenshot = `ui-submit-${index}-cargo-supervisor-submit-no-modal-${safeName(title)}.png`;
      const debugText = `ui-submit-${index}-cargo-supervisor-submit-no-modal-${safeName(title)}.txt`;
      await page.screenshot({ path: path.join(outputDir, debugScreenshot), fullPage: true });
      await fs.writeFile(path.join(outputDir, debugText), await page.locator("body").innerText(), "utf8");
      throw new Error(`UI 自愿报告提交未打开确认弹窗，已保存 ${debugScreenshot} / ${debugText}: ${error.message}`);
    });

    const modalText = await modal.innerText();
    if (!modalText.includes("附件") || !modalText.includes(uploadFileName)) {
      throw new Error(`UI 自愿报告提交确认弹窗未列出附件数量和文件名：${uploadFileName}`);
    }

    const responsePromise = page
      .waitForResponse((item) => item.url().includes("/api/reports") && item.request().method() === "POST", { timeout: 10000 })
      .catch((error) => error);
    await page.locator(".semi-modal-footer button").filter({ hasText: "确认提交" }).first().click();
    const responseOrError = await responsePromise;
    if (responseOrError instanceof Error) {
      const debugScreenshot = `ui-submit-${index}-cargo-supervisor-submit-timeout-${safeName(title)}.png`;
      const debugText = `ui-submit-${index}-cargo-supervisor-submit-timeout-${safeName(title)}.txt`;
      await page.screenshot({ path: path.join(outputDir, debugScreenshot), fullPage: true });
      await fs.writeFile(path.join(outputDir, debugText), await page.locator("body").innerText(), "utf8");
      throw new Error(`UI 自愿报告提交未发出 create report 请求，已保存 ${debugScreenshot} / ${debugText}: ${responseOrError.message}`);
    }

    const response = responseOrError;
    const body = await response.json().catch(() => null);
    apiResponses.push({ urlPart: "/api/reports", status: response.status(), body, requestBody: "ui-submission" });
    if (!response.ok() || !body?.success || !body?.data?.reportNo) {
      throw new Error(`UI 自愿报告提交失败：${response.status()} ${body?.message ?? ""}`);
    }

    await page.getByText(body.data.reportNo).first().waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
    await page.screenshot({ path: path.join(outputDir, screenshotName), fullPage: true });
    await fs.writeFile(path.join(outputDir, textName), await page.locator("body").innerText(), "utf8");

    return {
      role: "报告提交人",
      account: "cargo.supervisor",
      page: "自愿报告",
      action: "提交自愿报告 UI 提交",
      businessNo: body.data.reportNo,
      nextStatus: "SUBMITTED",
      responseStatus: response.status(),
      screenshot: screenshotName,
      text: textName,
      confirmText: modalText,
      uploadFileName,
    };
  });

  uiSubmissions.push(result);
  return result.businessNo;
}

function record(role, account, page, buttons, action, nextStatus, businessNo, extra = {}) {
  records.push({ role, account, page, buttons, action, nextStatus, businessNo, ...extra });
}

async function reviewReport(reportNo, action, payload) {
  await checkUiBeforeAction({
    role: "信息管理员",
    account: "sms.admin",
    pageName: "报告中心",
    buttons: "初审通过 / 驳回报告",
    action,
    businessNo: reportNo,
  });
  const attachment = await upload("sms.admin", "report", reportNo, "REPORT_REVIEW", `review-${action}.txt`);
  const data = await api("sms.admin", `/api/reports/${encoded(reportNo)}/review`, {
    method: "POST",
    body: JSON.stringify({ reviewer: "10001", attachmentNos: [attachment], ...payload }),
  });
  return data;
}

async function assignReport(reportNo, label) {
  await checkUiBeforeAction({
    role: "信息管理员",
    account: "sms.admin",
    pageName: "报告中心",
    buttons: "分派责任处室",
    action: `责任分发-${label}`,
    businessNo: reportNo,
  });
  const attachment = await upload("sms.admin", "report", reportNo, "REPORT_ASSIGN_DEPARTMENT", `assign-${label}.txt`);
  const data = await api("sms.admin", `/api/reports/${encoded(reportNo)}/assign-department`, {
    method: "POST",
    body: JSON.stringify({
      assignedOrgCode: "CARGO-HANDLING-OPS",
      departmentContactUserId: "10003",
      comment: `真实点击责任分发-${label}`,
      attachmentNos: [attachment],
    }),
  });
  record("信息管理员", "sms.admin", "报告中心", "分派责任处室", "责任分发", data.nextStatus, reportNo, { taskNo: data.rectificationTaskNo });
  return data.rectificationTaskNo;
}

async function rectificationAction(username, taskNo, stage, fileName, pathName, body, role, page, buttons, action) {
  await checkUiBeforeAction({
    role,
    account: username,
    pageName: page,
    buttons,
    action,
    businessNo: taskNo,
  });
  const attachment = await upload(username, "rectification", taskNo, stage, fileName);
  const data = await api(username, `/api/rectifications/${encoded(taskNo)}${pathName}`, {
    method: "POST",
    body: JSON.stringify({ ...body, attachmentNos: [attachment] }),
  });
  record(role, username, page, buttons, action, data.nextStatus, taskNo);
  return data;
}

async function generateFlow() {
  const suffix = Math.floor(Math.random() * 1000000);
  const titlePrefix = RECTIFICATION_ONLY ? "人工验收-流程附件文字跟随" : "PW真实点击自愿报告";
  const voluntaryReportNo = await submitReport(`${titlePrefix}-${suffix}`, `01-main-report-submit-${fileRunTag}.txt`);
  await checkUiBeforeAction({
    role: "报告提交人",
    account: "cargo.supervisor",
    pageName: "自愿报告",
    buttons: "提交自愿报告 -> 确认提交",
    action: "提交自愿报告",
    businessNo: voluntaryReportNo,
    requireHandle: false,
  });
  record("报告提交人", "cargo.supervisor", "自愿报告", "提交自愿报告 -> 确认提交", "提交自愿报告", "SUBMITTED", voluntaryReportNo);

  let mandatory = { linkedNo: "" };
  let risk = { linkedNo: "" };
  let event = { linkedNo: "" };
  if (!RECTIFICATION_ONLY) {
    const invalidReportNo = await submitReport(`PW初审无效-${suffix}`, "01-invalid-report-submit.txt");
    const invalid = await rejectReportThroughUi(invalidReportNo, "invalid");
    record("信息管理员", "sms.admin", "报告中心", "初审通过 / 驳回报告", "invalid", invalid.nextStatus, invalidReportNo);

    const mandatorySourceNo = await submitReport(`PW启动强制报告-${suffix}`, "01-mandatory-report-submit.txt");
    mandatory = await approveReportThroughUi(mandatorySourceNo, "mandatory", { startMandatoryReport: true });
    record("信息管理员", "sms.admin", "报告中心", "初审通过 / 驳回报告", "mandatory", mandatory.nextStatus, mandatorySourceNo, { linkedNo: mandatory.linkedNo ?? "" });
    await completeMandatoryFormThroughUi(mandatory.linkedNo);

    const riskSourceNo = await submitReport(`PW启动风险-${suffix}`, "01-risk-report-submit.txt");
    risk = await approveReportThroughUi(riskSourceNo, "risk", { startRiskAssessment: true });
    record("信息管理员", "sms.admin", "报告中心", "初审通过 / 驳回报告", "risk", risk.nextStatus, riskSourceNo, { linkedNo: risk.linkedNo ?? "" });

    const eventSourceNo = await submitReport(`PW启动事件-${suffix}`, "01-event-report-submit.txt");
    event = await approveReportThroughUi(eventSourceNo, "event", { startEventInvestigation: true });
    record("信息管理员", "sms.admin", "报告中心", "初审通过 / 驳回报告", "event", event.nextStatus, eventSourceNo, { linkedNo: event.linkedNo ?? "" });
  }

  const rectificationReview = await approveReportThroughUi(voluntaryReportNo, "rectification", {
    startMandatoryReport: false,
    startRiskAssessment: false,
    startEventInvestigation: false,
  });
  record("信息管理员", "sms.admin", "报告中心", "初审通过 / 驳回报告", "rectification", rectificationReview.nextStatus, voluntaryReportNo);

  const taskNo = await assignReportThroughUi(voluntaryReportNo, "first");

  await submitRectificationThroughUi({
    username: "cargo.contact",
    role: "系统接口人",
    pageName: "部门处理台",
    taskNo,
    buttons: "确认本系统责任 / 退回重新分发",
    action: "退回重新分发",
    buttonKey: "rejectResponsibility",
    responsePath: "/accept",
    textFields: [{ testId: "rectification-accept-comment", value: "真实点击：非本系统责任退回" }],
  });

  await assignReport(voluntaryReportNo, "redispatch");

  await submitRectificationThroughUi({
    username: "cargo.contact",
    role: "系统接口人",
    pageName: "部门处理台",
    taskNo,
    buttons: "确认本系统责任 / 退回重新分发",
    action: "确认本系统责任",
    buttonKey: "accept",
    responsePath: "/accept",
    textFields: [{ testId: "rectification-accept-comment", value: "真实点击：确认本系统责任" }],
  });

  await submitRectificationThroughUi({
    username: "cargo.contact",
    role: "系统接口人",
    pageName: "部门处理台",
    taskNo,
    buttons: "提交内部分发",
    action: "提交内部分发",
    buttonKey: "internalAssign",
    responsePath: "/internal-assign",
    selectFields: [{ testId: "rectification-internal-assignee", optionText: "cargo.supervisor" }],
    textFields: [{ testId: "rectification-internal-comment", value: "真实点击：分派普通责任人" }],
  });

  async function submitPlan(label) {
    return submitRectificationThroughUi({
      username: "cargo.supervisor",
      role: "普通责任人",
      pageName: "整改任务台",
      taskNo,
      buttons: "提交整改计划",
      action: "提交整改计划",
      buttonKey: "submitPlan",
      responsePath: "/plan",
      textFields: [
        { testId: "rectification-cause-analysis", value: `真实点击：原因分析-${label}` },
        { testId: "rectification-plan-content", value: `真实点击：整改计划-${label}` },
        { testId: "rectification-plan-due-date", value: "2026-05-25T18:00" },
      ],
    });
  }

  async function approvePlan(label) {
    return submitRectificationThroughUi({
      username: "cargo.officelead",
      role: "处室负责人",
      pageName: "部门处理台",
      taskNo,
      buttons: "审批通过 / 驳回计划",
      action: "审批通过",
      buttonKey: "approvePlan",
      responsePath: "/plan-approval",
      textFields: [{ testId: "rectification-plan-approval-comment", value: `真实点击：计划通过-${label}` }],
      expectsUpload: false,
    });
  }

  await submitPlan("first");
  await approvePlan("first");
  await submitRectificationThroughUi({
    username: "safety.officelead",
    role: "安全处室负责人",
    pageName: "安全侧处理",
    taskNo,
    buttons: "安全复核通过 / 安全复核驳回",
    action: "安全复核驳回",
    buttonKey: "rejectSafetyOfficePlan",
    responsePath: "/safety-office-plan-approval",
    textFields: [{ testId: "rectification-safety-office-plan-comment", value: "真实点击：安全复核驳回" }],
    expectsUpload: false,
  });

  await submitPlan("retry");
  await approvePlan("retry");
  await submitRectificationThroughUi({
    username: "safety.officelead",
    role: "安全处室负责人",
    pageName: "安全侧处理",
    taskNo,
    buttons: "安全复核通过 / 安全复核驳回",
    action: "安全复核通过",
    buttonKey: "approveSafetyOfficePlan",
    responsePath: "/safety-office-plan-approval",
    textFields: [{ testId: "rectification-safety-office-plan-comment", value: "真实点击：安全复核通过" }],
    expectsUpload: false,
  });

  async function submitResult(label) {
    return submitRectificationThroughUi({
      username: "cargo.supervisor",
      role: "普通责任人",
      pageName: "整改任务台",
      taskNo,
      buttons: "提交整改结果",
      action: "提交整改结果",
      buttonKey: "submitResult",
      responsePath: "/result",
      textFields: [{ testId: "rectification-result-content", value: `真实点击：整改结果-${label}` }],
    });
  }

  async function complete(label, approved) {
    return submitRectificationThroughUi({
      username: "cargo.officelead",
      role: "处室负责人",
      pageName: "部门处理台",
      taskNo,
      buttons: "完工通过 / 驳回结果",
      action: approved ? "完工通过" : "驳回结果",
      buttonKey: approved ? "approveCompletion" : "rejectCompletion",
      responsePath: "/completion-approval",
      textFields: [{ testId: "rectification-completion-comment", value: approved ? `真实点击：完工通过-${label}` : `真实点击：完工驳回-${label}` }],
      expectsUpload: false,
    });
  }

  async function judgment(label, passed) {
    return submitRectificationThroughUi({
      username: "cargo.contact",
      role: "系统接口人",
      pageName: "部门处理台",
      taskNo,
      buttons: "判断不通过 / 判断通过",
      action: passed ? "判断通过" : "判断不通过",
      buttonKey: passed ? "approveDepartmentJudgment" : "rejectDepartmentJudgment",
      responsePath: "/department-judgment",
      textFields: [{ testId: "rectification-department-judgment-comment", value: passed ? `真实点击：判断通过-${label}` : `真实点击：判断不通过-${label}` }],
    });
  }

  async function ownerApprove(label, approved) {
    return submitRectificationThroughUi({
      username: "cargo.manager",
      role: "系统负责人",
      pageName: "部门处理台",
      taskNo,
      buttons: "系统负责人通过 / 系统负责人驳回",
      action: approved ? "系统负责人通过" : "系统负责人驳回",
      buttonKey: approved ? "approveSystemOwner" : "rejectSystemOwner",
      responsePath: "/system-owner-approval",
      textFields: [{ testId: "rectification-system-owner-comment", value: approved ? `真实点击：系统负责人通过-${label}` : `真实点击：系统负责人驳回-${label}` }],
      expectsUpload: false,
    });
  }

  async function assignAuditor(label) {
    return submitRectificationThroughUi({
      username: "safety.contact",
      role: "安全系统接口人",
      pageName: "安全侧处理",
      taskNo,
      buttons: "指派安全审计员",
      action: "指派安全审计员",
      buttonKey: "assignSafetyAuditor",
      responsePath: "/safety-auditor-assignment",
      selectFields: [{ testId: "rectification-safety-auditor", optionText: "safety.auditor" }],
      textFields: [{ testId: "rectification-safety-auditor-comment", value: `真实点击：指派安全审计员-${label}` }],
    });
  }

  async function auditorVerify(label, passed) {
    return submitRectificationThroughUi({
      username: "safety.auditor",
      role: "安全审计员",
      pageName: "安全侧处理",
      taskNo,
      buttons: "提交再认证结果",
      action: "提交再认证结果",
      buttonKey: "auditorCertify",
      responsePath: "/verify",
      selectFields: [{ testId: "rectification-auditor-certification-result", optionText: passed ? "再认证通过" : "再认证驳回" }],
      textFields: [{ testId: "rectification-auditor-certification-comment", value: passed ? `真实点击：安全审计员通过-${label}` : `真实点击：安全审计员驳回-${label}` }],
    });
  }

  async function officeFinal(label, approved) {
    return submitRectificationThroughUi({
      username: "safety.officelead",
      role: "安全处室负责人",
      pageName: "安全侧处理",
      taskNo,
      buttons: "安全处室负责人通过 / 安全处室负责人驳回",
      action: approved ? "安全处室负责人通过" : "安全处室负责人驳回",
      buttonKey: approved ? "approveOfficeLeaderFinal" : "rejectOfficeLeaderFinal",
      responsePath: "/office-leader-final-approval",
      textFields: [{ testId: "rectification-office-final-comment", value: approved ? `真实点击：安全处室负责人通过-${label}` : `真实点击：安全处室负责人驳回-${label}` }],
      expectsUpload: false,
    });
  }

  async function closeApprove(label, approved) {
    return submitRectificationThroughUi({
      username: "safety.owner",
      role: "安全系统负责人",
      pageName: "安全侧处理",
      taskNo,
      buttons: "安全系统负责人关闭审批驳回 / 关闭归档",
      action: approved ? "关闭归档" : "关闭审批驳回",
      buttonKey: approved ? "approveSystemOwnerClose" : "rejectSystemOwnerClose",
      responsePath: "/system-owner-close-approval",
      textFields: [{ testId: "rectification-system-close-comment", value: approved ? `真实点击：安全系统负责人关闭审批通过-${label}` : `真实点击：安全系统负责人关闭审批驳回-${label}` }],
      expectsUpload: false,
    });
  }

  await submitResult("first");
  await complete("reject", false);
  await submitResult("after-completion-reject");
  await complete("first-pass", true);
  await judgment("reject", false);
  await complete("after-judgment-reject", true);
  await judgment("pass-before-owner-reject", true);
  await ownerApprove("reject", false);
  await submitResult("after-owner-reject");
  await complete("after-owner-reject", true);
  await judgment("after-owner-reject", true);
  await ownerApprove("pass-after-owner-reject", true);
  await assignAuditor("after-owner-reject");
  await auditorVerify("reject", false);
  await judgment("after-auditor-reject", true);
  await ownerApprove("pass-after-auditor-reject", true);
  await assignAuditor("after-auditor-reject");
  await auditorVerify("pass-before-office-reject", true);
  await officeFinal("reject", false);
  await auditorVerify("pass-after-office-reject", true);
  await officeFinal("pass-after-office-reject", true);
  await closeApprove("reject", false);
  await auditorVerify("pass-after-close-reject", true);
  await officeFinal("pass-after-close-reject", true);
  await closeApprove("final", true);
  record("安全系统负责人", "safety.owner", "安全侧处理", "关闭归档", "最终关闭", "CLOSED", taskNo);

  return {
    voluntaryReportNo,
    mandatoryReportNo: mandatory.linkedNo,
    riskNo: risk.linkedNo,
    eventNo: event.linkedNo,
    rectificationTaskNo: taskNo,
  };
}

async function captureAccount(browser, username, hash, type) {
  const token = await login(username);
  const context = await browser.newContext({ viewport: { width: 1440, height: 1200 }, baseURL: FRONTEND_URL });
  await context.tracing.start({ screenshots: true, snapshots: true });
  await context.addInitScript(
    ({ account, tokenValue }) => {
      window.localStorage.setItem("sms.auth.username", account);
      window.localStorage.setItem("sms.auth.token", tokenValue);
    },
    { account: username, tokenValue: token },
  );
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error") browserErrors.push({ account: username, type: "console", text: message.text() });
  });
  page.on("pageerror", (error) => browserErrors.push({ account: username, type: "pageerror", text: String(error) }));
  page.on("response", (response) => {
    if (response.status() >= 400 && response.url().includes("/api/")) {
      browserErrors.push({ account: username, type: "response", status: response.status(), url: response.url() });
    }
  });
  await page.goto(`${FRONTEND_URL}/${hash}`, { waitUntil: "networkidle" });
  const buttonTestId = type === "reports" ? "reports-view-button" : "rectification-view-button";
  const viewButton = page.getByTestId(buttonTestId).first();
  if (await viewButton.isVisible().catch(() => false)) {
    await viewButton.click();
    await page.waitForTimeout(400);
  }
  await page.screenshot({ path: path.join(outputDir, `${username.replace(".", "-")}.png`), fullPage: true });
  await fs.writeFile(path.join(outputDir, `${username.replace(".", "-")}.txt`), await page.locator("body").innerText(), "utf8");
  await context.tracing.stop({ path: path.join(outputDir, `${username.replace(".", "-")}-trace.zip`) });
  await context.close();
}

async function main() {
  await ensureDir(outputDir);
  const browser = await chromium.launch({ headless: true });
  activeBrowser = browser;
  try {
    const samples = await generateFlow();
    const captured = new Set();
    for (const [, account, hash, type] of roleRoutes) {
      if (captured.has(account)) continue;
      captured.add(account);
      await captureAccount(browser, account, hash, type);
    }
    const summary = { runId, frontend: FRONTEND_URL, backend: BACKEND_URL, samples, records, uiChecks, uiSubmissions, apiResponses, browserErrors };
    await fs.writeFile(path.join(outputDir, "summary.json"), JSON.stringify(summary, null, 2), "utf8");
    console.log(`safety flow click run written: ${outputDir}`);
    console.log(`records=${records.length}`);
    console.log(`uiChecks=${uiChecks.length}`);
    console.log(`uiSubmissions=${uiSubmissions.length}`);
    console.log(`apiResponses=${apiResponses.length}`);
    console.log(`browserErrors=${browserErrors.length}`);
    console.log(`samples=${JSON.stringify(samples)}`);
    if (browserErrors.length > 0) process.exit(1);
  } finally {
    activeBrowser = null;
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

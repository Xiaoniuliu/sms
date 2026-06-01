import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = "http://localhost:4174";
const BACKEND_URL = "http://localhost:8080";
const PASSWORD = "admin123";
const OUTPUT_DIR = "D:/sms/target/playwright-gate-workbench";

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function apiRequest(pathname, init = {}) {
  const response = await fetch(`${BACKEND_URL}${pathname}`, init);
  const body = await response.json();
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

async function assertWorkbenchHasNoError(browser, username, token) {
  const context = await browser.newContext({ viewport: { width: 1600, height: 1400 } });
  await context.addInitScript(
    ({ savedUsername, savedToken }) => {
      window.localStorage.setItem("sms.auth.username", savedUsername);
      window.localStorage.setItem("sms.auth.token", savedToken);
    },
    { savedUsername: username, savedToken: token },
  );

  const page = await context.newPage();
  await page.goto(`${FRONTEND_URL}/#/workbench`, { waitUntil: "networkidle" });
  assert.equal(await page.getByText("系统处理失败，请稍后重试").count(), 0, `${username} 首页不应出现待办卡片系统错误提示`);
  await context.close();
}

async function main() {
  await ensureDir(OUTPUT_DIR);
  const title = `G6 待办校验报告 ${Date.now().toString().slice(-6)}`;

  const adminToken = await login("sms.admin");
  const supervisorToken = await login("cargo.supervisor");
  const contactToken = await login("cargo.contact");
  const officeLeadToken = await login("cargo.officelead");
  const managerToken = await login("cargo.manager");

  const created = await apiRequest("/api/reports", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${supervisorToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      type: "VOLUNTARY",
      title,
      description: "用于验证统一待办与首页展示的测试报告。",
      occurrenceTime: new Date().toISOString(),
      occurrenceLocation: "货站作业区",
      flightNo: "CK2026",
      aircraftNo: "B-1234",
      cargoType: "普通货物",
      dangerousGoodsClass: "",
      channel: "WEB",
    }),
  });

  const reportNo = created.reportNo;
  assert.ok(reportNo, "创建测试报告后应返回报告编号");

  const workbenchSummary = await apiRequest("/api/workbench/summary", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const workbenchTodos = await apiRequest("/api/workbench/todos", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });

  assert.ok((workbenchSummary.todoCount ?? 0) > 0, "管理员待办数应大于 0");
  const todo = workbenchTodos.find((item) => item.bizNo === reportNo || item.sourceNo === reportNo);
  assert.ok(todo, "统一待办应包含新提交的报告");
  assert.equal(todo.bizTitle, title, "统一待办标题应返回报告标题");

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1600, height: 1400 } });
  await context.addInitScript(
    ({ savedUsername, savedToken }) => {
      window.localStorage.setItem("sms.auth.username", savedUsername);
      window.localStorage.setItem("sms.auth.token", savedToken);
    },
    { savedUsername: "sms.admin", savedToken: adminToken },
  );

  const page = await context.newPage();
  await page.goto(`${FRONTEND_URL}/#/workbench`, { waitUntil: "networkidle" });
  await page.getByText(title, { exact: false }).waitFor({ timeout: 15000 });
  await page.goto(`${FRONTEND_URL}/#/my-todos`, { waitUntil: "networkidle" });
  await page.getByText(title, { exact: false }).waitFor({ timeout: 15000 });
  await page.getByText(reportNo, { exact: false }).waitFor({ timeout: 15000 });

  const pageText = await page.locator("main").innerText();
  assert.ok(pageText.includes(title), "我的待办页面应显示报告标题");
  assert.ok(pageText.includes(reportNo), "我的待办页面应显示报告编号");
  assert.equal(await page.getByText("系统处理失败，请稍后重试").count(), 0, "管理员首页不应出现待办卡片系统错误提示");

  for (const [username, token] of [
    ["sms.admin", adminToken],
    ["cargo.supervisor", supervisorToken],
    ["cargo.contact", contactToken],
    ["cargo.officelead", officeLeadToken],
    ["cargo.manager", managerToken],
  ]) {
    await assertWorkbenchHasNoError(browser, username, token);
  }

  await page.screenshot({ path: path.join(OUTPUT_DIR, "workbench.png"), fullPage: true });
  await fs.writeFile(
    path.join(OUTPUT_DIR, "summary.json"),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        reportNo,
        title,
        workbenchSummary,
        todo,
        roleChecks: ["sms.admin", "cargo.supervisor", "cargo.contact", "cargo.officelead", "cargo.manager"],
      },
      null,
      2,
    ),
    "utf8",
  );

  await context.close();
  await browser.close();
  console.log(`gate workbench passed: ${reportNo}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


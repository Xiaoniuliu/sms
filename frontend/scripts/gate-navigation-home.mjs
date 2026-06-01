import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = "http://localhost:4174";
const BACKEND_URL = "http://localhost:8080";
const PASSWORD = "admin123";
const OUTPUT_DIR = "D:/sms/target/playwright-gate-navigation-home";

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function login(username) {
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

async function main() {
  await ensureDir(OUTPUT_DIR);
  const browser = await chromium.launch({ headless: true });
  const token = await login("sms.admin");
  const context = await browser.newContext({
    viewport: { width: 1600, height: 1200 },
  });
  await context.addInitScript(
    ({ savedUsername, savedToken }) => {
      window.localStorage.setItem("sms.auth.username", savedUsername);
      window.localStorage.setItem("sms.auth.token", savedToken);
    },
    { savedUsername: "sms.admin", savedToken: token },
  );

  const page = await context.newPage();
  await page.goto(`${FRONTEND_URL}/#/workbench`, { waitUntil: "networkidle" });

  const asideText = await page.locator("aside").innerText();
  assert.ok(asideText.includes("首页"), "左侧菜单应包含首页分组");
  assert.ok(!asideText.includes("工作台\n首页总览与快捷入口"), "左侧菜单不应再单独保留工作台子菜单");
  assert.ok(asideText.includes("首页内统一承载我的待办、我的报告和快捷入口"), "首页菜单说明应明确收纳个人视角功能");

  await page.getByRole("button", { name: "我的待办", exact: true }).click();
  await page.waitForURL(/#\/my-todos$/, { timeout: 15000 });
  await page.waitForLoadState("networkidle");
  const todoText = await page.locator("main").innerText();
  assert.ok(todoText.includes("我的待办"), "首页内部应能切换到我的待办");

  await page.getByRole("button", { name: "我的报告", exact: true }).click();
  await page.waitForURL(/#\/my-reports$/, { timeout: 15000 });
  await page.waitForLoadState("networkidle");
  const reportText = await page.locator("main").innerText();
  assert.ok(reportText.includes("我的报告"), "首页内部应能切换到我的报告");

  await page.screenshot({ path: path.join(OUTPUT_DIR, "home-navigation.png"), fullPage: true });
  await fs.writeFile(
    path.join(OUTPUT_DIR, "summary.json"),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        asidePreview: asideText.slice(0, 1000),
        todoPreview: todoText.slice(0, 1000),
        reportPreview: reportText.slice(0, 1000),
      },
      null,
      2,
    ),
    "utf8",
  );

  await context.close();
  await browser.close();
  console.log("gate navigation home passed");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


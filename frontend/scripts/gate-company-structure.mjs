import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = "http://localhost:4174";
const BACKEND_URL = "http://localhost:8080";
const PASSWORD = "admin123";
const OUTPUT_DIR = "D:/sms/target/playwright-gate-company-structure";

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

async function fetchJson(token, apiPath) {
  const response = await fetch(`${BACKEND_URL}/api${apiPath}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });
  const body = await response.json();
  if (!response.ok || !body?.success) {
    throw new Error(`GET ${apiPath} failed: ${body?.message ?? response.statusText}`);
  }
  return body.data;
}

async function main() {
  await ensureDir(OUTPUT_DIR);
  const timestamp = Date.now().toString().slice(-6);
  const departmentCode = `PWDEPT${timestamp}`;
  const officeCode = `PWOFF${timestamp}`;

  const browser = await chromium.launch({ headless: true });
  const token = await login("sms.admin");
  const users = await fetchJson(token, "/users");
  const manager = users.find((item) => item.username === "cargo.manager");
  const officeLead = users.find((item) => item.username === "cargo.officelead");
  assert.ok(manager && officeLead, "缺少测试账号 cargo.manager 或 cargo.officelead");

  const context = await browser.newContext({ viewport: { width: 1600, height: 1400 } });
  await context.addInitScript(
    ({ savedUsername, savedToken }) => {
      window.localStorage.setItem("sms.auth.username", savedUsername);
      window.localStorage.setItem("sms.auth.token", savedToken);
    },
    { savedUsername: "sms.admin", savedToken: token },
  );

  const page = await context.newPage();
  await page.goto(`${FRONTEND_URL}/#/foundation/company-structure`, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "公司结构维护" }).waitFor({ timeout: 15000 });

  await page.getByTestId("department-form-unit-code").fill(departmentCode);
  await page.getByTestId("department-form-unit-name").fill(`Playwright部门${timestamp}`);
  await page.getByTestId("department-form-sort-no").fill("30");
  await page.getByTestId("department-form-submit").click();
  await page.getByText(`部门 ${departmentCode} 已创建`, { exact: false }).waitFor({ timeout: 15000 });

  await page.getByTestId("office-form-unit-code").fill(officeCode);
  await page.getByTestId("office-form-unit-name").fill(`Playwright处室${timestamp}`);
  await page.getByTestId("office-form-department-code").selectOption(departmentCode);
  await page.getByTestId("office-form-sort-no").fill("31");
  await page.getByTestId("office-form-sync-source").selectOption("MANUAL");
  await page.getByTestId("office-form-external-sync-id").fill(`EXT-${timestamp}`);
  await page.getByTestId("office-form-submit").click();
  await page.getByText(`处室 ${officeCode} 已创建`, { exact: false }).waitFor({ timeout: 15000 });

  await page.getByTestId(`department-leader-select-${departmentCode}`).selectOption(String(manager.userId));
  await page.getByTestId(`department-leader-submit-${departmentCode}`).click();
  await page.getByText(`部门 ${departmentCode} 已绑定负责人 ${manager.displayName}`, { exact: false }).waitFor({ timeout: 15000 });

  await page.getByTestId(`office-leader-select-${officeCode}`).selectOption(String(officeLead.userId));
  await page.getByTestId(`office-leader-submit-${officeCode}`).click();
  await page.getByText(`处室 ${officeCode} 已绑定负责人 ${officeLead.displayName}`, { exact: false }).waitFor({ timeout: 15000 });

  await page.getByTestId(`company-tree-node-${departmentCode}`).waitFor({ timeout: 15000 });
  await page.getByTestId(`company-tree-node-${officeCode}`).waitFor({ timeout: 15000 });

  const pageText = await page.locator("main").innerText();
  assert.ok(pageText.includes("公司结构维护"), "页面标题应正确显示");
  assert.ok(pageText.includes(departmentCode), "页面应能看到新建部门编码");
  assert.ok(pageText.includes(officeCode), "页面应能看到新建处室编码");

  await page.screenshot({ path: path.join(OUTPUT_DIR, "company-structure.png"), fullPage: true });
  await fs.writeFile(
    path.join(OUTPUT_DIR, "summary.json"),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        departmentCode,
        officeCode,
        manager: manager.username,
        officeLead: officeLead.username,
        preview: pageText.slice(0, 1500),
      },
      null,
      2,
    ),
    "utf8",
  );

  await context.close();
  await browser.close();
  console.log(`gate company structure passed: ${departmentCode} / ${officeCode}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


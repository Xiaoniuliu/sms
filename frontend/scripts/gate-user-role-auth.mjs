import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = "http://localhost:4174";
const BACKEND_URL = "http://localhost:8080";
const PASSWORD = "admin123";
const OUTPUT_DIR = "D:/sms/target/playwright-gate-user-role-auth";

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

async function main() {
  await ensureDir(OUTPUT_DIR);

  const timestamp = Date.now().toString().slice(-6);
  const username = `phase2.user.${timestamp}`;
  const displayName = `二期用户${timestamp}`;
  const employeeNo = `P2${timestamp}`;

  const adminToken = await login("sms.admin");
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
  await page.goto(`${FRONTEND_URL}/#/foundation/users`, { waitUntil: "networkidle" });
  await page.getByText("用户管理与默认角色", { exact: false }).first().waitFor({ timeout: 15000 });

  await page.getByTestId("user-form-username").fill(username);
  await page.getByTestId("user-form-display-name").fill(displayName);
  await page.getByTestId("user-form-employee-no").fill(employeeNo);
  await page.getByTestId("user-form-company-code").selectOption("CARGO-AIR");
  await page.getByTestId("user-form-department-code").selectOption("HQ-SAFETY");
  await page.getByTestId("user-form-office-code").selectOption("HQ-SAFETY-RISK");
  await page.getByTestId("user-form-post-name").fill("巡检岗位");
  await page.getByTestId("user-form-mobile").fill("13900000000");
  await page.getByTestId("user-form-email").fill(`${username}@example.com`);
  await page.getByTestId("user-form-password").fill(PASSWORD);
  await page.getByTestId("user-form-submit").click();
  await page.getByText(`用户 ${username} 已创建`, { exact: false }).waitFor({ timeout: 15000 });

  const row = page.getByTestId(`user-row-${username}`);
  await row.waitFor({ timeout: 15000 });
  const rowText = await row.innerText();
  assert.ok(rowText.includes("EMPLOYEE"), "新建用户应默认带出 EMPLOYEE");
  assert.ok(rowText.includes("REPORTER"), "新建用户应默认带出 REPORTER");

  await row.getByRole("button", { name: "编辑", exact: true }).click();
  await page.getByTestId("user-business-FLOW_OPERATOR").check();
  await page.getByTestId("user-form-submit").click();
  await page.getByText(`用户 ${username} 已更新`, { exact: false }).waitFor({ timeout: 15000 });

  const userToken = await login(username);
  const currentUser = await apiRequest("/api/auth/me", {
    headers: { Authorization: `Bearer ${userToken}` },
  });

  assert.equal(currentUser.username, username);
  assert.equal(currentUser.companyId, "CARGO-AIR");
  assert.equal(currentUser.departmentId, "HQ-SAFETY");
  assert.equal(currentUser.officeId, "HQ-SAFETY-RISK");
  assert.ok((currentUser.structuralPosts ?? []).includes("EMPLOYEE"), "当前用户上下文应包含 EMPLOYEE");
  assert.ok((currentUser.businessRoles ?? []).includes("REPORTER"), "当前用户上下文应包含 REPORTER");
  assert.ok((currentUser.businessRoles ?? []).includes("FLOW_OPERATOR"), "当前用户上下文应包含 FLOW_OPERATOR");

  await page.screenshot({ path: path.join(OUTPUT_DIR, "user-role-auth.png"), fullPage: true });
  await fs.writeFile(
    path.join(OUTPUT_DIR, "summary.json"),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        username,
        displayName,
        authContext: currentUser,
      },
      null,
      2,
    ),
    "utf8",
  );

  await context.close();
  await browser.close();
  console.log(`gate user role auth passed: ${username}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


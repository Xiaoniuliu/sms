import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = "http://localhost:4174";
const BACKEND_URL = "http://localhost:8080";
const PASSWORD = "admin123";
const OUTPUT_DIR = "D:/sms/target/playwright-risk-hazards";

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

async function main() {
  await ensureDir(OUTPUT_DIR);
  const runId = Date.now().toString().slice(-6);
  const hazardName = `风险危险源-${runId}`;
  const updatedName = `${hazardName}-更新`;

  const adminToken = await login("sms.admin");
  const browser = await chromium.launch({ headless: true });
  const { context, page } = await createSession(browser, "sms.admin", adminToken);

  await page.goto(`${FRONTEND_URL}/#/risk/hazards`, { waitUntil: "networkidle" });
  await page.locator("h1", { hasText: "危险源库" }).waitFor({ timeout: 15000 });

  await page.getByTestId("risk-hazard-name").fill(hazardName);
  await page.getByTestId("risk-hazard-category").fill("地面运行");
  await page.getByTestId("risk-hazard-scene").fill("货站装卸作业");
  await page.getByTestId("risk-hazard-department").selectOption("CARGO-HANDLING");
  await page.getByTestId("risk-hazard-description").fill("Playwright 验收：危险源库新增、编辑、停用");
  await page.getByTestId("risk-hazard-submit").click();
  await page.getByText("已创建", { exact: false }).waitFor({ timeout: 15000 });

  const hazards = await apiRequest("/api/risks/hazards", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const createdHazard = hazards.find((item) => item.hazardName === hazardName);
  assert.ok(createdHazard, "应能通过接口找到刚创建的危险源");

  const row = page.getByTestId(`risk-hazard-row-${createdHazard.hazardNo}`);
  await row.getByRole("button", { name: "编辑" }).click();
  await page.getByTestId("risk-hazard-name").fill(updatedName);
  await page.getByTestId("risk-hazard-submit").click();
  await page.getByText("已更新", { exact: false }).waitFor({ timeout: 15000 });

  const updatedHazards = await apiRequest("/api/risks/hazards", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const updatedHazard = updatedHazards.find((item) => item.hazardNo === createdHazard.hazardNo);
  assert.equal(updatedHazard?.hazardName, updatedName, "危险源编辑后名称应更新");

  await page.getByTestId(`risk-hazard-row-${createdHazard.hazardNo}`).getByRole("button", { name: "停用" }).click();
  await page.getByText("已停用", { exact: false }).waitFor({ timeout: 15000 });

  const disabledHazards = await apiRequest("/api/risks/hazards", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const disabledHazard = disabledHazards.find((item) => item.hazardNo === createdHazard.hazardNo);
  assert.equal(disabledHazard?.status, "DISABLED", "危险源停用后状态应为 DISABLED");

  await page.screenshot({ path: path.join(OUTPUT_DIR, `risk-hazards-${runId}.png`), fullPage: true });
  await fs.writeFile(
    path.join(OUTPUT_DIR, `summary-${runId}.json`),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        hazardNo: createdHazard.hazardNo,
        hazardName,
        updatedName,
        status: disabledHazard?.status,
      },
      null,
      2,
    ),
    "utf8",
  );

  await context.close();
  await browser.close();
  console.log(`risk hazard library passed: ${createdHazard.hazardNo}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


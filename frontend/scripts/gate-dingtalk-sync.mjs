import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = "http://localhost:4174";
const BACKEND_URL = "http://localhost:8080";
const PASSWORD = "admin123";
const OUTPUT_DIR = "D:/sms/target/playwright-gate-dingtalk-sync";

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

function toTestIdSuffix(value) {
  return value.replace(/[^a-zA-Z0-9_-]/g, "-");
}

async function main() {
  await ensureDir(OUTPUT_DIR);

  const timestamp = Date.now().toString().slice(-6);
  const username = `dtsync.user.${timestamp}`;
  const displayName = `钉钉映射用户${timestamp}`;

  const adminToken = await login("sms.admin");
  await apiRequest("/api/users", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      username,
      displayName,
      companyCode: "CARGO-AIR",
      departmentCode: "HQ-SAFETY",
      officeCode: "HQ-SAFETY-RISK",
      employeeNo: `DT${timestamp}`,
      mobile: "13900000000",
      email: `${username}@example.com`,
      postName: "同步测试岗",
      password: PASSWORD,
      userSource: "DINGTALK",
      structuralPosts: ["EMPLOYEE"],
      businessRoles: ["REPORTER"],
    }),
  });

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
  await page.goto(`${FRONTEND_URL}/#/foundation/dingtalk-sync`, { waitUntil: "networkidle" });
  await page.getByTestId("dingtalk-sync-run").click();

  const userNodeId = `USER:${username}`;
  const officeNodeId = "ORG:HQ-SAFETY-RISK";
  const userSuffix = toTestIdSuffix(userNodeId);
  const officeSuffix = toTestIdSuffix(officeNodeId);

  await page.getByTestId(`dingtalk-user-row-${userSuffix}`).waitFor({ timeout: 15000 });
  await page.getByTestId(`dingtalk-user-select-${userSuffix}`).selectOption(username);
  await page.getByTestId(`dingtalk-user-submit-${userSuffix}`).click();
  await page.getByText(`同步节点 ${userNodeId} 已绑定到用户 ${username}`).waitFor({ timeout: 15000 });

  await page.getByTestId(`dingtalk-department-row-${officeSuffix}`).waitFor({ timeout: 15000 });
  await page.getByTestId(`dingtalk-office-select-${officeSuffix}`).selectOption("HQ-SAFETY-RISK");
  await page.getByTestId(`dingtalk-office-submit-${officeSuffix}`).click();
  await page.getByText(`同步节点 ${officeNodeId} 已绑定到处室 HQ-SAFETY-RISK`).waitFor({ timeout: 15000 });

  const nodes = await apiRequest("/api/integrations/dingtalk/sync/nodes", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const boundUserNode = nodes.find((item) => item.externalNodeId === userNodeId);
  const boundOfficeNode = nodes.find((item) => item.externalNodeId === officeNodeId);
  assert.ok(boundUserNode, "应找到用户同步节点");
  assert.ok(boundOfficeNode, "应找到处室同步节点");
  assert.equal(boundUserNode.mappingStatus, "BOUND");
  assert.equal(boundUserNode.mappedUsername, username);
  assert.equal(boundOfficeNode.mappingStatus, "BOUND");
  assert.equal(boundOfficeNode.mappedUnitCode, "HQ-SAFETY-RISK");

  await page.screenshot({ path: path.join(OUTPUT_DIR, "dingtalk-sync.png"), fullPage: true });
  await fs.writeFile(
    path.join(OUTPUT_DIR, "summary.json"),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        username,
        userNodeId,
        officeNodeId,
        boundUserNode,
        boundOfficeNode,
      },
      null,
      2,
    ),
    "utf8",
  );

  await context.close();
  await browser.close();
  console.log(`gate dingtalk sync passed: ${username}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


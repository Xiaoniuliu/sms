import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = "http://localhost:4174";
const BACKEND_URL = "http://localhost:8080";
const PASSWORD = "admin123";
const OUTPUT_DIR = "D:/sms/target/playwright-phase1-foundation";
const SMS_ACCESS_PATH = "D:/sms/frontend/src/lib/sms-access.ts";
const DATA_SQL_PATH = "D:/sms/src/main/resources/data.sql";

const ROUTES = [
  { name: "company-structure", hash: "#/foundation/company-structure", expect: "公司结构维护" },
  { name: "users", hash: "#/foundation/users", expect: "用户管理与默认角色" },
  { name: "roles", hash: "#/foundation/roles", expect: "角色权限" },
  { name: "dictionaries", hash: "#/foundation/dictionaries", expect: "字典配置" },
  { name: "number-rules", hash: "#/foundation/number-rules", expect: "编号规则" },
  { name: "dingtalk-sync", hash: "#/foundation/dingtalk-sync", expect: "钉钉同步与映射纳入" },
  { name: "message-templates", hash: "#/system/message-templates", expect: "消息模板" },
  { name: "operation-logs", hash: "#/system/operation-logs", expect: "操作日志" },
  { name: "flow-showcase", hash: "#/system/flow-showcase", expect: "流程展示" },
];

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
  const smsAccessSource = await fs.readFile(SMS_ACCESS_PATH, "utf8");
  const dataSqlSource = await fs.readFile(DATA_SQL_PATH, "utf8");
  assert.ok(
    smsAccessSource.includes('{ id: "flow-showcase", title: "流程展示", subtitle: "流程图集中展示", requiredPermission: SMS_PERMISSIONS.messageTemplateView }'),
    "前端菜单中的 flow-showcase 应绑定 messageTemplateView",
  );
  assert.ok(
    smsAccessSource.includes('"flow-showcase": {\n    title: "流程展示",\n    description: "集中查看一期和二期流程图，便于评审和培训。",\n    breadcrumb: "系统管理",\n    requiredPermission: SMS_PERMISSIONS.messageTemplateView,'),
    "前端 viewMeta 中的 flow-showcase 应绑定 messageTemplateView",
  );
  assert.ok(
    !smsAccessSource.includes('{ id: "flow-showcase", title: "流程展示", subtitle: "流程图集中展示", requiredPermission: SMS_PERMISSIONS.operationLogView }'),
    "前端菜单中的 flow-showcase 不应再绑定 operationLogView",
  );
  assert.ok(
    !smsAccessSource.includes('"flow-showcase": {\n    title: "流程展示",\n    description: "集中查看一期和二期流程图，便于评审和培训。",\n    breadcrumb: "系统管理",\n    requiredPermission: SMS_PERMISSIONS.operationLogView,'),
    "前端 viewMeta 中的 flow-showcase 不应再绑定 operationLogView",
  );
  assert.match(dataSqlSource, /FLOW_SHOWCASE'.+'sms:message-template:view'/, "seed 数据中的 FLOW_SHOWCASE 应绑定 message-template:view");
  assert.doesNotMatch(dataSqlSource, /FLOW_SHOWCASE'.+'sms:operation-log:view'/, "seed 数据中的 FLOW_SHOWCASE 不应再绑定 operation-log:view");
  assert.doesNotMatch(dataSqlSource, /\(\s*10019,\s*10003,\s*6,\s*current_timestamp\s*\)/, "seed 数据中的 cargo.contact 不应再额外绑定 RECTIFICATION_OWNER");

  const token = await login("sms.admin");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1600, height: 1400 } });
  await context.addInitScript(
    ({ savedUsername, savedToken }) => {
      window.localStorage.setItem("sms.auth.username", savedUsername);
      window.localStorage.setItem("sms.auth.token", savedToken);
    },
    { savedUsername: "sms.admin", savedToken: token },
  );

  const page = await context.newPage();
  const results = [];

  for (const route of ROUTES) {
    await page.goto(`${FRONTEND_URL}/${route.hash}`, { waitUntil: "networkidle" });
    await page.getByText(route.expect, { exact: false }).first().waitFor({ timeout: 15000 });
    const text = await page.locator("main").innerText();
    assert.ok(!text.includes("Request failed"), `${route.name} 页面不应出现请求失败提示`);
    assert.ok(!text.includes("系统处理失败"), `${route.name} 页面不应出现系统处理失败提示`);
    await page.screenshot({ path: path.join(OUTPUT_DIR, `${route.name}.png`), fullPage: true });
    results.push({ ...route, preview: text.slice(0, 800) });
  }

  await fs.writeFile(
    path.join(OUTPUT_DIR, "summary.json"),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        routes: results,
      },
      null,
      2,
    ),
    "utf8",
  );

  await context.close();
  await browser.close();
  console.log(`phase1 foundation baseline passed: ${ROUTES.length} routes`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


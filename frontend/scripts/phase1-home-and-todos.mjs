import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";

const WORKDIR = "D:/sms/frontend";
const OUTPUT_DIR = "D:/sms/target/playwright-phase1-home";
const SOURCE_SUMMARY = "D:/sms/target/playwright-smoke/summary.json";

const REQUIRED_ROUTES = [
  "admin-workbench",
  "admin-my-todos",
  "admin-my-reports",
  "supervisor-workbench",
  "supervisor-my-todos",
  "supervisor-my-reports",
  "contact-workbench",
  "contact-report-center",
  "contact-department-workbench",
  "officelead-workbench",
  "officelead-department-workbench",
  "manager-workbench",
  "manager-department-workbench",
];

function runNodeScript(scriptPath) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [scriptPath], {
      cwd: WORKDIR,
      stdio: "inherit",
    });
    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`Script failed: ${scriptPath} (${code})`));
    });
    child.on("error", reject);
  });
}

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function main() {
  await ensureDir(OUTPUT_DIR);
  await runNodeScript("D:/sms/frontend/scripts/playwright-smoke.mjs");

  const raw = await fs.readFile(SOURCE_SUMMARY, "utf8");
  const summary = JSON.parse(raw);
  const routeMap = new Map(summary.map((item) => [item.name, item]));

  for (const routeName of REQUIRED_ROUTES) {
    assert.ok(routeMap.has(routeName), `缺少首页/待办基线页面: ${routeName}`);
    const route = routeMap.get(routeName);
    assert.ok(route.textPreview?.includes("首页") || route.textPreview?.includes("待办") || route.textPreview?.includes("报告"), `${routeName} 文本预览不符合预期`);
  }

  const result = {
    checkedAt: new Date().toISOString(),
    sourceSummary: SOURCE_SUMMARY,
    coveredRoutes: REQUIRED_ROUTES,
    totalRoutes: summary.length,
  };
  await fs.writeFile(path.join(OUTPUT_DIR, "summary.json"), JSON.stringify(result, null, 2), "utf8");
  console.log(`phase1 home/todos baseline passed: ${REQUIRED_ROUTES.length} routes`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


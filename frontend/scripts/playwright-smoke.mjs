import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = "http://localhost:5173";
const BACKEND_URL = "http://localhost:8080";
const OUTPUT_DIR = "D:/sms/target/playwright-smoke";

const routes = [
  { name: "login-page", username: null, hash: "" },
  { name: "admin-workbench", username: "sms.admin", hash: "#/workbench" },
  { name: "admin-my-todos", username: "sms.admin", hash: "#/my-todos" },
  { name: "admin-my-reports", username: "sms.admin", hash: "#/my-reports" },
  { name: "admin-report-center", username: "sms.admin", hash: "#/report-center" },
  { name: "supervisor-workbench", username: "cargo.supervisor", hash: "#/workbench" },
  { name: "supervisor-my-todos", username: "cargo.supervisor", hash: "#/my-todos" },
  { name: "supervisor-my-reports", username: "cargo.supervisor", hash: "#/my-reports" },
  { name: "supervisor-rectification", username: "cargo.supervisor", hash: "#/rectification-tasks" },
  { name: "contact-workbench", username: "cargo.contact", hash: "#/workbench" },
  { name: "contact-report-center", username: "cargo.contact", hash: "#/report-center" },
  { name: "contact-department-workbench", username: "cargo.contact", hash: "#/department-workbench" },
  { name: "manager-workbench", username: "cargo.manager", hash: "#/workbench" },
  { name: "manager-department-workbench", username: "cargo.manager", hash: "#/department-workbench" },
];

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function login(username) {
  const response = await fetch(`${BACKEND_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username,
      password: "Sms@123456",
    }),
  });
  const body = await response.json();
  if (!response.ok || !body?.success) {
    throw new Error(`Login failed for ${username}: ${body?.message ?? response.statusText}`);
  }
  return body.data.token;
}

async function capturePage(browser, route) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1200 },
    baseURL: FRONTEND_URL,
  });

  if (route.username) {
    const token = await login(route.username);
    await context.addInitScript(
      ({ username, token }) => {
        window.localStorage.setItem("sms.auth.username", username);
        window.localStorage.setItem("sms.auth.token", token);
      },
      { username: route.username, token },
    );
  }

  const page = await context.newPage();
  await page.goto(`${FRONTEND_URL}/${route.hash}`, { waitUntil: "networkidle" });
  await page.screenshot({ path: path.join(OUTPUT_DIR, `${route.name}.png`), fullPage: true });
  const bodyText = await page.locator("body").innerText();

  const result = {
    name: route.name,
    username: route.username,
    hash: route.hash,
    title: await page.title(),
    url: page.url(),
    textPreview: bodyText.slice(0, 3000),
  };

  await fs.writeFile(path.join(OUTPUT_DIR, `${route.name}.txt`), bodyText, "utf8");
  await fs.writeFile(path.join(OUTPUT_DIR, `${route.name}.json`), JSON.stringify(result, null, 2), "utf8");
  await context.close();
  return result;
}

async function main() {
  await ensureDir(OUTPUT_DIR);
  const browser = await chromium.launch({ headless: true });
  const summary = [];
  try {
    for (const route of routes) {
      const result = await capturePage(browser, route);
      summary.push(result);
      console.log(`captured ${route.name}`);
    }
  } finally {
    await browser.close();
  }

  await fs.writeFile(path.join(OUTPUT_DIR, "summary.json"), JSON.stringify(summary, null, 2), "utf8");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

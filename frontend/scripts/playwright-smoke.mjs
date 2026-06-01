import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = process.env.SMS_SMOKE_FRONTEND_URL ?? "http://localhost:4174";
const BACKEND_URL = process.env.SMS_SMOKE_BACKEND_URL ?? "http://localhost:8080";
const OUTPUT_DIR = "D:/sms/target/playwright-smoke";

const routes = [
  { name: "login-page", username: null, hash: "" },
  { name: "info-admin-workbench", username: "sms.admin", hash: "#/workbench" },
  { name: "info-admin-my-todos", username: "sms.admin", hash: "#/my-todos" },
  { name: "info-admin-report-center", username: "sms.admin", hash: "#/reports/center" },
  { name: "reporter-owner-workbench", username: "cargo.supervisor", hash: "#/workbench" },
  { name: "reporter-owner-my-reports", username: "cargo.supervisor", hash: "#/my-reports" },
  { name: "reporter-owner-rectification", username: "cargo.supervisor", hash: "#/rectification/tasks" },
  { name: "system-contact-workbench", username: "cargo.contact", hash: "#/workbench" },
  { name: "system-contact-report-center", username: "cargo.contact", hash: "#/reports/center" },
  { name: "system-contact-department-workbench", username: "cargo.contact", hash: "#/rectification/department" },
  { name: "office-lead-workbench", username: "cargo.officelead", hash: "#/workbench" },
  { name: "office-lead-department-workbench", username: "cargo.officelead", hash: "#/rectification/department" },
  { name: "safety-office-lead-workbench", username: "safety.officelead", hash: "#/workbench" },
  { name: "safety-office-lead-safety-side", username: "safety.officelead", hash: "#/rectification/verification" },
  { name: "system-owner-workbench", username: "cargo.manager", hash: "#/workbench" },
  { name: "system-owner-department-workbench", username: "cargo.manager", hash: "#/rectification/department" },
  { name: "safety-contact-workbench", username: "safety.contact", hash: "#/workbench" },
  { name: "safety-contact-safety-side", username: "safety.contact", hash: "#/rectification/verification" },
  { name: "safety-auditor-workbench", username: "safety.auditor", hash: "#/workbench" },
  { name: "safety-auditor-safety-side", username: "safety.auditor", hash: "#/rectification/verification" },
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
      password: "admin123",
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
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push({ type: "console", text: message.text() });
    }
  });
  page.on("pageerror", (error) => {
    errors.push({ type: "pageerror", text: String(error) });
  });
  page.on("response", (response) => {
    if (response.status() >= 400 && response.url().includes("/api/")) {
      errors.push({
        type: "response",
        status: response.status(),
        url: response.url(),
      });
    }
  });
  await page.goto(`${FRONTEND_URL}/${route.hash}`, { waitUntil: "networkidle" });
  await page.screenshot({ path: path.join(OUTPUT_DIR, `${route.name}.png`), fullPage: true });
  const bodyText = await page.locator("body").innerText();

  const result = {
    name: route.name,
    username: route.username,
    hash: route.hash,
    title: await page.title(),
    url: page.url(),
    errors,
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
  const failures = summary.filter((item) => item.errors.length > 0);
  if (failures.length > 0) {
    for (const failure of failures) {
      console.error(`console/network errors on ${failure.name}`);
      for (const error of failure.errors) {
        console.error(JSON.stringify(error));
      }
    }
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = "http://localhost:5173";
const BACKEND_URL = "http://localhost:8080";
const PASSWORD = "admin123";
const OUTPUT_DIR = "D:/sms/target/p0-workbench-persona-smoke";

const accounts = ["sms.admin", "cargo.contact", "cargo.supervisor", "cargo.officelead", "cargo.manager"];
const routes = [
  { id: "workbench", hash: "#/workbench", requiresTableText: false },
  { id: "rectification-tasks", hash: "#/rectification/tasks", requiresTableText: true },
  { id: "rectification-department", hash: "#/rectification/department", requiresTableText: true },
];

function slug(value) {
  return value.replace(/[^a-z0-9._-]+/gi, "-").replace(/^-+|-+$/g, "");
}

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

function routeWasAllowed(pageUrl, hash) {
  return pageUrl.includes(hash);
}

function evaluateBodyText(text, route, allowed) {
  const failures = [];
  const notes = [];
  const normalized = text.replace(/\s+/g, " ").trim();

  if (/部门负责人\s*\/?\s*Cargo Handling Ops Office/.test(normalized)) {
    failures.push("body exposes role/office combination: 部门负责人 / Cargo Handling Ops Office");
  }

  if (route.requiresTableText && allowed) {
    if (!text.includes("任务编号") && !text.includes("报告编号")) {
      failures.push(`${route.id} is missing table-like keyword: 任务编号 or 报告编号`);
    }
    if (text.includes("当前用户无权限执行该操作")) {
      failures.push(`${route.id} contains legacy permission prompt`);
    }
  }

  if (route.requiresTableText && !allowed) {
    notes.push(`route protected and redirected before table assertion: ${route.hash}`);
  }

  return { failures, notes };
}

async function captureRoute(browser, username, token, route) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1200 },
    baseURL: FRONTEND_URL,
  });

  await context.addInitScript(
    ({ savedUsername, savedToken }) => {
      window.localStorage.setItem("sms.auth.username", savedUsername);
      window.localStorage.setItem("sms.auth.token", savedToken);
    },
    { savedUsername: username, savedToken: token },
  );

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
      errors.push({ type: "response", status: response.status(), url: response.url() });
    }
  });

  const name = `${slug(username)}-${route.id}`;
  await page.goto(`${FRONTEND_URL}/${route.hash}`, { waitUntil: "networkidle" });
  await page.screenshot({ path: path.join(OUTPUT_DIR, `${name}.png`), fullPage: true });
  const bodyText = await page.locator("body").innerText();
  await fs.writeFile(path.join(OUTPUT_DIR, `${name}.txt`), bodyText, "utf8");

  const allowed = routeWasAllowed(page.url(), route.hash);
  const bodyCheck = evaluateBodyText(bodyText, route, allowed);
  const failures = [
    ...errors.map((error) => `browser ${error.type}: ${JSON.stringify(error)}`),
    ...bodyCheck.failures,
  ];

  const result = {
    name,
    username,
    route: route.id,
    requestedHash: route.hash,
    actualUrl: page.url(),
    allowed,
    notes: bodyCheck.notes,
    errors,
    failures,
    textFile: `${name}.txt`,
    screenshot: `${name}.png`,
    textPreview: bodyText.slice(0, 1200),
  };
  await fs.writeFile(path.join(OUTPUT_DIR, `${name}.json`), JSON.stringify(result, null, 2), "utf8");
  await context.close();
  return result;
}

async function main() {
  await ensureDir(OUTPUT_DIR);
  const checkedAt = new Date().toISOString();
  const tokens = new Map();
  const results = [];
  for (const username of accounts) {
    try {
      tokens.set(username, await login(username));
    } catch (error) {
      results.push({
        name: `${slug(username)}-login`,
        username,
        route: "login",
        requestedHash: "",
        actualUrl: "",
        allowed: false,
        notes: [],
        errors: [],
        failures: [`login failed: ${error instanceof Error ? error.message : String(error)}`],
      });
    }
  }

  const browser = await chromium.launch({ headless: true });
  try {
    for (const username of accounts) {
      const token = tokens.get(username);
      if (!token) {
        continue;
      }
      for (const route of routes) {
        try {
          const result = await captureRoute(browser, username, token, route);
          results.push(result);
          console.log(`${result.failures.length === 0 ? "PASS" : "FAIL"} ${result.name} -> ${result.actualUrl}`);
        } catch (error) {
          const result = {
            name: `${slug(username)}-${route.id}`,
            username,
            route: route.id,
            requestedHash: route.hash,
            actualUrl: "",
            allowed: false,
            notes: [],
            errors: [],
            failures: [`capture failed: ${error instanceof Error ? error.message : String(error)}`],
          };
          results.push(result);
          console.log(`FAIL ${result.name}`);
        }
      }
    }
  } finally {
    await browser.close();
  }

  const failures = results.flatMap((result) => result.failures.map((failure) => ({ name: result.name, failure })));
  const summary = {
    checkedAt,
    frontendUrl: FRONTEND_URL,
    backendUrl: BACKEND_URL,
    outputDir: OUTPUT_DIR,
    accounts,
    routes: routes.map((route) => route.hash),
    totals: {
      pages: results.filter((result) => result.requestedHash).length,
      failures: failures.length,
      loginFailures: results.filter((result) => result.route === "login" && result.failures.length > 0).length,
      redirectedProtectedRoutes: results.filter((result) => result.requestedHash && result.route !== "workbench" && !result.allowed).length,
    },
    results,
    failures,
  };
  await fs.writeFile(path.join(OUTPUT_DIR, "summary.json"), JSON.stringify(summary, null, 2), "utf8");

  if (failures.length > 0) {
    for (const failure of failures) {
      console.error(`${failure.name}: ${failure.failure}`);
    }
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

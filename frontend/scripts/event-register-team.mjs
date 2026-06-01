import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = "http://localhost:4174";
const BACKEND_URL = "http://localhost:8080";
const PASSWORD = "admin123";
const OUTPUT_DIR = "D:/sms/target/playwright-event-register-team";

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
  const context = await browser.newContext({ viewport: { width: 1600, height: 1300 } });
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

async function poll(check, message, timeoutMs = 15000, intervalMs = 500) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    const result = await check();
    if (result) {
      return result;
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  throw new Error(message);
}

async function listEvents(token) {
  return apiRequest("/api/events", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

async function getEventDetail(token, eventNo) {
  return apiRequest(`/api/events/${encodeURIComponent(eventNo)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

async function waitForEventByTitle(token, title) {
  return poll(async () => {
    const events = await listEvents(token);
    return events.find((item) => item.eventTitle === title) ?? null;
  }, `event ${title} not found`);
}

async function main() {
  await ensureDir(OUTPUT_DIR);
  const runId = Date.now().toString().slice(-6);
  const eventTitle = `事件登记样例-${runId}`;

  const adminToken = await login("sms.admin");
  const browser = await chromium.launch({ headless: true });
  const adminSession = await createSession(browser, "sms.admin", adminToken);

  await adminSession.page.goto(`${FRONTEND_URL}/#/events/register`, { waitUntil: "networkidle" });
  await adminSession.page.getByTestId("event-create-title").fill(eventTitle);
  await adminSession.page.getByTestId("event-create-level").selectOption("GENERAL");
  await adminSession.page.getByTestId("event-create-category").fill("地面保障");
  await adminSession.page.getByTestId("event-create-department").selectOption("CARGO-HANDLING");
  await adminSession.page.getByTestId("event-create-description").fill("Playwright 验收：事件登记、事件分级和调查团队维护。");
  await adminSession.page.getByTestId("event-create-submit").click();

  const createdEvent = await waitForEventByTitle(adminToken, eventTitle);
  assert.equal(createdEvent.eventTitle, eventTitle);

  await adminSession.page.getByTestId(`event-register-row-${createdEvent.eventNo}`).waitFor({ timeout: 15000 });
  await adminSession.page.getByTestId(`event-register-row-${createdEvent.eventNo}`).click();
  await adminSession.page.getByTestId("event-triage-level").selectOption("MAJOR");
  await adminSession.page.getByTestId("event-triage-team-leader").selectOption("sms.admin");
  await adminSession.page.getByTestId("event-triage-comment").fill("Playwright 验收：由安全管理员牵头开展事件调查。");
  await adminSession.page.getByTestId("event-triage-submit").click();

  const triagedEvent = await poll(async () => {
    const detail = await getEventDetail(adminToken, createdEvent.eventNo);
    return detail.eventStatus === "TEAM_ASSIGNED" ? detail : null;
  }, `event ${createdEvent.eventNo} not triaged`);
  assert.equal(triagedEvent.teamLeaderUsername, "sms.admin");

  await adminSession.page.goto(`${FRONTEND_URL}/#/events/investigations`, { waitUntil: "networkidle" });
  await adminSession.page.getByTestId(`event-investigation-row-${createdEvent.eventNo}`).waitFor({ timeout: 15000 });
  await adminSession.page.getByTestId(`event-investigation-row-${createdEvent.eventNo}`).click();
  await adminSession.page.getByTestId("event-team-username").selectOption("cargo.contact");
  await adminSession.page.getByTestId("event-team-role").selectOption("MEMBER");
  await adminSession.page.getByTestId("event-team-submit").click();

  const teamUpdatedEvent = await poll(async () => {
    const detail = await getEventDetail(adminToken, createdEvent.eventNo);
    return detail.teamMembers.some((item) => item.username === "cargo.contact") ? detail : null;
  }, `event ${createdEvent.eventNo} team member not created`);

  assert.equal(teamUpdatedEvent.teamMembers.length > 0, true);
  assert.equal(teamUpdatedEvent.teamMembers.some((item) => item.username === "cargo.contact"), true);

  await adminSession.page.screenshot({
    path: path.join(OUTPUT_DIR, `event-register-team-${runId}.png`),
    fullPage: true,
  });

  await fs.writeFile(
    path.join(OUTPUT_DIR, `summary-${runId}.json`),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        eventNo: createdEvent.eventNo,
        eventTitle,
        finalStatus: teamUpdatedEvent.eventStatus,
        teamMembers: teamUpdatedEvent.teamMembers.map((item) => item.username),
      },
      null,
      2,
    ),
    "utf8",
  );

  await adminSession.context.close();
  await browser.close();
  console.log(`event register and team passed: ${createdEvent.eventNo}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


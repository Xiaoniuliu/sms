import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = "http://localhost:4174";
const BACKEND_URL = "http://localhost:8080";
const PASSWORD = "admin123";
const OUTPUT_DIR = "D:/sms/target/playwright-event-investigation";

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

async function fetchUserDirectory(adminToken) {
  const users = await apiRequest("/api/users", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  return new Map(users.map((user) => [user.username, user]));
}

function requireUser(userDirectory, username) {
  const user = userDirectory.get(username);
  assert.ok(user, `missing test user: ${username}`);
  return user;
}

async function createSession(browser, username, token) {
  const context = await browser.newContext({ viewport: { width: 1600, height: 1400 } });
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

async function poll(check, message, timeoutMs = 20000, intervalMs = 500) {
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

async function selectDateTime(page, testId) {
  await page.getByTestId(testId).click();
  await page.getByRole("button", { name: "今天" }).click();
  await page.getByRole("button", { name: "确认" }).click();
}

async function getEventDetail(token, eventNo) {
  return apiRequest(`/api/events/${encodeURIComponent(eventNo)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

async function createPreparedEvent(adminToken, eventTitle) {
  const createdEvent = await apiRequest("/api/events", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      eventTitle,
      eventLevel: "GENERAL",
      eventCategory: "地面运行",
      description: "Playwright 验收：调查内容、调查报告和纠正措施。",
      departmentCode: "CARGO-HANDLING",
    }),
  });

  await apiRequest(`/api/events/${createdEvent.eventNo}/triage`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      eventLevel: "MAJOR",
      teamLeaderUsername: "sms.admin",
      comment: "Playwright 验收：进入正式调查阶段。",
    }),
  });

  return createdEvent.eventNo;
}

async function closeEventActionByApi(adminToken, officeLeadToken, supervisorToken, eventNo, userDirectory) {
  const adminUser = requireUser(userDirectory, "sms.admin");
  const supervisorUser = requireUser(userDirectory, "cargo.supervisor");
  const officeLeadUser = requireUser(userDirectory, "cargo.officelead");
  const detailWithAction = await poll(async () => {
    const detail = await getEventDetail(adminToken, eventNo);
    return detail.actions.length > 0 ? detail : null;
  }, `event ${eventNo} action not created`);

  const taskNo = detailWithAction.actions[0].rectificationTaskNo;
  assert.ok(taskNo, "expected linked rectification task");

  await apiRequest(`/api/rectifications/${encodeURIComponent(taskNo)}/plan`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${supervisorToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      submittedBy: String(supervisorUser.userId),
      planContent: "补齐调查措施执行计划并组织岗位交底。",
      planDueDate: "2026-05-12T18:00:00+08:00",
      evidenceKey: "event-plan-proof-ui",
    }),
  });

  await apiRequest(`/api/rectifications/${encodeURIComponent(taskNo)}/plan-approval`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${officeLeadToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      approver: String(officeLeadUser.userId),
      approved: true,
      comment: "Playwright 验收：措施计划通过。",
    }),
  });

  await apiRequest(`/api/rectifications/${encodeURIComponent(taskNo)}/result`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${supervisorToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      submittedBy: String(supervisorUser.userId),
      result: "已完成调查措施执行并提交执行结果。",
      evidenceKey: "event-result-proof-ui",
    }),
  });

  await apiRequest(`/api/rectifications/${encodeURIComponent(taskNo)}/completion-approval`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${officeLeadToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      approver: String(officeLeadUser.userId),
      approved: true,
      comment: "Playwright 验收：措施执行完成。",
    }),
  });

  await apiRequest(`/api/rectifications/${encodeURIComponent(taskNo)}/verify`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      verifier: String(adminUser.userId),
      passed: true,
      comment: "Playwright 验收：措施验证通过。",
    }),
  });

  return taskNo;
}

async function main() {
  await ensureDir(OUTPUT_DIR);
  const runId = Date.now().toString().slice(-6);
  const eventTitle = `调查台账样例-${runId}`;

  const adminToken = await login("sms.admin");
  const officeLeadToken = await login("cargo.officelead");
  const supervisorToken = await login("cargo.supervisor");
  const userDirectory = await fetchUserDirectory(adminToken);
  const eventNo = await createPreparedEvent(adminToken, eventTitle);

  const browser = await chromium.launch({ headless: true });
  const adminSession = await createSession(browser, "sms.admin", adminToken);

  await adminSession.page.goto(`${FRONTEND_URL}/#/events/investigations`, { waitUntil: "networkidle" });
  await adminSession.page.getByTestId(`event-investigation-row-${eventNo}`).waitFor({ timeout: 15000 });
  await adminSession.page.getByTestId(`event-investigation-row-${eventNo}`).click();

  await adminSession.page.getByTestId("event-evidence-file-name").fill("调查照片.png");
  await adminSession.page.getByTestId("event-evidence-file-key").fill(`event-evidence-${runId}`);
  await adminSession.page.getByTestId("event-evidence-description").fill("Playwright 验收：现场证据。");
  await adminSession.page.getByTestId("event-evidence-submit").click();

  await adminSession.page.getByTestId("event-timeline-stage").fill("现场复核");
  await adminSession.page.getByTestId("event-timeline-description").fill("完成现场复核和岗位访谈。");
  await adminSession.page.getByTestId("event-timeline-submit").click();

  await adminSession.page.getByTestId("event-cause-category").selectOption("管理原因");
  await adminSession.page.getByTestId("event-cause-proposal").fill("增加班前复核项。");
  await adminSession.page.getByTestId("event-cause-description").fill("交接班复核项不完整，现场监督不到位。");
  await adminSession.page.getByTestId("event-cause-submit").click();

  await adminSession.page.getByTestId("event-report-summary").fill("调查确认交接班复核要求存在缺口。");
  await adminSession.page.getByTestId("event-report-analysis").fill("根因是交接班复核项缺失且监督执行不稳定。");
  await adminSession.page.getByTestId("event-report-recommendation").fill("追加调查措施并跟踪执行验证。");
  await adminSession.page.getByTestId("event-report-submit").click();

  await adminSession.page.getByTestId("event-report-approval-comment").fill("调查报告内容完整，可以转入措施执行。");
  await adminSession.page.getByTestId("event-report-approve").click();

  const approvedDetail = await poll(async () => {
    const detail = await getEventDetail(adminToken, eventNo);
    return detail.reports.some((item) => item.reportStatus === "APPROVED") ? detail : null;
  }, `event ${eventNo} report not approved`);
  assert.equal(approvedDetail.reports.at(-1).reportStatus, "APPROVED");

  await adminSession.page.getByTestId("event-action-title").fill(`调查措施-${runId}`);
  await adminSession.page.getByTestId("event-action-responsible").selectOption("cargo.supervisor");
  await adminSession.page.getByTestId("event-action-manager").selectOption("cargo.officelead");
  await selectDateTime(adminSession.page, "event-action-due-date");
  await adminSession.page.getByTestId("event-action-description").fill("新增班前复核表并纳入抽查。");
  await adminSession.page.getByTestId("event-action-submit").click();

  const taskNo = await closeEventActionByApi(adminToken, officeLeadToken, supervisorToken, eventNo, userDirectory);
  const feedbackPendingDetail = await poll(async () => {
    const detail = await getEventDetail(adminToken, eventNo);
    return detail.eventStatus === "FEEDBACK_PENDING" ? detail : null;
  }, `event ${eventNo} did not reach feedback pending`);

  assert.equal(feedbackPendingDetail.actions[0].rectificationTaskNo, taskNo);
  assert.equal(feedbackPendingDetail.actions[0].actionStatus, "CLOSED");

  await adminSession.page.reload({ waitUntil: "networkidle" });
  await adminSession.page.getByTestId(`event-investigation-row-${eventNo}`).click();
  await adminSession.page.screenshot({
    path: path.join(OUTPUT_DIR, `event-investigation-${runId}.png`),
    fullPage: true,
  });

  await fs.writeFile(
    path.join(OUTPUT_DIR, `summary-${runId}.json`),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        eventNo,
        eventTitle,
        taskNo,
        finalEventStatus: feedbackPendingDetail.eventStatus,
        finalActionStatus: feedbackPendingDetail.actions[0].actionStatus,
      },
      null,
      2,
    ),
    "utf8",
  );

  await adminSession.context.close();
  await browser.close();
  console.log(`event investigation and report passed: ${eventNo}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


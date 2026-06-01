import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const FRONTEND_URL = "http://localhost:4174";
const BACKEND_URL = "http://localhost:8080";
const PASSWORD = "admin123";
const OUTPUT_DIR = "D:/sms/target/playwright-feedback";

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

async function expectApiFailure(pathname, init = {}) {
  const response = await fetch(`${BACKEND_URL}${pathname}`, init);
  const body = await response.json().catch(() => null);
  assert.ok(!response.ok || !body?.success, `${pathname} should have failed`);
  return { response, body };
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

async function getEventDetail(token, eventNo) {
  return apiRequest(`/api/events/${encodeURIComponent(eventNo)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

async function listFeedbacks(token) {
  return apiRequest("/api/feedbacks", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

async function createFeedbackEligibleEvent(adminToken, officeLeadToken, supervisorToken, eventTitle, userDirectory) {
  const adminUser = requireUser(userDirectory, "sms.admin");
  const supervisorUser = requireUser(userDirectory, "cargo.supervisor");
  const officeLeadUser = requireUser(userDirectory, "cargo.officelead");
  const createdEvent = await apiRequest("/api/events", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      eventTitle,
      eventLevel: "GENERAL",
      eventCategory: "运行保障",
      description: "Playwright 验收：经验反馈发布前置事件。",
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
      comment: "为经验反馈准备闭环事件。",
    }),
  });

  await apiRequest(`/api/events/${createdEvent.eventNo}/report`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      reportSummary: "需要发布经验反馈的调查结论。",
      analysisConclusion: "问题来自执行标准不统一。",
      actionRecommendation: "发布经验反馈并跟踪整改。",
    }),
  });

  await apiRequest(`/api/events/${createdEvent.eventNo}/report-approval`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      approved: true,
      comment: "进入调查措施与经验反馈阶段。",
    }),
  });

  const actionDetail = await apiRequest(`/api/events/${createdEvent.eventNo}/actions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      actionTitle: `${eventTitle}-措施`,
      actionDescription: "完善标准并组织岗位交底。",
      responsibleUsername: "cargo.supervisor",
      managerUsername: "cargo.officelead",
      dueDate: "2026-05-21T18:00:00+08:00",
    }),
  });

  const taskNo = actionDetail.actions[0].rectificationTaskNo;
  await apiRequest(`/api/rectifications/${encodeURIComponent(taskNo)}/plan`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${supervisorToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      submittedBy: String(supervisorUser.userId),
      planContent: "补齐标准并组织交底。",
      planDueDate: "2026-05-12T18:00:00+08:00",
      evidenceKey: "feedback-plan-proof",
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
      comment: "计划通过。",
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
      result: "执行完成并提交结果。",
      evidenceKey: "feedback-result-proof",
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
      comment: "完工通过。",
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
      comment: "安全验证通过。",
    }),
  });

  const feedbackPendingEvent = await poll(async () => {
    const detail = await getEventDetail(adminToken, createdEvent.eventNo);
    return detail.eventStatus === "FEEDBACK_PENDING" ? detail : null;
  }, `event ${createdEvent.eventNo} not ready for feedback`);

  return feedbackPendingEvent.eventNo;
}

async function main() {
  await ensureDir(OUTPUT_DIR);
  const runId = Date.now().toString().slice(-6);
  const eventTitle = `经验反馈样例-${runId}`;
  const feedbackTitle = `经验反馈发布样例-${runId}`;

  const adminToken = await login("sms.admin");
  const userDirectory = await fetchUserDirectory(adminToken);
  const officeLeadToken = await login("cargo.officelead");
  const managerToken = await login("cargo.manager");
  const supervisorToken = await login("cargo.supervisor");
  const eventNo = await createFeedbackEligibleEvent(adminToken, officeLeadToken, supervisorToken, eventTitle, userDirectory);

  const browser = await chromium.launch({ headless: true });
  const adminSession = await createSession(browser, "sms.admin", adminToken);

  await adminSession.page.goto(`${FRONTEND_URL}/#/events/feedbacks`, { waitUntil: "networkidle" });
  await adminSession.page.getByTestId("feedback-create-event").selectOption(eventNo);
  await adminSession.page.getByTestId("feedback-title").fill(feedbackTitle);
  await adminSession.page.getByTestId("feedback-content").fill("Playwright 验收：发布给相关岗位的经验反馈。");
  await adminSession.page.getByTestId("feedback-create-submit").click();

  const createdFeedback = await poll(async () => {
    const feedbacks = await listFeedbacks(adminToken);
    return feedbacks.find((item) => item.sourceEventNo === eventNo && item.feedbackTitle === feedbackTitle) ?? null;
  }, `feedback for event ${eventNo} not created`);

  await adminSession.page.getByTestId(`feedback-row-${createdFeedback.feedbackNo}`).waitFor({ timeout: 15000 });
  await adminSession.page.getByTestId(`feedback-row-${createdFeedback.feedbackNo}`).click();
  await adminSession.page.getByTestId("feedback-review-comment").fill("Playwright 验收：反馈内容完整。");
  await adminSession.page.getByTestId("feedback-review-submit").click();

  const reviewedFeedback = await poll(async () => {
    const feedbacks = await listFeedbacks(adminToken);
    return feedbacks.find((item) => item.feedbackNo === createdFeedback.feedbackNo && item.feedbackStatus === "REVIEW_PENDING") ?? null;
  }, `feedback ${createdFeedback.feedbackNo} not reviewed`);
  assert.equal(reviewedFeedback.feedbackStatus, "REVIEW_PENDING");

  await expectApiFailure(`/api/feedbacks/${encodeURIComponent(createdFeedback.feedbackNo)}/publish`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ comment: "待审核状态不能直接发布。" }),
  });
  await expectApiFailure(`/api/feedbacks/${encodeURIComponent(createdFeedback.feedbackNo)}/review`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${managerToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ approved: true, comment: "非指定审核人不能审核。" }),
  });

  await adminSession.page.getByTestId("feedback-review-approve").click();
  const approvedFeedback = await poll(async () => {
    const feedbacks = await listFeedbacks(adminToken);
    return feedbacks.find((item) => item.feedbackNo === createdFeedback.feedbackNo && item.feedbackStatus === "REVIEW_APPROVED") ?? null;
  }, `feedback ${createdFeedback.feedbackNo} not approved`);
  assert.equal(approvedFeedback.feedbackStatus, "REVIEW_APPROVED");

  await adminSession.page.getByTestId("feedback-publish-comment").fill("Playwright 验收：正式发布。");
  await adminSession.page.getByTestId("feedback-publish-submit").click();

  const publishedFeedback = await poll(async () => {
    const feedbacks = await listFeedbacks(adminToken);
    return feedbacks.find((item) => item.feedbackNo === createdFeedback.feedbackNo && item.feedbackStatus === "PUBLISHED") ?? null;
  }, `feedback ${createdFeedback.feedbackNo} not published`);
  assert.equal(publishedFeedback.feedbackStatus, "PUBLISHED");

  await adminSession.page.getByTestId("feedback-archive-comment").fill("Playwright 验收：发布完成后归档。");
  await adminSession.page.getByTestId("feedback-archive-submit").click();

  const archivedFeedback = await poll(async () => {
    const feedbacks = await listFeedbacks(adminToken);
    return feedbacks.find((item) => item.feedbackNo === createdFeedback.feedbackNo && item.feedbackStatus === "ARCHIVED") ?? null;
  }, `feedback ${createdFeedback.feedbackNo} not archived`);

  const closedEvent = await poll(async () => {
    const detail = await getEventDetail(adminToken, eventNo);
    return detail.eventStatus === "CLOSED" ? detail : null;
  }, `event ${eventNo} not closed after feedback publish`);

  assert.equal(closedEvent.feedback.feedbackNo, createdFeedback.feedbackNo);

  await adminSession.page.screenshot({
    path: path.join(OUTPUT_DIR, `feedback-publish-${runId}.png`),
    fullPage: true,
  });

  await fs.writeFile(
    path.join(OUTPUT_DIR, `summary-${runId}.json`),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        eventNo,
        feedbackNo: createdFeedback.feedbackNo,
        feedbackTitle,
        finalFeedbackStatus: archivedFeedback.feedbackStatus,
        finalEventStatus: closedEvent.eventStatus,
      },
      null,
      2,
    ),
    "utf8",
  );

  await adminSession.context.close();
  await browser.close();
  console.log(`feedback publish passed: ${createdFeedback.feedbackNo}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


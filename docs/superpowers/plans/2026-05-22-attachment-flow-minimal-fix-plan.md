# SMS Attachment Flow Minimal Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make submitted workflow attachments visible across the report-to-rectification flow, auto-refresh submitted plan/result attachments after action submit, and clearly isolate backend API work required for missing action-upload stages.

**Architecture:** First apply a frontend-only visibility fix in `RectificationsPage` using existing DTO fields and existing backend behavior. Then fix one backend grouping bug for report submit timeline attachments. Finally document the API expansion required for action uploads that are not currently supported, without adding unsupported frontend buttons.

**Tech Stack:** React 18, Vite, TypeScript, Spring Boot, MySQL-backed local API at `http://localhost:5173/api`, existing `AttachmentCenter`, `SmsActionDrawer`, `SmsTimeline`, and SMS wrapper components.

---

## Scope And Safety Rules

- Do not change unrelated page layout, route structure, auth, Docker, deployment, or database seed data.
- Do not invent unsupported upload buttons for actions whose backend request DTOs do not yet accept `attachmentNos`.
- Do not use H2 as acceptance. Verification must use the running MySQL-backed local service.
- Preserve existing attachment upload semantics:
  - Draft before action submit.
  - Confirmed after action submit.
  - Read-only panels show confirmed attachments only.
- Preserve existing role/persona baseline:
  - `sms.admin`
  - `cargo.contact`
  - `cargo.supervisor`
  - `cargo.officelead`
  - `cargo.manager`

## File Map

- Modify: `frontend/src/pages/RectificationsPage.tsx`
  - Add a local flow attachment aggregation helper.
  - Add a read-only "流程附件总览" section in the action drawer.
  - Reuse existing `sourceReportAttachments`, `feedbackHistory.attachments`, `getAttachmentStageLabel`, `getAttachmentStatusLabel`, `resolveAttachmentUploader`, and `formatDateTime`.

- Modify: `src/main/java/com/cargoair/sms/report/application/query/ReportQueryService.java`
  - Attach `REPORT_SUBMIT` files to the `SUBMIT` timeline row.
  - Keep existing report attachment storage behavior unchanged.

- Test/Verify: one-off API flow command run from `D:\sms`
  - Create a report with report-submit attachment.
  - Add review and assign attachments.
  - Drive rectification plan/result with attachments.
  - Confirm each stage still sees submitted attachments.

- Test/Verify: one-off Playwright visual flow command run from `D:\sms\frontend`
  - Open department action drawer and assert submitted source attachments are visible in the action drawer.

---

### Task 1: Frontend Action Drawer Attachment Overview

**Files:**
- Modify: `D:\sms\frontend\src\pages\RectificationsPage.tsx`

- [ ] **Step 1: Add local helper types and aggregation functions near existing attachment helpers**

Add these definitions after `formatAttachmentMarks(...)` and before component state initialization:

```tsx
type RectificationFlowAttachment = AttachmentFileSummary & {
  flowSource: "source-report" | "rectification-feedback";
  flowLabel: string;
};

function byUploadedAt(left: RectificationFlowAttachment, right: RectificationFlowAttachment) {
  const leftTime = left.uploadedAt ? new Date(left.uploadedAt).getTime() : 0;
  const rightTime = right.uploadedAt ? new Date(right.uploadedAt).getTime() : 0;
  return leftTime - rightTime;
}

function collectFlowAttachments(task: RectificationTaskDetail | null): RectificationFlowAttachment[] {
  if (!task) {
    return [];
  }

  const sourceAttachments = (task.sourceReportAttachments ?? []).map((item) => ({
    ...item,
    flowSource: "source-report" as const,
    flowLabel: "来源报告附件",
  }));

  const feedbackAttachments = (task.feedbackHistory ?? []).flatMap((feedback) =>
    (feedback.attachments ?? []).map((item) => ({
      ...item,
      flowSource: "rectification-feedback" as const,
      flowLabel: getRectificationFeedbackTypeLabel(feedback.feedbackType),
    })),
  );

  return [...sourceAttachments, ...feedbackAttachments]
    .filter((item) => item.status === "CONFIRMED")
    .sort(byUploadedAt);
}
```

- [ ] **Step 2: Add a local renderer for the read-only overview section**

Add this function before `renderDetailContent()`:

```tsx
function renderFlowAttachmentOverview() {
  const attachments = collectFlowAttachments(selectedTask);

  return (
    <SectionBlock title="流程附件总览" description="只读查看已随报告和整改流程提交的附件，当前动作附件请在本动作表单中上传。">
      {attachments.length ? (
        <div className="overflow-hidden border-y border-slate-200">
          {attachments.map((item) => (
            <div
              key={`${item.flowSource}-${item.attachmentNo || item.fileKey}`}
              className="grid gap-2 border-b border-slate-100 py-3 last:border-b-0 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">{item.fileName}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {item.flowLabel} / {getAttachmentStageLabel(item.stage)}
                </p>
              </div>
              <div className="text-xs leading-5 text-slate-500 md:text-right">
                <p>
                  {getAttachmentStatusLabel(item.status)} / 上传人：{resolveAttachmentUploader(users, item.uploadedBy, item.uploadedByName)}
                </p>
                <p>
                  {item.uploadedAt ? formatDateTime(item.uploadedAt) : "-"}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <WorkNotice>暂无已提交附件。</WorkNotice>
      )}
    </SectionBlock>
  );
}
```

- [ ] **Step 3: Insert the overview into the action drawer**

In `renderActionContent()`, immediately after the existing `SectionBlock title="任务信息"` block and before `canAccept`, insert:

```tsx
{renderFlowAttachmentOverview()}
```

Expected placement:

```tsx
<SectionBlock title="任务信息" description="处理前确认当前整改任务和所处阶段。">
  <SmsFieldGrid>
    <DetailField label="任务编号" value={selectedTask.taskNo} />
    <DetailField label="报告编号" value={selectedTask.sourceNo} />
    <DetailField label="当前阶段" value={getRectificationStageLabel(selectedTask.currentStage)} />
    <DetailField label="任务状态" value={getRectificationStatusLabel(selectedTask.status)} />
  </SmsFieldGrid>
</SectionBlock>

{renderFlowAttachmentOverview()}
```

- [ ] **Step 4: Run TypeScript/build verification**

Run:

```powershell
cd D:\sms\frontend
npm run build
```

Expected:

```text
vite v...
✓ built in ...
```

If Vite reports only chunk-size warnings, record them as non-blocking unless the build exits non-zero.

- [ ] **Step 5: Verify action drawer visibility with Playwright**

Run a one-off script from `D:\sms\frontend` against the local MySQL-backed service:

```powershell
cd D:\sms\frontend
node --input-type=module -e @'
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = "http://localhost:5173/api";
const FRONT = "http://localhost:5173";
const OUT = "D:/sms/target/attachment-flow-fix-check";
const PASSWORD = "admin123";

async function req(pathname, { token, method = "GET", body } = {}) {
  const response = await fetch(BASE + pathname, {
    method,
    headers: {
      ...(body && !(body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });
  const json = await response.json().catch(() => null);
  if (!response.ok || !json?.success) {
    throw new Error(`${method} ${pathname} -> ${response.status} ${json?.message || response.statusText}`);
  }
  return json.data;
}

async function login(username) {
  return (await req("/auth/login", { method: "POST", body: { username, password: PASSWORD } })).token;
}

async function upload(token, businessType, businessNo, stage, fileName) {
  const formData = new FormData();
  formData.append("businessType", businessType);
  formData.append("businessNo", businessNo);
  if (stage) {
    formData.append("stage", stage);
  }
  formData.append("file", new Blob([`attachment ${fileName}`], { type: "text/plain" }), fileName);
  return req("/files/upload", { method: "POST", token, body: formData });
}

async function createPendingAccept() {
  const adminToken = await login("sms.admin");
  const contactToken = await login("cargo.contact");
  const supervisorToken = await login("cargo.supervisor");
  const users = await req("/users", { token: adminToken });
  const byName = Object.fromEntries(users.map((user) => [user.username, user]));
  const now = Date.now().toString().slice(-6);
  const draftNo = `u${byName["cargo.supervisor"].userId}-draft-ui-${now}`;

  await upload(supervisorToken, "report-draft", draftNo, "REPORT_SUBMIT", `ui-submit-${now}.txt`);
  const report = await req("/reports", {
    token: supervisorToken,
    method: "POST",
    body: {
      type: "VOLUNTARY",
      title: `附件处理抽屉核对-${now}`,
      description: "附件处理抽屉核对",
      occurrenceTime: new Date().toISOString(),
      occurrenceLocation: "货站现场",
      flightNo: "CK-UI",
      aircraftNo: "B-UI",
      cargoType: "普通货物",
      dangerousGoodsClass: "",
      channel: "WEB",
      attachmentDraftNo: draftNo,
    },
  });

  const review = await upload(adminToken, "report", report.reportNo, "REPORT_REVIEW", `ui-review-${now}.txt`);
  await req(`/reports/${report.reportNo}/review`, {
    token: adminToken,
    method: "POST",
    body: {
      reviewer: String(byName["sms.admin"].userId),
      decision: "APPROVE",
      comment: "初审附件核对",
      attachmentNos: [review.attachmentNo],
    },
  });

  const assign = await upload(adminToken, "report", report.reportNo, "REPORT_ASSIGN_DEPARTMENT", `ui-assign-${now}.txt`);
  const assigned = await req(`/reports/${report.reportNo}/assign-department`, {
    token: adminToken,
    method: "POST",
    body: {
      assignedOrgCode: "CARGO-HANDLING-OPS",
      departmentContactUserId: String(byName["cargo.contact"].userId),
      comment: "分派附件核对",
      attachmentNos: [assign.attachmentNo],
    },
  });

  return { contactToken, reportNo: report.reportNo, taskNo: assigned.rectificationTaskNo, now };
}

await fs.mkdir(OUT, { recursive: true });
const data = await createPendingAccept();
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ baseURL: FRONT, viewport: { width: 1600, height: 1000 } });
await context.addInitScript(({ token }) => {
  localStorage.setItem("sms.auth.username", "cargo.contact");
  localStorage.setItem("sms.auth.token", token);
}, { token: data.contactToken });
const page = await context.newPage();
await page.goto(`${FRONT}/#/rectification/department`, { waitUntil: "networkidle" });
await page.getByText(data.taskNo, { exact: false }).first().waitFor({ timeout: 15000 });
const actionButton = page.locator(`tr:has-text("${data.taskNo}") button:has-text("处理")`);
await actionButton.click();
await page.getByText("流程附件总览", { exact: true }).waitFor({ timeout: 10000 });
const bodyText = await page.locator("body").textContent();
await page.screenshot({ path: path.join(OUT, "department-action-drawer-after-fix.png"), fullPage: false });
await browser.close();

if (!bodyText.includes(`ui-submit-${data.now}.txt`)) throw new Error("missing report submit attachment in action drawer");
if (!bodyText.includes(`ui-review-${data.now}.txt`)) throw new Error("missing review attachment in action drawer");
if (!bodyText.includes(`ui-assign-${data.now}.txt`)) throw new Error("missing assign attachment in action drawer");
console.log(JSON.stringify({ reportNo: data.reportNo, taskNo: data.taskNo, screenshot: path.join(OUT, "department-action-drawer-after-fix.png") }, null, 2));
'@
```

Expected:

```json
{
  "reportNo": "SR-...",
  "taskNo": "RT-...",
  "screenshot": "D:\\sms\\target\\attachment-flow-fix-check\\department-action-drawer-after-fix.png"
}
```

---

### Task 2: Report Submit Timeline Attachment Mapping

**Files:**
- Modify: `D:\sms\src\main\java\com\cargoair\sms\report\application\query\ReportQueryService.java`

- [ ] **Step 1: Change timeline mapping to pass `report.getReportNo()`**

Replace:

```java
detail.put("timeline", disposals.stream()
        .map(item -> toTimelineRow(item, attachmentsByActionNo, userMap))
        .toList());
```

With:

```java
detail.put("timeline", disposals.stream()
        .map(item -> toTimelineRow(item, report.getReportNo(), attachmentsByActionNo, userMap))
        .toList());
```

- [ ] **Step 2: Update `toTimelineRow` signature**

Replace:

```java
private Map<String, Object> toTimelineRow(ReportDisposalEntity item,
                                          Map<String, List<Map<String, Object>>> attachmentsByActionNo,
                                          Map<Long, UserEntity> userMap) {
```

With:

```java
private Map<String, Object> toTimelineRow(ReportDisposalEntity item,
                                          String reportNo,
                                          Map<String, List<Map<String, Object>>> attachmentsByActionNo,
                                          Map<Long, UserEntity> userMap) {
```

- [ ] **Step 3: Attach report submit files to the submit timeline row**

Replace:

```java
row.put("attachments", attachmentsByActionNo.getOrDefault(actionNo, List.of()));
```

With:

```java
List<Map<String, Object>> rowAttachments = attachmentsByActionNo.getOrDefault(actionNo, List.of());
if ("SUBMIT".equals(item.getActionCode()) && reportNo != null && !reportNo.isBlank()) {
    rowAttachments = attachmentsByActionNo.getOrDefault(reportNo, rowAttachments);
}
row.put("attachments", rowAttachments);
```

- [ ] **Step 4: Verify backend compiles**

Run:

```powershell
cd D:\sms
mvn -DskipTests compile
```

Expected:

```text
BUILD SUCCESS
```

- [ ] **Step 5: Verify report submit timeline via API**

Run:

```powershell
cd D:\sms
node --input-type=module -e @'
const BASE = "http://localhost:5173/api";
const PASSWORD = "admin123";
async function req(pathname, { token, method = "GET", body } = {}) {
  const response = await fetch(BASE + pathname, {
    method,
    headers: {
      ...(body && !(body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });
  const json = await response.json().catch(() => null);
  if (!response.ok || !json?.success) {
    throw new Error(`${method} ${pathname} -> ${response.status} ${json?.message || response.statusText}`);
  }
  return json.data;
}
async function login(username) {
  return (await req("/auth/login", { method: "POST", body: { username, password: PASSWORD } })).token;
}
async function upload(token, businessType, businessNo, stage, fileName) {
  const formData = new FormData();
  formData.append("businessType", businessType);
  formData.append("businessNo", businessNo);
  if (stage) formData.append("stage", stage);
  formData.append("file", new Blob([fileName], { type: "text/plain" }), fileName);
  return req("/files/upload", { method: "POST", token, body: formData });
}

const token = await login("cargo.supervisor");
const usersToken = await login("sms.admin");
const users = await req("/users", { token: usersToken });
const supervisor = users.find((user) => user.username === "cargo.supervisor");
const now = Date.now().toString().slice(-6);
const draftNo = `u${supervisor.userId}-draft-submit-timeline-${now}`;
await upload(token, "report-draft", draftNo, "REPORT_SUBMIT", `submit-timeline-${now}.txt`);
const report = await req("/reports", {
  token,
  method: "POST",
  body: {
    type: "VOLUNTARY",
    title: `提交时间线附件核对-${now}`,
    description: "提交时间线附件核对",
    occurrenceTime: new Date().toISOString(),
    occurrenceLocation: "货站现场",
    flightNo: "CK-TL",
    aircraftNo: "B-TL",
    cargoType: "普通货物",
    dangerousGoodsClass: "",
    channel: "WEB",
    attachmentDraftNo: draftNo,
  },
});
const detail = await req(`/reports/${report.reportNo}`, { token });
const submitRow = (detail.timeline || []).find((item) => item.actionCode === "SUBMIT");
if (!submitRow) throw new Error("missing SUBMIT timeline row");
if ((submitRow.attachments || []).length !== 1) throw new Error(`expected 1 submit attachment, got ${(submitRow.attachments || []).length}`);
console.log(JSON.stringify({ reportNo: report.reportNo, submitAttachmentCount: submitRow.attachments.length }, null, 2));
'@
```

Expected:

```json
{
  "reportNo": "SR-...",
  "submitAttachmentCount": 1
}
```

---

### Task 3: Record Backend Upload Expansion As A Blocked Follow-Up

**Files:**
- Modify: `D:\sms\docs\superpowers\plans\2026-05-22-attachment-flow-minimal-fix-plan.md`
- Do not modify backend DTOs in this task.

- [x] **Step 1: Add a follow-up section at the end of this plan**

Append this section after Task 2:

```markdown
## Blocked Follow-Up: Full Action Upload Support

This is not part of the minimal frontend visibility fix. It requires backend API/DTO changes and must be confirmed before implementation.

Actions currently missing complete upload support:

- 部门接收
- 内部分派
- 计划审批
- 完工审批
- 安全侧处理

Required backend files when approved:

- `src/main/java/com/cargoair/sms/support/api/AttachmentStage.java`
- `src/main/java/com/cargoair/sms/support/api/FileController.java`
- `src/main/java/com/cargoair/sms/rectification/api/RectificationController.java`
- `src/main/java/com/cargoair/sms/rectification/application/command/*`
- `src/main/java/com/cargoair/sms/rectification/application/query/RectificationQueryService.java`
- `frontend/src/lib/sms-types.ts`
- `frontend/src/lib/sms-api.ts`
- `frontend/src/pages/RectificationsPage.tsx`

Required semantics:

- Each action request DTO accepts `attachmentNos`.
- Each action command confirms drafts with the action-specific stage and action number.
- Query DTO returns confirmed action attachments.
- Frontend adds exactly one upload entry per supported action form.
- Frontend confirmation modal lists action name, draft count, and draft file names before submit.
- Detail/history/source/summary panels remain read-only.
```

- [x] **Step 2: Stop before implementing backend API expansion**

Do not add upload buttons for missing action stages until the user explicitly approves the backend/API expansion.

Expected state after Tasks 1-3:

- The user can see submitted report and rectification attachments in the action drawer.
- Report submit timeline shows submit attachments.
- Missing action-upload stages are documented, not hidden by unsupported frontend buttons.

---

## Blocked Follow-Up: Full Action Upload Support

This is not part of the minimal frontend visibility fix. It requires backend API/DTO changes and must be confirmed before implementation.

Actions currently missing complete upload support:

- 部门接收
- 内部分派
- 计划审批
- 完工审批
- 安全侧处理

Required backend files when approved:

- `src/main/java/com/cargoair/sms/support/api/AttachmentStage.java`
- `src/main/java/com/cargoair/sms/support/api/FileController.java`
- `src/main/java/com/cargoair/sms/rectification/api/RectificationController.java`
- `src/main/java/com/cargoair/sms/rectification/application/command/*`
- `src/main/java/com/cargoair/sms/rectification/application/query/RectificationQueryService.java`
- `frontend/src/lib/sms-types.ts`
- `frontend/src/lib/sms-api.ts`
- `frontend/src/pages/RectificationsPage.tsx`

Required semantics:

- Each action request DTO accepts `attachmentNos`.
- Each action command confirms drafts with the action-specific stage and action number.
- Query DTO returns confirmed action attachments.
- Frontend adds exactly one upload entry per supported action form.
- Frontend confirmation modal lists action name, draft count, and draft file names before submit.
- Detail/history/source/summary panels remain read-only.

## Final Verification Checklist

- [x] `npm run build` passes in `D:\sms\frontend`.
- [x] `mvn -DskipTests compile` passes in `D:\sms`.
- [x] API check confirms:
  - report submit attachment exists after report creation
  - source report attachments are visible in rectification detail
  - plan/result attachments are visible in feedback history
  - report SUBMIT timeline row has attachments
- [x] Playwright check confirms:
  - department action drawer displays “流程附件总览”
  - report submit/review/assign attachments are visible in the action drawer
- [x] No new upload button is added for unsupported actions.
- [x] No H2-only verification is used.

## Implementation Notes

- The frontend-only change is deliberately small and local to `RectificationsPage.tsx`.
- The backend timeline fix is deliberately small and local to `ReportQueryService.java`.
- Full action upload support is a separate API change because current request records do not carry `attachmentNos` for accept/internal assign/approval/verify.

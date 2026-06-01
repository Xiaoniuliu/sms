# Attachment Center Discard And Visibility Closure Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the attachment-center gaps where draft uploads cannot be withdrawn and confirmed rectification attachments are not visible in the next handling stage.

**Architecture:** Keep the existing attachment metadata model and `/api/files` surface. Add only a draft discard endpoint, wire it into the existing `AttachmentCenter`, and expose confirmed plan/result attachments in rectification handling drawers without changing rectification workflow semantics. Verification attachments are explicitly out of scope until the business confirms that safety verification itself needs uploadable evidence.

**Tech Stack:** Java 17, Spring Boot 3, Spring MVC, Spring Data JPA, MySQL 8, React, TypeScript, existing `AttachmentCenter`, existing `RectificationsPage`, five persona MySQL validation.

---

## Hard Boundaries

- Use real MySQL for backend verification. Do not use H2 as acceptance evidence.
- Do not change workflow statuses, transition conditions, or role/persona semantics.
- Do not modify risk, audit, event, feedback command services.
- Do not physically delete confirmed attachments.
- Draft discard means changing `sms_attachment.status` from `DRAFT` to `DISCARDED` through `AttachmentCommandService.discardDraft(...)`.
- Confirmed attachments must remain auditable and downloadable in later stages.
- Do not introduce verification-stage upload confirmation in this slice. If implementation seems to require changing `RectificationVerifyCommand`, stop and report before coding.

## File Structure

Modify:

- `src/test/java/com/cargoair/sms/AttachmentEvidenceIntegrationTests.java`: add MySQL-backed API tests for draft discard and next-stage attachment visibility.
- `src/main/java/com/cargoair/sms/support/api/FileController.java`: add a small draft discard endpoint that delegates to `AttachmentCommandService`.
- `frontend/src/lib/sms-api.ts`: add `discardAttachment(attachmentNo)`.
- `frontend/src/components/AttachmentCenter.tsx`: add draft-only discard button and reload behavior.
- `frontend/src/pages/RectificationsPage.tsx`: show confirmed plan/result attachments in the relevant next-stage handling drawers and render feedback attachments with filenames in detail history.

Do not modify:

- `src/main/java/com/cargoair/sms/risk/**`
- `src/main/java/com/cargoair/sms/audit/**`
- `src/main/java/com/cargoair/sms/event/**`
- `src/main/java/com/cargoair/sms/feedback/**`
- `src/main/java/com/cargoair/sms/rectification/application/RectificationVerifyCommand.java`
- `src/main/java/com/cargoair/sms/rectification/application/command/RectificationVerificationService.java`

---

### Task 1: Backend Draft Discard API

**Files:**
- Modify: `src/test/java/com/cargoair/sms/AttachmentEvidenceIntegrationTests.java`
- Modify: `src/main/java/com/cargoair/sms/support/api/FileController.java`

- [ ] **Step 1: Add a failing MockMvc test for draft discard**

Add this test to `AttachmentEvidenceIntegrationTests` near the existing discard tests:

```java
@Test
void shouldDiscardDraftAttachmentThroughApiAndHideItFromList() throws Exception {
    String taskNo = createRectificationTaskAssignedToSupervisor("API撤回草稿附件");
    String uploadResponse = mockMvc.perform(multipart("/api/files/upload")
                    .file(uploadFile())
                    .header(USERNAME_HEADER, "cargo.supervisor")
                    .param("businessType", "rectification")
                    .param("businessNo", taskNo)
                    .param("stage", AttachmentStage.RECTIFICATION_PLAN.name()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.status").value("DRAFT"))
            .andReturn()
            .getResponse()
            .getContentAsString();

    String attachmentNo = uploadResponse.replaceAll("(?s).*\"attachmentNo\":\"([^\"]+)\".*", "$1");

    mockMvc.perform(post("/api/files/{attachmentNo}/discard", attachmentNo)
                    .header(USERNAME_HEADER, "cargo.supervisor"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.attachmentNo").value(attachmentNo))
            .andExpect(jsonPath("$.data.status").value("DISCARDED"));

    mockMvc.perform(get("/api/files")
                    .header(USERNAME_HEADER, "cargo.supervisor")
                    .param("businessType", "rectification")
                    .param("businessNo", taskNo))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data").isArray())
            .andExpect(jsonPath("$.data.length()").value(0));
}
```

- [ ] **Step 2: Run the failing test**

Run:

```powershell
$env:SMS_DB_USERNAME='root'
$env:SMS_DB_PASSWORD='admin123'
mvn -Dtest=AttachmentEvidenceIntegrationTests#shouldDiscardDraftAttachmentThroughApiAndHideItFromList test "-Dspring.profiles.active=mysql"
```

Expected before implementation: FAIL with HTTP 404 for `/api/files/{attachmentNo}/discard`.

- [ ] **Step 3: Add the discard endpoint**

In `FileController`, add this method after `upload(...)` and before `download(...)`:

```java
@PostMapping("/{attachmentNo}/discard")
public ApiResponse<Map<String, Object>> discardDraft(@PathVariable @NotBlank String attachmentNo,
                                                     HttpServletRequest request) {
    String username = accessControlService.resolveUsername(request);
    Long operatorId = resolveUploadedById(username);
    attachmentCommandService.discardDraft(attachmentNo, operatorId);
    Map<String, Object> body = Map.of(
            "attachmentNo", attachmentNo,
            "status", "DISCARDED"
    );
    return ApiResponse.success(body);
}
```

No extra business permission check is needed here because `discardDraft(...)` already enforces that only the original uploader can discard a `DRAFT` attachment. Do not allow this endpoint to discard `CONFIRMED` attachments.

- [ ] **Step 4: Run the targeted test**

Run:

```powershell
$env:SMS_DB_USERNAME='root'
$env:SMS_DB_PASSWORD='admin123'
mvn -Dtest=AttachmentEvidenceIntegrationTests#shouldDiscardDraftAttachmentThroughApiAndHideItFromList test "-Dspring.profiles.active=mysql"
```

Expected: PASS.

- [ ] **Step 5: Run the full attachment test class**

Run:

```powershell
$env:SMS_DB_USERNAME='root'
$env:SMS_DB_PASSWORD='admin123'
mvn -Dtest=AttachmentEvidenceIntegrationTests test "-Dspring.profiles.active=mysql"
```

Expected: PASS. Existing 23 tests plus the new test should pass.

---

### Task 2: Frontend Draft Withdraw Button

**Files:**
- Modify: `frontend/src/lib/sms-api.ts`
- Modify: `frontend/src/components/AttachmentCenter.tsx`

- [ ] **Step 1: Add the API helper**

In `frontend/src/lib/sms-api.ts`, add this method immediately after `uploadAttachment(...)`:

```ts
discardAttachment(attachmentNo: string) {
  return request<{ attachmentNo: string; status: string }>(`/files/${encodeURIComponent(attachmentNo)}/discard`, {
    method: "POST",
  });
},
```

- [ ] **Step 2: Add discard UI state to AttachmentCenter**

In `AttachmentCenter.tsx`, update the imports:

```ts
import { Download, LoaderCircle, Paperclip, RefreshCcw, Trash2, Upload } from "lucide-react";
```

Add state beside `downloadingKey`:

```ts
const [discardingNo, setDiscardingNo] = useState("");
```

- [ ] **Step 3: Add the handler**

Add this function after `handleDownload(...)`:

```ts
async function handleDiscard(item: AttachmentFileSummary) {
  if (!item.attachmentNo) {
    return;
  }

  setDiscardingNo(item.attachmentNo);
  try {
    await smsApi.discardAttachment(item.attachmentNo);
    setError("");
    await loadAttachments();
  } catch (discardError) {
    setError(discardError instanceof Error ? discardError.message : "附件撤回失败");
  } finally {
    setDiscardingNo("");
  }
}
```

- [ ] **Step 4: Render the button only for draft rows**

Inside the row action area, before the download button, add:

```tsx
{item.status === "DRAFT" && item.attachmentNo ? (
  <button
    type="button"
    onClick={() => void handleDiscard(item)}
    disabled={discardingNo === item.attachmentNo}
    className="inline-flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-700 hover:bg-amber-100 disabled:opacity-60"
  >
    <Trash2 className="size-4" />
    {discardingNo === item.attachmentNo ? "撤回中" : "撤回草稿"}
  </button>
) : null}
```

This keeps confirmed rows read-only and only affects draft upload areas.

- [ ] **Step 5: Build frontend**

Run:

```powershell
cd frontend
npm run build
```

Expected: PASS.

---

### Task 3: Make Confirmed Attachments Visible In Next Stage

**Files:**
- Modify: `frontend/src/pages/RectificationsPage.tsx`

- [ ] **Step 1: Add a small feedback attachment formatter**

Inside `RectificationsPage.tsx`, near other helper functions, add:

```tsx
function formatFeedbackAttachmentNames(attachments?: AttachmentFileSummary[]) {
  if (!attachments?.length) {
    return "";
  }
  return attachments.map((item) => item.fileName).join("、");
}
```

- [ ] **Step 2: Replace feedback timeline count-only text**

In the feedback history timeline description, replace:

```tsx
}${item.attachments?.length ? `；附件：${item.attachments.length} 个` : ""}`,
```

with:

```tsx
}${item.attachments?.length ? `；附件：${formatFeedbackAttachmentNames(item.attachments)}` : ""}`,
```

This keeps the existing timeline component and avoids structural rewrites.

- [ ] **Step 3: Show plan attachments in plan approval and later handling drawers**

Inside `renderActionContent()`, add this read-only block before the `计划审批` section:

```tsx
{(canApprovePlan || canSubmitResult || canApproveCompletion || canVerify) ? (
  <AttachmentCenter
    businessType="rectification"
    businessNo={selectedTask.taskNo}
    stage="RECTIFICATION_PLAN"
    title="已提交计划附件"
    description="查看整改计划提交时确认的附件。"
    allowUpload={false}
  />
) : null}
```

This makes the plan attachment visible to the next approver and later users without changing the action payload.

- [ ] **Step 4: Show result attachments in completion approval and safety verification drawers**

Inside `renderActionContent()`, add this read-only block before the `完工审批` / `安全侧处理` sections:

```tsx
{(canApproveCompletion || canVerify) ? (
  <AttachmentCenter
    businessType="rectification"
    businessNo={selectedTask.taskNo}
    stage="RECTIFICATION_RESULT"
    title="已提交结果附件"
    description="查看整改结果提交时确认的附件。"
    allowUpload={false}
  />
) : null}
```

This targets the user-reported “下一阶段看不到” problem and does not introduce new upload behavior.

- [ ] **Step 5: Do not add verification upload**

Confirm that `RectificationVerifyPayload` remains:

```ts
export interface RectificationVerifyPayload {
  verifier: string;
  passed: boolean;
  comment: string;
}
```

If a requirement appears to upload verification-stage evidence, stop and ask the user before changing backend command semantics.

- [ ] **Step 6: Build frontend**

Run:

```powershell
cd frontend
npm run build
```

Expected: PASS.

---

### Task 4: Backend Scope Tightening For Feedback Attachments

**Files:**
- Modify: `src/test/java/com/cargoair/sms/AttachmentEvidenceIntegrationTests.java`
- Modify: `src/main/java/com/cargoair/sms/rectification/application/query/RectificationQueryService.java`

- [ ] **Step 1: Add a regression test for feedback attachment scope**

Add this test to `AttachmentEvidenceIntegrationTests`:

```java
@Test
void shouldOnlyReturnRectificationAttachmentsForMatchingFeedbackAction() throws Exception {
    String taskNo = createRectificationTaskAssignedToSupervisor("反馈附件作用域");
    String planAttachmentNo = uploadRectificationDraft(taskNo);

    mockMvc.perform(post("/api/rectifications/{taskNo}/plan", taskNo)
                    .header(USERNAME_HEADER, "cargo.supervisor")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                            {
                              "submittedBy": "10002",
                              "planContent": "提交带附件的整改计划",
                              "planDueDate": "2026-05-30T18:00",
                              "attachmentNos": ["%s"]
                            }
                            """.formatted(planAttachmentNo)))
            .andExpect(status().isOk());

    String planFeedbackNo = latestFeedbackNo(taskNo, "PLAN");

    String detailResponse = mockMvc.perform(get("/api/rectifications/{taskNo}", taskNo)
                    .header(USERNAME_HEADER, "cargo.officelead"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();

    Map<String, Object> detail = responseData(detailResponse);
    List<Map<String, Object>> feedbackHistory = castList(detail.get("feedbackHistory"));
    Map<String, Object> planFeedback = feedbackRow(feedbackHistory, planFeedbackNo);
    assertThat(castList(planFeedback.get("attachments")))
            .extracting(row -> row.get("attachmentNo"))
            .containsExactly(planAttachmentNo);
}
```

- [ ] **Step 2: Tighten query scope**

Change `RectificationQueryService.toFeedbackRow(...)` to pass the full feedback row to the attachment query:

```java
row.put("attachments", confirmedAttachments(feedback));
```

Replace `confirmedAttachments(String feedbackNo)` with:

```java
private List<Map<String, Object>> confirmedAttachments(RectificationFeedbackEntity feedback) {
    if (feedback.getFeedbackNo() == null || feedback.getFeedbackNo().isBlank()) {
        return List.of();
    }
    String expectedStage = switch (feedback.getFeedbackType()) {
        case "PLAN" -> AttachmentStage.RECTIFICATION_PLAN.name();
        case "RESULT" -> AttachmentStage.RECTIFICATION_RESULT.name();
        default -> "";
    };
    if (expectedStage.isBlank()) {
        return List.of();
    }
    return entityManager.createQuery("""
                    select attachment
                    from AttachmentEntity attachment
                    where attachment.ownerType = 'RECTIFICATION'
                      and attachment.actionNo = :feedbackNo
                      and attachment.stage = :stage
                      and attachment.status = 'CONFIRMED'
                      and attachment.deletedFlag = 0
                    order by attachment.uploadedAt asc
                    """, AttachmentEntity.class)
            .setParameter("feedbackNo", feedback.getFeedbackNo())
            .setParameter("stage", expectedStage)
            .getResultList()
            .stream()
            .map(this::toAttachmentRow)
            .toList();
}
```

Add the import if missing:

```java
import com.cargoair.sms.support.api.AttachmentStage;
```

- [ ] **Step 3: Run targeted backend tests**

Run:

```powershell
$env:SMS_DB_USERNAME='root'
$env:SMS_DB_PASSWORD='admin123'
mvn -Dtest=AttachmentEvidenceIntegrationTests test "-Dspring.profiles.active=mysql"
```

Expected: PASS.

---

### Task 5: Browser QA For Real Workflow

**Files:**
- No source file changes.

- [ ] **Step 1: Start backend with MySQL**

Run:

```powershell
$env:SMS_DB_USERNAME='root'
$env:SMS_DB_PASSWORD='admin123'
mvn spring-boot:run "-Dspring-boot.run.profiles=mysql"
```

Expected: backend starts on port `8080`.

- [ ] **Step 2: Start frontend dev server**

Run:

```powershell
cd frontend
npm run dev -- --host 0.0.0.0
```

Expected: frontend starts on the configured Vite port, usually `5173`.

- [ ] **Step 3: Browser flow for draft withdraw**

Target flow:

```text
http://localhost:5173/#/rectification/tasks
login cargo.supervisor/admin123
open a task where plan submit is available
upload plan attachment
click 撤回草稿
attachment disappears from draft list
reload page
discarded attachment is still hidden
```

Expected: no red console errors, no 500 network response, discarded draft not listed.

- [ ] **Step 4: Browser flow for next-stage visibility**

Target flow:

```text
cargo.supervisor uploads plan attachment and submits plan
cargo.officelead opens 部门处理台 or relevant plan approval view
open 处理 drawer
已提交计划附件 shows the uploaded filename
cargo.supervisor submits result with result attachment
cargo.officelead opens completion approval drawer
已提交结果附件 shows the uploaded filename
sms.admin opens safety verification drawer
已提交结果附件 still shows the uploaded filename
```

Expected: the confirmed attachment is visible in each next stage and can be downloaded.

- [ ] **Step 5: Browser console and screenshot evidence**

Use the Browser plugin if available. Required checks:

- Page identity: correct URL and title.
- Not blank: app content renders.
- No framework overlay.
- Console health: no relevant `error` entries.
- Screenshot evidence: capture the draft list before and after撤回, and the next-stage drawer with filename visible.
- Interaction proof: upload, discard, submit, next-stage open drawer.

If Browser plugin fails, use Playwright fallback only after recording the Browser failure.

---

## Verification Commands

Backend:

```powershell
$env:SMS_DB_USERNAME='root'
$env:SMS_DB_PASSWORD='admin123'
mvn -Dtest=AttachmentEvidenceIntegrationTests test "-Dspring.profiles.active=mysql"
```

Frontend:

```powershell
cd frontend
npm run build
```

Manual/browser:

```text
Five-persona MySQL smoke:
sms.admin
cargo.contact
cargo.supervisor
cargo.officelead
cargo.manager
```

Only `cargo.supervisor`, `cargo.officelead`, and `sms.admin` are required for this attachment closure unless the selected task goes through the department-leader escalation branch.

---

## Done Criteria

- Draft attachment can be withdrawn before the enclosing action is submitted.
- Withdrawn draft is hidden from list and cannot be downloaded.
- Confirmed plan attachment is visible to the plan approver and later stages.
- Confirmed result attachment is visible to completion approver and safety verifier.
- Feedback history shows useful attachment names, not only `附件：N 个`.
- No verification-stage upload confirmation is added in this slice.
- MySQL attachment integration tests pass.
- Frontend build passes.
- Browser validation captures real rendered evidence for withdraw and next-stage visibility.

## Self-Review

- Spec coverage: covers draft discard, next-stage visibility, feedback attachment readability, MySQL verification, and frontend browser QA.
- Placeholder scan: no TBD/TODO placeholders remain.
- Type consistency: uses existing `AttachmentFileSummary`, `RectificationPlanPayload.attachmentNos`, `RectificationResultPayload.attachmentNos`, and keeps `RectificationVerifyPayload` unchanged.

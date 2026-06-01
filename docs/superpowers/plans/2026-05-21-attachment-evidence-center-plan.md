# Attachment Evidence Center Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make uploaded files become auditable workflow evidence only after explicit user confirmation and backend validation.

**Architecture:** Add a small attachment metadata layer beside the existing filesystem storage. Keep the existing `/api/files` upload/download surface where possible, but record every upload in MySQL with owner, stage, action, status, uploader, and file key. Implement the first working slice for report attachments and rectification plan/result attachments; do not refactor risk, audit, event, or feedback attachment logic without explicit approval.

**Tech Stack:** Java 17, Spring Boot 3, Spring Data JPA, MySQL 8, React, TypeScript, existing `AttachmentCenter`, existing `smsApi`, existing five persona workflow baseline.

---

## Hard Boundaries

- H2 is not valid for this work. All schema and workflow checks must run on real MySQL.
- This plan must not change report, rectification, risk, audit, event, or feedback workflow status semantics.
- Do not touch risk, audit, event, feedback command services in this slice. If implementation requires changing any of those modules, stop and report the exact file and reason before continuing.
- Do not delete `sms_report_attachment` or `sms_rectification_evidence` in this slice. They can remain as compatibility tables.
- Do not allow users to manually type `evidenceKey` after this slice. Evidence selection must come from confirmed uploaded attachments.
- Uploading a file only creates a draft attachment. It becomes workflow evidence only when the user confirms the enclosing business action.
- Closing an action drawer without submitting must not create confirmed evidence.
- A rejected and resubmitted plan/result must create a new evidence set tied to the new action record; old confirmed attachments stay in history.
- Download access must be checked through attachment metadata and the target business object, not by trusting the path string alone.

## File Structure

Create:

- `src/main/java/com/cargoair/sms/support/domain/AttachmentEntity.java`: JPA entity for `sms_attachment`.
- `src/main/java/com/cargoair/sms/support/repository/AttachmentRepository.java`: attachment metadata queries.
- `src/main/java/com/cargoair/sms/support/api/AttachmentStage.java`: allowed owner/stage constants, kept small.
- `src/main/java/com/cargoair/sms/support/application/AttachmentCommandService.java`: upload metadata, draft discard, confirm stage attachments.
- `src/main/java/com/cargoair/sms/support/application/AttachmentQueryService.java`: list and download lookup with metadata.
- `ops/mysql/align-attachment-center-local.sql`: idempotent local MySQL schema patch.
- `src/test/java/com/cargoair/sms/AttachmentEvidenceIntegrationTests.java`: MySQL-backed API and workflow checks.

Modify:

- `sql/mysql/001_sms_phase1_init.sql`: create `sms_attachment` for fresh MySQL bootstrap.
- `src/main/java/com/cargoair/sms/support/api/FileController.java`: route upload/list/download through metadata service; keep endpoint paths stable.
- `src/main/java/com/cargoair/sms/support/api/FileStorageService.java`: keep filesystem operations only; no business decisions.
- `src/main/java/com/cargoair/sms/report/application/command/ReportSubmissionService.java`: confirm report draft attachments in the same report submit transaction.
- `src/main/java/com/cargoair/sms/rectification/application/RectificationPlanCommand.java`: accept `attachmentNos`.
- `src/main/java/com/cargoair/sms/rectification/application/RectificationResultCommand.java`: accept `attachmentNos`.
- `src/main/java/com/cargoair/sms/rectification/api/RectificationController.java`: expose `attachmentNos` in plan/result request bodies.
- `src/main/java/com/cargoair/sms/rectification/application/command/RectificationPlanService.java`: confirm plan attachments against the created feedback record.
- `src/main/java/com/cargoair/sms/rectification/application/command/RectificationResultService.java`: confirm result attachments against the created feedback record.
- `src/main/java/com/cargoair/sms/rectification/application/query/RectificationQueryService.java`: include confirmed feedback attachments in detail history.
- `frontend/src/lib/sms-types.ts`: add attachment status/stage fields and `attachmentNos`.
- `frontend/src/lib/sms-api.ts`: keep upload/list APIs, add discard draft helper if needed.
- `frontend/src/components/AttachmentCenter.tsx`: support draft upload, selected pending attachments, confirm wording, and discard action.
- `frontend/src/pages/ReportSubmissionPage.tsx`: use draft attachments and confirm them on report submit.
- `frontend/src/pages/RectificationsPage.tsx`: remove manual evidence key inputs; submit selected attachment numbers with plan/result actions.

## Stop-And-Ask Conditions

Stop before coding and ask the user if any task needs to modify:

- `src/main/java/com/cargoair/sms/risk/**`
- `src/main/java/com/cargoair/sms/audit/**`
- `src/main/java/com/cargoair/sms/event/**`
- `src/main/java/com/cargoair/sms/feedback/**`
- Existing workflow status names or transition conditions
- Physical delete behavior for confirmed attachments

---

### Task 1: MySQL Attachment Metadata Baseline

**Files:**
- Create: `ops/mysql/align-attachment-center-local.sql`
- Modify: `sql/mysql/001_sms_phase1_init.sql`
- Test: real MySQL `describe sms_attachment`

- [ ] **Step 1: Write the MySQL patch**

Create `ops/mysql/align-attachment-center-local.sql`:

```sql
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS sms_attachment (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    attachment_no VARCHAR(64) NOT NULL UNIQUE,
    owner_type VARCHAR(64) NOT NULL,
    owner_no VARCHAR(64) NOT NULL,
    stage VARCHAR(64) NOT NULL,
    action_no VARCHAR(64),
    file_key VARCHAR(500) NOT NULL UNIQUE,
    file_name VARCHAR(255) NOT NULL,
    content_type VARCHAR(128),
    file_size BIGINT,
    uploaded_by BIGINT,
    uploaded_username VARCHAR(64),
    uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    source_owner_type VARCHAR(64),
    source_owner_no VARCHAR(64),
    deleted_flag INT NOT NULL DEFAULT 0,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sms_attachment_owner
    ON sms_attachment(owner_type, owner_no, stage, status);

CREATE INDEX idx_sms_attachment_action
    ON sms_attachment(action_no, status);
```

- [ ] **Step 2: Add the same table to fresh bootstrap**

Add the same `CREATE TABLE IF NOT EXISTS sms_attachment` block to `sql/mysql/001_sms_phase1_init.sql` after `sms_report_attachment`.

- [ ] **Step 3: Apply to real MySQL**

Run:

```powershell
Get-Content ops\mysql\align-attachment-center-local.sql |
  mysql --host=127.0.0.1 --port=3306 --user=root --password=admin123 --database=sms
```

Expected: exit code 0.

- [ ] **Step 4: Verify table shape**

Run:

```powershell
mysql --default-character-set=utf8mb4 --host=127.0.0.1 --port=3306 --user=root --password=admin123 --database=sms --execute="describe sms_attachment;"
```

Expected: columns include `attachment_no`, `owner_type`, `owner_no`, `stage`, `action_no`, `file_key`, `status`.

- [ ] **Step 5: Commit**

```powershell
git add ops/mysql/align-attachment-center-local.sql sql/mysql/001_sms_phase1_init.sql
git commit -m "feat: add attachment metadata table"
```

---

### Task 2: Attachment Metadata Domain And Services

**Files:**
- Create: `src/main/java/com/cargoair/sms/support/domain/AttachmentEntity.java`
- Create: `src/main/java/com/cargoair/sms/support/repository/AttachmentRepository.java`
- Create: `src/main/java/com/cargoair/sms/support/api/AttachmentStage.java`
- Create: `src/main/java/com/cargoair/sms/support/application/AttachmentCommandService.java`
- Create: `src/main/java/com/cargoair/sms/support/application/AttachmentQueryService.java`
- Modify: `src/main/java/com/cargoair/sms/support/api/FileStorageService.java`
- Test: `src/test/java/com/cargoair/sms/AttachmentEvidenceIntegrationTests.java`

- [ ] **Step 1: Write failing upload metadata test**

Add test method:

```java
@Test
void uploadedFileShouldCreateDraftAttachmentMetadata() throws Exception {
    MockMultipartFile file = new MockMultipartFile(
            "file",
            "plan.txt",
            "text/plain",
            "整改计划附件".getBytes(StandardCharsets.UTF_8)
    );

    String response = mockMvc.perform(multipart("/api/files/upload")
                    .file(file)
                    .param("businessType", "rectification")
                    .param("businessNo", "RT-TEST-ATTACHMENT")
                    .param("stage", "PLAN")
                    .header("X-Username", "cargo.supervisor"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.attachmentNo").exists())
            .andExpect(jsonPath("$.data.status").value("DRAFT"))
            .andExpect(jsonPath("$.data.stage").value("PLAN"))
            .andReturn()
            .getResponse()
            .getContentAsString();

    String attachmentNo = response.replaceAll("(?s).*\"attachmentNo\":\"([^\"]+)\".*", "$1");
    assertThat(attachmentRepository.findByAttachmentNo(attachmentNo)).isPresent();
}
```

Expected before implementation: compile failure because repository/service/entity do not exist.

- [ ] **Step 2: Add entity**

Create `AttachmentEntity` mapped to `sms_attachment`, with fields matching the table. Use `@Column(name = "...")` for every database column and plain getters/setters matching local entity style.

- [ ] **Step 3: Add repository**

Create:

```java
public interface AttachmentRepository extends JpaRepository<AttachmentEntity, Long> {
    Optional<AttachmentEntity> findByAttachmentNo(String attachmentNo);
    Optional<AttachmentEntity> findByFileKeyAndDeletedFlag(String fileKey, int deletedFlag);
    List<AttachmentEntity> findByOwnerTypeAndOwnerNoAndDeletedFlagOrderByUploadedAtDesc(String ownerType, String ownerNo, int deletedFlag);
    List<AttachmentEntity> findByAttachmentNoInAndDeletedFlag(List<String> attachmentNos, int deletedFlag);
}
```

- [ ] **Step 4: Add stage constants**

Create `AttachmentStage`:

```java
public final class AttachmentStage {
    public static final String REPORT_SUBMIT = "REPORT_SUBMIT";
    public static final String REPORT_SUPPLEMENT = "REPORT_SUPPLEMENT";
    public static final String RECTIFICATION_PLAN = "RECTIFICATION_PLAN";
    public static final String RECTIFICATION_RESULT = "RECTIFICATION_RESULT";
    public static final String RECTIFICATION_VERIFY = "RECTIFICATION_VERIFY";

    private AttachmentStage() {
    }
}
```

- [ ] **Step 5: Add command service**

Implement methods:

```java
public Map<String, Object> createDraft(String ownerType, String ownerNo, String stage, MultipartFile file, Long uploadedBy, String username)
public List<AttachmentEntity> confirmDrafts(String ownerType, String ownerNo, String stage, String actionNo, Long operatorId, List<String> attachmentNos)
public void discardDraft(String attachmentNo, Long operatorId)
```

Rules:

- `createDraft` stores file first, then writes metadata with `status='DRAFT'`.
- `confirmDrafts` requires every attachment to be `DRAFT`, same `ownerType`, same `ownerNo`, same `stage`, and same `uploadedBy`.
- `confirmDrafts` sets `status='CONFIRMED'` and `actionNo`.
- `discardDraft` only allows uploader to change `DRAFT` to `DISCARDED`.

- [ ] **Step 6: Add query service**

Implement:

```java
public List<Map<String, Object>> list(String ownerType, String ownerNo)
public AttachmentEntity requireReadableByFileKey(String fileKey)
```

`list` must return `attachmentNo`, `fileKey`, `fileName`, `contentType`, `size`, `stage`, `actionNo`, `status`, `uploadedBy`, `uploadedAt`, `downloadUrl`.

- [ ] **Step 7: Run backend test**

Run:

```powershell
mvn -Dtest=AttachmentEvidenceIntegrationTests#uploadedFileShouldCreateDraftAttachmentMetadata test "-Dspring.profiles.active=mysql"
```

Expected: test passes on real MySQL.

- [ ] **Step 8: Commit**

```powershell
git add src/main/java/com/cargoair/sms/support/domain/AttachmentEntity.java src/main/java/com/cargoair/sms/support/repository/AttachmentRepository.java src/main/java/com/cargoair/sms/support/api/AttachmentStage.java src/main/java/com/cargoair/sms/support/application/AttachmentCommandService.java src/main/java/com/cargoair/sms/support/application/AttachmentQueryService.java src/test/java/com/cargoair/sms/AttachmentEvidenceIntegrationTests.java
git commit -m "feat: record draft attachment metadata"
```

---

### Task 3: Secure FileController Without Changing Endpoint Paths

**Files:**
- Modify: `src/main/java/com/cargoair/sms/support/api/FileController.java`
- Modify: `src/main/java/com/cargoair/sms/support/api/FileStorageService.java`
- Test: `src/test/java/com/cargoair/sms/AttachmentEvidenceIntegrationTests.java`

- [ ] **Step 1: Add failing download security test**

Add:

```java
@Test
void downloadShouldRequireAttachmentMetadataAndBusinessAccess() throws Exception {
    MockMultipartFile file = new MockMultipartFile("file", "plan.txt", "text/plain", "text".getBytes(StandardCharsets.UTF_8));
    String response = mockMvc.perform(multipart("/api/files/upload")
                    .file(file)
                    .param("businessType", "rectification")
                    .param("businessNo", "RT-TEST-ATTACHMENT")
                    .param("stage", "RECTIFICATION_PLAN")
                    .header("X-Username", "cargo.supervisor"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    String fileKey = response.replaceAll("(?s).*\"fileKey\":\"([^\"]+)\".*", "$1");

    attachmentRepository.findByFileKeyAndDeletedFlag(fileKey, 0).orElseThrow();

    mockMvc.perform(get("/api/files/download").param("fileKey", fileKey).header("X-Username", "cargo.manager"))
            .andExpect(status().isForbidden());
}
```

- [ ] **Step 2: Route upload through `AttachmentCommandService`**

Change `/api/files/upload` to accept optional `stage`.

Default stage mapping:

- `report-draft` -> `REPORT_SUBMIT`
- `report` -> `REPORT_SUPPLEMENT`
- `rectification` with missing stage -> reject with `IllegalArgumentException("整改附件必须指定流程阶段")`

- [ ] **Step 3: Route list through metadata first**

Change `/api/files` to return metadata rows from `AttachmentQueryService.list`. Keep filesystem fallback only for `report` attachments created before `sms_attachment` exists. Fallback rows must be marked with `status='LEGACY'`.

- [ ] **Step 4: Route download through metadata**

Change `/api/files/download`:

1. Load attachment metadata by `fileKey`.
2. If metadata exists, authorize using `ownerType/ownerNo`.
3. If metadata does not exist, allow legacy report/rectification fallback only for existing file path scopes.

- [ ] **Step 5: Run focused test**

```powershell
mvn -Dtest=AttachmentEvidenceIntegrationTests test "-Dspring.profiles.active=mysql"
```

Expected: tests pass.

- [ ] **Step 6: Commit**

```powershell
git add src/main/java/com/cargoair/sms/support/api/FileController.java src/main/java/com/cargoair/sms/support/api/FileStorageService.java src/test/java/com/cargoair/sms/AttachmentEvidenceIntegrationTests.java
git commit -m "feat: secure attachment metadata access"
```

---

### Task 4: Report Draft Confirmation

**Files:**
- Modify: `src/main/java/com/cargoair/sms/report/application/command/ReportSubmissionService.java`
- Test: `src/test/java/com/cargoair/sms/AttachmentEvidenceIntegrationTests.java`

- [ ] **Step 1: Add failing report submit test**

Add:

```java
@Test
void reportSubmitShouldConfirmDraftAttachmentsAgainstReportNo() throws Exception {
    String draftNo = "u10002-draft-attachment-plan-test";
    MockMultipartFile file = new MockMultipartFile("file", "report.txt", "text/plain", "report attachment".getBytes(StandardCharsets.UTF_8));

    String uploadResponse = mockMvc.perform(multipart("/api/files/upload")
                    .file(file)
                    .param("businessType", "report-draft")
                    .param("businessNo", draftNo)
                    .header("X-Username", "cargo.supervisor"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.status").value("DRAFT"))
            .andReturn()
            .getResponse()
            .getContentAsString();

    String attachmentNo = uploadResponse.replaceAll("(?s).*\"attachmentNo\":\"([^\"]+)\".*", "$1");

    String submitResponse = mockMvc.perform(post("/api/reports")
                    .header("X-Username", "cargo.supervisor")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                            {
                              "type": "HAZARD",
                              "title": "附件确认回归",
                              "description": "提交报告时确认草稿附件",
                              "occurrenceTime": "2026-05-21T10:00:00+08:00",
                              "occurrenceLocation": "货运操作中心",
                              "flightNo": "CK2026",
                              "aircraftNo": "B-2208",
                              "cargoType": "普货",
                              "dangerousGoodsClass": "",
                              "channel": "WEB",
                              "attachmentDraftNo": "u10002-draft-attachment-plan-test"
                            }
                            """))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();

    String reportNo = submitResponse.replaceAll("(?s).*\"reportNo\":\"([^\"]+)\".*", "$1");
    AttachmentEntity attachment = attachmentRepository.findByAttachmentNo(attachmentNo).orElseThrow();
    assertThat(attachment.getOwnerType()).isEqualTo("REPORT");
    assertThat(attachment.getOwnerNo()).isEqualTo(reportNo);
    assertThat(attachment.getStage()).isEqualTo("REPORT_SUBMIT");
    assertThat(attachment.getStatus()).isEqualTo("CONFIRMED");
}
```

- [ ] **Step 2: Confirm attachments in submit transaction**

Inject `AttachmentCommandService`. In `finalizeDraftAttachments`, after moving files and saving existing `sms_report_attachment` compatibility rows, confirm all draft metadata whose owner is `REPORT_DRAFT / attachmentDraftNo` and set:

- `ownerType = REPORT`
- `ownerNo = reportNo`
- `stage = REPORT_SUBMIT`
- `status = CONFIRMED`

- [ ] **Step 3: Keep post-submit report supplement working**

For `businessType=report`, uploads should create metadata directly as:

- `ownerType = REPORT`
- `ownerNo = reportNo`
- `stage = REPORT_SUPPLEMENT`
- `status = DRAFT`

The confirmation action for supplement attachments is not part of this task. They remain draft until a later report supplement operation is formally introduced. If the user wants report supplement attachments to become confirmed immediately, stop and ask because that changes evidence semantics.

- [ ] **Step 4: Run test**

```powershell
mvn -Dtest=AttachmentEvidenceIntegrationTests#reportSubmitShouldConfirmDraftAttachmentsAgainstReportNo test "-Dspring.profiles.active=mysql"
```

Expected: test passes.

- [ ] **Step 5: Commit**

```powershell
git add src/main/java/com/cargoair/sms/report/application/command/ReportSubmissionService.java src/test/java/com/cargoair/sms/AttachmentEvidenceIntegrationTests.java
git commit -m "feat: confirm report draft attachments"
```

---

### Task 5: Rectification Plan And Result Attachment Confirmation

**Files:**
- Modify: `src/main/java/com/cargoair/sms/rectification/application/RectificationPlanCommand.java`
- Modify: `src/main/java/com/cargoair/sms/rectification/application/RectificationResultCommand.java`
- Modify: `src/main/java/com/cargoair/sms/rectification/api/RectificationController.java`
- Modify: `src/main/java/com/cargoair/sms/rectification/application/command/RectificationPlanService.java`
- Modify: `src/main/java/com/cargoair/sms/rectification/application/command/RectificationResultService.java`
- Modify: `src/main/java/com/cargoair/sms/rectification/application/query/RectificationQueryService.java`
- Test: `src/test/java/com/cargoair/sms/AttachmentEvidenceIntegrationTests.java`

- [ ] **Step 1: Add failing plan/result confirmation test**

Add a test that creates a report-to-rectification task using the existing workflow, uploads one `RECTIFICATION_PLAN` draft and one `RECTIFICATION_RESULT` draft to `rectification/{taskNo}`, submits plan/result with `attachmentNos`, and asserts:

- plan attachment is `CONFIRMED`
- plan attachment `actionNo` equals the created `PLAN` feedback number
- result attachment is `CONFIRMED`
- result attachment `actionNo` equals the created `RESULT` feedback number

- [ ] **Step 2: Extend request records**

Change:

```java
public record RectificationPlanCommand(String submittedBy, String planContent, String planDueDate, String evidenceKey, List<String> attachmentNos) {
}

public record RectificationResultCommand(String submittedBy, String result, String evidenceKey, List<String> attachmentNos) {
}
```

Controller request records should expose `List<String> attachmentNos`. Keep `evidenceKey` only as compatibility input for now.

- [ ] **Step 3: Confirm plan attachments**

After saving the `PLAN` `RectificationFeedbackEntity`, call:

```java
attachmentCommandService.confirmDrafts(
        "RECTIFICATION",
        task.getTaskNo(),
        AttachmentStage.RECTIFICATION_PLAN,
        feedback.getFeedbackNo(),
        submittedBy,
        request.attachmentNos()
);
```

- [ ] **Step 4: Confirm result attachments**

After saving the `RESULT` `RectificationFeedbackEntity`, call:

```java
attachmentCommandService.confirmDrafts(
        "RECTIFICATION",
        task.getTaskNo(),
        AttachmentStage.RECTIFICATION_RESULT,
        feedback.getFeedbackNo(),
        submittedBy,
        request.attachmentNos()
);
```

- [ ] **Step 5: Include feedback attachments in detail**

In `RectificationQueryService`, for each feedback row, include an `attachments` array where `actionNo = feedbackNo` and `status = CONFIRMED`.

- [ ] **Step 6: Run test**

```powershell
mvn -Dtest=AttachmentEvidenceIntegrationTests test "-Dspring.profiles.active=mysql"
```

Expected: all attachment evidence tests pass.

- [ ] **Step 7: Commit**

```powershell
git add src/main/java/com/cargoair/sms/rectification/application/RectificationPlanCommand.java src/main/java/com/cargoair/sms/rectification/application/RectificationResultCommand.java src/main/java/com/cargoair/sms/rectification/api/RectificationController.java src/main/java/com/cargoair/sms/rectification/application/command/RectificationPlanService.java src/main/java/com/cargoair/sms/rectification/application/command/RectificationResultService.java src/main/java/com/cargoair/sms/rectification/application/query/RectificationQueryService.java src/test/java/com/cargoair/sms/AttachmentEvidenceIntegrationTests.java
git commit -m "feat: confirm rectification evidence attachments"
```

---

### Task 6: Frontend Draft Attachment Confirmation UX

**Files:**
- Modify: `frontend/src/lib/sms-types.ts`
- Modify: `frontend/src/lib/sms-api.ts`
- Modify: `frontend/src/components/AttachmentCenter.tsx`
- Modify: `frontend/src/pages/ReportSubmissionPage.tsx`
- Modify: `frontend/src/pages/RectificationsPage.tsx`
- Test: `frontend/scripts/playwright-smoke.mjs`

- [ ] **Step 1: Update types**

Add:

```ts
export type AttachmentStatus = "DRAFT" | "CONFIRMED" | "DISCARDED" | "ORPHANED" | "LEGACY";

export interface AttachmentFileSummary {
  attachmentNo?: string;
  fileKey: string;
  fileName: string;
  contentType: string;
  size: number;
  uploadedBy: string;
  uploadedAt: string;
  stage?: string;
  actionNo?: string;
  status?: AttachmentStatus;
  downloadUrl?: string;
}
```

Update `RectificationPlanPayload` and `RectificationResultPayload`:

```ts
attachmentNos?: string[];
```

- [ ] **Step 2: Update API upload payload**

Change `uploadAttachment` to accept optional stage:

```ts
uploadAttachment(payload: { businessType: string; businessNo: string; stage?: string; file: File }) {
  const formData = new FormData();
  formData.append("businessType", payload.businessType);
  formData.append("businessNo", payload.businessNo);
  if (payload.stage) formData.append("stage", payload.stage);
  formData.append("file", payload.file);
  return request<AttachmentFileSummary>("/files/upload", { method: "POST", body: formData });
}
```

- [ ] **Step 3: Make AttachmentCenter draft-aware**

Add props:

```ts
stage?: string;
draftOnly?: boolean;
onDraftChange?: (attachments: AttachmentFileSummary[]) => void;
```

After upload, call `onDraftChange` with items whose `status === "DRAFT"`.

- [ ] **Step 4: Report submit confirmation**

Before `createReport`, show a confirm modal text:

```text
将提交报告，并确认 X 个附件作为本次报告提交证据。确认后这些附件会进入报告处理历史。
```

If user cancels, do not call `createReport`.

- [ ] **Step 5: Rectification plan/result confirmation**

Remove manual `计划证据键` and `结果证据键` inputs from `RectificationsPage.tsx`.

For plan submit, send:

```ts
attachmentNos: planDraftAttachments.map((item) => item.attachmentNo).filter(Boolean)
```

For result submit, send:

```ts
attachmentNos: resultDraftAttachments.map((item) => item.attachmentNo).filter(Boolean)
```

Show confirmation text:

```text
将提交整改计划，并确认 X 个附件作为本次计划证据。
```

```text
将提交整改结果，并确认 X 个附件作为本次结果证据。
```

- [ ] **Step 6: Run frontend build**

```powershell
cd frontend
npm run build
```

Expected: build passes.

- [ ] **Step 7: Commit**

```powershell
git add frontend/src/lib/sms-types.ts frontend/src/lib/sms-api.ts frontend/src/components/AttachmentCenter.tsx frontend/src/pages/ReportSubmissionPage.tsx frontend/src/pages/RectificationsPage.tsx
git commit -m "feat: add draft attachment confirmation ux"
```

---

### Task 7: End-To-End Real MySQL Verification

**Files:**
- Test only unless defects are found.

- [ ] **Step 1: Start backend with MySQL profile**

```powershell
$env:SERVER_PORT='8080'
$env:SMS_DB_USERNAME='root'
$env:SMS_DB_PASSWORD='admin123'
mvn -DskipTests "-Dspring-boot.run.profiles=mysql" spring-boot:run
```

- [ ] **Step 2: Start frontend**

```powershell
cd frontend
npm run dev -- --host 127.0.0.1
```

- [ ] **Step 3: Run API flow**

Use the five personas:

- `sms.admin`
- `cargo.contact`
- `cargo.supervisor`
- `cargo.officelead`
- `cargo.manager`

Verify:

- report draft upload stays `DRAFT` before submit
- report submit changes draft attachment to `CONFIRMED`
- rectification plan upload stays `DRAFT` before plan submit
- plan submit changes plan attachment to `CONFIRMED` and binds to `PLAN` feedback number
- rectification result upload stays `DRAFT` before result submit
- result submit changes result attachment to `CONFIRMED` and binds to `RESULT` feedback number
- `cargo.manager` cannot download `cargo.supervisor` draft attachment
- `sms.admin` can download confirmed report and rectification evidence after workflow visibility applies

- [ ] **Step 4: Run browser visual check**

Open:

```text
http://localhost:5173/#/rectification/tasks
```

Verify:

- no manual evidence key field is visible
- upload area says draft/pending confirmation
- submit button opens confirmation modal
- confirmed attachments appear in feedback history
- closing the drawer before submit leaves no confirmed attachment

- [ ] **Step 5: Commit verification notes if a doc is updated**

Only update docs if needed. If no docs change, do not create an empty commit.

---

## Acceptance Checklist

- [ ] Real MySQL has `sms_attachment`.
- [ ] Upload creates `DRAFT`, not confirmed evidence.
- [ ] Report submit confirms report draft attachments.
- [ ] Rectification plan submit confirms only selected plan-stage attachments.
- [ ] Rectification result submit confirms only selected result-stage attachments.
- [ ] Download checks metadata and business permissions.
- [ ] Frontend no longer asks users to type evidence keys.
- [ ] Confirmation modal appears before report submit, plan submit, and result submit when draft attachments exist.
- [ ] No risk/audit/event/feedback command service was modified without explicit user approval.
- [ ] Full report-to-rectification closure passes on real MySQL.

## Deferred Work

These are intentionally not included in the minimal slice:

- Risk action attachment confirmation.
- Audit finding attachment confirmation.
- Event evidence upload integration with `/api/files/upload`.
- Feedback draft/publish attachment confirmation.
- Physical file cleanup job for `DISCARDED` or `ORPHANED` files.
- Attachment preview, virus scanning, content inspection, object storage migration.

## Self-Review

- Spec coverage: covers draft confirmation, security, report submit, rectification plan/result, download authorization, and MySQL-only verification.
- Placeholder scan: no `TBD`, no unspecified implementation step.
- Type consistency: backend uses `attachmentNo` / `attachmentNos`; frontend uses the same names.
- Scope check: first slice is report + rectification only. Other modules are explicitly deferred behind approval gates.

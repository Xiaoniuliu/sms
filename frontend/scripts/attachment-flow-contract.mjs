import fs from "node:fs";
import path from "node:path";

const frontendRoot = path.resolve(import.meta.dirname, "..");
const repoRoot = path.resolve(frontendRoot, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), "utf8");
}

function assertIncludes(source, needle, label) {
  if (!source.includes(needle)) {
    throw new Error(`${label}: missing ${needle}`);
  }
}

function assertCountAtMost(source, needle, max, label) {
  const count = source.split(needle).length - 1;
  if (count > max) {
    throw new Error(`${label}: expected at most ${max} occurrences of ${needle}, found ${count}`);
  }
}

const attachmentStage = read("src/main/java/com/cargoair/sms/support/api/AttachmentStage.java");
const fileController = read("src/main/java/com/cargoair/sms/support/api/FileController.java");
const rectificationController = read("src/main/java/com/cargoair/sms/rectification/api/RectificationController.java");
const rectificationTypes = [
  "src/main/java/com/cargoair/sms/rectification/application/RectificationAcceptCommand.java",
  "src/main/java/com/cargoair/sms/rectification/application/RectificationInternalAssignCommand.java",
  "src/main/java/com/cargoair/sms/rectification/application/RectificationApprovalCommand.java",
  "src/main/java/com/cargoair/sms/rectification/application/RectificationJudgmentCommand.java",
  "src/main/java/com/cargoair/sms/rectification/application/RectificationSafetyAuditorAssignmentCommand.java",
  "src/main/java/com/cargoair/sms/rectification/application/RectificationVerifyCommand.java",
].map(read).join("\n");
const rectificationServices = [
  "src/main/java/com/cargoair/sms/rectification/application/command/RectificationAcceptService.java",
  "src/main/java/com/cargoair/sms/rectification/application/command/RectificationPlanService.java",
  "src/main/java/com/cargoair/sms/rectification/application/command/RectificationResultService.java",
  "src/main/java/com/cargoair/sms/rectification/application/command/RectificationPostCompletionService.java",
  "src/main/java/com/cargoair/sms/rectification/application/command/RectificationVerificationService.java",
].map(read).join("\n");
const rectificationQuery = read("src/main/java/com/cargoair/sms/rectification/application/query/RectificationQueryService.java");
const reportSubmission = read("frontend/src/pages/ReportSubmissionPage.tsx");
const reportsPage = read("frontend/src/pages/ReportsPage.tsx");
const rectificationsPage = read("frontend/src/pages/RectificationsPage.tsx");
const smsTypes = read("frontend/src/lib/sms-types.ts");
const smsDisplay = read("frontend/src/lib/sms-display.ts");

const reportStages = [
  "REPORT_SUBMIT",
  "REPORT_REVIEW",
  "REPORT_ASSIGN_DEPARTMENT",
];

const rectificationStages = [
  "RECTIFICATION_ACCEPT",
  "RECTIFICATION_INTERNAL_ASSIGN",
  "RECTIFICATION_PLAN",
  "RECTIFICATION_PLAN_APPROVAL",
  "RECTIFICATION_SAFETY_OFFICE_PLAN",
  "RECTIFICATION_RESULT",
  "RECTIFICATION_COMPLETION_APPROVAL",
  "RECTIFICATION_SYSTEM_JUDGMENT",
  "RECTIFICATION_SYSTEM_OWNER_APPROVAL",
  "RECTIFICATION_SAFETY_AUDITOR_ASSIGNMENT",
  "RECTIFICATION_VERIFY",
  "RECTIFICATION_OFFICE_LEADER_FINAL_APPROVAL",
  "RECTIFICATION_SYSTEM_OWNER_CLOSE_APPROVAL",
];

for (const stage of [...reportStages, ...rectificationStages]) {
  assertIncludes(attachmentStage, stage, `AttachmentStage ${stage}`);
  assertIncludes(smsDisplay, stage, `frontend stage label ${stage}`);
}

for (const stage of rectificationStages) {
  assertIncludes(fileController, `AttachmentStage.${stage}.name()`, `rectification upload stage allowlist ${stage}`);
  assertIncludes(rectificationServices, `AttachmentStage.${stage}.name()`, `rectification action confirms ${stage}`);
  assertIncludes(rectificationsPage, `stage: "${stage}"`, `rectification action upload config ${stage}`);
}

for (const typeName of [
  "AcceptRectificationPayload",
  "InternalAssignPayload",
  "RectificationPlanPayload",
  "RectificationApprovalPayload",
  "RectificationResultPayload",
  "RectificationVerifyPayload",
  "RectificationJudgmentPayload",
  "RectificationSafetyAuditorAssignmentPayload",
]) {
  const start = smsTypes.indexOf(`interface ${typeName}`);
  const next = smsTypes.indexOf("\n}", start);
  const block = smsTypes.slice(start, next);
  assertIncludes(block, "attachmentNos?: string[]", `${typeName} attachmentNos`);
}

for (const requestName of [
  "AcceptRequest",
  "InternalAssignRequest",
  "ApprovalRequest",
  "JudgmentRequest",
  "SafetyAuditorAssignmentRequest",
  "VerifyRequest",
]) {
  const start = rectificationController.indexOf(`record ${requestName}`);
  const next = rectificationController.indexOf(") {", start);
  const block = rectificationController.slice(start, next);
  assertIncludes(block, "List<String> attachmentNos", `${requestName} attachmentNos`);
}

for (const commandName of [
  "RectificationAcceptCommand",
  "RectificationInternalAssignCommand",
  "RectificationApprovalCommand",
  "RectificationJudgmentCommand",
  "RectificationSafetyAuditorAssignmentCommand",
  "RectificationVerifyCommand",
]) {
  const start = rectificationTypes.indexOf(`record ${commandName}`);
  const next = rectificationTypes.indexOf(") {", start);
  const block = rectificationTypes.slice(start, next);
  assertIncludes(block, "List<String> attachmentNos", `${commandName} attachmentNos`);
}

assertIncludes(rectificationQuery, 'detail.put("flowAttachments"', "rectification detail aggregates submitted flow attachments");
assertIncludes(rectificationsPage, "flowAttachments", "rectification frontend reads aggregated flow attachments");
assertIncludes(rectificationsPage, "confirmAttachmentAction", "rectification attachment confirmation state");
assertIncludes(rectificationsPage, "确认提交", "rectification confirmation modal");
assertIncludes(reportsPage, "reviewDraftAttachments", "report review attachment draft");
assertIncludes(reportsPage, "assignDraftAttachments", "report assignment attachment draft");
assertIncludes(reportSubmission, "attachmentDraftNo", "report submit attachment draft");

assertCountAtMost(rectificationsPage, 'data-attachment-mode="actionDraft"', 0, "business page must use AttachmentCenter wrapper rather than handwritten attachment panel");

console.log("attachment flow contract passed");

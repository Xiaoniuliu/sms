export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface CurrentUser {
  userId: number;
  username: string;
  displayName: string;
  orgName: string;
  roles: string[];
  permissions: string[];
  companyId?: string;
  companyName?: string;
  departmentId?: string;
  departmentName?: string;
  officeId?: string;
  officeName?: string;
  primaryOrgId?: string;
  primaryOrgType?: string;
  structuralPosts?: string[];
  businessRoles?: string[];
  dataScopes?: string[];
  defaultHomeView?: string;
}

export interface LoginResult {
  token: string;
  username: string;
  displayName: string;
  loginType: string;
  expiresAt?: string;
  dingtalkUserId?: string;
  mockMode?: boolean;
}

export interface DingTalkMockAccount {
  dingtalkUserId: string;
  username: string;
  displayName: string;
}

export interface DingTalkLoginOptions {
  enabled: boolean;
  mockEnabled: boolean;
  appKeyConfigured: boolean;
  mockPrefix: string;
  mockAccounts: DingTalkMockAccount[];
}

export type AttachmentStatus = "DRAFT" | "CONFIRMED" | "DISCARDED" | "ORPHANED" | "LEGACY";

export interface AttachmentFileSummary {
  attachmentNo?: string;
  fileKey: string;
  fileName: string;
  contentType: string;
  size: number;
  uploadedBy: string;
  uploadedByName?: string;
  uploadedAt: string;
  stage?: string;
  actionNo?: string;
  status?: AttachmentStatus;
  downloadUrl?: string;
}

export interface OrganizationNode {
  orgCode: string;
  orgName: string;
  children: OrganizationNode[];
  status?: string;
  unitType?: string;
}

export interface CompanyUnitNode {
  unitCode: string;
  unitName: string;
  unitType: string;
  parentUnitCode: string;
  parentUnitName: string;
  syncSource: string;
  externalSyncId: string;
  departmentLeaderUserId: string | number;
  officeLeaderUserId: string | number;
  sortNo: number;
  status: string;
  children: CompanyUnitNode[];
}

export interface UserOption {
  userId: number;
  username: string;
  displayName: string;
  orgCode: string;
  orgName?: string;
  companyCode?: string;
  companyName?: string;
  departmentCode?: string;
  departmentName?: string;
  officeCode?: string;
  officeName?: string;
  employeeNo?: string;
  mobile: string;
  email?: string;
  postName?: string;
  status?: string;
  roles?: string[];
  structuralPosts?: string[];
  businessRoles?: string[];
  userSource?: string;
}

export interface RoleSummary {
  roleId: number;
  roleCode: string;
  roleName: string;
  roleCategory?: string;
  roleScope: string;
  status?: string;
  userCount: number;
  permissionCount: number;
  permissions: string[];
}

export interface DictionaryTypeSummary {
  dictTypeCode: string;
  dictTypeName: string;
  status: string;
  itemCount: number;
}

export interface DictionaryItem {
  code: string;
  name: string;
  value: string;
  status?: string;
}

export interface NumberRuleSummary {
  ruleCode: string;
  ruleName: string;
  prefixValue: string;
  datePattern: string;
  seqLength: number;
  currentSeq: number;
  resetCycle: string;
  status?: string;
  sampleValue: string;
  updatedAt: string;
}

export interface MessageTemplateSummary {
  templateCode: string;
  templateName: string;
  channelCode: string;
  titleTemplate: string;
  contentTemplate: string;
  status: string;
  variableHints: string[];
}

export interface AuditEvent {
  eventType: string;
  businessType: string | null;
  businessNo: string | null;
  operatorName: string | null;
  eventResult: string;
  requestUri: string | null;
  details: string | null;
  createdAt: string;
}

export interface WorkbenchSummary {
  todoCount: number;
  myReportCount: number;
  todayNewReports: number;
  pendingVerificationCount: number;
  currentUserName: string;
}

export interface WorkbenchTodoItem {
  todoType: "REPORT" | "RECTIFICATION" | "EVENT" | "FEEDBACK";
  bizType: string;
  bizNo: string;
  bizTitle: string;
  sourceType: string;
  sourceNo: string;
  taskNo: string;
  stage: string;
  status: string;
  roleHint: string;
  dueDate: string | null;
  actionTarget: string;
}

export interface DingTalkSyncNode {
  nodeType: string;
  externalNodeId: string;
  externalParentId: string;
  nodeName: string;
  mappedUnitCode: string;
  mappedUsername: string;
  mappingStatus: string;
  syncSource: string;
  lastSyncedAt: string;
}

export interface HazardSourceSummary {
  hazardNo: string;
  hazardName: string;
  hazardCategory: string;
  hazardScene: string;
  hazardDescription?: string;
  discoveryDate?: string | null;
  possibleConsequences?: string;
  preProbability?: number | null;
  preSeverity?: number | null;
  preRiskScore?: number | null;
  preRiskLevel?: string;
  controlMeasures?: string;
  postProbability?: number | null;
  postSeverity?: number | null;
  postRiskScore?: number | null;
  postRiskLevel?: string;
  completionDate?: string | null;
  source?: string;
  responsibleSystem?: string;
  nextReview?: string | null;
  implementationStatus?: string;
  responsiblePerson?: string;
  companyCode: string;
  departmentCode: string;
  officeCode: string;
  status: string;
  description: string;
  createdAt: string;
}

export interface RiskSummary {
  riskNo: string;
  riskTitle: string;
  riskStatus: string;
  sourceType: string;
  sourceNo: string;
  sourceTitle: string;
  hazardNo: string;
  companyCode: string;
  departmentCode: string;
  officeCode: string;
  ownerUsername: string;
  ownerDisplayName: string;
  managerUsername: string;
  managerDisplayName: string;
  riskLevel: string;
  createdAt: string;
}

export interface RiskAssessmentSummary {
  assessmentNo: string;
  severityScore: number;
  likelihoodScore: number;
  riskLevel: string;
  assessmentComment: string;
  assessedBy: number;
  createdAt: string;
}

export interface RiskActionSummary {
  actionNo: string;
  riskNo: string;
  riskTitle: string;
  actionTitle: string;
  actionStatus: string;
  responsibleUsername: string;
  responsibleDisplayName: string;
  verifierUsername: string;
  verifierDisplayName: string;
  dueDate: string | null;
  resultSummary: string;
  evidenceKey: string;
  createdAt: string;
}

export interface RiskReviewSummary {
  reviewNo: string;
  riskNo: string;
  riskTitle: string;
  residualSeverityScore: number;
  residualLikelihoodScore: number;
  residualRiskLevel: string;
  reviewConclusion: string;
  archiveRecommended: boolean;
  reviewedBy: number;
  createdAt: string;
}

export interface RiskDetail {
  riskNo: string;
  riskTitle: string;
  riskStatus: string;
  sourceType: string;
  sourceNo: string;
  sourceTitle: string;
  hazardNo: string;
  companyCode: string;
  departmentCode: string;
  officeCode: string;
  ownerUsername: string;
  ownerDisplayName: string;
  managerUsername: string;
  managerDisplayName: string;
  riskLevel: string;
  severityScore: number | null;
  likelihoodScore: number | null;
  description: string;
  createdAt: string;
  assessments: RiskAssessmentSummary[];
  actions: RiskActionSummary[];
  reviews: RiskReviewSummary[];
}

export interface HazardUpsertPayload {
  hazardName: string;
  hazardCategory: string;
  hazardScene: string;
  hazardDescription?: string;
  discoveryDate?: string;
  possibleConsequences?: string;
  preProbability?: number;
  preSeverity?: number;
  controlMeasures?: string;
  postProbability?: number;
  postSeverity?: number;
  completionDate?: string;
  source?: string;
  responsibleSystem?: string;
  nextReview?: string;
  implementationStatus?: string;
  responsiblePerson?: string;
  departmentCode?: string;
  officeCode?: string;
  description?: string;
  status?: string;
}

export interface RiskCreatePayload {
  riskTitle: string;
  description?: string;
  hazardNo?: string;
  departmentCode?: string;
  officeCode?: string;
  ownerUsername?: string;
  managerUsername?: string;
}

export interface RiskSourcePayload {
  hazardNo?: string;
  departmentCode?: string;
  officeCode?: string;
  ownerUsername?: string;
  managerUsername?: string;
  description?: string;
}

export interface RiskAssessmentPayload {
  severityScore: number;
  likelihoodScore: number;
  assessmentComment?: string;
}

export interface RiskApprovalPayload {
  approved: boolean;
  comment?: string;
}

export interface RiskActionCreatePayload {
  actionTitle: string;
  actionPlan: string;
  responsibleUsername: string;
  verifierUsername: string;
  dueDate?: string;
}

export interface RiskActionResultPayload {
  resultSummary: string;
  evidenceKey?: string;
}

export interface RiskActionVerifyPayload {
  approved: boolean;
  comment?: string;
}

export interface RiskReviewPayload {
  residualSeverityScore: number;
  residualLikelihoodScore: number;
  reviewConclusion?: string;
  archiveRecommended: boolean;
}

export interface RiskArchivePayload {
  comment?: string;
}

export interface AuditPlanSummary {
  planNo: string;
  planTitle: string;
  planType: string;
  planStatus: string;
  templateNo: string;
  templateName: string;
  departmentCode: string;
  officeCode: string;
  ownerUsername: string;
  ownerDisplayName: string;
  executionCount: number;
  createdAt: string;
}

export interface AuditTemplateItemSummary {
  itemNo: string;
  itemTitle: string;
  itemRequirement: string;
  sortNo: number;
}

export interface AuditTemplateSummary {
  templateNo: string;
  templateName: string;
  templateType: string;
  applicableScope: string;
  templateStatus: string;
  description: string;
  itemCount: number;
  items: AuditTemplateItemSummary[];
  createdAt: string;
}

export interface AuditExecutionSummary {
  executionNo: string;
  planNo: string;
  planTitle: string;
  templateNo: string;
  templateName: string;
  executionTitle: string;
  executionStatus: string;
  startedAt: string | null;
  completedAt: string | null;
  findingCount: number;
  createdAt: string;
}

export interface AuditExecutionItemSummary {
  itemNo: string;
  itemTitle: string;
  itemRequirement: string;
  checkResult: string;
  remark: string;
  evidenceKey: string;
  findingCreated: boolean;
}

export interface AuditFindingSummary {
  findingNo: string;
  planNo: string;
  findingTitle: string;
  findingLevel: string;
  findingStatus: string;
  departmentCode: string;
  officeCode: string;
  responsibleUsername: string;
  responsibleDisplayName: string;
  managerUsername: string;
  managerDisplayName: string;
  rectificationTaskNo: string;
  rectificationStatus: string;
  createdAt: string;
}

export interface AuditExecutionDetail {
  executionNo: string;
  planNo: string;
  planTitle: string;
  templateNo: string;
  templateName: string;
  executionTitle: string;
  executionStatus: string;
  startedAt: string | null;
  completedAt: string | null;
  findingCount: number;
  createdAt: string;
  items: AuditExecutionItemSummary[];
  findings: AuditFindingSummary[];
}

export interface AuditRecheckSummary {
  recheckNo: string;
  recheckResult: string;
  recheckComment: string;
  reopenedTaskNo: string;
  checkedByDisplayName: string;
  createdAt: string;
}

export interface AuditFindingDetail {
  findingNo: string;
  planNo: string;
  findingTitle: string;
  findingLevel: string;
  findingStatus: string;
  executionNo: string;
  executionItemNo: string;
  departmentCode: string;
  officeCode: string;
  responsibleUsername: string;
  responsibleDisplayName: string;
  managerUsername: string;
  managerDisplayName: string;
  description: string;
  rectificationTaskNo: string;
  rectificationStatus: string;
  createdAt: string;
  rechecks: AuditRecheckSummary[];
}

export interface AuditPlanPayload {
  planTitle: string;
  planType: string;
  templateNo?: string;
  departmentCode?: string;
  officeCode?: string;
  ownerUsername?: string;
  description?: string;
}

export interface AuditTemplateItemPayload {
  itemTitle: string;
  itemRequirement?: string;
}

export interface AuditTemplatePayload {
  templateName: string;
  templateType: string;
  applicableScope?: string;
  description?: string;
  items: AuditTemplateItemPayload[];
}

export interface AuditTemplateCopyPayload {
  templateName?: string;
}

export interface AuditExecutionCreatePayload {
  planNo: string;
  templateNo?: string;
  executionTitle?: string;
}

export interface AuditExecutionItemPayload {
  checkResult: string;
  remark?: string;
  evidenceKey?: string;
}

export interface AuditFindingCreatePayload {
  itemNo: string;
  findingTitle: string;
  findingLevel: string;
  departmentCode?: string;
  officeCode?: string;
  responsibleUsername: string;
  managerUsername: string;
  description?: string;
}

export interface AuditFindingRectificationPayload {
  measure: string;
  responsibleUsername: string;
  managerUsername: string;
  dueDate?: string;
}

export interface AuditFindingRecheckPayload {
  passed: boolean;
  comment?: string;
}

export interface AuditFindingVerifyPayload {
  passed: boolean;
  comment?: string;
}

export interface EventSummary {
  eventNo: string;
  eventTitle: string;
  eventLevel: string;
  eventStatus: string;
  currentNode: string;
  currentAssigneeId: string | number | null;
  verificationAssigneeId: string | number | null;
  sourceReportNo: string;
  eventCategory: string;
  departmentCode: string;
  officeCode: string;
  teamLeaderUsername: string;
  teamLeaderDisplayName: string;
  teamMemberCount: number;
  actionCount: number;
  feedbackNo: string;
  createdAt: string;
}

export interface EventTeamMemberSummary {
  memberNo: string;
  username: string;
  displayName: string;
  memberRole: string;
  createdAt: string;
}

export interface EventEvidenceSummary {
  evidenceNo: string;
  fileName: string;
  fileKey: string;
  description: string;
  uploadedByUsername: string;
  uploadedByDisplayName: string;
  createdAt: string;
}

export interface EventTimelineSummary {
  timelineNo: string;
  timelineStage: string;
  timelineDescription: string;
  recordedByUsername: string;
  recordedByDisplayName: string;
  createdAt: string;
}

export interface EventCauseSummary {
  causeNo: string;
  causeCategory: string;
  causeDescription: string;
  correctiveProposal: string;
  recordedByUsername: string;
  recordedByDisplayName: string;
  createdAt: string;
}

export interface EventReportSummary {
  reportNo: string;
  reportStatus: string;
  reportSummary: string;
  analysisConclusion: string;
  actionRecommendation: string;
  submittedByUsername: string;
  submittedByDisplayName: string;
  approvedByUsername: string;
  approvedByDisplayName: string;
  approvalComment: string;
  createdAt: string;
}

export interface EventActionSummary {
  actionNo: string;
  actionTitle: string;
  actionDescription: string;
  responsibleUsername: string;
  responsibleDisplayName: string;
  managerUsername: string;
  managerDisplayName: string;
  rectificationTaskNo: string;
  actionStatus: string;
  dueDate: string | null;
  createdAt: string;
}

export interface FeedbackSummary {
  feedbackNo: string;
  sourceEventNo: string;
  eventTitle: string;
  feedbackTitle: string;
  feedbackContent: string;
  feedbackStatus: string;
  editorUsername: string;
  editorDisplayName: string;
  reviewerUsername: string;
  reviewerDisplayName: string;
  reviewComment: string;
  publisherUserId: number | null;
  publisherUsername: string;
  publisherDisplayName: string;
  publishedByUsername: string;
  publishedByDisplayName: string;
  publishComment: string;
  publishedAt: string | null;
  targetType: string;
  targetNo: string;
  nextFlowType: string;
  flowInstanceNo: string;
  reviewSubmittedAt: string | null;
  archivedAt: string | null;
  archiveComment: string;
  createdAt: string;
}

export interface EventDetail {
  eventNo: string;
  eventTitle: string;
  eventLevel: string;
  eventStatus: string;
  currentNode: string;
  currentAssigneeId: string | number | null;
  verificationAssigneeId: string | number | null;
  sourceReportNo: string;
  eventCategory: string;
  description: string;
  departmentCode: string;
  officeCode: string;
  teamLeaderUsername: string;
  teamLeaderDisplayName: string;
  triageComment: string;
  feedbackNo: string;
  createdAt: string;
  teamMembers: EventTeamMemberSummary[];
  evidences: EventEvidenceSummary[];
  timelines: EventTimelineSummary[];
  causes: EventCauseSummary[];
  reports: EventReportSummary[];
  actions: EventActionSummary[];
  feedback: FeedbackSummary | null;
}

export interface EventCreatePayload {
  sourceReportNo?: string;
  eventTitle: string;
  eventLevel?: string;
  eventCategory?: string;
  description?: string;
  departmentCode?: string;
  officeCode?: string;
}

export interface EventTriagePayload {
  eventLevel?: string;
  teamLeaderUsername?: string;
  comment?: string;
}

export interface EventTeamPayload {
  username: string;
  memberRole?: string;
}

export interface EventEvidencePayload {
  fileName: string;
  fileKey: string;
  description?: string;
}

export interface EventTimelinePayload {
  timelineStage: string;
  timelineDescription: string;
}

export interface EventCausePayload {
  causeCategory: string;
  causeDescription: string;
  correctiveProposal?: string;
}

export interface EventReportPayload {
  reportSummary: string;
  analysisConclusion?: string;
  actionRecommendation?: string;
}

export interface EventReportApprovalPayload {
  approved: boolean;
  comment?: string;
}

export interface EventActionPayload {
  actionTitle: string;
  actionDescription?: string;
  responsibleUsername: string;
  managerUsername: string;
  dueDate?: string;
}

export interface FeedbackCreatePayload {
  eventNo: string;
  feedbackTitle?: string;
  feedbackContent?: string;
  editorUsername?: string;
  reviewerUsername?: string;
  targetType?: string;
  targetNo?: string;
  nextFlowType?: string;
  flowInstanceNo?: string;
}

export interface FeedbackUpdatePayload {
  feedbackTitle?: string;
  feedbackContent?: string;
  targetType?: string;
  targetNo?: string;
  nextFlowType?: string;
  flowInstanceNo?: string;
}

export interface FeedbackSubmitReviewPayload {
  reviewerUsername?: string;
  comment?: string;
}

export interface FeedbackReviewPayload {
  approved?: boolean;
  comment?: string;
}

export interface FeedbackPublishPayload {
  comment?: string;
}

export interface FeedbackArchivePayload {
  comment?: string;
}

export type ReportStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "MANDATORY_FORM_PENDING"
  | "UNDER_REVIEW"
  | "DEPT_ASSIGNED"
  | "INTERNAL_DISPATCHED"
  | "PLAN_PENDING_APPROVAL"
  | "PENDING_SAFETY_OFFICE_PLAN_APPROVAL"
  | "IMPLEMENTING"
  | "COMPLETION_PENDING_APPROVAL"
  | "PENDING_DEPARTMENT_JUDGMENT"
  | "PENDING_DEPARTMENT_OWNER_APPROVAL"
  | "PENDING_SAFETY_AUDITOR_ASSIGNMENT"
  | "PENDING_SAFETY_AUDITOR_CERTIFICATION"
  | "PENDING_OFFICE_LEADER_FINAL_APPROVAL"
  | "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL"
  | "PENDING_VERIFICATION"
  | "CLOSED"
  | "VOIDED"
  | "ASSIGNED"
  | "RECTIFYING";
export type ReportTransition =
  | "REVIEW_APPROVE"
  | "REVIEW_REJECT"
  | "COMPLETE_MANDATORY_FORM"
  | "ASSIGN"
  | "ASSIGN_TO_DEPT"
  | "DEPT_ACCEPT"
  | "INTERNAL_ASSIGN"
  | "SUBMIT_PLAN"
  | "APPROVE_PLAN"
  | "REJECT_PLAN"
  | "SAFETY_OFFICE_PLAN_APPROVE"
  | "SAFETY_OFFICE_PLAN_REJECT"
  | "SUBMIT_RESULT"
  | "APPROVE_COMPLETION"
  | "REJECT_COMPLETION"
  | "DEPARTMENT_JUDGMENT_PASS"
  | "DEPARTMENT_JUDGMENT_REJECT"
  | "SYSTEM_OWNER_APPROVE"
  | "SYSTEM_OWNER_REJECT"
  | "ASSIGN_SAFETY_AUDITOR"
  | "AUDITOR_CERTIFY_PASS"
  | "AUDITOR_CERTIFY_REJECT"
  | "OFFICE_LEADER_FINAL_APPROVE"
  | "OFFICE_LEADER_FINAL_REJECT"
  | "SYSTEM_OWNER_CLOSE_APPROVE"
  | "SYSTEM_OWNER_CLOSE_REJECT"
  | "VERIFY_PASS"
  | "VERIFY_REJECT";

export interface ReportListItem {
  reportNo: string;
  title: string;
  type: string;
  status: ReportStatus;
  currentStage: string;
  source: string;
  submitterId: string | number;
  submitterName?: string;
  submitterIdentityVisible?: boolean;
  currentAssigneeId: string | number;
  currentAssigneeName?: string;
  departmentContactId: string | number;
  departmentContactName?: string;
  departmentApproverId: string | number;
  departmentApproverName?: string;
  latestPlanDueDate?: string | null;
  createdAt: string;
}

export interface ReportTimelineItem {
  actionNo?: string;
  actionCode: string;
  actionResult: string;
  fromStatus: string;
  toStatus: string;
  operatorId: number | null;
  operatorName?: string;
  targetOrgId: number | null;
  targetUserId: number | null;
  targetUserName?: string;
  comment: string | null;
  createdAt: string;
  attachments?: AttachmentFileSummary[];
}

export interface ReportDetail {
  reportNo: string;
  status: ReportStatus;
  type: string;
  title: string;
  description: string;
  occurrenceTime?: string | null;
  occurrenceLocation?: string;
  flightNo?: string;
  aircraftNo?: string;
  cargoType?: string;
  dangerousGoodsClass?: string;
  reportMeta: Record<string, unknown>;
  submitterIdentityVisible?: boolean;
  currentStage: string;
  currentOrgId: string | number;
  currentAssigneeId: string | number;
  currentAssigneeName?: string;
  departmentContactId: string | number;
  departmentContactName?: string;
  departmentApproverId: string | number;
  departmentApproverName?: string;
  latestCauseAnalysis?: string;
  latestPlanSummary: string;
  latestPlanDueDate?: string | null;
  rectificationTaskNo: string;
  timeline: ReportTimelineItem[];
  allowedTransitions: ReportTransition[];
}

export type RectificationStatus =
  | "PENDING_ACCEPT"
  | "RETURNED_TO_ASSIGNMENT"
  | "PENDING_INTERNAL_ASSIGN"
  | "PENDING_PLAN_SUBMIT"
  | "PENDING_PLAN_APPROVAL"
  | "PENDING_SAFETY_OFFICE_PLAN_APPROVAL"
  | "IMPLEMENTING"
  | "PENDING_COMPLETION_APPROVAL"
  | "PENDING_DEPARTMENT_JUDGMENT"
  | "PENDING_DEPARTMENT_OWNER_APPROVAL"
  | "PENDING_SAFETY_AUDITOR_ASSIGNMENT"
  | "PENDING_SAFETY_AUDITOR_CERTIFICATION"
  | "PENDING_OFFICE_LEADER_FINAL_APPROVAL"
  | "PENDING_SYSTEM_OWNER_CLOSE_APPROVAL"
  | "PENDING_VERIFICATION"
  | "REJECTED_TO_IMPLEMENT"
  | "CLOSED"
  | "RECTIFYING";

export interface RectificationTaskItem {
  taskNo: string;
  sourceNo: string;
  reportTitle: string;
  reportType: string;
  sourceReportTitle?: string;
  sourceReportDescription?: string;
  sourceOccurrenceTime?: string | null;
  sourceOccurrenceLocation?: string;
  sourceFlightNo?: string;
  sourceAircraftNo?: string;
  sourceCargoType?: string;
  sourceDangerousGoodsClass?: string;
  status: RectificationStatus;
  currentStage: string;
  assignee: string;
  departmentContactId: string | number;
  departmentContactName?: string;
  departmentApproverId: string | number;
  departmentApproverName?: string;
  assigneeId: string | number;
  assigneeName?: string;
  safetyContactId?: string | number;
  safetyContactName?: string;
  safetyAuditorId?: string | number;
  safetyAuditorName?: string;
  safetySystemOwnerId?: string | number;
  safetySystemOwnerName?: string;
  verificationAssigneeId: string | number;
  verificationAssigneeName?: string;
  currentHandlerId?: string | number;
  currentHandlerName?: string;
  allowedTransitions?: ReportTransition[];
  dueDate: string | null;
  createdAt: string;
}

export interface RectificationFeedbackHistoryItem {
  feedbackNo: string;
  feedbackType: string;
  result: string;
  fromStatus: string;
  toStatus: string;
  submittedBy: number;
  submittedByName?: string;
  submittedAt: string;
  evidenceKey: string;
  attachments?: AttachmentFileSummary[];
}

export interface RectificationApprovalHistoryItem {
  approvalStage: string;
  result: string;
  comment: string;
  fromStatus: string;
  toStatus: string;
  operatorId: number;
  operatorName?: string;
  createdAt: string;
}

export interface RectificationFlowHistoryItem {
  actionNo: string;
  actionCode: string;
  result: string;
  fromStatus: string;
  toStatus: string;
  operatorId: number;
  operatorName?: string;
  comment: string;
  content: string;
  payload: Record<string, unknown>;
  attachments?: AttachmentFileSummary[];
  createdAt: string;
}

export interface RectificationTaskDetail {
  taskNo: string;
  sourceNo: string;
  reportTitle: string;
  reportType: string;
  sourceReportTitle?: string;
  sourceReportDescription?: string;
  sourceOccurrenceTime?: string | null;
  sourceOccurrenceLocation?: string;
  sourceFlightNo?: string;
  sourceAircraftNo?: string;
  sourceCargoType?: string;
  sourceDangerousGoodsClass?: string;
  status: RectificationStatus;
  currentStage: string;
  departmentContactId: string | number;
  departmentContactName?: string;
  departmentApproverId: string | number;
  departmentApproverName?: string;
  assigneeId: string | number;
  assigneeName?: string;
  safetyContactId?: string | number;
  safetyContactName?: string;
  safetyAuditorId?: string | number;
  safetyAuditorName?: string;
  safetySystemOwnerId?: string | number;
  safetySystemOwnerName?: string;
  verificationAssigneeId: string | number;
  verificationAssigneeName?: string;
  currentHandlerId?: string | number;
  currentHandlerName?: string;
  measure: string;
  causeAnalysis: string;
  planContent: string;
  planDueDate: string | null;
  completionSummary: string;
  allowedTransitions: ReportTransition[];
  sourceReportAttachments?: AttachmentFileSummary[];
  flowAttachments?: AttachmentFileSummary[];
  flowHistory?: RectificationFlowHistoryItem[];
  feedbackHistory: RectificationFeedbackHistoryItem[];
  approvalHistory: RectificationApprovalHistoryItem[];
}

export interface ReviewReportPayload {
  reviewer: string;
  decision: "APPROVE" | "REJECT";
  comment: string;
  startMandatoryReport?: boolean;
  startRiskAssessment?: boolean;
  startEventInvestigation?: boolean;
  mandatoryReport?: Record<string, unknown>;
  riskAssessment?: Record<string, unknown>;
  eventInvestigation?: Record<string, unknown>;
  attachmentNos?: string[];
}

export interface AssignReportPayload {
  assignedOrgCode: string;
  departmentContactUserId: string;
  comment: string;
  attachmentNos?: string[];
}

export interface MandatoryOccurrenceType {
  atcRelated: string[];
  aerodromeRelated: string[];
  flightOpsRelated: string[];
  otherText: string;
}

export interface MandatoryPrecipitation {
  types: string[];
  intensity: string;
}

export interface MandatoryCloud {
  heightFt: string;
  amountEighths: string;
}

export interface MandatoryUtilisation {
  hours: string;
  cycles: string;
  landings: string;
  total: string;
}

export interface MandatoryEngineComponentUtilisation extends MandatoryUtilisation {
  sinceOhRepair: string;
  sinceInspection: string;
}

export interface MandatoryReportForm {
  dateReceived: string;
  occurrenceNo: string;
  aircraftTypeSeries: string;
  registration: string;
  operator: string;
  dateOfOccurrence: string;
  fromAirport: string;
  toAirport: string;
  position: string;
  wind: string;
  ias: string;
  heightFt: string;
  oatCelsius: string;
  visibility: string;
  runwayUsed: string;
  runwaySurfaceConditions: string[];
  etops: string;
  rvsm: string;
  precipitation: MandatoryPrecipitation;
  cloud: MandatoryCloud;
  icing: string;
  turbulence: string;
  flightPhases: string[];
  natureOfFlight: string[];
  occurrenceType: MandatoryOccurrenceType;
  occurrenceDescription: string;
  maintenanceEngineeringDetails: string;
  engineTypeSeries: string;
  componentPart: string;
  manufacturer: string;
  partNo: string;
  serialNo: string;
  manualRef: string;
  componentOhRepairOrg: string;
  aircraftUtilisation: MandatoryUtilisation;
  engineComponentUtilisation: MandatoryEngineComponentUtilisation;
  reportKind: string;
  investigationStatus: string;
  flightDataRecordHeld: string;
  manufacturerAdvised: string;
  furtherActionRequiredBy: string;
  divisionFax: string;
  reporterName: string;
  reporterPosition: string;
  employerName: string;
  signature: string;
  reportDate: string;
}

export interface MandatoryFormCompletionPayload {
  operatorId: string;
  mandatoryForm: Partial<MandatoryReportForm>;
  comment: string;
  attachmentNos?: string[];
}

export interface CreateReportPayload {
  type: "VOLUNTARY" | "MANDATORY" | "ANONYMOUS" | "EVENT" | "HAZARD";
  title: string;
  description: string;
  occurrenceTime: string;
  occurrenceLocation: string;
  flightNo: string;
  aircraftNo: string;
  cargoType: string;
  dangerousGoodsClass: string;
  channel: string;
  mandatoryForm?: MandatoryReportForm;
  attachmentDraftNo?: string;
}

export interface InternalAssignPayload {
  operatorId: string;
  assigneeUserId: string;
  comment: string;
  attachmentNos?: string[];
}

export interface AcceptRectificationPayload {
  operatorId: string;
  accepted?: boolean;
  comment: string;
  attachmentNos?: string[];
}

export interface RectificationPlanPayload {
  submittedBy: string;
  causeAnalysis: string;
  planContent: string;
  planDueDate: string;
  evidenceKey: string;
  attachmentNos?: string[];
}

export interface RectificationApprovalPayload {
  approver: string;
  approved: boolean;
  comment: string;
  attachmentNos?: string[];
}

export interface RectificationResultPayload {
  submittedBy: string;
  result: string;
  evidenceKey: string;
  attachmentNos?: string[];
}

export interface RectificationVerifyPayload {
  verifier: string;
  passed: boolean;
  comment: string;
  attachmentNos?: string[];
}

export interface RectificationJudgmentPayload {
  operatorId: string;
  passed: boolean;
  comment: string;
  attachmentNos?: string[];
}

export interface RectificationSafetyAuditorAssignmentPayload {
  operatorId: string;
  auditorUserId: string;
  comment: string;
  attachmentNos?: string[];
}

export interface RectificationIssueSummary {
  issueNo: string;
  issueTitle: string;
  issueDescription: string;
  sourceType: string;
  sourceNo: string;
  rectificationTaskNo: string;
  issueStatus: string;
  responsibleOrgId: string | number;
  createdBy: string | number;
  createdAt: string;
  updatedAt: string;
}

export interface RectificationIssuePayload {
  issueTitle: string;
  issueDescription?: string;
  sourceType?: string;
  sourceNo?: string;
  systemContactUsername?: string;
  officeLeaderUsername?: string;
}

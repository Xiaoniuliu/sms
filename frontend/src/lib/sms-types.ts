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
  authCode: string;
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

export interface AttachmentFileSummary {
  fileKey: string;
  fileName: string;
  contentType: string;
  size: number;
  uploadedBy: string;
  uploadedAt: string;
  downloadUrl: string;
}

export interface OrganizationNode {
  orgCode: string;
  orgName: string;
  children: OrganizationNode[];
  status?: string;
}

export interface UserOption {
  userId: number;
  username: string;
  displayName: string;
  orgCode: string;
  orgName?: string;
  employeeNo?: string;
  mobile: string;
  email?: string;
  postName?: string;
  status?: string;
  roles?: string[];
}

export interface RoleSummary {
  roleId: number;
  roleCode: string;
  roleName: string;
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

export type ReportStatus =
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "DEPT_ASSIGNED"
  | "INTERNAL_DISPATCHED"
  | "PLAN_PENDING_APPROVAL"
  | "IMPLEMENTING"
  | "COMPLETION_PENDING_APPROVAL"
  | "PENDING_VERIFICATION"
  | "CLOSED"
  | "VOIDED"
  | "ASSIGNED"
  | "RECTIFYING";
export type ReportTransition =
  | "REVIEW_APPROVE"
  | "REVIEW_REJECT"
  | "ASSIGN"
  | "ASSIGN_TO_DEPT"
  | "DEPT_ACCEPT"
  | "INTERNAL_ASSIGN"
  | "SUBMIT_PLAN"
  | "APPROVE_PLAN"
  | "REJECT_PLAN"
  | "SUBMIT_RESULT"
  | "APPROVE_COMPLETION"
  | "REJECT_COMPLETION"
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
  currentAssigneeId: string | number;
  departmentContactId: string | number;
  departmentApproverId: string | number;
  createdAt: string;
}

export interface ReportTimelineItem {
  actionCode: string;
  actionResult: string;
  fromStatus: string;
  toStatus: string;
  operatorId: number | null;
  targetOrgId: number | null;
  targetUserId: number | null;
  comment: string | null;
  createdAt: string;
}

export interface ReportDetail {
  reportNo: string;
  status: ReportStatus;
  type: string;
  title: string;
  description: string;
  reportMeta: Record<string, unknown>;
  currentStage: string;
  currentOrgId: string | number;
  currentAssigneeId: string | number;
  departmentContactId: string | number;
  departmentApproverId: string | number;
  latestPlanSummary: string;
  rectificationTaskNo: string;
  timeline: ReportTimelineItem[];
  allowedTransitions: ReportTransition[];
}

export type RectificationStatus =
  | "PENDING_ACCEPT"
  | "PENDING_INTERNAL_ASSIGN"
  | "PENDING_PLAN_SUBMIT"
  | "PENDING_PLAN_APPROVAL"
  | "IMPLEMENTING"
  | "PENDING_COMPLETION_APPROVAL"
  | "PENDING_VERIFICATION"
  | "REJECTED_TO_IMPLEMENT"
  | "CLOSED"
  | "RECTIFYING";

export interface RectificationTaskItem {
  taskNo: string;
  sourceNo: string;
  reportTitle: string;
  reportType: string;
  status: RectificationStatus;
  currentStage: string;
  assignee: string;
  departmentContactId: string | number;
  departmentApproverId: string | number;
  assigneeId: string | number;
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
  submittedAt: string;
  evidenceKey: string;
}

export interface RectificationApprovalHistoryItem {
  approvalStage: string;
  result: string;
  comment: string;
  fromStatus: string;
  toStatus: string;
  operatorId: number;
  createdAt: string;
}

export interface RectificationTaskDetail {
  taskNo: string;
  sourceNo: string;
  reportTitle: string;
  reportType: string;
  status: RectificationStatus;
  currentStage: string;
  departmentContactId: string | number;
  departmentApproverId: string | number;
  assigneeId: string | number;
  planContent: string;
  planDueDate: string | null;
  completionSummary: string;
  allowedTransitions: ReportTransition[];
  feedbackHistory: RectificationFeedbackHistoryItem[];
  approvalHistory: RectificationApprovalHistoryItem[];
}

export interface ReviewReportPayload {
  reviewer: string;
  decision: "APPROVE" | "REJECT";
  comment: string;
}

export interface AssignReportPayload {
  assignedOrgCode: string;
  departmentContactUserId: string;
  departmentApproverUserId: string;
  comment: string;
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
  departmentApproverUserId: string;
  comment: string;
}

export interface AcceptRectificationPayload {
  operatorId: string;
  comment: string;
}

export interface RectificationPlanPayload {
  submittedBy: string;
  planContent: string;
  planDueDate: string;
  evidenceKey: string;
}

export interface RectificationApprovalPayload {
  approver: string;
  approved: boolean;
  comment: string;
}

export interface RectificationResultPayload {
  submittedBy: string;
  result: string;
  evidenceKey: string;
}

export interface RectificationVerifyPayload {
  verifier: string;
  passed: boolean;
  comment: string;
}

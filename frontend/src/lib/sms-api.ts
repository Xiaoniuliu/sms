import type {
  AcceptRectificationPayload,
  AttachmentFileSummary,
  AuditExecutionCreatePayload,
  AuditExecutionDetail,
  AuditExecutionItemPayload,
  AuditExecutionSummary,
  AuditEvent,
  AuditFindingCreatePayload,
  AuditFindingDetail,
  AuditFindingRectificationPayload,
  AuditFindingRecheckPayload,
  AuditFindingVerifyPayload,
  AuditFindingSummary,
  AuditPlanPayload,
  AuditPlanSummary,
  AuditTemplateCopyPayload,
  AuditTemplatePayload,
  AuditTemplateSummary,
  EventActionPayload,
  EventDetail,
  EventCreatePayload,
  EventCausePayload,
  EventEvidencePayload,
  EventReportApprovalPayload,
  EventReportPayload,
  EventSummary,
  EventTeamPayload,
  EventTimelinePayload,
  EventTriagePayload,
  FeedbackArchivePayload,
  FeedbackCreatePayload,
  FeedbackPublishPayload,
  FeedbackReviewPayload,
  FeedbackSubmitReviewPayload,
  FeedbackSummary,
  FeedbackUpdatePayload,
  HazardSourceSummary,
  CompanyUnitNode,
  CreateReportPayload,
  CurrentUser,
  DictionaryItem,
  DictionaryTypeSummary,
  DingTalkLoginOptions,
  DingTalkSyncNode,
  InternalAssignPayload,
  LoginResult,
  MandatoryFormCompletionPayload,
  MessageTemplateSummary,
  NumberRuleSummary,
  OrganizationNode,
  RiskActionCreatePayload,
  RiskActionResultPayload,
  RiskActionSummary,
  RiskActionVerifyPayload,
  RiskApprovalPayload,
  RiskArchivePayload,
  RiskAssessmentPayload,
  RiskDetail,
  RiskReviewPayload,
  RiskReviewSummary,
  RiskSourcePayload,
  RiskSummary,
  HazardUpsertPayload,
  RiskCreatePayload,
  RectificationApprovalPayload,
  RectificationIssuePayload,
  RectificationIssueSummary,
  RectificationJudgmentPayload,
  RectificationPlanPayload,
  RectificationResultPayload,
  RectificationSafetyAuditorAssignmentPayload,
  RectificationTaskDetail,
  RectificationTaskItem,
  RectificationVerifyPayload,
  ReportDetail,
  ReportListItem,
  ReviewReportPayload,
  RoleSummary,
  UserOption,
  WorkbenchSummary,
  WorkbenchTodoItem,
  ApiResponse,
  AssignReportPayload,
} from "@/lib/sms-types";
import { getStoredAuthSession } from "@/lib/auth-storage";

export class ApiRequestError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit) {
  const storedSession = getStoredAuthSession();
  const isFormData = init?.body instanceof FormData;
  const response = await fetch(`/api${path}`, {
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(storedSession?.token ? { Authorization: `Bearer ${storedSession.token}` } : {}),
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  let body: ApiResponse<T> | null = null;
  try {
    body = (await response.json()) as ApiResponse<T>;
  } catch {
    body = null;
  }

  if (!response.ok) {
    throw new ApiRequestError(body?.message || `Request failed with status ${response.status}`, response.status);
  }

  if (!body?.success) {
    throw new ApiRequestError(body?.message || "Request failed", response.status);
  }

  return body.data;
}

async function downloadFile(path: string) {
  const storedSession = getStoredAuthSession();
  const response = await fetch(`/api${path}`, {
    headers: {
      ...(storedSession?.token ? { Authorization: `Bearer ${storedSession.token}` } : {}),
    },
  });
  if (!response.ok) {
    throw new ApiRequestError(`Request failed with status ${response.status}`, response.status);
  }
  const disposition = response.headers.get("Content-Disposition") ?? "";
  const fileNameMatch = disposition.match(/filename\*=UTF-8''([^;]+)/);
  const fileName = fileNameMatch ? decodeURIComponent(fileNameMatch[1]) : "attachment.bin";
  return { blob: await response.blob(), fileName };
}

export interface CompanyStructureRequest {
  unitCode: string;
  unitName: string;
  sortNo: number;
}

export interface OfficeRequest extends CompanyStructureRequest {
  departmentCode: string;
  syncSource?: string;
  externalSyncId?: string;
}

export interface UserUpsertPayload {
  username: string;
  displayName: string;
  companyCode?: string;
  departmentCode?: string;
  officeCode?: string;
  unitCode?: string;
  employeeNo?: string;
  mobile?: string;
  email?: string;
  postName?: string;
  password?: string;
  userSource?: string;
  structuralPosts?: string[];
  businessRoles?: string[];
  roleCodes?: string[];
}

export const smsApi = {
  login(payload: { username: string; password: string }) {
    return request<LoginResult>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  getDingTalkLoginOptions() {
    return request<DingTalkLoginOptions>("/auth/dingtalk/options");
  },
  dingTalkLogin(payload: { authCode: string }) {
    return request<LoginResult>("/auth/dingtalk", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  getCurrentUser() {
    return request<CurrentUser>("/auth/me");
  },
  getWorkbenchSummary() {
    return request<WorkbenchSummary>("/workbench/summary");
  },
  getWorkbenchTodos() {
    return request<WorkbenchTodoItem[]>("/workbench/todos");
  },
  listReports(params?: { onlyMine?: boolean; type?: string; status?: string }) {
    const search = new URLSearchParams();
    if (params?.onlyMine) {
      search.set("onlyMine", "true");
    }
    if (params?.type) {
      search.set("type", params.type);
    }
    if (params?.status) {
      search.set("status", params.status);
    }
    const query = search.toString() ? `?${search.toString()}` : "";
    return request<ReportListItem[]>(`/reports${query}`);
  },
  createReport(payload: CreateReportPayload) {
    return request<{ reportNo: string; status: string; type: string; channel: string; anonymous: boolean }>("/reports", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  getReportDetail(reportNo: string) {
    return request<ReportDetail>(`/reports/${reportNo}`);
  },
  reviewReport(reportNo: string, payload: ReviewReportPayload) {
    return request(`/reports/${reportNo}/review`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  assignReport(reportNo: string, payload: AssignReportPayload) {
    return request(`/reports/${reportNo}/assign-department`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  completeMandatoryReportForm(reportNo: string, payload: MandatoryFormCompletionPayload) {
    return request(`/reports/${reportNo}/mandatory-form`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  internalAssignReport(reportNo: string, payload: InternalAssignPayload) {
    return request(`/reports/${reportNo}/internal-assign`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  internalAssignRectification(taskNo: string, payload: InternalAssignPayload) {
    return request(`/rectifications/${encodeURIComponent(taskNo)}/internal-assign`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  listRectificationAssigneeCandidates(taskNo: string) {
    return request<UserOption[]>(`/rectifications/${encodeURIComponent(taskNo)}/assignee-candidates`);
  },
  listSafetyAuditorCandidates(taskNo: string) {
    return request<UserOption[]>(`/rectifications/${encodeURIComponent(taskNo)}/safety-auditor-candidates`);
  },
  listCompanyStructure() {
    return request<CompanyUnitNode[]>("/company-structure/tree");
  },
  async listOrganizations(): Promise<OrganizationNode[]> {
    const units = await request<CompanyUnitNode[]>("/company-structure/tree");
    const convert = (nodes: CompanyUnitNode[]): OrganizationNode[] =>
      nodes.map((node) => ({
        orgCode: node.unitCode,
        orgName: node.unitName,
        status: node.status,
        unitType: node.unitType,
        children: convert(node.children ?? []),
      }));
    return convert(units);
  },
  listDepartments() {
    return request<CompanyUnitNode[]>("/departments");
  },
  listOffices() {
    return request<CompanyUnitNode[]>("/offices");
  },
  createDepartment(payload: CompanyStructureRequest) {
    return request("/departments", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateDepartment(departmentCode: string, payload: CompanyStructureRequest) {
    return request(`/departments/${encodeURIComponent(departmentCode)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  assignDepartmentLeader(departmentCode: string, username: string) {
    return request(`/departments/${encodeURIComponent(departmentCode)}/leader`, {
      method: "POST",
      body: JSON.stringify({ username }),
    });
  },
  createOffice(payload: OfficeRequest) {
    return request("/offices", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateOffice(officeCode: string, payload: OfficeRequest) {
    return request(`/offices/${encodeURIComponent(officeCode)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  async createOrganization(payload: { orgCode: string; orgName: string; parentOrgCode?: string }) {
    if (payload.parentOrgCode) {
      return this.createOffice({
        unitCode: payload.orgCode,
        unitName: payload.orgName,
        departmentCode: payload.parentOrgCode,
        sortNo: 10,
        syncSource: "MANUAL",
        externalSyncId: "",
      });
    }
    return this.createDepartment({
      unitCode: payload.orgCode,
      unitName: payload.orgName,
      sortNo: 10,
    });
  },
  async updateOrganization(orgCode: string, payload: { orgCode: string; orgName: string; parentOrgCode?: string }) {
    const units = await this.listCompanyStructure();
    const stack = [...units];
    while (stack.length > 0) {
      const current = stack.shift();
      if (!current) {
        continue;
      }
      if (current.unitCode === orgCode) {
        if (current.unitType === "DEPARTMENT") {
          return this.updateDepartment(orgCode, {
            unitCode: payload.orgCode,
            unitName: payload.orgName,
            sortNo: current.sortNo ?? 10,
          });
        }
        return this.updateOffice(orgCode, {
          unitCode: payload.orgCode,
          unitName: payload.orgName,
          departmentCode: payload.parentOrgCode || current.parentUnitCode,
          sortNo: current.sortNo ?? 10,
          syncSource: current.syncSource || "MANUAL",
          externalSyncId: current.externalSyncId || "",
        });
      }
      stack.push(...(current.children ?? []));
    }
    throw new Error(`未找到单位 ${orgCode}`);
  },
  async enableOrganization(orgCode: string) {
    return request(`/company-structure/${encodeURIComponent(orgCode)}/enable`, {
      method: "POST",
    });
  },
  async disableOrganization(orgCode: string) {
    return request(`/company-structure/${encodeURIComponent(orgCode)}/disable`, {
      method: "POST",
    });
  },
  assignOfficeLeader(officeCode: string, username: string) {
    return request(`/offices/${encodeURIComponent(officeCode)}/leader`, {
      method: "POST",
      body: JSON.stringify({ username }),
    });
  },
  assignOfficeToDepartment(officeCode: string, departmentCode: string) {
    return request(`/offices/${encodeURIComponent(officeCode)}/assign-department`, {
      method: "POST",
      body: JSON.stringify({ departmentCode }),
    });
  },
  listUsers(unitCode?: string) {
    const search = unitCode ? `?unitCode=${encodeURIComponent(unitCode)}` : "";
    return request<UserOption[]>(`/users${search}`);
  },
  createUser(payload: UserUpsertPayload) {
    return request("/users", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateUser(username: string, payload: UserUpsertPayload) {
    return request(`/users/${encodeURIComponent(username)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  assignStructuralPosts(username: string, roleCodes: string[]) {
    return request(`/users/${encodeURIComponent(username)}/structural-post`, {
      method: "POST",
      body: JSON.stringify({ roleCodes }),
    });
  },
  assignBusinessRoles(username: string, roleCodes: string[]) {
    return request(`/users/${encodeURIComponent(username)}/business-roles`, {
      method: "POST",
      body: JSON.stringify({ roleCodes }),
    });
  },
  disableUser(username: string) {
    return request(`/users/${encodeURIComponent(username)}/disable`, {
      method: "POST",
    });
  },
  enableUser(username: string) {
    return request(`/users/${encodeURIComponent(username)}/enable`, {
      method: "POST",
    });
  },
  listRoles() {
    return request<RoleSummary[]>("/system-config/roles");
  },
  createRole(payload: { roleCode: string; roleName: string; roleCategory?: string; roleScope: string }) {
    return request("/system-config/roles", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateRole(roleCode: string, payload: { roleCode: string; roleName: string; roleCategory?: string; roleScope: string }) {
    return request(`/system-config/roles/${encodeURIComponent(roleCode)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  disableRole(roleCode: string) {
    return request(`/system-config/roles/${encodeURIComponent(roleCode)}/disable`, {
      method: "POST",
    });
  },
  enableRole(roleCode: string) {
    return request(`/system-config/roles/${encodeURIComponent(roleCode)}/enable`, {
      method: "POST",
    });
  },
  listDictionaryTypes() {
    return request<DictionaryTypeSummary[]>("/system-config/dictionary-types");
  },
  listDictionaryItems(dictType: string) {
    return request<DictionaryItem[]>(`/dictionaries/${encodeURIComponent(dictType)}`);
  },
  createDictionaryType(payload: { dictTypeCode: string; dictTypeName: string }) {
    return request("/dictionaries/types", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateDictionaryType(dictTypeCode: string, payload: { dictTypeCode: string; dictTypeName: string }) {
    return request(`/dictionaries/types/${encodeURIComponent(dictTypeCode)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  disableDictionaryType(dictTypeCode: string) {
    return request(`/dictionaries/types/${encodeURIComponent(dictTypeCode)}/disable`, {
      method: "POST",
    });
  },
  enableDictionaryType(dictTypeCode: string) {
    return request(`/dictionaries/types/${encodeURIComponent(dictTypeCode)}/enable`, {
      method: "POST",
    });
  },
  createDictionaryItem(dictTypeCode: string, payload: { code: string; name: string; value: string; sortNo: number }) {
    return request(`/dictionaries/${encodeURIComponent(dictTypeCode)}/items`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateDictionaryItem(dictTypeCode: string, itemCode: string, payload: { code: string; name: string; value: string; sortNo: number }) {
    return request(`/dictionaries/${encodeURIComponent(dictTypeCode)}/items/${encodeURIComponent(itemCode)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  disableDictionaryItem(dictTypeCode: string, itemCode: string) {
    return request(`/dictionaries/${encodeURIComponent(dictTypeCode)}/items/${encodeURIComponent(itemCode)}/disable`, {
      method: "POST",
    });
  },
  enableDictionaryItem(dictTypeCode: string, itemCode: string) {
    return request(`/dictionaries/${encodeURIComponent(dictTypeCode)}/items/${encodeURIComponent(itemCode)}/enable`, {
      method: "POST",
    });
  },
  listNumberRules() {
    return request<NumberRuleSummary[]>("/system-config/number-rules");
  },
  createNumberRule(payload: {
    ruleCode: string;
    ruleName: string;
    prefixValue: string;
    datePattern: string;
    seqLength: number;
    currentSeq: number;
    resetCycle: string;
  }) {
    return request("/system-config/number-rules", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateNumberRule(
    ruleCode: string,
    payload: { ruleCode: string; ruleName: string; prefixValue: string; datePattern: string; seqLength: number; currentSeq: number; resetCycle: string },
  ) {
    return request(`/system-config/number-rules/${encodeURIComponent(ruleCode)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  disableNumberRule(ruleCode: string) {
    return request(`/system-config/number-rules/${encodeURIComponent(ruleCode)}/disable`, {
      method: "POST",
    });
  },
  enableNumberRule(ruleCode: string) {
    return request(`/system-config/number-rules/${encodeURIComponent(ruleCode)}/enable`, {
      method: "POST",
    });
  },
  listMessageTemplates() {
    return request<MessageTemplateSummary[]>("/system-config/message-templates");
  },
  createMessageTemplate(payload: {
    templateCode: string;
    templateName: string;
    channelCode: string;
    titleTemplate: string;
    contentTemplate: string;
    status: string;
  }) {
    return request("/system-config/message-templates", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateMessageTemplate(
    templateCode: string,
    payload: { templateCode: string; templateName: string; channelCode: string; titleTemplate: string; contentTemplate: string; status: string },
  ) {
    return request(`/system-config/message-templates/${encodeURIComponent(templateCode)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  disableMessageTemplate(templateCode: string) {
    return request(`/system-config/message-templates/${encodeURIComponent(templateCode)}/disable`, {
      method: "POST",
    });
  },
  enableMessageTemplate(templateCode: string) {
    return request(`/system-config/message-templates/${encodeURIComponent(templateCode)}/enable`, {
      method: "POST",
    });
  },
  listAuditEvents() {
    return request<AuditEvent[]>("/audit/events");
  },
  listDingTalkSyncNodes() {
    return request<DingTalkSyncNode[]>("/integrations/dingtalk/sync/nodes");
  },
  syncDingTalkFull() {
    return request("/integrations/dingtalk/sync/full", { method: "POST" });
  },
  bindDingTalkOffice(externalNodeId: string, officeCode: string) {
    return request("/integrations/dingtalk/sync/bind-office", {
      method: "POST",
      body: JSON.stringify({ externalNodeId, officeCode }),
    });
  },
  bindDingTalkUser(externalNodeId: string, username: string) {
    return request("/integrations/dingtalk/sync/bind-user", {
      method: "POST",
      body: JSON.stringify({ externalNodeId, username }),
    });
  },
  listAttachments(businessType: string, businessNo: string) {
    const search = `?businessType=${encodeURIComponent(businessType)}&businessNo=${encodeURIComponent(businessNo)}`;
    return request<AttachmentFileSummary[]>(`/files${search}`);
  },
  uploadAttachment(payload: { businessType: string; businessNo: string; stage?: string; file: File }) {
    const formData = new FormData();
    formData.append("businessType", payload.businessType);
    formData.append("businessNo", payload.businessNo);
    if (payload.stage) {
      formData.append("stage", payload.stage);
    }
    formData.append("file", payload.file);
    return request<AttachmentFileSummary>("/files/upload", {
      method: "POST",
      body: formData,
    });
  },
  discardAttachment(attachmentNo: string) {
    return request<{ attachmentNo: string; status: string }>(`/files/${encodeURIComponent(attachmentNo)}/discard`, {
      method: "POST",
    });
  },
  downloadAttachment(fileKey: string) {
    return downloadFile(`/files/download?fileKey=${encodeURIComponent(fileKey)}`);
  },
  listRectifications() {
    return request<RectificationTaskItem[]>("/rectifications");
  },
  getRectificationDetail(taskNo: string) {
    return request<RectificationTaskDetail>(`/rectifications/${taskNo}`);
  },
  acceptRectification(taskNo: string, payload: AcceptRectificationPayload) {
    return request(`/rectifications/${taskNo}/accept`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  submitRectificationPlan(taskNo: string, payload: RectificationPlanPayload) {
    return request(`/rectifications/${taskNo}/plan`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  approveRectificationPlan(taskNo: string, payload: RectificationApprovalPayload) {
    return request(`/rectifications/${taskNo}/plan-approval`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  approveRectificationSafetyOfficePlan(taskNo: string, payload: RectificationApprovalPayload) {
    return request(`/rectifications/${taskNo}/safety-office-plan-approval`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  submitRectificationResult(taskNo: string, payload: RectificationResultPayload) {
    return request(`/rectifications/${taskNo}/result`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  approveRectificationCompletion(taskNo: string, payload: RectificationApprovalPayload) {
    return request(`/rectifications/${taskNo}/completion-approval`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  judgeRectificationDepartment(taskNo: string, payload: RectificationJudgmentPayload) {
    return request(`/rectifications/${taskNo}/department-judgment`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  approveRectificationSystemOwner(taskNo: string, payload: RectificationApprovalPayload) {
    return request(`/rectifications/${taskNo}/system-owner-approval`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  assignRectificationSafetyAuditor(taskNo: string, payload: RectificationSafetyAuditorAssignmentPayload) {
    return request(`/rectifications/${taskNo}/safety-auditor-assignment`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  verifyRectification(taskNo: string, payload: RectificationVerifyPayload) {
    return request(`/rectifications/${taskNo}/verify`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  approveRectificationOfficeLeaderFinal(taskNo: string, payload: RectificationApprovalPayload) {
    return request(`/rectifications/${taskNo}/office-leader-final-approval`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  approveRectificationSystemOwnerClose(taskNo: string, payload: RectificationApprovalPayload) {
    return request(`/rectifications/${taskNo}/system-owner-close-approval`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  listRectificationIssues() {
    return request<RectificationIssueSummary[]>("/rectifications/issues");
  },
  createRectificationIssue(payload: RectificationIssuePayload) {
    return request<RectificationIssueSummary>("/rectifications/issues", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  startRectificationIssue(issueNo: string, payload: RectificationIssuePayload) {
    return request<RectificationIssueSummary>(`/rectifications/issues/${encodeURIComponent(issueNo)}/rectification`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  listRiskHazards() {
    return request<HazardSourceSummary[]>("/risks/hazards");
  },
  createRiskHazard(payload: HazardUpsertPayload) {
    return request<HazardSourceSummary>("/risks/hazards", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateRiskHazard(hazardNo: string, payload: HazardUpsertPayload) {
    return request<HazardSourceSummary>(`/risks/hazards/${encodeURIComponent(hazardNo)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  disableRiskHazard(hazardNo: string) {
    return request<HazardSourceSummary>(`/risks/hazards/${encodeURIComponent(hazardNo)}/disable`, {
      method: "POST",
    });
  },
  listRisks() {
    return request<RiskSummary[]>("/risks");
  },
  getRiskDetail(riskNo: string) {
    return request<RiskDetail>(`/risks/${encodeURIComponent(riskNo)}`);
  },
  createRisk(payload: RiskCreatePayload) {
    return request<RiskSummary>("/risks", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  createRiskFromReport(reportNo: string, payload: RiskSourcePayload) {
    return request<RiskSummary>(`/risks/from-report/${encodeURIComponent(reportNo)}`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  createRiskFromAuditFinding(findingNo: string, payload: RiskSourcePayload) {
    return request<RiskSummary>(`/risks/from-audit-finding/${encodeURIComponent(findingNo)}`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  submitRiskAssessment(riskNo: string, payload: RiskAssessmentPayload) {
    return request<RiskDetail>(`/risks/${encodeURIComponent(riskNo)}/assessments`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  approveRisk(riskNo: string, payload: RiskApprovalPayload) {
    return request<RiskDetail>(`/risks/${encodeURIComponent(riskNo)}/approve`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  listRiskActions() {
    return request<RiskActionSummary[]>("/risks/actions");
  },
  createRiskAction(riskNo: string, payload: RiskActionCreatePayload) {
    return request<RiskActionSummary>(`/risks/${encodeURIComponent(riskNo)}/actions`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  submitRiskActionResult(actionNo: string, payload: RiskActionResultPayload) {
    return request<RiskActionSummary>(`/risks/actions/${encodeURIComponent(actionNo)}/result`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  verifyRiskAction(actionNo: string, payload: RiskActionVerifyPayload) {
    return request<RiskActionSummary>(`/risks/actions/${encodeURIComponent(actionNo)}/verify`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  listRiskReviews() {
    return request<RiskReviewSummary[]>("/risks/reviews");
  },
  createRiskReview(riskNo: string, payload: RiskReviewPayload) {
    return request<RiskReviewSummary>(`/risks/${encodeURIComponent(riskNo)}/reviews`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  archiveRisk(riskNo: string, payload: RiskArchivePayload) {
    return request<RiskDetail>(`/risks/${encodeURIComponent(riskNo)}/archive`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  listAuditPlans() {
    return request<AuditPlanSummary[]>("/audits/plans");
  },
  createAuditPlan(payload: AuditPlanPayload) {
    return request<AuditPlanSummary>("/audits/plans", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateAuditPlan(planNo: string, payload: AuditPlanPayload) {
    return request<AuditPlanSummary>(`/audits/plans/${encodeURIComponent(planNo)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  releaseAuditPlan(planNo: string, comment?: string) {
    return request<AuditPlanSummary>(`/audits/plans/${encodeURIComponent(planNo)}/release`, {
      method: "POST",
      body: JSON.stringify({ comment: comment ?? "" }),
    });
  },
  closeAuditPlan(planNo: string, comment?: string) {
    return request<AuditPlanSummary>(`/audits/plans/${encodeURIComponent(planNo)}/close`, {
      method: "POST",
      body: JSON.stringify({ comment: comment ?? "" }),
    });
  },
  listAuditTemplates() {
    return request<AuditTemplateSummary[]>("/audits/templates");
  },
  createAuditTemplate(payload: AuditTemplatePayload) {
    return request<AuditTemplateSummary>("/audits/templates", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateAuditTemplate(templateNo: string, payload: AuditTemplatePayload) {
    return request<AuditTemplateSummary>(`/audits/templates/${encodeURIComponent(templateNo)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  copyAuditTemplate(templateNo: string, payload: AuditTemplateCopyPayload) {
    return request<AuditTemplateSummary>(`/audits/templates/${encodeURIComponent(templateNo)}/copy`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  disableAuditTemplate(templateNo: string) {
    return request<AuditTemplateSummary>(`/audits/templates/${encodeURIComponent(templateNo)}/disable`, {
      method: "POST",
    });
  },
  enableAuditTemplate(templateNo: string) {
    return request<AuditTemplateSummary>(`/audits/templates/${encodeURIComponent(templateNo)}/enable`, {
      method: "POST",
    });
  },
  listAuditExecutions() {
    return request<AuditExecutionSummary[]>("/audits/executions");
  },
  getAuditExecutionDetail(executionNo: string) {
    return request<AuditExecutionDetail>(`/audits/executions/${encodeURIComponent(executionNo)}`);
  },
  createAuditExecution(payload: AuditExecutionCreatePayload) {
    return request<AuditExecutionSummary>("/audits/executions", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  startAuditExecution(executionNo: string) {
    return request<AuditExecutionDetail>(`/audits/executions/${encodeURIComponent(executionNo)}/start`, {
      method: "POST",
    });
  },
  updateAuditExecutionItem(executionNo: string, itemNo: string, payload: AuditExecutionItemPayload) {
    return request<AuditExecutionDetail>(`/audits/executions/${encodeURIComponent(executionNo)}/items/${encodeURIComponent(itemNo)}`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  finishAuditExecution(executionNo: string) {
    return request<AuditExecutionDetail>(`/audits/executions/${encodeURIComponent(executionNo)}/finish`, {
      method: "POST",
    });
  },
  createAuditFinding(executionNo: string, payload: AuditFindingCreatePayload) {
    return request<AuditFindingDetail>(`/audits/executions/${encodeURIComponent(executionNo)}/findings`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  listAuditFindings() {
    return request<AuditFindingSummary[]>("/audits/findings");
  },
  getAuditFindingDetail(findingNo: string) {
    return request<AuditFindingDetail>(`/audits/findings/${encodeURIComponent(findingNo)}`);
  },
  launchAuditFindingRectification(findingNo: string, payload: AuditFindingRectificationPayload) {
    return request<AuditFindingDetail>(`/audits/findings/${encodeURIComponent(findingNo)}/rectification`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  recheckAuditFinding(findingNo: string, payload: AuditFindingRecheckPayload) {
    return request<AuditFindingDetail>(`/audits/findings/${encodeURIComponent(findingNo)}/recheck`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  verifyAuditFinding(findingNo: string, payload: AuditFindingVerifyPayload) {
    return request<AuditFindingDetail>(`/audits/findings/${encodeURIComponent(findingNo)}/verify`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  listEvents() {
    return request<EventSummary[]>("/events");
  },
  getEventDetail(eventNo: string) {
    return request<EventDetail>(`/events/${encodeURIComponent(eventNo)}`);
  },
  createEvent(payload: EventCreatePayload) {
    return request<EventSummary>("/events", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  triageEvent(eventNo: string, payload: EventTriagePayload) {
    return request<EventDetail>(`/events/${encodeURIComponent(eventNo)}/triage`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  addEventTeamMember(eventNo: string, payload: EventTeamPayload) {
    return request<EventDetail>(`/events/${encodeURIComponent(eventNo)}/team`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  addEventEvidence(eventNo: string, payload: EventEvidencePayload) {
    return request<EventDetail>(`/events/${encodeURIComponent(eventNo)}/evidence`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  addEventTimeline(eventNo: string, payload: EventTimelinePayload) {
    return request<EventDetail>(`/events/${encodeURIComponent(eventNo)}/timeline`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  addEventCause(eventNo: string, payload: EventCausePayload) {
    return request<EventDetail>(`/events/${encodeURIComponent(eventNo)}/causes`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  submitEventReport(eventNo: string, payload: EventReportPayload) {
    return request<EventDetail>(`/events/${encodeURIComponent(eventNo)}/report`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  approveEventReport(eventNo: string, payload: EventReportApprovalPayload) {
    return request<EventDetail>(`/events/${encodeURIComponent(eventNo)}/report-approval`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  createEventAction(eventNo: string, payload: EventActionPayload) {
    return request<EventDetail>(`/events/${encodeURIComponent(eventNo)}/actions`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  listFeedbacks() {
    return request<FeedbackSummary[]>("/feedbacks");
  },
  createFeedback(payload: FeedbackCreatePayload) {
    return request<FeedbackSummary>("/feedbacks", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  createFeedbackFromEvent(eventNo: string, payload: FeedbackCreatePayload) {
    return request<FeedbackSummary>(`/feedbacks/from-event/${encodeURIComponent(eventNo)}`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateFeedback(feedbackNo: string, payload: FeedbackUpdatePayload) {
    return request<FeedbackSummary>(`/feedbacks/${encodeURIComponent(feedbackNo)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  submitFeedbackReview(feedbackNo: string, payload: FeedbackSubmitReviewPayload) {
    return request<FeedbackSummary>(`/feedbacks/${encodeURIComponent(feedbackNo)}/submit-review`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  reviewFeedback(feedbackNo: string, payload: FeedbackReviewPayload) {
    return request<FeedbackSummary>(`/feedbacks/${encodeURIComponent(feedbackNo)}/review`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  publishFeedback(feedbackNo: string, payload: FeedbackPublishPayload) {
    return request<FeedbackSummary>(`/feedbacks/${encodeURIComponent(feedbackNo)}/publish`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  archiveFeedback(feedbackNo: string, payload: FeedbackArchivePayload) {
    return request<FeedbackSummary>(`/feedbacks/${encodeURIComponent(feedbackNo)}/archive`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};

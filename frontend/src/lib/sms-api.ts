import type {
  AcceptRectificationPayload,
  AttachmentFileSummary,
  ApiResponse,
  AuditEvent,
  AssignReportPayload,
  CreateReportPayload,
  CurrentUser,
  DictionaryItem,
  DictionaryTypeSummary,
  DingTalkLoginOptions,
  LoginResult,
  InternalAssignPayload,
  MessageTemplateSummary,
  NumberRuleSummary,
  OrganizationNode,
  RectificationApprovalPayload,
  RectificationPlanPayload,
  RectificationResultPayload,
  RectificationTaskDetail,
  RectificationTaskItem,
  RectificationVerifyPayload,
  ReportDetail,
  ReportListItem,
  RoleSummary,
  ReviewReportPayload,
  UserOption,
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
  listReports() {
    return request<ReportListItem[]>("/reports");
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
  internalAssignReport(reportNo: string, payload: InternalAssignPayload) {
    return request(`/reports/${reportNo}/internal-assign`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  listOrganizations() {
    return request<OrganizationNode[]>("/organizations/tree");
  },
  createOrganization(payload: { orgCode: string; orgName: string; parentOrgCode?: string }) {
    return request("/organizations", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateOrganization(orgCode: string, payload: { orgCode: string; orgName: string; parentOrgCode?: string }) {
    return request(`/organizations/${encodeURIComponent(orgCode)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  disableOrganization(orgCode: string) {
    return request(`/organizations/${encodeURIComponent(orgCode)}/disable`, {
      method: "POST",
    });
  },
  enableOrganization(orgCode: string) {
    return request(`/organizations/${encodeURIComponent(orgCode)}/enable`, {
      method: "POST",
    });
  },
  listUsers(orgCode?: string) {
    const search = orgCode ? `?orgCode=${encodeURIComponent(orgCode)}` : "";
    return request<UserOption[]>(`/users${search}`);
  },
  createUser(payload: {
    username: string;
    displayName: string;
    orgCode: string;
    employeeNo?: string;
    mobile?: string;
    email?: string;
    postName?: string;
    password?: string;
    roleCodes: string[];
  }) {
    return request("/users", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateUser(
    username: string,
    payload: { username: string; displayName: string; orgCode: string; employeeNo?: string; mobile?: string; email?: string; postName?: string; password?: string; roleCodes: string[] },
  ) {
    return request(`/users/${encodeURIComponent(username)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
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
  createRole(payload: { roleCode: string; roleName: string; roleScope: string }) {
    return request("/system-config/roles", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateRole(roleCode: string, payload: { roleCode: string; roleName: string; roleScope: string }) {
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
  listAttachments(businessType: string, businessNo: string) {
    const search = `?businessType=${encodeURIComponent(businessType)}&businessNo=${encodeURIComponent(businessNo)}`;
    return request<AttachmentFileSummary[]>(`/files${search}`);
  },
  uploadAttachment(payload: { businessType: string; businessNo: string; file: File }) {
    const formData = new FormData();
    formData.append("businessType", payload.businessType);
    formData.append("businessNo", payload.businessNo);
    formData.append("file", payload.file);
    return request<AttachmentFileSummary>("/files/upload", {
      method: "POST",
      body: formData,
    });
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
  verifyRectification(taskNo: string, payload: RectificationVerifyPayload) {
    return request(`/rectifications/${taskNo}/verify`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};

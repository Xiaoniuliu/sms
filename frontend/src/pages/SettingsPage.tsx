import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Ban, CheckCircle2, FileDigit, FileText, FolderTree, LayoutList, MessageSquareText, Pencil, Plus, RefreshCw, Search, ShieldCheck, Users, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Sheet, SheetBody, SheetCloseButton, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
  SmsActionDrawer,
  SmsDataTable,
  SmsDetailSection,
  SmsFieldGrid,
  SmsFilterBar,
  SmsSelect,
  SmsStatusTag,
  SmsTableToolbar,
  SmsTextArea,
  SmsTextInput,
  type SmsFilterField,
  type SmsStatusTone,
  type SmsTableColumn,
} from "@/components/sms";
import { WorkNotice, WorkSection, WorkSectionIntro } from "@/components/sms/work-surface";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { smsApi } from "@/lib/sms-api";
import type {
  AuditEvent,
  DictionaryItem,
  DictionaryTypeSummary,
  MessageTemplateSummary,
  NumberRuleSummary,
  OrganizationNode,
  RoleSummary,
  UserOption,
} from "@/lib/sms-types";

type SettingsView =
  | "organizations"
  | "users"
  | "roles"
  | "dictionaries"
  | "number-rules"
  | "operation-logs"
  | "message-templates";

interface SettingsPageProps {
  view: SettingsView;
  permissions: Set<SmsPermission>;
}

interface PageDefinition {
  title: string;
  description: string;
  accent: string;
  statusLabel: string;
  icon: LucideIcon;
}

type DrawerEntity =
  | "organization-form"
  | "organization-status"
  | "user-form"
  | "user-status"
  | "role-form"
  | "role-status"
  | "dict-type-form"
  | "dict-type-status"
  | "dict-item-form"
  | "dict-item-status"
  | "number-rule-form"
  | "number-rule-status"
  | "message-template-form"
  | "message-template-status";

type DrawerMode = "create" | "edit" | "enable" | "disable";

type DrawerState =
  | { open: false }
  | {
      open: true;
      entity: DrawerEntity;
      mode: DrawerMode;
      title: string;
      description: string;
    };

interface FlatOrganizationRow {
  orgCode: string;
  orgName: string;
  parentOrgCode: string;
  level: number;
  status?: string;
}

type AuditEventRow = AuditEvent & {
  id: string;
};

type MessageTemplateRow = MessageTemplateSummary & {
  id: string;
};

const pageDefinitions: Record<SettingsView, PageDefinition> = {
  organizations: {
    title: "组织机构",
    description: "维护分公司部门、公司处室、下级组织和各层级负责人归属，为报告流转、部门接收和责任划分提供统一基础。",
    accent: "基础数据",
    statusLabel: "组织结构已接真实数据",
    icon: FolderTree,
  },
  users: {
    title: "用户管理",
    description: "维护登录账号、组织归属、员工工号、岗位和授权角色，明确谁能登录、看到什么、处理什么。",
    accent: "基础数据",
    statusLabel: "账号、角色、组织已联动",
    icon: Users,
  },
  roles: {
    title: "角色权限",
    description: "维护一期角色定义，明确信息管理员、系统接口人、处室负责人、安全侧角色、整改责任人和报告提交人的职责边界。",
    accent: "基础数据",
    statusLabel: "角色权限已接真实数据",
    icon: ShieldCheck,
  },
  dictionaries: {
    title: "字典配置",
    description: "维护报告类型、状态口径和枚举项，用于页面展示、按钮判断和基础配置同步。",
    accent: "基础数据",
    statusLabel: "字典类型与字典项已接真实数据",
    icon: LayoutList,
  },
  "number-rules": {
    title: "编号规则",
    description: "维护报告号、整改任务号等编号生成规则，确保一期全链路单号规则一致。",
    accent: "基础数据",
    statusLabel: "编号规则已接真实数据",
    icon: FileDigit,
  },
  "operation-logs": {
    title: "操作日志",
    description: "查看系统关键操作和业务流转留痕，辅助页面巡检、问题定位和 MySQL 联调核查。",
    accent: "系统管理",
    statusLabel: "审计留痕已接真实数据",
    icon: FileText,
  },
  "message-templates": {
    title: "消息模板",
    description: "维护通知标题、正文和通道配置，为后续站内信、短信或邮件接入预留统一模板基础。",
    accent: "系统管理",
    statusLabel: "消息模板已接真实数据",
    icon: MessageSquareText,
  },
};

const ROLE_LABELS: Record<string, string> = {
  SAFETY_ADMIN: "信息管理员",
  DEPARTMENT_CONTACT: "系统接口人",
  DEPARTMENT_MANAGER: "系统负责人",
  RECTIFICATION_OWNER: "普通责任人",
  REPORTER: "报告提交人",
  SAFETY_OFFICE_LEADER: "安全处室负责人",
  SAFETY_SYSTEM_CONTACT: "安全系统接口人",
  SAFETY_AUDITOR: "安全审计员",
  SYSTEM_ADMIN: "系统管理员",
  SYSTEM_CONFIG_VIEW: "系统配置查看",
};

const ROLE_DESCRIPTIONS: Record<string, string> = {
  SAFETY_ADMIN: "负责报告初审、启动转办模块和分派责任部门。",
  DEPARTMENT_CONTACT: "负责本系统责任判断、整改接收和内部分发。",
  DEPARTMENT_MANAGER: "负责系统责任审批和整改关闭审批。",
  RECTIFICATION_OWNER: "负责整改计划、整改实施和整改结果提交。",
  REPORTER: "负责报告填报、查看本人报告和个人待办。",
  SAFETY_OFFICE_LEADER: "负责安全处室层面的整改计划审批。",
  SAFETY_SYSTEM_CONTACT: "负责安全侧分发并指派安全审计员。",
  SAFETY_AUDITOR: "负责专业再认证和整改证据复核。",
  SYSTEM_ADMIN: "负责基础数据、系统配置和账号维护。",
  SYSTEM_CONFIG_VIEW: "拥有系统配置只读能力，便于查阅基础配置。",
};

const DICTIONARY_TYPE_NAMES: Record<string, string> = {
  "Report Type": "报告类型",
  "Report Status": "报告状态",
  "Report Channel": "报告渠道",
  "Rectification Status": "整改状态",
};

const RESET_CYCLE_LABELS: Record<string, string> = {
  MONTH: "按月重置",
  YEAR: "按年重置",
  NONE: "不重置",
};

const CHANNEL_LABELS: Record<string, string> = {
  INTERNAL: "站内通知",
  SMS: "短信",
  EMAIL: "邮件",
};

const ROLE_SCOPE_LABELS: Record<string, string> = {
  GLOBAL: "全局角色",
  ORG: "组织角色",
};

const AUDIT_RESULT_LABELS: Record<string, string> = {
  SUCCESS: "成功",
  FAILED: "失败",
  PENDING: "待处理",
};

const AUDIT_EVENT_LABELS: Record<string, string> = {
  LOGIN_SUCCESS: "登录成功",
  LOGIN_FAILED: "登录失败",
  REPORT_CREATED: "新建报告",
  REPORT_REVIEWED: "报告初审",
  REPORT_ASSIGNED: "分派责任处室",
  REPORT_INTERNAL_ASSIGNED: "部门内部流转",
  RECTIFICATION_ACCEPTED: "部门接收任务",
  RECTIFICATION_PLAN_SUBMITTED: "提交整改计划",
  RECTIFICATION_PLAN_APPROVED: "审批整改计划",
  RECTIFICATION_RESULT_SUBMITTED: "提交整改结果",
  RECTIFICATION_COMPLETION_APPROVED: "完工审批通过",
  RECTIFICATION_VERIFIED: "安全侧处理",
  FILE_UPLOADED: "上传附件",
};

const BUSINESS_TYPE_LABELS: Record<string, string> = {
  REPORT: "安全报告",
  RECTIFICATION: "整改任务",
  SYSTEM_CONFIG: "系统配置",
  ATTACHMENT: "附件管理",
};

function flattenOrganizations(nodes: OrganizationNode[], parentOrgCode = "", level = 0): FlatOrganizationRow[] {
  return nodes.flatMap((node) => [
    { orgCode: node.orgCode, orgName: node.orgName, parentOrgCode, level, status: node.status },
    ...flattenOrganizations(node.children, node.orgCode, level + 1),
  ]);
}

function countLeafOrganizations(rows: FlatOrganizationRow[]) {
  return rows.filter((row) => !rows.some((candidate) => candidate.parentOrgCode === row.orgCode)).length;
}

function getRoleLabel(roleCode: string) {
  return ROLE_LABELS[roleCode] ?? roleCode;
}

function getRoleDescription(roleCode: string) {
  return ROLE_DESCRIPTIONS[roleCode] ?? "用于控制当前账号可见菜单、可点按钮和可执行动作。";
}

function formatRoleList(roleCodes?: string[]) {
  const values = (roleCodes ?? []).map((roleCode) => getRoleLabel(roleCode));
  return values.length > 0 ? values.join("、") : "未配置角色";
}

function getDictionaryTypeName(dictTypeName: string) {
  return DICTIONARY_TYPE_NAMES[dictTypeName] ?? dictTypeName;
}

function getResetCycleLabel(resetCycle: string) {
  return RESET_CYCLE_LABELS[resetCycle] ?? resetCycle;
}

function getChannelLabel(channelCode: string) {
  return CHANNEL_LABELS[channelCode] ?? channelCode;
}

function getRoleScopeLabel(scope: string) {
  return ROLE_SCOPE_LABELS[scope] ?? scope;
}

function getAuditEventLabel(eventType: string) {
  return AUDIT_EVENT_LABELS[eventType] ?? "系统事件";
}

function getBusinessTypeLabel(businessType?: string | null) {
  if (!businessType) {
    return "系统级";
  }
  return BUSINESS_TYPE_LABELS[businessType] ?? businessType;
}

function getStatusLabel(status?: string) {
  if (!status) {
    return "未设置";
  }
  if (status === "A") return "启用";
  if (status === "I") return "停用";
  if (status === "SUCCESS") return "成功";
  if (status === "FAILED") return "失败";
  if (status === "PENDING") return "待处理";
  if (AUDIT_RESULT_LABELS[status]) return AUDIT_RESULT_LABELS[status];
  return status;
}

function getStatusVariant(status?: string): "default" | "success" | "warning" | "danger" | "outline" {
  if (status === "A" || status === "SUCCESS") return "success";
  if (status === "I" || status === "FAILED") return "danger";
  if (status === "PENDING") return "warning";
  return "outline";
}

function getStatusTone(status?: string): SmsStatusTone {
  const variant = getStatusVariant(status);
  if (variant === "success") return "success";
  if (variant === "danger") return "danger";
  if (variant === "warning") return "warning";
  return "default";
}

function isInactiveStatus(status?: string) {
  return status === "I" || status === "FAILED";
}

function displayValue(value?: string | number | null) {
  if (value === undefined || value === null || value === "") {
    return "未填写";
  }
  return String(value);
}

function formatDateTime(value?: string | null) {
  if (!value) {
    return "未记录";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function SummaryCard({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-slate-50/70 p-5">
      <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{label}</p>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">{value}</p>
      <p className="mt-2 text-sm leading-6 text-slate-500">{note}</p>
    </div>
  );
}

function SectionCard({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50/60 p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {description ? <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p> : null}
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function FormField({ label, required, hint, children }: { label: string; required?: boolean; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <label className="text-sm font-medium text-slate-800">
          {label}
          {required ? " *" : ""}
        </label>
        {hint ? <span className="text-xs text-slate-400">{hint}</span> : null}
      </div>
      {children}
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1 rounded-2xl border border-slate-200 bg-white px-4 py-3">
      <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{label}</p>
      <p className="text-sm font-medium text-slate-800">{value}</p>
    </div>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-10 text-center">
      <p className="text-sm font-medium text-slate-700">{title}</p>
      <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
    </div>
  );
}

function getConfirmLabel(mode: DrawerMode) {
  if (mode === "create") return "确认新增";
  if (mode === "edit") return "确认保存";
  if (mode === "enable") return "确认启用";
  return "确认停用";
}

export function SettingsPage({ view, permissions }: SettingsPageProps) {
  const definition = pageDefinitions[view];
  const Icon = definition.icon;
  const canEditCurrentView =
    (view === "organizations" && permissions.has(SMS_PERMISSIONS.orgEdit)) ||
    (view === "users" && permissions.has(SMS_PERMISSIONS.userEdit)) ||
    (view === "roles" && permissions.has(SMS_PERMISSIONS.roleEdit)) ||
    (view === "dictionaries" && permissions.has(SMS_PERMISSIONS.dictEdit)) ||
    (view === "number-rules" && permissions.has(SMS_PERMISSIONS.numberRuleEdit)) ||
    (view === "message-templates" && permissions.has(SMS_PERMISSIONS.messageTemplateEdit));
  const isSystemTableView = view === "operation-logs" || view === "message-templates";

  const [organizations, setOrganizations] = useState<OrganizationNode[]>([]);
  const [selectedOrgCode, setSelectedOrgCode] = useState("");

  const [users, setUsers] = useState<UserOption[]>([]);
  const [selectedUsername, setSelectedUsername] = useState("");
  const [selectedUserOrgCode, setSelectedUserOrgCode] = useState("");
  const [userKeyword, setUserKeyword] = useState("");

  const [roles, setRoles] = useState<RoleSummary[]>([]);
  const [selectedRoleCode, setSelectedRoleCode] = useState("");

  const [dictionaryTypes, setDictionaryTypes] = useState<DictionaryTypeSummary[]>([]);
  const [selectedDictTypeCode, setSelectedDictTypeCode] = useState("");
  const [dictionaryItems, setDictionaryItems] = useState<DictionaryItem[]>([]);
  const [selectedDictItemCode, setSelectedDictItemCode] = useState("");

  const [numberRules, setNumberRules] = useState<NumberRuleSummary[]>([]);
  const [selectedRuleCode, setSelectedRuleCode] = useState("");

  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [auditKeyword, setAuditKeyword] = useState("");

  const [messageTemplates, setMessageTemplates] = useState<MessageTemplateSummary[]>([]);
  const [selectedTemplateCode, setSelectedTemplateCode] = useState("");
  const [templateDetailOpen, setTemplateDetailOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [drawerState, setDrawerState] = useState<DrawerState>({ open: false });
  const [actionError, setActionError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [organizationForm, setOrganizationForm] = useState({ orgCode: "", orgName: "", parentOrgCode: "" });
  const [organizationTarget, setOrganizationTarget] = useState<FlatOrganizationRow | null>(null);

  const [userForm, setUserForm] = useState({
    username: "",
    displayName: "",
    orgCode: "",
    employeeNo: "",
    mobile: "",
    email: "",
    postName: "",
    password: "",
    roleCodes: [] as string[],
  });
  const [userTarget, setUserTarget] = useState<UserOption | null>(null);

  const [roleForm, setRoleForm] = useState({ roleCode: "", roleName: "", roleScope: "ORG" });
  const [roleTarget, setRoleTarget] = useState<RoleSummary | null>(null);

  const [dictTypeForm, setDictTypeForm] = useState({ dictTypeCode: "", dictTypeName: "" });
  const [dictTypeTarget, setDictTypeTarget] = useState<DictionaryTypeSummary | null>(null);

  const [dictItemForm, setDictItemForm] = useState({ code: "", name: "", value: "", sortNo: 10 });
  const [dictItemTarget, setDictItemTarget] = useState<DictionaryItem | null>(null);

  const [numberRuleForm, setNumberRuleForm] = useState({
    ruleCode: "",
    ruleName: "",
    prefixValue: "SR",
    datePattern: "yyyyMM",
    seqLength: 4,
    currentSeq: 0,
    resetCycle: "MONTH",
  });
  const [numberRuleTarget, setNumberRuleTarget] = useState<NumberRuleSummary | null>(null);

  const [messageTemplateForm, setMessageTemplateForm] = useState({
    templateCode: "",
    templateName: "",
    channelCode: "INTERNAL",
    titleTemplate: "【安全管理系统】${businessNo}",
    contentTemplate: "请关注业务单号 ${businessNo} 的处理进展。",
    status: "A",
  });
  const [messageTemplateTarget, setMessageTemplateTarget] = useState<MessageTemplateSummary | null>(null);

  const orgRows = useMemo(() => flattenOrganizations(organizations), [organizations]);
  const selectedOrg = useMemo(
    () => orgRows.find((item) => item.orgCode === selectedOrgCode) ?? orgRows[0] ?? null,
    [orgRows, selectedOrgCode],
  );
  const selectedUser = useMemo(() => {
    const filtered = users.filter((item) => {
      const matchesOrg = !selectedUserOrgCode || item.orgCode === selectedUserOrgCode;
      const keyword = userKeyword.trim().toLowerCase();
      const matchesKeyword =
        !keyword ||
        [
          item.displayName,
          item.username,
          item.orgName ?? "",
          item.employeeNo ?? "",
          item.mobile ?? "",
          item.email ?? "",
          item.postName ?? "",
          ...(item.roles ?? []),
        ]
          .join(" ")
          .toLowerCase()
          .includes(keyword);
      return matchesOrg && matchesKeyword;
    });
    return filtered.find((item) => item.username === selectedUsername) ?? filtered[0] ?? null;
  }, [selectedUserOrgCode, selectedUsername, userKeyword, users]);
  const filteredUsers = useMemo(() => {
    return users.filter((item) => {
      const matchesOrg = !selectedUserOrgCode || item.orgCode === selectedUserOrgCode;
      const keyword = userKeyword.trim().toLowerCase();
      const matchesKeyword =
        !keyword ||
        [
          item.displayName,
          item.username,
          item.orgName ?? "",
          item.employeeNo ?? "",
          item.mobile ?? "",
          item.email ?? "",
          item.postName ?? "",
          ...(item.roles ?? []),
        ]
          .join(" ")
          .toLowerCase()
          .includes(keyword);
      return matchesOrg && matchesKeyword;
    });
  }, [selectedUserOrgCode, userKeyword, users]);
  const selectedRole = useMemo(
    () => roles.find((item) => item.roleCode === selectedRoleCode) ?? roles[0] ?? null,
    [roles, selectedRoleCode],
  );
  const selectedDictType = useMemo(
    () => dictionaryTypes.find((item) => item.dictTypeCode === selectedDictTypeCode) ?? dictionaryTypes[0] ?? null,
    [dictionaryTypes, selectedDictTypeCode],
  );
  const selectedDictItem = useMemo(
    () => dictionaryItems.find((item) => item.code === selectedDictItemCode) ?? dictionaryItems[0] ?? null,
    [dictionaryItems, selectedDictItemCode],
  );
  const selectedNumberRule = useMemo(
    () => numberRules.find((item) => item.ruleCode === selectedRuleCode) ?? numberRules[0] ?? null,
    [numberRules, selectedRuleCode],
  );
  const filteredAuditEvents = useMemo(() => {
    const keyword = auditKeyword.trim().toLowerCase();
    return auditEvents.filter((item) => {
      if (!keyword) {
        return true;
      }
      return [
        item.eventType,
        item.businessType ?? "",
        item.businessNo ?? "",
        item.operatorName ?? "",
        item.details ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword);
    });
  }, [auditEvents, auditKeyword]);
  const auditEventRows = useMemo<AuditEventRow[]>(
    () => filteredAuditEvents.map((item, index) => ({ ...item, id: `${item.createdAt}-${item.eventType}-${index}` })),
    [filteredAuditEvents],
  );
  const selectedTemplate = useMemo(
    () => messageTemplates.find((item) => item.templateCode === selectedTemplateCode) ?? messageTemplates[0] ?? null,
    [messageTemplates, selectedTemplateCode],
  );
  const messageTemplateRows = useMemo<MessageTemplateRow[]>(
    () => messageTemplates.map((item) => ({ ...item, id: item.templateCode })),
    [messageTemplates],
  );

  async function loadOrganizations() {
    const data = await smsApi.listOrganizations();
    const rows = flattenOrganizations(data);
    setOrganizations(data);
    setSelectedOrgCode((current) => (rows.some((item) => item.orgCode === current) ? current : rows[0]?.orgCode ?? ""));
  }

  async function loadUsers() {
    const [orgTree, userList, roleList] = await Promise.all([smsApi.listOrganizations(), smsApi.listUsers(), smsApi.listRoles()]);
    const rows = flattenOrganizations(orgTree);
    setOrganizations(orgTree);
    setUsers(userList);
    setRoles(roleList);
    setSelectedUsername((current) => (userList.some((item) => item.username === current) ? current : userList[0]?.username ?? ""));
    setSelectedUserOrgCode((current) => (current && rows.some((item) => item.orgCode === current) ? current : current));
  }

  async function loadRoles() {
    const data = await smsApi.listRoles();
    setRoles(data);
    setSelectedRoleCode((current) => (data.some((item) => item.roleCode === current) ? current : data[0]?.roleCode ?? ""));
  }

  async function loadDictionaries() {
    const types = await smsApi.listDictionaryTypes();
    const nextTypeCode = types.some((item) => item.dictTypeCode === selectedDictTypeCode) ? selectedDictTypeCode : types[0]?.dictTypeCode ?? "";
    setDictionaryTypes(types);
    setSelectedDictTypeCode(nextTypeCode);
    if (!nextTypeCode) {
      setDictionaryItems([]);
      setSelectedDictItemCode("");
      return;
    }
    if (nextTypeCode !== selectedDictTypeCode || dictionaryItems.length === 0) {
      setDictionaryItems([]);
      setSelectedDictItemCode("");
    }
  }

  async function loadNumberRules() {
    const data = await smsApi.listNumberRules();
    setNumberRules(data);
    setSelectedRuleCode((current) => (data.some((item) => item.ruleCode === current) ? current : data[0]?.ruleCode ?? ""));
  }

  async function loadAuditEvents() {
    setAuditEvents(await smsApi.listAuditEvents());
  }

  async function loadMessageTemplates() {
    const data = await smsApi.listMessageTemplates();
    setMessageTemplates(data);
    setSelectedTemplateCode((current) => (data.some((item) => item.templateCode === current) ? current : data[0]?.templateCode ?? ""));
  }

  async function loadCurrentView() {
    setLoading(true);
    setError("");
    try {
      if (view === "organizations") await loadOrganizations();
      if (view === "users") await loadUsers();
      if (view === "roles") await loadRoles();
      if (view === "dictionaries") await loadDictionaries();
      if (view === "number-rules") await loadNumberRules();
      if (view === "operation-logs") await loadAuditEvents();
      if (view === "message-templates") await loadMessageTemplates();
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "页面数据加载失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadCurrentView();
  }, [view]);

  useEffect(() => {
    if (view !== "dictionaries" || !selectedDictTypeCode) {
      return;
    }

    let cancelled = false;
    smsApi
      .listDictionaryItems(selectedDictTypeCode)
      .then((items) => {
        if (cancelled) {
          return;
        }
        setDictionaryItems(items);
        setSelectedDictItemCode((current) => (items.some((item) => item.code === current) ? current : items[0]?.code ?? ""));
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "字典项加载失败");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedDictTypeCode, view]);

  function closeDrawer() {
    setDrawerState({ open: false });
    setActionError("");
    setSubmitting(false);
  }

  function openRootOrganizationForm() {
    setOrganizationTarget(null);
    setOrganizationForm({ orgCode: "", orgName: "", parentOrgCode: "" });
    setDrawerState({
      open: true,
      entity: "organization-form",
      mode: "create",
      title: "新增顶级部门",
      description: "用于新增分公司部门或公司一级部门。顶级部门不需要选择上级部门。",
    });
  }

  function openChildOrganizationForm() {
    if (!selectedOrg) {
      return;
    }
    setOrganizationTarget(selectedOrg);
    setOrganizationForm({ orgCode: "", orgName: "", parentOrgCode: selectedOrg.orgCode });
    setDrawerState({
      open: true,
      entity: "organization-form",
      mode: "create",
      title: "新增下级处室",
      description: `将在当前选中部门“${selectedOrg.orgName}”下新增处室、班组或下级组织。`,
    });
  }

  function openEditOrganizationForm() {
    if (!selectedOrg) {
      return;
    }
    setOrganizationTarget(selectedOrg);
    setOrganizationForm({
      orgCode: selectedOrg.orgCode,
      orgName: selectedOrg.orgName,
      parentOrgCode: selectedOrg.parentOrgCode,
    });
    setDrawerState({
      open: true,
      entity: "organization-form",
      mode: "edit",
      title: "编辑部门",
      description: "可修改部门名称、部门编码或上级部门。若清空上级部门，则该部门成为顶级部门。",
    });
  }

  function openOrganizationStatus(mode: "enable" | "disable") {
    if (!selectedOrg) {
      return;
    }
    setOrganizationTarget(selectedOrg);
    setDrawerState({
      open: true,
      entity: "organization-status",
      mode,
      title: mode === "enable" ? "启用部门" : "停用部门",
      description: mode === "enable" ? "启用后该部门可重新参与报告流转和用户归属。" : "停用后该部门不会参与新的流转和人员选择。",
    });
  }

  function openUserForm(mode: "create" | "edit", target?: UserOption | null) {
    const current = target ?? null;
    setUserTarget(current);
    setUserForm({
      username: current?.username ?? "",
      displayName: current?.displayName ?? "",
      orgCode: current?.orgCode ?? selectedUserOrgCode ?? selectedOrg?.orgCode ?? orgRows[0]?.orgCode ?? "",
      employeeNo: current?.employeeNo ?? "",
      mobile: current?.mobile ?? "",
      email: current?.email ?? "",
      postName: current?.postName ?? "",
      password: "",
      roleCodes: current?.roles ?? [],
    });
    setDrawerState({
      open: true,
      entity: "user-form",
      mode,
      title: mode === "create" ? "新增用户" : "编辑用户",
      description: "用户管理里同时维护登录账号、组织归属、工号和角色授权。一个账号可以授多个角色。",
    });
  }

  function openUserStatus(mode: "enable" | "disable", target: UserOption) {
    setUserTarget(target);
    setDrawerState({
      open: true,
      entity: "user-status",
      mode,
      title: mode === "enable" ? "启用用户" : "停用用户",
      description: mode === "enable" ? "启用后该账号可以继续登录系统。" : "停用后该账号将无法继续登录和处理业务。",
    });
  }

  function openRoleForm(mode: "create" | "edit", target?: RoleSummary | null) {
    const current = target ?? null;
    setRoleTarget(current);
    setRoleForm({
      roleCode: current?.roleCode ?? "",
      roleName: current?.roleName ?? "",
      roleScope: current?.roleScope ?? "ORG",
    });
    setDrawerState({
      open: true,
      entity: "role-form",
      mode,
      title: mode === "create" ? "新增角色" : "编辑角色",
      description: "角色用于定义菜单可见范围和页面动作权限。当前一期建议优先维护现有标准角色。",
    });
  }

  function openRoleStatus(mode: "enable" | "disable", target: RoleSummary) {
    setRoleTarget(target);
    setDrawerState({
      open: true,
      entity: "role-status",
      mode,
      title: mode === "enable" ? "启用角色" : "停用角色",
      description: mode === "enable" ? "启用后该角色可继续分配给用户。" : "停用后该角色将不建议继续授权给用户。",
    });
  }

  function openDictTypeForm(mode: "create" | "edit", target?: DictionaryTypeSummary | null) {
    const current = target ?? null;
    setDictTypeTarget(current);
    setDictTypeForm({
      dictTypeCode: current?.dictTypeCode ?? "",
      dictTypeName: current?.dictTypeName ?? "",
    });
    setDrawerState({
      open: true,
      entity: "dict-type-form",
      mode,
      title: mode === "create" ? "新增字典类型" : "编辑字典类型",
      description: "字典类型用于归类同一组业务枚举，例如报告类型、报告状态、整改状态。",
    });
  }

  function openDictTypeStatus(mode: "enable" | "disable", target: DictionaryTypeSummary) {
    setDictTypeTarget(target);
    setDrawerState({
      open: true,
      entity: "dict-type-status",
      mode,
      title: mode === "enable" ? "启用字典类型" : "停用字典类型",
      description: mode === "enable" ? "启用后该字典类型会重新参与业务展示。" : "停用后不会继续用于新页面配置。",
    });
  }

  function openDictItemForm(mode: "create" | "edit", target?: DictionaryItem | null) {
    const current = target ?? null;
    setDictItemTarget(current);
    setDictItemForm({
      code: current?.code ?? "",
      name: current?.name ?? "",
      value: current?.value ?? "",
      sortNo: 10,
    });
    setDrawerState({
      open: true,
      entity: "dict-item-form",
      mode,
      title: mode === "create" ? "新增字典项" : "编辑字典项",
      description: "字典项用于页面下拉、状态展示和流程口径翻译。建议保持名称中文、值稳定。",
    });
  }

  function openDictItemStatus(mode: "enable" | "disable", target: DictionaryItem) {
    setDictItemTarget(target);
    setDrawerState({
      open: true,
      entity: "dict-item-status",
      mode,
      title: mode === "enable" ? "启用字典项" : "停用字典项",
      description: mode === "enable" ? "启用后该字典项会重新出现在业务配置中。" : "停用后不会继续用于新的业务录入。",
    });
  }

  function openNumberRuleForm(mode: "create" | "edit", target?: NumberRuleSummary | null) {
    const current = target ?? null;
    setNumberRuleTarget(current);
    setNumberRuleForm({
      ruleCode: current?.ruleCode ?? "",
      ruleName: current?.ruleName ?? "",
      prefixValue: current?.prefixValue ?? "SR",
      datePattern: current?.datePattern ?? "yyyyMM",
      seqLength: current?.seqLength ?? 4,
      currentSeq: current?.currentSeq ?? 0,
      resetCycle: current?.resetCycle ?? "MONTH",
    });
    setDrawerState({
      open: true,
      entity: "number-rule-form",
      mode,
      title: mode === "create" ? "新增编号规则" : "编辑编号规则",
      description: "编号规则决定报告号、整改任务号等业务单号如何生成。",
    });
  }

  function openNumberRuleStatus(mode: "enable" | "disable", target: NumberRuleSummary) {
    setNumberRuleTarget(target);
    setDrawerState({
      open: true,
      entity: "number-rule-status",
      mode,
      title: mode === "enable" ? "启用编号规则" : "停用编号规则",
      description: mode === "enable" ? "启用后该规则可继续生成业务单号。" : "停用后该规则不再参与新的单号生成。",
    });
  }

  function openMessageTemplateForm(mode: "create" | "edit", target?: MessageTemplateSummary | null) {
    const current = target ?? null;
    setMessageTemplateTarget(current);
    setMessageTemplateForm({
      templateCode: current?.templateCode ?? "",
      templateName: current?.templateName ?? "",
      channelCode: current?.channelCode ?? "INTERNAL",
      titleTemplate: current?.titleTemplate ?? "【安全管理系统】${businessNo}",
      contentTemplate: current?.contentTemplate ?? "请关注业务单号 ${businessNo} 的处理进展。",
      status: current?.status ?? "A",
    });
    setDrawerState({
      open: true,
      entity: "message-template-form",
      mode,
      title: mode === "create" ? "新增消息模板" : "编辑消息模板",
      description: "模板用于统一通知标题、正文和消息通道，当前一期以站内模板为主。",
    });
  }

  function openMessageTemplateStatus(mode: "enable" | "disable", target: MessageTemplateSummary) {
    setMessageTemplateTarget(target);
    setDrawerState({
      open: true,
      entity: "message-template-status",
      mode,
      title: mode === "enable" ? "启用消息模板" : "停用消息模板",
      description: mode === "enable" ? "启用后该模板可继续用于消息发送。" : "停用后该模板不会继续用于新的消息发送。",
    });
  }

  function toggleRoleCode(roleCode: string) {
    setUserForm((current) => ({
      ...current,
      roleCodes: current.roleCodes.includes(roleCode) ? current.roleCodes.filter((item) => item !== roleCode) : [...current.roleCodes, roleCode],
    }));
  }

  async function handleDrawerConfirm() {
    if (!drawerState.open) {
      return;
    }

    setSubmitting(true);
    setActionError("");

    try {
      switch (drawerState.entity) {
        case "organization-form": {
          const payload = {
            orgCode: organizationForm.orgCode.trim(),
            orgName: organizationForm.orgName.trim(),
            parentOrgCode: organizationForm.parentOrgCode.trim() || undefined,
          };
          if (!payload.orgCode || !payload.orgName) {
            throw new Error("请完整填写部门编码和部门名称。");
          }
          if (drawerState.mode === "create") {
            await smsApi.createOrganization(payload);
          } else {
            await smsApi.updateOrganization(organizationTarget?.orgCode ?? payload.orgCode, payload);
          }
          setSelectedOrgCode(payload.orgCode);
          await loadOrganizations();
          closeDrawer();
          return;
        }
        case "organization-status": {
          if (!organizationTarget) {
            throw new Error("未选择需要处理的部门。");
          }
          if (drawerState.mode === "enable") {
            await smsApi.enableOrganization(organizationTarget.orgCode);
          } else {
            await smsApi.disableOrganization(organizationTarget.orgCode);
          }
          await loadOrganizations();
          closeDrawer();
          return;
        }
        case "user-form": {
          const payload = {
            username: userForm.username.trim(),
            displayName: userForm.displayName.trim(),
            orgCode: userForm.orgCode.trim(),
            employeeNo: userForm.employeeNo.trim() || undefined,
            mobile: userForm.mobile.trim() || undefined,
            email: userForm.email.trim() || undefined,
            postName: userForm.postName.trim() || undefined,
            password: userForm.password.trim() || undefined,
            roleCodes: [...new Set(userForm.roleCodes)],
          };
          if (!payload.username || !payload.displayName || !payload.orgCode) {
            throw new Error("请完整填写用户名、姓名和组织归属。");
          }
          if (drawerState.mode === "create" && !payload.password) {
            throw new Error("创建本地用户必须设置初始密码。");
          }
          if (payload.roleCodes.length === 0) {
            throw new Error("请至少为用户授权一个角色。");
          }
          if (drawerState.mode === "create") {
            await smsApi.createUser(payload);
          } else {
            await smsApi.updateUser(userTarget?.username ?? payload.username, payload);
          }
          setSelectedUsername(payload.username);
          await loadUsers();
          closeDrawer();
          return;
        }
        case "user-status": {
          if (!userTarget) {
            throw new Error("未选择需要处理的用户。");
          }
          if (drawerState.mode === "enable") {
            await smsApi.enableUser(userTarget.username);
          } else {
            await smsApi.disableUser(userTarget.username);
          }
          await loadUsers();
          closeDrawer();
          return;
        }
        case "role-form": {
          const payload = {
            roleCode: roleForm.roleCode.trim(),
            roleName: roleForm.roleName.trim(),
            roleScope: roleForm.roleScope,
          };
          if (!payload.roleCode || !payload.roleName) {
            throw new Error("请完整填写角色编码和角色名称。");
          }
          if (drawerState.mode === "create") {
            await smsApi.createRole(payload);
          } else {
            await smsApi.updateRole(roleTarget?.roleCode ?? payload.roleCode, payload);
          }
          setSelectedRoleCode(payload.roleCode);
          await loadRoles();
          closeDrawer();
          return;
        }
        case "role-status": {
          if (!roleTarget) {
            throw new Error("未选择需要处理的角色。");
          }
          if (drawerState.mode === "enable") {
            await smsApi.enableRole(roleTarget.roleCode);
          } else {
            await smsApi.disableRole(roleTarget.roleCode);
          }
          await loadRoles();
          closeDrawer();
          return;
        }
        case "dict-type-form": {
          const payload = {
            dictTypeCode: dictTypeForm.dictTypeCode.trim(),
            dictTypeName: dictTypeForm.dictTypeName.trim(),
          };
          if (!payload.dictTypeCode || !payload.dictTypeName) {
            throw new Error("请完整填写字典类型编码和字典类型名称。");
          }
          if (drawerState.mode === "create") {
            await smsApi.createDictionaryType(payload);
          } else {
            await smsApi.updateDictionaryType(dictTypeTarget?.dictTypeCode ?? payload.dictTypeCode, payload);
          }
          setSelectedDictTypeCode(payload.dictTypeCode);
          await loadDictionaries();
          closeDrawer();
          return;
        }
        case "dict-type-status": {
          if (!dictTypeTarget) {
            throw new Error("未选择需要处理的字典类型。");
          }
          if (drawerState.mode === "enable") {
            await smsApi.enableDictionaryType(dictTypeTarget.dictTypeCode);
          } else {
            await smsApi.disableDictionaryType(dictTypeTarget.dictTypeCode);
          }
          await loadDictionaries();
          closeDrawer();
          return;
        }
        case "dict-item-form": {
          if (!selectedDictTypeCode) {
            throw new Error("请先选择一个字典类型。");
          }
          const payload = {
            code: dictItemForm.code.trim(),
            name: dictItemForm.name.trim(),
            value: dictItemForm.value.trim(),
            sortNo: Number(dictItemForm.sortNo) || 10,
          };
          if (!payload.code || !payload.name || !payload.value) {
            throw new Error("请完整填写字典项编码、名称和值。");
          }
          if (drawerState.mode === "create") {
            await smsApi.createDictionaryItem(selectedDictTypeCode, payload);
          } else {
            await smsApi.updateDictionaryItem(selectedDictTypeCode, dictItemTarget?.code ?? payload.code, payload);
          }
          setSelectedDictItemCode(payload.code);
          await loadDictionaries();
          closeDrawer();
          return;
        }
        case "dict-item-status": {
          if (!selectedDictTypeCode || !dictItemTarget) {
            throw new Error("未选择需要处理的字典项。");
          }
          if (drawerState.mode === "enable") {
            await smsApi.enableDictionaryItem(selectedDictTypeCode, dictItemTarget.code);
          } else {
            await smsApi.disableDictionaryItem(selectedDictTypeCode, dictItemTarget.code);
          }
          await loadDictionaries();
          closeDrawer();
          return;
        }
        case "number-rule-form": {
          const payload = {
            ruleCode: numberRuleForm.ruleCode.trim(),
            ruleName: numberRuleForm.ruleName.trim(),
            prefixValue: numberRuleForm.prefixValue.trim(),
            datePattern: numberRuleForm.datePattern.trim(),
            seqLength: Number(numberRuleForm.seqLength) || 4,
            currentSeq: Number(numberRuleForm.currentSeq) || 0,
            resetCycle: numberRuleForm.resetCycle,
          };
          if (!payload.ruleCode || !payload.ruleName || !payload.prefixValue || !payload.datePattern) {
            throw new Error("请完整填写编号规则编码、名称、前缀和日期格式。");
          }
          if (drawerState.mode === "create") {
            await smsApi.createNumberRule(payload);
          } else {
            await smsApi.updateNumberRule(numberRuleTarget?.ruleCode ?? payload.ruleCode, payload);
          }
          setSelectedRuleCode(payload.ruleCode);
          await loadNumberRules();
          closeDrawer();
          return;
        }
        case "number-rule-status": {
          if (!numberRuleTarget) {
            throw new Error("未选择需要处理的编号规则。");
          }
          if (drawerState.mode === "enable") {
            await smsApi.enableNumberRule(numberRuleTarget.ruleCode);
          } else {
            await smsApi.disableNumberRule(numberRuleTarget.ruleCode);
          }
          await loadNumberRules();
          closeDrawer();
          return;
        }
        case "message-template-form": {
          const payload = {
            templateCode: messageTemplateForm.templateCode.trim(),
            templateName: messageTemplateForm.templateName.trim(),
            channelCode: messageTemplateForm.channelCode,
            titleTemplate: messageTemplateForm.titleTemplate.trim(),
            contentTemplate: messageTemplateForm.contentTemplate.trim(),
            status: messageTemplateForm.status,
          };
          if (!payload.templateCode || !payload.templateName || !payload.titleTemplate || !payload.contentTemplate) {
            throw new Error("请完整填写模板编码、模板名称、标题模板和正文模板。");
          }
          if (drawerState.mode === "create") {
            await smsApi.createMessageTemplate(payload);
          } else {
            await smsApi.updateMessageTemplate(messageTemplateTarget?.templateCode ?? payload.templateCode, payload);
          }
          setSelectedTemplateCode(payload.templateCode);
          await loadMessageTemplates();
          closeDrawer();
          return;
        }
        case "message-template-status": {
          if (!messageTemplateTarget) {
            throw new Error("未选择需要处理的消息模板。");
          }
          if (drawerState.mode === "enable") {
            await smsApi.enableMessageTemplate(messageTemplateTarget.templateCode);
          } else {
            await smsApi.disableMessageTemplate(messageTemplateTarget.templateCode);
          }
          await loadMessageTemplates();
          closeDrawer();
          return;
        }
      }
    } catch (submitError) {
      setActionError(submitError instanceof Error ? submitError.message : "保存失败");
      setSubmitting(false);
    }
  }

  function renderOrganizationsView() {
    const parentName = selectedOrg?.parentOrgCode ? orgRows.find((item) => item.orgCode === selectedOrg.parentOrgCode)?.orgName ?? "未识别" : "顶级部门";
    const childCount = selectedOrg ? orgRows.filter((item) => item.parentOrgCode === selectedOrg.orgCode).length : 0;

    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          <SummaryCard label="顶级部门" value={String(organizations.length)} note="分公司部门或公司一级部门从这里开始建。" />
          <SummaryCard label="组织节点" value={String(orgRows.length)} note="已经纳入流转和人员归属使用的组织总数。" />
          <SummaryCard label="末级处室" value={String(countLeafOrganizations(orgRows))} note="当前没有下级组织的最末级处室或班组。" />
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(340px,1fr)]">
          <Card className="rounded-[2rem] border-slate-200/80">
            <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle>组织树</CardTitle>
                <CardDescription>左侧用于维护分公司部门、公司处室和下级组织。可直接新增顶级部门，也可在选中部门下新增下级处室。</CardDescription>
              </div>
              {canEditCurrentView ? (
                <div className="flex flex-wrap gap-3">
                  <Button data-testid="organization-create-root" onClick={openRootOrganizationForm}>
                    <Plus className="size-4" />
                    新增顶级部门
                  </Button>
                  <Button data-testid="organization-create-child" variant="outline" onClick={openChildOrganizationForm} disabled={!selectedOrg}>
                    <Plus className="size-4" />
                    新增下级处室
                  </Button>
                </div>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-4">
              <SectionCard title="结构说明" description="建议按“分公司部门 / 公司一级部门 -> 处室 -> 班组”的层级维护。部门领导不是单独的组织节点，而是通过用户角色授权体现。">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                    <p className="text-sm font-medium text-slate-900">如何新增大的部门</p>
                    <p className="mt-2 text-sm leading-6 text-slate-500">点击“新增顶级部门”，并将上级部门留空，即可新增分公司部门或公司一级部门。</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                    <p className="text-sm font-medium text-slate-900">如何新增处室或班组</p>
                    <p className="mt-2 text-sm leading-6 text-slate-500">先选中上级部门，再点击“新增下级处室”，系统会自动带出上级部门编码。</p>
                  </div>
                </div>
              </SectionCard>

              {orgRows.length === 0 ? (
                <EmptyState title="还没有组织数据" description="当前没有可展示的组织结构。你可以先新增顶级部门，再补充下级处室和用户归属。" />
              ) : (
                <div className="space-y-3">
                  {orgRows.map((row) => (
                    <button
                      key={row.orgCode}
                      type="button"
                      onClick={() => setSelectedOrgCode(row.orgCode)}
                      className={`w-full rounded-3xl border px-5 py-4 text-left transition ${
                        selectedOrg?.orgCode === row.orgCode ? "border-slate-900 bg-slate-900 text-white shadow-lg shadow-slate-900/10" : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                      style={{ paddingLeft: `${row.level * 20 + 20}px` }}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className={`text-sm font-semibold ${selectedOrg?.orgCode === row.orgCode ? "text-white" : "text-slate-900"}`}>{row.orgName}</p>
                          <p className={`mt-1 text-xs ${selectedOrg?.orgCode === row.orgCode ? "text-slate-200" : "text-slate-500"}`}>
                            {row.level === 0 ? "顶级部门" : `第 ${row.level + 1} 层组织`} · 编码 {row.orgCode}
                          </p>
                        </div>
                        <Badge variant={selectedOrg?.orgCode === row.orgCode ? "outline" : getStatusVariant(row.status)} className={selectedOrg?.orgCode === row.orgCode ? "border-white/50 text-white" : ""}>
                          {getStatusLabel(row.status)}
                        </Badge>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-[2rem] border-slate-200/80">
            <CardHeader>
              <CardTitle>当前部门详情</CardTitle>
              <CardDescription>报告流转、责任归属和用户授权都会以这里的部门结构为准。</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectedOrg ? (
                <>
                  <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50/70 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs uppercase tracking-[0.16em] text-slate-400">部门名称</p>
                        <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">{selectedOrg.orgName}</p>
                        <p className="mt-2 text-sm text-slate-500">部门编码：{selectedOrg.orgCode}</p>
                      </div>
                      <Badge variant={getStatusVariant(selectedOrg.status)}>{getStatusLabel(selectedOrg.status)}</Badge>
                    </div>
                  </div>

                  <div className="grid gap-3">
                    <DetailItem label="上级部门" value={parentName} />
                    <DetailItem label="当前层级" value={selectedOrg.level === 0 ? "顶级部门" : `第 ${selectedOrg.level + 1} 层`} />
                    <DetailItem label="直属下级数量" value={`${childCount} 个`} />
                    <DetailItem label="当前建议" value="部门层级只维护组织结构；部门领导、接收人、负责人等由用户角色授权体现。" />
                  </div>

                  {canEditCurrentView ? (
                    <SectionCard title="部门操作" description="建议先建组织，再去用户管理里为部门授权负责人、接收人和普通员工。">
                      <div className="flex flex-wrap gap-3">
                        <Button variant="outline" onClick={openEditOrganizationForm}>
                          <Pencil className="size-4" />
                          编辑部门
                        </Button>
                        {isInactiveStatus(selectedOrg.status) ? (
                          <Button variant="outline" onClick={() => openOrganizationStatus("enable")}>
                            <CheckCircle2 className="size-4" />
                            启用部门
                          </Button>
                        ) : (
                          <Button variant="outline" onClick={() => openOrganizationStatus("disable")}>
                            <Ban className="size-4" />
                            停用部门
                          </Button>
                        )}
                      </div>
                    </SectionCard>
                  ) : null}
                </>
              ) : (
                <EmptyState title="请选择一个部门" description="左侧选中部门后，这里会显示部门详情和可执行操作。" />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  function renderUsersView() {
    const enabledUsers = users.filter((item) => item.status !== "I").length;
    const managerUsers = users.filter((item) => (item.roles ?? []).includes("DEPARTMENT_MANAGER")).length;

    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          <SummaryCard label="账号总数" value={String(users.length)} note="一期登录账号、组织归属和角色授权统一在这里维护。" />
          <SummaryCard label="启用账号" value={String(enabledUsers)} note="当前可正常登录和处理业务的账号数。" />
          <SummaryCard label="系统负责人" value={String(managerUsers)} note="参与系统责任审批和整改关闭审批。" />
        </div>

        <div className="grid gap-4 xl:grid-cols-2">
          <SectionCard title="登录与身份设计说明" description="现在系统的登录和权限是按“账号 + 组织归属 + 角色授权”三层来表达的。">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <p className="text-sm font-medium text-slate-900">账号解决“谁在登录”</p>
                <p className="mt-2 text-sm leading-6 text-slate-500">用户名、姓名、工号、手机号和邮箱都属于账号信息。</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <p className="text-sm font-medium text-slate-900">组织归属解决“挂在哪个部门”</p>
                <p className="mt-2 text-sm leading-6 text-slate-500">用户属于哪个分公司部门、处室或班组，由组织归属决定。</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <p className="text-sm font-medium text-slate-900">角色授权解决“能做什么”</p>
                <p className="mt-2 text-sm leading-6 text-slate-500">菜单可见范围、按钮权限、审批动作都由角色控制。</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <p className="text-sm font-medium text-slate-900">领导身份怎么表达</p>
                <p className="mt-2 text-sm leading-6 text-slate-500">分公司领导、处室领导不是单独建组织节点，而是同一账号通过组织归属 + 领导角色来表达。</p>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="授权建议" description="一期建议先围绕安全信息报告流程配置账号。">
            <div className="space-y-3">
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <p className="text-sm font-medium text-slate-900">报告提交人</p>
                <p className="mt-2 text-sm leading-6 text-slate-500">用于发起自愿报告、强制报告或查看个人报告、个人待办。</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <p className="text-sm font-medium text-slate-900">系统接口人 / 处室负责人 / 普通责任人</p>
                <p className="mt-2 text-sm leading-6 text-slate-500">同一部门里可以按业务需要分配不同角色，也可以同一个账号同时兼任多个角色。</p>
              </div>
            </div>
          </SectionCard>
        </div>

        <Card className="rounded-[2rem] border-slate-200/80">
          <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <CardTitle>用户列表</CardTitle>
              <CardDescription>支持按组织和关键字筛选，并可直接查看组织归属、工号和角色授权。</CardDescription>
            </div>
            <div className="flex flex-wrap gap-3">
              <div className="min-w-[220px]">
                <select className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm" value={selectedUserOrgCode} onChange={(event) => setSelectedUserOrgCode(event.target.value)}>
                  <option value="">全部组织</option>
                  {orgRows.map((row) => (
                    <option key={row.orgCode} value={row.orgCode}>
                      {`${"　".repeat(row.level)}${row.orgName}`}
                    </option>
                  ))}
                </select>
              </div>
              <div className="relative min-w-[260px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input value={userKeyword} onChange={(event) => setUserKeyword(event.target.value)} placeholder="搜索姓名、用户名、工号、手机号或角色" className="pl-9" aria-label="搜索用户" />
              </div>
              {canEditCurrentView ? (
                <Button data-testid="user-create" onClick={() => openUserForm("create")}>
                  <Plus className="size-4" />
                  新增用户
                </Button>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(360px,1fr)]">
            <div className="space-y-4">
              {filteredUsers.length === 0 ? (
                <EmptyState title="没有匹配的用户" description="当前筛选条件下没有找到用户，可以尝试放宽组织或关键字条件。" />
              ) : (
                filteredUsers.map((item) => (
                  <button
                    key={item.username}
                    type="button"
                    onClick={() => setSelectedUsername(item.username)}
                    className={`w-full rounded-3xl border px-5 py-4 text-left transition ${
                      selectedUser?.username === item.username ? "border-slate-900 bg-slate-900 text-white shadow-lg shadow-slate-900/10" : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className={`text-base font-semibold ${selectedUser?.username === item.username ? "text-white" : "text-slate-900"}`}>{item.displayName}</p>
                        <p className={`mt-1 text-sm ${selectedUser?.username === item.username ? "text-slate-200" : "text-slate-500"}`}>
                          {item.orgName ?? item.orgCode} · {displayValue(item.postName)}
                        </p>
                      </div>
                      <Badge variant={selectedUser?.username === item.username ? "outline" : getStatusVariant(item.status)} className={selectedUser?.username === item.username ? "border-white/50 text-white" : ""}>
                        {getStatusLabel(item.status)}
                      </Badge>
                    </div>
                    <div className={`mt-3 text-sm ${selectedUser?.username === item.username ? "text-slate-200" : "text-slate-600"}`}>
                      角色授权：{formatRoleList(item.roles)}
                    </div>
                  </button>
                ))
              )}
            </div>

            <Card className="rounded-[2rem] border-slate-200/80">
              <CardHeader>
                <CardTitle>用户详情</CardTitle>
                <CardDescription>这里展示账号、组织归属、工号和角色授权。领导类身份同样在这里通过角色体现。</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {selectedUser ? (
                  <>
                    <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50/70 p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs uppercase tracking-[0.16em] text-slate-400">用户姓名</p>
                          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">{selectedUser.displayName}</p>
                          <p className="mt-2 text-sm text-slate-500">用户名：{selectedUser.username}</p>
                        </div>
                        <Badge variant={getStatusVariant(selectedUser.status)}>{getStatusLabel(selectedUser.status)}</Badge>
                      </div>
                    </div>

                    <div className="grid gap-3">
                      <DetailItem label="组织归属" value={displayValue(selectedUser.orgName ?? selectedUser.orgCode)} />
                      <DetailItem label="工号" value={displayValue(selectedUser.employeeNo)} />
                      <DetailItem label="岗位" value={displayValue(selectedUser.postName)} />
                      <DetailItem label="手机号" value={displayValue(selectedUser.mobile)} />
                      <DetailItem label="邮箱" value={displayValue(selectedUser.email)} />
                      <DetailItem label="角色授权" value={formatRoleList(selectedUser.roles)} />
                    </div>

                    {canEditCurrentView ? (
                      <SectionCard title="用户操作" description="账号停用后不能登录；角色授权会直接影响首页菜单、按钮权限和流程流转。">
                        <div className="flex flex-wrap gap-3">
                          <Button variant="outline" onClick={() => openUserForm("edit", selectedUser)}>
                            <Pencil className="size-4" />
                            编辑用户
                          </Button>
                          {isInactiveStatus(selectedUser.status) ? (
                            <Button variant="outline" onClick={() => openUserStatus("enable", selectedUser)}>
                              <CheckCircle2 className="size-4" />
                              启用用户
                            </Button>
                          ) : (
                            <Button variant="outline" onClick={() => openUserStatus("disable", selectedUser)}>
                              <Ban className="size-4" />
                              停用用户
                            </Button>
                          )}
                        </div>
                      </SectionCard>
                    ) : null}
                  </>
                ) : (
                  <EmptyState title="请选择一个用户" description="左侧选中用户后，这里会展示账号详情、组织归属和角色授权。" />
                )}
              </CardContent>
            </Card>
          </CardContent>
        </Card>
      </div>
    );
  }

  function renderRolesView() {
    const enabledRoles = roles.filter((item) => !isInactiveStatus(item.status)).length;
    const totalPermissions = roles.reduce((total, item) => total + item.permissionCount, 0);

    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          <SummaryCard label="角色总数" value={String(roles.length)} note="一期主流程涉及的角色建议以标准角色为主，不建议随意拆散。" />
          <SummaryCard label="启用角色" value={String(enabledRoles)} note="当前可以继续授权给用户的角色数量。" />
          <SummaryCard label="权限点总数" value={String(totalPermissions)} note="角色已绑定的权限点总量，菜单和按钮权限会据此生效。" />
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(360px,1fr)]">
          <Card className="rounded-[2rem] border-slate-200/80">
            <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle>角色列表</CardTitle>
                <CardDescription>建议优先维护标准角色名称和作用范围，不要把流程角色拆得过细导致理解成本过高。</CardDescription>
              </div>
              {canEditCurrentView ? (
                <Button data-testid="role-create" onClick={() => openRoleForm("create")}>
                  <Plus className="size-4" />
                  新增角色
                </Button>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-4">
              {roles.length === 0 ? (
                <EmptyState title="没有角色数据" description="当前没有加载到角色信息，请先检查后端初始化数据。" />
              ) : (
                roles.map((item) => (
                  <button
                    key={item.roleCode}
                    type="button"
                    onClick={() => setSelectedRoleCode(item.roleCode)}
                    className={`w-full rounded-3xl border px-5 py-4 text-left transition ${
                      selectedRole?.roleCode === item.roleCode ? "border-slate-900 bg-slate-900 text-white shadow-lg shadow-slate-900/10" : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className={`text-base font-semibold ${selectedRole?.roleCode === item.roleCode ? "text-white" : "text-slate-900"}`}>{item.roleName}</p>
                        <p className={`mt-1 text-sm ${selectedRole?.roleCode === item.roleCode ? "text-slate-200" : "text-slate-500"}`}>
                          {getRoleLabel(item.roleCode)} · {getRoleScopeLabel(item.roleScope)}
                        </p>
                      </div>
                      <Badge variant={selectedRole?.roleCode === item.roleCode ? "outline" : getStatusVariant(item.status)} className={selectedRole?.roleCode === item.roleCode ? "border-white/50 text-white" : ""}>
                        {getStatusLabel(item.status)}
                      </Badge>
                    </div>
                  </button>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="rounded-[2rem] border-slate-200/80">
            <CardHeader>
              <CardTitle>角色详情</CardTitle>
              <CardDescription>这里更适合看角色职责和作用范围，而不是直接看底层权限编码。</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectedRole ? (
                <>
                  <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50/70 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs uppercase tracking-[0.16em] text-slate-400">角色名称</p>
                        <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">{selectedRole.roleName}</p>
                        <p className="mt-2 text-sm text-slate-500">角色编码：{selectedRole.roleCode}</p>
                      </div>
                      <Badge variant={getStatusVariant(selectedRole.status)}>{getStatusLabel(selectedRole.status)}</Badge>
                    </div>
                  </div>

                  <div className="grid gap-3">
                    <DetailItem label="中文职责" value={getRoleDescription(selectedRole.roleCode)} />
                    <DetailItem label="作用范围" value={getRoleScopeLabel(selectedRole.roleScope)} />
                    <DetailItem label="已授权用户数" value={`${selectedRole.userCount} 人`} />
                    <DetailItem label="权限点数量" value={`${selectedRole.permissionCount} 个`} />
                  </div>

                  {canEditCurrentView ? (
                    <SectionCard title="角色操作" description="角色一旦停用，建议同步检查已经绑定该角色的用户是否需要替换为其他角色。">
                      <div className="flex flex-wrap gap-3">
                        <Button variant="outline" onClick={() => openRoleForm("edit", selectedRole)}>
                          <Pencil className="size-4" />
                          编辑角色
                        </Button>
                        {isInactiveStatus(selectedRole.status) ? (
                          <Button variant="outline" onClick={() => openRoleStatus("enable", selectedRole)}>
                            <CheckCircle2 className="size-4" />
                            启用角色
                          </Button>
                        ) : (
                          <Button variant="outline" onClick={() => openRoleStatus("disable", selectedRole)}>
                            <Ban className="size-4" />
                            停用角色
                          </Button>
                        )}
                      </div>
                    </SectionCard>
                  ) : null}
                </>
              ) : (
                <EmptyState title="请选择一个角色" description="左侧选中角色后，这里会展示职责说明、作用范围和基本统计。" />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  function renderDictionariesView() {
    const enabledTypes = dictionaryTypes.filter((item) => !isInactiveStatus(item.status)).length;
    const enabledItems = dictionaryItems.filter((item) => !isInactiveStatus(item.status)).length;

    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          <SummaryCard label="字典类型" value={String(dictionaryTypes.length)} note="用于归类报告类型、报告状态、整改状态等基础口径。" />
          <SummaryCard label="启用类型" value={String(enabledTypes)} note="当前仍在业务页面中实际使用的字典类型数量。" />
          <SummaryCard label="当前类型字典项" value={String(dictionaryItems.length)} note={`当前选中字典类型下，启用字典项 ${enabledItems} 个。`} />
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(320px,0.9fr)_minmax(0,1.2fr)_minmax(360px,1fr)]">
          <Card className="rounded-[2rem] border-slate-200/80">
            <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle>字典类型</CardTitle>
                <CardDescription>先维护字典类型，再维护每个类型下的字典项。</CardDescription>
              </div>
              {canEditCurrentView ? (
                <Button data-testid="dict-type-create" onClick={() => openDictTypeForm("create")}>
                  <Plus className="size-4" />
                  新增类型
                </Button>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-4">
              {dictionaryTypes.length === 0 ? (
                <EmptyState title="没有字典类型" description="当前还没有加载到字典类型，请先初始化基础字典数据。" />
              ) : (
                dictionaryTypes.map((item) => (
                  <button
                    key={item.dictTypeCode}
                    type="button"
                    onClick={() => setSelectedDictTypeCode(item.dictTypeCode)}
                    className={`w-full rounded-3xl border px-5 py-4 text-left transition ${
                      selectedDictType?.dictTypeCode === item.dictTypeCode ? "border-slate-900 bg-slate-900 text-white shadow-lg shadow-slate-900/10" : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className={`text-base font-semibold ${selectedDictType?.dictTypeCode === item.dictTypeCode ? "text-white" : "text-slate-900"}`}>{getDictionaryTypeName(item.dictTypeName)}</p>
                        <p className={`mt-1 text-sm ${selectedDictType?.dictTypeCode === item.dictTypeCode ? "text-slate-200" : "text-slate-500"}`}>
                          类型编码：{item.dictTypeCode}
                        </p>
                      </div>
                      <Badge variant={selectedDictType?.dictTypeCode === item.dictTypeCode ? "outline" : getStatusVariant(item.status)} className={selectedDictType?.dictTypeCode === item.dictTypeCode ? "border-white/50 text-white" : ""}>
                        {getStatusLabel(item.status)}
                      </Badge>
                    </div>
                  </button>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="rounded-[2rem] border-slate-200/80">
            <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle>字典项</CardTitle>
                <CardDescription>{selectedDictType ? `当前查看：${getDictionaryTypeName(selectedDictType.dictTypeName)}` : "请先选择一个字典类型"}</CardDescription>
              </div>
              {canEditCurrentView ? (
                <Button data-testid="dict-item-create" onClick={() => openDictItemForm("create")} disabled={!selectedDictType}>
                  <Plus className="size-4" />
                  新增字典项
                </Button>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-4">
              {!selectedDictType ? (
                <EmptyState title="请先选择字典类型" description="左侧选中字典类型后，这里才会显示对应的字典项。" />
              ) : dictionaryItems.length === 0 ? (
                <EmptyState title="当前类型没有字典项" description="可以先新增字典项，再用于页面下拉、状态展示和流程口径映射。" />
              ) : (
                dictionaryItems.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setSelectedDictItemCode(item.code)}
                    className={`w-full rounded-3xl border px-5 py-4 text-left transition ${
                      selectedDictItem?.code === item.code ? "border-slate-900 bg-slate-900 text-white shadow-lg shadow-slate-900/10" : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className={`text-base font-semibold ${selectedDictItem?.code === item.code ? "text-white" : "text-slate-900"}`}>{item.name}</p>
                        <p className={`mt-1 text-sm ${selectedDictItem?.code === item.code ? "text-slate-200" : "text-slate-500"}`}>
                          值：{item.value}
                        </p>
                      </div>
                      <Badge variant={selectedDictItem?.code === item.code ? "outline" : getStatusVariant(item.status)} className={selectedDictItem?.code === item.code ? "border-white/50 text-white" : ""}>
                        {getStatusLabel(item.status)}
                      </Badge>
                    </div>
                  </button>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="rounded-[2rem] border-slate-200/80">
            <CardHeader>
              <CardTitle>当前配置详情</CardTitle>
              <CardDescription>这里会根据当前选中的字典类型和字典项，展示可执行操作。</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectedDictType ? (
                <>
                  <SectionCard title="字典类型操作" description="字典类型尽量稳定，变更后要同步关注页面展示口径是否一致。">
                    <div className="grid gap-3">
                      <DetailItem label="类型名称" value={getDictionaryTypeName(selectedDictType.dictTypeName)} />
                      <DetailItem label="类型编码" value={selectedDictType.dictTypeCode} />
                      <DetailItem label="字典项数量" value={`${selectedDictType.itemCount} 个`} />
                    </div>
                    {canEditCurrentView ? (
                      <div className="flex flex-wrap gap-3">
                        <Button variant="outline" onClick={() => openDictTypeForm("edit", selectedDictType)}>
                          <Pencil className="size-4" />
                          编辑类型
                        </Button>
                        {isInactiveStatus(selectedDictType.status) ? (
                          <Button variant="outline" onClick={() => openDictTypeStatus("enable", selectedDictType)}>
                            <CheckCircle2 className="size-4" />
                            启用类型
                          </Button>
                        ) : (
                          <Button variant="outline" onClick={() => openDictTypeStatus("disable", selectedDictType)}>
                            <Ban className="size-4" />
                            停用类型
                          </Button>
                        )}
                      </div>
                    ) : null}
                  </SectionCard>

                  {selectedDictItem ? (
                    <SectionCard title="字典项操作" description="字典项名称建议使用中文，值尽量保持稳定，避免影响历史数据映射。">
                      <div className="grid gap-3">
                        <DetailItem label="字典项名称" value={selectedDictItem.name} />
                        <DetailItem label="字典项编码" value={selectedDictItem.code} />
                        <DetailItem label="字典项值" value={selectedDictItem.value} />
                      </div>
                      {canEditCurrentView ? (
                        <div className="flex flex-wrap gap-3">
                          <Button variant="outline" onClick={() => openDictItemForm("edit", selectedDictItem)}>
                            <Pencil className="size-4" />
                            编辑字典项
                          </Button>
                          {isInactiveStatus(selectedDictItem.status) ? (
                            <Button variant="outline" onClick={() => openDictItemStatus("enable", selectedDictItem)}>
                              <CheckCircle2 className="size-4" />
                              启用字典项
                            </Button>
                          ) : (
                            <Button variant="outline" onClick={() => openDictItemStatus("disable", selectedDictItem)}>
                              <Ban className="size-4" />
                              停用字典项
                            </Button>
                          )}
                        </div>
                      ) : null}
                    </SectionCard>
                  ) : (
                    <EmptyState title="请选择一个字典项" description="左侧选中字典项后，这里会显示字典项详情和可执行操作。" />
                  )}
                </>
              ) : (
                <EmptyState title="请先选择字典类型" description="当前没有可展示的字典类型详情。" />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  function renderNumberRulesView() {
    const enabledRules = numberRules.filter((item) => !isInactiveStatus(item.status)).length;
    const maxSeq = numberRules.reduce((maxValue, item) => Math.max(maxValue, item.currentSeq), 0);

    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          <SummaryCard label="规则总数" value={String(numberRules.length)} note="用于生成报告号、整改任务号和其他业务单号。" />
          <SummaryCard label="启用规则" value={String(enabledRules)} note="当前仍参与单号生成的规则数量。" />
          <SummaryCard label="最大流水号" value={String(maxSeq)} note="当前所有规则里已使用的最大流水号，用于观察是否需要重置。" />
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(360px,1fr)]">
          <Card className="rounded-[2rem] border-slate-200/80">
            <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle>编号规则</CardTitle>
                <CardDescription>编号规则建议保持简单稳定，一期核心是报告号和整改任务号。</CardDescription>
              </div>
              {canEditCurrentView ? (
                <Button data-testid="number-rule-create" onClick={() => openNumberRuleForm("create")}>
                  <Plus className="size-4" />
                  新增规则
                </Button>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-4">
              {numberRules.length === 0 ? (
                <EmptyState title="没有编号规则" description="当前没有加载到编号规则，请先初始化基础数据。" />
              ) : (
                numberRules.map((item) => (
                  <button
                    key={item.ruleCode}
                    type="button"
                    onClick={() => setSelectedRuleCode(item.ruleCode)}
                    className={`w-full rounded-3xl border px-5 py-4 text-left transition ${
                      selectedNumberRule?.ruleCode === item.ruleCode ? "border-slate-900 bg-slate-900 text-white shadow-lg shadow-slate-900/10" : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className={`text-base font-semibold ${selectedNumberRule?.ruleCode === item.ruleCode ? "text-white" : "text-slate-900"}`}>{item.ruleName}</p>
                        <p className={`mt-1 text-sm ${selectedNumberRule?.ruleCode === item.ruleCode ? "text-slate-200" : "text-slate-500"}`}>
                          样例编号：{item.sampleValue}
                        </p>
                      </div>
                      <Badge variant={selectedNumberRule?.ruleCode === item.ruleCode ? "outline" : getStatusVariant(item.status)} className={selectedNumberRule?.ruleCode === item.ruleCode ? "border-white/50 text-white" : ""}>
                        {getStatusLabel(item.status)}
                      </Badge>
                    </div>
                  </button>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="rounded-[2rem] border-slate-200/80">
            <CardHeader>
              <CardTitle>规则详情</CardTitle>
              <CardDescription>建议尽量不要频繁修改既有规则，以免影响历史单号口径。</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectedNumberRule ? (
                <>
                  <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50/70 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs uppercase tracking-[0.16em] text-slate-400">规则名称</p>
                        <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">{selectedNumberRule.ruleName}</p>
                        <p className="mt-2 text-sm text-slate-500">规则编码：{selectedNumberRule.ruleCode}</p>
                      </div>
                      <Badge variant={getStatusVariant(selectedNumberRule.status)}>{getStatusLabel(selectedNumberRule.status)}</Badge>
                    </div>
                  </div>

                  <div className="grid gap-3">
                    <DetailItem label="前缀" value={selectedNumberRule.prefixValue} />
                    <DetailItem label="日期格式" value={selectedNumberRule.datePattern} />
                    <DetailItem label="流水位数" value={`${selectedNumberRule.seqLength} 位`} />
                    <DetailItem label="当前流水号" value={String(selectedNumberRule.currentSeq)} />
                    <DetailItem label="重置周期" value={getResetCycleLabel(selectedNumberRule.resetCycle)} />
                    <DetailItem label="样例编号" value={selectedNumberRule.sampleValue} />
                    <DetailItem label="最近更新时间" value={formatDateTime(selectedNumberRule.updatedAt)} />
                  </div>

                  <SectionCard title="规则操作" description="修改编号规则前建议先确认不会影响历史单号和当前业务识别。">
                    {canEditCurrentView ? (
                      <div className="flex flex-wrap gap-3">
                        <Button variant="outline" onClick={() => openNumberRuleForm("edit", selectedNumberRule)}>
                          <Pencil className="size-4" />
                          编辑规则
                        </Button>
                        {isInactiveStatus(selectedNumberRule.status) ? (
                          <Button variant="outline" onClick={() => openNumberRuleStatus("enable", selectedNumberRule)}>
                            <CheckCircle2 className="size-4" />
                            启用规则
                          </Button>
                        ) : (
                          <Button variant="outline" onClick={() => openNumberRuleStatus("disable", selectedNumberRule)}>
                            <Ban className="size-4" />
                            停用规则
                          </Button>
                        )}
                      </div>
                    ) : null}
                  </SectionCard>
                </>
              ) : (
                <EmptyState title="请选择一个编号规则" description="左侧选中规则后，这里会显示规则详情和可执行操作。" />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  function renderAuditLogsView() {
    const successCount = auditEvents.filter((item) => item.eventResult === "SUCCESS").length;
    const todayCount = auditEvents.filter((item) => {
      const date = new Date(item.createdAt);
      const now = new Date();
      return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
    }).length;
    const filterFields: SmsFilterField[] = [
      {
        type: "search",
        key: "auditKeyword",
        label: "关键字",
        value: auditKeyword,
        placeholder: "事件类型、业务单号、操作人或详情",
        onChange: setAuditKeyword,
      },
    ];
    const auditColumns: SmsTableColumn<AuditEventRow>[] = [
      {
        key: "event",
        title: "事件",
        width: 220,
        render: (item) => (
          <div>
            <p className="font-medium text-slate-950">{getAuditEventLabel(item.eventType)}</p>
            <p className="mt-1 text-xs text-slate-500">{item.eventType}</p>
          </div>
        ),
      },
      {
        key: "business",
        title: "业务对象",
        width: 220,
        render: (item) => (
          <div className="text-sm text-slate-600">
            <div>{getBusinessTypeLabel(item.businessType)}</div>
            <div className="mt-1 text-xs text-slate-500">{displayValue(item.businessNo)}</div>
          </div>
        ),
      },
      {
        key: "operator",
        title: "操作人",
        width: 150,
        render: (item) => displayValue(item.operatorName),
      },
      {
        key: "result",
        title: "结果",
        width: 110,
        render: (item) => <SmsStatusTag label={getStatusLabel(item.eventResult)} tone={getStatusTone(item.eventResult)} />,
      },
      {
        key: "requestUri",
        title: "接口路径",
        width: 240,
        render: (item) => <span className="text-xs text-slate-500">{displayValue(item.requestUri)}</span>,
      },
      {
        key: "details",
        title: "详情",
        render: (item) => <span className="line-clamp-2 text-sm text-slate-600">{item.details || "-"}</span>,
      },
      {
        key: "createdAt",
        title: "记录时间",
        width: 170,
        render: (item) => formatDateTime(item.createdAt),
      },
    ];

    return (
      <div className="space-y-4">
        <section className="grid border-y border-slate-200 bg-white md:grid-cols-3">
          {[
            { label: "事件总数", value: auditEvents.length },
            { label: "成功事件", value: successCount },
            { label: "今日事件", value: todayCount },
          ].map((item) => (
            <div key={item.label} className="border-b border-slate-200 px-4 py-3 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0">
              <p className="text-xs font-medium text-slate-500">{item.label}</p>
              <p className="mt-1 text-2xl font-semibold text-slate-950">{item.value}</p>
            </div>
          ))}
        </section>

        <WorkSection className="p-0">
          <WorkSectionIntro title="操作日志" description="支持按关键字过滤，便于核对报告流转、整改闭环和配置变更是否真实落库。" className="px-4 py-4" />
          <SmsTableToolbar meta={`共 ${filteredAuditEvents.length} 条日志`} />
          <SmsFilterBar fields={filterFields} />
          <SmsDataTable rowKey="id" columns={auditColumns} data={auditEventRows} loading={loading} emptyText="当前没有匹配的日志事件。" />
        </WorkSection>
      </div>
    );
  }

  function renderMessageTemplatesView() {
    const enabledTemplates = messageTemplates.filter((item) => !isInactiveStatus(item.status)).length;
    const variableHintCount = messageTemplates.reduce((total, item) => total + item.variableHints.length, 0);
    const templateColumns: SmsTableColumn<MessageTemplateRow>[] = [
      {
        key: "template",
        title: "模板",
        width: 320,
        render: (item) => (
          <button
            type="button"
            data-testid={`message-template-row-${item.templateCode}`}
            className="text-left"
            onClick={(event) => {
              event.stopPropagation();
              setSelectedTemplateCode(item.templateCode);
              setTemplateDetailOpen(true);
            }}
          >
            <span className="block font-medium text-slate-950">{item.templateName}</span>
            <span className="mt-1 block text-xs text-slate-500">{item.templateCode}</span>
          </button>
        ),
      },
      {
        key: "channel",
        title: "消息通道",
        width: 130,
        render: (item) => getChannelLabel(item.channelCode),
      },
      {
        key: "status",
        title: "状态",
        width: 110,
        render: (item) => <SmsStatusTag label={getStatusLabel(item.status)} tone={getStatusTone(item.status)} />,
      },
      {
        key: "titleTemplate",
        title: "标题模板",
        render: (item) => <span className="line-clamp-2 text-sm text-slate-600">{item.titleTemplate}</span>,
      },
      {
        key: "variables",
        title: "变量",
        width: 110,
        render: (item) => `${item.variableHints.length} 个`,
      },
    ];

    return (
      <div className="space-y-4">
        <section className="grid border-y border-slate-200 bg-white md:grid-cols-3">
          {[
            { label: "模板总数", value: messageTemplates.length },
            { label: "启用模板", value: enabledTemplates },
            { label: "变量占位总数", value: variableHintCount },
          ].map((item) => (
            <div key={item.label} className="border-b border-slate-200 px-4 py-3 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0">
              <p className="text-xs font-medium text-slate-500">{item.label}</p>
              <p className="mt-1 text-2xl font-semibold text-slate-950">{item.value}</p>
            </div>
          ))}
        </section>

        <WorkSection className="p-0">
          <WorkSectionIntro title="模板列表" description="模板名称和正文保持中文，变量占位保持稳定，便于后续通道复用。" className="px-4 py-4" />
          <SmsTableToolbar
            meta={`共 ${messageTemplates.length} 个模板`}
            primaryActions={
              canEditCurrentView
                ? [
                    {
                      key: "create-template",
                      label: "新增模板",
                      testId: "message-template-create",
                      variant: "primary",
                      onClick: () => openMessageTemplateForm("create"),
                    },
                  ]
                : []
            }
          />
          <SmsDataTable
            rowKey="templateCode"
            columns={templateColumns}
            data={messageTemplateRows}
            loading={loading}
            emptyText="当前没有消息模板。"
            selectedKey={selectedTemplateCode}
            onRowSelect={(item) => {
              setSelectedTemplateCode(item.templateCode);
              setTemplateDetailOpen(true);
            }}
          />
        </WorkSection>

        <SmsActionDrawer
          open={templateDetailOpen}
          title={selectedTemplate?.templateName ?? "模板详情"}
          description={selectedTemplate ? `模板编码：${selectedTemplate.templateCode}` : "请选择一个模板查看详情"}
          width={760}
          onClose={() => setTemplateDetailOpen(false)}
          actions={
            selectedTemplate && canEditCurrentView
              ? [
                  {
                    key: "edit",
                    label: "编辑模板",
                    variant: "primary",
                    onClick: () => {
                      setTemplateDetailOpen(false);
                      openMessageTemplateForm("edit", selectedTemplate);
                    },
                  },
                  {
                    key: "status",
                    label: isInactiveStatus(selectedTemplate.status) ? "启用模板" : "停用模板",
                    variant: "secondary",
                    onClick: () => {
                      setTemplateDetailOpen(false);
                      openMessageTemplateStatus(isInactiveStatus(selectedTemplate.status) ? "enable" : "disable", selectedTemplate);
                    },
                  },
                ]
              : []
          }
        >
          {selectedTemplate ? (
            <>
              <SmsDetailSection title="基础信息" description="模板通道、状态和变量占位。">
                <SmsFieldGrid>
                  <DetailItem label="模板名称" value={selectedTemplate.templateName} />
                  <DetailItem label="模板编码" value={selectedTemplate.templateCode} />
                  <DetailItem label="消息通道" value={getChannelLabel(selectedTemplate.channelCode)} />
                  <DetailItem label="当前状态" value={getStatusLabel(selectedTemplate.status)} />
                  <DetailItem label="变量占位数量" value={`${selectedTemplate.variableHints.length} 个`} />
                </SmsFieldGrid>
              </SmsDetailSection>

              <SmsDetailSection title="标题模板" description="标题建议尽量简短，便于在首页、站内信和通知列表里快速识别。">
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-sm leading-6 text-slate-700">{selectedTemplate.titleTemplate}</div>
              </SmsDetailSection>

              <SmsDetailSection title="正文模板" description="正文建议包含业务单号、当前阶段和处理提醒。">
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-sm leading-6 text-slate-700">{selectedTemplate.contentTemplate}</div>
              </SmsDetailSection>
            </>
          ) : (
            <WorkNotice>请选择一个模板查看详情。</WorkNotice>
          )}
        </SmsActionDrawer>
      </div>
    );
  }

  function renderContent() {
    if (loading) {
      return (
        <Card className="rounded-[2rem] border-slate-200/80">
          <CardContent className="flex items-center gap-3 py-12 text-sm text-slate-500">
            <RefreshCw className="size-4 animate-spin" />
            正在加载当前页面数据...
          </CardContent>
        </Card>
      );
    }

    switch (view) {
      case "organizations":
        return renderOrganizationsView();
      case "users":
        return renderUsersView();
      case "roles":
        return renderRolesView();
      case "dictionaries":
        return renderDictionariesView();
      case "number-rules":
        return renderNumberRulesView();
      case "operation-logs":
        return renderAuditLogsView();
      case "message-templates":
        return renderMessageTemplatesView();
      default:
        return null;
    }
  }

  function renderDrawerBody() {
    if (!drawerState.open) {
      return null;
    }

    switch (drawerState.entity) {
      case "organization-form":
        return (
          <div className="space-y-5">
            <FormField label="部门编码" required hint="建议使用稳定英文编码">
              <Input data-testid="organization-form-org-code" value={organizationForm.orgCode} onChange={(event) => setOrganizationForm((current) => ({ ...current, orgCode: event.target.value }))} aria-label="部门编码" />
            </FormField>
            <FormField label="部门名称" required>
              <Input data-testid="organization-form-org-name" value={organizationForm.orgName} onChange={(event) => setOrganizationForm((current) => ({ ...current, orgName: event.target.value }))} aria-label="部门名称" />
            </FormField>
            <FormField label="上级部门" hint="留空表示顶级部门">
              <select
                data-testid="organization-form-parent-code"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                value={organizationForm.parentOrgCode}
                onChange={(event) => setOrganizationForm((current) => ({ ...current, parentOrgCode: event.target.value }))}
                aria-label="上级部门"
              >
                <option value="">不设置上级部门（顶级部门）</option>
                {orgRows
                  .filter((row) => {
                    if (drawerState.mode !== "edit") {
                      return true;
                    }
                    return row.orgCode !== organizationTarget?.orgCode;
                  })
                  .map((row) => (
                    <option key={row.orgCode} value={row.orgCode}>
                      {`${"　".repeat(row.level)}${row.orgName}（${row.orgCode}）`}
                    </option>
                  ))}
              </select>
            </FormField>
          </div>
        );
      case "organization-status":
        return (
          <div className="space-y-4">
            <SectionCard title="操作对象" description="请确认要处理的部门信息。">
              <DetailItem label="部门名称" value={organizationTarget?.orgName ?? "未选择"} />
              <DetailItem label="部门编码" value={organizationTarget?.orgCode ?? "未选择"} />
            </SectionCard>
          </div>
        );
      case "user-form":
        return (
          <div className="space-y-5">
            <FormField label="用户名" required hint="用于系统登录">
              <Input data-testid="user-form-username" value={userForm.username} onChange={(event) => setUserForm((current) => ({ ...current, username: event.target.value }))} aria-label="用户名" disabled={drawerState.mode === "edit"} />
            </FormField>
            <FormField label="姓名" required>
              <Input data-testid="user-form-display-name" value={userForm.displayName} onChange={(event) => setUserForm((current) => ({ ...current, displayName: event.target.value }))} aria-label="姓名" />
            </FormField>
            <FormField label="员工工号">
              <Input data-testid="user-form-employee-no" value={userForm.employeeNo} onChange={(event) => setUserForm((current) => ({ ...current, employeeNo: event.target.value }))} aria-label="员工工号" />
            </FormField>
            <FormField label={drawerState.mode === "create" ? "初始密码" : "重置密码"} hint={drawerState.mode === "edit" ? "留空表示不修改密码" : undefined}>
              <Input data-testid="user-form-password" type="password" value={userForm.password} onChange={(event) => setUserForm((current) => ({ ...current, password: event.target.value }))} aria-label={drawerState.mode === "create" ? "初始密码" : "重置密码"} />
            </FormField>
            <FormField label="组织归属" required>
              <select
                data-testid="user-form-org-code"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                value={userForm.orgCode}
                onChange={(event) => setUserForm((current) => ({ ...current, orgCode: event.target.value }))}
                aria-label="组织归属"
              >
                <option value="">请选择组织</option>
                {orgRows.map((row) => (
                  <option key={row.orgCode} value={row.orgCode}>
                    {`${"　".repeat(row.level)}${row.orgName}`}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="岗位名称">
              <Input data-testid="user-form-post-name" value={userForm.postName} onChange={(event) => setUserForm((current) => ({ ...current, postName: event.target.value }))} aria-label="岗位名称" />
            </FormField>
            <FormField label="手机号">
              <Input data-testid="user-form-mobile" value={userForm.mobile} onChange={(event) => setUserForm((current) => ({ ...current, mobile: event.target.value }))} aria-label="手机号" />
            </FormField>
            <FormField label="邮箱">
              <Input data-testid="user-form-email" value={userForm.email} onChange={(event) => setUserForm((current) => ({ ...current, email: event.target.value }))} aria-label="邮箱" />
            </FormField>
            <SectionCard title="角色授权" description="一个账号可以同时具备多个角色。部门领导、处室领导、员工角色都通过这里授权。">
              <div className="space-y-3">
                {roles.map((role) => (
                  <label key={role.roleCode} className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                    <input
                      data-testid={`user-form-role-${role.roleCode}`}
                      type="checkbox"
                      checked={userForm.roleCodes.includes(role.roleCode)}
                      onChange={() => toggleRoleCode(role.roleCode)}
                      className="mt-1 size-4 rounded border-slate-300"
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-900">{role.roleName}</p>
                      <p className="mt-1 text-sm leading-6 text-slate-500">{getRoleDescription(role.roleCode)}</p>
                    </div>
                  </label>
                ))}
              </div>
            </SectionCard>
          </div>
        );
      case "user-status":
        return (
          <SectionCard title="操作对象" description="请确认要处理的用户信息。">
            <DetailItem label="用户姓名" value={userTarget?.displayName ?? "未选择"} />
            <DetailItem label="用户名" value={userTarget?.username ?? "未选择"} />
            <DetailItem label="组织归属" value={displayValue(userTarget?.orgName ?? userTarget?.orgCode)} />
          </SectionCard>
        );
      case "role-form":
        return (
          <div className="space-y-5">
            <FormField label="角色编码" required hint="建议保持稳定编码">
              <Input value={roleForm.roleCode} onChange={(event) => setRoleForm((current) => ({ ...current, roleCode: event.target.value }))} aria-label="角色编码" disabled={drawerState.mode === "edit"} />
            </FormField>
            <FormField label="角色名称" required>
              <Input value={roleForm.roleName} onChange={(event) => setRoleForm((current) => ({ ...current, roleName: event.target.value }))} aria-label="角色名称" />
            </FormField>
            <FormField label="作用范围" required>
              <select className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm" value={roleForm.roleScope} onChange={(event) => setRoleForm((current) => ({ ...current, roleScope: event.target.value }))} aria-label="作用范围">
                <option value="ORG">组织角色</option>
                <option value="GLOBAL">全局角色</option>
              </select>
            </FormField>
          </div>
        );
      case "role-status":
        return (
          <SectionCard title="操作对象" description="请确认要处理的角色信息。">
            <DetailItem label="角色名称" value={roleTarget?.roleName ?? "未选择"} />
            <DetailItem label="角色编码" value={roleTarget?.roleCode ?? "未选择"} />
            <DetailItem label="作用范围" value={getRoleScopeLabel(roleTarget?.roleScope ?? "")} />
          </SectionCard>
        );
      case "dict-type-form":
        return (
          <div className="space-y-5">
            <FormField label="类型编码" required>
              <Input value={dictTypeForm.dictTypeCode} onChange={(event) => setDictTypeForm((current) => ({ ...current, dictTypeCode: event.target.value }))} aria-label="类型编码" disabled={drawerState.mode === "edit"} />
            </FormField>
            <FormField label="类型名称" required>
              <Input value={dictTypeForm.dictTypeName} onChange={(event) => setDictTypeForm((current) => ({ ...current, dictTypeName: event.target.value }))} aria-label="类型名称" />
            </FormField>
          </div>
        );
      case "dict-type-status":
        return (
          <SectionCard title="操作对象" description="请确认要处理的字典类型。">
            <DetailItem label="类型名称" value={dictTypeTarget ? getDictionaryTypeName(dictTypeTarget.dictTypeName) : "未选择"} />
            <DetailItem label="类型编码" value={dictTypeTarget?.dictTypeCode ?? "未选择"} />
          </SectionCard>
        );
      case "dict-item-form":
        return (
          <div className="space-y-5">
            <FormField label="字典项编码" required>
              <Input value={dictItemForm.code} onChange={(event) => setDictItemForm((current) => ({ ...current, code: event.target.value }))} aria-label="字典项编码" disabled={drawerState.mode === "edit"} />
            </FormField>
            <FormField label="字典项名称" required>
              <Input value={dictItemForm.name} onChange={(event) => setDictItemForm((current) => ({ ...current, name: event.target.value }))} aria-label="字典项名称" />
            </FormField>
            <FormField label="字典项值" required>
              <Input value={dictItemForm.value} onChange={(event) => setDictItemForm((current) => ({ ...current, value: event.target.value }))} aria-label="字典项值" />
            </FormField>
            <FormField label="排序号">
              <Input type="number" value={String(dictItemForm.sortNo)} onChange={(event) => setDictItemForm((current) => ({ ...current, sortNo: Number(event.target.value) || 10 }))} aria-label="排序号" />
            </FormField>
          </div>
        );
      case "dict-item-status":
        return (
          <SectionCard title="操作对象" description="请确认要处理的字典项。">
            <DetailItem label="字典项名称" value={dictItemTarget?.name ?? "未选择"} />
            <DetailItem label="字典项编码" value={dictItemTarget?.code ?? "未选择"} />
          </SectionCard>
        );
      case "number-rule-form":
        return (
          <div className="space-y-5">
            <FormField label="规则编码" required>
              <Input value={numberRuleForm.ruleCode} onChange={(event) => setNumberRuleForm((current) => ({ ...current, ruleCode: event.target.value }))} aria-label="规则编码" disabled={drawerState.mode === "edit"} />
            </FormField>
            <FormField label="规则名称" required>
              <Input value={numberRuleForm.ruleName} onChange={(event) => setNumberRuleForm((current) => ({ ...current, ruleName: event.target.value }))} aria-label="规则名称" />
            </FormField>
            <FormField label="编号前缀" required>
              <Input value={numberRuleForm.prefixValue} onChange={(event) => setNumberRuleForm((current) => ({ ...current, prefixValue: event.target.value }))} aria-label="编号前缀" />
            </FormField>
            <FormField label="日期格式" required hint="例如 yyyyMM">
              <Input value={numberRuleForm.datePattern} onChange={(event) => setNumberRuleForm((current) => ({ ...current, datePattern: event.target.value }))} aria-label="日期格式" />
            </FormField>
            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="流水位数" required>
                <Input type="number" value={String(numberRuleForm.seqLength)} onChange={(event) => setNumberRuleForm((current) => ({ ...current, seqLength: Number(event.target.value) || 4 }))} aria-label="流水位数" />
              </FormField>
              <FormField label="当前流水号">
                <Input type="number" value={String(numberRuleForm.currentSeq)} onChange={(event) => setNumberRuleForm((current) => ({ ...current, currentSeq: Number(event.target.value) || 0 }))} aria-label="当前流水号" />
              </FormField>
            </div>
            <FormField label="重置周期" required>
              <select className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm" value={numberRuleForm.resetCycle} onChange={(event) => setNumberRuleForm((current) => ({ ...current, resetCycle: event.target.value }))} aria-label="重置周期">
                <option value="MONTH">按月重置</option>
                <option value="YEAR">按年重置</option>
                <option value="NONE">不重置</option>
              </select>
            </FormField>
          </div>
        );
      case "number-rule-status":
        return (
          <SectionCard title="操作对象" description="请确认要处理的编号规则。">
            <DetailItem label="规则名称" value={numberRuleTarget?.ruleName ?? "未选择"} />
            <DetailItem label="规则编码" value={numberRuleTarget?.ruleCode ?? "未选择"} />
          </SectionCard>
        );
      case "message-template-form":
        return (
          <div className="space-y-5">
            <SmsTextInput
              label="模板编码"
              required
              value={messageTemplateForm.templateCode}
              onChange={(templateCode) => setMessageTemplateForm((current) => ({ ...current, templateCode }))}
              disabled={drawerState.mode === "edit"}
            />
            <SmsTextInput
              label="模板名称"
              required
              value={messageTemplateForm.templateName}
              onChange={(templateName) => setMessageTemplateForm((current) => ({ ...current, templateName }))}
            />
            <SmsSelect
              label="消息通道"
              required
              value={messageTemplateForm.channelCode}
              onChange={(channelCode) => setMessageTemplateForm((current) => ({ ...current, channelCode }))}
              options={[
                { label: "站内通知", value: "INTERNAL" },
                { label: "短信", value: "SMS" },
                { label: "邮件", value: "EMAIL" },
              ]}
            />
            <SmsTextArea
              label="标题模板"
              required
              value={messageTemplateForm.titleTemplate}
              minRows={3}
              maxRows={5}
              onChange={(titleTemplate) => setMessageTemplateForm((current) => ({ ...current, titleTemplate }))}
            />
            <SmsTextArea
              label="正文模板"
              required
              value={messageTemplateForm.contentTemplate}
              onChange={(contentTemplate) => setMessageTemplateForm((current) => ({ ...current, contentTemplate }))}
            />
            <SmsSelect
              label="当前状态"
              required
              value={messageTemplateForm.status}
              onChange={(status) => setMessageTemplateForm((current) => ({ ...current, status }))}
              options={[
                { label: "启用", value: "A" },
                { label: "停用", value: "I" },
              ]}
            />
          </div>
        );
      case "message-template-status":
        return (
          <SectionCard title="操作对象" description="请确认要处理的消息模板。">
            <DetailItem label="模板名称" value={messageTemplateTarget?.templateName ?? "未选择"} />
            <DetailItem label="模板编码" value={messageTemplateTarget?.templateCode ?? "未选择"} />
          </SectionCard>
        );
      default:
        return null;
    }
  }

  return (
    <div className="space-y-6 pb-20 lg:pb-6">
      {isSystemTableView ? (
        <WorkSection>
          <WorkSectionIntro
            title={definition.title}
            description={definition.description}
            action={
              <Button variant="outline" onClick={() => void loadCurrentView()}>
                <RefreshCw className="size-4" />
                刷新数据
              </Button>
            }
          />
        </WorkSection>
      ) : (
        <Card className="overflow-hidden rounded-[2.5rem] border-slate-200/80 bg-white/95 shadow-[0_24px_80px_rgba(15,23,42,0.06)]">
          <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-white">
                <Icon className="size-6" />
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{definition.accent}</Badge>
                  <Badge variant="success">{definition.statusLabel}</Badge>
                </div>
                <CardTitle className="text-2xl tracking-tight">{definition.title}</CardTitle>
                <CardDescription className="max-w-3xl text-sm leading-7 text-slate-500">{definition.description}</CardDescription>
              </div>
            </div>
            <Button variant="outline" onClick={() => void loadCurrentView()}>
              <RefreshCw className="size-4" />
              刷新数据
            </Button>
          </CardHeader>
        </Card>
      )}

      {error ? <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

      {renderContent()}

      <Sheet open={drawerState.open} onClose={closeDrawer}>
        {drawerState.open ? (
          <>
            <SheetHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <SheetTitle>{drawerState.title}</SheetTitle>
                  <SheetDescription>{drawerState.description}</SheetDescription>
                </div>
                <SheetCloseButton onClick={closeDrawer} />
              </div>
            </SheetHeader>
            <SheetBody className="space-y-4">
              {actionError ? <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{actionError}</div> : null}
              {renderDrawerBody()}
            </SheetBody>
            <SheetFooter>
              <div className="flex items-center justify-end gap-3">
                <Button variant="outline" onClick={closeDrawer}>
                  取消
                </Button>
                {canEditCurrentView ? (
                  <Button onClick={() => void handleDrawerConfirm()} disabled={submitting}>
                    {submitting ? "处理中..." : getConfirmLabel(drawerState.mode)}
                  </Button>
                ) : null}
              </div>
            </SheetFooter>
          </>
        ) : null}
      </Sheet>
    </div>
  );
}

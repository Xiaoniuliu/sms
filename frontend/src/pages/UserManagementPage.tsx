import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Button, Input } from "@douyinfe/semi-ui";
import { Plus, RefreshCw } from "lucide-react";

import {
  SmsActionDrawer,
  SmsDataTable,
  SmsDetailSection,
  SmsFieldGrid,
  SmsFilterBar,
  SmsFormField,
  SmsSelect,
  SmsStatusTag,
  SmsTableToolbar,
  SmsTextInput,
  type SmsFilterField,
  type SmsOption,
  type SmsStatusTone,
  type SmsTableColumn,
} from "@/components/sms";
import { WorkNotice, WorkSection, WorkSectionIntro } from "@/components/sms/work-surface";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { smsApi, type UserUpsertPayload } from "@/lib/sms-api";
import type { CompanyUnitNode, RoleSummary, UserOption } from "@/lib/sms-types";

const STRUCTURAL_POST_OPTIONS = [
  { code: "OFFICE_LEADER", name: "处室负责人" },
];

const BUSINESS_ROLE_OPTIONS = [
  { code: "REPORTER", name: "报告提交人" },
  { code: "SAFETY_ADMIN", name: "信息管理员" },
  { code: "DEPARTMENT_CONTACT", name: "系统接口人" },
  { code: "RECTIFICATION_OWNER", name: "普通责任人" },
  { code: "DEPARTMENT_MANAGER", name: "系统负责人" },
  { code: "SAFETY_OFFICE_LEADER", name: "安全处室负责人" },
  { code: "SAFETY_SYSTEM_CONTACT", name: "安全系统接口人" },
  { code: "SAFETY_AUDITOR", name: "安全审计员" },
];

const VISIBLE_STRUCTURAL_ROLE_CODES = new Set(STRUCTURAL_POST_OPTIONS.map((item) => item.code));
const VISIBLE_BUSINESS_ROLE_CODES = new Set(BUSINESS_ROLE_OPTIONS.map((item) => item.code));

interface UserFormState {
  username: string;
  displayName: string;
  companyCode: string;
  departmentCode: string;
  officeCode: string;
  employeeNo: string;
  mobile: string;
  email: string;
  postName: string;
  password: string;
  userSource: string;
  structuralPosts: string[];
  businessRoles: string[];
}

interface UserRow extends UserOption {
  id: string;
}

interface UserManagementPageProps {
  permissions: Set<SmsPermission>;
}

const emptyUserForm: UserFormState = {
  username: "",
  displayName: "",
  companyCode: "",
  departmentCode: "",
  officeCode: "",
  employeeNo: "",
  mobile: "",
  email: "",
  postName: "",
  password: "",
  userSource: "LOCAL",
  structuralPosts: ["EMPLOYEE"],
  businessRoles: ["REPORTER"],
};

function flattenUnits(nodes: CompanyUnitNode[]): CompanyUnitNode[] {
  return nodes.flatMap((node) => [node, ...flattenUnits(node.children ?? [])]);
}

function mergeRoleOptions(baseOptions: Array<{ code: string; name: string }>, roles: RoleSummary[], category: string) {
  const merged = new Map(baseOptions.map((item) => [item.code, item.name]));
  roles
    .filter((role) => (role.roleCategory || "BUSINESS").toUpperCase() === category)
    .forEach((role) => {
      if (!merged.has(role.roleCode)) {
        merged.set(role.roleCode, role.roleName);
      }
    });
  return Array.from(merged.entries()).map(([code, name]) => ({ code, name }));
}

function withEmptyOption(label: string, options: SmsOption[]): SmsOption[] {
  return [{ label, value: "" }, ...options];
}

function statusLabel(status?: string) {
  return status === "I" || status === "DISABLED" ? "停用" : "启用";
}

function statusTone(status?: string): SmsStatusTone {
  return status === "I" || status === "DISABLED" ? "danger" : "success";
}

function sourceLabel(source?: string) {
  if ((source || "").toUpperCase() === "DINGTALK") {
    return "钉钉同步";
  }
  return "本地账号";
}

function roleNames(codes: string[] | undefined, options: Array<{ code: string; name: string }>) {
  if (!codes?.length) {
    return "-";
  }
  const nameByCode = new Map(options.map((item) => [item.code, item.name]));
  const visibleNames = codes.flatMap((code) => {
    const name = nameByCode.get(code);
    return name ? [name] : [];
  });
  return visibleNames.length ? visibleNames.join("、") : "-";
}

function DetailField({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className="mt-1 text-sm font-medium text-slate-950">{value}</div>
    </div>
  );
}

export function UserManagementPage({ permissions }: UserManagementPageProps) {
  const canEdit = permissions.has(SMS_PERMISSIONS.userEdit);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [structure, setStructure] = useState<CompanyUnitNode[]>([]);
  const [roles, setRoles] = useState<RoleSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingUsername, setEditingUsername] = useState("");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserOption | null>(null);
  const [form, setForm] = useState<UserFormState>(emptyUserForm);

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const [userData, structureData, roleData] = await Promise.all([
        smsApi.listUsers(),
        smsApi.listCompanyStructure(),
        smsApi.listRoles(),
      ]);
      setUsers(userData);
      setStructure(structureData);
      setRoles(roleData);
      const company = flattenUnits(structureData).find((item) => item.unitType === "COMPANY");
      setForm((current) => ({ ...current, companyCode: current.companyCode || company?.unitCode || "" }));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "用户管理数据加载失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const units = useMemo(() => flattenUnits(structure), [structure]);
  const companyOptions = useMemo(() => units.filter((item) => item.unitType === "COMPANY"), [units]);
  const departmentOptions = useMemo(() => units.filter((item) => item.unitType === "DEPARTMENT"), [units]);
  const officeOptions = useMemo(
    () => units.filter((item) => item.unitType === "OFFICE" && (!form.departmentCode || item.parentUnitCode === form.departmentCode)),
    [form.departmentCode, units],
  );
  const structuralRoleOptions = useMemo(() => mergeRoleOptions(STRUCTURAL_POST_OPTIONS, roles, "STRUCTURAL").filter((item) => VISIBLE_STRUCTURAL_ROLE_CODES.has(item.code)), [roles]);
  const businessRoleOptions = useMemo(() => mergeRoleOptions(BUSINESS_ROLE_OPTIONS, roles, "BUSINESS").filter((item) => VISIBLE_BUSINESS_ROLE_CODES.has(item.code)), [roles]);

  const companySelectOptions = useMemo(
    () => withEmptyOption("选择公司", companyOptions.map((item) => ({ label: `${item.unitName}（${item.unitCode}）`, value: item.unitCode }))),
    [companyOptions],
  );
  const departmentSelectOptions = useMemo(
    () => withEmptyOption("选择部门", departmentOptions.map((item) => ({ label: `${item.unitName}（${item.unitCode}）`, value: item.unitCode }))),
    [departmentOptions],
  );
  const officeSelectOptions = useMemo(
    () => withEmptyOption("选择处室", officeOptions.map((item) => ({ label: `${item.unitName}（${item.unitCode}）`, value: item.unitCode }))),
    [officeOptions],
  );

  const filteredUsers = useMemo<UserRow[]>(() => {
    const keyword = searchKeyword.trim().toLowerCase();
    return users
      .filter((user) => {
        if (statusFilter === "ENABLED") {
          return user.status !== "I" && user.status !== "DISABLED";
        }
        if (statusFilter === "DISABLED") {
          return user.status === "I" || user.status === "DISABLED";
        }
        return true;
      })
      .filter((user) => sourceFilter === "ALL" || (user.userSource || "LOCAL").toUpperCase() === sourceFilter)
      .filter((user) => {
        if (!keyword) {
          return true;
        }
        return [user.username, user.displayName, user.departmentName, user.officeName, user.postName, user.employeeNo]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(keyword));
      })
      .map((user) => ({ ...user, id: user.username }));
  }, [searchKeyword, sourceFilter, statusFilter, users]);

  const filterFields = useMemo<SmsFilterField[]>(
    () => [
      {
        type: "select",
        key: "status",
        label: "状态",
        value: statusFilter,
        options: [
          { label: "全部状态", value: "ALL" },
          { label: "启用", value: "ENABLED" },
          { label: "停用", value: "DISABLED" },
        ],
        onChange: setStatusFilter,
      },
      {
        type: "select",
        key: "source",
        label: "来源",
        value: sourceFilter,
        options: [
          { label: "全部来源", value: "ALL" },
          { label: "本地账号", value: "LOCAL" },
          { label: "钉钉同步", value: "DINGTALK" },
        ],
        onChange: setSourceFilter,
      },
    ],
    [sourceFilter, statusFilter],
  );

  function formFromUser(user: UserOption): UserFormState {
    return {
      username: user.username,
      displayName: user.displayName,
      companyCode: user.companyCode || companyOptions[0]?.unitCode || "",
      departmentCode: user.departmentCode || "",
      officeCode: user.officeCode || "",
      employeeNo: user.employeeNo || "",
      mobile: user.mobile || "",
      email: user.email || "",
      postName: user.postName || "",
      password: "",
      userSource: user.userSource || "LOCAL",
      structuralPosts: user.structuralPosts?.length ? user.structuralPosts : ["EMPLOYEE"],
      businessRoles: user.businessRoles?.length ? user.businessRoles : ["REPORTER"],
    };
  }

  function startCreateUser() {
    setError("");
    setSuccess("");
    setEditingUsername("");
    setSelectedUser(null);
    setForm({
      ...emptyUserForm,
      companyCode: companyOptions[0]?.unitCode || "",
    });
    setDrawerOpen(true);
  }

  function startEditUser(user: UserOption) {
    setError("");
    setSuccess("");
    setEditingUsername(user.username);
    setSelectedUser(user);
    setForm(formFromUser(user));
    setDrawerOpen(true);
  }

  function closeDrawer() {
    if (saving) {
      return;
    }
    setDrawerOpen(false);
  }

  function toggleFormArrayValue(field: "structuralPosts" | "businessRoles", value: string) {
    setForm((current) => {
      const currentValues = current[field];
      return {
        ...current,
        [field]: currentValues.includes(value)
          ? currentValues.filter((item) => item !== value)
          : [...currentValues, value],
      };
    });
  }

  async function saveUser() {
    if (!canEdit) {
      return;
    }
    if (!form.username.trim() || !form.displayName.trim()) {
      setError("请填写用户名和显示姓名");
      return;
    }

    const payload: UserUpsertPayload = {
      username: form.username.trim(),
      displayName: form.displayName.trim(),
      companyCode: form.companyCode || undefined,
      departmentCode: form.departmentCode || undefined,
      officeCode: form.officeCode || undefined,
      employeeNo: form.employeeNo || undefined,
      mobile: form.mobile || undefined,
      email: form.email || undefined,
      postName: form.postName || undefined,
      password: form.password || undefined,
      userSource: form.userSource,
      structuralPosts: form.structuralPosts,
      businessRoles: form.businessRoles,
    };

    if (!editingUsername && !payload.password) {
      setError("创建本地用户必须设置初始密码");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      if (editingUsername) {
        await smsApi.updateUser(editingUsername, payload);
        setSuccess(`用户 ${editingUsername} 已更新`);
      } else {
        await smsApi.createUser(payload);
        setSuccess(`用户 ${payload.username} 已创建`);
      }
      await loadData();
      setDrawerOpen(false);
      setEditingUsername("");
      setSelectedUser(null);
      setForm({
        ...emptyUserForm,
        companyCode: companyOptions[0]?.unitCode || "",
      });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "用户保存失败");
    } finally {
      setSaving(false);
    }
  }

  async function toggleUserStatus(user: UserOption) {
    if (!canEdit) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      if (user.status === "I" || user.status === "DISABLED") {
        await smsApi.enableUser(user.username);
        setSuccess(`用户 ${user.displayName} 已启用`);
      } else {
        await smsApi.disableUser(user.username);
        setSuccess(`用户 ${user.displayName} 已停用`);
      }
      await loadData();
    } catch (toggleError) {
      setError(toggleError instanceof Error ? toggleError.message : "用户状态修改失败");
    } finally {
      setSaving(false);
    }
  }

  const userColumns = useMemo<SmsTableColumn<UserRow>[]>(
    () => [
      {
        key: "user",
        title: "用户",
        width: 240,
        render: (user) => (
          <button
            type="button"
            data-testid={`user-row-${user.username}`}
            className="text-left"
            onClick={(event) => {
              event.stopPropagation();
              startEditUser(user);
            }}
          >
            <span className="block font-medium text-slate-950">{user.displayName}</span>
            <span className="mt-1 block text-xs text-slate-500">{user.username}</span>
          </button>
        ),
      },
      {
        key: "org",
        title: "组织归属",
        width: 300,
        render: (user) => (
          <div className="space-y-1 text-sm">
            <div>{user.companyName || "未绑定公司"}</div>
            <div className="text-xs text-slate-500">
              {user.departmentName || "未绑定部门"} / {user.officeName || "未绑定处室"}
            </div>
          </div>
        ),
      },
      {
        key: "post",
        title: "岗位",
        width: 160,
        render: (user) => user.postName || user.employeeNo || "-",
      },
      {
        key: "roles",
        title: "权限口径",
        width: 260,
        render: (user) => (
          <div className="space-y-1 text-sm">
            <div>{roleNames(user.structuralPosts, structuralRoleOptions)}</div>
            <div className="text-xs text-slate-500">{roleNames(user.businessRoles, businessRoleOptions)}</div>
          </div>
        ),
      },
      {
        key: "source",
        title: "来源",
        width: 110,
        render: (user) => sourceLabel(user.userSource),
      },
      {
        key: "status",
        title: "状态",
        width: 90,
        render: (user) => <SmsStatusTag label={statusLabel(user.status)} tone={statusTone(user.status)} />,
      },
      {
        key: "actions",
        title: "操作",
        width: 140,
        render: (user) =>
          canEdit ? (
            <div className="flex gap-2">
              <Button size="small" type="tertiary" theme="light" onClick={() => startEditUser(user)}>
                编辑
              </Button>
              <Button size="small" type={user.status === "I" || user.status === "DISABLED" ? "primary" : "tertiary"} theme="light" disabled={saving} onClick={() => void toggleUserStatus(user)}>
                {user.status === "I" || user.status === "DISABLED" ? "启用" : "停用"}
              </Button>
            </div>
          ) : (
            "-"
          ),
      },
    ],
    [businessRoleOptions, canEdit, saving, structuralRoleOptions],
  );

  return (
    <div className="space-y-5 pb-20 lg:pb-6">
      {error ? <WorkNotice tone="danger">{error}</WorkNotice> : null}
      {success ? <WorkNotice tone="success">{success}</WorkNotice> : null}

      <WorkSection className="p-0">
        <WorkSectionIntro
          title="用户管理"
          description="维护本地账号、钉钉同步账号的组织归属、结构岗位和业务角色。页面只承载现有后端的新增、编辑、启停能力。"
          className="px-4 py-4"
          action={
            <div className="flex gap-2">
              <Button theme="light" type="tertiary" icon={<RefreshCw className="size-4" />} loading={loading} disabled={saving} onClick={() => void loadData()}>
                刷新
              </Button>
              {canEdit ? (
                <Button type="primary" theme="solid" icon={<Plus className="size-4" />} onClick={startCreateUser}>
                  新增用户
                </Button>
              ) : null}
            </div>
          }
        />
        <SmsTableToolbar
          meta={
            <div className="flex flex-wrap gap-2">
              <span>用户 {users.length} 个</span>
              <span>结构岗位 {structuralRoleOptions.length} 类</span>
              <span>业务角色 {businessRoleOptions.length} 类</span>
            </div>
          }
        />
        <div className="flex flex-wrap items-end gap-3 border-b border-slate-200 bg-white px-4 py-3">
          <label className="grid min-w-[260px] gap-1 text-xs font-medium text-slate-500">
            <span>关键字</span>
            <Input
              data-testid="user-search"
              value={searchKeyword}
              placeholder="用户名、姓名、部门、处室、岗位"
              size="small"
              onChange={setSearchKeyword}
            />
          </label>
        </div>
        <SmsFilterBar fields={filterFields} />
        <SmsDataTable
          rowKey="username"
          columns={userColumns}
          data={filteredUsers}
          loading={loading}
          emptyText="当前没有匹配的用户记录。"
          selectedKey={editingUsername || selectedUser?.username}
          onRowSelect={(user) => startEditUser(user)}
        />
      </WorkSection>

      <SmsActionDrawer
        open={drawerOpen}
        title={editingUsername ? `编辑用户 ${editingUsername}` : "新增用户"}
        description="结构岗位决定组织层级职责，业务角色决定菜单和动作权限。"
        width={820}
        submitting={saving}
        onClose={closeDrawer}
        actions={
          canEdit
            ? [
                {
                  key: "save",
                  label: editingUsername ? "保存用户" : "创建用户",
                  testId: "user-form-submit",
                  variant: "primary",
                  loading: saving,
                  onClick: () => void saveUser(),
                },
              ]
            : []
        }
      >
        <SmsDetailSection title="基础信息">
          <div className="grid gap-3 md:grid-cols-2">
            <SmsTextInput label="用户名" value={form.username} onChange={(username) => setForm((current) => ({ ...current, username }))} required disabled={Boolean(editingUsername)} testId="user-form-username" />
            <SmsTextInput label="显示姓名" value={form.displayName} onChange={(displayName) => setForm((current) => ({ ...current, displayName }))} required testId="user-form-display-name" />
            <SmsTextInput label="员工号" value={form.employeeNo} onChange={(employeeNo) => setForm((current) => ({ ...current, employeeNo }))} testId="user-form-employee-no" />
            <SmsTextInput label="岗位名称" value={form.postName} onChange={(postName) => setForm((current) => ({ ...current, postName }))} testId="user-form-post-name" />
            <SmsTextInput label="手机号" value={form.mobile} onChange={(mobile) => setForm((current) => ({ ...current, mobile }))} testId="user-form-mobile" />
            <SmsTextInput label="邮箱" value={form.email} onChange={(email) => setForm((current) => ({ ...current, email }))} testId="user-form-email" />
            <SmsTextInput
              label="密码"
              value={form.password}
              onChange={(password) => setForm((current) => ({ ...current, password }))}
              placeholder={editingUsername ? "留空表示不修改密码" : "创建本地用户必须填写初始密码"}
              required={!editingUsername}
              testId="user-form-password"
            />
            <SmsSelect
              label="账号来源"
              value={form.userSource}
              onChange={(userSource) => setForm((current) => ({ ...current, userSource }))}
              options={[
                { label: "本地账号", value: "LOCAL" },
                { label: "钉钉同步", value: "DINGTALK" },
              ]}
              testId="user-form-user-source"
            />
          </div>
        </SmsDetailSection>

        <SmsDetailSection title="组织归属">
          <div className="grid gap-3 md:grid-cols-3">
            <SmsSelect label="公司" value={form.companyCode} onChange={(companyCode) => setForm((current) => ({ ...current, companyCode }))} options={companySelectOptions} testId="user-form-company-code" />
            <SmsSelect
              label="部门"
              value={form.departmentCode}
              onChange={(departmentCode) => setForm((current) => ({ ...current, departmentCode, officeCode: "" }))}
              options={departmentSelectOptions}
              testId="user-form-department-code"
            />
            <SmsSelect label="处室" value={form.officeCode} onChange={(officeCode) => setForm((current) => ({ ...current, officeCode }))} options={officeSelectOptions} testId="user-form-office-code" />
          </div>
        </SmsDetailSection>

        <SmsDetailSection title="结构岗位">
          <div className="grid gap-2 md:grid-cols-2">
            {structuralRoleOptions.map((item) => (
              <label key={item.code} className="flex items-center gap-3 rounded-md border border-slate-200 px-3 py-2 text-sm">
                <input data-testid={`user-structural-${item.code}`} type="checkbox" checked={form.structuralPosts.includes(item.code)} onChange={() => toggleFormArrayValue("structuralPosts", item.code)} />
                <span className="font-medium text-slate-900">{item.name}</span>
                <span className="text-xs text-slate-500">{item.code}</span>
              </label>
            ))}
          </div>
        </SmsDetailSection>

        <SmsDetailSection title="业务角色">
          <div className="grid gap-2 md:grid-cols-2">
            {businessRoleOptions.map((item) => (
              <label key={item.code} className="flex items-center gap-3 rounded-md border border-slate-200 px-3 py-2 text-sm">
                <input data-testid={`user-business-${item.code}`} type="checkbox" checked={form.businessRoles.includes(item.code)} onChange={() => toggleFormArrayValue("businessRoles", item.code)} />
                <span className="font-medium text-slate-900">{item.name}</span>
                <span className="text-xs text-slate-500">{item.code}</span>
              </label>
            ))}
          </div>
        </SmsDetailSection>

        {selectedUser ? (
          <SmsDetailSection title="当前记录">
            <SmsFieldGrid>
              <DetailField label="账号状态" value={<SmsStatusTag label={statusLabel(selectedUser.status)} tone={statusTone(selectedUser.status)} />} />
              <DetailField label="账号来源" value={sourceLabel(selectedUser.userSource)} />
              <DetailField label="公司" value={selectedUser.companyName || "-"} />
              <DetailField label="部门" value={selectedUser.departmentName || "-"} />
              <DetailField label="处室" value={selectedUser.officeName || "-"} />
              <DetailField label="岗位" value={selectedUser.postName || "-"} />
            </SmsFieldGrid>
          </SmsDetailSection>
        ) : null}
      </SmsActionDrawer>
    </div>
  );
}

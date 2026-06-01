import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Plus, RefreshCw } from "lucide-react";

import {
  SmsActionDrawer,
  SmsButton,
  SmsDataTable,
  SmsDetailSection,
  SmsFieldGrid,
  SmsFilterBar,
  SmsSelect,
  SmsStatusTag,
  SmsTableToolbar,
  SmsTextInput,
  type SmsFilterField,
  type SmsStatusTone,
  type SmsTableColumn,
} from "@/components/sms";
import { WorkNotice, WorkSection, WorkSectionIntro } from "@/components/sms/work-surface";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { smsApi } from "@/lib/sms-api";
import type { DictionaryItem, DictionaryTypeSummary, NumberRuleSummary, RoleSummary } from "@/lib/sms-types";

type BaseProps = {
  permissions: Set<SmsPermission>;
};

type RoleRow = RoleSummary & { id: string };
type DictionaryTypeRow = DictionaryTypeSummary & { id: string };
type DictionaryItemRow = DictionaryItem & { id: string };
type NumberRuleRow = NumberRuleSummary & { id: string };

const VISIBLE_ROLE_CODES = new Set([
  "REPORTER",
  "SAFETY_ADMIN",
  "DEPARTMENT_CONTACT",
  "RECTIFICATION_OWNER",
  "OFFICE_LEADER",
  "DEPARTMENT_MANAGER",
  "SAFETY_OFFICE_LEADER",
  "SAFETY_SYSTEM_CONTACT",
  "SAFETY_AUDITOR",
]);
const ROLE_DISPLAY_NAMES: Record<string, string> = {
  REPORTER: "报告提交人",
  SAFETY_ADMIN: "信息管理员",
  DEPARTMENT_CONTACT: "系统接口人",
  RECTIFICATION_OWNER: "普通责任人",
  OFFICE_LEADER: "处室负责人",
  DEPARTMENT_MANAGER: "系统负责人",
  SAFETY_OFFICE_LEADER: "安全处室负责人",
  SAFETY_SYSTEM_CONTACT: "安全系统接口人",
  SAFETY_AUDITOR: "安全审计员",
};

function isInactiveStatus(status?: string | null) {
  return (status || "").toUpperCase() === "I" || (status || "").toUpperCase() === "DISABLED";
}

function statusLabel(status?: string | null) {
  return isInactiveStatus(status) ? "停用" : "启用";
}

function statusTone(status?: string | null): SmsStatusTone {
  return isInactiveStatus(status) ? "danger" : "success";
}

function getRoleScopeLabel(scope?: string) {
  if ((scope || "").toUpperCase() === "GLOBAL") {
    return "全局角色";
  }
  return "组织角色";
}

function getRoleDisplayName(role: RoleSummary) {
  return ROLE_DISPLAY_NAMES[role.roleCode] ?? role.roleName;
}

function getResetCycleLabel(resetCycle?: string) {
  switch ((resetCycle || "").toUpperCase()) {
    case "MONTH":
      return "按月重置";
    case "YEAR":
      return "按年重置";
    case "NONE":
      return "不重置";
    default:
      return resetCycle || "-";
  }
}

function formatDateTime(value?: string | null) {
  if (!value) {
    return "-";
  }
  const parsedDate = new Date(value);
  if (Number.isNaN(parsedDate.getTime())) {
    return value;
  }
  return parsedDate.toLocaleString("zh-CN", { hour12: false });
}

function DetailField({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className="mt-1 text-sm font-medium text-slate-950">{value}</div>
    </div>
  );
}

function useWorkMessages() {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  return {
    error,
    success,
    setError,
    setSuccess,
    clearMessages: () => {
      setError("");
      setSuccess("");
    },
  };
}

export function RolePermissionsPage({ permissions }: BaseProps) {
  const canEdit = permissions.has(SMS_PERMISSIONS.roleEdit);
  const { error, success, setError, setSuccess, clearMessages } = useWorkMessages();
  const [roles, setRoles] = useState<RoleSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedRoleCode, setSelectedRoleCode] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<"create" | "edit">("create");
  const [form, setForm] = useState({ roleCode: "", roleName: "", roleScope: "ORG" });

  async function loadRoles() {
    setLoading(true);
    setError("");
    try {
      const data = await smsApi.listRoles();
      setRoles(data);
      const visibleData = data.filter((item) => VISIBLE_ROLE_CODES.has(item.roleCode));
      setSelectedRoleCode((current) => (visibleData.some((item) => item.roleCode === current) ? current : visibleData[0]?.roleCode ?? ""));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "角色权限数据加载失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadRoles();
  }, []);

  const selectedRole = useMemo(() => roles.find((item) => item.roleCode === selectedRoleCode) ?? null, [roles, selectedRoleCode]);
  const filteredRoles = useMemo<RoleRow[]>(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();
    return roles
      .filter((role) => VISIBLE_ROLE_CODES.has(role.roleCode))
      .filter((role) => (statusFilter === "ALL" ? true : statusFilter === "ENABLED" ? !isInactiveStatus(role.status) : isInactiveStatus(role.status)))
      .filter((role) => {
        if (!normalizedKeyword) {
          return true;
        }
        return [role.roleCode, getRoleDisplayName(role), role.roleName, role.roleScope].join(" ").toLowerCase().includes(normalizedKeyword);
      })
      .map((role) => ({ ...role, id: role.roleCode }));
  }, [keyword, roles, statusFilter]);

  const filterFields = useMemo<SmsFilterField[]>(
    () => [
      { type: "search", key: "keyword", label: "关键字", value: keyword, placeholder: "角色名称、编码、范围", onChange: setKeyword },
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
    ],
    [keyword, statusFilter],
  );

  function openCreate() {
    clearMessages();
    setDrawerMode("create");
    setForm({ roleCode: "", roleName: "", roleScope: "ORG" });
    setDrawerOpen(true);
  }

  function openEdit(role: RoleSummary) {
    clearMessages();
    setSelectedRoleCode(role.roleCode);
    setDrawerMode("edit");
    setForm({ roleCode: role.roleCode, roleName: role.roleName, roleScope: role.roleScope || "ORG" });
    setDrawerOpen(true);
  }

  function openRoleDetail(role: RoleSummary) {
    setSelectedRoleCode(role.roleCode);
    setDetailOpen(true);
  }

  async function saveRole() {
    if (!canEdit) {
      return;
    }
    if (!form.roleCode.trim() || !form.roleName.trim()) {
      setError("请填写角色编码和角色名称");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    const payload = {
      roleCode: form.roleCode.trim(),
      roleName: form.roleName.trim(),
      roleScope: form.roleScope,
    };
    try {
      if (drawerMode === "edit") {
        await smsApi.updateRole(payload.roleCode, payload);
        setSuccess(`角色 ${payload.roleName} 已更新`);
      } else {
        await smsApi.createRole(payload);
        setSuccess(`角色 ${payload.roleName} 已创建`);
      }
      setSelectedRoleCode(payload.roleCode);
      await loadRoles();
      setDrawerOpen(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "角色保存失败");
    } finally {
      setSaving(false);
    }
  }

  async function toggleRoleStatus(role: RoleSummary) {
    if (!canEdit) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      if (isInactiveStatus(role.status)) {
        await smsApi.enableRole(role.roleCode);
        setSuccess(`角色 ${role.roleName} 已启用`);
      } else {
        await smsApi.disableRole(role.roleCode);
        setSuccess(`角色 ${role.roleName} 已停用`);
      }
      await loadRoles();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "角色状态修改失败");
    } finally {
      setSaving(false);
    }
  }

  const columns = useMemo<SmsTableColumn<RoleRow>[]>(
    () => [
      {
        key: "role",
        title: "角色",
        width: 210,
        render: (role) => (
          <button type="button" className="text-left" onClick={() => openRoleDetail(role)}>
            <span className="block font-medium text-slate-950">{getRoleDisplayName(role)}</span>
            <span className="mt-1 block text-xs text-slate-500">{role.roleCode}</span>
          </button>
        ),
      },
      { key: "scope", title: "作用范围", width: 120, render: (role) => getRoleScopeLabel(role.roleScope) },
      { key: "users", title: "授权用户", width: 100, render: (role) => `${role.userCount} 人` },
      { key: "permissions", title: "权限点", width: 100, render: (role) => `${role.permissionCount} 个` },
      { key: "status", title: "状态", width: 90, render: (role) => <SmsStatusTag label={statusLabel(role.status)} tone={statusTone(role.status)} /> },
      {
        key: "actions",
        title: "操作",
        width: 150,
        render: (role) =>
          canEdit ? (
            <div className="flex gap-2">
              <SmsButton size="small" type="tertiary" theme="light" onClick={() => openEdit(role)}>
                编辑
              </SmsButton>
              <SmsButton size="small" type="tertiary" theme="light" disabled={saving} onClick={() => void toggleRoleStatus(role)}>
                {isInactiveStatus(role.status) ? "启用" : "停用"}
              </SmsButton>
            </div>
          ) : (
            "-"
          ),
      },
    ],
    [canEdit, saving],
  );

  return (
    <div className="space-y-5 pb-20 lg:pb-6">
      {error ? <WorkNotice tone="danger">{error}</WorkNotice> : null}
      {success ? <WorkNotice tone="success">{success}</WorkNotice> : null}

      <WorkSection className="p-0">
        <WorkSectionIntro
          title="角色权限"
          description="维护业务角色、权限范围和启用状态。这里不新增流程角色，只展示后端已有角色数据。"
          className="px-4 py-4"
          action={
            <div className="flex gap-2">
              <SmsButton theme="light" type="tertiary" icon={<RefreshCw className="size-4" />} loading={loading} disabled={saving} onClick={() => void loadRoles()}>
                刷新
              </SmsButton>
              {canEdit ? (
                <SmsButton data-testid="role-create" type="primary" theme="solid" icon={<Plus className="size-4" />} onClick={openCreate}>
                  新增角色
                </SmsButton>
              ) : null}
            </div>
          }
        />
        <SmsTableToolbar
          meta={
            <div className="flex flex-wrap gap-2">
              <span>角色 {filteredRoles.length} 个</span>
              <span>启用 {filteredRoles.filter((item) => !isInactiveStatus(item.status)).length} 个</span>
              <span>权限点 {filteredRoles.reduce((total, item) => total + item.permissionCount, 0)} 个</span>
            </div>
          }
        />
        <SmsFilterBar fields={filterFields} />
        <SmsDataTable rowKey="roleCode" columns={columns} data={filteredRoles} loading={loading} emptyText="当前没有匹配的角色。" selectedKey={selectedRoleCode} onRowSelect={openRoleDetail} />
      </WorkSection>

      <SmsActionDrawer
        open={drawerOpen}
        title={drawerMode === "edit" ? `编辑角色 ${form.roleCode}` : "新增角色"}
        description="只维护后端已有的角色编码、名称和作用范围。"
        width={560}
        submitting={saving}
        onClose={() => setDrawerOpen(false)}
        actions={
          canEdit
            ? [{ key: "save", label: drawerMode === "edit" ? "保存角色" : "创建角色", variant: "primary", loading: saving, onClick: () => void saveRole() }]
            : []
        }
      >
        <SmsDetailSection title="角色信息">
          <div className="grid gap-3">
            <SmsTextInput label="角色编码" value={form.roleCode} onChange={(roleCode) => setForm((current) => ({ ...current, roleCode }))} required disabled={drawerMode === "edit"} />
            <SmsTextInput label="角色名称" value={form.roleName} onChange={(roleName) => setForm((current) => ({ ...current, roleName }))} required />
            <SmsSelect
              label="作用范围"
              value={form.roleScope}
              onChange={(roleScope) => setForm((current) => ({ ...current, roleScope }))}
              options={[
                { label: "组织角色", value: "ORG" },
                { label: "全局角色", value: "GLOBAL" },
              ]}
              required
            />
          </div>
        </SmsDetailSection>
      </SmsActionDrawer>

      <SmsActionDrawer open={Boolean(selectedRole && detailOpen && !drawerOpen)} title={selectedRole ? getRoleDisplayName(selectedRole) : "角色详情"} width={520} onClose={() => setDetailOpen(false)}>
        {selectedRole ? (
          <SmsDetailSection title="角色详情">
            <SmsFieldGrid>
              <DetailField label="角色名称" value={getRoleDisplayName(selectedRole)} />
              <DetailField label="角色编码" value={selectedRole.roleCode} />
              <DetailField label="作用范围" value={getRoleScopeLabel(selectedRole.roleScope)} />
              <DetailField label="授权用户" value={`${selectedRole.userCount} 人`} />
              <DetailField label="权限点" value={`${selectedRole.permissionCount} 个`} />
              <DetailField label="状态" value={<SmsStatusTag label={statusLabel(selectedRole.status)} tone={statusTone(selectedRole.status)} />} />
            </SmsFieldGrid>
          </SmsDetailSection>
        ) : null}
      </SmsActionDrawer>
    </div>
  );
}

export function DictionaryConfigPage({ permissions }: BaseProps) {
  const canEdit = permissions.has(SMS_PERMISSIONS.dictEdit);
  const { error, success, setError, setSuccess, clearMessages } = useWorkMessages();
  const [types, setTypes] = useState<DictionaryTypeSummary[]>([]);
  const [items, setItems] = useState<DictionaryItem[]>([]);
  const [selectedTypeCode, setSelectedTypeCode] = useState("");
  const [selectedItemCode, setSelectedItemCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [drawer, setDrawer] = useState<"type-create" | "type-edit" | "item-create" | "item-edit" | null>(null);
  const [typeForm, setTypeForm] = useState({ dictTypeCode: "", dictTypeName: "" });
  const [itemForm, setItemForm] = useState({ code: "", name: "", value: "", sortNo: "10" });

  async function loadTypes() {
    setLoading(true);
    setError("");
    try {
      const data = await smsApi.listDictionaryTypes();
      setTypes(data);
      setSelectedTypeCode((current) => (data.some((item) => item.dictTypeCode === current) ? current : data[0]?.dictTypeCode ?? ""));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "字典类型加载失败");
    } finally {
      setLoading(false);
    }
  }

  async function loadItems(typeCode: string) {
    if (!typeCode) {
      setItems([]);
      return;
    }
    setItemsLoading(true);
    setError("");
    try {
      const data = await smsApi.listDictionaryItems(typeCode);
      setItems(data);
      setSelectedItemCode((current) => (data.some((item) => item.code === current) ? current : data[0]?.code ?? ""));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "字典项加载失败");
    } finally {
      setItemsLoading(false);
    }
  }

  useEffect(() => {
    void loadTypes();
  }, []);

  useEffect(() => {
    void loadItems(selectedTypeCode);
  }, [selectedTypeCode]);

  const selectedType = useMemo(() => types.find((item) => item.dictTypeCode === selectedTypeCode) ?? null, [selectedTypeCode, types]);
  const selectedItem = useMemo(() => items.find((item) => item.code === selectedItemCode) ?? null, [items, selectedItemCode]);
  const typeRows = useMemo<DictionaryTypeRow[]>(() => types.map((item) => ({ ...item, id: item.dictTypeCode })), [types]);
  const itemRows = useMemo<DictionaryItemRow[]>(() => items.map((item) => ({ ...item, id: item.code })), [items]);

  function openTypeForm(mode: "create" | "edit", target?: DictionaryTypeSummary | null) {
    clearMessages();
    setDrawer(mode === "create" ? "type-create" : "type-edit");
    setTypeForm({ dictTypeCode: target?.dictTypeCode ?? "", dictTypeName: target?.dictTypeName ?? "" });
  }

  function openItemForm(mode: "create" | "edit", target?: DictionaryItem | null) {
    clearMessages();
    setDrawer(mode === "create" ? "item-create" : "item-edit");
    setItemForm({ code: target?.code ?? "", name: target?.name ?? "", value: target?.value ?? "", sortNo: String((target as DictionaryItem & { sortNo?: number } | null)?.sortNo ?? 10) });
  }

  async function saveType() {
    if (!canEdit) {
      return;
    }
    if (!typeForm.dictTypeCode.trim() || !typeForm.dictTypeName.trim()) {
      setError("请填写类型编码和类型名称");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    const payload = { dictTypeCode: typeForm.dictTypeCode.trim(), dictTypeName: typeForm.dictTypeName.trim() };
    try {
      if (drawer === "type-edit") {
        await smsApi.updateDictionaryType(payload.dictTypeCode, payload);
      } else {
        await smsApi.createDictionaryType(payload);
      }
      setSelectedTypeCode(payload.dictTypeCode);
      setSuccess(`字典类型 ${payload.dictTypeName} 已保存`);
      await loadTypes();
      setDrawer(null);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "字典类型保存失败");
    } finally {
      setSaving(false);
    }
  }

  async function saveItem() {
    if (!canEdit || !selectedTypeCode) {
      return;
    }
    if (!itemForm.code.trim() || !itemForm.name.trim() || !itemForm.value.trim()) {
      setError("请填写字典项编码、名称和值");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    const payload = { code: itemForm.code.trim(), name: itemForm.name.trim(), value: itemForm.value.trim(), sortNo: Number(itemForm.sortNo) || 10 };
    try {
      if (drawer === "item-edit") {
        await smsApi.updateDictionaryItem(selectedTypeCode, payload.code, payload);
      } else {
        await smsApi.createDictionaryItem(selectedTypeCode, payload);
      }
      setSelectedItemCode(payload.code);
      setSuccess(`字典项 ${payload.name} 已保存`);
      await loadItems(selectedTypeCode);
      setDrawer(null);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "字典项保存失败");
    } finally {
      setSaving(false);
    }
  }

  async function toggleTypeStatus(type: DictionaryTypeSummary) {
    if (!canEdit) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      if (isInactiveStatus(type.status)) {
        await smsApi.enableDictionaryType(type.dictTypeCode);
      } else {
        await smsApi.disableDictionaryType(type.dictTypeCode);
      }
      setSuccess(`字典类型 ${type.dictTypeName} 状态已更新`);
      await loadTypes();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "字典类型状态修改失败");
    } finally {
      setSaving(false);
    }
  }

  async function toggleItemStatus(item: DictionaryItem) {
    if (!canEdit || !selectedTypeCode) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      if (isInactiveStatus(item.status)) {
        await smsApi.enableDictionaryItem(selectedTypeCode, item.code);
      } else {
        await smsApi.disableDictionaryItem(selectedTypeCode, item.code);
      }
      setSuccess(`字典项 ${item.name} 状态已更新`);
      await loadItems(selectedTypeCode);
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "字典项状态修改失败");
    } finally {
      setSaving(false);
    }
  }

  const typeColumns = useMemo<SmsTableColumn<DictionaryTypeRow>[]>(
    () => [
      {
        key: "type",
        title: "字典类型",
        width: 260,
        render: (type) => (
          <button type="button" className="text-left" onClick={() => setSelectedTypeCode(type.dictTypeCode)}>
            <span className="block font-medium text-slate-950">{type.dictTypeName}</span>
            <span className="mt-1 block text-xs text-slate-500">{type.dictTypeCode}</span>
          </button>
        ),
      },
      { key: "count", title: "字典项", width: 70, render: (type) => `${type.itemCount} 个` },
      { key: "status", title: "状态", width: 80, render: (type) => <SmsStatusTag label={statusLabel(type.status)} tone={statusTone(type.status)} /> },
      {
        key: "actions",
        title: "操作",
        width: 120,
        render: (type) =>
          canEdit ? (
            <div className="flex gap-2">
              <SmsButton size="small" type="tertiary" theme="light" onClick={() => openTypeForm("edit", type)}>
                编辑
              </SmsButton>
              <SmsButton size="small" type="tertiary" theme="light" disabled={saving} onClick={() => void toggleTypeStatus(type)}>
                {isInactiveStatus(type.status) ? "启用" : "停用"}
              </SmsButton>
            </div>
          ) : (
            "-"
          ),
      },
    ],
    [canEdit, saving],
  );

  const itemColumns = useMemo<SmsTableColumn<DictionaryItemRow>[]>(
    () => [
      { key: "name", title: "字典项", width: 150, render: (item) => <button type="button" className="text-left font-medium text-slate-950" onClick={() => setSelectedItemCode(item.code)}>{item.name}</button> },
      { key: "code", title: "编码", width: 120, render: (item) => item.code },
      { key: "value", title: "值", width: 130, render: (item) => item.value },
      { key: "status", title: "状态", width: 80, render: (item) => <SmsStatusTag label={statusLabel(item.status)} tone={statusTone(item.status)} /> },
      {
        key: "actions",
        title: "操作",
        width: 120,
        render: (item) =>
          canEdit ? (
            <div className="flex gap-2">
              <SmsButton size="small" type="tertiary" theme="light" onClick={() => openItemForm("edit", item)}>
                编辑
              </SmsButton>
              <SmsButton size="small" type="tertiary" theme="light" disabled={saving} onClick={() => void toggleItemStatus(item)}>
                {isInactiveStatus(item.status) ? "启用" : "停用"}
              </SmsButton>
            </div>
          ) : (
            "-"
          ),
      },
    ],
    [canEdit, saving],
  );

  return (
    <div className="space-y-5 pb-20 lg:pb-6">
      {error ? <WorkNotice tone="danger">{error}</WorkNotice> : null}
      {success ? <WorkNotice tone="success">{success}</WorkNotice> : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(360px,0.8fr)_minmax(0,1.2fr)]">
        <WorkSection className="p-0">
          <WorkSectionIntro
            title="字典类型"
            description="先选择字典类型，再维护该类型下的字典项。"
            className="px-4 py-4"
            action={
              <div className="flex gap-2">
                <SmsButton theme="light" type="tertiary" icon={<RefreshCw className="size-4" />} loading={loading} disabled={saving} onClick={() => void loadTypes()}>
                  刷新
                </SmsButton>
                {canEdit ? (
                  <SmsButton data-testid="dict-type-create" type="primary" theme="solid" icon={<Plus className="size-4" />} onClick={() => openTypeForm("create")}>
                    新增类型
                  </SmsButton>
                ) : null}
              </div>
            }
          />
          <SmsTableToolbar meta={`类型 ${types.length} 个，启用 ${types.filter((item) => !isInactiveStatus(item.status)).length} 个`} />
          <SmsDataTable rowKey="dictTypeCode" columns={typeColumns} data={typeRows} loading={loading} emptyText="当前没有字典类型。" selectedKey={selectedTypeCode} onRowSelect={(type) => setSelectedTypeCode(type.dictTypeCode)} />
        </WorkSection>

        <WorkSection className="p-0">
          <WorkSectionIntro
            title="字典项"
            description={selectedType ? `当前类型：${selectedType.dictTypeName}` : "请先选择一个字典类型。"}
            className="px-4 py-4"
            action={
              canEdit ? (
                <SmsButton data-testid="dict-item-create" type="primary" theme="solid" icon={<Plus className="size-4" />} disabled={!selectedTypeCode} onClick={() => openItemForm("create")}>
                  新增字典项
                </SmsButton>
              ) : null
            }
          />
          <SmsTableToolbar meta={`字典项 ${items.length} 个，启用 ${items.filter((item) => !isInactiveStatus(item.status)).length} 个`} />
          <SmsDataTable rowKey="code" columns={itemColumns} data={itemRows} loading={itemsLoading} emptyText="当前类型下没有字典项。" selectedKey={selectedItemCode} onRowSelect={(item) => setSelectedItemCode(item.code)} />
        </WorkSection>
      </div>

      <SmsActionDrawer
        open={drawer === "type-create" || drawer === "type-edit"}
        title={drawer === "type-edit" ? "编辑字典类型" : "新增字典类型"}
        width={520}
        submitting={saving}
        onClose={() => setDrawer(null)}
        actions={canEdit ? [{ key: "save", label: "保存类型", variant: "primary", loading: saving, onClick: () => void saveType() }] : []}
      >
        <SmsDetailSection title="类型信息">
          <div className="grid gap-3">
            <SmsTextInput label="类型编码" value={typeForm.dictTypeCode} onChange={(dictTypeCode) => setTypeForm((current) => ({ ...current, dictTypeCode }))} required disabled={drawer === "type-edit"} />
            <SmsTextInput label="类型名称" value={typeForm.dictTypeName} onChange={(dictTypeName) => setTypeForm((current) => ({ ...current, dictTypeName }))} required />
          </div>
        </SmsDetailSection>
      </SmsActionDrawer>

      <SmsActionDrawer
        open={drawer === "item-create" || drawer === "item-edit"}
        title={drawer === "item-edit" ? "编辑字典项" : "新增字典项"}
        description={selectedType ? `所属类型：${selectedType.dictTypeName}` : undefined}
        width={560}
        submitting={saving}
        onClose={() => setDrawer(null)}
        actions={canEdit ? [{ key: "save", label: "保存字典项", variant: "primary", loading: saving, onClick: () => void saveItem() }] : []}
      >
        <SmsDetailSection title="字典项信息">
          <div className="grid gap-3">
            <SmsTextInput label="字典项编码" value={itemForm.code} onChange={(code) => setItemForm((current) => ({ ...current, code }))} required disabled={drawer === "item-edit"} />
            <SmsTextInput label="字典项名称" value={itemForm.name} onChange={(name) => setItemForm((current) => ({ ...current, name }))} required />
            <SmsTextInput label="字典项值" value={itemForm.value} onChange={(value) => setItemForm((current) => ({ ...current, value }))} required />
            <SmsTextInput label="排序号" value={itemForm.sortNo} onChange={(sortNo) => setItemForm((current) => ({ ...current, sortNo }))} />
          </div>
        </SmsDetailSection>
      </SmsActionDrawer>
    </div>
  );
}

export function NumberRulesPage({ permissions }: BaseProps) {
  const canEdit = permissions.has(SMS_PERMISSIONS.numberRuleEdit);
  const { error, success, setError, setSuccess, clearMessages } = useWorkMessages();
  const [rules, setRules] = useState<NumberRuleSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedRuleCode, setSelectedRuleCode] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<"create" | "edit">("create");
  const [form, setForm] = useState({ ruleCode: "", ruleName: "", prefixValue: "", datePattern: "yyyyMM", seqLength: "4", currentSeq: "0", resetCycle: "MONTH" });

  async function loadRules() {
    setLoading(true);
    setError("");
    try {
      const data = await smsApi.listNumberRules();
      setRules(data);
      setSelectedRuleCode((current) => (data.some((item) => item.ruleCode === current) ? current : data[0]?.ruleCode ?? ""));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "编号规则加载失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadRules();
  }, []);

  const selectedRule = useMemo(() => rules.find((item) => item.ruleCode === selectedRuleCode) ?? null, [rules, selectedRuleCode]);
  const rows = useMemo<NumberRuleRow[]>(() => rules.map((item) => ({ ...item, id: item.ruleCode })), [rules]);

  function openCreate() {
    clearMessages();
    setDrawerMode("create");
    setForm({ ruleCode: "", ruleName: "", prefixValue: "", datePattern: "yyyyMM", seqLength: "4", currentSeq: "0", resetCycle: "MONTH" });
    setDrawerOpen(true);
  }

  function openEdit(rule: NumberRuleSummary) {
    clearMessages();
    setSelectedRuleCode(rule.ruleCode);
    setDrawerMode("edit");
    setForm({
      ruleCode: rule.ruleCode,
      ruleName: rule.ruleName,
      prefixValue: rule.prefixValue,
      datePattern: rule.datePattern,
      seqLength: String(rule.seqLength),
      currentSeq: String(rule.currentSeq),
      resetCycle: rule.resetCycle,
    });
    setDrawerOpen(true);
  }

  function openRuleDetail(rule: NumberRuleSummary) {
    setSelectedRuleCode(rule.ruleCode);
    setDetailOpen(true);
  }

  async function saveRule() {
    if (!canEdit) {
      return;
    }
    if (!form.ruleCode.trim() || !form.ruleName.trim() || !form.prefixValue.trim() || !form.datePattern.trim()) {
      setError("请填写规则编码、名称、前缀和日期格式");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    const payload = {
      ruleCode: form.ruleCode.trim(),
      ruleName: form.ruleName.trim(),
      prefixValue: form.prefixValue.trim(),
      datePattern: form.datePattern.trim(),
      seqLength: Number(form.seqLength) || 4,
      currentSeq: Number(form.currentSeq) || 0,
      resetCycle: form.resetCycle,
    };
    try {
      if (drawerMode === "edit") {
        await smsApi.updateNumberRule(payload.ruleCode, payload);
      } else {
        await smsApi.createNumberRule(payload);
      }
      setSelectedRuleCode(payload.ruleCode);
      setSuccess(`编号规则 ${payload.ruleName} 已保存`);
      await loadRules();
      setDrawerOpen(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "编号规则保存失败");
    } finally {
      setSaving(false);
    }
  }

  async function toggleRuleStatus(rule: NumberRuleSummary) {
    if (!canEdit) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      if (isInactiveStatus(rule.status)) {
        await smsApi.enableNumberRule(rule.ruleCode);
      } else {
        await smsApi.disableNumberRule(rule.ruleCode);
      }
      setSuccess(`编号规则 ${rule.ruleName} 状态已更新`);
      await loadRules();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "编号规则状态修改失败");
    } finally {
      setSaving(false);
    }
  }

  const columns = useMemo<SmsTableColumn<NumberRuleRow>[]>(
    () => [
      {
        key: "rule",
        title: "编号规则",
        width: 210,
        render: (rule) => (
          <button type="button" className="text-left" onClick={() => openRuleDetail(rule)}>
            <span className="block font-medium text-slate-950">{rule.ruleName}</span>
            <span className="mt-1 block text-xs text-slate-500">{rule.ruleCode}</span>
          </button>
        ),
      },
      { key: "sample", title: "样例编号", width: 170, render: (rule) => rule.sampleValue },
      { key: "prefix", title: "前缀", width: 80, render: (rule) => rule.prefixValue },
      { key: "date", title: "日期格式", width: 90, render: (rule) => rule.datePattern },
      { key: "seq", title: "流水", width: 80, render: (rule) => `${rule.currentSeq} / ${rule.seqLength} 位` },
      { key: "reset", title: "重置周期", width: 90, render: (rule) => getResetCycleLabel(rule.resetCycle) },
      { key: "status", title: "状态", width: 80, render: (rule) => <SmsStatusTag label={statusLabel(rule.status)} tone={statusTone(rule.status)} /> },
      {
        key: "actions",
        title: "操作",
        width: 120,
        render: (rule) =>
          canEdit ? (
            <div className="flex gap-2">
              <SmsButton size="small" type="tertiary" theme="light" onClick={() => openEdit(rule)}>
                编辑
              </SmsButton>
              <SmsButton size="small" type="tertiary" theme="light" disabled={saving} onClick={() => void toggleRuleStatus(rule)}>
                {isInactiveStatus(rule.status) ? "启用" : "停用"}
              </SmsButton>
            </div>
          ) : (
            "-"
          ),
      },
    ],
    [canEdit, saving],
  );

  return (
    <div className="space-y-5 pb-20 lg:pb-6">
      {error ? <WorkNotice tone="danger">{error}</WorkNotice> : null}
      {success ? <WorkNotice tone="success">{success}</WorkNotice> : null}

      <WorkSection className="p-0">
        <WorkSectionIntro
          title="编号规则"
          description="维护报告号、整改任务号等后端已有编号生成规则，保持单号口径稳定。"
          className="px-4 py-4"
          action={
            <div className="flex gap-2">
              <SmsButton theme="light" type="tertiary" icon={<RefreshCw className="size-4" />} loading={loading} disabled={saving} onClick={() => void loadRules()}>
                刷新
              </SmsButton>
              {canEdit ? (
                <SmsButton data-testid="number-rule-create" type="primary" theme="solid" icon={<Plus className="size-4" />} onClick={openCreate}>
                  新增规则
                </SmsButton>
              ) : null}
            </div>
          }
        />
        <SmsTableToolbar
          meta={
            <div className="flex flex-wrap gap-2">
              <span>规则 {rules.length} 个</span>
              <span>启用 {rules.filter((item) => !isInactiveStatus(item.status)).length} 个</span>
              <span>最大流水 {rules.reduce((maxValue, item) => Math.max(maxValue, item.currentSeq), 0)}</span>
            </div>
          }
        />
        <SmsDataTable rowKey="ruleCode" columns={columns} data={rows} loading={loading} emptyText="当前没有编号规则。" selectedKey={selectedRuleCode} onRowSelect={openRuleDetail} />
      </WorkSection>

      <SmsActionDrawer
        open={drawerOpen}
        title={drawerMode === "edit" ? `编辑规则 ${form.ruleCode}` : "新增规则"}
        width={600}
        submitting={saving}
        onClose={() => setDrawerOpen(false)}
        actions={canEdit ? [{ key: "save", label: "保存规则", variant: "primary", loading: saving, onClick: () => void saveRule() }] : []}
      >
        <SmsDetailSection title="规则信息">
          <div className="grid gap-3 md:grid-cols-2">
            <SmsTextInput label="规则编码" value={form.ruleCode} onChange={(ruleCode) => setForm((current) => ({ ...current, ruleCode }))} required disabled={drawerMode === "edit"} />
            <SmsTextInput label="规则名称" value={form.ruleName} onChange={(ruleName) => setForm((current) => ({ ...current, ruleName }))} required />
            <SmsTextInput label="编号前缀" value={form.prefixValue} onChange={(prefixValue) => setForm((current) => ({ ...current, prefixValue }))} required />
            <SmsTextInput label="日期格式" value={form.datePattern} onChange={(datePattern) => setForm((current) => ({ ...current, datePattern }))} required />
            <SmsTextInput label="流水位数" value={form.seqLength} onChange={(seqLength) => setForm((current) => ({ ...current, seqLength }))} required />
            <SmsTextInput label="当前流水号" value={form.currentSeq} onChange={(currentSeq) => setForm((current) => ({ ...current, currentSeq }))} />
            <SmsSelect
              label="重置周期"
              value={form.resetCycle}
              onChange={(resetCycle) => setForm((current) => ({ ...current, resetCycle }))}
              options={[
                { label: "按月重置", value: "MONTH" },
                { label: "按年重置", value: "YEAR" },
                { label: "不重置", value: "NONE" },
              ]}
              required
            />
          </div>
        </SmsDetailSection>
      </SmsActionDrawer>

      <SmsActionDrawer open={Boolean(selectedRule && detailOpen && !drawerOpen)} title={selectedRule?.ruleName ?? "规则详情"} width={520} onClose={() => setDetailOpen(false)}>
        {selectedRule ? (
          <SmsDetailSection title="规则详情">
            <SmsFieldGrid>
              <DetailField label="规则编码" value={selectedRule.ruleCode} />
              <DetailField label="前缀" value={selectedRule.prefixValue} />
              <DetailField label="日期格式" value={selectedRule.datePattern} />
              <DetailField label="流水位数" value={`${selectedRule.seqLength} 位`} />
              <DetailField label="当前流水号" value={String(selectedRule.currentSeq)} />
              <DetailField label="重置周期" value={getResetCycleLabel(selectedRule.resetCycle)} />
              <DetailField label="样例编号" value={selectedRule.sampleValue} />
              <DetailField label="最近更新时间" value={formatDateTime(selectedRule.updatedAt)} />
              <DetailField label="状态" value={<SmsStatusTag label={statusLabel(selectedRule.status)} tone={statusTone(selectedRule.status)} />} />
            </SmsFieldGrid>
          </SmsDetailSection>
        ) : null}
      </SmsActionDrawer>
    </div>
  );
}

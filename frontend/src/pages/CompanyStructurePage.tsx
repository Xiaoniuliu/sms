import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { RefreshCw } from "lucide-react";

import {
  SmsActionDrawer,
  SmsButton,
  SmsDataTable,
  SmsDetailSection,
  SmsFieldGrid,
  SmsFilterBar,
  SmsFormSection,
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
import { smsApi } from "@/lib/sms-api";
import type { CompanyUnitNode, UserOption } from "@/lib/sms-types";

interface StructureFormState {
  unitCode: string;
  unitName: string;
  sortNo: string;
}

interface OfficeFormState extends StructureFormState {
  departmentCode: string;
  syncSource: string;
  externalSyncId: string;
}

interface UnitRow extends Omit<CompanyUnitNode, "children"> {
  id: string;
}

interface CompanyStructurePageProps {
  permissions: Set<SmsPermission>;
}

const emptyDepartmentForm: StructureFormState = {
  unitCode: "",
  unitName: "",
  sortNo: "10",
};

const emptyOfficeForm: OfficeFormState = {
  unitCode: "",
  unitName: "",
  departmentCode: "",
  syncSource: "MANUAL",
  externalSyncId: "",
  sortNo: "10",
};

function flattenUnits(nodes: CompanyUnitNode[]): CompanyUnitNode[] {
  return nodes.flatMap((node) => [node, ...flattenUnits(node.children ?? [])]);
}

function toUnitRow(unit: CompanyUnitNode): UnitRow {
  return {
    id: unit.unitCode,
    unitCode: unit.unitCode,
    unitName: unit.unitName,
    unitType: unit.unitType,
    parentUnitCode: unit.parentUnitCode,
    parentUnitName: unit.parentUnitName,
    syncSource: unit.syncSource,
    externalSyncId: unit.externalSyncId,
    departmentLeaderUserId: unit.departmentLeaderUserId,
    officeLeaderUserId: unit.officeLeaderUserId,
    sortNo: unit.sortNo,
    status: unit.status,
  };
}

function getUnitTypeLabel(unitType: string) {
  switch ((unitType || "").toUpperCase()) {
    case "COMPANY":
      return "公司";
    case "DEPARTMENT":
      return "部门";
    case "OFFICE":
      return "处室";
    default:
      return unitType || "未定义";
  }
}

function getSyncSourceLabel(syncSource: string) {
  switch ((syncSource || "").toUpperCase()) {
    case "DINGTALK":
      return "钉钉同步";
    case "MANUAL":
      return "手工维护";
    default:
      return syncSource || "未设置";
  }
}

function statusTone(status?: string | null): SmsStatusTone {
  if ((status || "").toUpperCase() === "A") {
    return "success";
  }
  if ((status || "").toUpperCase() === "I") {
    return "danger";
  }
  return "default";
}

function statusLabel(status?: string | null) {
  if ((status || "").toUpperCase() === "A") {
    return "启用";
  }
  if ((status || "").toUpperCase() === "I") {
    return "停用";
  }
  return status || "-";
}

function withEmptyOption(label: string, options: SmsOption[]): SmsOption[] {
  return [{ label, value: "" }, ...options];
}

function DetailField({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className="mt-1 text-sm font-medium text-slate-950">{value}</div>
    </div>
  );
}

export function CompanyStructurePage({ permissions }: CompanyStructurePageProps) {
  const canEdit = permissions.has(SMS_PERMISSIONS.orgEdit);
  const [tree, setTree] = useState<CompanyUnitNode[]>([]);
  const [departments, setDepartments] = useState<CompanyUnitNode[]>([]);
  const [offices, setOffices] = useState<CompanyUnitNode[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [unitFilter, setUnitFilter] = useState("ALL");
  const [keyword, setKeyword] = useState("");
  const [departmentForm, setDepartmentForm] = useState<StructureFormState>(emptyDepartmentForm);
  const [officeForm, setOfficeForm] = useState<OfficeFormState>(emptyOfficeForm);
  const [departmentEditCode, setDepartmentEditCode] = useState("");
  const [officeEditCode, setOfficeEditCode] = useState("");
  const [selectedUnit, setSelectedUnit] = useState<UnitRow | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [departmentLeaderSelection, setDepartmentLeaderSelection] = useState<Record<string, string>>({});
  const [officeLeaderSelection, setOfficeLeaderSelection] = useState<Record<string, string>>({});
  const [officeDepartmentSelection, setOfficeDepartmentSelection] = useState<Record<string, string>>({});

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const [treeData, departmentData, officeData, userData] = await Promise.all([
        smsApi.listCompanyStructure(),
        smsApi.listDepartments(),
        smsApi.listOffices(),
        smsApi.listUsers(),
      ]);
      setTree(treeData);
      setDepartments(departmentData);
      setOffices(officeData);
      setUsers(userData);
      setDepartmentLeaderSelection(
        Object.fromEntries(departmentData.map((item) => [item.unitCode, item.departmentLeaderUserId ? String(item.departmentLeaderUserId) : ""])),
      );
      setOfficeLeaderSelection(
        Object.fromEntries(officeData.map((item) => [item.unitCode, item.officeLeaderUserId ? String(item.officeLeaderUserId) : ""])),
      );
      setOfficeDepartmentSelection(Object.fromEntries(officeData.map((item) => [item.unitCode, item.parentUnitCode || ""])));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "公司结构加载失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  function beginSaving() {
    if (savingRef.current) {
      return false;
    }
    savingRef.current = true;
    setSaving(true);
    return true;
  }

  function endSaving() {
    savingRef.current = false;
    setSaving(false);
  }

  const allUnits = useMemo(() => flattenUnits(tree), [tree]);
  const leaderNameById = useMemo(() => new Map(users.map((user) => [String(user.userId), `${user.displayName}（${user.username}）`])), [users]);
  const departmentLeaderCandidates = useMemo(
    () => users.filter((user) => (user.roles ?? []).includes("DEPARTMENT_MANAGER") && user.status !== "DISABLED" && user.status !== "I"),
    [users],
  );
  const officeLeaderCandidates = useMemo(
    () => users.filter((user) => (user.roles ?? []).includes("OFFICE_LEADER") && user.status !== "DISABLED" && user.status !== "I"),
    [users],
  );

  const departmentOptions = useMemo(
    () => withEmptyOption("选择所属部门", departments.map((department) => ({ label: `${department.unitName}（${department.unitCode}）`, value: department.unitCode }))),
    [departments],
  );
  const departmentLeaderOptions = useMemo(
    () => withEmptyOption("选择部门负责人", departmentLeaderCandidates.map((user) => ({ label: `${user.displayName}（${user.username}）`, value: String(user.userId) }))),
    [departmentLeaderCandidates],
  );
  const officeLeaderOptions = useMemo(
    () => withEmptyOption("选择处室负责人", officeLeaderCandidates.map((user) => ({ label: `${user.displayName}（${user.username}）`, value: String(user.userId) }))),
    [officeLeaderCandidates],
  );

  const filterFields = useMemo<SmsFilterField[]>(
    () => [
      { type: "search", key: "keyword", label: "关键字", value: keyword, placeholder: "单位名称、编码、上级单位", onChange: setKeyword },
      {
        type: "select",
        key: "unitType",
        label: "类型",
        value: unitFilter,
        options: [
          { label: "全部类型", value: "ALL" },
          { label: "公司", value: "COMPANY" },
          { label: "部门", value: "DEPARTMENT" },
          { label: "处室", value: "OFFICE" },
        ],
        onChange: setUnitFilter,
      },
    ],
    [keyword, unitFilter],
  );

  const filteredUnits = useMemo<UnitRow[]>(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();
    return allUnits
      .filter((unit) => unitFilter === "ALL" || unit.unitType === unitFilter)
      .filter((unit) => {
        if (!normalizedKeyword) {
          return true;
        }
        return [unit.unitCode, unit.unitName, unit.parentUnitName, unit.externalSyncId].join(" ").toLowerCase().includes(normalizedKeyword);
      })
      .map(toUnitRow);
  }, [allUnits, keyword, unitFilter]);

  async function saveDepartment() {
    if (!departmentForm.unitCode.trim() || !departmentForm.unitName.trim()) {
      setError("请填写部门编码和部门名称");
      return;
    }
    if (!beginSaving()) {
      return;
    }
    setError("");
    setSuccess("");
    try {
      const payload = {
        unitCode: departmentForm.unitCode.trim(),
        unitName: departmentForm.unitName.trim(),
        sortNo: Number(departmentForm.sortNo || "0"),
      };
      if (departmentEditCode) {
        await smsApi.updateDepartment(departmentEditCode, payload);
        setSuccess(`部门 ${departmentEditCode} 已更新`);
      } else {
        await smsApi.createDepartment(payload);
        setSuccess(`部门 ${payload.unitCode} 已创建`);
      }
      setDepartmentEditCode("");
      setDepartmentForm(emptyDepartmentForm);
      await loadData();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "部门保存失败");
    } finally {
      endSaving();
    }
  }

  async function saveOffice() {
    if (!officeForm.unitCode.trim() || !officeForm.unitName.trim() || !officeForm.departmentCode.trim()) {
      setError("请填写处室编码、处室名称和所属部门");
      return;
    }
    if (!beginSaving()) {
      return;
    }
    setError("");
    setSuccess("");
    try {
      const payload = {
        unitCode: officeForm.unitCode.trim(),
        unitName: officeForm.unitName.trim(),
        departmentCode: officeForm.departmentCode.trim(),
        syncSource: officeForm.syncSource || "MANUAL",
        externalSyncId: officeForm.externalSyncId.trim(),
        sortNo: Number(officeForm.sortNo || "0"),
      };
      if (officeEditCode) {
        await smsApi.updateOffice(officeEditCode, payload);
        setSuccess(`处室 ${officeEditCode} 已更新`);
      } else {
        await smsApi.createOffice(payload);
        setSuccess(`处室 ${payload.unitCode} 已创建`);
      }
      setOfficeEditCode("");
      setOfficeForm(emptyOfficeForm);
      await loadData();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "处室保存失败");
    } finally {
      endSaving();
    }
  }

  async function assignDepartmentLeader(departmentCode: string) {
    const userId = departmentLeaderSelection[departmentCode];
    const user = users.find((item) => String(item.userId) === userId);
    if (!user) {
      setError("请先选择部门负责人");
      return;
    }
    if (!beginSaving()) {
      return;
    }
    setError("");
    setSuccess("");
    try {
      await smsApi.assignDepartmentLeader(departmentCode, user.username);
      setSuccess(`部门 ${departmentCode} 已绑定负责人 ${user.displayName}`);
      await loadData();
    } catch (assignError) {
      setError(assignError instanceof Error ? assignError.message : "部门负责人绑定失败");
    } finally {
      endSaving();
    }
  }

  async function assignOfficeLeader(officeCode: string) {
    const userId = officeLeaderSelection[officeCode];
    const user = users.find((item) => String(item.userId) === userId);
    if (!user) {
      setError("请先选择处室负责人");
      return;
    }
    if (!beginSaving()) {
      return;
    }
    setError("");
    setSuccess("");
    try {
      await smsApi.assignOfficeLeader(officeCode, user.username);
      setSuccess(`处室 ${officeCode} 已绑定负责人 ${user.displayName}`);
      await loadData();
    } catch (assignError) {
      setError(assignError instanceof Error ? assignError.message : "处室负责人绑定失败");
    } finally {
      endSaving();
    }
  }

  async function assignOfficeToDepartment(officeCode: string) {
    const departmentCode = officeDepartmentSelection[officeCode];
    if (!departmentCode) {
      setError("请先选择目标部门");
      return;
    }
    if (!beginSaving()) {
      return;
    }
    setError("");
    setSuccess("");
    try {
      await smsApi.assignOfficeToDepartment(officeCode, departmentCode);
      setSuccess(`处室 ${officeCode} 已纳入部门 ${departmentCode}`);
      await loadData();
    } catch (assignError) {
      setError(assignError instanceof Error ? assignError.message : "处室归属调整失败");
    } finally {
      endSaving();
    }
  }

  function startEditDepartment(item: UnitRow) {
    setDepartmentEditCode(item.unitCode);
    setDepartmentForm({
      unitCode: item.unitCode,
      unitName: item.unitName,
      sortNo: String(item.sortNo ?? 0),
    });
  }

  function startEditOffice(item: UnitRow) {
    setOfficeEditCode(item.unitCode);
    setOfficeForm({
      unitCode: item.unitCode,
      unitName: item.unitName,
      departmentCode: item.parentUnitCode || "",
      syncSource: item.syncSource || "MANUAL",
      externalSyncId: item.externalSyncId || "",
      sortNo: String(item.sortNo ?? 0),
    });
  }

  function openUnitDetail(unit: UnitRow) {
    setSelectedUnit(unit);
    setDetailOpen(true);
  }

  const unitColumns = useMemo<SmsTableColumn<UnitRow>[]>(
    () => [
      {
        key: "unit",
        title: "单位",
        width: 280,
        render: (unit) => (
          <button
            type="button"
            data-testid={`company-unit-row-${unit.unitCode}`}
            className="text-left"
            onClick={(event) => {
              event.stopPropagation();
              openUnitDetail(unit);
            }}
          >
            <span className="block font-medium text-slate-950">{unit.unitName}</span>
            <span className="mt-1 block text-xs text-slate-500">{unit.unitCode}</span>
          </button>
        ),
      },
      {
        key: "unitType",
        title: "类型",
        width: 100,
        render: (unit) => getUnitTypeLabel(unit.unitType),
      },
      {
        key: "parent",
        title: "上级",
        width: 180,
        render: (unit) => unit.parentUnitName || unit.parentUnitCode || "-",
      },
      {
        key: "sync",
        title: "来源",
        width: 120,
        render: (unit) => getSyncSourceLabel(unit.syncSource),
      },
      {
        key: "leader",
        title: "负责人",
        width: 180,
        render: (unit) => {
          const leaderId = unit.unitType === "DEPARTMENT" ? unit.departmentLeaderUserId : unit.officeLeaderUserId;
          return leaderNameById.get(String(leaderId)) || "-";
        },
      },
      {
        key: "status",
        title: "状态",
        width: 100,
        render: (unit) => <SmsStatusTag label={statusLabel(unit.status)} tone={statusTone(unit.status)} />,
      },
      {
        key: "sort",
        title: "排序",
        width: 80,
        render: (unit) => unit.sortNo ?? "-",
      },
    ],
    [leaderNameById],
  );

  return (
    <div className="space-y-5 pb-20 lg:pb-6">
      {error ? <WorkNotice tone="danger">{error}</WorkNotice> : null}
      {success ? <WorkNotice tone="success">{success}</WorkNotice> : null}

      <WorkSection className="p-0">
        <WorkSectionIntro
          title="公司结构"
          description="统一维护公司、部门、处室和负责人归属，为报告流转、部门接收和责任划分提供基础数据。"
          className="px-4 py-4"
          action={
            <SmsButton theme="light" type="tertiary" icon={<RefreshCw className="size-4" />} loading={loading} disabled={saving} onClick={() => void loadData()}>
              刷新
            </SmsButton>
          }
        />
        <SmsTableToolbar
          meta={
            <div className="flex flex-wrap gap-2">
              <span>公司 {allUnits.filter((item) => item.unitType === "COMPANY").length} 个</span>
              <span>部门 {departments.length} 个</span>
              <span>处室 {offices.length} 个</span>
              <span>用户 {users.length} 个</span>
            </div>
          }
        />
        <SmsFilterBar fields={filterFields} />
        <SmsDataTable
          rowKey="unitCode"
          columns={unitColumns}
          data={filteredUnits}
          loading={loading}
          emptyText="当前没有匹配的组织节点。"
          selectedKey={selectedUnit?.unitCode}
          onRowSelect={(unit) => openUnitDetail(unit)}
        />
      </WorkSection>

      <WorkSection>
        <WorkSectionIntro title="部门与处室维护" description="只保留后端已有的新增、编辑、绑定负责人和处室归属调整能力。" />
        <div className="mt-4 grid gap-5 xl:grid-cols-2">
          <SmsFormSection title={departmentEditCode ? `编辑部门 ${departmentEditCode}` : "新增部门"} description="系统第二层为部门，处室归属和负责人绑定都以部门结构为准。">
            <div className="grid gap-3 md:grid-cols-3">
              <SmsTextInput label="部门编码" value={departmentForm.unitCode} onChange={(unitCode) => setDepartmentForm((current) => ({ ...current, unitCode }))} placeholder="填写部门编码" testId="department-form-unit-code" disabled={Boolean(departmentEditCode)} />
              <SmsTextInput label="部门名称" value={departmentForm.unitName} onChange={(unitName) => setDepartmentForm((current) => ({ ...current, unitName }))} placeholder="填写部门名称" testId="department-form-unit-name" />
              <SmsTextInput label="排序" value={departmentForm.sortNo} onChange={(sortNo) => setDepartmentForm((current) => ({ ...current, sortNo }))} placeholder="填写排序号" testId="department-form-sort-no" />
            </div>
            {canEdit ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <SmsButton data-testid="department-form-submit" type="primary" theme="solid" loading={saving} disabled={saving} onClick={() => void saveDepartment()}>
                  {departmentEditCode ? "保存部门" : "创建部门"}
                </SmsButton>
                {departmentEditCode ? (
                  <SmsButton
                    type="tertiary"
                    theme="light"
                    disabled={saving}
                    onClick={() => {
                      setDepartmentEditCode("");
                      setDepartmentForm(emptyDepartmentForm);
                    }}
                  >
                    取消编辑
                  </SmsButton>
                ) : null}
              </div>
            ) : null}
          </SmsFormSection>

          <SmsFormSection title={officeEditCode ? `编辑处室 ${officeEditCode}` : "新增处室"} description="处室可手工维护，也可承接钉钉同步节点；处室始终纳入某个部门。">
            <div className="grid gap-3 md:grid-cols-3">
              <SmsTextInput label="处室编码" value={officeForm.unitCode} onChange={(unitCode) => setOfficeForm((current) => ({ ...current, unitCode }))} placeholder="填写处室编码" testId="office-form-unit-code" disabled={Boolean(officeEditCode)} />
              <SmsTextInput label="处室名称" value={officeForm.unitName} onChange={(unitName) => setOfficeForm((current) => ({ ...current, unitName }))} placeholder="填写处室名称" testId="office-form-unit-name" />
              <SmsSelect label="所属部门" value={officeForm.departmentCode} onChange={(departmentCode) => setOfficeForm((current) => ({ ...current, departmentCode }))} options={departmentOptions} testId="office-form-department-code" />
              <SmsTextInput label="排序" value={officeForm.sortNo} onChange={(sortNo) => setOfficeForm((current) => ({ ...current, sortNo }))} placeholder="填写排序号" testId="office-form-sort-no" />
              <SmsSelect
                label="同步来源"
                value={officeForm.syncSource}
                onChange={(syncSource) => setOfficeForm((current) => ({ ...current, syncSource }))}
                options={[
                  { label: "手工维护", value: "MANUAL" },
                  { label: "钉钉同步", value: "DINGTALK" },
                ]}
                testId="office-form-sync-source"
              />
              <SmsTextInput label="外部同步编码" value={officeForm.externalSyncId} onChange={(externalSyncId) => setOfficeForm((current) => ({ ...current, externalSyncId }))} placeholder="可选" testId="office-form-external-sync-id" />
            </div>
            {canEdit ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <SmsButton data-testid="office-form-submit" type="primary" theme="solid" loading={saving} disabled={saving} onClick={() => void saveOffice()}>
                  {officeEditCode ? "保存处室" : "创建处室"}
                </SmsButton>
                {officeEditCode ? (
                  <SmsButton
                    type="tertiary"
                    theme="light"
                    disabled={saving}
                    onClick={() => {
                      setOfficeEditCode("");
                      setOfficeForm(emptyOfficeForm);
                    }}
                  >
                    取消编辑
                  </SmsButton>
                ) : null}
              </div>
            ) : null}
          </SmsFormSection>
        </div>
      </WorkSection>

      <SmsActionDrawer
        open={detailOpen}
        title={selectedUnit?.unitName ?? "组织详情"}
        description={selectedUnit ? `${selectedUnit.unitCode} / ${getUnitTypeLabel(selectedUnit.unitType)}` : "请选择组织节点"}
        width={760}
        submitting={saving}
        onClose={() => setDetailOpen(false)}
      >
        {!selectedUnit ? <WorkNotice>请选择组织节点查看详情。</WorkNotice> : null}
        {selectedUnit ? (
          <>
            <SmsDetailSection title="基础信息">
              <SmsFieldGrid>
                <DetailField label="单位名称" value={selectedUnit.unitName} />
                <DetailField label="单位编码" value={selectedUnit.unitCode} />
                <DetailField label="单位类型" value={getUnitTypeLabel(selectedUnit.unitType)} />
                <DetailField label="上级单位" value={selectedUnit.parentUnitName || selectedUnit.parentUnitCode || "-"} />
                <DetailField label="同步来源" value={getSyncSourceLabel(selectedUnit.syncSource)} />
                <DetailField label="外部同步编码" value={selectedUnit.externalSyncId || "-"} />
                <DetailField label="排序" value={selectedUnit.sortNo ?? "-"} />
                <DetailField label="状态" value={<SmsStatusTag label={statusLabel(selectedUnit.status)} tone={statusTone(selectedUnit.status)} />} />
              </SmsFieldGrid>
            </SmsDetailSection>

            {selectedUnit.unitType === "DEPARTMENT" ? (
              <SmsDetailSection title="部门负责人">
                <SmsSelect
                  label="负责人"
                  value={departmentLeaderSelection[selectedUnit.unitCode] ?? ""}
                  onChange={(userId) => setDepartmentLeaderSelection((current) => ({ ...current, [selectedUnit.unitCode]: userId }))}
                  options={departmentLeaderOptions}
                  testId={`department-leader-select-${selectedUnit.unitCode}`}
                />
                {canEdit ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <SmsButton data-testid={`department-leader-submit-${selectedUnit.unitCode}`} type="primary" theme="solid" loading={saving} disabled={saving} onClick={() => void assignDepartmentLeader(selectedUnit.unitCode)}>
                      绑定负责人
                    </SmsButton>
                    <SmsButton type="tertiary" theme="light" disabled={saving} onClick={() => startEditDepartment(selectedUnit)}>
                      编辑部门
                    </SmsButton>
                  </div>
                ) : null}
              </SmsDetailSection>
            ) : null}

            {selectedUnit.unitType === "OFFICE" ? (
              <>
                <SmsDetailSection title="处室负责人">
                  <SmsSelect
                    label="负责人"
                    value={officeLeaderSelection[selectedUnit.unitCode] ?? ""}
                    onChange={(userId) => setOfficeLeaderSelection((current) => ({ ...current, [selectedUnit.unitCode]: userId }))}
                    options={officeLeaderOptions}
                    testId={`office-leader-select-${selectedUnit.unitCode}`}
                  />
                  {canEdit ? (
                    <SmsButton data-testid={`office-leader-submit-${selectedUnit.unitCode}`} className="mt-3" type="primary" theme="solid" loading={saving} disabled={saving} onClick={() => void assignOfficeLeader(selectedUnit.unitCode)}>
                      绑定负责人
                    </SmsButton>
                  ) : null}
                </SmsDetailSection>
                <SmsDetailSection title="处室归属">
                  <SmsSelect
                    label="目标部门"
                    value={officeDepartmentSelection[selectedUnit.unitCode] ?? ""}
                    onChange={(departmentCode) => setOfficeDepartmentSelection((current) => ({ ...current, [selectedUnit.unitCode]: departmentCode }))}
                    options={departmentOptions}
                    testId={`office-department-select-${selectedUnit.unitCode}`}
                  />
                  {canEdit ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <SmsButton data-testid={`office-department-submit-${selectedUnit.unitCode}`} type="primary" theme="solid" loading={saving} disabled={saving} onClick={() => void assignOfficeToDepartment(selectedUnit.unitCode)}>
                        纳入部门
                      </SmsButton>
                      <SmsButton type="tertiary" theme="light" disabled={saving} onClick={() => startEditOffice(selectedUnit)}>
                        编辑处室
                      </SmsButton>
                    </div>
                  ) : null}
                </SmsDetailSection>
              </>
            ) : null}
          </>
        ) : null}
      </SmsActionDrawer>
    </div>
  );
}

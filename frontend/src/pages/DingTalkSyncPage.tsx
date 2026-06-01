import { useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";

import {
  SmsActionDrawer,
  SmsButton,
  SmsDataTable,
  SmsDetailSection,
  SmsFieldGrid,
  SmsSelect,
  SmsStatusTag,
  SmsTableToolbar,
  type SmsOption,
  type SmsStatusTone,
  type SmsTableColumn,
} from "@/components/sms";
import { WorkNotice, WorkSection, WorkSectionIntro } from "@/components/sms/work-surface";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { smsApi } from "@/lib/sms-api";
import type { CompanyUnitNode, DingTalkSyncNode, UserOption } from "@/lib/sms-types";

type DingTalkSyncRow = DingTalkSyncNode & {
  id: string;
};

type MappingDrawerState = {
  open: boolean;
  node: DingTalkSyncNode | null;
  targetValue: string;
};

function flattenUnits(nodes: CompanyUnitNode[]): CompanyUnitNode[] {
  return nodes.flatMap((node) => [node, ...flattenUnits(node.children ?? [])]);
}

function toTestIdSuffix(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, "-");
}

function isUserNode(node?: DingTalkSyncNode | null) {
  return (node?.nodeType || "").toUpperCase() === "USER";
}

function getNodeTypeLabel(nodeType: string) {
  return (nodeType || "").toUpperCase() === "USER" ? "人员节点" : "部门节点";
}

function getMappingStatusLabel(status: string) {
  switch ((status || "").toUpperCase()) {
    case "BOUND":
      return "已绑定";
    case "UNBOUND":
      return "未绑定";
    default:
      return status || "未知";
  }
}

function getMappingStatusTone(status: string): SmsStatusTone {
  return (status || "").toUpperCase() === "BOUND" ? "success" : "warning";
}

function DetailItem({ label, value }: { label: string; value?: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-slate-900">{value || "-"}</p>
    </div>
  );
}

interface DingTalkSyncPageProps {
  permissions: Set<SmsPermission>;
}

export function DingTalkSyncPage({ permissions }: DingTalkSyncPageProps) {
  const canRunSync = permissions.has(SMS_PERMISSIONS.dingTalkSyncRun);
  const canBind = permissions.has(SMS_PERMISSIONS.dingTalkSyncBind);

  const [nodes, setNodes] = useState<DingTalkSyncNode[]>([]);
  const [structure, setStructure] = useState<CompanyUnitNode[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [optionLoading, setOptionLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [drawerState, setDrawerState] = useState<MappingDrawerState>({
    open: false,
    node: null,
    targetValue: "",
  });

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const nodeData = await smsApi.listDingTalkSyncNodes();
      setNodes(nodeData);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "钉钉同步数据加载失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const offices = useMemo(() => flattenUnits(structure).filter((item) => item.unitType === "OFFICE"), [structure]);
  const departmentRows = useMemo<DingTalkSyncRow[]>(
    () => nodes.filter((node) => !isUserNode(node)).map((node) => ({ ...node, id: node.externalNodeId })),
    [nodes],
  );
  const userRows = useMemo<DingTalkSyncRow[]>(
    () => nodes.filter((node) => isUserNode(node)).map((node) => ({ ...node, id: node.externalNodeId })),
    [nodes],
  );
  const officeOptions = useMemo<SmsOption[]>(
    () => offices.map((office) => ({ label: `${office.unitName}（${office.unitCode}）`, value: office.unitCode })),
    [offices],
  );
  const userOptions = useMemo<SmsOption[]>(
    () => users.map((user) => ({ label: `${user.displayName}（${user.username}）`, value: user.username })),
    [users],
  );

  async function loadMappingOptions(node: DingTalkSyncNode) {
    if (!canBind) {
      return;
    }
    const needUsers = isUserNode(node) && users.length === 0;
    const needStructure = !isUserNode(node) && structure.length === 0;
    if (!needUsers && !needStructure) {
      return;
    }

    setOptionLoading(true);
    setError("");
    try {
      if (needUsers) {
        setUsers(await smsApi.listUsers());
      } else if (needStructure) {
        setStructure(await smsApi.listCompanyStructure());
      }
    } catch (optionError) {
      setError(optionError instanceof Error ? optionError.message : "映射候选数据加载失败");
    } finally {
      setOptionLoading(false);
    }
  }

  async function openMappingDrawer(node: DingTalkSyncNode) {
    setDrawerState({
      open: true,
      node,
      targetValue: isUserNode(node) ? node.mappedUsername || "" : node.mappedUnitCode || "",
    });
    await loadMappingOptions(node);
  }

  async function runFullSync() {
    setSyncing(true);
    setError("");
    setSuccess("");
    try {
      const result = (await smsApi.syncDingTalkFull()) as { syncBatchNo?: string; departmentCount?: number; userCount?: number };
      setSuccess(`全量同步已完成，批次 ${result.syncBatchNo || "-"}，部门节点 ${result.departmentCount ?? 0}，人员节点 ${result.userCount ?? 0}`);
      await loadData();
    } catch (syncError) {
      setError(syncError instanceof Error ? syncError.message : "钉钉全量同步失败");
    } finally {
      setSyncing(false);
    }
  }

  async function bindCurrentNode() {
    const node = drawerState.node;
    if (!node) {
      return;
    }
    if (!drawerState.targetValue) {
      setError(isUserNode(node) ? "请先选择要绑定的用户" : "请先选择要绑定的处室");
      return;
    }

    setSyncing(true);
    setError("");
    setSuccess("");
    try {
      if (isUserNode(node)) {
        await smsApi.bindDingTalkUser(node.externalNodeId, drawerState.targetValue);
        setSuccess(`同步节点 ${node.externalNodeId} 已绑定到用户 ${drawerState.targetValue}`);
      } else {
        await smsApi.bindDingTalkOffice(node.externalNodeId, drawerState.targetValue);
        setSuccess(`同步节点 ${node.externalNodeId} 已绑定到处室 ${drawerState.targetValue}`);
      }
      setDrawerState((current) => ({ ...current, open: false }));
      await loadData();
    } catch (bindError) {
      setError(bindError instanceof Error ? bindError.message : "映射绑定失败");
    } finally {
      setSyncing(false);
    }
  }

  function buildColumns(type: "department" | "user"): SmsTableColumn<DingTalkSyncRow>[] {
    return [
      {
        key: "node",
        title: type === "department" ? "部门节点" : "人员节点",
        width: 280,
        render: (node) => (
          <div data-testid={`dingtalk-${type}-row-${toTestIdSuffix(node.externalNodeId)}`}>
            <p className="font-medium text-slate-950">{node.nodeName}</p>
            <p className="mt-1 text-xs text-slate-500">{node.externalNodeId}</p>
          </div>
        ),
      },
      {
        key: "nodeType",
        title: "节点类型",
        width: 120,
        render: (node) => getNodeTypeLabel(node.nodeType),
      },
      {
        key: "mappingStatus",
        title: "映射状态",
        width: 120,
        render: (node) => <SmsStatusTag label={getMappingStatusLabel(node.mappingStatus)} tone={getMappingStatusTone(node.mappingStatus)} />,
      },
      {
        key: "mappedTarget",
        title: type === "department" ? "当前映射处室" : "当前映射用户",
        render: (node) => (type === "department" ? node.mappedUnitCode || "未绑定" : node.mappedUsername || "未绑定"),
      },
      {
        key: "action",
        title: "操作",
        width: 120,
        render: (node) =>
          canBind ? (
            <SmsButton
              data-testid={`dingtalk-${type === "department" ? "office" : "user"}-open-${toTestIdSuffix(node.externalNodeId)}`}
              size="small"
              theme="light"
              type="primary"
              onClick={(event) => {
                event.stopPropagation();
                void openMappingDrawer(node);
              }}
            >
              {type === "department" ? "映射处室" : "映射用户"}
            </SmsButton>
          ) : (
            "-"
          ),
      },
    ];
  }

  const currentNode = drawerState.node;
  const currentNodeIsUser = isUserNode(currentNode);
  const currentSuffix = currentNode ? toTestIdSuffix(currentNode.externalNodeId) : "";

  return (
    <div className="space-y-4 pb-20 lg:pb-6">
      <WorkSection>
        <WorkSectionIntro
          title="钉钉同步与映射纳入"
          description="查看同步节点，并将钉钉部门、人员映射到系统处室和用户。"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <SmsButton onClick={() => void loadData()} disabled={loading || syncing} theme="light">
                <RefreshCw className="mr-1 size-4" />
                刷新
              </SmsButton>
              {canRunSync ? (
                <SmsButton data-testid="dingtalk-sync-run" onClick={() => void runFullSync()} disabled={syncing} loading={syncing} type="primary">
                  执行全量同步
                </SmsButton>
              ) : null}
            </div>
          }
        />
      </WorkSection>

      <section className="grid border-y border-slate-200 bg-white md:grid-cols-3">
        {[
          { label: "同步节点", value: nodes.length },
          { label: "部门节点", value: departmentRows.length },
          { label: "人员节点", value: userRows.length },
        ].map((item) => (
          <div key={item.label} className="border-b border-slate-200 px-4 py-3 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0">
            <p className="text-xs font-medium text-slate-500">{item.label}</p>
            <p className="mt-1 text-2xl font-semibold text-slate-950">{item.value}</p>
          </div>
        ))}
      </section>

      {error ? <WorkNotice tone="danger">{error}</WorkNotice> : null}
      {success ? <WorkNotice tone="success">{success}</WorkNotice> : null}

      <div className="grid gap-4 xl:grid-cols-2">
        <WorkSection className="p-0">
          <WorkSectionIntro title="部门节点" description="部门节点映射到系统处室。" className="px-4 py-4" />
          <SmsTableToolbar meta={`共 ${departmentRows.length} 个部门节点`} />
          <SmsDataTable rowKey="id" columns={buildColumns("department")} data={departmentRows} loading={loading} emptyText="当前还没有部门节点，请先执行全量同步。" />
        </WorkSection>

        <WorkSection className="p-0">
          <WorkSectionIntro title="人员节点" description="人员节点映射到系统用户。" className="px-4 py-4" />
          <SmsTableToolbar meta={`共 ${userRows.length} 个人员节点`} />
          <SmsDataTable rowKey="id" columns={buildColumns("user")} data={userRows} loading={loading} emptyText="当前还没有人员节点，请先执行全量同步。" />
        </WorkSection>
      </div>

      <SmsActionDrawer
        open={drawerState.open}
        title={currentNodeIsUser ? "映射人员节点" : "映射部门节点"}
        description={currentNode ? `外部编码：${currentNode.externalNodeId}` : undefined}
        width={620}
        submitting={syncing}
        onClose={() => setDrawerState((current) => ({ ...current, open: false }))}
        actions={
          currentNode && canBind
            ? [
                {
                  key: "bind",
                  label: currentNodeIsUser ? "绑定用户" : "绑定处室",
                  testId: `dingtalk-${currentNodeIsUser ? "user" : "office"}-submit-${currentSuffix}`,
                  variant: "primary",
                  disabled: !drawerState.targetValue || optionLoading,
                  loading: syncing,
                  onClick: () => void bindCurrentNode(),
                },
              ]
            : []
        }
      >
        {currentNode ? (
          <>
            <SmsDetailSection title="节点信息" description="只展示当前同步节点和已有映射，不增加同步策略配置。">
              <SmsFieldGrid>
                <DetailItem label="节点名称" value={currentNode.nodeName} />
                <DetailItem label="节点类型" value={getNodeTypeLabel(currentNode.nodeType)} />
                <DetailItem label="映射状态" value={getMappingStatusLabel(currentNode.mappingStatus)} />
                <DetailItem label="当前映射" value={currentNodeIsUser ? currentNode.mappedUsername || "未绑定" : currentNode.mappedUnitCode || "未绑定"} />
              </SmsFieldGrid>
            </SmsDetailSection>

            <SmsSelect
              label={currentNodeIsUser ? "绑定到系统用户" : "绑定到系统处室"}
              required
              value={drawerState.targetValue}
              onChange={(targetValue) => setDrawerState((current) => ({ ...current, targetValue }))}
              options={currentNodeIsUser ? userOptions : officeOptions}
              placeholder={currentNodeIsUser ? "选择要绑定的用户" : "选择要绑定的处室"}
              loading={optionLoading}
              disabled={optionLoading || syncing}
              testId={`dingtalk-${currentNodeIsUser ? "user" : "office"}-select-${currentSuffix}`}
            />
          </>
        ) : (
          <WorkNotice>请选择一个同步节点。</WorkNotice>
        )}
      </SmsActionDrawer>
    </div>
  );
}

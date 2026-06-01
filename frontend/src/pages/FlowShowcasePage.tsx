import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, FileCode2, FolderOpen, Workflow } from "lucide-react";

import { SmsButton } from "@/components/sms";
import { WorkNotice, WorkSection, WorkSectionIntro } from "@/components/sms/work-surface";

interface FlowDiagram {
  id: string;
  title: string;
  source: string;
  sourceFile: string;
  sourceSection: string;
  description: string;
  tags: string[];
  mermaid: string;
}

const diagrams: FlowDiagram[] = [
  {
    id: "phase1-report-rectification",
    title: "一期：报告与整改闭环主流程",
    source: "docs/sms-phase1-api-design.md / docs/sms-phase2-role-flow-matrix.md",
    sourceFile: "D:\\sms\\docs\\sms-phase1-api-design.md",
    sourceSection: "2.3 安全报告 / 2.4 整改闭环 / 2. 一期：安全信息报告流程矩阵",
    description: "当前一期正式主链，覆盖报告提交、信息管理员初审、三项转办判断、责任部门分派、独立整改模块、安全侧分发再认证与关闭归档。",
    tags: ["一期正式流程", "报告", "独立整改模块", "安全侧再认证"],
    mermaid: `flowchart LR
  A["提交报告"] --> B["信息管理员初审"]
  B --> C{"是否有效"}
  C -- "无效" --> D["退回补充或关闭"]
  C -- "有效" --> E{"是否启动强制报告"}
  E -- "是" --> E1["转至强制报告模块"]
  E1 --> Z0["自愿报告归档结束"]
  E -- "否" --> F{"是否启动风险评估"}
  F -- "是" --> F1["转至风险评估模块"]
  F1 --> Z0
  F -- "否" --> G{"是否启动事件调查"}
  G -- "是" --> G1["转至事件调查模块"]
  G1 --> Z0
  G -- "否" --> H["分派责任部门/系统接口人/负责人"]
  H --> I["转入独立整改模块"]
  I --> J{"系统接口人判断是否本系统责任"}
  J -- "否" --> H
  J -- "是" --> K["系统接口人内部分派普通责任人"]
  K --> L["普通责任人提交整改计划"]
  L --> M{"处室负责人审批计划"}
  M -- "驳回" --> L
  M -- "通过" --> N{"安全处室负责人审批计划"}
  N -- "驳回" --> L
  N -- "通过" --> O["普通责任人整改实施"]
  O --> P["提交整改结果与证据"]
  P --> Q{"处室负责人审批完工"}
  Q -- "驳回" --> O
  Q -- "通过" --> R{"系统接口人判断"}
  R -- "不通过" --> Q
  R -- "通过" --> S{"系统负责人审批"}
  S -- "驳回" --> R
  S -- "通过" --> T["安全系统接口人分发指派"]
  T --> U{"安全审计员再认证"}
  U -- "驳回" --> T
  U -- "通过" --> V{"安全处室负责人审批"}
  V -- "驳回" --> U
  V -- "通过" --> W{"安全系统负责人关闭审批"}
  W -- "驳回" --> U
  W -- "通过" --> X["关闭归档"]`,
  },
  {
    id: "phase2-risk",
    title: "二期：风险管理闭环",
    source: "docs/sms-phase2-api-design.md / docs/sms-phase2-role-flow-matrix.md",
    sourceFile: "D:\\sms\\docs\\sms-phase2-api-design.md",
    sourceSection: "3. 风险管理接口 / 3. 二期：风险管理流程矩阵",
    description: "当前二期风险主流程，覆盖来源转化、评估、高风险审批、控制措施、措施验证、风险复评与归档。",
    tags: ["二期正式流程", "风险管理"],
    mermaid: `flowchart LR
  A["风险建档/来源转化"] --> B["提交风险评估"]
  B --> C{"是否高风险审批"}
  C -- "是" --> D["部门/公司领导审批"]
  D -- "驳回" --> B
  D -- "通过" --> E["下发控制措施"]
  C -- "否" --> E
  E --> F["措施责任人提交结果"]
  F --> G["风险管理员验证措施"]
  G -- "驳回重做" --> F
  G -- "通过" --> H["提交风险复评"]
  H -- "退回措施" --> E
  H -- "通过" --> I["归档风险"]`,
  },
  {
    id: "phase2-audit",
    title: "二期：审核监督与问题整改复核",
    source: "docs/sms-phase2-api-design.md / docs/sms-phase2-role-flow-matrix.md",
    sourceFile: "D:\\sms\\docs\\sms-phase2-role-flow-matrix.md",
    sourceSection: "4. 二期：审核监督流程矩阵",
    description: "审核问题不再自建平行整改链，而是下发整改后复用一期整改引擎，再由审核模块完成验证关闭和抽查复核。",
    tags: ["二期正式流程", "审核监督", "复用整改引擎"],
    mermaid: `flowchart LR
  A["新建并发布审核计划"] --> B["指派审核组/维护模板"]
  B --> C["现场检查"]
  C --> D["生成问题单"]
  D --> E["审核管理员下发整改"]
  E --> F["整改责任人提交整改计划"]
  F --> G["处室负责人审批计划"]
  G -- "通过" --> H["整改实施并提交结果"]
  G -- "驳回" --> F
  H --> I["处室负责人审批完工"]
  I -- "驳回" --> H
  I -- "通过" --> J["审核验证关闭"]
  J -- "驳回重改" --> H
  J -- "通过" --> K["抽查复核"]`,
  },
  {
    id: "phase2-event",
    title: "二期：事件调查与调查措施复用整改",
    source: "docs/sms-phase2-api-design.md / docs/sms-phase2-role-flow-matrix.md",
    sourceFile: "D:\\sms\\docs\\sms-phase2-api-design.md",
    sourceSection: "5. 事件调查与经验反馈接口 / 5. 二期：事件调查流程矩阵",
    description: "事件调查在报告审批通过后生成调查措施，调查措施不再单独造链，而是直接复用一期整改任务主链。",
    tags: ["二期正式流程", "事件调查", "复用整改引擎"],
    mermaid: `flowchart LR
  A["事件登记"] --> B["事件分级与立案"]
  B --> C["指派调查组长/成员"]
  C --> D["证据/时间线/原因分析"]
  D --> E["提交调查报告"]
  E --> F["审批调查报告"]
  F -- "驳回" --> E
  F -- "通过" --> G["生成调查措施"]
  G --> H["部门接收措施"]
  H --> I["内部分派措施责任人"]
  I --> J["提交措施计划"]
  J --> K["计划审批"]
  K -- "驳回" --> J
  K -- "通过" --> L["措施实施并提交结果"]
  L --> M["完工审批"]
  M -- "驳回" --> L
  M -- "通过" --> N["事件措施验证关闭"]
  N -- "驳回重改" --> L
  N -- "通过" --> O["事件关闭归档"]`,
  },
  {
    id: "phase2-feedback",
    title: "二期：经验反馈审核、发布、归档",
    source: "docs/sms-phase2-api-design.md / docs/sms-phase2-role-flow-matrix.md",
    sourceFile: "D:\\sms\\docs\\sms-phase2-role-flow-matrix.md",
    sourceSection: "6. 二期：经验反馈流程矩阵",
    description: "经验反馈从事件关闭后生成草稿，经过编辑、审核、发布、归档完成独立轻量流程，并预留后续流向培训/知识库/安全通告。",
    tags: ["二期正式流程", "经验反馈", "后续流出预留"],
    mermaid: `flowchart LR
  A["从事件生成反馈草稿"] --> B["指派编辑人/审核人"]
  B --> C["编辑反馈正文"]
  C --> D["提交反馈审核"]
  D --> E["反馈审核"]
  E -- "驳回" --> C
  E -- "通过" --> F["发布反馈"]
  F --> G["归档反馈"]
  G --> H["保留流向培训/知识库/安全通告扩展位"]`,
  },
];

function SummaryStat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="border-b border-slate-200 px-4 py-3 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-950">{value}</p>
      <p className="mt-1 text-xs leading-5 text-slate-500">{note}</p>
    </div>
  );
}

export function FlowShowcasePage() {
  const containerRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [renderErrors, setRenderErrors] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState("");

  const groupedCounts = useMemo(
    () => ({
      phase1: diagrams.filter((item) => item.tags.includes("一期正式流程")).length,
      phase2: diagrams.filter((item) => item.tags.includes("二期正式流程")).length,
    }),
    [],
  );

  useEffect(() => {
    let cancelled = false;

    async function renderAll() {
      const nextErrors: Record<string, string> = {};
      const mermaidModule = await import("mermaid");
      const mermaid = mermaidModule.default;

      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "loose",
        theme: "base",
        themeVariables: {
          primaryColor: "#ffffff",
          primaryTextColor: "#2c1d57",
          primaryBorderColor: "#cabcf7",
          lineColor: "#6c48d9",
          secondaryColor: "#f7f3ff",
          tertiaryColor: "#fff6ea",
          background: "#ffffff",
          fontFamily: "PingFang SC, Microsoft YaHei, Segoe UI, sans-serif",
        },
        flowchart: {
          curve: "basis",
          nodeSpacing: 36,
          rankSpacing: 48,
          padding: 18,
          htmlLabels: true,
        },
      });

      for (const diagram of diagrams) {
        const container = containerRefs.current[diagram.id];
        if (!container) {
          continue;
        }

        try {
          const renderId = `diagram-${diagram.id}-${Date.now()}`;
          const { svg } = await mermaid.render(renderId, diagram.mermaid);
          if (!cancelled) {
            container.innerHTML = svg;
          }
        } catch (error) {
          nextErrors[diagram.id] = error instanceof Error ? error.message : "流程图渲染失败";
        }
      }

      if (!cancelled) {
        setRenderErrors(nextErrors);
      }
    }

    void renderAll();
    return () => {
      cancelled = true;
    };
  }, []);

  async function copySource(diagram: FlowDiagram) {
    const payload = `${diagram.sourceFile}\n章节：${diagram.sourceSection}`;
    await navigator.clipboard.writeText(payload);
    setCopiedId(diagram.id);
    window.setTimeout(() => setCopiedId(""), 1600);
  }

  return (
    <div className="space-y-4 pb-20 lg:pb-6">
      <WorkSection>
        <WorkSectionIntro
          title="流程中心"
          description="只展示一二期文档中已经确认的现行流程图，并保留文档来源定位。"
          action={
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Workflow className="size-4" />
              <span>系统管理 / 流程展示</span>
            </div>
          }
        />
      </WorkSection>

      <section className="grid border-y border-slate-200 bg-white md:grid-cols-4">
        <SummaryStat label="流程图数量" value={String(diagrams.length)} note="当前统一收口 5 张现行业务流程图。" />
        <SummaryStat label="一期流程" value={String(groupedCounts.phase1)} note="一期正式采用的报告与整改闭环。" />
        <SummaryStat label="二期流程" value={String(groupedCounts.phase2)} note="二期已确认的风险、审核、事件、反馈流程。" />
        <SummaryStat label="来源说明" value="可复制" note="复制文件路径与章节后，可在本地文档中快速定位。" />
      </section>

      <div className="grid gap-4">
        {diagrams.map((diagram) => (
          <WorkSection key={diagram.id} className="p-0">
            <div className="space-y-4 border-b border-slate-200 px-4 py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {diagram.tags.map((tag) => (
                      <span key={tag} className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-600">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <h3 className="text-lg font-semibold tracking-tight text-slate-950">{diagram.title}</h3>
                  <p className="max-w-3xl text-sm leading-6 text-slate-500">{diagram.description}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <SmsButton theme="light" onClick={() => void copySource(diagram)}>
                    <Copy className="size-4" />
                    {copiedId === diagram.id ? "已复制来源" : "复制来源"}
                  </SmsButton>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-600">
                <FileCode2 className="size-4 text-slate-500" />
                <span className="font-medium text-slate-900">{diagram.source}</span>
                <span>文件：</span>
                <span className="bg-white px-2 py-1 text-xs text-slate-700">{diagram.sourceFile}</span>
                <span>章节：</span>
                <span className="bg-white px-2 py-1 text-xs text-slate-700">{diagram.sourceSection}</span>
              </div>
            </div>

            <div className="space-y-4 px-4 py-4">
              <div className="border border-slate-200 bg-white p-3">
                <div
                  ref={(node) => {
                    containerRefs.current[diagram.id] = node;
                  }}
                  className="min-h-[320px] overflow-x-auto bg-white p-3"
                />
              </div>

              {renderErrors[diagram.id] ? (
                <WorkNotice tone="danger">流程图渲染失败：{renderErrors[diagram.id]}</WorkNotice>
              ) : null}

              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
                <FolderOpen className="size-4" />
                <span>点击“复制来源”后，可回到 Markdown 文档继续维护本流程。</span>
              </div>
            </div>
          </WorkSection>
        ))}
      </div>
    </div>
  );
}

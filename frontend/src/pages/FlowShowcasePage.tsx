import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, FileCode2, FolderOpen, Workflow } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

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
    id: "safety-report",
    title: "安全信息报告流程",
    source: "2026-04-20-sms-design.md / 4.1",
    sourceFile: "D:\\sms\\2026-04-20-sms-design.md",
    sourceSection: "4.1 安全信息报告流程",
    description: "一期正式采用的主流程，覆盖报告提交、责任部门分派、整改计划、完工审批、安全验证和关闭归档。",
    tags: ["一期主流程", "双审批", "闭环主链路"],
    mermaid: `flowchart LR
  A["钉钉登录"] --> B["提交安全报告"]
  B --> C["安全管理员初审"]
  C --> D{"是否有效"}
  D -- "否" --> E["退回补充或关闭"]
  D -- "是" --> F["分派责任部门接口人"]
  F --> G["部门接口人接收"]
  G --> H["部门内部分发责任人"]
  H --> I["责任人提交整改计划"]
  I --> J["部门负责人审批计划"]
  J -- "驳回" --> I
  J -- "通过" --> K["责任人整改实施"]
  K --> L["提交整改结果与证据"]
  L --> M["部门负责人完工审批"]
  M -- "驳回" --> K
  M -- "通过" --> N["安全管理员验证"]
  N -- "驳回" --> K
  N -- "通过" --> O["关闭归档"]
  F --> P["钉钉待办/消息"]
  H --> P
  I --> P
  L --> P
  N --> P`,
  },
  {
    id: "risk-management",
    title: "风险管理流程",
    source: "2026-04-20-sms-design.md / 4.2",
    sourceFile: "D:\\sms\\2026-04-20-sms-design.md",
    sourceSection: "4.2 风险管理",
    description: "二期预留的标准风险闭环，用于后续风险识别、评估、分级和措施验证模块。",
    tags: ["二期预留", "风险管理"],
    mermaid: `flowchart LR
  A["系统/流程分析"] --> B["危险源识别"]
  B --> C["风险评估"]
  C --> D["风险分级"]
  D --> E["制定控制措施"]
  E --> F["措施执行"]
  F --> G["效果验证"]
  G --> H["复评"]
  H --> I["归档与持续监控"]`,
  },
  {
    id: "audit-supervision",
    title: "安全审核监督流程",
    source: "2026-04-20-sms-design.md / 4.4",
    sourceFile: "D:\\sms\\2026-04-20-sms-design.md",
    sourceSection: "4.4 安全审核监督",
    description: "二期预留模块的目标流程，用于展示审核计划、问题下发、整改反馈和复核关闭链路。",
    tags: ["二期预留", "审核监督"],
    mermaid: `flowchart LR
  A["制定审核计划"] --> B["配置检查清单"]
  B --> C["执行审核/检查"]
  C --> D["发现问题"]
  D --> E["下发问题单"]
  E --> F["整改反馈"]
  F --> G["验证关闭"]
  G --> H["抽查复核"]`,
  },
];

function SummaryStat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface-subtle)] p-5">
      <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-[var(--primary-ink)]">{value}</p>
      <p className="mt-2 text-sm leading-6 text-slate-500">{note}</p>
    </div>
  );
}

export function FlowShowcasePage() {
  const containerRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [renderErrors, setRenderErrors] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState("");

  const groupedCounts = useMemo(
    () => ({
      current: diagrams.filter((item) => item.tags.includes("一期主流程")).length,
      future: diagrams.filter((item) => item.tags.includes("二期预留")).length,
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
    <div className="space-y-6 pb-20 lg:pb-6">
      <Card className="rounded-[2rem] border-white/75 bg-[linear-gradient(150deg,rgba(255,255,255,0.98),rgba(247,243,255,0.95))] shadow-[0_24px_60px_rgba(50,20,101,0.08)]">
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="rounded-3xl bg-[var(--primary-ink)] p-3 text-white shadow-sm">
                <Workflow className="size-5" />
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">系统管理</Badge>
                  <Badge variant="outline">流程中心</Badge>
                  <Badge variant="outline">图表渲染</Badge>
                </div>
                <CardTitle className="text-2xl tracking-tight text-[var(--primary-ink)]">流程中心</CardTitle>
                <CardDescription className="max-w-3xl leading-6">
                  当前页面只展示已确认的流程图，不保留无实际用途的占位内容。文档来源区域提供复制定位信息的入口，便于回到对应 Markdown 章节继续核对和更新。
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-4">
          <SummaryStat label="流程图数量" value={String(diagrams.length)} note="当前统一收口 3 张业务流程图。" />
          <SummaryStat label="一期主流程" value={String(groupedCounts.current)} note="只保留一期正式采用的主链路。" />
          <SummaryStat label="二期预留" value={String(groupedCounts.future)} note="用于说明后续功能边界和扩展方向。" />
          <SummaryStat label="来源说明" value="可复制" note="复制文件路径与章节后，可在本地文档中快速定位。" />
        </CardContent>
      </Card>

      <div className="grid gap-6">
        {diagrams.map((diagram) => (
          <Card key={diagram.id} className="rounded-[2rem] border-white/75 bg-white/94 shadow-[0_18px_40px_rgba(50,20,101,0.06)]">
            <CardHeader className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {diagram.tags.map((tag) => (
                      <Badge key={tag} variant="outline">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  <CardTitle className="text-xl tracking-tight text-[var(--primary-ink)]">{diagram.title}</CardTitle>
                  <CardDescription className="max-w-3xl leading-6">{diagram.description}</CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" className="rounded-2xl" onClick={() => void copySource(diagram)}>
                    <Copy className="size-4" />
                    {copiedId === diagram.id ? "已复制来源" : "复制来源"}
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 rounded-3xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm text-slate-600">
                <FileCode2 className="size-4 text-[var(--primary-ink)]" />
                <span className="font-medium text-slate-900">{diagram.source}</span>
                <span>文件：</span>
                <span className="rounded-full bg-white px-3 py-1 text-xs text-slate-700">{diagram.sourceFile}</span>
                <span>章节：</span>
                <span className="rounded-full bg-white px-3 py-1 text-xs text-slate-700">{diagram.sourceSection}</span>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="rounded-[1.75rem] border border-[var(--border)] bg-[linear-gradient(180deg,#ffffff,#fbf9ff)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
                <div
                  ref={(node) => {
                    containerRefs.current[diagram.id] = node;
                  }}
                  className="min-h-[320px] overflow-x-auto rounded-[1.5rem] bg-white p-4"
                />
              </div>

              {renderErrors[diagram.id] ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">流程图渲染失败：{renderErrors[diagram.id]}</div>
              ) : null}

              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
                <FolderOpen className="size-4" />
                <span>点击“复制来源”后，可回到 Markdown 文档继续维护本流程。</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

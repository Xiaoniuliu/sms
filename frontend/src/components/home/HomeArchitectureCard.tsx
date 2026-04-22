import { CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const notes = [
  "首页现在按“门户骨架 + 卡片组件”组织，而不是把所有内容写死在单一页面里。",
  "后续新增行业安全信息、安全通告、风险预警和专项任务时，只需要增加卡片，不需要改首页骨架。",
  "我的待办、我的报告和快捷入口属于一期核心卡片，后续可逐步接入更多真实接口。",
  "首页保留统一入口角色，避免二期三期模块上线后反复调整导航和布局。",
];

export function HomeArchitectureCard() {
  return (
    <section>
      <Card className="rounded-[2rem] border-white/75 bg-white/92 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
        <CardHeader>
          <CardTitle>首页结构说明</CardTitle>
          <CardDescription>这一版首页重点不是把所有内容做满，而是先把后续扩展口留稳。</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          {notes.map((text) => (
            <div key={text} className="border-border bg-secondary/40 flex gap-3 rounded-3xl border p-5">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
              <p className="text-sm leading-6 text-slate-700">{text}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </section>
  );
}

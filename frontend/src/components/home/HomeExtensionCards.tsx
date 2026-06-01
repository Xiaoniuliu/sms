import { BellRing, BriefcaseBusiness, Newspaper, Radar } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const extensionCards = [
  {
    title: "行业安全信息",
    description: "预留行业动态、安全事件快报和监管通告入口，后续可直接替换成真实资讯源。",
    icon: Newspaper,
    bullets: ["行业快报卡片位", "监管通告卡片位", "经验反馈卡片位"],
  },
  {
    title: "公司安全通告",
    description: "承接公司内部通告、专项提醒和制度更新，不影响首页主骨架结构。",
    icon: BellRing,
    bullets: ["公司内部通告", "专项整改通知", "制度更新提醒"],
  },
  {
    title: "风险预警",
    description: "后续风险管理模块上线后可直接挂到首页，无需再次调整首页布局。",
    icon: Radar,
    bullets: ["高风险预警", "趋势波动提醒", "重点单位关注"],
  },
  {
    title: "专项任务",
    description: "后续审核监督、培训、调查等模块都可以按卡片方式并入首页。",
    icon: BriefcaseBusiness,
    bullets: ["专项检查", "培训提醒", "调查跟踪"],
  },
];

export function HomeExtensionCards() {
  return (
    <section className="grid gap-6 xl:grid-cols-2">
      {extensionCards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.title}>
            <CardHeader>
              <div className="mb-3 flex items-center gap-3">
                <div className="bg-primary/10 text-primary rounded-2xl p-3">
                  <Icon className="size-5" />
                </div>
                <div>
                  <CardTitle>{card.title}</CardTitle>
                  <CardDescription className="mt-1">{card.description}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-3">
              {card.bullets.map((bullet) => (
                <div key={bullet} className="border-border bg-secondary/40 rounded-2xl border p-4 text-sm">
                  {bullet}
                </div>
              ))}
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}

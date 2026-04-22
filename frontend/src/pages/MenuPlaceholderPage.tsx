import { CheckCircle2, CircleEllipsis, Layers3 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface MenuPlaceholderPageProps {
  title: string;
  description: string;
  bullets: string[];
}

export function MenuPlaceholderPage({ title, description, bullets }: MenuPlaceholderPageProps) {
  return (
    <div className="space-y-6 pb-20 lg:pb-6">
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border bg-secondary/30 p-4">
            <div className="mb-3 flex items-center gap-3">
              <div className="rounded-xl bg-background p-2 shadow-sm">
                <Layers3 className="size-4 text-primary" />
              </div>
              <span className="text-sm font-medium">菜单定位</span>
            </div>
            <p className="text-sm text-muted-foreground">该页面已经纳入一期正式导航，用于承接当前菜单结构与后续功能落位。</p>
          </div>
          <div className="rounded-2xl border bg-secondary/30 p-4">
            <div className="mb-3 flex items-center gap-3">
              <div className="rounded-xl bg-background p-2 shadow-sm">
                <CheckCircle2 className="size-4 text-success" />
              </div>
              <span className="text-sm font-medium">一期范围</span>
            </div>
            <p className="text-sm text-muted-foreground">保留菜单入口和页面骨架，避免把二期三期模块提前塞进正式导航。</p>
          </div>
          <div className="rounded-2xl border bg-secondary/30 p-4">
            <div className="mb-3 flex items-center gap-3">
              <div className="rounded-xl bg-background p-2 shadow-sm">
                <CircleEllipsis className="size-4 text-warning" />
              </div>
              <span className="text-sm font-medium">实现方式</span>
            </div>
            <p className="text-sm text-muted-foreground">后续功能可直接在当前页面扩展，不需要再改导航层级。</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>当前承载内容</CardTitle>
          <CardDescription>这部分用于明确一期该入口覆盖什么，避免菜单名字有了但职责不清。</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          {bullets.map((bullet) => (
            <div key={bullet} className="flex gap-3 rounded-2xl border bg-background p-4">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
              <p className="text-sm leading-6">{bullet}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

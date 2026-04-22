import { AlertTriangle, Clock3, FileText, Smartphone } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const stats = [
  { title: "今日新增报告", value: "18", note: "其中匿名报告 2 条", icon: FileText },
  { title: "待验证整改", value: "7", note: "3 条今日到期", icon: Clock3 },
  { title: "高风险事项", value: "3", note: "均已升级提醒", icon: AlertTriangle },
  { title: "系统可用率", value: "99.2%", note: "近 24 小时", icon: Smartphone },
];

export function HomeStatsSection() {
  return (
    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {stats.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.title}>
            <CardContent className="flex items-start justify-between pt-6">
              <div className="space-y-1">
                <p className="text-muted-foreground text-sm">{item.title}</p>
                <p className="text-3xl font-semibold tracking-tight">{item.value}</p>
                <p className="text-muted-foreground text-sm">{item.note}</p>
              </div>
              <div className="bg-primary/10 text-primary rounded-2xl p-3">
                <Icon className="size-5" />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}

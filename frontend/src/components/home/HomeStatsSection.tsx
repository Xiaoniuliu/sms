import { useEffect, useState } from "react";
import { ClipboardCheck, FileText, LoaderCircle, ShieldCheck, UserSquare2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { smsApi } from "@/lib/sms-api";
import type { WorkbenchSummary } from "@/lib/sms-types";

const emptySummary: WorkbenchSummary = {
  todoCount: 0,
  myReportCount: 0,
  todayNewReports: 0,
  pendingVerificationCount: 0,
  currentUserName: "",
};

export function HomeStatsSection() {
  const [summary, setSummary] = useState<WorkbenchSummary>(emptySummary);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    smsApi
      .getWorkbenchSummary()
      .then((result) => {
        if (!cancelled) {
          setSummary(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSummary(emptySummary);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const stats = [
    { title: "我的待办", value: summary.todoCount, note: `${summary.currentUserName || "当前用户"}需要处理的事项`, icon: ClipboardCheck },
    { title: "我的报告", value: summary.myReportCount, note: "仅统计本人提交的报告", icon: UserSquare2 },
    { title: "今日新增报告", value: summary.todayNewReports, note: "当天进入系统的报告数量", icon: FileText },
    { title: "待再认证整改", value: summary.pendingVerificationCount, note: "当前等待安全侧处理的整改任务", icon: ShieldCheck },
  ];

  return (
    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {stats.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.title}>
            <CardContent className="flex items-start justify-between pt-6">
              <div className="space-y-1">
                <p className="text-muted-foreground text-sm">{item.title}</p>
                <p className="text-3xl font-semibold tracking-tight">
                  {loading ? <LoaderCircle className="size-6 animate-spin text-slate-400" /> : item.value}
                </p>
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

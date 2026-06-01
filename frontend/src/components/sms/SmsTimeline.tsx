import { Timeline } from "@douyinfe/semi-ui";

type SmsTimelineItem = {
  key: string;
  title: string;
  time?: string;
  description?: string;
};

type SmsTimelineProps = {
  items: SmsTimelineItem[];
  emptyText?: string;
};

export function SmsTimeline({ items, emptyText = "暂无处理记录。" }: SmsTimelineProps) {
  if (items.length === 0) {
    return <p className="text-sm text-slate-500">{emptyText}</p>;
  }

  return (
    <Timeline mode="left" className="sms-timeline">
      {items.map((item) => (
        <Timeline.Item key={item.key} time={item.time}>
          <div className="space-y-1">
            <div className="text-sm font-medium text-slate-900">{item.title}</div>
            {item.description ? <div className="whitespace-pre-line text-sm leading-6 text-slate-500">{item.description}</div> : null}
          </div>
        </Timeline.Item>
      ))}
    </Timeline>
  );
}

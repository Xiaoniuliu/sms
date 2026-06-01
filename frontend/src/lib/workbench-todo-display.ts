import { getEventStatusLabel, getFeedbackStatusLabel } from "@/lib/event-display";
import {
  getRectificationStageLabel,
  getRectificationStatusLabel,
  getReportStageLabel,
  getReportStatusLabel,
} from "@/lib/sms-display";
import type { WorkbenchTodoItem } from "@/lib/sms-types";

export function resolveWorkbenchActionLabel(actionTarget: string) {
  if (actionTarget.includes("/reports/center")) {
    return "进入报告中心";
  }
  if (actionTarget.includes("/rectification/department")) {
    return "进入部门处理台";
  }
  if (actionTarget.includes("/rectification/verification")) {
    return "进入安全侧处理";
  }
  if (actionTarget.includes("/events/register")) {
    return "进入事件登记";
  }
  if (actionTarget.includes("/events/investigations")) {
    return "进入调查台账";
  }
  if (actionTarget.includes("/events/feedbacks")) {
    return "进入经验反馈";
  }
  return "进入整改任务台";
}

export function resolveWorkbenchStatusLabel(item: WorkbenchTodoItem) {
  if (item.todoType === "REPORT") {
    return getReportStatusLabel(item.status as never);
  }
  if (item.todoType === "RECTIFICATION") {
    return getRectificationStatusLabel(item.status as never);
  }
  if (item.todoType === "FEEDBACK") {
    return getFeedbackStatusLabel(item.status);
  }
  return getEventStatusLabel(item.status);
}

export function resolveWorkbenchStageLabel(item: WorkbenchTodoItem) {
  if (item.todoType === "REPORT") {
    return getReportStageLabel(item.stage);
  }
  if (item.todoType === "RECTIFICATION") {
    return getRectificationStageLabel(item.stage);
  }
  if (item.todoType === "FEEDBACK") {
    return getFeedbackStatusLabel(item.stage);
  }
  return getEventStatusLabel(item.stage);
}

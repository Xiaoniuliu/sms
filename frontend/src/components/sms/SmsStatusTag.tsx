import { Tag } from "@douyinfe/semi-ui";

import type { SmsStatusTone } from "./types";

const colors: Record<SmsStatusTone, "white" | "blue" | "orange" | "green" | "red"> = {
  default: "white",
  processing: "blue",
  warning: "orange",
  success: "green",
  danger: "red",
};

type SmsTagProps = {
  label: string;
  tone?: SmsStatusTone;
};

export function SmsStatusTag({ label, tone = "default" }: SmsTagProps) {
  return <Tag color={colors[tone]}>{label}</Tag>;
}

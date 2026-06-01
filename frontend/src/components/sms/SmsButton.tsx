import { Button } from "@douyinfe/semi-ui";
import type { ComponentProps } from "react";

export type SmsButtonProps = ComponentProps<typeof Button>;

export function SmsButton(props: SmsButtonProps) {
  return <Button {...props} />;
}

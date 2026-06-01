import { DatePicker } from "@douyinfe/semi-ui";

interface DateTimeConfirmFieldProps {
  value: string;
  onChange: (value: string) => void;
  type: "date" | "datetime-local";
  placeholder?: string;
  buttonTestId?: string;
}

function toPickerValue(value: string, type: "date" | "datetime-local") {
  if (!value) {
    return undefined;
  }
  return type === "date" ? value.slice(0, 10) : value.replace("T", " ").slice(0, 16);
}

function toFormValue(value: string, type: "date" | "datetime-local") {
  const nextValue = value.trim();
  if (!nextValue) {
    return "";
  }
  if (type === "date") {
    return nextValue.slice(0, 10);
  }
  return nextValue.replace(" ", "T").slice(0, 16);
}

export function DateTimeConfirmField({ value, onChange, type, placeholder, buttonTestId }: DateTimeConfirmFieldProps) {
  const pickerType = type === "date" ? "date" : "dateTime";
  const format = type === "date" ? "yyyy-MM-dd" : "yyyy-MM-dd HH:mm";

  return (
    <div data-testid={buttonTestId}>
      <DatePicker
        type={pickerType}
        value={toPickerValue(value, type)}
        format={format}
        placeholder={placeholder ?? (type === "date" ? "请选择日期" : "请选择时间")}
        needConfirm
        showClear
        style={{ width: "100%" }}
        inputStyle={{ width: "100%" }}
        onChange={(_, dateString) => onChange(toFormValue(String(dateString ?? ""), type))}
      />
    </div>
  );
}

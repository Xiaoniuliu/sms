import type { ComponentProps, ReactNode } from "react";
import { Checkbox, Input, Radio, Select, TextArea } from "@douyinfe/semi-ui";

import { cn } from "@/lib/utils";

import type { SmsOption } from "./types";

type SmsFormFieldProps = {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
};

type SmsTextInputProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  disabled?: boolean;
  testId?: string;
};

type SmsTextAreaProps = SmsTextInputProps & {
  minRows?: number;
  maxRows?: number;
};

type SmsSelectProps = Omit<SmsTextInputProps, "placeholder"> & {
  options: SmsOption[];
  placeholder?: string;
  loading?: boolean;
};

type SmsDateTimeInputProps = SmsTextInputProps;

export type SmsRawInputProps = ComponentProps<typeof Input>;
export type SmsCheckboxProps = ComponentProps<typeof Checkbox>;
export type SmsRadioProps = ComponentProps<typeof Radio>;
export type SmsRawCheckboxProps = SmsCheckboxProps;
export type SmsRawRadioProps = SmsRadioProps;

function offsetSuffix(date: Date) {
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absoluteMinutes = Math.abs(offsetMinutes);
  const hours = String(Math.floor(absoluteMinutes / 60)).padStart(2, "0");
  const minutes = String(absoluteMinutes % 60).padStart(2, "0");
  return `${sign}${hours}:${minutes}`;
}

function toDateTimeLocalValue(value: string) {
  if (!value) {
    return "";
  }
  const parsedDate = new Date(value);
  if (Number.isNaN(parsedDate.getTime())) {
    return value.slice(0, 16);
  }
  const year = parsedDate.getFullYear();
  const month = String(parsedDate.getMonth() + 1).padStart(2, "0");
  const day = String(parsedDate.getDate()).padStart(2, "0");
  const hours = String(parsedDate.getHours()).padStart(2, "0");
  const minutes = String(parsedDate.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function toBackendDateTime(value: string) {
  if (!value) {
    return "";
  }
  const parsedDate = new Date(value);
  if (Number.isNaN(parsedDate.getTime())) {
    return value;
  }
  return `${value}:00${offsetSuffix(parsedDate)}`;
}

export function SmsFormField({ label, required, hint, error, children, className }: SmsFormFieldProps) {
  return (
    <label className={cn("grid gap-1.5 text-sm", className)}>
      <span className="font-medium text-slate-700">
        {label}
        {required ? <span className="ml-0.5 text-red-500">*</span> : null}
      </span>
      {children}
      {error ? <span className="text-xs text-red-600">{error}</span> : null}
      {!error && hint ? <span className="text-xs leading-5 text-slate-500">{hint}</span> : null}
    </label>
  );
}

export function SmsRawInput(props: SmsRawInputProps) {
  return <Input {...props} />;
}

export function SmsCheckbox(props: SmsRawCheckboxProps) {
  return <Checkbox {...props} />;
}

export function SmsRadio(props: SmsRawRadioProps) {
  return <Radio {...props} />;
}

export function SmsTextInput({ label, value, onChange, placeholder, required, hint, error, disabled, testId }: SmsTextInputProps) {
  return (
    <SmsFormField label={label} required={required} hint={hint} error={error}>
      <Input
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        size="default"
        validateStatus={error ? "error" : "default"}
        style={{ width: "100%" }}
        data-testid={testId}
        onChange={onChange}
      />
    </SmsFormField>
  );
}

export function SmsTextArea({
  label,
  value,
  onChange,
  placeholder,
  required,
  hint,
  error,
  disabled,
  testId,
  minRows = 3,
  maxRows = 6,
}: SmsTextAreaProps) {
  return (
    <SmsFormField label={label} required={required} hint={hint} error={error}>
      <TextArea
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        autosize={{ minRows, maxRows }}
        validateStatus={error ? "error" : "default"}
        data-testid={testId}
        onChange={onChange}
      />
    </SmsFormField>
  );
}

export function SmsSelect({
  label,
  value,
  onChange,
  options,
  placeholder,
  required,
  hint,
  error,
  disabled,
  loading,
  testId,
}: SmsSelectProps) {
  return (
    <SmsFormField label={label} required={required} hint={hint} error={error}>
      <Select
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        loading={loading}
        optionList={options}
        validateStatus={error ? "error" : "default"}
        style={{ width: "100%" }}
        data-testid={testId}
        onChange={(nextValue) => onChange(String(nextValue ?? ""))}
      />
    </SmsFormField>
  );
}

export function SmsDateTimeInput({ label, value, onChange, placeholder, required, hint, error, disabled, testId }: SmsDateTimeInputProps) {
  return (
    <SmsFormField label={label} required={required} hint={hint} error={error}>
      <Input
        type="datetime-local"
        value={toDateTimeLocalValue(value)}
        placeholder={placeholder}
        disabled={disabled}
        validateStatus={error ? "error" : "default"}
        style={{ width: "100%" }}
        data-testid={testId}
        onChange={(nextValue) => onChange(toBackendDateTime(nextValue))}
      />
    </SmsFormField>
  );
}

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DateTimeConfirmFieldProps {
  value: string;
  onChange: (value: string) => void;
  type: "date" | "datetime-local";
  placeholder?: string;
  buttonTestId?: string;
}

interface CalendarCell {
  key: string;
  date: Date;
  currentMonth: boolean;
}

const WEEKDAY_LABELS = ["一", "二", "三", "四", "五", "六", "日"];
const HOUR_OPTIONS = Array.from({ length: 24 }, (_, index) => String(index).padStart(2, "0"));
const MINUTE_OPTIONS = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, "0"));

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function formatDateValue(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatDateTimeValue(date: Date, hour: string, minute: string) {
  return `${formatDateValue(date)}T${hour}:${minute}`;
}

function parseInputValue(value: string, type: "date" | "datetime-local") {
  if (!value) {
    return null;
  }

  if (type === "date") {
    const [year, month, day] = value.split("-").map(Number);
    if (!year || !month || !day) {
      return null;
    }
    return { date: new Date(year, month - 1, day), hour: "00", minute: "00" };
  }

  const [datePart, timePart = "00:00"] = value.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour = "00", minute = "00"] = timePart.split(":");
  if (!year || !month || !day) {
    return null;
  }
  return { date: new Date(year, month - 1, day), hour, minute };
}

function formatDisplayValue(value: string, type: "date" | "datetime-local") {
  const parsed = parseInputValue(value, type);
  if (!parsed) {
    return "";
  }

  const dateText = `${parsed.date.getFullYear()}/${pad(parsed.date.getMonth() + 1)}/${pad(parsed.date.getDate())}`;
  return type === "date" ? dateText : `${dateText} ${parsed.hour}:${parsed.minute}`;
}

function createCurrentDraft(type: "date" | "datetime-local") {
  const now = new Date();
  return {
    date: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
    hour: pad(now.getHours()),
    minute: pad(now.getMinutes()),
    monthCursor: new Date(now.getFullYear(), now.getMonth(), 1),
  };
}

function buildCalendarCells(monthCursor: Date) {
  const firstDay = new Date(monthCursor.getFullYear(), monthCursor.getMonth(), 1);
  const firstWeekday = (firstDay.getDay() + 6) % 7;
  const startDate = new Date(firstDay);
  startDate.setDate(firstDay.getDate() - firstWeekday);

  return Array.from({ length: 42 }, (_, index) => {
    const cellDate = new Date(startDate);
    cellDate.setDate(startDate.getDate() + index);
    return {
      key: `${cellDate.getFullYear()}-${cellDate.getMonth()}-${cellDate.getDate()}`,
      date: cellDate,
      currentMonth: cellDate.getMonth() === monthCursor.getMonth(),
    } satisfies CalendarCell;
  });
}

function isSameDate(left: Date, right: Date) {
  return left.getFullYear() === right.getFullYear() && left.getMonth() === right.getMonth() && left.getDate() === right.getDate();
}

export function DateTimeConfirmField({ value, onChange, type, placeholder, buttonTestId }: DateTimeConfirmFieldProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inputId = useId();
  const parsedValue = useMemo(() => parseInputValue(value, type), [type, value]);
  const initialDraft = parsedValue
    ? {
        date: parsedValue.date,
        hour: parsedValue.hour,
        minute: parsedValue.minute,
        monthCursor: new Date(parsedValue.date.getFullYear(), parsedValue.date.getMonth(), 1),
      }
    : createCurrentDraft(type);

  const [open, setOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(initialDraft.date);
  const [selectedHour, setSelectedHour] = useState(initialDraft.hour);
  const [selectedMinute, setSelectedMinute] = useState(initialDraft.minute);
  const [monthCursor, setMonthCursor] = useState(initialDraft.monthCursor);

  useEffect(() => {
    const nextDraft = parsedValue
      ? {
          date: parsedValue.date,
          hour: parsedValue.hour,
          minute: parsedValue.minute,
          monthCursor: new Date(parsedValue.date.getFullYear(), parsedValue.date.getMonth(), 1),
        }
      : createCurrentDraft(type);

    if (!open) {
      setSelectedDate(parsedValue?.date ?? null);
      setSelectedHour(nextDraft.hour);
      setSelectedMinute(nextDraft.minute);
      setMonthCursor(nextDraft.monthCursor);
    }
  }, [open, parsedValue, type]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open]);

  const cells = useMemo(() => buildCalendarCells(monthCursor), [monthCursor]);
  const today = useMemo(() => new Date(), []);
  const Icon = type === "date" ? CalendarDays : Clock3;

  function applyToday() {
    const now = new Date();
    const nextDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    setSelectedDate(nextDate);
    setMonthCursor(new Date(now.getFullYear(), now.getMonth(), 1));
    if (type === "datetime-local") {
      setSelectedHour(pad(now.getHours()));
      setSelectedMinute(pad(now.getMinutes()));
    }
  }

  function clearValue() {
    setSelectedDate(null);
    onChange("");
    setOpen(false);
  }

  function confirmValue() {
    if (!selectedDate) {
      onChange("");
      setOpen(false);
      return;
    }

    onChange(type === "date" ? formatDateValue(selectedDate) : formatDateTimeValue(selectedDate, selectedHour, selectedMinute));
    setOpen(false);
  }

  function cancelValue() {
    setOpen(false);
  }

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        data-testid={buttonTestId}
        className="flex h-11 w-full items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-3 text-left text-sm outline-none transition hover:border-[var(--primary-soft)] focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary-soft)]"
        aria-expanded={open}
        aria-controls={inputId}
      >
        <Icon className="size-4 shrink-0 text-[var(--primary)]" />
        <span className={value ? "text-slate-900" : "text-slate-400"}>{value ? formatDisplayValue(value, type) : placeholder ?? "请选择时间"}</span>
      </button>

      {open ? (
        <div className="absolute left-0 z-30 mt-2 w-full min-w-[320px] rounded-[1.5rem] border border-[var(--primary-soft)] bg-white p-4 shadow-[0_24px_60px_rgba(50,20,101,0.16)]">
          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor={inputId} className="block text-sm font-medium text-[var(--primary-ink)]">
                {type === "date" ? "选择日期" : "选择日期和时间"}
              </label>
              <div
                id={inputId}
                className="flex h-12 items-center rounded-2xl border border-[var(--primary-soft)] bg-[var(--primary-soft)]/35 px-4 text-base font-medium text-[var(--primary-ink)]"
              >
                {selectedDate
                  ? type === "date"
                    ? formatDateValue(selectedDate).replace(/-/g, "/")
                    : `${formatDateValue(selectedDate).replace(/-/g, "/")} ${selectedHour}:${selectedMinute}`
                  : placeholder ?? "请选择时间"}
              </div>
            </div>

            <div className={`grid gap-4 ${type === "datetime-local" ? "lg:grid-cols-[minmax(0,1fr)_220px]" : ""}`}>
              <div className="rounded-[1.5rem] border border-slate-200 bg-white p-4">
                <div className="mb-4 flex items-center justify-between">
                  <div className="text-sm font-semibold text-[var(--primary-ink)]">
                    {monthCursor.getFullYear()}年{pad(monthCursor.getMonth() + 1)}月
                  </div>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="rounded-xl border-slate-200"
                      onClick={() => setMonthCursor((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))}
                    >
                      <ChevronLeft className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="rounded-xl border-slate-200"
                      onClick={() => setMonthCursor((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))}
                    >
                      <ChevronRight className="size-4" />
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-2">
                  {WEEKDAY_LABELS.map((weekday) => (
                    <div key={weekday} className="py-1 text-center text-xs font-medium text-slate-500">
                      {weekday}
                    </div>
                  ))}
                  {cells.map((cell) => {
                    const selected = selectedDate ? isSameDate(cell.date, selectedDate) : false;
                    const isToday = isSameDate(cell.date, today);
                    return (
                      <button
                        key={cell.key}
                        type="button"
                        onClick={() => setSelectedDate(new Date(cell.date.getFullYear(), cell.date.getMonth(), cell.date.getDate()))}
                        className={[
                          "h-10 rounded-xl text-sm transition",
                          selected
                            ? "bg-[var(--primary-ink)] font-semibold text-white shadow-[0_12px_24px_rgba(50,20,101,0.22)]"
                            : isToday
                              ? "border border-[var(--primary-soft)] bg-[var(--primary-soft)]/45 text-[var(--primary-ink)]"
                              : cell.currentMonth
                                ? "text-slate-700 hover:bg-[var(--primary-soft)]/35"
                                : "text-slate-300 hover:bg-slate-100",
                        ].join(" ")}
                      >
                        {cell.date.getDate()}
                      </button>
                    );
                  })}
                </div>
              </div>

              {type === "datetime-local" ? (
                <div className="rounded-[1.5rem] border border-slate-200 bg-white p-4">
                  <div className="mb-3 text-sm font-semibold text-[var(--primary-ink)]">选择时间</div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-500">小时</label>
                      <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                        {HOUR_OPTIONS.map((hour) => (
                          <button
                            key={hour}
                            type="button"
                            onClick={() => setSelectedHour(hour)}
                            className={`h-9 w-full rounded-xl text-sm transition ${
                              selectedHour === hour
                                ? "bg-[var(--primary)] text-white shadow-[0_10px_20px_rgba(93,45,212,0.22)]"
                                : "bg-slate-50 text-slate-700 hover:bg-[var(--primary-soft)]/45"
                            }`}
                          >
                            {hour}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-500">分钟</label>
                      <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                        {MINUTE_OPTIONS.map((minute) => (
                          <button
                            key={minute}
                            type="button"
                            onClick={() => setSelectedMinute(minute)}
                            className={`h-9 w-full rounded-xl text-sm transition ${
                              selectedMinute === minute
                                ? "bg-[var(--primary)] text-white shadow-[0_10px_20px_rgba(93,45,212,0.22)]"
                                : "bg-slate-50 text-slate-700 hover:bg-[var(--primary-soft)]/45"
                            }`}
                          >
                            {minute}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <div className="flex gap-2">
                <Button type="button" variant="outline" className="rounded-xl border-slate-200" onClick={clearValue}>
                  清空
                </Button>
                <Button type="button" variant="outline" className="rounded-xl border-slate-200" onClick={applyToday}>
                  今天
                </Button>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" className="rounded-xl border-[var(--primary-soft)] bg-white text-[var(--primary-ink)] hover:bg-[var(--primary-soft)]/35" onClick={cancelValue}>
                  取消
                </Button>
                <Button type="button" className="rounded-xl bg-[var(--primary)] text-white hover:bg-[var(--primary-ink)]" onClick={confirmValue}>
                  确认
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isAfter,
  isBefore,
  isSameDay,
  isSameMonth,
  isWithinInterval,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { id } from "date-fns/locale";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";

export type RangeValue = {
  start: Date | null;
  end: Date | null;
};

type CalendarProps = {
  value: RangeValue | null;
  onChange: (value: RangeValue | null) => void;
  allowClear?: boolean;
  minValue?: Date;
  maxValue?: Date;
};

function dateLabel(value: RangeValue | null) {
  if (!value?.start) return "Pilih rentang tanggal";
  if (!value.end) return `${format(value.start, "d MMM yyyy", { locale: id })} – …`;
  if (isSameDay(value.start, value.end)) {
    return format(value.start, "d MMM yyyy", { locale: id });
  }
  return `${format(value.start, "d MMM yyyy", { locale: id })} – ${format(
    value.end,
    "d MMM yyyy",
    { locale: id }
  )}`;
}

export function Calendar({
  value,
  onChange,
  allowClear = false,
  minValue,
  maxValue,
}: CalendarProps) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => startOfMonth(value?.start ?? new Date()));
  const [hovered, setHovered] = useState<Date | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function close(event: MouseEvent | TouchEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", close);
    document.addEventListener("touchstart", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("touchstart", close);
    };
  }, []);

  const days = useMemo(() => {
    const first = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
    const last = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
    const result: Date[] = [];
    for (let day = first; !isAfter(day, last); day = addDays(day, 1)) {
      result.push(day);
    }
    return result;
  }, [month]);

  function isAllowed(day: Date) {
    const normalized = startOfDay(day);
    return !(
      (minValue && isBefore(normalized, startOfDay(minValue))) ||
      (maxValue && isAfter(normalized, startOfDay(maxValue)))
    );
  }

  function select(day: Date) {
    if (!isAllowed(day)) return;
    const selected = startOfDay(day);
    if (!value?.start || value.end) {
      onChange({ start: selected, end: null });
      setHovered(null);
      return;
    }
    const start = isBefore(selected, value.start) ? selected : value.start;
    const end = isBefore(selected, value.start) ? value.start : selected;
    onChange({ start, end });
    setHovered(null);
    setOpen(false);
  }

  const previewEnd = value?.start && !value.end ? hovered : null;

  return (
    <div ref={rootRef} className="relative">
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          className="input-admin flex min-h-[46px] items-center gap-3 pr-11 text-left"
        >
          <CalendarDays className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <span className={value?.start ? "text-ink" : "text-ink/50"}>
            {dateLabel(value)}
          </span>
        </button>
        {allowClear && value?.start && (
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="Hapus rentang tanggal"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink/40 hover:bg-primary/10 hover:text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 top-[calc(100%+8px)] z-40 w-full min-w-[300px] rounded-2xl border border-primary/15 bg-white p-4 shadow-natural sm:w-[340px]">
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setMonth((current) => subMonths(current, 1))}
              aria-label="Bulan sebelumnya"
              className="rounded-full p-2 text-primary-dark hover:bg-primary/10"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <strong className="text-sm font-semibold capitalize text-primary-dark">
              {format(month, "MMMM yyyy", { locale: id })}
            </strong>
            <button
              type="button"
              onClick={() => setMonth((current) => addMonths(current, 1))}
              aria-label="Bulan berikutnya"
              className="rounded-full p-2 text-primary-dark hover:bg-primary/10"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-7 text-center text-[11px] font-semibold uppercase text-ink/45">
            {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((day) => (
              <span key={day} className="py-1">{day}</span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-y-1">
            {days.map((day) => {
              const allowed = isAllowed(day);
              const start = Boolean(value?.start && isSameDay(day, value.start));
              const end = Boolean(value?.end && isSameDay(day, value.end));
              const rangeStart = value?.start;
              const rangeEnd = value?.end ?? previewEnd;
              const inRange = Boolean(
                rangeStart &&
                  rangeEnd &&
                  isWithinInterval(day, {
                    start: isBefore(rangeEnd, rangeStart) ? rangeEnd : rangeStart,
                    end: isBefore(rangeEnd, rangeStart) ? rangeStart : rangeEnd,
                  })
              );
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  disabled={!allowed}
                  onMouseEnter={() => value?.start && !value.end && setHovered(day)}
                  onClick={() => select(day)}
                  className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full text-sm transition-colors ${
                    start || end
                      ? "bg-primary font-semibold text-white"
                      : inRange
                        ? "bg-primary/15 text-primary-dark"
                        : isSameMonth(day, month)
                          ? "text-ink hover:bg-primary/10"
                          : "text-ink/25 hover:bg-primary/5"
                  } disabled:cursor-not-allowed disabled:opacity-25`}
                >
                  {format(day, "d")}
                </button>
              );
            })}
          </div>
          <p className="mt-3 border-t border-primary/10 pt-3 text-xs text-ink/50">
            Pilih tanggal mulai, lalu pilih tanggal selesai.
          </p>
        </div>
      )}
    </div>
  );
}

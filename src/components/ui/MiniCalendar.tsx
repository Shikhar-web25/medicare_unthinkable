import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface MiniCalendarProps {
  value: string;        // YYYY-MM-DD
  onChange: (date: string) => void;
  minDate?: string;     // YYYY-MM-DD
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function parseLocal(s: string | undefined): Date | null {
  if (!s) return null;
  const d = new Date(s + 'T00:00:00');
  return isNaN(d.getTime()) ? null : d;
}

export function MiniCalendar({ value, onChange, minDate }: MiniCalendarProps) {
  const selected = parseLocal(value);
  const today = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; })();
  const min = parseLocal(minDate);

  const initYear = selected?.getFullYear() ?? today.getFullYear();
  const initMonth = selected?.getMonth() ?? today.getMonth();
  const [viewYear, setViewYear] = useState(initYear);
  const [viewMonth, setViewMonth] = useState(initMonth);

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const toStr = (day: number) => {
    const m = String(viewMonth + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${viewYear}-${m}-${d}`;
  };

  const isSel = (day: number) =>
    !!selected &&
    selected.getFullYear() === viewYear &&
    selected.getMonth() === viewMonth &&
    selected.getDate() === day;

  const isToday = (day: number) =>
    today.getFullYear() === viewYear &&
    today.getMonth() === viewMonth &&
    today.getDate() === day;

  const isDisabled = (day: number) => {
    if (!min) return false;
    return new Date(viewYear, viewMonth, day) < min;
  };

  return (
    <div className="select-none">
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={prevMonth}
          aria-label="Previous month"
          className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors cursor-pointer"
          style={{ color: 'var(--text-muted)', background: 'var(--bg-subtle)' }}
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
          {MONTH_NAMES[viewMonth]} {viewYear}
        </span>
        <button
          type="button"
          onClick={nextMonth}
          aria-label="Next month"
          className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors cursor-pointer"
          style={{ color: 'var(--text-muted)', background: 'var(--bg-subtle)' }}
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-7 mb-1">
        {WEEKDAYS.map(w => (
          <div key={w} className="text-center text-[10px] font-bold py-0.5 uppercase" style={{ color: 'var(--text-muted)' }}>
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1">
        {cells.map((day, i) => (
          <div key={i} className="flex items-center justify-center h-7">
            {day !== null && (
              <button
                type="button"
                onClick={() => !isDisabled(day) && onChange(toStr(day))}
                disabled={isDisabled(day)}
                className="w-7 h-7 rounded-full text-[11px] font-semibold transition-all leading-none cursor-pointer disabled:cursor-not-allowed"
                style={
                  isSel(day)
                    ? { background: 'var(--primary)', color: '#FFFFFF' }
                    : isToday(day)
                    ? { border: '1px solid var(--primary)', color: 'var(--primary)' }
                    : isDisabled(day)
                    ? { color: 'var(--text-muted)', opacity: 0.35 }
                    : { color: 'var(--text-secondary)' }
                }
              >
                {day}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

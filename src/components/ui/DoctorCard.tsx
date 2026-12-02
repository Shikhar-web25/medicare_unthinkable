import React, { useState } from 'react';
import { AlertTriangle, Clock } from 'lucide-react';

interface DoctorCardProps {
  key?: React.Key;
  doc: any;
  availability: { slots: string[]; onLeave: boolean; loading: boolean; error: string | null } | undefined;
  onBook: (doctorId: number, slotStart: string) => void;
}

export function DoctorCard({ doc, availability, onBook }: DoctorCardProps) {
  const [showAll, setShowAll] = useState(false);
  const MAX_VISIBLE = 6;
  const slots = availability?.slots ?? [];
  const visible = showAll ? slots : slots.slice(0, MAX_VISIBLE);

  return (
    <div
      className="rounded-[20px] p-5 border transition-all duration-200 hover:-translate-y-0.5"
      style={{
        background: 'var(--glass-bg)',
        borderColor: 'var(--glass-border)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <div className="flex items-start gap-3.5 mb-4">
        <div
          className="w-11 h-11 rounded-[14px] flex items-center justify-center text-sm font-bold text-white shrink-0"
          style={{
            background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
          }}
        >
          {doc.name?.charAt(0) ?? 'D'}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
            {doc.name}
          </div>
          <div className="text-xs font-medium mt-0.5" style={{ color: 'var(--primary)' }}>
            {doc.profile?.specialisation ?? 'General'}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
            <Clock className="w-3 h-3 shrink-0" />
            <span>
              {doc.profile?.workingHoursStart}–{doc.profile?.workingHoursEnd}
            </span>
            <span>·</span>
            <span>{doc.profile?.slotDurationMinutes} min slots</span>
          </div>
        </div>
      </div>

      {availability?.loading ? (
        <div className="flex items-center gap-2 text-xs py-1" style={{ color: 'var(--text-muted)' }}>
          <div
            className="w-3.5 h-3.5 border-2 rounded-full animate-spin"
            style={{ borderColor: 'var(--border-subtle)', borderTopColor: 'var(--primary)' }}
          />
          Loading availability…
        </div>
      ) : availability?.error ? (
        <p className="text-xs font-medium" style={{ color: 'var(--status-error)' }}>
          {availability.error}
        </p>
      ) : availability?.onLeave ? (
        <div
          className="flex items-center gap-2 text-xs rounded-[10px] px-3 py-2 border"
          style={{
            background: 'var(--status-warning-bg)',
            borderColor: 'var(--status-warning-border)',
            color: 'var(--status-warning)',
          }}
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Doctor is on leave on this date.
        </div>
      ) : slots.length > 0 ? (
        <div>
          <div className="flex flex-wrap gap-2">
            {visible.map(slot => {
              const t = new Date(slot);
              const label = isNaN(t.getTime())
                ? slot
                : t.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => onBook(doc.profile.id, slot)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-[10px] border transition-all duration-150 cursor-pointer hover:brightness-105"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--primary)',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
          {slots.length > MAX_VISIBLE && (
            <button
              type="button"
              onClick={() => setShowAll(s => !s)}
              className="mt-2.5 text-[11px] font-semibold cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              {showAll ? 'Show fewer slots' : `+${slots.length - MAX_VISIBLE} more slots`}
            </button>
          )}
        </div>
      ) : (
        <p className="text-xs italic" style={{ color: 'var(--text-muted)' }}>
          No available slots for this date.
        </p>
      )}
    </div>
  );
}

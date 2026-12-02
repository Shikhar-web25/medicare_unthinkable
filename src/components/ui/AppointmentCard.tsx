import React from 'react';
import { Brain, ChevronRight } from 'lucide-react';
import { StatusBadge } from './StatusBadge.js';

interface AppointmentCardProps {
  key?: React.Key;
  apt: any;
  role: 'patient' | 'doctor';
  timeLabel: string;
  dateLabel: string;
  onClick: () => void;
}

export function AppointmentCard({ apt, role, timeLabel, dateLabel, onClick }: AppointmentCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-4 rounded-[18px] px-4 py-3.5 border text-left transition-all duration-200 hover:-translate-y-0.5 group cursor-pointer"
      style={{
        background: 'var(--glass-bg)',
        borderColor: 'var(--glass-border)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <div className="shrink-0 text-center min-w-[68px]">
        <div className="text-sm font-bold leading-tight" style={{ color: 'var(--text-primary)' }}>
          {timeLabel}
        </div>
        <div className="text-[11px] leading-tight mt-0.5" style={{ color: 'var(--text-muted)' }}>
          {dateLabel}
        </div>
      </div>

      <div className="w-px h-9 shrink-0" style={{ background: 'var(--border-subtle)' }} />

      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
          {role === 'doctor' ? (apt.patient_name ?? '—') : (apt.doctor_name ?? '—')}
        </div>
        <div className="text-xs truncate mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          {role === 'patient' && (apt.specialisation || 'Consultation')}
          {role === 'doctor' && (apt.symptomForm?.rawSymptoms
            ? `"${apt.symptomForm.rawSymptoms.slice(0, 70)}${apt.symptomForm.rawSymptoms.length > 70 ? '…' : ''}"`
            : 'Click to view consultation details')}
        </div>
      </div>

      {role === 'doctor' && apt.symptomForm?.aiStatus === 'COMPLETED' && (
        <div
          className="shrink-0 hidden sm:flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border"
          style={{
            background: 'var(--bg-subtle)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--primary)',
          }}
        >
          <Brain className="w-3 h-3" /> AI Ready
        </div>
      )}

      <StatusBadge status={apt.status} />

      <ChevronRight
        className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5"
        style={{ color: 'var(--text-muted)' }}
      />
    </button>
  );
}

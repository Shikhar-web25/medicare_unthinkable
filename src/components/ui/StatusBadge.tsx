import React from 'react';

type AppointmentStatus = 'scheduled' | 'completed' | 'cancelled';
type UrgencyLevel = 'High' | 'Medium' | 'Low';

interface StatusBadgeProps {
  status: AppointmentStatus | UrgencyLevel | string;
  type?: 'appointment' | 'urgency' | 'doctor';
  className?: string;
}

const getBadgeVars = (status: string, type: string): React.CSSProperties => {
  const s = status.toLowerCase();
  if (type === 'urgency') {
    if (s === 'high') {
      return { background: 'var(--status-error-bg)', color: 'var(--status-error)', borderColor: 'var(--status-error-border)' };
    }
    if (s === 'medium') {
      return { background: 'var(--status-warning-bg)', color: 'var(--status-warning)', borderColor: 'var(--status-warning-border)' };
    }
    if (s === 'low') {
      return { background: 'var(--status-success-bg)', color: 'var(--status-success)', borderColor: 'var(--status-success-border)' };
    }
  } else if (type === 'doctor') {
    if (s === 'true') {
      return { background: 'var(--status-success-bg)', color: 'var(--status-success)', borderColor: 'var(--status-success-border)' };
    }
    return { background: 'var(--bg-subtle)', color: 'var(--text-muted)', borderColor: 'var(--border-subtle)' };
  } else {
    if (s === 'scheduled' || s === 'active') {
      return { background: 'var(--status-info-bg)', color: 'var(--status-info)', borderColor: 'var(--status-info-border)' };
    }
    if (s === 'completed') {
      return { background: 'var(--status-success-bg)', color: 'var(--status-success)', borderColor: 'var(--status-success-border)' };
    }
    if (s === 'cancelled') {
      return { background: 'var(--status-error-bg)', color: 'var(--status-error)', borderColor: 'var(--status-error-border)' };
    }
  }
  return { background: 'var(--bg-subtle)', color: 'var(--text-secondary)', borderColor: 'var(--border-subtle)' };
};

export function StatusBadge({ status, type = 'appointment', className = '' }: StatusBadgeProps) {
  const label = type === 'doctor' ? (status === 'true' ? 'Active' : 'Inactive') : status;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${className}`}
      style={getBadgeVars(status, type)}
    >
      {label}
    </span>
  );
}

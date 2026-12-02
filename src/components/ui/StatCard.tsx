import React from 'react';

interface StatCardProps {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  accent?: 'teal' | 'blue' | 'mint' | 'amber' | 'rose';
  sublabel?: string;
  className?: string;
}

const accentStyles: Record<string, { iconBg: string; iconColor: string; valueColor: string }> = {
  teal:  { iconBg: 'var(--bg-subtle)',         iconColor: 'var(--primary)',        valueColor: 'var(--primary)' },
  blue:  { iconBg: 'var(--status-info-bg)',    iconColor: 'var(--status-info)',    valueColor: 'var(--status-info)' },
  mint:  { iconBg: 'var(--status-success-bg)', iconColor: 'var(--status-success)', valueColor: 'var(--status-success)' },
  amber: { iconBg: 'var(--status-warning-bg)', iconColor: 'var(--status-warning)', valueColor: 'var(--status-warning)' },
  rose:  { iconBg: 'var(--status-error-bg)',   iconColor: 'var(--status-error)',   valueColor: 'var(--status-error)' },
};

export function StatCard({ label, value, icon, accent = 'teal', sublabel, className = '' }: StatCardProps) {
  const colors = accentStyles[accent] || accentStyles.teal;

  return (
    <div
      className={`rounded-[20px] p-5 flex items-center gap-4 border transition-all duration-200 hover:-translate-y-0.5 ${className}`}
      style={{
        background: 'var(--glass-bg)',
        borderColor: 'var(--glass-border)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <div
        className="w-12 h-12 rounded-[14px] flex items-center justify-center shrink-0"
        style={{ background: colors.iconBg, color: colors.iconColor }}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-2xl font-bold leading-tight" style={{ color: colors.valueColor }}>
          {value}
        </div>
        <div className="text-xs font-semibold truncate mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          {label}
        </div>
        {sublabel && (
          <div className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
            {sublabel}
          </div>
        )}
      </div>
    </div>
  );
}

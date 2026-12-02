import React from 'react';

interface GlassCardProps {
  key?: React.Key;
  children: React.ReactNode;
  variant?: 'default' | 'elevated' | 'solid';
  hover?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  className?: string;
  style?: React.CSSProperties;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
}

const padMap = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6 sm:p-7',
};

export function GlassCard({
  children,
  variant = 'default',
  hover = false,
  padding = 'md',
  className = '',
  style,
  onClick,
}: GlassCardProps) {
  const bg =
    variant === 'solid'
      ? 'var(--bg-surface)'
      : variant === 'elevated'
      ? 'var(--glass-bg-strong)'
      : 'var(--glass-bg)';

  const border =
    variant === 'solid' ? 'var(--border-subtle)' : 'var(--glass-border)';

  return (
    <div
      onClick={onClick}
      className={`rounded-[20px] border transition-all duration-200 ${padMap[padding]} ${
        hover ? 'hover:-translate-y-0.5 hover:shadow-[var(--shadow-hover)]' : ''
      } ${className}`}
      style={{
        background: bg,
        borderColor: border,
        backdropFilter: variant === 'solid' ? undefined : 'blur(20px)',
        WebkitBackdropFilter: variant === 'solid' ? undefined : 'blur(20px)',
        boxShadow: 'var(--shadow-glass)',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

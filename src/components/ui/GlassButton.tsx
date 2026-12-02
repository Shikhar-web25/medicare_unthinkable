import React from 'react';

interface GlassButtonProps {
  key?: React.Key;
  variant?: 'primary' | 'secondary' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  id?: string;
  title?: string;
  className?: string;
  style?: React.CSSProperties;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  children: React.ReactNode;
}

const sizeMap = {
  sm: 'px-3 py-1.5 text-xs rounded-[10px]',
  md: 'px-4 py-2.5 text-sm rounded-[12px]',
  lg: 'px-6 py-3 text-sm rounded-[14px]',
};

export function GlassButton({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  id,
  title,
  className = '',
  style,
  onClick,
  children,
}: GlassButtonProps) {
  const variantStyles: Record<string, React.CSSProperties> = {
    primary: {
      background: 'linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)',
      color: '#FFFFFF',
      borderColor: 'transparent',
      boxShadow: '0 8px 20px -6px rgba(13, 148, 136, 0.45)',
    },
    secondary: {
      background: 'var(--glass-bg-strong)',
      color: 'var(--text-primary)',
      borderColor: 'var(--glass-border)',
      backdropFilter: 'blur(12px)',
    },
    ghost: {
      background: 'transparent',
      color: 'var(--text-secondary)',
      borderColor: 'transparent',
    },
    destructive: {
      background: 'var(--status-error-bg)',
      color: 'var(--status-error)',
      borderColor: 'var(--status-error-border)',
    },
  };

  return (
    <button
      id={id}
      type={type}
      title={title}
      onClick={onClick}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-semibold border transition-all duration-200 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed hover:brightness-105 active:scale-[0.99] ${sizeMap[size]} ${className}`}
      style={{
        ...variantStyles[variant],
        ...style,
      }}
    >
      {loading && (
        <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin shrink-0" />
      )}
      {children}
    </button>
  );
}

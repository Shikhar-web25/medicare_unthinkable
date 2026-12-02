import React from 'react';

interface BaseFieldProps {
  label?: string;
  error?: string;
  hint?: string;
  id?: string;
  className?: string;
  style?: React.CSSProperties;
}

interface GlassInputProps extends BaseFieldProps {
  icon?: React.ReactNode;
  type?: string;
  value?: string | number;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  autoComplete?: string;
  min?: string;
  max?: string;
}

const fieldStyle: React.CSSProperties = {
  background: 'var(--bg-surface)',
  borderColor: 'var(--border-subtle)',
  color: 'var(--text-primary)',
};

export function GlassInput({
  label,
  error,
  hint,
  icon,
  id,
  className = '',
  style,
  type = 'text',
  value,
  onChange,
  placeholder,
  required,
  disabled,
  autoComplete,
  min,
  max,
}: GlassInputProps) {
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-semibold mb-1.5"
          style={{ color: 'var(--text-secondary)' }}
        >
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div
            className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--text-muted)' }}
          >
            {icon}
          </div>
        )}
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          autoComplete={autoComplete}
          min={min}
          max={max}
          className={`w-full rounded-[12px] border px-3.5 py-2.5 text-sm transition-all duration-150 focus:outline-none ${
            icon ? 'pl-9' : ''
          } ${className}`}
          style={{ ...fieldStyle, ...style }}
        />
      </div>
      {error && (
        <p className="text-xs mt-1 font-medium" style={{ color: 'var(--status-error)' }}>
          {error}
        </p>
      )}
      {hint && !error && (
        <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
          {hint}
        </p>
      )}
    </div>
  );
}

interface GlassTextareaProps extends BaseFieldProps {
  value?: string;
  onChange?: React.ChangeEventHandler<HTMLTextAreaElement>;
  placeholder?: string;
  rows?: number;
  required?: boolean;
  disabled?: boolean;
}

export function GlassTextarea({
  label,
  error,
  hint,
  id,
  className = '',
  style,
  value,
  onChange,
  placeholder,
  rows = 3,
  required,
  disabled,
}: GlassTextareaProps) {
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-semibold mb-1.5"
          style={{ color: 'var(--text-secondary)' }}
        >
          {label}
        </label>
      )}
      <textarea
        id={id}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
        required={required}
        disabled={disabled}
        className={`w-full rounded-[12px] border px-3.5 py-2.5 text-sm transition-all duration-150 focus:outline-none resize-none ${className}`}
        style={{ ...fieldStyle, ...style }}
      />
      {error && (
        <p className="text-xs mt-1 font-medium" style={{ color: 'var(--status-error)' }}>
          {error}
        </p>
      )}
      {hint && !error && (
        <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
          {hint}
        </p>
      )}
    </div>
  );
}

interface GlassSelectProps extends BaseFieldProps {
  value?: string | number;
  onChange?: React.ChangeEventHandler<HTMLSelectElement>;
  required?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}

export function GlassSelect({
  label,
  error,
  id,
  className = '',
  style,
  value,
  onChange,
  required,
  disabled,
  children,
}: GlassSelectProps) {
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-semibold mb-1.5"
          style={{ color: 'var(--text-secondary)' }}
        >
          {label}
        </label>
      )}
      <select
        id={id}
        value={value}
        onChange={onChange}
        required={required}
        disabled={disabled}
        className={`w-full rounded-[12px] border px-3.5 py-2.5 text-sm transition-all duration-150 focus:outline-none ${className}`}
        style={{ ...fieldStyle, ...style }}
      >
        {children}
      </select>
      {error && (
        <p className="text-xs mt-1 font-medium" style={{ color: 'var(--status-error)' }}>
          {error}
        </p>
      )}
    </div>
  );
}

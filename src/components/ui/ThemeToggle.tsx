import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.js';

interface ThemeToggleProps {
  className?: string;
  compact?: boolean;
}

export function ThemeToggle({ className = '', compact = false }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`inline-flex items-center gap-2 rounded-full border transition-all duration-200 cursor-pointer ${
        compact ? 'p-2' : 'px-3 py-1.5 text-xs font-semibold'
      } ${className}`}
      style={{
        background: 'var(--glass-bg)',
        borderColor: 'var(--glass-border)',
        color: 'var(--text-primary)',
        backdropFilter: 'blur(12px)',
      }}
    >
      {isDark ? (
        <Sun className="w-4 h-4 shrink-0" style={{ color: 'var(--primary)' }} />
      ) : (
        <Moon className="w-4 h-4 shrink-0" style={{ color: 'var(--primary)' }} />
      )}
      {!compact && <span>{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  );
}

import React from 'react';

interface LoadingStateProps {
  message?: string;
  className?: string;
}

export function LoadingState({ message = 'Loading...', className = '' }: LoadingStateProps) {
  return (
    <div className={`flex items-center justify-center gap-3 py-8 ${className}`} style={{ color: 'var(--text-secondary)' }}>
      <div
        className="w-5 h-5 border-2 rounded-full animate-spin"
        style={{ borderColor: 'var(--border-subtle)', borderTopColor: 'var(--primary)' }}
      />
      <span className="text-sm font-medium">{message}</span>
    </div>
  );
}

export function LoadingSkeleton({ rows = 3, className = '' }: { rows?: number; className?: string }) {
  return (
    <div className={`space-y-3 ${className}`}>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="rounded-[20px] p-5 border animate-pulse"
          style={{
            background: 'var(--glass-bg)',
            borderColor: 'var(--glass-border)',
          }}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-[12px]" style={{ background: 'var(--bg-subtle)' }} />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 rounded w-1/3" style={{ background: 'var(--bg-subtle)' }} />
              <div className="h-2.5 rounded w-1/2" style={{ background: 'var(--bg-subtle)' }} />
            </div>
          </div>
          <div className="h-2.5 rounded w-5/6" style={{ background: 'var(--bg-subtle)' }} />
        </div>
      ))}
    </div>
  );
}

export const SkeletonCard = LoadingSkeleton;

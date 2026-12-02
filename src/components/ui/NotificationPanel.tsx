import React, { useEffect, useState } from 'react';
import { Bell, CalendarDays, CheckCheck, Pill, X } from 'lucide-react';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  category: 'appointment' | 'medication' | 'system';
}

interface NotificationPanelProps {
  items: NotificationItem[];
  userId?: number;
}

export function NotificationPanel({ items, userId }: NotificationPanelProps) {
  const [open, setOpen] = useState(false);
  const storageKey = `mediflow-read-notifs-${userId ?? 'anon'}`;
  const [readIds, setReadIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(readIds));
    } catch {
      // ignore
    }
  }, [readIds, storageKey]);

  const unreadCount = items.filter(i => !readIds.includes(i.id)).length;

  const markAllRead = () => {
    setReadIds(items.map(i => i.id));
  };

  const markRead = (id: string) => {
    if (!readIds.includes(id)) {
      setReadIds(prev => [...prev, id]);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-label="Open notifications"
        className="relative p-2 rounded-full border transition-all duration-150 cursor-pointer"
        style={{
          background: 'var(--glass-bg)',
          borderColor: 'var(--glass-border)',
          color: 'var(--text-primary)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span
            className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center text-white"
            style={{ background: 'var(--primary)' }}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            className="absolute right-0 mt-2 w-80 sm:w-96 rounded-[20px] border z-50 overflow-hidden"
            style={{
              background: 'var(--bg-elevated)',
              borderColor: 'var(--glass-border)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              boxShadow: 'var(--shadow-glass)',
            }}
          >
            <div
              className="flex items-center justify-between px-4 py-3 border-b"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={{ background: 'var(--bg-subtle)', color: 'var(--primary)' }}
                  >
                    {unreadCount} new
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    style={{ color: 'var(--primary)' }}
                  >
                    <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close notifications"
                  className="p-1 rounded-lg cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="max-h-80 overflow-y-auto divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {items.length === 0 ? (
                <div className="p-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                  You're all caught up. No active alerts.
                </div>
              ) : (
                items.map(item => {
                  const isRead = readIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => markRead(item.id)}
                      className="w-full text-left px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer"
                      style={{
                        background: isRead ? 'transparent' : 'var(--bg-subtle)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <div
                        className="w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 mt-0.5"
                        style={{
                          background: item.category === 'medication' ? 'var(--status-success-bg)' : 'var(--status-info-bg)',
                          color: item.category === 'medication' ? 'var(--status-success)' : 'var(--status-info)',
                        }}
                      >
                        {item.category === 'medication' ? (
                          <Pill className="w-4 h-4" />
                        ) : (
                          <CalendarDays className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                            {item.title}
                          </span>
                          {!isRead && (
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: 'var(--primary)' }} />
                          )}
                        </div>
                        <p className="text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                          {item.message}
                        </p>
                        <span className="text-[10px] mt-1 block" style={{ color: 'var(--text-muted)' }}>
                          {item.time}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

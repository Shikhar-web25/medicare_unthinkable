import React, { useState } from 'react';
import { Menu } from 'lucide-react';
import { Sidebar } from './Sidebar.js';
import { ThemeToggle } from './ui/ThemeToggle.js';
import { NotificationPanel, type NotificationItem } from './ui/NotificationPanel.js';
import { useAuth } from '../context/AuthContext.js';

interface AppShellProps {
  children: React.ReactNode;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  rightPanel?: React.ReactNode;
  pageTitle?: string;
  notifications?: NotificationItem[];
}

export function AppShell({
  children,
  activeTab,
  onTabChange,
  rightPanel,
  pageTitle = 'Workspace',
  notifications = [],
}: AppShellProps) {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex ambient-canvas">
      <Sidebar
        activeTab={activeTab}
        onTabChange={onTabChange}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Glass Navbar */}
        <header
          className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-6 py-3 border-b"
          style={{
            background: 'var(--glass-bg)',
            borderColor: 'var(--glass-border)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-[10px] border cursor-pointer"
              style={{
                background: 'var(--glass-bg-strong)',
                borderColor: 'var(--glass-border)',
                color: 'var(--text-primary)',
              }}
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                {pageTitle}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <NotificationPanel items={notifications} userId={user?.id} />
            <ThemeToggle />
            <button
              type="button"
              onClick={() => onTabChange?.('profile')}
              title={user?.name}
              className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 cursor-pointer"
              style={{
                background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
              }}
            >
              {user?.name?.charAt(0)?.toUpperCase() ?? 'U'}
            </button>
          </div>
        </header>

        <div className="flex flex-1 min-w-0">
          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
            {children}
          </main>

          {rightPanel && (
            <aside
              className="hidden xl:flex flex-col shrink-0 w-72 border-l p-5 gap-5"
              style={{
                background: 'var(--glass-bg)',
                borderColor: 'var(--glass-border)',
                backdropFilter: 'blur(18px)',
                WebkitBackdropFilter: 'blur(18px)',
              }}
            >
              {rightPanel}
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}

export const DashboardLayout = AppShell;

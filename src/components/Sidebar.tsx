import React from 'react';
import {
  Activity,
  LayoutDashboard,
  CalendarDays,
  UserCheck,
  Users,
  CalendarOff,
  ClipboardList,
  LogOut,
  Pill,
  FileHeart,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';

interface SidebarProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

interface NavItem {
  icon: React.ReactNode;
  label: string;
  tab: string;
}

export function Sidebar({ activeTab, onTabChange, mobileOpen = false, onCloseMobile }: SidebarProps) {
  const { user, logout } = useAuth();

  const patientNav: NavItem[] = [
    { icon: <LayoutDashboard className="w-[18px] h-[18px]" />, label: 'Dashboard', tab: 'dashboard' },
    { icon: <CalendarDays className="w-[18px] h-[18px]" />, label: 'Appointments', tab: 'appointments' },
    { icon: <UserCheck className="w-[18px] h-[18px]" />, label: 'Book Doctor', tab: 'book' },
    { icon: <Pill className="w-[18px] h-[18px]" />, label: 'Medications', tab: 'medications' },
    { icon: <FileHeart className="w-[18px] h-[18px]" />, label: 'My Health', tab: 'records' },
    { icon: <Settings className="w-[18px] h-[18px]" />, label: 'Profile & Sync', tab: 'profile' },
  ];

  const doctorNav: NavItem[] = [
    { icon: <LayoutDashboard className="w-[18px] h-[18px]" />, label: 'Dashboard', tab: 'dashboard' },
    { icon: <CalendarDays className="w-[18px] h-[18px]" />, label: 'Schedule', tab: 'appointments' },
    { icon: <Users className="w-[18px] h-[18px]" />, label: 'Patients', tab: 'patients' },
    { icon: <Settings className="w-[18px] h-[18px]" />, label: 'Profile & Sync', tab: 'profile' },
  ];

  const adminNav: NavItem[] = [
    { icon: <Users className="w-[18px] h-[18px]" />, label: 'Doctors', tab: 'doctors' },
    { icon: <CalendarOff className="w-[18px] h-[18px]" />, label: 'Leaves', tab: 'leaves' },
    { icon: <ClipboardList className="w-[18px] h-[18px]" />, label: 'Appointments', tab: 'appointments' },
    { icon: <Settings className="w-[18px] h-[18px]" />, label: 'Settings', tab: 'profile' },
  ];

  const nav =
    user?.role === 'admin' ? adminNav :
    user?.role === 'doctor' ? doctorNav :
    patientNav;

  const handleNav = (tab: string) => {
    onTabChange?.(tab);
    onCloseMobile?.();
  };

  const sidebarContent = (
    <div
      className="flex flex-col h-full p-4 border-r"
      style={{
        background: 'var(--glass-bg-strong)',
        borderColor: 'var(--glass-border)',
        backdropFilter: 'blur(22px)',
        WebkitBackdropFilter: 'blur(22px)',
      }}
    >
      <div className="flex items-center justify-between mb-6 px-1">
        <div className="flex items-center gap-2.5">
          <div
            className="w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0 text-white"
            style={{
              background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
              boxShadow: '0 6px 16px -4px rgba(13, 148, 136, 0.4)',
            }}
          >
            <Activity className="w-4 h-4" strokeWidth={2.5} />
          </div>
          <div>
            <div className="font-bold text-base tracking-tight" style={{ color: 'var(--text-primary)' }}>
              MediFlow
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>
              {user?.role ?? 'Portal'}
            </div>
          </div>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 rounded-lg cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1">
        {nav.map(item => {
          const active = activeTab === item.tab;
          return (
            <button
              key={item.tab}
              type="button"
              onClick={() => handleNav(item.tab)}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] text-sm font-semibold transition-all duration-150 cursor-pointer"
              style={
                active
                  ? {
                      background: 'linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)',
                      color: '#FFFFFF',
                      boxShadow: '0 8px 18px -6px rgba(13, 148, 136, 0.45)',
                    }
                  : {
                      color: 'var(--text-secondary)',
                      background: 'transparent',
                    }
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="pt-4 mt-4 border-t space-y-3" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2.5 px-2">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
            style={{ background: 'var(--primary)' }}
          >
            {user?.name?.charAt(0)?.toUpperCase() ?? 'U'}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
              {user?.name}
            </div>
            <div className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>
              {user?.email}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-[12px] text-xs font-semibold transition-colors cursor-pointer"
          style={{
            color: 'var(--status-error)',
            background: 'var(--status-error-bg)',
          }}
        >
          <LogOut className="w-4 h-4" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 h-screen sticky top-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0"
            style={{ background: 'rgba(8, 21, 34, 0.55)', backdropFilter: 'blur(6px)' }}
            onClick={onCloseMobile}
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-10">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}

export const GlassSidebar = Sidebar;

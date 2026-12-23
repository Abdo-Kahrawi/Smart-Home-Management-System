import React, { useState } from 'react';
import {
  LayoutDashboard,
  Home,
  Cpu,
  BarChart3,
  Workflow,
  CalendarClock,
  Bell,
  Receipt,
  Sun,
  Wrench,
  Users,
  ScrollText,
  Menu,
  X,
  Table2,
  BookOpen,
  Database,
  Moon,
  LogOut,
  ShieldCheck,
  ChevronDown,
  Zap,
} from 'lucide-react';
import { useShems } from '../../context/ShemsContext';
import { getPermissions } from '../../lib/permissions';
import { useTheme } from '../../lib/theme';
import { AccountDialog } from '../auth/AccountDialog';
import { ModuleId } from '../../types/shems';

interface NavGroup {
  heading: string;
  items: { id: ModuleId; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    heading: 'Monitoring',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'energy', label: 'Energy & Reports', icon: BarChart3 },
      { id: 'solar', label: 'Solar & Storage', icon: Sun },
      { id: 'alerts', label: 'Alerts', icon: Bell },
    ],
  },
  {
    heading: 'Control',
    items: [
      { id: 'homes', label: 'Homes & Spaces', icon: Home },
      { id: 'devices', label: 'Devices', icon: Cpu },
      { id: 'automations', label: 'Automations', icon: Workflow },
      { id: 'schedules', label: 'Schedules & Scenes', icon: CalendarClock },
    ],
  },
  {
    heading: 'Administration',
    items: [
      { id: 'billing', label: 'Billing & Tariffs', icon: Receipt },
      { id: 'maintenance', label: 'Maintenance & Firmware', icon: Wrench },
      { id: 'members', label: 'Members & Access', icon: Users },
      { id: 'audit', label: 'System Events & Audit', icon: ScrollText },
    ],
  },
  {
    heading: 'Database',
    items: [
      { id: 'records', label: 'Data manager', icon: Table2 },
      { id: 'dictionary', label: 'Data dictionary', icon: BookOpen },
    ],
  },
];

export function AppShell({ children, onSignOut }: { children: React.ReactNode; onSignOut: () => void }) {
  const {
    db,
    activeModule,
    setActiveModule,
    selectedHome,
    selectHome,
    account,
    activeRole,
    toasts,
    dismissToast,
  } = useShems();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [securityOpen, setSecurityOpen] = useState(false);
  const [theme, toggleTheme] = useTheme();

  const unreadAlerts = db.alerts.filter((a) => a.homeId === selectedHome.id && !a.read).length;
  const perms = getPermissions(activeRole);
  const ownsAHome = db.memberships.some((m) => m.userId === account.id && m.role === 'Owner');
  // Pages that would be empty for this role are left out; the database enforces the rule itself.
  const hidden: Partial<Record<ModuleId, boolean>> = {
    billing: !perms.canViewBilling, audit: !perms.canViewAuditLog, automations: !perms.canViewRoutines, schedules: !perms.canViewRoutines,
  };
  const groups = NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((item) => !hidden[item.id]) }));

  const handleNavClick = (id: ModuleId) => {
    setActiveModule(id);
    setMobileNavOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="on-rail flex flex-col h-full bg-rail text-rail-text">
      <div className="h-14 px-5 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('overview')}
          className="flex items-center gap-2 text-left whitespace-nowrap shrink-0"
        >
          <span className="w-7 h-7 rounded-md bg-lit text-lit-ink inline-flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4" />
          </span>
          <span className="font-display text-base font-bold tracking-tight text-[#fff]">SHEMS</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-md hover:bg-rail-raised"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav aria-label="Primary modules" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((group) => (
          <div key={group.heading}>
            <div className="px-2.5 mb-1.5 text-xs font-medium text-rail-text/80">
              {group.heading}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                const showCount = item.id === 'alerts' && unreadAlerts > 0;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-sm transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-rail-raised text-[#fff] font-medium'
                          : 'hover:bg-rail-raised hover:text-[#fff]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#ffe7a8]' : ''}`} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {showCount && (
                        <span className="text-xs font-mono tabular-nums text-[#ffe7a8] font-medium shrink-0">
                          {unreadAlerts}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        {ownsAHome && (
          <a href="/database.html" className="-mt-4.5 flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm hover:bg-rail-raised hover:text-[#fff]">
            <Database className="w-4 h-4 shrink-0" />
            Query catalog
          </a>
        )}
      </nav>

    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/55"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-md text-slate-600 hover:bg-slate-100 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <label htmlFor="global-home-select" className="hidden sm:inline text-xs text-slate-500 whitespace-nowrap shrink-0">
                Home
              </label>
              <select
                id="global-home-select"
                value={selectedHome.id}
                onChange={(e) => selectHome(e.target.value)}
                className="text-sm font-medium text-slate-900 bg-slate-50 border border-slate-300 rounded-md px-2.5 py-1.5 max-w-[190px] sm:max-w-[260px] truncate focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              >
                {db.homes.map((home) => (
                  <option key={home.id} value={home.id}>
                    {home.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNavClick('alerts')}
              aria-label={`Notifications (${unreadAlerts} unread)`}
              className="relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <Bell className="w-4 h-4 text-slate-600" />
              <span className="hidden sm:inline">Alerts</span>
              {unreadAlerts > 0 && (
                <span className="font-mono tabular-nums text-rose-700 font-semibold">{unreadAlerts}</span>
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                aria-expanded={profileMenuOpen}
                aria-label="Account menu"
                className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md border border-slate-200 hover:bg-slate-50 text-left whitespace-nowrap shrink-0"
              >
                <span className="text-xs font-medium text-slate-900 max-w-[110px] sm:max-w-[140px] truncate">
                  {account.fullName}
                </span>
                <span className="hidden md:inline text-xs text-slate-400" aria-hidden="true">·</span>
                <span className="hidden md:inline text-xs font-medium text-teal-700">
                  {activeRole}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              {profileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setProfileMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-lg shadow-lg p-2 pt-3 z-40">
                    <div className="px-2 pb-2">
                      <p className="text-sm font-semibold text-slate-900">{account.fullName}</p>
                      <p className="text-xs text-slate-500 break-all">{account.email}</p>
                      <p className="text-xs text-slate-600 mt-2"><span className="font-medium text-teal-700">{activeRole}</span> in {selectedHome.name}. {perms.summary}</p>
                    </div>
                    <div className="border-t border-slate-200 pt-1">
                      {([
                        [ShieldCheck, 'Account security', () => setSecurityOpen(true)],
                        [theme === 'dark' ? Sun : Moon, theme === 'dark' ? 'Use light theme' : 'Use dark theme', toggleTheme],
                        [LogOut, 'Sign out', onSignOut],
                      ] as const).map(([Icon, label, run]) => (
                        <button key={label} type="button" onClick={() => { setProfileMenuOpen(false); run(); }} className="w-full flex items-center gap-2.5 px-2 py-2.5 rounded-md text-sm text-slate-700 hover:bg-slate-100">
                          <Icon className="w-4 h-4 text-slate-500" />
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 py-6 lg:px-8">
          {children}
        </main>

      </div>

      {/* Toasts */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none" aria-live="polite">
        {toasts.map((toast) => {
          const border =
            toast.tone === 'error'
              ? 'border-rose-300 bg-rose-50 text-rose-900'
              : toast.tone === 'warning'
              ? 'border-amber-300 bg-amber-50 text-amber-900'
              : toast.tone === 'info'
              ? 'border-slate-300 bg-white text-slate-900'
              : 'border-teal-300 bg-teal-50 text-teal-900';
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start justify-between gap-3 px-4 py-3 rounded-lg border shadow-md text-xs font-medium ${border}`}
            >
              <span>{toast.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="opacity-70 hover:opacity-100 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {securityOpen && <AccountDialog onClose={() => setSecurityOpen(false)} />}
    </div>
  );
}

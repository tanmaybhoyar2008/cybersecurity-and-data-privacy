import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  ScanSearch,
  Settings,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { CyberBackgroundLayer } from '../components/CyberBackgroundLayer';
import { VerificationBadge } from '../components/VerificationBadge';
import { runLiveSelfTests } from '../security/liveSelfTest';
import {
  AppTheme,
  NavigationTab,
  UserSessionProfile,
  VerificationState,
} from '../types';

interface AppLayoutProps {
  activeTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  userSession: UserSessionProfile;
  verificationState: VerificationState;
  detectionsCount: number;
  isOffline: boolean;
  theme: AppTheme;
  onRequestClearSession: () => void;
  onLockAndSignOut: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavigationTab;
  label: string;
  icon: React.FC<{ className?: string }>;
  accent: string;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, accent: 'text-cyan-300' },
  { id: 'scanner', label: 'PII Scanner', icon: ScanSearch, accent: 'text-sky-300' },
  { id: 'studio', label: 'Redaction Studio', icon: SlidersHorizontal, accent: 'text-emerald-300' },
  { id: 'risk', label: 'Privacy Risk Analyzer', icon: ShieldAlert, accent: 'text-amber-300' },
  { id: 'analytics', label: 'Detection Analytics', icon: BarChart3, accent: 'text-fuchsia-300' },
  { id: 'reports', label: 'Audit Reports', icon: FileCheck2, accent: 'text-teal-300' },
  { id: 'security', label: 'Security Center', icon: Lock, accent: 'text-rose-300' },
  { id: 'learning', label: 'Privacy Learning Center', icon: BookOpen, accent: 'text-violet-300' },
  { id: 'settings', label: 'Settings', icon: Settings, accent: 'text-slate-300' },
];

export const AppLayout: React.FC<AppLayoutProps> = ({
  activeTab,
  onSelectTab,
  userSession,
  verificationState,
  detectionsCount,
  isOffline,
  theme,
  onRequestClearSession,
  onLockAndSignOut,
  children,
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isEmeraldTheme = theme === 'slate-clean';
  const isIndigoTheme = theme === 'navy-light';
  const liveSelfTests = useMemo(() => runLiveSelfTests(), [activeTab]);

  const handleNavClick = (id: NavigationTab) => {
    onSelectTab(id);
    setMobileMenuOpen(false);
  };

  return (
    <div
      className={`min-h-screen flex relative overflow-hidden text-slate-100 pg-gradient-animated ${
        isEmeraldTheme
          ? 'bg-gradient-to-br from-[#041219] via-[#0a2334] to-[#0b2a2f]'
          : isIndigoTheme
          ? 'bg-gradient-to-br from-[#050b1d] via-[#101c45] to-[#1a1345]'
          : 'bg-gradient-to-br from-[#040917] via-[#0c1d42] to-[#19113d]'
      }`}
    >
      <CyberBackgroundLayer variant="workspace" />
      {/* Desktop Collapsible Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`relative z-20 hidden lg:flex flex-col shrink-0 bg-gradient-to-b from-[#060f20]/90 via-[#0c1d3e]/90 to-[#131f47]/90 backdrop-blur-md text-slate-100 border-r border-cyan-500/20 transition-all duration-200 ${
          sidebarCollapsed ? 'w-20' : 'w-68'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/90">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="relative w-9 h-9 flex items-center justify-center shrink-0">
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-xl border border-cyan-400/45 pg-radar-ring"
              />
              <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/35 to-fuchsia-600/35 border border-cyan-400/50 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-cyan-300" />
              </div>
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="font-extrabold text-sm tracking-tight pg-text-aurora truncate">
                  PrivacyGuard
                </div>
                <div className="text-[10px] text-cyan-200/80 truncate font-medium">
                  Client-Side Privacy Suite
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition duration-150 cursor-pointer ${
                  active
                    ? 'pg-gradient-animated bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 text-white shadow-md shadow-cyan-950/40'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : item.accent}`} />
                {!sidebarCollapsed && (
                  <span className="truncate flex-1 text-left">{item.label}</span>
                )}
                {!sidebarCollapsed && item.id === 'scanner' && detectionsCount > 0 && (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-cyan-400/25 text-cyan-100 border border-cyan-300/40">
                    {detectionsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800/90 space-y-2">
          {!sidebarCollapsed && (
            <div className="rounded-xl bg-gradient-to-br from-slate-900/95 via-indigo-950/80 to-blue-950/70 border border-cyan-400/30 p-3 text-xs">
              <div className="flex items-center justify-between text-slate-100">
                <span className="font-bold text-cyan-200 truncate">
                  {userSession.displayName}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 pg-animate-pulse" />
                  RAM
                </span>
              </div>
              <div className="text-[11px] text-sky-200/80 mt-1 font-mono truncate">
                {userSession.maskedPhone} • {userSession.sessionId}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onLockAndSignOut}
            title="Lock & Sign Out"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-800/85 hover:bg-rose-600/25 hover:text-rose-200 border border-slate-700/80 hover:border-rose-400/40 text-slate-200 text-xs font-semibold transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            {!sidebarCollapsed && <span>Sign Out &amp; Lock</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-gradient-to-b from-[#071122] to-[#131f47] text-slate-100 flex flex-col h-full shadow-2xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-6 h-6 text-cyan-300" />
                <span className="font-extrabold text-sm pg-text-aurora">
                  PrivacyGuard
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-white' : item.accent}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-800">
              <button
                type="button"
                onClick={onLockAndSignOut}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out &amp; Lock</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        {/* Top Bar */}
        <header className="h-16 px-4 sm:px-6 border-b border-cyan-500/20 bg-[#071127]/85 backdrop-blur-md text-slate-100 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-cyan-400/30 text-cyan-200 hover:bg-white/10 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold truncate pg-text-aurora">
                  {NAV_ITEMS.find((n) => n.id === activeTab)?.label ?? 'PrivacyGuard'}
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/15 text-cyan-200 border border-cyan-400/35">
                  <Activity className="w-3 h-3 text-cyan-300" />
                  Local Processing Only
                </span>
              </div>
              <p className="text-[11px] font-medium text-sky-300/80 hidden sm:block">
                Detect. Protect. Verify. Share Safely.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNavClick('security')}
              title="View live client-side self-test diagnostics"
              className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-400/40 cursor-pointer transition"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
              Self-Test: {liveSelfTests.passedCount}/{liveSelfTests.totalCount} PASS
            </button>

            <div className="hidden md:block">
              <VerificationBadge state={verificationState} compact />
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                isOffline
                  ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                  : 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
              }`}
              title={
                isOffline
                  ? 'Offline mode active — client-side processing remains fully functional'
                  : 'Online — zero document data transmitted'
              }
            >
              {isOffline ? (
                <>
                  <WifiOff className="w-3 h-3" />
                  <span className="hidden sm:inline">Offline</span>
                </>
              ) : (
                <>
                  <Wifi className="w-3 h-3 text-emerald-300" />
                  <span className="hidden sm:inline">Local-Only</span>
                </>
              )}
            </span>

            <button
              type="button"
              onClick={onRequestClearSession}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/45 text-xs font-semibold transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Clear Session</span>
            </button>
          </div>
        </header>

        <main
          key={activeTab}
          className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto pg-page-enter"
        >
          {children}
        </main>
      </div>
    </div>
  );
};

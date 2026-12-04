import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Bot,
  Briefcase,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  FolderGit2,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  Target,
  X,
} from 'lucide-react';
import type { CareerOSWorkspace, NavSection, ThemeMode } from '../types';
import { getGreeting } from '../lib/metrics';

interface AppShellProps {
  workspace: CareerOSWorkspace;
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onLogout: () => void;
  onMarkNotificationsRead: () => void;
  onStartFreshAccount?: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'discovery', label: 'AI Career Discovery', icon: Compass },
  { id: 'roadmap', label: 'My Career Roadmap', icon: Map },
  { id: 'skills', label: 'Skill Development', icon: Target },
  { id: 'projects', label: 'Projects & Portfolio', icon: FolderGit2 },
  { id: 'resume', label: 'Resume & LinkedIn', icon: FileText },
  { id: 'jobs', label: 'Job & Internship Tracker', icon: Briefcase },
  { id: 'mentor', label: 'AI Career Mentor', icon: Bot },
  { id: 'analytics', label: 'Progress & Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings & Profile', icon: Settings },
];

export const AppShell: React.FC<AppShellProps> = ({
  workspace,
  activeSection,
  onNavigate,
  theme,
  onToggleTheme,
  onLogout,
  onMarkNotificationsRead,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const unreadCount = workspace.notifications.filter((n) => !n.read).length;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { title: string; meta: string; section: NavSection }[] = [];

    for (const c of workspace.careers) {
      if (c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)) {
        results.push({ title: c.title, meta: 'Career Path', section: 'discovery' });
      }
    }
    for (const t of workspace.roadmapTasks) {
      if (t.title.toLowerCase().includes(q)) {
        results.push({ title: t.title, meta: 'Roadmap Task', section: 'roadmap' });
      }
    }
    for (const s of workspace.skills) {
      if (s.name.toLowerCase().includes(q)) {
        results.push({
          title: s.name,
          meta: `Skill · ${s.currentProficiency}%`,
          section: 'skills',
        });
      }
    }
    for (const p of workspace.projects) {
      if (p.name.toLowerCase().includes(q)) {
        results.push({ title: p.name, meta: `Project · ${p.status}`, section: 'projects' });
      }
    }
    for (const j of workspace.jobs) {
      if (j.company.toLowerCase().includes(q) || j.position.toLowerCase().includes(q)) {
        results.push({
          title: `${j.company} — ${j.position}`,
          meta: `Application · ${j.status}`,
          section: 'jobs',
        });
      }
    }
    return results.slice(0, 10);
  }, [searchQuery, workspace]);

  const activeItem = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0];
  const firstName = workspace.profile.name.split(' ')[0] || 'there';

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen flex flex-col border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1422] transition-all duration-200 ${
          collapsed ? 'lg:w-[72px]' : 'lg:w-[252px]'
        } ${mobileOpen ? 'translate-x-0 w-[264px]' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/90 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="flex items-center gap-2.5 text-left overflow-hidden"
          >
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shrink-0">
              <Compass className="w-4 h-4" />
            </div>
            {!collapsed && (
              <span className="font-display font-semibold text-base tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
                CAREER OS
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeSection;
            return (
              <button
                key={item.id}
                type="button"
                title={collapsed ? item.label : undefined}
                onClick={() => {
                  onNavigate(item.id);
                  setMobileOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Target Career Footer Summary */}
        {!collapsed && (
          <div className="p-3 m-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Active Target Path
            </p>
            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate mt-0.5">
              {workspace.profile.targetCareerTitle || 'Not selected yet'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('discovery')}
              className="mt-2 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
            >
              {workspace.profile.targetCareerTitle ? 'Switch or compare paths' : 'Explore career paths'}
            </button>
          </div>
        )}
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 border-b border-slate-200 dark:border-slate-800/90 bg-white/90 dark:bg-[#0B0F19]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {getGreeting()}, {firstName}
                {workspace.isDemo && ' · Demo Workspace (Sample Data)'}
              </p>
              <h1 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
                {activeItem.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search workspace</span>
            </button>

            {/* AI Mentor Shortcut */}
            <button
              type="button"
              onClick={() => onNavigate('mentor')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Bot className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ask Mentor</span>
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-indigo-600 text-white text-[10px] font-mono flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-lg p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-semibold">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkNotificationsRead}
                        className="inline-flex items-center gap-1 text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        <Check className="w-3 h-3" />
                        <span>Mark all read</span>
                      </button>
                    )}
                  </div>
                  {workspace.notifications.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">No notifications yet.</p>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {workspace.notifications.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (n.section) onNavigate(n.section);
                            setNotifOpen(false);
                          }}
                          className={`w-full text-left p-2.5 rounded-lg transition-colors ${
                            n.read
                              ? 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                              : 'bg-indigo-50/70 dark:bg-indigo-950/30 hover:bg-indigo-50 dark:hover:bg-indigo-950/50'
                          }`}
                        >
                          <p className="text-xs font-medium text-slate-900 dark:text-white">{n.title}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{n.detail}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                aria-label="Open profile menu"
                className="flex items-center gap-2 p-1 pr-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {workspace.profile.avatarUrl ? (
                  <img
                    src={workspace.profile.avatarUrl}
                    alt={workspace.profile.name}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-md object-cover"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-md bg-indigo-600 text-white text-xs font-semibold flex items-center justify-center">
                    {workspace.profile.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <span className="hidden md:inline text-xs font-medium max-w-[110px] truncate">
                  {workspace.profile.name}
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-lg p-2 z-50">
                  <div className="px-2.5 py-2 border-b border-slate-100 dark:border-slate-800 mb-1">
                    <p className="text-xs font-semibold truncate">{workspace.profile.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{workspace.profile.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('settings');
                      setProfileOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 text-xs rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Profile & Preferences</span>
                  </button>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="w-full flex items-center gap-2 px-2.5 py-2 text-xs rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{workspace.isDemo ? 'Exit Demo & Sign In' : 'Sign Out'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Demo Mode Transparency Banner */}
        {workspace.isDemo && (
          <div className="px-4 sm:px-6 lg:px-8 py-2 bg-indigo-50 dark:bg-indigo-950/40 border-b border-indigo-200/80 dark:border-indigo-900/60 flex flex-wrap items-center justify-between gap-2 text-xs text-indigo-800 dark:text-indigo-200">
            <span>
              Demo Workspace active (sample data for Aarav Mehta). All AI actions still run live against Gemini.
            </span>
            <button
              type="button"
              onClick={onLogout}
              className="font-medium underline hover:no-underline whitespace-nowrap shrink-0"
            >
              Create your own account
            </button>
          </div>
        )}

        {/* Viewport Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Global Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-start justify-center pt-20 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search careers, roadmap tasks, skills, projects, jobs..."
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {!searchQuery.trim() ? (
                <div className="px-3 py-6 text-center text-xs text-slate-500">
                  Type to search across your Career OS workspace, or jump directly to a module.
                </div>
              ) : searchResults.length === 0 ? (
                <div className="px-3 py-6 text-center text-xs text-slate-500">
                  No matches found for &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                searchResults.map((res, idx) => (
                  <button
                    key={`${res.section}-${idx}`}
                    type="button"
                    onClick={() => {
                      onNavigate(res.section);
                      setSearchOpen(false);
                      setSearchQuery('');
                    }}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <span className="text-sm font-medium truncate pr-4">{res.title}</span>
                    <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">{res.meta}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

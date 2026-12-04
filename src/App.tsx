import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import type { AuthUser, CareerOSWorkspace, NavSection, ThemeMode } from './types';
import { fetchSession, logoutAccount, persistWorkspace } from './lib/api';
import { AuthScreen } from './components/AuthScreen';
import { OnboardingFlow } from './components/OnboardingFlow';
import { AppShell } from './components/AppShell';
import { OverviewDashboard } from './components/OverviewDashboard';
import { CareerDiscoveryView } from './components/CareerDiscoveryView';
import { RoadmapView } from './components/RoadmapView';
import { SkillDevelopmentView } from './components/SkillDevelopmentView';
import { ProjectsPortfolioView } from './components/ProjectsPortfolioView';
import { ResumeLinkedInView } from './components/ResumeLinkedInView';
import { JobTrackerView } from './components/JobTrackerView';
import { MentorView } from './components/MentorView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsProfileView } from './components/SettingsProfileView';

interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'error';
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [workspace, setWorkspace] = useState<CareerOSWorkspace | null>(null);
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [toast, setToast] = useState<ToastState | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    let active = true;
    fetchSession().then((res) => {
      if (!active) return;
      setUser(res.user);
      setWorkspace(res.workspace);
      setBooting(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, message, type });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 4200);
  }, []);

  const handleUpdateWorkspace = useCallback(
    (updater: (prev: CareerOSWorkspace) => CareerOSWorkspace) => {
      setWorkspace((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        if (saveTimerRef.current) {
          window.clearTimeout(saveTimerRef.current);
        }
        saveTimerRef.current = window.setTimeout(() => {
          persistWorkspace(next).catch((err) => {
            showToast(err instanceof Error ? err.message : 'Failed to save changes.', 'error');
          });
        }, 350);
        return next;
      });
    },
    [showToast]
  );

  const handleOnboardingComplete = async (updated: CareerOSWorkspace) => {
    const saved = await persistWorkspace(updated);
    setWorkspace(saved);
    setActiveSection('overview');
    showToast('Career OS workspace personalized and ready.');
  };

  const handleLogout = async () => {
    await logoutAccount();
    setUser(null);
    setWorkspace(null);
    setActiveSection('overview');
  };

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0B0F19] text-slate-600 dark:text-slate-300">
        <div className="text-center space-y-2">
          <div className="w-7 h-7 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium">Loading Career OS...</p>
        </div>
      </div>
    );
  }

  if (!user || !workspace) {
    return (
      <AuthScreen
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onAuthenticated={(authUser, ws) => {
          setUser(authUser);
          setWorkspace(ws);
          setActiveSection('overview');
        }}
      />
    );
  }

  if (!workspace.profile.onboardingCompleted) {
    return (
      <OnboardingFlow
        workspace={workspace}
        onComplete={handleOnboardingComplete}
      />
    );
  }

  return (
    <>
      <AppShell
        workspace={workspace}
        activeSection={activeSection}
        onNavigate={setActiveSection}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onLogout={handleLogout}
        onMarkNotificationsRead={() =>
          handleUpdateWorkspace((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) => ({ ...n, read: true })),
          }))
        }
      >
        {activeSection === 'overview' && (
          <OverviewDashboard
            workspace={workspace}
            onUpdateWorkspace={handleUpdateWorkspace}
            onNavigate={setActiveSection}
            onToast={showToast}
          />
        )}
        {activeSection === 'discovery' && (
          <CareerDiscoveryView
            workspace={workspace}
            onUpdateWorkspace={handleUpdateWorkspace}
            onNavigate={setActiveSection}
            onToast={showToast}
          />
        )}
        {activeSection === 'roadmap' && (
          <RoadmapView
            workspace={workspace}
            onUpdateWorkspace={handleUpdateWorkspace}
            onNavigate={setActiveSection}
            onToast={showToast}
          />
        )}
        {activeSection === 'skills' && (
          <SkillDevelopmentView
            workspace={workspace}
            onUpdateWorkspace={handleUpdateWorkspace}
            onToast={showToast}
          />
        )}
        {activeSection === 'projects' && (
          <ProjectsPortfolioView
            workspace={workspace}
            onUpdateWorkspace={handleUpdateWorkspace}
            onToast={showToast}
          />
        )}
        {activeSection === 'resume' && (
          <ResumeLinkedInView
            workspace={workspace}
            onUpdateWorkspace={handleUpdateWorkspace}
            onToast={showToast}
          />
        )}
        {activeSection === 'jobs' && (
          <JobTrackerView
            workspace={workspace}
            onUpdateWorkspace={handleUpdateWorkspace}
            onToast={showToast}
          />
        )}
        {activeSection === 'mentor' && (
          <MentorView
            workspace={workspace}
            onUpdateWorkspace={handleUpdateWorkspace}
            onToast={showToast}
          />
        )}
        {activeSection === 'analytics' && <AnalyticsView workspace={workspace} />}
        {activeSection === 'settings' && (
          <SettingsProfileView
            workspace={workspace}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            onUpdateWorkspace={handleUpdateWorkspace}
            onRerunOnboarding={() =>
              handleUpdateWorkspace((prev) => ({
                ...prev,
                profile: { ...prev.profile, onboardingCompleted: false },
              }))
            }
            onToast={showToast}
          />
        )}
      </AppShell>

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border px-4 py-3 shadow-lg flex items-center gap-2.5 text-xs font-medium ${
            toast.type === 'error'
              ? 'bg-red-50 dark:bg-red-950/90 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
              : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          )}
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-slate-600"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
}

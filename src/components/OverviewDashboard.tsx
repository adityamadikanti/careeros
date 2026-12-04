import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  Check,
  Compass,
  FileText,
  Flame,
  FolderGit2,
  Loader2,
  Map,
  Plus,
  RefreshCw,
} from 'lucide-react';
import type { CareerOSWorkspace, DailyTask, NavSection } from '../types';
import { computeReadiness, getGreeting } from '../lib/metrics';
import { aiGetOverviewInsight, aiPlanMyDay } from '../lib/api';

interface OverviewDashboardProps {
  workspace: CareerOSWorkspace;
  onUpdateWorkspace: (updater: (prev: CareerOSWorkspace) => CareerOSWorkspace) => void;
  onNavigate: (section: NavSection) => void;
  onToast: (message: string, type?: 'success' | 'error') => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  workspace,
  onUpdateWorkspace,
  onNavigate,
  onToast,
}) => {
  const [planningDay, setPlanningDay] = useState(false);
  const [insightText, setInsightText] = useState<string>(
    workspace.profile.aiAssessmentSummary ||
      'Select a target career and generate your phased roadmap to unlock tailored daily execution priorities.'
  );
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [reflectionDraft, setReflectionDraft] = useState(workspace.dailyPlan.reflection);

  const readiness = computeReadiness(workspace);
  const firstName = workspace.profile.name.split(' ')[0] || 'there';
  const upcomingTasks = workspace.roadmapTasks.filter((t) => !t.completed).slice(0, 4);
  const topSkills = workspace.skills.slice(0, 4);

  const dailyTasks = workspace.dailyPlan.tasks;
  const dailyDone = dailyTasks.filter((t) => t.completed).length;
  const dailyPct = dailyTasks.length > 0 ? Math.round((dailyDone / dailyTasks.length) * 100) : 0;

  const handlePlanMyDay = async () => {
    setPlanningDay(true);
    try {
      const tasks = await aiPlanMyDay();
      const today = new Date().toISOString().slice(0, 10);
      onUpdateWorkspace((prev) => ({
        ...prev,
        dailyPlan: {
          ...prev.dailyPlan,
          date: today,
          tasks,
        },
      }));
      onToast('Today’s focus plan updated for your schedule.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to plan day.', 'error');
    } finally {
      setPlanningDay(false);
    }
  };

  const handleRefreshInsight = async () => {
    setLoadingInsight(true);
    try {
      const insight = await aiGetOverviewInsight();
      setInsightText(insight);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not refresh insight.', 'error');
    } finally {
      setLoadingInsight(false);
    }
  };

  const toggleDailyTask = (taskId: string) => {
    onUpdateWorkspace((prev) => {
      const target = prev.dailyPlan.tasks.find((t) => t.id === taskId);
      if (!target) return prev;
      const nextCompleted = !target.completed;
      const deltaMinutes = nextCompleted ? target.durationMinutes : -target.durationMinutes;
      const nextMinutes = Math.max(0, prev.dailyPlan.minutesLoggedToday + deltaMinutes);

      // Also update today's weekday bar cleanly
      const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const todayLabel = dayLabels[new Date().getDay()];
      const nextWeekly = prev.dailyPlan.weeklyHoursByDay.map((d) =>
        d.day === todayLabel
          ? { ...d, hours: Math.max(0, Math.round((nextMinutes / 60) * 10) / 10) }
          : d
      );

      return {
        ...prev,
        dailyPlan: {
          ...prev.dailyPlan,
          tasks: prev.dailyPlan.tasks.map((t) =>
            t.id === taskId ? { ...t, completed: nextCompleted } : t
          ),
          minutesLoggedToday: nextMinutes,
          weeklyHoursByDay: nextWeekly,
        },
      };
    });
  };

  const addCustomDailyTask = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    const item: DailyTask = {
      id: `dt-${Date.now()}`,
      title,
      category: 'Learning',
      durationMinutes: 30,
      completed: false,
    };
    onUpdateWorkspace((prev) => ({
      ...prev,
      dailyPlan: {
        ...prev.dailyPlan,
        tasks: [item, ...prev.dailyPlan.tasks],
      },
    }));
    setNewTaskTitle('');
  };

  const saveReflection = () => {
    onUpdateWorkspace((prev) => ({
      ...prev,
      dailyPlan: {
        ...prev.dailyPlan,
        reflection: reflectionDraft,
      },
    }));
    onToast('Daily reflection saved.');
  };

  return (
    <div className="space-y-6">
      {/* Greeting & Career Goal Header Row */}
      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
              Career Command Center
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white mt-1">
              {getGreeting()}, {firstName}. Let&apos;s build your future.
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 max-w-2xl leading-relaxed">
              {workspace.profile.targetCareerTitle
                ? `Active trajectory: ${workspace.profile.targetCareerTitle}. Keep your daily focus tight—small compounding execution beats scattered browsing.`
                : 'You have not locked in a target career yet. Explore AI-matched paths to activate your phased roadmap.'}
            </p>
          </div>

          {/* Quick Actions */}
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('discovery')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Explore Careers</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Map className="w-3.5 h-3.5" />
              <span>Open Roadmap</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <FolderGit2 className="w-3.5 h-3.5" />
              <span>Build a Project</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('resume')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Improve Resume</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('mentor')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Ask AI Mentor</span>
            </button>
          </div>
        </div>

        {/* Career Goal & Readiness Summary Card */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Target Career Goal
              </span>
              <button
                type="button"
                onClick={() => onNavigate('discovery')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
              >
                Change
              </button>
            </div>
            <p className="font-display text-lg font-semibold text-slate-900 dark:text-white mt-1">
              {workspace.profile.targetCareerTitle || 'Select a Career Path'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {workspace.profile.dailyHoursAvailable}h/day budget · {workspace.dailyPlan.streakDays}-day streak
            </p>
          </div>

          <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Readiness Index
              </span>
              <span className="font-mono text-xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {readiness.overallScore}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                style={{ width: `${readiness.overallScore}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
              Weighted from roadmap ({readiness.roadmapPct}%), skills ({readiness.skillsPct}%), projects ({readiness.projectsPct}%), and prep ({readiness.prepPct}%). Internal progress metric only.
            </p>
          </div>
        </div>
      </div>

      {/* Main Workspace Grid: Daily Focus + AI Insight + Skills + Milestones */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Daily Career Action Plan */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Today&apos;s Focus
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {dailyDone}/{dailyTasks.length} completed ({dailyPct}%) · {workspace.dailyPlan.minutesLoggedToday} min logged today
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-amber-600 dark:text-amber-400 mr-1">
                <Flame className="w-3.5 h-3.5" />
                {workspace.dailyPlan.streakDays}d
              </span>
              <button
                type="button"
                onClick={handlePlanMyDay}
                disabled={planningDay}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white transition-colors whitespace-nowrap shrink-0"
              >
                {planningDay ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                <span>{planningDay ? 'Planning...' : 'Plan My Day'}</span>
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 my-2">
            {dailyTasks.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No daily tasks scheduled yet. Click &ldquo;Plan My Day&rdquo; to generate a realistic focus list.
                </p>
              </div>
            ) : (
              dailyTasks.map((task) => (
                <div
                  key={task.id}
                  className="py-3 flex items-start justify-between gap-3 group"
                >
                  <button
                    type="button"
                    onClick={() => toggleDailyTask(task.id)}
                    className="flex items-start gap-3 text-left flex-1 min-w-0"
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                        task.completed
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-700 group-hover:border-indigo-500'
                      }`}
                    >
                      {task.completed && <Check className="w-3 h-3" />}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          task.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {task.category} · {task.durationMinutes} min
                      </p>
                    </div>
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={addCustomDailyTask} className="flex gap-2 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add a quick priority for today..."
              className="flex-1 px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </form>

          {/* Daily Reflection */}
          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="daily-reflection"
                className="text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Daily Reflection
              </label>
              <button
                type="button"
                onClick={saveReflection}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Save note
              </button>
            </div>
            <textarea
              id="daily-reflection"
              rows={2}
              value={reflectionDraft}
              onChange={(e) => setReflectionDraft(e.target.value)}
              placeholder="What clicked today, or what slowed you down?"
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>
        </section>

        {/* Right Column: AI Insight, Skills Snapshot, Upcoming Milestones */}
        <div className="lg:col-span-5 space-y-6">
          {/* AI Career Insight */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                AI Career Insight
              </h3>
              <button
                type="button"
                onClick={handleRefreshInsight}
                disabled={loadingInsight}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingInsight ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {insightText}
            </p>
          </section>

          {/* Skill Development Snapshot */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Skill Development
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('skills')}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
              >
                <span>View all</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {topSkills.length === 0 ? (
              <p className="text-xs text-slate-500">
                Complete discovery or select a target career to populate your skill gap analysis.
              </p>
            ) : (
              <div className="space-y-3.5">
                {topSkills.map((skill) => (
                  <div key={skill.id}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate pr-2">
                        {skill.name}
                      </span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                        {skill.currentProficiency}% / {skill.requiredProficiency}%
                      </span>
                    </div>
                    <div className="relative h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 bg-indigo-200 dark:bg-indigo-950 rounded-full"
                        style={{ width: `${skill.requiredProficiency}%` }}
                      />
                      <div
                        className="relative h-full bg-indigo-600 dark:bg-indigo-500 rounded-full transition-all"
                        style={{ width: `${skill.currentProficiency}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Upcoming Milestones */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Upcoming Milestones
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
              >
                <span>Roadmap</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {upcomingTasks.length === 0 ? (
              <p className="text-xs text-slate-500">
                No pending roadmap tasks. Generate a roadmap from AI Career Discovery or My Career Roadmap.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {upcomingTasks.map((task) => (
                  <div key={task.id} className="py-2.5 first:pt-0 last:pb-0">
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      {task.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {task.priority} priority · {task.estimatedTime} · Due {task.deadline}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

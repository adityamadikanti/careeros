import React from 'react';
import type { CareerOSWorkspace } from '../types';
import { ROADMAP_PHASES, computeReadiness } from '../lib/metrics';

interface AnalyticsViewProps {
  workspace: CareerOSWorkspace;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ workspace }) => {
  const readiness = computeReadiness(workspace);
  const weeklyHours = workspace.dailyPlan.weeklyHoursByDay;
  const maxDailyHours = Math.max(3, ...weeklyHours.map((d) => d.hours));

  const pipelineCounts = {
    Saved: workspace.jobs.filter((j) => j.status === 'Saved' || j.status === 'Interested').length,
    Applied: workspace.jobs.filter((j) => j.status === 'Applied').length,
    Assessment: workspace.jobs.filter((j) => j.status === 'Assessment').length,
    Interview: workspace.jobs.filter((j) => j.status === 'Interview').length,
    Offer: workspace.jobs.filter((j) => j.status === 'Offer').length,
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Strip */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Overall Career Readiness</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {readiness.overallScore}%
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Internal progress score, not an employment guarantee
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Roadmap Completion</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white mt-1">
            {readiness.completedRoadmapCount}/{readiness.totalRoadmapCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {readiness.roadmapPct}% milestones finished
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Projects Shipped / Active</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white mt-1">
            {readiness.completedProjectsCount} / {readiness.activeProjectsCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Completed vs. in progress</p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Learning Hours & Streak</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-indigo-600 dark:text-indigo-400 mt-1">
            {readiness.totalHoursLogged}h
          </p>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {workspace.dailyPlan.streakDays}-day consistency streak
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Weekly Learning Consistency SVG Bar Chart */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Weekly Learning Consistency
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Target daily budget: {workspace.profile.dailyHoursAvailable}h/day
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500">
              {weeklyHours.reduce((s, d) => s + d.hours, 0).toFixed(1)}h this week
            </span>
          </div>

          <div className="h-52 flex items-end gap-3 pt-4">
            {weeklyHours.map((d) => {
              const heightPct = Math.max(4, Math.round((d.hours / maxDailyHours) * 100));
              const metGoal = d.hours >= workspace.profile.dailyHoursAvailable;
              return (
                <div key={d.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="font-mono text-[11px] tabular-nums text-slate-500">
                    {d.hours}h
                  </span>
                  <div className="w-full max-w-[44px] h-36 bg-slate-100 dark:bg-slate-800/80 rounded-lg flex items-end overflow-hidden">
                    <div
                      className={`w-full rounded-t-md transition-all duration-300 ${
                        metGoal ? 'bg-emerald-500' : 'bg-indigo-500'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {d.day}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Readiness Component Breakdown */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Readiness Score Breakdown
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Transparently weighted from verified activity in your Career OS
            </p>
          </div>

          <div className="space-y-4 my-5">
            {[
              { label: 'Roadmap Execution (35% weight)', value: readiness.roadmapPct, color: 'bg-indigo-500' },
              { label: 'Skill Target Mastery (30% weight)', value: readiness.skillsPct, color: 'bg-emerald-500' },
              { label: 'Portfolio Projects (20% weight)', value: readiness.projectsPct, color: 'bg-violet-500' },
              { label: 'Resume & Pipeline Prep (15% weight)', value: readiness.prepPct, color: 'bg-amber-500' },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-700 dark:text-slate-300">{row.label}</span>
                  <span className="font-mono tabular-nums font-medium">{row.value}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${row.color}`}
                    style={{ width: `${row.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-3">
            Note: Readiness is an internal preparation indicator to guide your focus, not a guarantee of hiring outcomes.
          </p>
        </section>
      </div>

      {/* Roadmap Phase Progress & Application Pipeline */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
            Progress by Roadmap Phase
          </h3>
          <div className="space-y-3.5">
            {ROADMAP_PHASES.map((phase) => {
              const tasks = workspace.roadmapTasks.filter((t) => t.phase === phase.key);
              const done = tasks.filter((t) => t.completed).length;
              const pct = tasks.length > 0 ? Math.round((done / tasks.length) * 100) : 0;
              return (
                <div key={phase.key}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {phase.label}
                    </span>
                    <span className="font-mono tabular-nums text-slate-500">
                      {done}/{tasks.length} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
            Application Activity Funnel
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {Object.entries(pipelineCounts).map(([stage, count]) => (
              <div key={stage} className="py-3 flex items-center justify-between text-sm">
                <span className="text-slate-700 dark:text-slate-300">{stage}</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {count}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

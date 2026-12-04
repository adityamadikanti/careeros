import React, { useState } from 'react';
import {
  Check,
  ExternalLink,
  Loader2,
  Map,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type {
  CareerOSWorkspace,
  NavSection,
  RoadmapPhaseKey,
  RoadmapTask,
  TaskPriority,
} from '../types';
import { ROADMAP_PHASES } from '../lib/metrics';
import { aiGenerateRoadmap } from '../lib/api';
import { safeHttpUrl } from '../lib/url';

interface RoadmapViewProps {
  workspace: CareerOSWorkspace;
  onUpdateWorkspace: (updater: (prev: CareerOSWorkspace) => CareerOSWorkspace) => void;
  onNavigate: (section: NavSection) => void;
  onToast: (message: string, type?: 'success' | 'error') => void;
}

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  workspace,
  onUpdateWorkspace,
  onNavigate,
  onToast,
}) => {
  const [selectedPhase, setSelectedPhase] = useState<'all' | RoadmapPhaseKey>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'completed'>('all');
  const [regenerating, setRegenerating] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPhase, setNewPhase] = useState<RoadmapPhaseKey>('phase_2_skills');
  const [newPriority, setNewPriority] = useState<TaskPriority>('Medium');
  const [newEstTime, setNewEstTime] = useState('3h');
  const [newDeadline, setNewDeadline] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  });

  const totalCount = workspace.roadmapTasks.length;
  const completedCount = workspace.roadmapTasks.filter((t) => t.completed).length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const targetCareer =
    workspace.careers.find((c) => c.id === workspace.profile.targetCareerId) ||
    workspace.careers.find((c) => c.title === workspace.profile.targetCareerTitle) ||
    workspace.careers[0];

  const handleRegenerate = async () => {
    if (!targetCareer) {
      onToast('Please choose a target career in AI Career Discovery first.', 'error');
      onNavigate('discovery');
      return;
    }
    setRegenerating(true);
    try {
      const result = await aiGenerateRoadmap(targetCareer);
      onUpdateWorkspace((prev) => ({
        ...prev,
        roadmapTasks: result.roadmapTasks,
        skills: result.skills.length > 0 ? result.skills : prev.skills,
      }));
      onToast(`Generated ${result.roadmapTasks.length} personalized roadmap milestones.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Roadmap generation failed.', 'error');
    } finally {
      setRegenerating(false);
    }
  };

  const toggleTask = (id: string) => {
    onUpdateWorkspace((prev) => ({
      ...prev,
      roadmapTasks: prev.roadmapTasks.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t
      ),
    }));
  };

  const deleteTask = (id: string) => {
    onUpdateWorkspace((prev) => ({
      ...prev,
      roadmapTasks: prev.roadmapTasks.filter((t) => t.id !== id),
    }));
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const task: RoadmapTask = {
      id: `rm-${Date.now()}`,
      phase: newPhase,
      title: newTitle.trim(),
      description: newDesc.trim() || 'Custom milestone added to your career roadmap.',
      priority: newPriority,
      estimatedTime: newEstTime.trim() || '2h',
      deadline: newDeadline,
      completed: false,
      resources: [],
    };
    onUpdateWorkspace((prev) => ({
      ...prev,
      roadmapTasks: [...prev.roadmapTasks, task],
    }));
    setNewTitle('');
    setNewDesc('');
    setShowAddForm(false);
    onToast('Roadmap task added.');
  };

  const visiblePhases = ROADMAP_PHASES.filter(
    (p) => selectedPhase === 'all' || p.key === selectedPhase
  );

  return (
    <div className="space-y-6">
      {/* Summary Header */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
              Target Career · {workspace.profile.targetCareerTitle || 'Not selected'}
            </p>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white mt-0.5">
              5-Phase Personalized Career Roadmap
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              Calibrated for {workspace.profile.dailyHoursAvailable}h/day study time · {completedCount} of {totalCount} milestones completed ({pct}%)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAddForm((s) => !s)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Task</span>
            </button>
            <button
              type="button"
              onClick={handleRegenerate}
              disabled={regenerating}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white transition-colors whitespace-nowrap shrink-0"
            >
              {regenerating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>{regenerating ? 'Generating...' : 'Regenerate AI Roadmap'}</span>
            </button>
          </div>
        </div>

        {/* Overall Progress Bar */}
        <div className="mt-5">
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Filters */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedPhase('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedPhase === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              All Phases
            </button>
            {ROADMAP_PHASES.map((phase) => (
              <button
                key={phase.key}
                type="button"
                onClick={() => setSelectedPhase(phase.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedPhase === phase.key
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {phase.shortLabel}
              </button>
            ))}
          </div>

          <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {(['all', 'open', 'completed'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                  statusFilter === st
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Add Custom Task Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddTask}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4"
        >
          <h3 className="font-display text-sm font-semibold">Add Custom Milestone</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Task title"
              className="sm:col-span-2 px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
            <select
              value={newPhase}
              onChange={(e) => setNewPhase(e.target.value as RoadmapPhaseKey)}
              className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            >
              {ROADMAP_PHASES.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
            <select
              value={newPriority}
              onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
              className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            >
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Brief description & outcome"
              className="sm:col-span-1 px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
            <input
              type="text"
              value={newEstTime}
              onChange={(e) => setNewEstTime(e.target.value)}
              placeholder="Estimated time (e.g. 4h)"
              className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
            <input
              type="date"
              value={newDeadline}
              onChange={(e) => setNewDeadline(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-500"
            >
              Save Milestone
            </button>
          </div>
        </form>
      )}

      {/* Phase Sections */}
      {totalCount === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-12 text-center">
          <Map className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            Your roadmap is empty
          </p>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Select a target career in AI Career Discovery or click Regenerate AI Roadmap above.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('discovery')}
            className="px-4 py-2 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-500"
          >
            Go to Career Discovery
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {visiblePhases.map((phase) => {
            const phaseTasksAll = workspace.roadmapTasks.filter((t) => t.phase === phase.key);
            const phaseTasks = phaseTasksAll.filter((t) => {
              if (statusFilter === 'open') return !t.completed;
              if (statusFilter === 'completed') return t.completed;
              return true;
            });
            const phaseDone = phaseTasksAll.filter((t) => t.completed).length;

            return (
              <section
                key={phase.key}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      {phase.label}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {phase.subtitle}
                    </p>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {phaseDone}/{phaseTasksAll.length} done
                  </span>
                </div>

                {phaseTasks.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">
                    No tasks match the current filter in this phase.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {phaseTasks.map((task) => (
                      <div
                        key={task.id}
                        className="py-4 flex items-start justify-between gap-4"
                      >
                        <div className="flex items-start gap-3.5 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => toggleTask(task.id)}
                            aria-label={`Mark ${task.title} as ${task.completed ? 'incomplete' : 'complete'}`}
                            className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              task.completed
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'border-slate-300 dark:border-slate-700 hover:border-indigo-500'
                            }`}
                          >
                            {task.completed && <Check className="w-3.5 h-3.5" />}
                          </button>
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
                            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                              {task.description}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 tabular-nums">
                              <span
                                className={
                                  task.priority === 'High'
                                    ? 'text-amber-600 dark:text-amber-400 font-medium'
                                    : ''
                                }
                              >
                                {task.priority} priority
                              </span>{' '}
                              · {task.estimatedTime} · Due {task.deadline}
                            </p>

                            {task.resources.length > 0 && (
                              <div className="mt-2.5 flex flex-wrap gap-3">
                                {task.resources.map((res, rIdx) => {
                                  const href = safeHttpUrl(res.url);
                                  if (!href) return null;
                                  return (
                                    <a
                                      key={rIdx}
                                      href={href}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                                    >
                                      <span>{res.title}</span>
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => deleteTask(task.id)}
                          aria-label={`Delete ${task.title}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};

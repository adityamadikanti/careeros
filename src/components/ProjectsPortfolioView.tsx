import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  Github,
  Loader2,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import type { CareerOSWorkspace, CareerProject, ProjectStatus } from '../types';
import { aiGenerateProjects } from '../lib/api';
import { safeHttpUrl } from '../lib/url';

interface ProjectsPortfolioViewProps {
  workspace: CareerOSWorkspace;
  onUpdateWorkspace: (updater: (prev: CareerOSWorkspace) => CareerOSWorkspace) => void;
  onToast: (message: string, type?: 'success' | 'error') => void;
}

export const ProjectsPortfolioView: React.FC<ProjectsPortfolioViewProps> = ({
  workspace,
  onUpdateWorkspace,
  onToast,
}) => {
  const [filter, setFilter] = useState<'all' | ProjectStatus>('all');
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [focusArea, setFocusArea] = useState('');
  const [generating, setGenerating] = useState(false);
  const [editingProject, setEditingProject] = useState<CareerProject | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const ideas = await aiGenerateProjects(difficulty, focusArea.trim() || undefined);
      onUpdateWorkspace((prev) => ({
        ...prev,
        projects: [...ideas, ...prev.projects],
      }));
      setFocusArea('');
      onToast(`Generated ${ideas.length} tailored portfolio projects.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Project generation failed.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const updateProjectStatus = (id: string, status: ProjectStatus) => {
    onUpdateWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === id ? { ...p, status } : p)),
    }));
    onToast(`Project moved to ${status}.`);
  };

  const saveEditedProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;
    onUpdateWorkspace((prev) => {
      const exists = prev.projects.some((p) => p.id === editingProject.id);
      const nextProjects = exists
        ? prev.projects.map((p) => (p.id === editingProject.id ? editingProject : p))
        : [editingProject, ...prev.projects];
      return {
        ...prev,
        projects: nextProjects,
      };
    });
    setEditingProject(null);
    onToast('Project details saved.');
  };

  const openBlankProject = () => {
    setEditingProject({
      id: `proj-${Date.now()}`,
      name: '',
      problemStatement: '',
      whatYouWillBuild: '',
      technologies: [],
      executionPlan: ['Define scope and schema', 'Build core feature', 'Write README & publish'],
      expectedOutcome: '',
      portfolioValue: '',
      difficulty: 'Intermediate',
      estimatedDuration: '2 weeks',
      status: 'In Progress',
      githubUrl: '',
      liveDemoUrl: '',
      keyLearnings: '',
    });
  };

  const visibleProjects =
    filter === 'all'
      ? workspace.projects
      : workspace.projects.filter((p) => p.status === filter);

  const portfolioProjects = workspace.projects.filter(
    (p) => p.status === 'Completed' || p.status === 'In Progress'
  );

  return (
    <div className="space-y-6">
      {/* AI Project Idea Generator */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              Project & Portfolio Studio
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Turn theoretical skills into proof-of-work case studies calibrated for {workspace.profile.targetCareerTitle || 'your target career'}.
            </p>
          </div>

          <button
            type="button"
            onClick={openBlankProject}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Custom Project</span>
          </button>
        </div>

        <form onSubmit={handleGenerate} className="mt-5 grid sm:grid-cols-12 gap-3">
          <select
            value={difficulty}
            onChange={(e) =>
              setDifficulty(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')
            }
            className="sm:col-span-3 px-3 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          >
            <option value="Beginner">Beginner Project</option>
            <option value="Intermediate">Intermediate Project</option>
            <option value="Advanced">Advanced Project</option>
          </select>
          <input
            type="text"
            value={focusArea}
            onChange={(e) => setFocusArea(e.target.value)}
            placeholder="Optional focus (e.g., SQL cohort analysis, full-stack auth, LLM evals)..."
            className="sm:col-span-6 px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
          <button
            type="submit"
            disabled={generating}
            className="sm:col-span-3 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white transition-colors whitespace-nowrap shrink-0"
          >
            {generating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{generating ? 'Generating...' : 'Generate Project Ideas'}</span>
          </button>
        </form>

        {/* Filter Bar */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {(['all', 'Recommended', 'In Progress', 'Completed'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab === 'all' ? `All (${workspace.projects.length})` : tab}
              </button>
            ))}
          </div>

          <span className="text-xs text-slate-500 tabular-nums">
            {portfolioProjects.length} active or shipped in portfolio
          </span>
        </div>
      </section>

      {/* Project Cards */}
      {visibleProjects.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-12 text-center">
          <FolderGit2 className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <p className="text-sm font-medium">No projects in this view</p>
          <p className="text-xs text-slate-500 mt-1">
            Generate AI project briefs tailored to your skill gaps or add an existing project.
          </p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-5">
          {visibleProjects.map((proj) => (
            <article
              key={proj.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {proj.difficulty} · {proj.estimatedDuration} ·{' '}
                      <span
                        className={
                          proj.status === 'Completed'
                            ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                            : proj.status === 'In Progress'
                            ? 'text-indigo-600 dark:text-indigo-400 font-medium'
                            : ''
                        }
                      >
                        {proj.status}
                      </span>
                    </p>
                    <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white mt-0.5">
                      {proj.name}
                    </h3>
                  </div>

                  <select
                    aria-label={`Change status for ${proj.name}`}
                    value={proj.status}
                    onChange={(e) => updateProjectStatus(proj.id, e.target.value as ProjectStatus)}
                    className="px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  >
                    <option value="Recommended">Recommended</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <div className="mt-4 space-y-3 text-xs">
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Problem:{' '}
                    </span>
                    <span className="text-slate-600 dark:text-slate-400">
                      {proj.problemStatement}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      What you will build:{' '}
                    </span>
                    <span className="text-slate-600 dark:text-slate-400">
                      {proj.whatYouWillBuild}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Stack:{' '}
                    </span>
                    <span className="text-slate-600 dark:text-slate-400">
                      {proj.technologies.join(' · ')}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Portfolio value:{' '}
                    </span>
                    <span className="text-slate-600 dark:text-slate-400">{proj.portfolioValue}</span>
                  </div>
                </div>

                {proj.executionPlan.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
                      Execution Plan
                    </p>
                    <ol className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 list-decimal list-inside">
                      {proj.executionPlan.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ol>
                  </div>
                )}

                {proj.keyLearnings && (
                  <div className="mt-3 text-xs text-emerald-700 dark:text-emerald-400">
                    <span className="font-semibold">Key learning: </span>
                    {proj.keyLearnings}
                  </div>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 text-xs">
                  {safeHttpUrl(proj.githubUrl) && (
                    <a
                      href={safeHttpUrl(proj.githubUrl)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      <Github className="w-3.5 h-3.5" />
                      <span>Repository</span>
                    </a>
                  )}
                  {safeHttpUrl(proj.liveDemoUrl) && (
                    <a
                      href={safeHttpUrl(proj.liveDemoUrl)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Live Demo</span>
                    </a>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setEditingProject({ ...proj })}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Edit Links & Notes
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Portfolio Showcase Strip */}
      {portfolioProjects.length > 0 && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
            Portfolio Showcase Summary
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Active and completed case studies ready to cite in your Resume and interviews.
          </p>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {portfolioProjects.map((p) => (
              <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      p.status === 'Completed' ? 'text-emerald-500' : 'text-indigo-500'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {p.technologies.join(' · ')}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono text-slate-500 shrink-0">{p.status}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Edit Project Modal */}
      {editingProject && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingProject(null)}
        >
          <form
            onSubmit={saveEditedProject}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-base font-semibold">Project Details & Links</h3>
              <button
                type="button"
                onClick={() => setEditingProject(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Project Name</label>
              <input
                type="text"
                required
                value={editingProject.name}
                onChange={(e) => setEditingProject({ ...editingProject, name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                What You Built / Description
              </label>
              <textarea
                rows={2}
                value={editingProject.whatYouWillBuild}
                onChange={(e) =>
                  setEditingProject({ ...editingProject, whatYouWillBuild: e.target.value })
                }
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  GitHub Repository URL
                </label>
                <input
                  type="url"
                  value={editingProject.githubUrl}
                  onChange={(e) =>
                    setEditingProject({ ...editingProject, githubUrl: e.target.value })
                  }
                  placeholder="https://github.com/..."
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  Live Demo URL
                </label>
                <input
                  type="url"
                  value={editingProject.liveDemoUrl}
                  onChange={(e) =>
                    setEditingProject({ ...editingProject, liveDemoUrl: e.target.value })
                  }
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Key Learnings & Takeaways
              </label>
              <textarea
                rows={2}
                value={editingProject.keyLearnings}
                onChange={(e) =>
                  setEditingProject({ ...editingProject, keyLearnings: e.target.value })
                }
                placeholder="What technical or product challenge did you solve?"
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingProject(null)}
                className="px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-500"
              >
                Save Project
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import {
  ArrowRight,
  Clock,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  Target,
} from 'lucide-react';
import type { CareerOSWorkspace, SkillItem } from '../types';
import { aiRecommendNextSkill } from '../lib/api';
import { safeHttpUrl } from '../lib/url';

interface SkillDevelopmentViewProps {
  workspace: CareerOSWorkspace;
  onUpdateWorkspace: (updater: (prev: CareerOSWorkspace) => CareerOSWorkspace) => void;
  onToast: (message: string, type?: 'success' | 'error') => void;
}

export const SkillDevelopmentView: React.FC<SkillDevelopmentViewProps> = ({
  workspace,
  onUpdateWorkspace,
  onToast,
}) => {
  const [loadingNext, setLoadingNext] = useState(false);
  const [showAddSkill, setShowAddSkill] = useState(false);
  const [skillName, setSkillName] = useState('');
  const [skillCategory, setSkillCategory] = useState('Technical');
  const [currentProf, setCurrentProf] = useState(30);
  const [requiredProf, setRequiredProf] = useState(85);
  const [priority, setPriority] = useState<SkillItem['priority']>('High');

  const handleRecommendNext = async () => {
    setLoadingNext(true);
    try {
      const rec = await aiRecommendNextSkill();
      onUpdateWorkspace((prev) => ({
        ...prev,
        nextSkillRecommendation: rec,
      }));
      onToast(`Recommended next focus: ${rec.skillName}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to analyze next skill.', 'error');
    } finally {
      setLoadingNext(false);
    }
  };

  const updateSkillProficiency = (id: string, value: number) => {
    onUpdateWorkspace((prev) => ({
      ...prev,
      skills: prev.skills.map((s) =>
        s.id === id ? { ...s, currentProficiency: Math.max(0, Math.min(100, value)) } : s
      ),
    }));
  };

  const logSkillHour = (id: string) => {
    onUpdateWorkspace((prev) => ({
      ...prev,
      skills: prev.skills.map((s) =>
        s.id === id
          ? {
              ...s,
              hoursLogged: (s.hoursLogged || 0) + 1,
              currentProficiency: Math.min(100, s.currentProficiency + 2),
            }
          : s
      ),
    }));
    onToast('Logged +1h practice and updated proficiency estimate.');
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillName.trim()) return;
    const item: SkillItem = {
      id: `sk-${Date.now()}`,
      name: skillName.trim(),
      category: skillCategory.trim() || 'Technical',
      currentProficiency: currentProf,
      requiredProficiency: requiredProf,
      priority,
      recommendedNextAction: 'Practice fundamentals and apply this skill inside a portfolio project.',
      learningPath: ['Core concepts & syntax', 'Guided exercises', 'Applied project integration'],
      resources: [],
      hoursLogged: 0,
    };
    onUpdateWorkspace((prev) => ({
      ...prev,
      skills: [item, ...prev.skills],
    }));
    setSkillName('');
    setShowAddSkill(false);
    onToast(`Added ${item.name} to your skill tracker.`);
  };

  const rec = workspace.nextSkillRecommendation;

  return (
    <div className="space-y-6">
      {/* "What Should I Learn Next?" AI Spotlight */}
      <section className="rounded-xl border border-indigo-200 dark:border-indigo-900/70 bg-white dark:bg-[#111827] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
              AI Skill Prioritization
            </p>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white mt-0.5">
              What Should I Learn Next?
            </h2>
          </div>

          <button
            type="button"
            onClick={handleRecommendNext}
            disabled={loadingNext}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white transition-colors whitespace-nowrap shrink-0"
          >
            {loadingNext ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>{loadingNext ? 'Analyzing Skill Gaps...' : 'Analyze My Next Skill'}</span>
          </button>
        </div>

        {rec ? (
          <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 space-y-2">
              <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {rec.skillName}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {rec.rationale}
              </p>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                Estimated leverage: {rec.estimatedImpact}
              </p>
            </div>
            <div className="lg:col-span-5 rounded-lg bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Immediate 45-Minute Action
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  {rec.immediateStep}
                </p>
              </div>
              {rec.suggestedResource && safeHttpUrl(rec.suggestedResource.url) && (
                <a
                  href={safeHttpUrl(rec.suggestedResource.url)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  <span>{rec.suggestedResource.title}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-500 mt-3">
            Click &ldquo;Analyze My Next Skill&rdquo; to evaluate your roadmap, target career, and current skill gaps.
          </p>
        )}
      </section>

      {/* Skill Gap Header & Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Skill Gap Matrix ({workspace.skills.length})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Adjust sliders as your mastery grows or log study hours to track proficiency over time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddSkill((s) => !s)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Track New Skill</span>
        </button>
      </div>

      {showAddSkill && (
        <form
          onSubmit={handleAddSkill}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Skill Name</label>
            <input
              type="text"
              required
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              placeholder="e.g., TypeScript"
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Category</label>
            <input
              type="text"
              value={skillCategory}
              onChange={(e) => setSkillCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Current ({currentProf}%)
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={currentProf}
              onChange={(e) => setCurrentProf(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Target ({requiredProf}%)
            </label>
            <input
              type="range"
              min={20}
              max={100}
              value={requiredProf}
              onChange={(e) => setRequiredProf(Number(e.target.value))}
              className="w-full accent-emerald-600"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as SkillItem['priority'])}
              className="flex-1 px-2.5 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            >
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Nice to Have">Nice to Have</option>
            </select>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-500 whitespace-nowrap shrink-0"
            >
              Add
            </button>
          </div>
        </form>
      )}

      {workspace.skills.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-12 text-center">
          <Target className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <p className="text-sm font-medium">No skill gaps mapped yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Add a skill manually or generate a roadmap from AI Career Discovery.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {workspace.skills.map((skill) => {
            const gap = Math.max(0, skill.requiredProficiency - skill.currentProficiency);
            return (
              <article
                key={skill.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {skill.category} · {skill.priority} priority · {skill.hoursLogged || 0}h logged
                      </p>
                      <h4 className="font-display text-base font-semibold text-slate-900 dark:text-white mt-0.5">
                        {skill.name}
                      </h4>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                        {skill.currentProficiency}%
                      </span>
                      <span className="font-mono text-xs tabular-nums text-slate-400">
                        {' '}
                        / {skill.requiredProficiency}%
                      </span>
                      <p className="text-[11px] font-mono tabular-nums text-amber-600 dark:text-amber-400">
                        {gap > 0 ? `${gap}% gap` : 'Target met'}
                      </p>
                    </div>
                  </div>

                  {/* Interactive Proficiency Bar & Slider */}
                  <div className="mt-4">
                    <div className="relative h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-2">
                      <div
                        className="absolute inset-y-0 left-0 bg-indigo-200 dark:bg-indigo-950 rounded-full"
                        style={{ width: `${skill.requiredProficiency}%` }}
                      />
                      <div
                        className={`relative h-full rounded-full transition-all ${
                          gap === 0 ? 'bg-emerald-500' : 'bg-indigo-600 dark:bg-indigo-500'
                        }`}
                        style={{ width: `${skill.currentProficiency}%` }}
                      />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      aria-label={`Update ${skill.name} proficiency`}
                      value={skill.currentProficiency}
                      onChange={(e) => updateSkillProficiency(skill.id, Number(e.target.value))}
                      className="w-full h-1.5 accent-indigo-600 cursor-pointer"
                    />
                  </div>

                  {/* Recommended Next Action */}
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Recommended next action
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      {skill.recommendedNextAction}
                    </p>
                  </div>

                  {/* Beginner -> Advanced Path */}
                  {skill.learningPath.length > 0 && (
                    <div className="mt-3">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                        Learning Progression
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                        {skill.learningPath.map((step, idx) => (
                          <React.Fragment key={idx}>
                            <span>{step}</span>
                            {idx < skill.learningPath.length - 1 && (
                              <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-3">
                    {skill.resources.map((res, rIdx) => {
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

                  <button
                    type="button"
                    onClick={() => logSkillHour(skill.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Log +1h Practice</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  Columns2,
  Compass,
  Loader2,
  RefreshCw,
  Target,
  X,
} from 'lucide-react';
import type { CareerOSWorkspace, CareerOption, NavSection } from '../types';
import { aiDiscoverCareers, aiGenerateRoadmap } from '../lib/api';

interface CareerDiscoveryViewProps {
  workspace: CareerOSWorkspace;
  onUpdateWorkspace: (updater: (prev: CareerOSWorkspace) => CareerOSWorkspace) => void;
  onNavigate: (section: NavSection) => void;
  onToast: (message: string, type?: 'success' | 'error') => void;
}

export const CareerDiscoveryView: React.FC<CareerDiscoveryViewProps> = ({
  workspace,
  onUpdateWorkspace,
  onNavigate,
  onToast,
}) => {
  const [filter, setFilter] = useState<'all' | 'saved'>('all');
  const [customFocus, setCustomFocus] = useState('');
  const [discovering, setDiscovering] = useState(false);
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const visibleCareers =
    filter === 'saved' ? workspace.careers.filter((c) => c.saved) : workspace.careers;

  const comparedCareers = workspace.careers.filter((c) => compareIds.includes(c.id));

  const handleRunDiscovery = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setDiscovering(true);
    try {
      const result = await aiDiscoverCareers(workspace.profile, customFocus.trim() || undefined);
      onUpdateWorkspace((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          aiAssessmentSummary: result.aiAssessmentSummary,
        },
        careers: result.careers,
        skills: prev.skills.length > 0 ? prev.skills : result.skills,
      }));
      onToast(`Discovered ${result.careers.length} career paths aligned with your profile.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Career discovery failed.', 'error');
    } finally {
      setDiscovering(false);
    }
  };

  const toggleSave = (careerId: string) => {
    onUpdateWorkspace((prev) => ({
      ...prev,
      careers: prev.careers.map((c) => (c.id === careerId ? { ...c, saved: !c.saved } : c)),
    }));
  };

  const toggleCompare = (careerId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(careerId)) return prev.filter((id) => id !== careerId);
      if (prev.length >= 3) {
        onToast('You can compare up to 3 careers at once.', 'error');
        return prev;
      }
      return [...prev, careerId];
    });
  };

  const handleSelectTargetCareer = async (career: CareerOption) => {
    setSelectingId(career.id);
    try {
      const generated = await aiGenerateRoadmap(career);
      onUpdateWorkspace((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          targetCareerId: career.id,
          targetCareerTitle: career.title,
        },
        roadmapTasks: generated.roadmapTasks,
        skills: generated.skills,
        notifications: [
          {
            id: `notif-target-${Date.now()}`,
            title: `Target Career Updated: ${career.title}`,
            detail: `Generated a ${generated.roadmapTasks.length}-milestone roadmap and ${generated.skills.length} skill gap tracks.`,
            createdAt: new Date().toISOString(),
            read: false,
            section: 'roadmap',
          },
          ...prev.notifications,
        ],
      }));
      onToast(`${career.title} set as target career with a fresh 5-phase roadmap.`);
      onNavigate('roadmap');
    } catch (err) {
      // Still allow selecting the target career even if roadmap AI fails, and surface error
      onUpdateWorkspace((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          targetCareerId: career.id,
          targetCareerTitle: career.title,
        },
      }));
      onToast(
        err instanceof Error
          ? `Selected ${career.title}, but roadmap generation failed: ${err.message}`
          : 'Selected target career.',
        'error'
      );
    } finally {
      setSelectingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & AI Exploration Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              AI Career Discovery Engine
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
              Explore paths matched to your skills, strengths, study bandwidth, and goals. Compatibility scores are AI-generated estimates—never a deterministic guarantee.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {compareIds.length >= 2 && (
              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 whitespace-nowrap shrink-0"
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>Compare ({compareIds.length})</span>
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleRunDiscovery} className="mt-5 flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={customFocus}
            onChange={(e) => setCustomFocus(e.target.value)}
            placeholder="Optional exploration angle (e.g., AI safety, healthcare data, fintech engineering)..."
            className="flex-1 px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
          <button
            type="submit"
            disabled={discovering}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white transition-colors whitespace-nowrap shrink-0"
          >
            {discovering ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            <span>{discovering ? 'Analyzing Profile...' : 'Discover Career Paths'}</span>
          </button>
        </form>

        {/* Filter Segmented Control */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === 'all'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              All Paths ({workspace.careers.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('saved')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === 'saved'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Saved ({workspace.careers.filter((c) => c.saved).length})
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select 2–3 paths to compare trade-offs side by side.
          </p>
        </div>
      </div>

      {/* Career Cards */}
      {visibleCareers.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-12 text-center">
          <Compass className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            {filter === 'saved' ? 'No saved career paths yet.' : 'No career recommendations yet.'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Click &ldquo;Discover Career Paths&rdquo; above to generate personalized recommendations from your profile.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {visibleCareers.map((career) => {
            const isTarget =
              workspace.profile.targetCareerId === career.id ||
              workspace.profile.targetCareerTitle === career.title;
            const isCompared = compareIds.includes(career.id);
            const isGenerating = selectingId === career.id;

            return (
              <article
                key={career.id}
                className={`rounded-xl border bg-white dark:bg-[#111827] p-6 flex flex-col justify-between transition-colors ${
                  isTarget
                    ? 'border-indigo-500 dark:border-indigo-500'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {career.difficultyLevel} · {career.estimatedPrepTime} ·{' '}
                        <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                          {career.compatibilityScore}% AI Fit Estimate
                        </span>
                      </p>
                      <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white mt-1">
                        {career.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleSave(career.id)}
                      aria-label={career.saved ? 'Remove from saved' : 'Save career path'}
                      className={`p-2 rounded-lg border transition-colors shrink-0 ${
                        career.saved
                          ? 'border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400'
                          : 'border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
                    {career.description}
                  </p>

                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-3 text-xs">
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Why this fits you:{' '}
                      </span>
                      <span className="text-slate-600 dark:text-slate-400">{career.whyItMatches}</span>
                    </div>

                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Required skills:{' '}
                      </span>
                      <span className="text-slate-600 dark:text-slate-400">
                        {career.requiredSkills.join(' · ')}
                      </span>
                    </div>

                    {career.missingSkills.length > 0 && (
                      <div>
                        <span className="font-semibold text-amber-700 dark:text-amber-400">
                          Key gaps to close:{' '}
                        </span>
                        <span className="text-slate-600 dark:text-slate-400">
                          {career.missingSkills.join(' · ')}
                        </span>
                      </div>
                    )}

                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Entry-level roles:{' '}
                      </span>
                      <span className="text-slate-600 dark:text-slate-400">
                        {career.entryRoles.join(' · ')}
                      </span>
                    </div>

                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Growth & industries:{' '}
                      </span>
                      <span className="text-slate-600 dark:text-slate-400">
                        {career.growthOutlook} ({career.industries.join(', ')})
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCompare(career.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                      isCompared
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Columns2 className="w-3.5 h-3.5" />
                    <span>{isCompared ? 'Selected to Compare' : 'Compare'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectTargetCareer(career)}
                    disabled={isGenerating}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isTarget
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    }`}
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Building Roadmap...</span>
                      </>
                    ) : isTarget ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Active Target · Rebuild Roadmap</span>
                      </>
                    ) : (
                      <>
                        <Target className="w-3.5 h-3.5" />
                        <span>Set Target & Build Roadmap</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      {compareOpen && comparedCareers.length >= 2 && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setCompareOpen(false)}
        >
          <div
            className="w-full max-w-4xl max-h-[88vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="font-display text-lg font-semibold">Career Path Comparison</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  AI compatibility estimates are exploratory guides based on your stated profile.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-x-auto mt-4">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800">
                    <th className="py-3 pr-4 font-semibold text-slate-500 w-36">Dimension</th>
                    {comparedCareers.map((c) => (
                      <th key={c.id} className="py-3 px-3 font-display text-sm font-semibold">
                        {c.title}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">AI Fit Estimate</td>
                    {comparedCareers.map((c) => (
                      <td key={c.id} className="py-3 px-3 font-mono font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
                        {c.compatibilityScore}%
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Difficulty</td>
                    {comparedCareers.map((c) => (
                      <td key={c.id} className="py-3 px-3">{c.difficultyLevel}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Prep Timeline</td>
                    {comparedCareers.map((c) => (
                      <td key={c.id} className="py-3 px-3 tabular-nums">{c.estimatedPrepTime}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Core Skills</td>
                    {comparedCareers.map((c) => (
                      <td key={c.id} className="py-3 px-3">{c.requiredSkills.join(', ')}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Key Skill Gaps</td>
                    {comparedCareers.map((c) => (
                      <td key={c.id} className="py-3 px-3 text-amber-700 dark:text-amber-400">
                        {c.missingSkills.join(', ') || 'Minimal'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Entry Roles</td>
                    {comparedCareers.map((c) => (
                      <td key={c.id} className="py-3 px-3">{c.entryRoles.join(', ')}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Growth Outlook</td>
                    {comparedCareers.map((c) => (
                      <td key={c.id} className="py-3 px-3">{c.growthOutlook}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

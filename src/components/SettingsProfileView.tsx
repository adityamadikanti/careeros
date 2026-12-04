import React, { useState } from 'react';
import { Check, Moon, RotateCcw, Sun } from 'lucide-react';
import type { CareerOSWorkspace, ThemeMode, UserProfile } from '../types';

interface SettingsProfileViewProps {
  workspace: CareerOSWorkspace;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onUpdateWorkspace: (updater: (prev: CareerOSWorkspace) => CareerOSWorkspace) => void;
  onRerunOnboarding: () => void;
  onToast: (message: string, type?: 'success' | 'error') => void;
}

export const SettingsProfileView: React.FC<SettingsProfileViewProps> = ({
  workspace,
  theme,
  onToggleTheme,
  onUpdateWorkspace,
  onRerunOnboarding,
  onToast,
}) => {
  const [form, setForm] = useState<UserProfile>({ ...workspace.profile });
  const [skillsText, setSkillsText] = useState(workspace.profile.existingSkills.join(', '));
  const [interestsText, setInterestsText] = useState(workspace.profile.interests.join(', '));

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedSkills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const cleanedInterests = interestsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onUpdateWorkspace((prev) => ({
      ...prev,
      profile: {
        ...form,
        existingSkills: cleanedSkills,
        interests: cleanedInterests,
      },
    }));
    onToast('Profile & preferences saved.');
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* Appearance & Onboarding Controls */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Workspace Preferences
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Customize interface theme or revisit the guided onboarding flow.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
          </button>

          <button
            type="button"
            onClick={onRerunOnboarding}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Re-run Onboarding Wizard</span>
          </button>
        </div>
      </section>

      {/* Profile Editor */}
      <form
        onSubmit={handleSave}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5"
      >
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Personal Career Profile
        </h3>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Email</label>
            <input
              type="email"
              disabled
              value={form.email}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-100 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 text-slate-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Education Level
            </label>
            <input
              type="text"
              value={form.educationLevel}
              onChange={(e) => setForm({ ...form, educationLevel: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              College / University
            </label>
            <input
              type="text"
              value={form.institution}
              onChange={(e) => setForm({ ...form, institution: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Degree & Specialization
            </label>
            <input
              type="text"
              value={form.degree}
              onChange={(e) => setForm({ ...form, degree: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Study Year / Career Stage
            </label>
            <input
              type="text"
              value={form.studyYear}
              onChange={(e) => setForm({ ...form, studyYear: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Daily Learning Hours ({form.dailyHoursAvailable}h)
            </label>
            <input
              type="range"
              min={0.5}
              max={6}
              step={0.5}
              value={form.dailyHoursAvailable}
              onChange={(e) => setForm({ ...form, dailyHoursAvailable: Number(e.target.value) })}
              className="w-full accent-indigo-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Career Confidence ({form.confidenceLevel}/10)
            </label>
            <input
              type="range"
              min={1}
              max={10}
              step={1}
              value={form.confidenceLevel}
              onChange={(e) => setForm({ ...form, confidenceLevel: Number(e.target.value) })}
              className="w-full accent-indigo-600"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">
            Existing Skills (comma-separated)
          </label>
          <input
            type="text"
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">
            Areas of Interest (comma-separated)
          </label>
          <input
            type="text"
            value={interestsText}
            onChange={(e) => setInterestsText(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Career Goals</label>
          <textarea
            rows={2}
            value={form.careerGoals}
            onChange={(e) => setForm({ ...form, careerGoals: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">
            Current Challenges
          </label>
          <textarea
            rows={2}
            value={form.currentChallenges}
            onChange={(e) => setForm({ ...form, currentChallenges: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Save Profile</span>
          </button>
        </div>
      </form>
    </div>
  );
};

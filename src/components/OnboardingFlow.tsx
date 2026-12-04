import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Loader2, Plus, X } from 'lucide-react';
import type { CareerOSWorkspace, UserProfile } from '../types';
import { aiDiscoverCareers } from '../lib/api';

interface OnboardingFlowProps {
  workspace: CareerOSWorkspace;
  onComplete: (updatedWorkspace: CareerOSWorkspace) => Promise<void>;
  onSkipToWorkspace?: () => void;
}

const EDUCATION_LEVELS = [
  'High School',
  'Undergraduate (B.S. / B.A.)',
  'Graduate (Master / PhD)',
  'Recent Graduate',
  'Self-Taught / Bootcamp',
  'Early-Career Professional (0–3 yrs)',
];

const WORK_ENVIRONMENTS = [
  'Fast-paced startup with broad ownership',
  'Hybrid collaborative product team',
  'Structured enterprise / R&D org',
  'Remote-first asynchronous team',
  'Independent consulting / freelance',
];

const LEARNING_STYLES = [
  'Hands-on projects & building real tools',
  'Structured courses & step-by-step guides',
  'Documentation & deep technical reading',
  'Video walkthroughs & guided practice',
];

const SUGGESTED_SKILLS = [
  'Python',
  'JavaScript',
  'TypeScript',
  'SQL',
  'Excel',
  'React',
  'Data Analysis',
  'UI/UX Design',
  'Figma',
  'Communication',
  'Statistics',
  'Public Speaking',
];

const SUGGESTED_INTERESTS = [
  'AI & Machine Learning',
  'Product Strategy',
  'Software Engineering',
  'Data & Analytics',
  'Design & UX',
  'FinTech',
  'Healthcare Tech',
  'Climate & Energy',
  'Cybersecurity',
  'Marketing & Growth',
];

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  workspace,
  onComplete,
}) => {
  const [step, setStep] = useState(1);
  const [profile, setProfile] = useState<UserProfile>({ ...workspace.profile });
  const [skillInput, setSkillInput] = useState('');
  const [interestInput, setInterestInput] = useState('');
  const [strengthInput, setStrengthInput] = useState('');
  const [weaknessInput, setWeaknessInput] = useState('');
  const [industryInput, setIndustryInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  const addTag = (
    field: 'existingSkills' | 'interests' | 'strengths' | 'weaknesses' | 'preferredIndustries',
    value: string,
    clearFn?: () => void
  ) => {
    const clean = value.trim();
    if (!clean) return;
    if (!profile[field].includes(clean)) {
      setProfile((prev) => ({
        ...prev,
        [field]: [...prev[field], clean],
      }));
    }
    clearFn?.();
  };

  const removeTag = (
    field: 'existingSkills' | 'interests' | 'strengths' | 'weaknesses' | 'preferredIndustries',
    value: string
  ) => {
    setProfile((prev) => ({
      ...prev,
      [field]: prev[field].filter((item) => item !== value),
    }));
  };

  const validateStep = (): boolean => {
    setError(null);
    if (step === 1) {
      if (!profile.name.trim()) {
        setError('Please enter your name.');
        return false;
      }
      if (!profile.degree.trim() && !profile.educationLevel) {
        setError('Please share your degree or current learning track.');
        return false;
      }
    }
    if (step === 2) {
      if (profile.existingSkills.length === 0 && profile.strengths.length === 0) {
        setError('Add at least one existing skill or personal strength so we can calibrate your profile.');
        return false;
      }
    }
    if (step === 3) {
      if (profile.interests.length === 0 && !profile.careerGoals.trim()) {
        setError('Select at least one interest or describe your career goals.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep()) return;
    setStep((s) => Math.min(4, s + 1));
  };

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep()) return;

    setGenerating(true);
    setError(null);
    try {
      const discovery = await aiDiscoverCareers(profile);
      const topCareer = discovery.careers[0] ?? null;

      const updatedProfile: UserProfile = {
        ...profile,
        onboardingCompleted: true,
        aiAssessmentSummary: discovery.aiAssessmentSummary,
        targetCareerId: topCareer ? topCareer.id : null,
        targetCareerTitle: topCareer ? topCareer.title : null,
      };

      const nextWorkspace: CareerOSWorkspace = {
        ...workspace,
        profile: updatedProfile,
        careers: discovery.careers,
        skills: discovery.skills,
        resume: {
          ...workspace.resume,
          fullName: updatedProfile.name,
          email: updatedProfile.email,
          skills: updatedProfile.existingSkills,
          education: updatedProfile.institution
            ? [
                {
                  id: `edu-${Date.now()}`,
                  institution: updatedProfile.institution,
                  degree: updatedProfile.degree || updatedProfile.educationLevel,
                  period: updatedProfile.studyYear || 'Present',
                  details: '',
                },
              ]
            : workspace.resume.education,
        },
        mentorMessages: [
          ...workspace.mentorMessages,
          {
            id: `mentor-onboard-${Date.now()}`,
            role: 'assistant',
            content: `Assessment complete. ${discovery.aiAssessmentSummary}\n\nI have surfaced ${discovery.careers.length} career paths matched to your profile. Head to AI Career Discovery to compare them, or jump into your Roadmap to start building momentum.`,
            createdAt: new Date().toISOString(),
          },
        ],
        notifications: [
          {
            id: `notif-assess-${Date.now()}`,
            title: 'AI Career Assessment Ready',
            detail: `Discovered ${discovery.careers.length} matched paths and identified ${discovery.skills.length} target skills.`,
            createdAt: new Date().toISOString(),
            read: false,
            section: 'discovery',
          },
          ...workspace.notifications,
        ],
      };

      await onComplete(nextWorkspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete AI assessment.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 py-10 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto">
        {/* Progress Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
              Personalization · Step {step} of 4
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
              Build your Career OS profile
            </h1>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {Math.round((step / 4) * 100)}%
          </span>
        </div>

        {/* Stepper Bar */}
        <div className="grid grid-cols-4 gap-2 mb-8">
          {[
            'Background',
            'Skills & Traits',
            'Interests & Goals',
            'Schedule & Clarity',
          ].map((label, idx) => {
            const num = idx + 1;
            const active = num === step;
            const done = num < step;
            return (
              <div key={label} className="space-y-1.5">
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    done
                      ? 'bg-emerald-500'
                      : active
                      ? 'bg-indigo-600 dark:bg-indigo-500'
                      : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                />
                <p
                  className={`text-xs truncate ${
                    active
                      ? 'font-medium text-slate-900 dark:text-white'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {num}. {label}
                </p>
              </div>
            );
          })}
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 px-4 py-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300"
          >
            {error}
          </div>
        )}

        <form
          onSubmit={handleFinish}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8"
        >
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-lg font-semibold">Education & Current Stage</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  This helps calibrate entry-level vs. early-career milestones and realistic timelines.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Education Level
                  </label>
                  <select
                    value={profile.educationLevel}
                    onChange={(e) => setProfile({ ...profile, educationLevel: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  >
                    {EDUCATION_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    College / University (Optional)
                  </label>
                  <input
                    type="text"
                    value={profile.institution}
                    onChange={(e) => setProfile({ ...profile, institution: e.target.value })}
                    placeholder="e.g., University of Michigan"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Current Year / Status
                  </label>
                  <input
                    type="text"
                    value={profile.studyYear}
                    onChange={(e) => setProfile({ ...profile, studyYear: e.target.value })}
                    placeholder="e.g., 3rd Year, Final Semester, Working 1 yr"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Degree & Specialization
                </label>
                <input
                  type="text"
                  value={profile.degree}
                  onChange={(e) => setProfile({ ...profile, degree: e.target.value })}
                  placeholder="e.g., B.S. in Computer Science, B.A. in Economics, Mechanical Engineering"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-lg font-semibold">Existing Skills, Strengths & Growth Areas</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Be candid—accurate baselines let AI diagnose real skill gaps instead of guessing.
                </p>
              </div>

              {/* Existing Skills */}
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Existing Skills & Tools
                </label>
                <div className="flex gap-2 mb-2.5">
                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTag('existingSkills', skillInput, () => setSkillInput(''));
                      }
                    }}
                    placeholder="Add a skill (e.g., Python, SQL, Figma) and press Enter"
                    className="flex-1 px-3.5 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                  <button
                    type="button"
                    onClick={() => addTag('existingSkills', skillInput, () => setSkillInput(''))}
                    className="px-3.5 py-2 rounded-lg text-sm font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {SUGGESTED_SKILLS.filter((s) => !profile.existingSkills.includes(s)).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => addTag('existingSkills', s)}
                      className="px-2.5 py-1 text-xs rounded-md border border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
                {profile.existingSkills.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                    {profile.existingSkills.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => removeTag('existingSkills', s)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/70"
                      >
                        <span>{s}</span>
                        <X className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Strengths */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Natural Strengths
                  </label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={strengthInput}
                      onChange={(e) => setStrengthInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag('strengths', strengthInput, () => setStrengthInput(''));
                        }
                      }}
                      placeholder="e.g., Systems thinking"
                      className="flex-1 px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                    />
                    <button
                      type="button"
                      onClick={() => addTag('strengths', strengthInput, () => setStrengthInput(''))}
                      className="px-3 py-2 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.strengths.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => removeTag('strengths', s)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60"
                      >
                        <span>{s}</span>
                        <X className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Weaknesses / Areas to Improve
                  </label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={weaknessInput}
                      onChange={(e) => setWeaknessInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag('weaknesses', weaknessInput, () => setWeaknessInput(''));
                        }
                      }}
                      placeholder="e.g., Networking, Algorithms"
                      className="flex-1 px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                    />
                    <button
                      type="button"
                      onClick={() => addTag('weaknesses', weaknessInput, () => setWeaknessInput(''))}
                      className="px-3 py-2 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.weaknesses.map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => removeTag('weaknesses', w)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60"
                      >
                        <span>{w}</span>
                        <X className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-lg font-semibold">Interests, Environment & Career Direction</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Tell us what problems energize you and the kind of work environment you thrive in.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Areas of Interest
                </label>
                <div className="flex gap-2 mb-2.5">
                  <input
                    type="text"
                    value={interestInput}
                    onChange={(e) => setInterestInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTag('interests', interestInput, () => setInterestInput(''));
                      }
                    }}
                    placeholder="Add an interest and press Enter"
                    className="flex-1 px-3.5 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                  <button
                    type="button"
                    onClick={() => addTag('interests', interestInput, () => setInterestInput(''))}
                    className="px-3.5 py-2 rounded-lg text-sm font-medium bg-slate-100 dark:bg-slate-800"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {SUGGESTED_INTERESTS.map((item) => {
                    const selected = profile.interests.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() =>
                          selected ? removeTag('interests', item) : addTag('interests', item)
                        }
                        className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                          selected
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-indigo-400'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Preferred Work Environment
                  </label>
                  <select
                    value={profile.workEnvironment}
                    onChange={(e) => setProfile({ ...profile, workEnvironment: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  >
                    {WORK_ENVIRONMENTS.map((env) => (
                      <option key={env} value={env}>
                        {env}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Preferred Industries
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={industryInput}
                      onChange={(e) => setIndustryInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag('preferredIndustries', industryInput, () => setIndustryInput(''));
                        }
                      }}
                      placeholder="e.g., SaaS, FinTech, Health"
                      className="flex-1 px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        addTag('preferredIndustries', industryInput, () => setIndustryInput(''))
                      }
                      className="px-3 py-2 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800"
                    >
                      Add
                    </button>
                  </div>
                  {profile.preferredIndustries.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {profile.preferredIndustries.map((ind) => (
                        <button
                          key={ind}
                          type="button"
                          onClick={() => removeTag('preferredIndustries', ind)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded bg-slate-100 dark:bg-slate-800"
                        >
                          <span>{ind}</span>
                          <X className="w-3 h-3" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Hobbies & Side Passions
                </label>
                <input
                  type="text"
                  value={profile.hobbies}
                  onChange={(e) => setProfile({ ...profile, hobbies: e.target.value })}
                  placeholder="What do you enjoy exploring outside classes or work?"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Career Goals (Short & Long-Term)
                </label>
                <textarea
                  rows={3}
                  value={profile.careerGoals}
                  onChange={(e) => setProfile({ ...profile, careerGoals: e.target.value })}
                  placeholder="e.g., Land an internship by next summer, find a career blending coding and strategy..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-lg font-semibold">Learning Bandwidth & Career Clarity</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  We calibrate your roadmap deadlines and daily action plans to your real schedule.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-6">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Time Available Daily
                    </label>
                    <span className="font-mono text-xs font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
                      {profile.dailyHoursAvailable} hrs / day
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={6}
                    step={0.5}
                    value={profile.dailyHoursAvailable}
                    onChange={(e) =>
                      setProfile({ ...profile, dailyHoursAvailable: Number(e.target.value) })
                    }
                    className="w-full accent-indigo-600"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                    <span>30 min</span>
                    <span>3 hrs</span>
                    <span>6 hrs</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Current Career Confidence
                    </label>
                    <span className="font-mono text-xs font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
                      {profile.confidenceLevel} / 10
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    step={1}
                    value={profile.confidenceLevel}
                    onChange={(e) =>
                      setProfile({ ...profile, confidenceLevel: Number(e.target.value) })
                    }
                    className="w-full accent-indigo-600"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                    <span>1 · Confused</span>
                    <span>5 · Exploring</span>
                    <span>10 · Certain</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Preferred Learning Style
                </label>
                <select
                  value={profile.learningStyle}
                  onChange={(e) => setProfile({ ...profile, learningStyle: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                >
                  {LEARNING_STYLES.map((style) => (
                    <option key={style} value={style}>
                      {style}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Biggest Career Questions or Confusion Right Now
                </label>
                <textarea
                  rows={3}
                  value={profile.currentChallenges}
                  onChange={(e) => setProfile({ ...profile, currentChallenges: e.target.value })}
                  placeholder="e.g., I'm torn between software engineering and data analytics, and I don't know what projects actually matter to recruiters."
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1 || generating}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            {step < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition-colors whitespace-nowrap shrink-0"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={generating}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-500 disabled:opacity-70 text-white transition-colors whitespace-nowrap shrink-0"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generating AI Career Assessment...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Generate My Career OS</span>
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

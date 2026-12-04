import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type { CareerOSWorkspace, ResumeData } from '../types';
import { aiImproveResume } from '../lib/api';

interface ResumeLinkedInViewProps {
  workspace: CareerOSWorkspace;
  onUpdateWorkspace: (updater: (prev: CareerOSWorkspace) => CareerOSWorkspace) => void;
  onToast: (message: string, type?: 'success' | 'error') => void;
}

export const ResumeLinkedInView: React.FC<ResumeLinkedInViewProps> = ({
  workspace,
  onUpdateWorkspace,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<'resume' | 'linkedin' | 'tailor'>('resume');
  const [jobDescription, setJobDescription] = useState('');
  const [uploadedText, setUploadedText] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [newSkill, setNewSkill] = useState('');

  const resume = workspace.resume;

  const updateResume = (patch: Partial<ResumeData>) => {
    onUpdateWorkspace((prev) => ({
      ...prev,
      resume: {
        ...prev.resume,
        ...patch,
      },
    }));
  };

  const handleRunAI = async (mode: 'full_review' | 'tailor_jd' | 'analyze_upload') => {
    if (mode === 'tailor_jd' && !jobDescription.trim()) {
      onToast('Paste a job description first to tailor your resume.', 'error');
      return;
    }
    if (mode === 'analyze_upload' && !uploadedText.trim()) {
      onToast('Upload or paste your existing resume text first.', 'error');
      return;
    }

    setLoadingAI(true);
    try {
      const result = await aiImproveResume({
        mode,
        jobDescription: mode === 'tailor_jd' ? jobDescription : undefined,
        uploadedResumeText: mode === 'analyze_upload' ? uploadedText : undefined,
      });

      onUpdateWorkspace((prev) => {
        const updatedExps = prev.resume.experiences.map((exp) => {
          const match = result.improvedBulletsByExpId.find((b) => b.id === exp.id);
          return match && match.bullets.length > 0 ? { ...exp, bullets: match.bullets } : exp;
        });

        const mergedSkills = Array.from(
          new Set([...prev.resume.skills, ...result.recommendedSkills])
        );

        return {
          ...prev,
          resume: {
            ...prev.resume,
            summary: result.improvedSummary || prev.resume.summary,
            experiences: updatedExps,
            skills: mergedSkills,
            linkedinHeadline: result.linkedinHeadline || prev.resume.linkedinHeadline,
            linkedinAbout: result.linkedinAbout || prev.resume.linkedinAbout,
            atsFeedback: result.atsFeedback,
          },
        };
      });
      onToast('AI resume & LinkedIn suggestions applied.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Resume optimization failed.', 'error');
    } finally {
      setLoadingAI(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedText(reader.result);
        onToast(`Loaded ${file.name}. Click "Analyze Pasted Resume" to review it.`);
      }
    };
    reader.readAsText(file);
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
    onToast('Copied to clipboard.');
  };

  const handleExportPdf = () => {
    const doc = new jsPDF({ unit: 'pt', format: 'letter' });
    const margin = 48;
    const maxWidth = 612 - margin * 2;
    let y = 52;

    const ensureSpace = (needed: number) => {
      if (y + needed > 750) {
        doc.addPage();
        y = 52;
      }
    };

    const writeWrapped = (text: string, fontSize: number, bold = false, color: [number, number, number] = [20, 24, 33]) => {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(fontSize);
      doc.setTextColor(...color);
      const lines = doc.splitTextToSize(text, maxWidth) as string[];
      for (const line of lines) {
        ensureSpace(fontSize + 5);
        doc.text(line, margin, y);
        y += fontSize + 4;
      }
    };

    // Header
    writeWrapped(resume.fullName || workspace.profile.name, 18, true, [15, 23, 42]);
    if (resume.headline) {
      writeWrapped(resume.headline, 10.5, false, [71, 85, 105]);
    }
    const contactLine = [resume.email, resume.location, resume.website, resume.linkedinUrl]
      .filter(Boolean)
      .join('  |  ');
    if (contactLine) {
      writeWrapped(contactLine, 9, false, [100, 116, 139]);
    }
    y += 6;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, 612 - margin, y);
    y += 14;

    if (resume.summary) {
      writeWrapped('PROFESSIONAL SUMMARY', 10, true, [79, 70, 229]);
      y += 2;
      writeWrapped(resume.summary, 10, false);
      y += 8;
    }

    if (resume.skills.length > 0) {
      writeWrapped('SKILLS', 10, true, [79, 70, 229]);
      y += 2;
      writeWrapped(resume.skills.join(' · '), 10, false);
      y += 8;
    }

    if (resume.experiences.length > 0) {
      writeWrapped('EXPERIENCE', 10, true, [79, 70, 229]);
      y += 3;
      for (const exp of resume.experiences) {
        ensureSpace(40);
        writeWrapped(`${exp.role} — ${exp.organization} (${exp.period})`, 10.5, true);
        for (const bullet of exp.bullets) {
          if (bullet.trim()) {
            writeWrapped(`• ${bullet}`, 9.5, false, [51, 65, 85]);
          }
        }
        y += 5;
      }
    }

    if (resume.projectHighlights.length > 0) {
      writeWrapped('SELECTED PROJECTS', 10, true, [79, 70, 229]);
      y += 3;
      for (const proj of resume.projectHighlights) {
        ensureSpace(32);
        writeWrapped(`${proj.name}${proj.tech ? ` (${proj.tech})` : ''}`, 10.5, true);
        if (proj.summary) writeWrapped(proj.summary, 9.5, false, [51, 65, 85]);
        y += 4;
      }
    }

    if (resume.education.length > 0) {
      writeWrapped('EDUCATION', 10, true, [79, 70, 229]);
      y += 3;
      for (const edu of resume.education) {
        ensureSpace(30);
        writeWrapped(`${edu.degree} — ${edu.institution} (${edu.period})`, 10, true);
        if (edu.details) writeWrapped(edu.details, 9.5, false, [71, 85, 105]);
        y += 4;
      }
    }

    const safeName = (resume.fullName || 'CareerOS_Resume').replace(/[^a-zA-Z0-9_-]+/g, '_');
    doc.save(`${safeName}_Resume.pdf`);
    onToast('Resume exported as PDF.');
  };

  const addExperience = () => {
    updateResume({
      experiences: [
        ...resume.experiences,
        {
          id: `exp-${Date.now()}`,
          role: 'Role Title',
          organization: 'Organization',
          period: '2026 – Present',
          bullets: ['Describe your verified contribution and methods used.'],
        },
      ],
    });
  };

  const addEducation = () => {
    updateResume({
      education: [
        ...resume.education,
        {
          id: `edu-${Date.now()}`,
          institution: workspace.profile.institution || 'University Name',
          degree: workspace.profile.degree || 'Degree',
          period: workspace.profile.studyYear || 'Expected 2028',
          details: '',
        },
      ],
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              AI Resume & LinkedIn Studio
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Refine your verified experience for ATS screening and export a clean PDF. AI never invents jobs, credentials, or fake metrics.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleRunAI('full_review')}
              disabled={loadingAI}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white transition-colors whitespace-nowrap shrink-0"
            >
              {loadingAI ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{loadingAI ? 'Optimizing...' : 'AI Resume Review'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
          <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {[
              { id: 'resume', label: 'Resume Editor & Preview' },
              { id: 'tailor', label: 'JD Tailor & Upload Analysis' },
              { id: 'linkedin', label: 'LinkedIn Optimizer' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as 'resume' | 'linkedin' | 'tailor')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === t.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ATS Feedback Panel if present */}
      {resume.atsFeedback && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            ATS & Recruiter Diagnostic
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5">
            {resume.atsFeedback.scoreNote}
          </p>
          <div className="grid md:grid-cols-3 gap-5 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div>
              <p className="font-semibold text-emerald-600 dark:text-emerald-400 mb-1.5">Strengths</p>
              <ul className="space-y-1 text-slate-600 dark:text-slate-400 list-disc list-inside">
                {resume.atsFeedback.strengths.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-amber-600 dark:text-amber-400 mb-1.5">
                ATS Improvements
              </p>
              <ul className="space-y-1 text-slate-600 dark:text-slate-400 list-disc list-inside">
                {resume.atsFeedback.improvements.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                Keywords to Consider
              </p>
              <p className="text-slate-600 dark:text-slate-400">
                {resume.atsFeedback.missingKeywords.join(' · ') || 'Well aligned'}
              </p>
            </div>
          </div>
        </section>
      )}

      {activeTab === 'resume' && (
        <div className="grid xl:grid-cols-12 gap-6 items-start">
          {/* Left Editor */}
          <div className="xl:col-span-6 space-y-5">
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
              <h3 className="font-display text-base font-semibold">Contact & Summary</h3>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={resume.fullName}
                  onChange={(e) => updateResume({ fullName: e.target.value })}
                  placeholder="Full Name"
                  className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
                <input
                  type="email"
                  value={resume.email}
                  onChange={(e) => updateResume({ email: e.target.value })}
                  placeholder="Email"
                  className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
                <input
                  type="text"
                  value={resume.location}
                  onChange={(e) => updateResume({ location: e.target.value })}
                  placeholder="City, State"
                  className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
                <input
                  type="text"
                  value={resume.website}
                  onChange={(e) => updateResume({ website: e.target.value })}
                  placeholder="GitHub / Portfolio URL"
                  className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <input
                type="text"
                value={resume.headline}
                onChange={(e) => updateResume({ headline: e.target.value })}
                placeholder="Professional Headline"
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              />
              <textarea
                rows={3}
                value={resume.summary}
                onChange={(e) => updateResume({ summary: e.target.value })}
                placeholder="Concise professional summary..."
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              />
            </section>

            {/* Skills */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-3">
              <h3 className="font-display text-base font-semibold">Skills Listed</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (newSkill.trim()) {
                        updateResume({ skills: [...resume.skills, newSkill.trim()] });
                        setNewSkill('');
                      }
                    }
                  }}
                  placeholder="Add a verified skill..."
                  className="flex-1 px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newSkill.trim()) {
                      updateResume({ skills: [...resume.skills, newSkill.trim()] });
                      setNewSkill('');
                    }
                  }}
                  className="px-3 py-2 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {resume.skills.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      updateResume({ skills: resume.skills.filter((_, i) => i !== idx) })
                    }
                    className="px-2.5 py-1 text-xs rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 transition-colors"
                  >
                    {s} ×
                  </button>
                ))}
              </div>
            </section>

            {/* Experience */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold">Experience</h3>
                <button
                  type="button"
                  onClick={addExperience}
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Experience</span>
                </button>
              </div>

              {resume.experiences.map((exp, idx) => (
                <div
                  key={exp.id}
                  className="pt-4 border-t border-slate-100 dark:border-slate-800 first:border-t-0 first:pt-0 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={exp.role}
                      onChange={(e) => {
                        const next = [...resume.experiences];
                        next[idx] = { ...exp, role: e.target.value };
                        updateResume({ experiences: next });
                      }}
                      placeholder="Role"
                      className="flex-1 px-3 py-1.5 text-sm font-medium rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateResume({
                          experiences: resume.experiences.filter((x) => x.id !== exp.id),
                        })
                      }
                      className="p-1.5 text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={exp.organization}
                      onChange={(e) => {
                        const next = [...resume.experiences];
                        next[idx] = { ...exp, organization: e.target.value };
                        updateResume({ experiences: next });
                      }}
                      placeholder="Organization"
                      className="px-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    />
                    <input
                      type="text"
                      value={exp.period}
                      onChange={(e) => {
                        const next = [...resume.experiences];
                        next[idx] = { ...exp, period: e.target.value };
                        updateResume({ experiences: next });
                      }}
                      placeholder="Dates"
                      className="px-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={exp.bullets.join('\n')}
                    onChange={(e) => {
                      const next = [...resume.experiences];
                      next[idx] = { ...exp, bullets: e.target.value.split('\n') };
                      updateResume({ experiences: next });
                    }}
                    placeholder="One bullet point per line..."
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  />
                </div>
              ))}
            </section>

            {/* Education */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold">Education</h3>
                <button
                  type="button"
                  onClick={addEducation}
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Education</span>
                </button>
              </div>
              {resume.education.map((edu, idx) => (
                <div
                  key={edu.id}
                  className="pt-3 border-t border-slate-100 dark:border-slate-800 first:border-t-0 first:pt-0 space-y-2"
                >
                  <div className="grid sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={edu.institution}
                      onChange={(e) => {
                        const next = [...resume.education];
                        next[idx] = { ...edu, institution: e.target.value };
                        updateResume({ education: next });
                      }}
                      placeholder="Institution"
                      className="px-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    />
                    <input
                      type="text"
                      value={edu.period}
                      onChange={(e) => {
                        const next = [...resume.education];
                        next[idx] = { ...edu, period: e.target.value };
                        updateResume({ education: next });
                      }}
                      placeholder="Graduation Year"
                      className="px-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    />
                  </div>
                  <input
                    type="text"
                    value={edu.degree}
                    onChange={(e) => {
                      const next = [...resume.education];
                      next[idx] = { ...edu, degree: e.target.value };
                      updateResume({ education: next });
                    }}
                    placeholder="Degree & Major"
                    className="w-full px-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  />
                  <input
                    type="text"
                    value={edu.details}
                    onChange={(e) => {
                      const next = [...resume.education];
                      next[idx] = { ...edu, details: e.target.value };
                      updateResume({ education: next });
                    }}
                    placeholder="Relevant coursework, honors..."
                    className="w-full px-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  />
                </div>
              ))}
            </section>
          </div>

          {/* Right Live ATS Document Sheet */}
          <div className="xl:col-span-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white text-slate-900 p-8 sm:p-10 shadow-sm">
              <div className="border-b border-slate-200 pb-4">
                <h3 className="font-display text-2xl font-bold text-slate-900">
                  {resume.fullName || workspace.profile.name}
                </h3>
                {resume.headline && (
                  <p className="text-sm text-slate-600 mt-0.5">{resume.headline}</p>
                )}
                <p className="text-xs text-slate-500 mt-2">
                  {[resume.email, resume.location, resume.website, resume.linkedinUrl]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>

              {resume.summary && (
                <div className="mt-5">
                  <h4 className="text-xs font-bold tracking-wider uppercase text-indigo-700 mb-1.5">
                    Summary
                  </h4>
                  <p className="text-xs text-slate-700 leading-relaxed">{resume.summary}</p>
                </div>
              )}

              {resume.skills.length > 0 && (
                <div className="mt-5">
                  <h4 className="text-xs font-bold tracking-wider uppercase text-indigo-700 mb-1.5">
                    Skills
                  </h4>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {resume.skills.join(' · ')}
                  </p>
                </div>
              )}

              {resume.experiences.length > 0 && (
                <div className="mt-5">
                  <h4 className="text-xs font-bold tracking-wider uppercase text-indigo-700 mb-2">
                    Experience
                  </h4>
                  <div className="space-y-3.5">
                    {resume.experiences.map((exp) => (
                      <div key={exp.id}>
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-xs font-bold text-slate-900">
                            {exp.role} · <span className="font-medium">{exp.organization}</span>
                          </p>
                          <span className="text-[11px] font-mono text-slate-500 shrink-0">
                            {exp.period}
                          </span>
                        </div>
                        <ul className="mt-1 space-y-1 text-xs text-slate-700 list-disc list-inside">
                          {exp.bullets.filter(Boolean).map((b, bIdx) => (
                            <li key={bIdx}>{b}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {resume.projectHighlights.length > 0 && (
                <div className="mt-5">
                  <h4 className="text-xs font-bold tracking-wider uppercase text-indigo-700 mb-2">
                    Projects
                  </h4>
                  <div className="space-y-2.5">
                    {resume.projectHighlights.map((p, idx) => (
                      <div key={idx}>
                        <p className="text-xs font-bold text-slate-900">
                          {p.name}{' '}
                          {p.tech && <span className="font-normal text-slate-500">({p.tech})</span>}
                        </p>
                        <p className="text-xs text-slate-700 mt-0.5">{p.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {resume.education.length > 0 && (
                <div className="mt-5">
                  <h4 className="text-xs font-bold tracking-wider uppercase text-indigo-700 mb-2">
                    Education
                  </h4>
                  <div className="space-y-2">
                    {resume.education.map((edu) => (
                      <div key={edu.id}>
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-xs font-bold text-slate-900">
                            {edu.degree} — {edu.institution}
                          </p>
                          <span className="text-[11px] font-mono text-slate-500 shrink-0">
                            {edu.period}
                          </span>
                        </div>
                        {edu.details && (
                          <p className="text-xs text-slate-600 mt-0.5">{edu.details}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'tailor' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
            <div>
              <h3 className="font-display text-base font-semibold">
                Tailor Resume to a Job Description
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Paste a target role description to align your summary, honest keywords, and ATS checklist.
              </p>
            </div>
            <textarea
              rows={8}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job or internship description here..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
            <button
              type="button"
              onClick={() => handleRunAI('tailor_jd')}
              disabled={loadingAI}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white"
            >
              {loadingAI ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>Tailor Resume to Role</span>
            </button>
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold">
                  Upload or Paste Existing Resume
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Upload a .txt/.md resume or paste raw text for instant AI critique.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload File</span>
                <input
                  type="file"
                  accept=".txt,.md"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
            <textarea
              rows={8}
              value={uploadedText}
              onChange={(e) => setUploadedText(e.target.value)}
              placeholder="Paste your existing resume content here..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
            <button
              type="button"
              onClick={() => handleRunAI('analyze_upload')}
              disabled={loadingAI}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white"
            >
              {loadingAI ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
              <span>Analyze Pasted Resume</span>
            </button>
          </section>
        </div>
      )}

      {activeTab === 'linkedin' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold">LinkedIn Headline</h3>
              <button
                type="button"
                onClick={() => copyText('headline', resume.linkedinHeadline)}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                {copiedKey === 'headline' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy</span>
              </button>
            </div>
            <textarea
              rows={3}
              value={resume.linkedinHeadline}
              onChange={(e) => updateResume({ linkedinHeadline: e.target.value })}
              placeholder="Click 'AI Resume Review' above to generate a concise LinkedIn headline."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
            <p className="text-xs text-slate-500">
              Strong headlines state your degree/role, core stack, and target opportunities clearly.
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold">LinkedIn About Section</h3>
              <button
                type="button"
                onClick={() => copyText('about', resume.linkedinAbout)}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                {copiedKey === 'about' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy</span>
              </button>
            </div>
            <textarea
              rows={7}
              value={resume.linkedinAbout}
              onChange={(e) => updateResume({ linkedinAbout: e.target.value })}
              placeholder="Click 'AI Resume Review' above to generate a grounded first-person About section."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
          </section>
        </div>
      )}
    </div>
  );
};

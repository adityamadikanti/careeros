import React, { useState } from 'react';
import {
  Briefcase,
  Calendar,
  ExternalLink,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { CareerOSWorkspace, JobApplication, JobStatus } from '../types';
import { safeHttpUrl } from '../lib/url';

interface JobTrackerViewProps {
  workspace: CareerOSWorkspace;
  onUpdateWorkspace: (updater: (prev: CareerOSWorkspace) => CareerOSWorkspace) => void;
  onToast: (message: string, type?: 'success' | 'error') => void;
}

const JOB_STATUSES: JobStatus[] = [
  'Interested',
  'Saved',
  'Applied',
  'Assessment',
  'Interview',
  'Offer',
  'Rejected',
];

export const JobTrackerView: React.FC<JobTrackerViewProps> = ({
  workspace,
  onUpdateWorkspace,
  onToast,
}) => {
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [search, setSearch] = useState('');
  const [editingJob, setEditingJob] = useState<JobApplication | null>(null);

  const filteredJobs = workspace.jobs.filter((j) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      j.company.toLowerCase().includes(q) ||
      j.position.toLowerCase().includes(q) ||
      j.location.toLowerCase().includes(q)
    );
  });

  const upcomingInterviews = workspace.jobs
    .filter((j) => j.interviewDate)
    .sort((a, b) => (a.interviewDate || '').localeCompare(b.interviewDate || ''));

  const openNewJobModal = (defaultStatus: JobStatus = 'Saved') => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    setEditingJob({
      id: `job-${Date.now()}`,
      company: '',
      position: '',
      description: '',
      applicationUrl: '',
      location: 'Remote',
      employmentType: 'Internship',
      deadline: d.toISOString().slice(0, 10),
      salary: '',
      status: defaultStatus,
      notes: '',
      followUpDate: '',
      interviewDate: '',
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSaveJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingJob || !editingJob.company.trim() || !editingJob.position.trim()) return;
    const updated: JobApplication = {
      ...editingJob,
      updatedAt: new Date().toISOString(),
    };
    onUpdateWorkspace((prev) => {
      const exists = prev.jobs.some((j) => j.id === updated.id);
      return {
        ...prev,
        jobs: exists
          ? prev.jobs.map((j) => (j.id === updated.id ? updated : j))
          : [updated, ...prev.jobs],
      };
    });
    setEditingJob(null);
    onToast(`Saved ${updated.company} — ${updated.position}.`);
  };

  const changeStatus = (jobId: string, status: JobStatus) => {
    onUpdateWorkspace((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) =>
        j.id === jobId ? { ...j, status, updatedAt: new Date().toISOString() } : j
      ),
    }));
  };

  const deleteJob = (jobId: string) => {
    onUpdateWorkspace((prev) => ({
      ...prev,
      jobs: prev.jobs.filter((j) => j.id !== jobId),
    }));
    onToast('Application removed.');
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              Job & Internship Tracker
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Track real roles you discover and apply to, manage deadlines, and log interview follow-ups. Career OS never fabricates live job openings or submits applications without you.
            </p>
          </div>

          <button
            type="button"
            onClick={() => openNewJobModal('Saved')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Opportunity</span>
          </button>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by company, role, location..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
          </div>

          <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                viewMode === 'kanban'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              Kanban Board
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              Table & Deadlines
            </button>
          </div>
        </div>
      </div>

      {/* Upcoming Interviews Strip */}
      {upcomingInterviews.length > 0 && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
            <Calendar className="w-4 h-4 text-indigo-500" />
            <span>Upcoming Interviews</span>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
            {upcomingInterviews.map((job) => (
              <button
                key={job.id}
                type="button"
                onClick={() => setEditingJob({ ...job })}
                className="text-left hover:underline"
              >
                <span className="font-medium text-slate-900 dark:text-white">{job.company}</span>
                <span className="text-slate-500"> · {job.position} · </span>
                <span className="font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                  {job.interviewDate}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {workspace.jobs.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-12 text-center">
          <Briefcase className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <p className="text-sm font-medium">No opportunities tracked yet</p>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Log internships or entry-level roles you want to target so you never miss an application deadline.
          </p>
          <button
            type="button"
            onClick={() => openNewJobModal('Interested')}
            className="px-4 py-2 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-500"
          >
            Log First Opportunity
          </button>
        </div>
      ) : viewMode === 'kanban' ? (
        <div className="overflow-x-auto pb-2">
          <div className="grid grid-cols-7 gap-3 min-w-[1160px]">
            {JOB_STATUSES.map((status) => {
              const colJobs = filteredJobs.filter((j) => j.status === status);
              return (
                <div
                  key={status}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-[#0E1422] p-3 flex flex-col min-h-[380px]"
                >
                  <div className="flex items-center justify-between px-1 pb-2.5 mb-2.5 border-b border-slate-200 dark:border-slate-800">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {status}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-slate-500">
                      {colJobs.length}
                    </span>
                  </div>

                  <div className="space-y-2.5 flex-1">
                    {colJobs.map((job) => (
                      <div
                        key={job.id}
                        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3 space-y-2"
                      >
                        <button
                          type="button"
                          onClick={() => setEditingJob({ ...job })}
                          className="text-left w-full"
                        >
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {job.company}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300 truncate mt-0.5">
                            {job.position}
                          </p>
                        </button>
                        <p className="text-[11px] text-slate-500 tabular-nums truncate">
                          {job.employmentType} · Due {job.deadline}
                        </p>
                        <select
                          aria-label={`Move ${job.company} status`}
                          value={job.status}
                          onChange={(e) => changeStatus(job.id, e.target.value as JobStatus)}
                          className="w-full px-2 py-1 text-[11px] rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                        >
                          {JOB_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => openNewJobModal(status)}
                    className="mt-3 w-full py-1.5 text-[11px] font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-md hover:bg-white dark:hover:bg-slate-800 transition-colors"
                  >
                    + Add to {status}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-3 px-4 font-semibold">Company & Role</th>
                  <th className="py-3 px-4 font-semibold">Type & Location</th>
                  <th className="py-3 px-4 font-semibold">Deadline</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => setEditingJob({ ...job })}
                        className="text-left hover:underline"
                      >
                        <p className="font-semibold text-slate-900 dark:text-white">{job.company}</p>
                        <p className="text-slate-500">{job.position}</p>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                      {job.employmentType} · {job.location}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {job.deadline}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={job.status}
                        onChange={(e) => changeStatus(job.id, e.target.value as JobStatus)}
                        className="px-2.5 py-1 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                      >
                        {JOB_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {safeHttpUrl(job.applicationUrl) && (
                        <a
                          href={safeHttpUrl(job.applicationUrl)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          <span>Link</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteJob(job.id)}
                        aria-label={`Delete ${job.company}`}
                        className="p-1 text-slate-400 hover:text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {editingJob && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingJob(null)}
        >
          <form
            onSubmit={handleSaveJob}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-base font-semibold">Opportunity Details</h3>
              <button
                type="button"
                onClick={() => setEditingJob(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Company</label>
                <input
                  type="text"
                  required
                  value={editingJob.company}
                  onChange={(e) => setEditingJob({ ...editingJob, company: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Position</label>
                <input
                  type="text"
                  required
                  value={editingJob.position}
                  onChange={(e) => setEditingJob({ ...editingJob, position: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Status</label>
                <select
                  value={editingJob.status}
                  onChange={(e) =>
                    setEditingJob({ ...editingJob, status: e.target.value as JobStatus })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                >
                  {JOB_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Type</label>
                <select
                  value={editingJob.employmentType}
                  onChange={(e) =>
                    setEditingJob({
                      ...editingJob,
                      employmentType: e.target.value as JobApplication['employmentType'],
                    })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                >
                  <option value="Internship">Internship</option>
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Apprenticeship">Apprenticeship</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Location</label>
                <input
                  type="text"
                  value={editingJob.location}
                  onChange={(e) => setEditingJob({ ...editingJob, location: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Deadline</label>
                <input
                  type="date"
                  value={editingJob.deadline}
                  onChange={(e) => setEditingJob({ ...editingJob, deadline: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  Interview Date
                </label>
                <input
                  type="date"
                  value={editingJob.interviewDate || ''}
                  onChange={(e) => setEditingJob({ ...editingJob, interviewDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  Salary / Comp
                </label>
                <input
                  type="text"
                  value={editingJob.salary || ''}
                  onChange={(e) => setEditingJob({ ...editingJob, salary: e.target.value })}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Application URL
              </label>
              <input
                type="url"
                value={editingJob.applicationUrl}
                onChange={(e) => setEditingJob({ ...editingJob, applicationUrl: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Role Description & Notes
              </label>
              <textarea
                rows={3}
                value={editingJob.notes}
                onChange={(e) => setEditingJob({ ...editingJob, notes: e.target.value })}
                placeholder="Key requirements, recruiter contacts, interview prep notes..."
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingJob(null)}
                className="px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-500"
              >
                Save Opportunity
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

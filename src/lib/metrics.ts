import type { CareerOSWorkspace, RoadmapPhaseKey } from '../types';

export const ROADMAP_PHASES: {
  key: RoadmapPhaseKey;
  label: string;
  shortLabel: string;
  subtitle: string;
}[] = [
  {
    key: 'phase_1_foundation',
    label: 'Phase 1: Foundation',
    shortLabel: 'Foundation',
    subtitle: 'Understand the industry, core concepts, and prerequisites.',
  },
  {
    key: 'phase_2_skills',
    label: 'Phase 2: Skill Building',
    shortLabel: 'Skill Building',
    subtitle: 'Technical capabilities, tools, soft skills, and core resources.',
  },
  {
    key: 'phase_3_experience',
    label: 'Phase 3: Practical Experience',
    shortLabel: 'Practical Experience',
    subtitle: 'Portfolio projects and real-world problem solving.',
  },
  {
    key: 'phase_4_preparation',
    label: 'Phase 4: Career Preparation',
    shortLabel: 'Career Prep',
    subtitle: 'Resume tailoring, LinkedIn positioning, and interview prep.',
  },
  {
    key: 'phase_5_launch',
    label: 'Phase 5: Career Launch',
    shortLabel: 'Career Launch',
    subtitle: 'Targeted applications, networking, and interview pipelines.',
  },
];

export interface ReadinessBreakdown {
  overallScore: number;
  roadmapPct: number;
  skillsPct: number;
  projectsPct: number;
  prepPct: number;
  completedRoadmapCount: number;
  totalRoadmapCount: number;
  completedProjectsCount: number;
  activeProjectsCount: number;
  totalHoursLogged: number;
}

export function computeReadiness(workspace: CareerOSWorkspace): ReadinessBreakdown {
  const totalRoadmapCount = workspace.roadmapTasks.length;
  const completedRoadmapCount = workspace.roadmapTasks.filter((t) => t.completed).length;
  const roadmapPct = totalRoadmapCount > 0 ? Math.round((completedRoadmapCount / totalRoadmapCount) * 100) : 0;

  const skillsPct =
    workspace.skills.length > 0
      ? Math.round(
          workspace.skills.reduce((acc, s) => {
            const ratio = Math.min(1, s.currentProficiency / Math.max(1, s.requiredProficiency));
            return acc + ratio * 100;
          }, 0) / workspace.skills.length
        )
      : 0;

  const completedProjectsCount = workspace.projects.filter((p) => p.status === 'Completed').length;
  const activeProjectsCount = workspace.projects.filter((p) => p.status === 'In Progress').length;
  const projectsPct = Math.min(100, completedProjectsCount * 40 + activeProjectsCount * 20);

  let prepScore = 0;
  if (workspace.profile.targetCareerTitle) prepScore += 25;
  if (workspace.resume.summary.trim().length > 20) prepScore += 25;
  if (workspace.resume.experiences.length > 0 || workspace.resume.projectHighlights.length > 0) prepScore += 25;
  if (workspace.jobs.length > 0) prepScore += 25;
  const prepPct = Math.min(100, prepScore);

  const overallScore = Math.round(roadmapPct * 0.35 + skillsPct * 0.3 + projectsPct * 0.2 + prepPct * 0.15);

  const skillHours = workspace.skills.reduce((sum, s) => sum + (s.hoursLogged || 0), 0);
  const weeklyHours = workspace.dailyPlan.weeklyHoursByDay.reduce((sum, d) => sum + d.hours, 0);

  return {
    overallScore,
    roadmapPct,
    skillsPct,
    projectsPct,
    prepPct,
    completedRoadmapCount,
    totalRoadmapCount,
    completedProjectsCount,
    activeProjectsCount,
    totalHoursLogged: Math.round((skillHours + weeklyHours) * 10) / 10,
  };
}

export function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 18) return 'Good afternoon';
  return 'Good evening';
}

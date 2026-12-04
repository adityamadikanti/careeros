export type NavSection =
  | 'overview'
  | 'discovery'
  | 'roadmap'
  | 'skills'
  | 'projects'
  | 'resume'
  | 'jobs'
  | 'mentor'
  | 'analytics'
  | 'settings';

export type ThemeMode = 'dark' | 'light';

export interface UserProfile {
  name: string;
  email: string;
  educationLevel: string;
  institution: string;
  degree: string;
  studyYear: string;
  existingSkills: string[];
  interests: string[];
  hobbies: string;
  strengths: string[];
  weaknesses: string[];
  workEnvironment: string;
  careerGoals: string;
  preferredIndustries: string[];
  confidenceLevel: number; // 1 - 10
  dailyHoursAvailable: number;
  learningStyle: string;
  currentChallenges: string;
  targetCareerId: string | null;
  targetCareerTitle: string | null;
  onboardingCompleted: boolean;
  aiAssessmentSummary?: string;
  avatarUrl?: string;
}

export interface CareerOption {
  id: string;
  title: string;
  description: string;
  whyItMatches: string;
  compatibilityScore: number; // AI-estimated fit 0-100
  confidenceNote: string;
  requiredSkills: string[];
  missingSkills: string[];
  difficultyLevel: 'Beginner-Friendly' | 'Moderate' | 'Challenging' | 'Advanced';
  estimatedPrepTime: string;
  growthOutlook: string;
  industries: string[];
  entryRoles: string[];
  saved: boolean;
  isCustom?: boolean;
}

export type RoadmapPhaseKey =
  | 'phase_1_foundation'
  | 'phase_2_skills'
  | 'phase_3_experience'
  | 'phase_4_preparation'
  | 'phase_5_launch';

export type TaskPriority = 'High' | 'Medium' | 'Low';

export interface RoadmapResource {
  title: string;
  source: string;
  url: string;
  type: 'Documentation' | 'Course' | 'Video' | 'Practice' | 'Article';
}

export interface RoadmapTask {
  id: string;
  phase: RoadmapPhaseKey;
  title: string;
  description: string;
  priority: TaskPriority;
  estimatedTime: string;
  deadline: string;
  completed: boolean;
  resources: RoadmapResource[];
}

export interface SkillItem {
  id: string;
  name: string;
  category: string;
  currentProficiency: number; // 0-100
  requiredProficiency: number; // 0-100
  priority: 'Critical' | 'High' | 'Medium' | 'Nice to Have';
  recommendedNextAction: string;
  learningPath: string[];
  resources: RoadmapResource[];
  hoursLogged: number;
}

export interface NextSkillRecommendation {
  skillName: string;
  rationale: string;
  estimatedImpact: string;
  immediateStep: string;
  suggestedResource?: RoadmapResource;
  generatedAt: string;
}

export type ProjectStatus = 'Recommended' | 'In Progress' | 'Completed';

export interface CareerProject {
  id: string;
  name: string;
  problemStatement: string;
  whatYouWillBuild: string;
  technologies: string[];
  executionPlan: string[];
  expectedOutcome: string;
  portfolioValue: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedDuration: string;
  status: ProjectStatus;
  githubUrl: string;
  liveDemoUrl: string;
  keyLearnings: string;
}

export interface ResumeExperience {
  id: string;
  role: string;
  organization: string;
  period: string;
  bullets: string[];
}

export interface ResumeEducation {
  id: string;
  institution: string;
  degree: string;
  period: string;
  details: string;
}

export interface ResumeData {
  fullName: string;
  headline: string;
  email: string;
  location: string;
  website: string;
  linkedinUrl: string;
  summary: string;
  skills: string[];
  experiences: ResumeExperience[];
  education: ResumeEducation[];
  projectHighlights: { name: string; summary: string; tech: string }[];
  linkedinHeadline: string;
  linkedinAbout: string;
  atsFeedback: {
    scoreNote: string;
    strengths: string[];
    improvements: string[];
    missingKeywords: string[];
  } | null;
}

export type JobStatus =
  | 'Interested'
  | 'Saved'
  | 'Applied'
  | 'Assessment'
  | 'Interview'
  | 'Offer'
  | 'Rejected';

export interface JobApplication {
  id: string;
  company: string;
  position: string;
  description: string;
  applicationUrl: string;
  location: string;
  employmentType: 'Internship' | 'Full-time' | 'Part-time' | 'Contract' | 'Apprenticeship';
  deadline: string;
  salary?: string;
  status: JobStatus;
  notes: string;
  followUpDate?: string;
  interviewDate?: string;
  updatedAt: string;
}

export interface DailyTask {
  id: string;
  title: string;
  category: 'Learning' | 'Practice' | 'Project' | 'Career Prep';
  durationMinutes: number;
  completed: boolean;
  linkedRoadmapTaskId?: string;
}

export interface DailyPlanState {
  date: string; // YYYY-MM-DD
  tasks: DailyTask[];
  weeklyGoals: { id: string; title: string; completed: boolean }[];
  streakDays: number;
  minutesLoggedToday: number;
  weeklyHoursByDay: { day: string; hours: number }[];
  reflection: string;
}

export interface MentorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  createdAt: string;
  read: boolean;
  section?: NavSection;
}

export interface CareerOSWorkspace {
  userId: string;
  isDemo: boolean;
  profile: UserProfile;
  careers: CareerOption[];
  roadmapTasks: RoadmapTask[];
  skills: SkillItem[];
  nextSkillRecommendation: NextSkillRecommendation | null;
  projects: CareerProject[];
  resume: ResumeData;
  jobs: JobApplication[];
  dailyPlan: DailyPlanState;
  mentorMessages: MentorMessage[];
  notifications: AppNotification[];
  updatedAt: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  isDemo: boolean;
}

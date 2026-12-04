import type {
  AuthUser,
  CareerOSWorkspace,
  CareerOption,
  CareerProject,
  DailyTask,
  NextSkillRecommendation,
  RoadmapTask,
  SkillItem,
  UserProfile,
} from '../types';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'CareerOS',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (inMemoryToken) {
    headers['Authorization'] = `Bearer ${inMemoryToken}`;
  }

  const res = await fetch(url, {
    ...options,
    credentials: 'include',
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function fetchSession(): Promise<{
  user: AuthUser | null;
  workspace: CareerOSWorkspace | null;
}> {
  try {
    const res = await request<{
      user: AuthUser;
      token?: string;
      workspace: CareerOSWorkspace;
    }>('/api/auth/me', { method: 'GET' });
    if (res.token) setAuthToken(res.token);
    return { user: res.user, workspace: res.workspace };
  } catch {
    return { user: null, workspace: null };
  }
}

export async function registerAccount(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<{ user: AuthUser; workspace: CareerOSWorkspace }> {
  const res = await request<{
    user: AuthUser;
    token: string;
    workspace: CareerOSWorkspace;
  }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAuthToken(res.token);
  return { user: res.user, workspace: res.workspace };
}

export async function loginAccount(payload: {
  email: string;
  password: string;
}): Promise<{ user: AuthUser; workspace: CareerOSWorkspace }> {
  const res = await request<{
    user: AuthUser;
    token: string;
    workspace: CareerOSWorkspace;
  }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAuthToken(res.token);
  return { user: res.user, workspace: res.workspace };
}

export async function enterDemoWorkspace(): Promise<{
  user: AuthUser;
  workspace: CareerOSWorkspace;
}> {
  const res = await request<{
    user: AuthUser;
    token: string;
    workspace: CareerOSWorkspace;
  }>('/api/auth/demo', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  setAuthToken(res.token);
  return { user: res.user, workspace: res.workspace };
}

export async function logoutAccount(): Promise<void> {
  await request('/api/auth/logout', { method: 'POST', body: JSON.stringify({}) }).catch(() => {});
  setAuthToken(null);
}

export async function persistWorkspace(workspace: CareerOSWorkspace): Promise<CareerOSWorkspace> {
  const res = await request<{ workspace: CareerOSWorkspace }>('/api/workspace', {
    method: 'PUT',
    body: JSON.stringify({ workspace }),
  });
  return res.workspace;
}

export async function aiDiscoverCareers(
  profileOverride?: UserProfile,
  customFocus?: string
): Promise<{
  aiAssessmentSummary: string;
  careers: CareerOption[];
  skills: SkillItem[];
}> {
  return request('/api/ai/discover', {
    method: 'POST',
    body: JSON.stringify({ profileOverride, customFocus }),
  });
}

export async function aiGenerateRoadmap(
  career: CareerOption
): Promise<{ roadmapTasks: RoadmapTask[]; skills: SkillItem[] }> {
  return request('/api/ai/roadmap', {
    method: 'POST',
    body: JSON.stringify({ career }),
  });
}

export async function aiRecommendNextSkill(): Promise<NextSkillRecommendation> {
  const res = await request<{ recommendation: NextSkillRecommendation }>('/api/ai/next-skill', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  return res.recommendation;
}

export async function aiGenerateProjects(
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced',
  focusArea?: string
): Promise<CareerProject[]> {
  const res = await request<{ projects: CareerProject[] }>('/api/ai/projects', {
    method: 'POST',
    body: JSON.stringify({ difficulty, focusArea }),
  });
  return res.projects;
}

export async function aiImproveResume(options: {
  mode: 'full_review' | 'tailor_jd' | 'analyze_upload';
  jobDescription?: string;
  uploadedResumeText?: string;
}): Promise<{
  improvedSummary: string;
  improvedBulletsByExpId: Array<{ id: string; bullets: string[] }>;
  linkedinHeadline: string;
  linkedinAbout: string;
  recommendedSkills: string[];
  atsFeedback: {
    scoreNote: string;
    strengths: string[];
    improvements: string[];
    missingKeywords: string[];
  };
}> {
  return request('/api/ai/resume', {
    method: 'POST',
    body: JSON.stringify(options),
  });
}

export async function aiPlanMyDay(): Promise<DailyTask[]> {
  const res = await request<{ tasks: DailyTask[] }>('/api/ai/plan-day', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  return res.tasks;
}

export async function aiAskMentor(message: string): Promise<string> {
  const res = await request<{ reply: string }>('/api/ai/mentor', {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
  return res.reply;
}

export async function aiGetOverviewInsight(): Promise<string> {
  const res = await request<{ insight: string }>('/api/ai/insight', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  return res.insight;
}

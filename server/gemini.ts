import { GoogleGenAI, Type } from '@google/genai';
import type {
  CareerOSWorkspace,
  CareerOption,
  CareerProject,
  DailyTask,
  MentorMessage,
  NextSkillRecommendation,
  RoadmapTask,
  SkillItem,
  UserProfile,
} from '../src/types.ts';

const MODEL = 'gemini-4-hydrogen';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseJsonSafe<T>(raw: string | undefined, fallbackError: string): T {
  if (!raw || !raw.trim()) {
    throw new Error(fallbackError);
  }
  try {
    return JSON.parse(raw.trim()) as T;
  } catch {
    throw new Error(`${fallbackError} (Invalid structured response)`);
  }
}

function formatGeminiError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return 'Gemini API authentication failed. Please verify your GEMINI_API_KEY in Settings > Secrets.';
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return 'Gemini API quota limit reached. Please try again shortly or check your quota in Settings > Secrets.';
  }
  return msg;
}

function futureIsoDate(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

export async function generateCareerDiscovery(
  profile: UserProfile,
  customFocus?: string
): Promise<{
  aiAssessmentSummary: string;
  careers: CareerOption[];
  skills: SkillItem[];
}> {
  try {
    const ai = getClient();
    const prompt = `Analyze this student / early-career user profile and generate:
1) A concise, grounded 2-3 sentence assessment summary explaining their core trajectory.
2) 4 realistic, well-differentiated career path options tailored to their profile${customFocus ? ` with special exploration focus on: "${customFocus}"` : ''}.
3) 5 key target skills needed for their top match with realistic estimated current vs required proficiency based on their existing skills.

Rules:
- Be honest and transparent: compatibilityScore is an AI-generated estimate (0-100), not a scientific prediction.
- Explain WHY each career matches their background and what gaps exist.
- Only cite real, well-known official documentation or established free learning platforms (e.g., https://developer.mozilla.org, https://docs.python.org, https://pandas.pydata.org, https://sqlbolt.com, https://react.dev, https://www.kaggle.com/learn, https://roadmap.sh, https://cs50.harvard.edu). Do NOT invent fake course URLs.

User Profile:
${JSON.stringify({
  name: profile.name,
  educationLevel: profile.educationLevel,
  degree: profile.degree,
  studyYear: profile.studyYear,
  existingSkills: profile.existingSkills,
  interests: profile.interests,
  hobbies: profile.hobbies,
  strengths: profile.strengths,
  weaknesses: profile.weaknesses,
  workEnvironment: profile.workEnvironment,
  careerGoals: profile.careerGoals,
  preferredIndustries: profile.preferredIndustries,
  confidenceLevel: profile.confidenceLevel,
  dailyHoursAvailable: profile.dailyHoursAvailable,
  learningStyle: profile.learningStyle,
  currentChallenges: profile.currentChallenges,
})}`;

    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          'You are Career OS, a rigorous, pragmatic career architect for students and early-career professionals. Never flatter blindly or fabricate credentials.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            aiAssessmentSummary: { type: Type.STRING },
            careers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  whyItMatches: { type: Type.STRING },
                  compatibilityScore: { type: Type.INTEGER },
                  requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                  missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                  difficultyLevel: {
                    type: Type.STRING,
                    description: 'One of: Beginner-Friendly, Moderate, Challenging, Advanced',
                  },
                  estimatedPrepTime: { type: Type.STRING },
                  growthOutlook: { type: Type.STRING },
                  industries: { type: Type.ARRAY, items: { type: Type.STRING } },
                  entryRoles: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: [
                  'title',
                  'description',
                  'whyItMatches',
                  'compatibilityScore',
                  'requiredSkills',
                  'missingSkills',
                  'difficultyLevel',
                  'estimatedPrepTime',
                  'growthOutlook',
                  'industries',
                  'entryRoles',
                ],
              },
            },
            skills: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  category: { type: Type.STRING },
                  currentProficiency: { type: Type.INTEGER },
                  requiredProficiency: { type: Type.INTEGER },
                  priority: {
                    type: Type.STRING,
                    description: 'One of: Critical, High, Medium, Nice to Have',
                  },
                  recommendedNextAction: { type: Type.STRING },
                  learningPath: { type: Type.ARRAY, items: { type: Type.STRING } },
                  resourceTitle: { type: Type.STRING },
                  resourceSource: { type: Type.STRING },
                  resourceUrl: { type: Type.STRING },
                },
                required: [
                  'name',
                  'category',
                  'currentProficiency',
                  'requiredProficiency',
                  'priority',
                  'recommendedNextAction',
                  'learningPath',
                ],
              },
            },
          },
          required: ['aiAssessmentSummary', 'careers', 'skills'],
        },
      },
    });

    interface DiscoveryRaw {
      aiAssessmentSummary: string;
      careers: Array<{
        title: string;
        description: string;
        whyItMatches: string;
        compatibilityScore: number;
        requiredSkills: string[];
        missingSkills: string[];
        difficultyLevel: string;
        estimatedPrepTime: string;
        growthOutlook: string;
        industries: string[];
        entryRoles: string[];
      }>;
      skills: Array<{
        name: string;
        category: string;
        currentProficiency: number;
        requiredProficiency: number;
        priority: string;
        recommendedNextAction: string;
        learningPath: string[];
        resourceTitle?: string;
        resourceSource?: string;
        resourceUrl?: string;
      }>;
    }

    const parsed = parseJsonSafe<DiscoveryRaw>(
      response.text,
      'Failed to generate career discovery recommendations.'
    );

    const allowedDiff = new Set(['Beginner-Friendly', 'Moderate', 'Challenging', 'Advanced']);
    const allowedPriority = new Set(['Critical', 'High', 'Medium', 'Nice to Have']);

    const careers: CareerOption[] = (parsed.careers || []).slice(0, 6).map((c, idx) => ({
      id: `career-${Date.now()}-${idx}`,
      title: String(c.title || 'Career Path'),
      description: String(c.description || ''),
      whyItMatches: String(c.whyItMatches || ''),
      compatibilityScore: Math.max(30, Math.min(98, Math.round(Number(c.compatibilityScore) || 75))),
      confidenceNote:
        'AI-generated compatibility estimate based on your profile inputs — not a scientifically validated guarantee.',
      requiredSkills: Array.isArray(c.requiredSkills) ? c.requiredSkills.slice(0, 8) : [],
      missingSkills: Array.isArray(c.missingSkills) ? c.missingSkills.slice(0, 6) : [],
      difficultyLevel: (allowedDiff.has(c.difficultyLevel)
        ? c.difficultyLevel
        : 'Moderate') as CareerOption['difficultyLevel'],
      estimatedPrepTime: String(c.estimatedPrepTime || '12 weeks'),
      growthOutlook: String(c.growthOutlook || ''),
      industries: Array.isArray(c.industries) ? c.industries.slice(0, 5) : [],
      entryRoles: Array.isArray(c.entryRoles) ? c.entryRoles.slice(0, 5) : [],
      saved: idx === 0,
    }));

    const skills: SkillItem[] = (parsed.skills || []).slice(0, 8).map((s, idx) => ({
      id: `skill-${Date.now()}-${idx}`,
      name: String(s.name || 'Skill'),
      category: String(s.category || 'Core'),
      currentProficiency: Math.max(5, Math.min(95, Math.round(Number(s.currentProficiency) || 30))),
      requiredProficiency: Math.max(50, Math.min(98, Math.round(Number(s.requiredProficiency) || 85))),
      priority: (allowedPriority.has(s.priority) ? s.priority : 'High') as SkillItem['priority'],
      recommendedNextAction: String(s.recommendedNextAction || ''),
      learningPath: Array.isArray(s.learningPath) ? s.learningPath.slice(0, 5) : [],
      resources:
        s.resourceTitle && s.resourceUrl && s.resourceUrl.startsWith('https://')
          ? [
              {
                title: s.resourceTitle,
                source: s.resourceSource || 'Official Documentation',
                url: s.resourceUrl,
                type: 'Documentation',
              },
            ]
          : [],
      hoursLogged: 0,
    }));

    return {
      aiAssessmentSummary: String(parsed.aiAssessmentSummary || ''),
      careers,
      skills,
    };
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}

export async function generateRoadmapForCareer(
  profile: UserProfile,
  targetCareer: CareerOption
): Promise<{ roadmapTasks: RoadmapTask[]; skills: SkillItem[] }> {
  try {
    const ai = getClient();
    const prompt = `Build a personalized 5-phase career roadmap and skill gap breakdown for a user pursuing "${targetCareer.title}".

User Context:
- Education: ${profile.educationLevel} (${profile.degree || 'General'})
- Existing Skills: ${profile.existingSkills.join(', ') || 'None specified'}
- Weaknesses / Gaps: ${profile.weaknesses.join(', ') || 'None specified'}
- Available Time: ${profile.dailyHoursAvailable} hours/day
- Learning Style: ${profile.learningStyle}

Phases required (generate 2 concrete tasks per phase = 10 tasks total):
- phase_1_foundation (Understand industry, fundamentals, prerequisites)
- phase_2_skills (Technical skills, soft skills, tools)
- phase_3_experience (Beginner -> Intermediate -> Advanced practical projects)
- phase_4_preparation (Resume, LinkedIn, Portfolio, Interview prep)
- phase_5_launch (Internships, jobs, networking, interview tracking)

Also return 5 core skills with currentProficiency, requiredProficiency, priority, learningPath, and verified top-level official documentation/learning URLs only (never invent fake URLs).`;

    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          'You are Career OS. Generate realistic, time-calibrated career roadmaps grounded in the user daily study budget.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  phase: {
                    type: Type.STRING,
                    description:
                      'One of: phase_1_foundation, phase_2_skills, phase_3_experience, phase_4_preparation, phase_5_launch',
                  },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  priority: { type: Type.STRING, description: 'High, Medium, or Low' },
                  estimatedTime: { type: Type.STRING },
                  daysOffset: { type: Type.INTEGER },
                  resourceTitle: { type: Type.STRING },
                  resourceSource: { type: Type.STRING },
                  resourceUrl: { type: Type.STRING },
                },
                required: ['phase', 'title', 'description', 'priority', 'estimatedTime', 'daysOffset'],
              },
            },
            skills: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  category: { type: Type.STRING },
                  currentProficiency: { type: Type.INTEGER },
                  requiredProficiency: { type: Type.INTEGER },
                  priority: { type: Type.STRING },
                  recommendedNextAction: { type: Type.STRING },
                  learningPath: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: [
                  'name',
                  'category',
                  'currentProficiency',
                  'requiredProficiency',
                  'priority',
                  'recommendedNextAction',
                  'learningPath',
                ],
              },
            },
          },
          required: ['tasks', 'skills'],
        },
      },
    });

    interface RoadmapRaw {
      tasks: Array<{
        phase: string;
        title: string;
        description: string;
        priority: string;
        estimatedTime: string;
        daysOffset: number;
        resourceTitle?: string;
        resourceSource?: string;
        resourceUrl?: string;
      }>;
      skills: Array<{
        name: string;
        category: string;
        currentProficiency: number;
        requiredProficiency: number;
        priority: string;
        recommendedNextAction: string;
        learningPath: string[];
      }>;
    }

    const parsed = parseJsonSafe<RoadmapRaw>(response.text, 'Failed to generate career roadmap.');
    const validPhases = new Set([
      'phase_1_foundation',
      'phase_2_skills',
      'phase_3_experience',
      'phase_4_preparation',
      'phase_5_launch',
    ]);
    const validPriorities = new Set(['High', 'Medium', 'Low']);
    const validSkillPriorities = new Set(['Critical', 'High', 'Medium', 'Nice to Have']);

    const roadmapTasks: RoadmapTask[] = (parsed.tasks || []).map((t, idx) => ({
      id: `rm-${Date.now()}-${idx}`,
      phase: (validPhases.has(t.phase) ? t.phase : 'phase_1_foundation') as RoadmapTask['phase'],
      title: String(t.title || 'Roadmap Milestone'),
      description: String(t.description || ''),
      priority: (validPriorities.has(t.priority) ? t.priority : 'Medium') as RoadmapTask['priority'],
      estimatedTime: String(t.estimatedTime || '4h'),
      deadline: futureIsoDate(Math.max(2, Math.min(120, Number(t.daysOffset) || (idx + 1) * 7))),
      completed: false,
      resources:
        t.resourceTitle && t.resourceUrl && t.resourceUrl.startsWith('https://')
          ? [
              {
                title: t.resourceTitle,
                source: t.resourceSource || 'Reference',
                url: t.resourceUrl,
                type: 'Documentation',
              },
            ]
          : [],
    }));

    const skills: SkillItem[] = (parsed.skills || []).map((s, idx) => ({
      id: `sk-${Date.now()}-${idx}`,
      name: String(s.name || 'Skill'),
      category: String(s.category || 'Core'),
      currentProficiency: Math.max(5, Math.min(95, Math.round(Number(s.currentProficiency) || 30))),
      requiredProficiency: Math.max(55, Math.min(98, Math.round(Number(s.requiredProficiency) || 85))),
      priority: (validSkillPriorities.has(s.priority) ? s.priority : 'High') as SkillItem['priority'],
      recommendedNextAction: String(s.recommendedNextAction || ''),
      learningPath: Array.isArray(s.learningPath) ? s.learningPath.slice(0, 5) : [],
      resources: [],
      hoursLogged: 0,
    }));

    return { roadmapTasks, skills };
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}

export async function recommendNextSkill(workspace: CareerOSWorkspace): Promise<NextSkillRecommendation> {
  try {
    const ai = getClient();
    const unfinishedTasks = workspace.roadmapTasks.filter((t) => !t.completed).slice(0, 6);
    const prompt = `Analyze the user's target career, skill gaps, and unfinished roadmap tasks, and answer: "What Should I Learn Next?"

Target Career: ${workspace.profile.targetCareerTitle || 'Exploring options'}
Daily Study Time: ${workspace.profile.dailyHoursAvailable}h/day
Skills:
${JSON.stringify(
  workspace.skills.map((s) => ({
    name: s.name,
    current: s.currentProficiency,
    required: s.requiredProficiency,
    gap: s.requiredProficiency - s.currentProficiency,
    priority: s.priority,
  }))
)}
Unfinished Roadmap Tasks:
${JSON.stringify(unfinishedTasks.map((t) => ({ title: t.title, phase: t.phase, priority: t.priority })))}

Return the single highest-leverage skill to learn right now, why it matters, its estimated impact, an immediate 30-45 minute next step, and optionally one verified official documentation URL (only if 100% certain it is a real public URL).`;

    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            skillName: { type: Type.STRING },
            rationale: { type: Type.STRING },
            estimatedImpact: { type: Type.STRING },
            immediateStep: { type: Type.STRING },
            resourceTitle: { type: Type.STRING },
            resourceSource: { type: Type.STRING },
            resourceUrl: { type: Type.STRING },
          },
          required: ['skillName', 'rationale', 'estimatedImpact', 'immediateStep'],
        },
      },
    });

    interface NextSkillRaw {
      skillName: string;
      rationale: string;
      estimatedImpact: string;
      immediateStep: string;
      resourceTitle?: string;
      resourceSource?: string;
      resourceUrl?: string;
    }

    const parsed = parseJsonSafe<NextSkillRaw>(
      response.text,
      'Could not determine next skill recommendation.'
    );

    return {
      skillName: parsed.skillName,
      rationale: parsed.rationale,
      estimatedImpact: parsed.estimatedImpact,
      immediateStep: parsed.immediateStep,
      suggestedResource:
        parsed.resourceTitle && parsed.resourceUrl && parsed.resourceUrl.startsWith('https://')
          ? {
              title: parsed.resourceTitle,
              source: parsed.resourceSource || 'Official Documentation',
              url: parsed.resourceUrl,
              type: 'Documentation',
            }
          : undefined,
      generatedAt: new Date().toISOString(),
    };
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}

export async function generateProjectIdeas(
  workspace: CareerOSWorkspace,
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced',
  focusArea?: string
): Promise<CareerProject[]> {
  try {
    const ai = getClient();
    const prompt = `Generate 3 realistic, portfolio-worthy practical project ideas for:
- Target Career: ${workspace.profile.targetCareerTitle || workspace.profile.careerGoals || 'Early-career tech/product role'}
- Existing Skills: ${workspace.profile.existingSkills.join(', ') || 'General fundamentals'}
- Skill Gaps to Build: ${workspace.skills.map((s) => s.name).join(', ')}
- Requested Difficulty: ${difficulty}
${focusArea ? `- Specific Focus: ${focusArea}` : ''}

Each project should solve a concrete real-world problem and include a clear 4-step execution plan.`;

    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            projects: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  problemStatement: { type: Type.STRING },
                  whatYouWillBuild: { type: Type.STRING },
                  technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
                  executionPlan: { type: Type.ARRAY, items: { type: Type.STRING } },
                  expectedOutcome: { type: Type.STRING },
                  portfolioValue: { type: Type.STRING },
                  estimatedDuration: { type: Type.STRING },
                },
                required: [
                  'name',
                  'problemStatement',
                  'whatYouWillBuild',
                  'technologies',
                  'executionPlan',
                  'expectedOutcome',
                  'portfolioValue',
                  'estimatedDuration',
                ],
              },
            },
          },
          required: ['projects'],
        },
      },
    });

    interface ProjectsRaw {
      projects: Array<{
        name: string;
        problemStatement: string;
        whatYouWillBuild: string;
        technologies: string[];
        executionPlan: string[];
        expectedOutcome: string;
        portfolioValue: string;
        estimatedDuration: string;
      }>;
    }

    const parsed = parseJsonSafe<ProjectsRaw>(response.text, 'Failed to generate project ideas.');
    return (parsed.projects || []).slice(0, 3).map((p, idx) => ({
      id: `proj-${Date.now()}-${idx}`,
      name: p.name,
      problemStatement: p.problemStatement,
      whatYouWillBuild: p.whatYouWillBuild,
      technologies: (p.technologies || []).slice(0, 6),
      executionPlan: (p.executionPlan || []).slice(0, 5),
      expectedOutcome: p.expectedOutcome,
      portfolioValue: p.portfolioValue,
      difficulty,
      estimatedDuration: p.estimatedDuration,
      status: 'Recommended',
      githubUrl: '',
      liveDemoUrl: '',
      keyLearnings: '',
    }));
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}

export async function improveResumeWithAI(
  workspace: CareerOSWorkspace,
  options: {
    mode: 'full_review' | 'tailor_jd' | 'analyze_upload';
    jobDescription?: string;
    uploadedResumeText?: string;
  }
) {
  try {
    const ai = getClient();
    const prompt = `Assist the user with their Resume and LinkedIn profile.
CRITICAL INTEGRITY RULE: Never fabricate work experience, job titles, companies, dates, metrics, or qualifications that the user did not provide. Only refine phrasing, structure, ATS alignment, and recommend honest ways to frame existing experience and projects.

Mode: ${options.mode}
Target Career: ${workspace.profile.targetCareerTitle || 'Not set'}
Current Resume Data:
${JSON.stringify({
  headline: workspace.resume.headline,
  summary: workspace.resume.summary,
  skills: workspace.resume.skills,
  experiences: workspace.resume.experiences,
  education: workspace.resume.education,
  projectHighlights: workspace.resume.projectHighlights,
})}
Completed Portfolio Projects:
${JSON.stringify(workspace.projects.filter((p) => p.status !== 'Recommended').map((p) => ({ name: p.name, summary: p.whatYouWillBuild, tech: p.technologies })))}
${options.jobDescription ? `Target Job Description to Tailor Against:\n${options.jobDescription}` : ''}
${options.uploadedResumeText ? `Uploaded/Pasted Resume Text to Analyze:\n${options.uploadedResumeText}` : ''}

Return:
- improvedSummary: refined professional summary based strictly on user facts
- improvedBulletsByExpId: array of { id, bullets } refining existing experiences without inventing false numbers
- linkedinHeadline: crisp LinkedIn headline
- linkedinAbout: natural first-person LinkedIn About section
- recommendedSkills: honest skills to highlight based on their profile/projects
- atsFeedback: { scoreNote, strengths, improvements, missingKeywords }`;

    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          'You are an expert technical recruiter and ATS advisor. Improve clarity and impact strictly from real facts provided by the user. Never invent metrics or fake jobs.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            improvedSummary: { type: Type.STRING },
            improvedBulletsByExpId: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['id', 'bullets'],
              },
            },
            linkedinHeadline: { type: Type.STRING },
            linkedinAbout: { type: Type.STRING },
            recommendedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            atsFeedback: {
              type: Type.OBJECT,
              properties: {
                scoreNote: { type: Type.STRING },
                strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
                missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['scoreNote', 'strengths', 'improvements', 'missingKeywords'],
            },
          },
          required: [
            'improvedSummary',
            'improvedBulletsByExpId',
            'linkedinHeadline',
            'linkedinAbout',
            'recommendedSkills',
            'atsFeedback',
          ],
        },
      },
    });

    return parseJsonSafe<{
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
    }>(response.text, 'Failed to generate resume improvements.');
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}

export async function generateDailyActionPlan(workspace: CareerOSWorkspace): Promise<DailyTask[]> {
  try {
    const ai = getClient();
    const totalMinutes = Math.max(30, Math.round(workspace.profile.dailyHoursAvailable * 60));
    const openTasks = workspace.roadmapTasks.filter((t) => !t.completed).slice(0, 6);
    const activeProjects = workspace.projects.filter((p) => p.status === 'In Progress');

    const prompt = `Create a realistic daily career action plan ("TODAY'S FOCUS") totaling roughly ${totalMinutes} minutes.
Target Career: ${workspace.profile.targetCareerTitle || 'Career exploration'}
Open Roadmap Tasks: ${JSON.stringify(openTasks.map((t) => ({ id: t.id, title: t.title, priority: t.priority })))}
Active Projects: ${JSON.stringify(activeProjects.map((p) => p.name))}
Top Skill Gaps: ${JSON.stringify(workspace.skills.slice(0, 4).map((s) => ({ name: s.name, next: s.recommendedNextAction })))}

Generate 4 concrete, achievable tasks for today across categories: Learning, Practice, Project, Career Prep.`;

    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  category: {
                    type: Type.STRING,
                    description: 'One of: Learning, Practice, Project, Career Prep',
                  },
                  durationMinutes: { type: Type.INTEGER },
                  linkedRoadmapTaskId: { type: Type.STRING },
                },
                required: ['title', 'category', 'durationMinutes'],
              },
            },
          },
          required: ['tasks'],
        },
      },
    });

    interface PlanRaw {
      tasks: Array<{
        title: string;
        category: string;
        durationMinutes: number;
        linkedRoadmapTaskId?: string;
      }>;
    }

    const parsed = parseJsonSafe<PlanRaw>(response.text, 'Failed to generate daily plan.');
    const validCategories = new Set(['Learning', 'Practice', 'Project', 'Career Prep']);

    return (parsed.tasks || []).slice(0, 5).map((t, idx) => ({
      id: `dt-${Date.now()}-${idx}`,
      title: t.title,
      category: (validCategories.has(t.category) ? t.category : 'Learning') as DailyTask['category'],
      durationMinutes: Math.max(10, Math.min(180, Number(t.durationMinutes) || 30)),
      completed: false,
      linkedRoadmapTaskId: t.linkedRoadmapTaskId || undefined,
    }));
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}

export async function generateMentorResponse(
  workspace: CareerOSWorkspace,
  userMessage: string,
  history: MentorMessage[]
): Promise<string> {
  try {
    const ai = getClient();
    const completedRoadmap = workspace.roadmapTasks.filter((t) => t.completed).length;
    const totalRoadmap = workspace.roadmapTasks.length;

    const systemInstruction = `You are the Career OS AI Mentor — a sharp, empathetic, practical personal career coach.
You have complete context on the user's current state:
- Name: ${workspace.profile.name}
- Education: ${workspace.profile.educationLevel}, ${workspace.profile.degree} (${workspace.profile.studyYear})
- Target Career: ${workspace.profile.targetCareerTitle || 'Not selected yet'}
- Existing Skills: ${workspace.profile.existingSkills.join(', ') || 'None listed'}
- Daily Available Hours: ${workspace.profile.dailyHoursAvailable}h
- Challenges: ${workspace.profile.currentChallenges || 'Not specified'}
- Roadmap Progress: ${completedRoadmap}/${totalRoadmap} tasks completed
- Top Skill Gaps: ${workspace.skills
      .map((s) => `${s.name} (${s.currentProficiency}%/${s.requiredProficiency}%)`)
      .join('; ')}
- Active Projects: ${workspace.projects.map((p) => `${p.name} [${p.status}]`).join('; ') || 'None yet'}
- Active Applications: ${workspace.jobs.map((j) => `${j.company} - ${j.position} (${j.status})`).join('; ') || 'None yet'}

Instructions:
- Give concrete, specific, actionable advice grounded in their actual profile and progress above.
- Avoid generic motivational fluff. Use structured bullet points or clear step-by-step recommendations when helpful.
- Never claim a career path or job outcome is guaranteed. Never invent fake job openings or fake credentials.`;

    const recentHistory = history
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'User' : 'Mentor'}: ${m.content}`)
      .join('\n\n');

    const fullPrompt = recentHistory
      ? `Conversation history:\n${recentHistory}\n\nUser: ${userMessage}`
      : userMessage;

    const response = await ai.models.generateContent({
      model: MODEL,
      contents: fullPrompt,
      config: {
        systemInstruction,
      },
    });

    const text = response.text?.trim();
    if (!text) {
      throw new Error('The AI mentor returned an empty response.');
    }
    return text;
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}

export async function generateOverviewInsight(workspace: CareerOSWorkspace): Promise<string> {
  try {
    const ai = getClient();
    const completedRoadmap = workspace.roadmapTasks.filter((t) => t.completed).length;
    const prompt = `Give ONE crisp, high-signal 2-sentence personalized career recommendation for today based on:
- Target Career: ${workspace.profile.targetCareerTitle || 'Undecided'}
- Roadmap Progress: ${completedRoadmap}/${workspace.roadmapTasks.length}
- Biggest Skill Gaps: ${workspace.skills
      .map((s) => `${s.name} (gap ${Math.max(0, s.requiredProficiency - s.currentProficiency)}%)`)
      .join(', ')}
- Active Projects: ${workspace.projects.filter((p) => p.status === 'In Progress').map((p) => p.name).join(', ') || 'None'}
- Applications in Pipeline: ${workspace.jobs.length}`;

    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        systemInstruction: 'Return plain prose only (2 concise sentences max). No markdown headers.',
      },
    });

    return (
      response.text?.trim() ||
      'Focus your study block today on your highest-priority skill gap and keep one portfolio project moving forward.'
    );
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}

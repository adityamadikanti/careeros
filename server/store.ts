import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { AuthUser, CareerOSWorkspace } from '../src/types.ts';

interface StoredUser {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  passwordSalt: string;
  isDemo: boolean;
  createdAt: string;
}

interface StoredSession {
  token: string;
  userId: string;
  expiresAt: number;
}

interface StoreDatabase {
  users: Record<string, StoredUser>;
  sessions: Record<string, StoredSession>;
  workspaces: Record<string, CareerOSWorkspace>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'career-os-store.json');
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

let db: StoreDatabase = {
  users: {},
  sessions: {},
  workspaces: {},
};

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadStore() {
  ensureDataDir();
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreDatabase>;
      db = {
        users: parsed.users ?? {},
        sessions: parsed.sessions ?? {},
        workspaces: parsed.workspaces ?? {},
      };
    } catch (err) {
      console.error('Failed to read store file, initializing clean store:', err);
    }
  }
}

function saveStore() {
  ensureDataDir();
  const tmpPath = `${STORE_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

loadStore();

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, hash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function createEmptyWorkspace(userId: string, name: string, email: string): CareerOSWorkspace {
  const today = getTodayIsoDate();
  return {
    userId,
    isDemo: false,
    profile: {
      name,
      email,
      educationLevel: 'Undergraduate',
      institution: '',
      degree: '',
      studyYear: '',
      existingSkills: [],
      interests: [],
      hobbies: '',
      strengths: [],
      weaknesses: [],
      workEnvironment: 'Hybrid collaborative team',
      careerGoals: '',
      preferredIndustries: [],
      confidenceLevel: 5,
      dailyHoursAvailable: 2,
      learningStyle: 'Hands-on projects & structured guides',
      currentChallenges: '',
      targetCareerId: null,
      targetCareerTitle: null,
      onboardingCompleted: false,
      aiAssessmentSummary: '',
    },
    careers: [],
    roadmapTasks: [],
    skills: [],
    nextSkillRecommendation: null,
    projects: [],
    resume: {
      fullName: name,
      headline: '',
      email,
      location: '',
      website: '',
      linkedinUrl: '',
      summary: '',
      skills: [],
      experiences: [],
      education: [],
      projectHighlights: [],
      linkedinHeadline: '',
      linkedinAbout: '',
      atsFeedback: null,
    },
    jobs: [],
    dailyPlan: {
      date: today,
      tasks: [],
      weeklyGoals: [],
      streakDays: 0,
      minutesLoggedToday: 0,
      weeklyHoursByDay: [
        { day: 'Mon', hours: 0 },
        { day: 'Tue', hours: 0 },
        { day: 'Wed', hours: 0 },
        { day: 'Thu', hours: 0 },
        { day: 'Fri', hours: 0 },
        { day: 'Sat', hours: 0 },
        { day: 'Sun', hours: 0 },
      ],
      reflection: '',
    },
    mentorMessages: [
      {
        id: 'welcome-msg',
        role: 'assistant',
        content: `Welcome to Career OS, ${name}. Once you finish your profile onboarding, I will tailor every career recommendation, roadmap step, and daily action plan specifically to your background and schedule.`,
        createdAt: new Date().toISOString(),
      },
    ],
    notifications: [
      {
        id: 'notif-welcome',
        title: 'Complete your Career Profile',
        detail: 'Answer a few focused questions to generate your personalized career assessment and roadmap.',
        createdAt: new Date().toISOString(),
        read: false,
        section: 'overview',
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}

export function createDemoWorkspace(userId: string): CareerOSWorkspace {
  const today = getTodayIsoDate();
  return {
    userId,
    isDemo: true,
    profile: {
      name: 'Aarav Mehta',
      email: 'demo@careeros.app',
      educationLevel: 'Undergraduate (B.S.)',
      institution: 'State Institute of Technology',
      degree: 'B.S. in Computer Science & Economics',
      studyYear: 'Junior (3rd Year)',
      existingSkills: ['Python', 'Excel', 'Basic SQL', 'Statistics', 'Data Visualization'],
      interests: ['Product Metrics', 'Business Strategy', 'Data Storytelling', 'AI Tooling'],
      hobbies: 'Analyzing sports telemetry, building Notion productivity templates, behavioral economics podcasts',
      strengths: ['Analytical breakdown', 'Clear written communication', 'Structured problem solving'],
      weaknesses: ['Advanced SQL window functions', 'Technical interview confidence', 'Cloud data pipelines'],
      workEnvironment: 'Product-driven hybrid team with high autonomy',
      careerGoals: 'Land a summer Data or Product Analyst internship and transition into a high-impact analytics role after graduation.',
      preferredIndustries: ['SaaS & Developer Tools', 'Fintech', 'Consumer Tech'],
      confidenceLevel: 6,
      dailyHoursAvailable: 2.5,
      learningStyle: 'Project-first with concise reference docs',
      currentChallenges: 'Unsure whether to pursue Data Analytics, Product Analytics, or Product Management, and how to stand out without prior internships.',
      targetCareerId: 'career-product-analyst',
      targetCareerTitle: 'Product & Data Analyst',
      onboardingCompleted: true,
      aiAssessmentSummary:
        'Your combination of Computer Science foundations and Economics intuition maps cleanly to Product & Data Analytics. Focusing the next 8 weeks on SQL window functions, cohort retention analysis, and 2 end-to-end product case study projects will turn your academic background into portfolio proof.',
      avatarUrl: '/src/assets/images/demo_profile_avatar_1796364257584.jpg',
    },
    careers: [
      {
        id: 'career-product-analyst',
        title: 'Product & Data Analyst',
        description:
          'Bridge product strategy and quantitative telemetry by analyzing user funnels, A/B experiments, retention cohorts, and feature adoption.',
        whyItMatches:
          'Directly leverages your CS + Economics degree, Python/SQL foundation, and strength in translating numbers into clear decisions.',
        compatibilityScore: 91,
        confidenceNote: 'AI-generated estimate based on your stated skills and goals — not a scientifically validated guarantee.',
        requiredSkills: ['SQL (Window Functions)', 'Python (pandas)', 'A/B Testing', 'Product Metrics', 'Tableau / BI'],
        missingSkills: ['A/B Testing', 'SQL Window Functions', 'dbt / Data Modeling'],
        difficultyLevel: 'Moderate',
        estimatedPrepTime: '10–14 weeks',
        growthOutlook: 'High demand across SaaS, fintech, and AI product teams; clear path to Senior Analyst or Product Manager.',
        industries: ['SaaS & Developer Tools', 'Fintech', 'Consumer Tech'],
        entryRoles: ['Product Analyst Intern', 'Junior Data Analyst', 'Growth Analytics Associate'],
        saved: true,
      },
      {
        id: 'career-bi-engineer',
        title: 'Analytics Engineer',
        description:
          'Build clean, tested data models and self-serve reporting layers that sit between raw engineering databases and business dashboards.',
        whyItMatches:
          'Strong fit for your CS programming rigor paired with interest in structured data systems.',
        compatibilityScore: 84,
        confidenceNote: 'AI-generated estimate based on your stated skills and goals — not a scientifically validated guarantee.',
        requiredSkills: ['SQL', 'dbt', 'Data Warehousing', 'Python', 'Git & CI/CD'],
        missingSkills: ['dbt', 'Dimensional Modeling', 'Cloud Warehouses'],
        difficultyLevel: 'Challenging',
        estimatedPrepTime: '14–18 weeks',
        growthOutlook: 'Fast-growing modern data stack role with strong engineering compensation.',
        industries: ['Enterprise SaaS', 'E-Commerce', 'Fintech'],
        entryRoles: ['Junior Analytics Engineer', 'BI Developer Intern', 'Data Operations Analyst'],
        saved: true,
      },
      {
        id: 'career-apm',
        title: 'Associate Product Manager',
        description:
          'Define product roadmaps, prioritize user problems, partner with design and engineering, and measure launch outcomes.',
        whyItMatches:
          'Aligns with your communication strengths and curiosity for product strategy, though competitive for entry-level roles.',
        compatibilityScore: 79,
        confidenceNote: 'AI-generated estimate based on your stated skills and goals — not a scientifically validated guarantee.',
        requiredSkills: ['Product Discovery', 'User Research', 'SQL', 'Prioritization Frameworks', 'Cross-functional Writing'],
        missingSkills: ['PRD Writing', 'User Interviewing', 'Roadmapping'],
        difficultyLevel: 'Challenging',
        estimatedPrepTime: '16–20 weeks',
        growthOutlook: 'Selective entry funnel, high leadership trajectory.',
        industries: ['Consumer Tech', 'B2B SaaS', 'AI Products'],
        entryRoles: ['APM Intern', 'Product Operations Specialist', 'Junior Product Analyst'],
        saved: false,
      },
    ],
    roadmapTasks: [
      {
        id: 'rm-1',
        phase: 'phase_1_foundation',
        title: 'Map SaaS North-Star & Funnel Metrics',
        description: 'Study AARRR activation, retention cohorts, DAU/MAU stickiness, and LTV/CAC unit economics.',
        priority: 'High',
        estimatedTime: '3h',
        deadline: addDaysIso(-5),
        completed: true,
        resources: [
          {
            title: 'SQLBolt Interactive SQL Lessons',
            source: 'SQLBolt',
            url: 'https://sqlbolt.com/',
            type: 'Practice',
          },
        ],
      },
      {
        id: 'rm-2',
        phase: 'phase_1_foundation',
        title: 'Audit Target Job Descriptions (10 Internships)',
        description: 'Collect 10 real Product/Data Analyst intern postings and tag recurring tool & SQL requirements.',
        priority: 'Medium',
        estimatedTime: '2h',
        deadline: addDaysIso(-2),
        completed: true,
        resources: [],
      },
      {
        id: 'rm-3',
        phase: 'phase_2_skills',
        title: 'Master SQL Window Functions & CTEs',
        description: 'Solve 20 medium SQL problems covering ROW_NUMBER, LAG/LEAD, rolling averages, and cohort retention queries.',
        priority: 'High',
        estimatedTime: '8h',
        deadline: addDaysIso(3),
        completed: false,
        resources: [
          {
            title: 'PostgreSQL Window Functions Docs',
            source: 'PostgreSQL Documentation',
            url: 'https://www.postgresql.org/docs/current/tutorial-window.html',
            type: 'Documentation',
          },
          {
            title: 'Mode SQL Analytics Tutorial',
            source: 'Mode Analytics',
            url: 'https://mode.com/sql-tutorial/',
            type: 'Course',
          },
        ],
      },
      {
        id: 'rm-4',
        phase: 'phase_2_skills',
        title: 'Python pandas Cohort & Funnel Analysis',
        description: 'Clean event logs, compute retention matrices, and automate exploratory plots in Jupyter.',
        priority: 'High',
        estimatedTime: '6h',
        deadline: addDaysIso(7),
        completed: false,
        resources: [
          {
            title: 'pandas Getting Started Tutorials',
            source: 'pandas Official Docs',
            url: 'https://pandas.pydata.org/docs/getting_started/intro_tutorials/index.html',
            type: 'Documentation',
          },
        ],
      },
      {
        id: 'rm-5',
        phase: 'phase_2_skills',
        title: 'Experimentation & A/B Testing Fundamentals',
        description: 'Learn hypothesis framing, sample size estimation, p-values, statistical power, and novelty effects.',
        priority: 'Medium',
        estimatedTime: '5h',
        deadline: addDaysIso(12),
        completed: false,
        resources: [
          {
            title: 'Kaggle Intro to Statistics & Experiments',
            source: 'Kaggle Learn',
            url: 'https://www.kaggle.com/learn',
            type: 'Course',
          },
        ],
      },
      {
        id: 'rm-6',
        phase: 'phase_3_experience',
        title: 'Build SaaS Onboarding Funnel & Retention Case Study',
        description: 'Analyze synthetic/public product event telemetry, pinpoint drop-off stages, and publish an executive memo + dashboard.',
        priority: 'High',
        estimatedTime: '12h',
        deadline: addDaysIso(18),
        completed: false,
        resources: [],
      },
      {
        id: 'rm-7',
        phase: 'phase_4_preparation',
        title: 'Rewrite Resume Bullets with Measurable Scope',
        description: 'Convert coursework and project work into action-method-outcome bullets aligned with analyst postings.',
        priority: 'Medium',
        estimatedTime: '3h',
        deadline: addDaysIso(24),
        completed: false,
        resources: [],
      },
      {
        id: 'rm-8',
        phase: 'phase_5_launch',
        title: 'Submit 10 Targeted Internship Applications',
        description: 'Apply with customized resumes and send concise outreach notes to hiring team analysts.',
        priority: 'High',
        estimatedTime: '6h',
        deadline: addDaysIso(32),
        completed: false,
        resources: [],
      },
    ],
    skills: [
      {
        id: 'sk-sql',
        name: 'SQL & Window Functions',
        category: 'Core Analytics',
        currentProficiency: 58,
        requiredProficiency: 88,
        priority: 'Critical',
        recommendedNextAction: 'Complete 6 cohort-retention queries using LAG and DATE_TRUNC.',
        learningPath: ['SELECT/GROUP BY mastery', 'Multi-table JOINs & CTEs', 'Window functions (RANK, LAG, SUM OVER)', 'Query performance tuning'],
        resources: [
          {
            title: 'PostgreSQL Window Functions',
            source: 'PostgreSQL Docs',
            url: 'https://www.postgresql.org/docs/current/tutorial-window.html',
            type: 'Documentation',
          },
          {
            title: 'SQLBolt Interactive Exercises',
            source: 'SQLBolt',
            url: 'https://sqlbolt.com/',
            type: 'Practice',
          },
        ],
        hoursLogged: 14,
      },
      {
        id: 'sk-python',
        name: 'Python (pandas & NumPy)',
        category: 'Programming',
        currentProficiency: 70,
        requiredProficiency: 80,
        priority: 'High',
        recommendedNextAction: 'Build a reusable retention cohort heatmap script in pandas.',
        learningPath: ['DataFrame indexing & joins', 'GroupBy & pivot tables', 'Time-series resampling', 'Clean visualization'],
        resources: [
          {
            title: 'pandas Official User Guide',
            source: 'pandas',
            url: 'https://pandas.pydata.org/docs/user_guide/index.html',
            type: 'Documentation',
          },
        ],
        hoursLogged: 19,
      },
      {
        id: 'sk-ab',
        name: 'A/B Testing & Experimentation',
        category: 'Statistics',
        currentProficiency: 35,
        requiredProficiency: 78,
        priority: 'Critical',
        recommendedNextAction: 'Work through sample size calculation and two-proportion z-test examples.',
        learningPath: ['Hypothesis & guardrail metrics', 'Power & sample size math', 'Variance reduction & pitfalls', 'Experiment readout memo'],
        resources: [
          {
            title: 'Kaggle Learn Tracks',
            source: 'Kaggle',
            url: 'https://www.kaggle.com/learn',
            type: 'Course',
          },
        ],
        hoursLogged: 6,
      },
      {
        id: 'sk-bi',
        name: 'Executive Storytelling & BI',
        category: 'Communication',
        currentProficiency: 65,
        requiredProficiency: 85,
        priority: 'Medium',
        recommendedNextAction: 'Draft a 1-page insight memo summarizing funnel drop-offs.',
        learningPath: ['KPI tree design', 'Chart selection discipline', 'Executive 1-pagers', 'Stakeholder Q&A'],
        resources: [],
        hoursLogged: 11,
      },
    ],
    nextSkillRecommendation: {
      skillName: 'SQL & Window Functions',
      rationale: 'It holds your largest high-priority gap (30 points) and unlocks both technical screening tests and Phase 3 case studies.',
      estimatedImpact: 'High immediate leverage across 85% of analyst internship screens',
      immediateStep: 'Spend 45 minutes writing a 7-day retention cohort query using CTEs and LAG().',
      suggestedResource: {
        title: 'PostgreSQL Window Functions Tutorial',
        source: 'PostgreSQL Documentation',
        url: 'https://www.postgresql.org/docs/current/tutorial-window.html',
        type: 'Documentation',
      },
      generatedAt: new Date().toISOString(),
    },
    projects: [
      {
        id: 'proj-1',
        name: 'SaaS Activation & Churn Diagnostic',
        problemStatement: 'Early-stage SaaS teams often lose 40%+ of signups before first-value activation without knowing which onboarding step fails.',
        whatYouWillBuild: 'An end-to-end SQL + Python retention diagnostic notebook and interactive KPI report analyzing step-by-step funnel conversion.',
        technologies: ['PostgreSQL', 'Python', 'pandas', 'Matplotlib', 'Markdown Memo'],
        executionPlan: [
          'Model raw signup and feature-event tables into clean sessionized events.',
          'Write SQL CTE queries to calculate D1, D7, and D30 retention by acquisition channel.',
          'Run a correlation check between Day-1 actions and 30-day retention.',
          'Publish repository with a concise executive summary of 3 product recommendations.',
        ],
        expectedOutcome: 'Recruiter-ready GitHub case study demonstrating SQL depth and product intuition.',
        portfolioValue: 'Proves you can connect raw query results to concrete product decisions.',
        difficulty: 'Intermediate',
        estimatedDuration: '2 weeks',
        status: 'In Progress',
        githubUrl: 'https://github.com/example-student/saas-activation-diagnostic',
        liveDemoUrl: '',
        keyLearnings: 'Separating correlation from activation thresholds prevented misleading onboarding claims.',
      },
      {
        id: 'proj-2',
        name: 'A/B Experiment Readout Simulator',
        problemStatement: 'Junior analysts frequently misread peeking bias and underpowered tests in product experiments.',
        whatYouWillBuild: 'A statistical simulation and readout template verifying power, confidence intervals, and sequential testing traps.',
        technologies: ['Python', 'SciPy', 'Statistics', 'Jupyter'],
        executionPlan: [
          'Simulate 1,000 A/A and A/B test trials under varying baseline conversion rates.',
          'Demonstrate false-positive inflation caused by daily peeking.',
          'Package a clean experiment readout checklist for product teams.',
        ],
        expectedOutcome: 'Demonstrates statistical rigor for product analyst interviews.',
        portfolioValue: 'Differentiates you from candidates who only build basic charts.',
        difficulty: 'Intermediate',
        estimatedDuration: '10 days',
        status: 'Recommended',
        githubUrl: '',
        liveDemoUrl: '',
        keyLearnings: '',
      },
    ],
    resume: {
      fullName: 'Aarav Mehta',
      headline: 'Computer Science & Economics Junior | Aspiring Product & Data Analyst',
      email: 'aarav.mehta@university.edu',
      location: 'Austin, TX',
      website: 'https://github.com/aarav-mehta-analytics',
      linkedinUrl: 'https://linkedin.com/in/aarav-mehta-demo',
      summary:
        'Junior Computer Science and Economics student combining quantitative modeling, SQL/Python analysis, and clear stakeholder communication to uncover product growth and retention insights.',
      skills: ['SQL (PostgreSQL)', 'Python (pandas, NumPy, SciPy)', 'Excel & Financial Modeling', 'A/B Experimentation', 'Data Visualization'],
      experiences: [
        {
          id: 'exp-1',
          role: 'Undergraduate Research Assistant — Applied Economics Lab',
          organization: 'State Institute of Technology',
          period: 'Jan 2026 – Present',
          bullets: [
            'Cleaned and joined 120,000+ longitudinal survey records in Python (pandas), reducing manual preprocessing time across weekly lab updates.',
            'Built reproducible summary tables and regression diagnostics used in two faculty working papers.',
          ],
        },
        {
          id: 'exp-2',
          role: 'Analytics Lead — Campus Entrepreneurship Club',
          organization: 'SIT Venture Studio',
          period: 'Sep 2025 – Dec 2025',
          bullets: [
            'Analyzed event attendance and member survey responses across 350+ students to guide spring workshop topics.',
            'Presented concise bi-weekly KPI snapshots to the 6-person executive board.',
          ],
        },
      ],
      education: [
        {
          id: 'edu-1',
          institution: 'State Institute of Technology',
          degree: 'B.S. in Computer Science & Economics',
          period: 'Expected May 2028',
          details: 'Relevant Coursework: Database Systems, Probability & Statistics, Econometrics, Algorithms',
        },
      ],
      projectHighlights: [
        {
          name: 'SaaS Activation & Churn Diagnostic',
          summary: 'Evaluated multi-step onboarding conversion and 30-day cohort retention using SQL CTEs and Python.',
          tech: 'PostgreSQL · Python · pandas',
        },
      ],
      linkedinHeadline: 'CS & Economics @ SIT | Product & Data Analytics (SQL · Python · Experimentation) | Seeking Summer 2027 Analytics Internships',
      linkedinAbout:
        'I enjoy turning messy product telemetry into decisions teams can actually act on. Studying Computer Science and Economics has trained me to connect technical data pipelines with user incentives and business unit economics.\n\nCurrently building portfolio case studies in SQL cohort analysis and A/B experimentation while seeking Summer 2027 Data or Product Analyst internships.',
      atsFeedback: {
        scoreNote: 'Strong structural baseline for early-career analyst applications. Adding explicit SQL window function project outcomes and A/B testing coursework will strengthen keyword alignment.',
        strengths: [
          'Clear quantitative degree pairing (CS & Economics)',
          'Concrete tool stack listed cleanly without clutter',
          'Action-oriented research bullets grounded in real work',
        ],
        improvements: [
          'Highlight SQL CTEs and cohort analysis directly in project bullet points',
          'Include GitHub link with live case study READMEs at the top',
        ],
        missingKeywords: ['Window Functions', 'Cohort Analysis', 'Hypothesis Testing', 'KPI Dashboards'],
      },
    },
    jobs: [
      {
        id: 'job-1',
        company: 'Northstar Billing',
        position: 'Product Analyst Intern (Summer 2027)',
        description: 'Partner with product managers on checkout conversion funnels, pricing experiments, and SQL reporting.',
        applicationUrl: 'https://example.com/careers/product-analyst-intern',
        location: 'Remote / Austin, TX',
        employmentType: 'Internship',
        deadline: addDaysIso(14),
        salary: '$34/hr',
        status: 'Interview',
        notes: 'Completed SQL take-home screen; preparing product sense & funnel diagnostic questions.',
        interviewDate: addDaysIso(4),
        followUpDate: addDaysIso(6),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'job-2',
        company: 'Harbor Logistics Tech',
        position: 'Data Analytics Intern',
        description: 'Analyze shipment delay patterns and build operational dashboards in SQL and Python.',
        applicationUrl: 'https://example.com/careers/data-intern',
        location: 'Chicago, IL (Hybrid)',
        employmentType: 'Internship',
        deadline: addDaysIso(9),
        salary: '$30/hr',
        status: 'Applied',
        notes: 'Submitted tailored resume emphasizing pandas data cleaning experience.',
        followUpDate: addDaysIso(5),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'job-3',
        company: 'Lumen Health Systems',
        position: 'Junior Business Intelligence Analyst',
        description: 'Support patient scheduling utilization metrics and weekly leadership dashboards.',
        applicationUrl: 'https://example.com/careers/bi-intern',
        location: 'Boston, MA',
        employmentType: 'Internship',
        deadline: addDaysIso(21),
        status: 'Saved',
        notes: 'Finish SaaS Retention project before submitting so portfolio link is live.',
        updatedAt: new Date().toISOString(),
      },
    ],
    dailyPlan: {
      date: today,
      tasks: [
        {
          id: 'dt-1',
          title: 'Solve 3 SQL window function exercises (LAG & DENSE_RANK)',
          category: 'Practice',
          durationMinutes: 45,
          completed: true,
          linkedRoadmapTaskId: 'rm-3',
        },
        {
          id: 'dt-2',
          title: 'Build D7 retention cohort matrix in SaaS Diagnostic repo',
          category: 'Project',
          durationMinutes: 60,
          completed: false,
          linkedRoadmapTaskId: 'rm-6',
        },
        {
          id: 'dt-3',
          title: 'Review A/B testing sample size & p-value notes',
          category: 'Learning',
          durationMinutes: 30,
          completed: false,
          linkedRoadmapTaskId: 'rm-5',
        },
        {
          id: 'dt-4',
          title: 'Draft 2 tailored bullet points for Northstar interview prep',
          category: 'Career Prep',
          durationMinutes: 20,
          completed: false,
        },
      ],
      weeklyGoals: [
        { id: 'wg-1', title: 'Complete 15 SQL window function drills', completed: true },
        { id: 'wg-2', title: 'Ship SaaS Activation SQL notebook draft', completed: false },
        { id: 'wg-3', title: 'Submit 3 tailored internship applications', completed: false },
      ],
      streakDays: 6,
      minutesLoggedToday: 45,
      weeklyHoursByDay: [
        { day: 'Mon', hours: 2.0 },
        { day: 'Tue', hours: 2.5 },
        { day: 'Wed', hours: 1.5 },
        { day: 'Thu', hours: 2.5 },
        { day: 'Fri', hours: 2.2 },
        { day: 'Sat', hours: 1.8 },
        { day: 'Sun', hours: 0.75 },
      ],
      reflection: 'Focusing on SQL cohort queries made funnel analysis much clearer today.',
    },
    mentorMessages: [
      {
        id: 'demo-mentor-1',
        role: 'assistant',
        content:
          'I have reviewed your profile and current progress toward Product & Data Analyst. You already have strong Python/economics foundations—your fastest path to standing out for Summer internships is closing your SQL window function gap and finishing the SaaS Activation & Churn Diagnostic before your Northstar interview.',
        createdAt: new Date(Date.now() - 3600 * 1000).toISOString(),
      },
    ],
    notifications: [
      {
        id: 'demo-n1',
        title: 'Interview in 4 days: Northstar Billing',
        detail: 'Review SQL cohort queries and your SaaS Activation case study talking points.',
        createdAt: new Date().toISOString(),
        read: false,
        section: 'jobs',
      },
      {
        id: 'demo-n2',
        title: 'Highest-leverage next skill: SQL Window Functions',
        detail: 'Closing this 30% gap directly supports 2 active roadmap milestones.',
        createdAt: new Date().toISOString(),
        read: false,
        section: 'skills',
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}

export function registerUser(email: string, name: string, password: string): { user: AuthUser; token: string } {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  if (!name.trim() || name.trim().length < 2) {
    throw new Error('Please enter your full name.');
  }
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const existing = Object.values(db.users).find((u) => u.email === normalizedEmail && !u.isDemo);
  if (existing) {
    throw new Error('An account with this email already exists. Please sign in.');
  }

  const id = `usr_${crypto.randomUUID()}`;
  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);

  const userRecord: StoredUser = {
    id,
    email: normalizedEmail,
    name: name.trim(),
    passwordHash,
    passwordSalt: salt,
    isDemo: false,
    createdAt: new Date().toISOString(),
  };

  db.users[id] = userRecord;
  db.workspaces[id] = createEmptyWorkspace(id, userRecord.name, userRecord.email);

  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[token] = {
    token,
    userId: id,
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  saveStore();

  return {
    user: { id, email: userRecord.email, name: userRecord.name, isDemo: false },
    token,
  };
}

export function loginUser(email: string, password: string): { user: AuthUser; token: string } {
  const normalizedEmail = email.trim().toLowerCase();
  const userRecord = Object.values(db.users).find((u) => u.email === normalizedEmail && !u.isDemo);
  if (!userRecord || !verifyPassword(password, userRecord.passwordHash, userRecord.passwordSalt)) {
    throw new Error('Invalid email or password.');
  }

  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[token] = {
    token,
    userId: userRecord.id,
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  saveStore();

  return {
    user: { id: userRecord.id, email: userRecord.email, name: userRecord.name, isDemo: false },
    token,
  };
}

export function createDemoSession(): { user: AuthUser; token: string } {
  const id = `demo_${crypto.randomUUID()}`;
  const userRecord: StoredUser = {
    id,
    email: 'demo@careeros.app',
    name: 'Aarav Mehta',
    passwordHash: '',
    passwordSalt: '',
    isDemo: true,
    createdAt: new Date().toISOString(),
  };

  db.users[id] = userRecord;
  db.workspaces[id] = createDemoWorkspace(id);

  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[token] = {
    token,
    userId: id,
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  saveStore();

  return {
    user: { id, email: userRecord.email, name: userRecord.name, isDemo: true },
    token,
  };
}

export function getUserByToken(token: string | undefined): AuthUser | null {
  if (!token) return null;
  const session = db.sessions[token];
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    delete db.sessions[token];
    saveStore();
    return null;
  }
  const userRecord = db.users[session.userId];
  if (!userRecord) return null;
  return {
    id: userRecord.id,
    email: userRecord.email,
    name: userRecord.name,
    isDemo: userRecord.isDemo,
  };
}

export function deleteSession(token: string | undefined) {
  if (!token) return;
  if (db.sessions[token]) {
    delete db.sessions[token];
    saveStore();
  }
}

export function getWorkspace(userId: string): CareerOSWorkspace | null {
  return db.workspaces[userId] ?? null;
}

export function saveWorkspace(userId: string, workspace: CareerOSWorkspace): CareerOSWorkspace {
  const existing = db.workspaces[userId];
  if (!existing) {
    throw new Error('Workspace not found');
  }
  const next: CareerOSWorkspace = {
    ...workspace,
    userId,
    isDemo: existing.isDemo,
    updatedAt: new Date().toISOString(),
  };
  db.workspaces[userId] = next;
  saveStore();
  return next;
}

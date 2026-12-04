import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import {
  createDemoSession,
  deleteSession,
  getUserByToken,
  getWorkspace,
  loginUser,
  registerUser,
  saveWorkspace,
} from './server/store.ts';
import {
  generateCareerDiscovery,
  generateDailyActionPlan,
  generateMentorResponse,
  generateOverviewInsight,
  generateProjectIdeas,
  generateRoadmapForCareer,
  improveResumeWithAI,
  recommendNextSkill,
} from './server/gemini.ts';
import type { AuthUser, CareerOSWorkspace, CareerOption, UserProfile } from './src/types.ts';

const PORT = 3000;
const SESSION_COOKIE_NAME = 'careeros_session';

interface AuthenticatedRequest extends Request {
  user?: AuthUser;
  sessionToken?: string;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const pair of cookieHeader.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (key) {
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

function extractToken(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE_NAME];
}

function setSessionCookie(res: Response, token: string, req: Request) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${60 * 60 * 24 * 7}`,
  ];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res: Response, req: Request) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [`${SESSION_COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function verifyMutationOrigin(req: Request, res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }
  // If authenticated via Bearer token, CSRF cookie risk doesn't apply; otherwise verify custom header or origin.
  const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
  const hasCustomHeader = req.headers['x-requested-with'] === 'CareerOS';
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '') as string;

  if (hasBearer || hasCustomHeader) {
    return next();
  }
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        return next();
      }
    } catch {
      // fall through to reject
    }
  }
  res.status(403).json({ error: 'Request origin check failed.' });
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = extractToken(req);
  const user = getUserByToken(token);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.user = user;
  req.sessionToken = token;
  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));
  app.use('/api', verifyMutationOrigin);

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Auth routes
  app.post('/api/auth/register', (req, res) => {
    try {
      const { email, name, password } = req.body as {
        email?: string;
        name?: string;
        password?: string;
      };
      if (typeof email !== 'string' || typeof name !== 'string' || typeof password !== 'string') {
        res.status(400).json({ error: 'Name, email, and password are required.' });
        return;
      }
      const { user, token } = registerUser(email, name, password);
      const workspace = getWorkspace(user.id);
      setSessionCookie(res, token, req);
      res.status(201).json({ user, token, workspace });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Registration failed.' });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    try {
      const { email, password } = req.body as { email?: string; password?: string };
      if (typeof email !== 'string' || typeof password !== 'string') {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }
      const { user, token } = loginUser(email, password);
      const workspace = getWorkspace(user.id);
      setSessionCookie(res, token, req);
      res.json({ user, token, workspace });
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Sign in failed.' });
    }
  });

  app.post('/api/auth/demo', (req, res) => {
    const { user, token } = createDemoSession();
    const workspace = getWorkspace(user.id);
    setSessionCookie(res, token, req);
    res.json({ user, token, workspace });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractToken(req);
    deleteSession(token);
    clearSessionCookie(res, req);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const token = extractToken(req);
    const user = getUserByToken(token);
    if (!user) {
      res.status(401).json({ user: null });
      return;
    }
    const workspace = getWorkspace(user.id);
    res.json({ user, token, workspace });
  });

  // Workspace persistence
  app.get('/api/workspace', requireAuth, (req: AuthenticatedRequest, res) => {
    const workspace = getWorkspace(req.user!.id);
    if (!workspace) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    res.json({ workspace });
  });

  app.put('/api/workspace', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const { workspace } = req.body as { workspace?: CareerOSWorkspace };
      if (!workspace || typeof workspace !== 'object') {
        res.status(400).json({ error: 'Invalid workspace payload.' });
        return;
      }
      const saved = saveWorkspace(req.user!.id, workspace);
      res.json({ workspace: saved });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to save workspace.' });
    }
  });

  // AI Endpoints (Server-Side Gemini API)
  app.post('/api/ai/discover', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const workspace = getWorkspace(req.user!.id);
      if (!workspace) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const { profileOverride, customFocus } = req.body as {
        profileOverride?: UserProfile;
        customFocus?: string;
      };
      const profile = profileOverride ?? workspace.profile;
      const result = await generateCareerDiscovery(profile, customFocus);
      res.json(result);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Career discovery failed.' });
    }
  });

  app.post('/api/ai/roadmap', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const workspace = getWorkspace(req.user!.id);
      if (!workspace) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const { career } = req.body as { career?: CareerOption };
      if (!career || !career.title) {
        res.status(400).json({ error: 'Target career is required to generate a roadmap.' });
        return;
      }
      const result = await generateRoadmapForCareer(workspace.profile, career);
      res.json(result);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Roadmap generation failed.' });
    }
  });

  app.post('/api/ai/next-skill', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const workspace = getWorkspace(req.user!.id);
      if (!workspace) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const recommendation = await recommendNextSkill(workspace);
      res.json({ recommendation });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Skill recommendation failed.' });
    }
  });

  app.post('/api/ai/projects', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const workspace = getWorkspace(req.user!.id);
      if (!workspace) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const { difficulty, focusArea } = req.body as {
        difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
        focusArea?: string;
      };
      const projects = await generateProjectIdeas(workspace, difficulty || 'Intermediate', focusArea);
      res.json({ projects });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Project generation failed.' });
    }
  });

  app.post('/api/ai/resume', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const workspace = getWorkspace(req.user!.id);
      if (!workspace) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const { mode, jobDescription, uploadedResumeText } = req.body as {
        mode?: 'full_review' | 'tailor_jd' | 'analyze_upload';
        jobDescription?: string;
        uploadedResumeText?: string;
      };
      const result = await improveResumeWithAI(workspace, {
        mode: mode || 'full_review',
        jobDescription,
        uploadedResumeText,
      });
      res.json(result);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Resume optimization failed.' });
    }
  });

  app.post('/api/ai/plan-day', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const workspace = getWorkspace(req.user!.id);
      if (!workspace) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const tasks = await generateDailyActionPlan(workspace);
      res.json({ tasks });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Daily plan generation failed.' });
    }
  });

  app.post('/api/ai/mentor', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const workspace = getWorkspace(req.user!.id);
      if (!workspace) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const { message } = req.body as { message?: string };
      if (!message || !message.trim()) {
        res.status(400).json({ error: 'Message cannot be empty.' });
        return;
      }
      const reply = await generateMentorResponse(workspace, message.trim(), workspace.mentorMessages);
      res.json({ reply });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'AI mentor request failed.' });
    }
  });

  app.post('/api/ai/insight', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const workspace = getWorkspace(req.user!.id);
      if (!workspace) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const insight = await generateOverviewInsight(workspace);
      res.json({ insight });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Insight generation failed.' });
    }
  });

  // Frontend serving (Vite dev middleware or static dist)
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CAREER OS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

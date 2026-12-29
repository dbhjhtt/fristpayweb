import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import express, { type Request, type Response, type NextFunction } from 'express';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const ROOT_DIR = import.meta.dirname;
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'admin-store.json');

// Signing secret stays strictly in server memory (random fallback if unset)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours
const GATE_TOKEN_TTL_MS = 1000 * 60 * 30; // 30 minutes
const TAX_TOKEN_TTL_MS = 1000 * 60 * 10; // 10 minutes
// Default salted scrypt hash for Step 1 Premium Token / Tax Code (override with ADMIN_TAX_CODE env var)
const DEFAULT_ADMIN_TAX_HASH =
  'eb4e8e1dd506c28d7667e23143a4d22e:c375f362cb6d0be7f711a43314eaa8aa1b77911cca194acedc17d5a3435205d3d900489dd322ecce956813e381897ae51c6b08f0ce3d46a5522077c476c7440e';
// Default salted scrypt hash for Step 2 Premium Subscription access gate (override with ADMIN_GATE_CODE env var)
const DEFAULT_ADMIN_GATE_HASH =
  'eb84b29ed7f46cc65fe35a100b2e252e:b2629239376822095f3830ac9c36de54fcb3688e664a56933fd0ac4ec9269a8732ede4946a2ca2da51642ab4741aa37bb1b2d55ab7eaf2bbc43f1a2dd90f2a5d';
const revokedTokenIds = new Set<string>();

// Simple in-memory login rate limiter (per IP)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

interface StoredAdmin {
  id: string;
  adminId: string;
  displayName: string;
  role: 'superadmin' | 'admin';
  passwordHash: string;
  createdAt: string;
  lastLoginAt?: string;
}

interface ActivityLog {
  id: string;
  adminId: string;
  action: string;
  detail: string;
  createdAt: string;
}

interface AdminStore {
  admins: StoredAdmin[];
  logs: ActivityLog[];
}

function ensureStoreDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadStore(): AdminStore {
  ensureStoreDir();
  if (!fs.existsSync(STORE_PATH)) {
    return { admins: [], logs: [] };
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as AdminStore;
    return {
      admins: Array.isArray(parsed.admins) ? parsed.admins : [],
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
    };
  } catch {
    return { admins: [], logs: [] };
  }
}

function saveStore(store: AdminStore) {
  ensureStoreDir();
  const trimmed: AdminStore = {
    admins: store.admins,
    logs: store.logs.slice(0, 200),
  };
  fs.writeFileSync(STORE_PATH, JSON.stringify(trimmed, null, 2), { mode: 0o600 });
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function safeEqualText(a: string, b: string): boolean {
  const aHash = crypto.createHash('sha256').update(a).digest();
  const bHash = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

function getEnvAdminCreds(): { adminId: string; password: string } | null {
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (!envPass) return null;
  const envId = process.env.ADMIN_ID?.trim() || 'admin';
  return { adminId: envId, password: envPass };
}

function isSetupNeeded(store: AdminStore): boolean {
  return !getEnvAdminCreds() && store.admins.length === 0;
}

function sanitizeAdminId(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input.trim().toLowerCase();
}

function isValidAdminId(adminId: string): boolean {
  return /^[a-z0-9._@+-]{3,64}$/.test(adminId);
}

interface SessionPayload {
  jti: string;
  adminId: string;
  displayName: string;
  role: 'superadmin' | 'admin';
  exp: number;
}

function signSessionToken(payload: Omit<SessionPayload, 'jti' | 'exp'>): string {
  const full: SessionPayload = {
    ...payload,
    jti: crypto.randomBytes(12).toString('hex'),
    exp: Date.now() + SESSION_TTL_MS,
  };
  const body = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  if (!safeEqualText(sig, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (!parsed.jti || revokedTokenIds.has(parsed.jti)) return null;
    return parsed;
  } catch {
    return null;
  }
}
function signGateToken(): string {
  const payload = {
    scope: 'admin_gate',
    jti: crypto.randomBytes(8).toString('hex'),
    exp: Date.now() + GATE_TOKEN_TTL_MS,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(`gate:${body}`).digest('base64url');
  return `${body}.${sig}`;
}

function verifyGateToken(token: unknown): boolean {
  if (typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [body, sig] = parts;
  if (!body || !sig) return false;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`gate:${body}`)
    .digest('base64url');
  if (!safeEqualText(sig, expected)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      scope?: string;
      exp?: number;
    };
    return parsed.scope === 'admin_gate' && Boolean(parsed.exp && Date.now() <= parsed.exp);
  } catch {
    return false;
  }
}

function signTaxToken(): string {
  const payload = {
    scope: 'admin_tax',
    jti: crypto.randomBytes(8).toString('hex'),
    exp: Date.now() + TAX_TOKEN_TTL_MS,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(`tax:${body}`).digest('base64url');
  return `${body}.${sig}`;
}

function verifyTaxToken(token: unknown): boolean {
  if (typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [body, sig] = parts;
  if (!body || !sig) return false;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`tax:${body}`)
    .digest('base64url');
  if (!safeEqualText(sig, expected)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      scope?: string;
      exp?: number;
    };
    return parsed.scope === 'admin_tax' && Boolean(parsed.exp && Date.now() <= parsed.exp);
  } catch {
    return false;
  }
}

function verifyTaxCode(rawCode: string): boolean {
  const envCode = process.env.ADMIN_TAX_CODE?.trim();
  if (envCode) {
    return safeEqualText(rawCode, envCode);
  }
  return verifyPassword(rawCode, DEFAULT_ADMIN_TAX_HASH);
}

function verifyGateCode(rawCode: string): boolean {
  const envCode = process.env.ADMIN_GATE_CODE?.trim();
  if (envCode) {
    return safeEqualText(rawCode, envCode);
  }
  return verifyPassword(rawCode, DEFAULT_ADMIN_GATE_HASH);
}
function appendLog(store: AdminStore, adminId: string, action: string, detail: string) {
  store.logs.unshift({
    id: `log_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    adminId,
    action: action.slice(0, 60),
    detail: detail.slice(0, 220),
    createdAt: new Date().toISOString(),
  });
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 12) return false;
  entry.count += 1;
  return true;
}

interface AuthedRequest extends Request {
  adminSession?: SessionPayload;
  adminToken?: string;
}

function requireAdminAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Admin session expired or invalid.' });
    return;
  }
  req.adminSession = session;
  req.adminToken = token;
  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // Basic security headers (do not set X-Frame-Options because preview runs in iframe)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // ------------------------------------------------------------------
  // Public Admin Auth Status
  // ------------------------------------------------------------------
  app.get('/api/admin/status', (_req, res) => {
    const store = loadStore();
    res.json({
      needsSetup: isSetupNeeded(store),
      envConfigured: Boolean(getEnvAdminCreds()),
    });
  });

  // ------------------------------------------------------------------
  // Step 1: Premium Token / Tax Code Verification
  // ------------------------------------------------------------------
  app.post('/api/admin/verify-tax-code', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a minute.' });
      return;
    }
    const rawCode = typeof req.body?.taxCode === 'string' ? req.body.taxCode.trim() : '';
    if (!rawCode || !verifyTaxCode(rawCode)) {
      res.status(401).json({ error: 'Invalid token tax code.' });
      return;
    }
    res.json({ ok: true, taxToken: signTaxToken() });
  });

  // ------------------------------------------------------------------
  // Step 2: Premium Subscription Access Gate Verification
  // ------------------------------------------------------------------
  app.post('/api/admin/verify-gate', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a minute.' });
      return;
    }
    const taxToken = req.body?.taxToken || req.headers['x-tax-token'];
    if (!verifyTaxToken(taxToken)) {
      res.status(403).json({ error: 'Token tax code verification required.', code: 'TAX_REQUIRED' });
      return;
    }
    const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    if (!rawCode || !verifyGateCode(rawCode)) {
      res.status(401).json({ error: 'Invalid access code.' });
      return;
    }
    res.json({ ok: true, gateToken: signGateToken() });
  });

  // ------------------------------------------------------------------
  // One-Time First-Run Admin Setup (locks automatically once claimed)
  // ------------------------------------------------------------------
  app.post('/api/admin/setup', (req, res) => {
    const gateToken = req.body?.gateToken || req.headers['x-gate-token'];
    if (!verifyGateToken(gateToken)) {
      res.status(403).json({ error: 'Access code verification required.', code: 'GATE_REQUIRED' });
      return;
    }
    const store = loadStore();
    if (!isSetupNeeded(store)) {
      res.status(403).json({ error: 'Administrator account is already configured.' });
      return;
    }

    const adminId = sanitizeAdminId(req.body?.adminId);
    const displayName =
      typeof req.body?.displayName === 'string' && req.body.displayName.trim()
        ? req.body.displayName.trim().slice(0, 60)
        : 'Super Administrator';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidAdminId(adminId)) {
      res.status(400).json({ error: 'Admin ID must be 3–64 characters (letters, numbers, @, ., _, +, -).' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const now = new Date().toISOString();
    const record: StoredAdmin = {
      id: `adm_${Date.now()}`,
      adminId,
      displayName,
      role: 'superadmin',
      passwordHash: hashPassword(password),
      createdAt: now,
      lastLoginAt: now,
    };
    store.admins.push(record);
    appendLog(store, adminId, 'admin_setup', 'Initial administrator account claimed and secured.');
    saveStore(store);

    const token = signSessionToken({
      adminId: record.adminId,
      displayName: record.displayName,
      role: record.role,
    });
    res.status(201).json({
      token,
      admin: {
        adminId: record.adminId,
        displayName: record.displayName,
        role: record.role,
      },
    });
  });

  // ------------------------------------------------------------------
  // Admin Login (Server-Side Verification Only)
  // ------------------------------------------------------------------
  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait a minute.' });
      return;
    }

    const gateToken = req.body?.gateToken || req.headers['x-gate-token'];
    if (!verifyGateToken(gateToken)) {
      res.status(403).json({ error: 'Access code verification required.', code: 'GATE_REQUIRED' });
      return;
    }

    const adminId = sanitizeAdminId(req.body?.adminId);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!adminId || !password) {
      res.status(400).json({ error: 'Admin ID and password are required.' });
      return;
    }

    const store = loadStore();
    if (isSetupNeeded(store)) {
      res.status(403).json({ error: 'No admin account configured yet. Complete first-run setup.' });
      return;
    }

    // 1. Environment credentials always take precedence when configured
    const envCreds = getEnvAdminCreds();
    if (
      envCreds &&
      safeEqualText(adminId, envCreds.adminId.toLowerCase()) &&
      safeEqualText(password, envCreds.password)
    ) {
      const token = signSessionToken({
        adminId: envCreds.adminId.toLowerCase(),
        displayName: 'Primary Admin',
        role: 'superadmin',
      });
      appendLog(store, envCreds.adminId.toLowerCase(), 'admin_login', 'Signed in via Admin Panel.');
      saveStore(store);
      res.json({
        token,
        admin: {
          adminId: envCreds.adminId.toLowerCase(),
          displayName: 'Primary Admin',
          role: 'superadmin',
        },
      });
      return;
    }

    // 2. Verify against hashed store accounts
    const found = store.admins.find((a) => safeEqualText(a.adminId, adminId));
    if (!found || !verifyPassword(password, found.passwordHash)) {
      res.status(401).json({ error: 'Invalid Admin ID or password.' });
      return;
    }

    found.lastLoginAt = new Date().toISOString();
    appendLog(store, found.adminId, 'admin_login', 'Signed in via Admin Panel.');
    saveStore(store);

    const token = signSessionToken({
      adminId: found.adminId,
      displayName: found.displayName,
      role: found.role,
    });
    res.json({
      token,
      admin: {
        adminId: found.adminId,
        displayName: found.displayName,
        role: found.role,
      },
    });
  });

  // ------------------------------------------------------------------
  // Protected Admin Routes
  // ------------------------------------------------------------------
  app.get('/api/admin/me', requireAdminAuth, (req: AuthedRequest, res) => {
    const s = req.adminSession!;
    res.json({
      admin: {
        adminId: s.adminId,
        displayName: s.displayName,
        role: s.role,
      },
    });
  });

  app.post('/api/admin/logout', requireAdminAuth, (req: AuthedRequest, res) => {
    const s = req.adminSession!;
    revokedTokenIds.add(s.jti);
    const store = loadStore();
    appendLog(store, s.adminId, 'admin_logout', 'Signed out of Admin Panel.');
    saveStore(store);
    res.json({ ok: true });
  });

  app.post('/api/admin/change-password', requireAdminAuth, (req: AuthedRequest, res) => {
    const s = req.adminSession!;
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }

    const store = loadStore();
    const found = store.admins.find((a) => a.adminId === s.adminId);
    if (!found) {
      res.status(400).json({
        error: 'Environment-configured admin password must be changed in Secrets settings.',
      });
      return;
    }

    if (!verifyPassword(currentPassword, found.passwordHash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    found.passwordHash = hashPassword(newPassword);
    appendLog(store, s.adminId, 'password_changed', 'Updated administrator password.');
    saveStore(store);
    res.json({ ok: true });
  });

  app.post('/api/admin/update-credentials', requireAdminAuth, (req: AuthedRequest, res) => {
    const s = req.adminSession!;
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const rawNewId = req.body?.newAdminId;
    const rawNewPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword) {
      res.status(400).json({ error: 'Current password is required.' });
      return;
    }

    const store = loadStore();
    const found = store.admins.find((a) => a.adminId === s.adminId);
    if (!found) {
      res.status(400).json({
        error: 'Environment-configured admin credentials must be changed in Secrets settings.',
      });
      return;
    }

    if (!verifyPassword(currentPassword, found.passwordHash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    const nextAdminId = rawNewId !== undefined ? sanitizeAdminId(rawNewId) : found.adminId;
    const changingId = nextAdminId !== found.adminId;
    const changingPass = rawNewPassword.length > 0;

    if (!changingId && !changingPass) {
      res.status(400).json({ error: 'Enter a new Admin ID or a new password to update.' });
      return;
    }

    if (changingId) {
      if (!isValidAdminId(nextAdminId)) {
        res
          .status(400)
          .json({ error: 'Admin ID must be 3–64 characters (letters, numbers, @, ., _, +, -).' });
        return;
      }
      if (store.admins.some((a) => a.id !== found.id && a.adminId === nextAdminId)) {
        res.status(409).json({ error: 'An admin account with this ID already exists.' });
        return;
      }
    }

    if (changingPass && (rawNewPassword.length < 6 || rawNewPassword.length > 128)) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }

    const prevId = found.adminId;
    if (changingId) {
      found.adminId = nextAdminId;
    }
    if (changingPass) {
      found.passwordHash = hashPassword(rawNewPassword);
    }

    const detail =
      changingId && changingPass
        ? `Updated Admin ID (${prevId} → ${found.adminId}) and password.`
        : changingId
          ? `Updated Admin ID (${prevId} → ${found.adminId}).`
          : 'Updated administrator password.';
    appendLog(store, found.adminId, 'credentials_changed', detail);
    saveStore(store);

    // Revoke previous token and issue a fresh session token for the updated Admin ID
    revokedTokenIds.add(s.jti);
    const token = signSessionToken({
      adminId: found.adminId,
      displayName: found.displayName,
      role: found.role,
    });
    res.json({
      ok: true,
      token,
      admin: {
        adminId: found.adminId,
        displayName: found.displayName,
        role: found.role,
      },
    });
  });

  app.get('/api/admin/accounts', requireAdminAuth, (_req: AuthedRequest, res) => {
    const store = loadStore();
    const list = store.admins.map((a) => ({
      id: a.id,
      adminId: a.adminId,
      displayName: a.displayName,
      role: a.role,
      createdAt: a.createdAt,
      lastLoginAt: a.lastLoginAt || null,
    }));
    res.json({ accounts: list });
  });

  app.post('/api/admin/accounts', requireAdminAuth, (req: AuthedRequest, res) => {
    const s = req.adminSession!;
    const adminId = sanitizeAdminId(req.body?.adminId);
    const displayName =
      typeof req.body?.displayName === 'string' && req.body.displayName.trim()
        ? req.body.displayName.trim().slice(0, 60)
        : adminId;
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const role = req.body?.role === 'superadmin' ? 'superadmin' : 'admin';

    if (!isValidAdminId(adminId)) {
      res.status(400).json({ error: 'Admin ID must be 3–64 characters (letters, numbers, @, ., _, +, -).' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const store = loadStore();
    if (store.admins.some((a) => a.adminId === adminId)) {
      res.status(409).json({ error: 'An admin account with this ID already exists.' });
      return;
    }

    const record: StoredAdmin = {
      id: `adm_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      adminId,
      displayName,
      role,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    store.admins.push(record);
    appendLog(store, s.adminId, 'admin_created', `Added admin account "${adminId}" (${role}).`);
    saveStore(store);

    res.status(201).json({
      account: {
        id: record.id,
        adminId: record.adminId,
        displayName: record.displayName,
        role: record.role,
        createdAt: record.createdAt,
        lastLoginAt: null,
      },
    });
  });

  app.delete('/api/admin/accounts/:id', requireAdminAuth, (req: AuthedRequest, res) => {
    const s = req.adminSession!;
    const targetId = String(req.params.id || '');
    const store = loadStore();
    const target = store.admins.find((a) => a.id === targetId);
    if (!target) {
      res.status(404).json({ error: 'Admin account not found.' });
      return;
    }
    if (target.adminId === s.adminId) {
      res.status(400).json({ error: 'You cannot delete the account currently signed in.' });
      return;
    }
    if (store.admins.length <= 1) {
      res.status(400).json({ error: 'At least one admin account must remain.' });
      return;
    }
    store.admins = store.admins.filter((a) => a.id !== targetId);
    appendLog(store, s.adminId, 'admin_deleted', `Removed admin account "${target.adminId}".`);
    saveStore(store);
    res.json({ ok: true });
  });

  app.get('/api/admin/logs', requireAdminAuth, (_req: AuthedRequest, res) => {
    const store = loadStore();
    res.json({ logs: store.logs });
  });

  app.post('/api/admin/logs', requireAdminAuth, (req: AuthedRequest, res) => {
    const s = req.adminSession!;
    const action = typeof req.body?.action === 'string' ? req.body.action.trim() : '';
    const detail = typeof req.body?.detail === 'string' ? req.body.detail.trim() : '';
    if (!action) {
      res.status(400).json({ error: 'Action name is required.' });
      return;
    }
    const store = loadStore();
    appendLog(store, s.adminId, action, detail || 'Admin panel action performed.');
    saveStore(store);
    res.status(201).json({ ok: true });
  });

  // ------------------------------------------------------------------
  // Frontend Mounting (Vite middleware in dev, dist static in prod)
  // ------------------------------------------------------------------
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API endpoint not found.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`First Pay server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

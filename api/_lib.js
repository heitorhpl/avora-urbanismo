import crypto from 'node:crypto';
import { put, list, get, del } from '@vercel/blob';

export const json = (res, code, obj) => {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
};

const secret = () => process.env.SESSION_SECRET || '';
const SCRYPT = { N: 16384, r: 8, p: 1 };

export const sign = (payload) => {
  const d = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const s = crypto.createHmac('sha256', secret()).update(d).digest('base64url');
  return `${d}.${s}`;
};
export const verify = (token) => {
  if (!token || !secret()) return null;
  const [d, s] = token.split('.');
  if (!d || !s) return null;
  const e = crypto.createHmac('sha256', secret()).update(d).digest('base64url');
  if (e.length !== s.length || !crypto.timingSafeEqual(Buffer.from(e), Buffer.from(s))) return null;
  try {
    const p = JSON.parse(Buffer.from(d, 'base64url').toString());
    return p.exp > Date.now() ? p : null;
  } catch { return null; }
};

export const hashPassword = (pw) => {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(pw, salt, 64, SCRYPT);
  return `scrypt$${salt.toString('hex')}$${h.toString('hex')}`;
};
export const checkPassword = (pw, stored) => {
  try {
    const [alg, salt, h] = String(stored).split('$');
    if (alg !== 'scrypt') return false;
    const c = crypto.scryptSync(String(pw), Buffer.from(salt, 'hex'), 64, SCRYPT);
    const hb = Buffer.from(h, 'hex');
    return hb.length === c.length && crypto.timingSafeEqual(hb, c);
  } catch { return false; }
};

const readCookie = (req, name) => {
  const part = (req.headers.cookie || '').split(/;\s*/).find((x) => x.startsWith(name + '='));
  return part ? decodeURIComponent(part.slice(name.length + 1)) : null;
};
export const session = (req) => verify(readCookie(req, 'avora_s'));
export const setSession = (res, p) => {
  const t = sign({ ...p, exp: Date.now() + 7 * 864e5 });
  res.setHeader('Set-Cookie', `avora_s=${t}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${7 * 86400}`);
};
export const clearSession = (res) =>
  res.setHeader('Set-Cookie', 'avora_s=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0');

export const requireUser = (req, res, role) => {
  const s = session(req);
  if (!s) { json(res, 401, { error: 'Sessão expirada. Entre novamente.' }); return null; }
  if (role === 'master' && s.r !== 'master') { json(res, 403, { error: 'Somente o acesso master pode fazer isso.' }); return null; }
  return s;
};

export const body = async (req) => {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString() || '{}'); } catch { return {}; }
};

export const readText = async (urlOrPath) => {
  const r = await get(urlOrPath, { access: 'public', useCache: false });
  if (!r || !r.stream) return null;
  return await new Response(r.stream).text();
};
export const writeJSON = (path, obj) =>
  put(path, JSON.stringify(obj), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60 });

export const masterEmail = () => (process.env.ADMIN_EMAIL || '').toLowerCase().trim();

/* Users live in a blob whose name carries a random suffix, so its public URL can't be guessed. */
const USERS = 'cms/private/users-';
export const loadUsers = async () => {
  const { blobs } = await list({ prefix: USERS });
  if (!blobs.length) return [];
  const latest = blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt))[0];
  try { return JSON.parse((await readText(latest.url)) || '[]'); } catch { return []; }
};
export const saveUsers = async (users) => {
  const r = await put(USERS + 'list.json', JSON.stringify(users), { access: 'public', addRandomSuffix: true, contentType: 'application/json' });
  const { blobs } = await list({ prefix: USERS });
  const stale = blobs.filter((b) => b.url !== r.url).map((b) => b.url);
  if (stale.length) await del(stale);
};
export { put, list, del };

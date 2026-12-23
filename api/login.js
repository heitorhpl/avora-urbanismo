import { json, body, loadUsers, checkPassword, masterEmail, setSession } from './_lib.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Método não permitido.' });
  const { email = '', password = '' } = await body(req);
  const e = String(email).toLowerCase().trim();
  let ok = false, role = 'editor';
  let users = [];
  try { users = await loadUsers(); } catch {}
  const u = users.find((x) => x.email === e);
  if (u) { ok = checkPassword(password, u.hash); role = u.role; }
  else if (e && e === masterEmail()) { ok = checkPassword(password, process.env.ADMIN_PASSWORD_HASH || ''); role = 'master'; }
  if (!ok) { await new Promise((r) => setTimeout(r, 700)); return json(res, 401, { error: 'E-mail ou senha incorretos.' }); }
  setSession(res, { e, r: role });
  json(res, 200, { email: e, role });
}

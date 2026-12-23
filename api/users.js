import { json, body, requireUser, loadUsers, saveUsers, hashPassword, checkPassword, masterEmail } from './_lib.js';
const valid = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
export default async function handler(req, res) {
  const s = requireUser(req, res); if (!s) return;
  let users = await loadUsers();
  const master = masterEmail();
  if (req.method === 'GET') {
    if (s.r !== 'master') return json(res, 403, { error: 'Somente o acesso master.' });
    const list = users.map(({ email, role }) => ({ email, role }));
    if (!list.find((u) => u.email === master)) list.unshift({ email: master, role: 'master' });
    return json(res, 200, { users: list });
  }
  if (req.method !== 'POST') return json(res, 405, { error: 'Método não permitido.' });
  const b = await body(req);
  const email = String(b.email || '').toLowerCase().trim();
  if (b.action === 'password') {
    const target = email || s.e;
    if (target !== s.e && s.r !== 'master') return json(res, 403, { error: 'Você só pode trocar a sua própria senha.' });
    if (String(b.password || '').length < 8) return json(res, 400, { error: 'A senha precisa ter pelo menos 8 caracteres.' });
    if (target === s.e) {
      const cur = users.find((u) => u.email === s.e);
      const stored = cur ? cur.hash : (s.e === master ? process.env.ADMIN_PASSWORD_HASH : '');
      if (!checkPassword(b.current || '', stored)) return json(res, 400, { error: 'A senha atual não confere.' });
    }
    const role = target === master ? 'master' : (users.find((u) => u.email === target)?.role || 'editor');
    users = users.filter((u) => u.email !== target).concat({ email: target, role, hash: hashPassword(b.password) });
    await saveUsers(users);
    return json(res, 200, { ok: true });
  }
  if (s.r !== 'master') return json(res, 403, { error: 'Somente o acesso master.' });
  if (b.action === 'add') {
    if (!valid(email)) return json(res, 400, { error: 'E-mail inválido.' });
    if (String(b.password || '').length < 8) return json(res, 400, { error: 'A senha precisa ter pelo menos 8 caracteres.' });
    if (email === master || users.find((u) => u.email === email)) return json(res, 400, { error: 'Esse e-mail já tem acesso.' });
    const role = b.role === 'master' ? 'master' : 'editor';
    users.push({ email, role, hash: hashPassword(b.password) });
    await saveUsers(users);
    return json(res, 200, { ok: true });
  }
  if (b.action === 'remove') {
    if (email === master) return json(res, 400, { error: 'O acesso master principal não pode ser removido.' });
    if (email === s.e) return json(res, 400, { error: 'Você não pode remover o seu próprio acesso.' });
    users = users.filter((u) => u.email !== email);
    await saveUsers(users);
    return json(res, 200, { ok: true });
  }
  json(res, 400, { error: 'Ação desconhecida.' });
}

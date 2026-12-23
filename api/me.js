import { json, session } from './_lib.js';
export default function handler(req, res) {
  const s = session(req);
  if (!s) return json(res, 401, { error: 'Não autenticado.' });
  json(res, 200, { email: s.e, role: s.r });
}

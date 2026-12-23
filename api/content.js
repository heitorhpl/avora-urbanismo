import { json, body, requireUser, readText, writeJSON, list, del } from './_lib.js';
const PATH = 'cms/content.json';
const KEEP = 60;
export default async function handler(req, res) {
  if (req.method === 'GET') {
    let t = null;
    try { t = await readText(PATH); } catch {}
    if (!t) return json(res, 404, { error: 'Sem conteúdo publicado ainda.' });
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=5, stale-while-revalidate=30');
    return res.end(t);
  }
  if (req.method === 'PUT') {
    const s = requireUser(req, res); if (!s) return;
    const c = await body(req);
    if (!c || typeof c !== 'object' || !c.text || !c.data || !c.data.projects) return json(res, 400, { error: 'Conteúdo inválido.' });
    c.updatedAt = new Date().toISOString();
    c.updatedBy = s.e;
    await writeJSON(PATH, c);
    const stamp = c.updatedAt.replace(/[:.]/g, '-');
    await writeJSON(`cms/history/${stamp}__${s.e.replace(/[^a-z0-9@._-]/gi, '')}.json`, c);
    try {
      const { blobs } = await list({ prefix: 'cms/history/', limit: 1000 });
      const old = blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt)).slice(KEEP).map((b) => b.url);
      if (old.length) await del(old);
    } catch {}
    return json(res, 200, { ok: true, updatedAt: c.updatedAt });
  }
  json(res, 405, { error: 'Método não permitido.' });
}

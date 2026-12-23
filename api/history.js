import { json, requireUser, readText, list } from './_lib.js';
export default async function handler(req, res) {
  const s = requireUser(req, res); if (!s) return;
  const file = req.query?.file || new URL(req.url, 'http://x').searchParams.get('file');
  if (file) {
    if (!/^cms\/history\/[\w@.\-]+\.json$/.test(file)) return json(res, 400, { error: 'Arquivo inválido.' });
    const t = await readText(file);
    if (!t) return json(res, 404, { error: 'Versão não encontrada.' });
    res.statusCode = 200; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store');
    return res.end(t);
  }
  const { blobs } = await list({ prefix: 'cms/history/', limit: 1000 });
  const items = blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt)).map((b) => ({
    file: b.pathname, at: b.uploadedAt, by: (b.pathname.split('__')[1] || '').replace(/\.json$/, ''), size: b.size,
  }));
  json(res, 200, { items });
}

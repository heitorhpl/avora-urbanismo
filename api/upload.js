import { json, body, requireUser, put } from './_lib.js';
export const config = { api: { bodyParser: { sizeLimit: '4.4mb' } } };
const slug = (s) => String(s || 'imagem').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'imagem';
export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Método não permitido.' });
  const s = requireUser(req, res); if (!s) return;
  const { name, data, thumb, type = 'image/webp' } = await body(req);
  if (!data || !/^image\/(webp|jpeg|png|gif)$/.test(type)) return json(res, 400, { error: 'Envie uma imagem.' });
  const ext = type.split('/')[1].replace('jpeg', 'jpg');
  const base = `cms/img/${slug(name)}`;
  const opts = { access: 'public', addRandomSuffix: true, contentType: type, cacheControlMaxAge: 31536000 };
  const full = await put(`${base}.${ext}`, Buffer.from(data, 'base64'), opts);
  let t = null;
  if (thumb) t = await put(`${base}-t.${ext}`, Buffer.from(thumb, 'base64'), opts);
  json(res, 200, { url: full.url, thumb: t ? t.url : full.url });
}

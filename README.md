# Ávora Urbanismo Avançado — site

Site estático com CMS próprio.

- `index.html`: página. Todo texto fixo tem `data-k`, atributos `data-ka`, imagens `data-ki`.
- `content.json`: conteúdo padrão. O conteúdo publicado pelo painel fica no Vercel Blob (`cms/content.json`) e é servido por `/api/content`.
- `admin/`: painel em `/admin`. Edição visual na prévia, coleções (projetos, aprovações, destaques, serviços, placemaking), textos, SEO, rótulos, histórico e usuários.
- `api/`: funções da Vercel (login, sessão, conteúdo, histórico, upload de imagens, usuários).

Variáveis de ambiente: `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` (scrypt), `SESSION_SECRET`, `BLOB_READ_WRITE_TOKEN`.

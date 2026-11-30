/**
 * Imverica blog, served without a deploy per post.
 *
 *   /blog/  /blog/page/2/  /blog/<slug>/        (and /ru, /ua, /mx)
 *       HTML: the built page shell (astro-site/src/pages/blog-template) with
 *       the post or the post list filled in from Netlify Blobs.
 *   /api/blog?lang=&city=&track=&limit=         JSON list of published posts
 *   /blog-sitemap.xml                           sitemap of published posts
 *   /api/blog?action=publish|unpublish&lang=&slug=&sig=
 *       owner link from the "new post" e-mail: GET shows a confirm button,
 *       POST changes the status (e-mail link scanners only ever GET).
 */
const fs = require('fs');
const path = require('path');
const { connect, listPosts, getPost, setStatus, LANGS, PREFIX, postUrl } = require('./lib/blog-store');
const { esc } = require('./lib/blog-markdown');
const { COPY, DATE_LOCALE } = require('./lib/blog-copy');
const { adminSig, checkSig } = require('./lib/blog-admin');
const CITIES = require('./data/california-cities.json');
const { siteOrigin } = require('./lib/site-origin');

const SITE = 'https://imverica.com';
const PER_PAGE = 12;
const CITY = Object.fromEntries(CITIES.map((c) => [c.slug, c]));
const LANG_BY_PREFIX = { '': 'en', '/ru': 'ru', '/ua': 'uk', '/mx': 'es' };

// ---- page shell -----------------------------------------------------------
const shellCache = {};
async function loadShell(lang) {
  const hit = shellCache[lang];
  if (hit && Date.now() - hit.at < 10 * 60 * 1000) return hit.html;
  const rel = path.join('astro-site', 'dist', 'blog-template', lang, 'index.html');
  const candidates = [
    path.join(process.cwd(), rel),
    path.join(__dirname, rel),
    path.join(__dirname, '..', '..', rel),
    process.env.LAMBDA_TASK_ROOT ? path.join(process.env.LAMBDA_TASK_ROOT, rel) : ''
  ].filter(Boolean);
  let html = '';
  for (const file of candidates) {
    try { html = fs.readFileSync(file, 'utf8'); break; } catch { /* next */ }
  }
  if (!html) {
    const origin = siteOrigin();
    const res = await fetch(`${origin}/blog-template/${lang}/`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`shell ${lang}: ${res.status}`);
    html = await res.text();
  }
  shellCache[lang] = { html, at: Date.now() };
  return html;
}

const jsonLd = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

async function renderPage(lang, { title, description, canonical, body, schema = [], noindex = false }) {
  let html = await loadShell(lang);
  html = html
    .split('__BLOG_TITLE__').join(esc(title))
    .split('__BLOG_DESC__').join(esc(description))
    .split(`${SITE}/blog-path-placeholder/`).join(esc(canonical))
    .replace('__BLOG_BODY__', () => body)
    .replace('<meta name="robots" content="noindex,nofollow">', noindex
      ? '<meta name="robots" content="noindex,follow">'
      : '<meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large">');
  if (schema.length) html = html.replace('</head>', () => schema.map(jsonLd).join('') + '</head>');
  return html;
}

// ---- helpers --------------------------------------------------------------
const fmtDate = (iso, lang) => {
  try { return new Date(iso).toLocaleDateString(DATE_LOCALE[lang], { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Los_Angeles' }); } catch { return ''; }
};
const blogHome = (lang) => `${PREFIX[lang]}/blog/`;
const html = (statusCode, body, maxAge = 300) => ({
  statusCode,
  headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': `public, max-age=60, s-maxage=${maxAge}` },
  body
});

function parseRoute(event) {
  const raw = [event.rawUrl, event.path].filter(Boolean)
    .map((u) => { try { return new URL(u, SITE).pathname; } catch { return ''; } })
    .find((p) => /\/blog(\/|$)|blog-sitemap\.xml$/.test(p)) || '';
  if (/blog-sitemap\.xml$/.test(raw)) return { kind: 'sitemap' };
  const m = raw.match(/^(\/ru|\/ua|\/mx)?\/blog(?:\/(.*))?$/);
  if (!m) return { kind: 'api' };
  const lang = LANG_BY_PREFIX[m[1] || ''];
  const rest = (m[2] || '').replace(/\/+$/, '');
  if (!rest) return { kind: 'list', lang, page: 1 };
  const pg = rest.match(/^page\/(\d{1,3})$/);
  if (pg) return { kind: 'list', lang, page: Math.max(1, Number(pg[1])) };
  return { kind: 'post', lang, slug: rest };
}

// ---- pages ----------------------------------------------------------------
async function listPage(lang, page) {
  const t = COPY[lang];
  const all = await listPosts({ lang, limit: 200 });
  const posts = all.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  if (page > 1 && !posts.length) return notFound(lang);
  const canonical = `${SITE}${blogHome(lang)}${page > 1 ? `page/${page}/` : ''}`;
  const items = posts.map((p) => `<li><a href="${esc(p.url)}">${esc(p.title)}</a>`
    + `<div class="blog-meta">${esc(fmtDate(p.publishedAt, lang))}${p.city ? ` · ${esc(p.city)}` : ''}</div>`
    + `<p>${esc(p.description)}</p></li>`).join('');
  const nav = [
    page > 1 ? `<a href="${blogHome(lang)}${page > 2 ? `page/${page - 1}/` : ''}">${t.newer}</a>` : '',
    all.length > page * PER_PAGE ? `<a href="${blogHome(lang)}page/${page + 1}/">${t.older}</a>` : ''
  ].filter(Boolean).join('');
  const body = `<div class="blog-kicker">${t.kicker}</div><h1>${esc(t.listTitle)}</h1>`
    + `<p class="blog-lead">${esc(t.listLead)}</p>`
    + (items ? `<ul class="blog-list">${items}</ul>` : `<p>${t.empty}</p>`)
    + (nav ? `<div class="blog-pages">${nav}</div>` : '');
  const schema = [{
    '@context': 'https://schema.org', '@type': 'Blog', name: t.listTitle, url: canonical, inLanguage: lang,
    publisher: { '@type': 'Organization', name: 'Imverica Legal Solutions', url: SITE }
  }];
  return html(200, await renderPage(lang, { title: t.listTitle, description: t.listDesc, canonical, body, schema, noindex: !items }));
}

async function postPage(lang, slug) {
  const post = await getPost(lang, slug);
  if (!post || post.status !== 'published') return notFound(lang);
  const t = COPY[lang];
  const canonical = `${SITE}${postUrl(lang, slug)}`;
  const city = post.citySlug && CITY[post.citySlug];
  const related = (await listPosts({ lang, limit: 8 })).filter((p) => p.slug !== slug).slice(0, 4);
  const body = `<div class="blog-kicker"><a href="${blogHome(lang)}">${t.kicker}</a></div>`
    + `<h1>${esc(post.title)}</h1>`
    + `<div class="blog-meta">${t.published} ${esc(fmtDate(post.publishedAt, lang))}${post.city ? ` · ${esc(post.city)}` : ''}</div>`
    + `<article>${post.html}</article>`
    + `<div class="blog-cta"><p>${esc(t.ctaText)}</p><a class="blog-btn" href="${PREFIX[lang]}/#get-started">${t.ctaBtn}</a>`
    + ` &nbsp; <a href="${PREFIX[lang]}/pricing/">${t.pricing}</a>`
    + (city ? ` &nbsp;·&nbsp; <a href="${PREFIX[lang]}/immigration-documents/${city.slug}/">${esc(t.cityPage.replace('{city}', city.name[lang]))}</a>` : '')
    + `</div>`
    + (related.length ? `<div class="blog-related"><h2>${t.allPosts}</h2><ul>${related.map((p) => `<li><a href="${esc(p.url)}">${esc(p.title)}</a></li>`).join('')}</ul></div>` : '')
    + `<p class="blog-notice">${esc(t.notice[post.track] || t.notice.immigration)}</p>`;
  const schema = [{
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.description,
    datePublished: post.publishedAt, dateModified: post.updatedAt || post.publishedAt, inLanguage: lang,
    mainEntityOfPage: canonical, url: canonical, image: `${SITE}/og/og-${lang}.jpg`,
    ...(post.city ? { contentLocation: { '@type': 'City', name: post.city, containedInPlace: { '@type': 'State', name: 'California' } } } : {}),
    author: { '@type': 'Organization', name: 'Imverica Legal Solutions', url: SITE },
    publisher: { '@type': 'Organization', name: 'Imverica Legal Solutions', url: SITE, logo: { '@type': 'ImageObject', url: `${SITE}/apple-touch-icon.png` } }
  }, {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Imverica', item: `${SITE}${PREFIX[lang]}/` },
      { '@type': 'ListItem', position: 2, name: t.kicker, item: `${SITE}${blogHome(lang)}` },
      { '@type': 'ListItem', position: 3, name: post.title, item: canonical }
    ]
  }];
  return html(200, await renderPage(lang, { title: post.title, description: post.description, canonical, body, schema }));
}

async function notFound(lang) {
  const t = COPY[lang];
  const body = `<div class="blog-kicker">${t.kicker}</div><h1>404</h1><p><a href="${blogHome(lang)}">${t.allPosts}</a></p>`;
  return html(404, await renderPage(lang, { title: t.listTitle, description: t.listDesc, canonical: `${SITE}${blogHome(lang)}`, body, noindex: true }), 60);
}

async function sitemap() {
  const posts = await listPosts({ limit: 200 * LANGS.length });
  const urls = LANGS.map((l) => `<url><loc>${SITE}${blogHome(l)}</loc><changefreq>daily</changefreq></url>`)
    .concat(posts.map((p) => `<url><loc>${SITE}${esc(p.url)}</loc><lastmod>${esc(String(p.publishedAt).slice(0, 10))}</lastmod></url>`));
  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=600, s-maxage=3600' },
    body: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>\n`
  };
}

// ---- owner publish / unpublish -------------------------------------------
async function adminAction(event) {
  const q = event.queryStringParameters || {};
  let form = {};
  if (event.httpMethod === 'POST') {
    const raw = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString('utf8') : (event.body || '');
    form = Object.fromEntries(new URLSearchParams(raw));
  }
  const p = { ...q, ...form };
  const action = p.action === 'publish' ? 'publish' : 'unpublish';
  const page = (msg) => ({ statusCode: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }, body: `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Imverica blog</title><body style="font:16px/1.5 system-ui;max-width:560px;margin:48px auto;padding:0 16px">${msg}</body>` });
  if (!LANGS.includes(p.lang) || !/^[a-z0-9-]{3,120}$/.test(p.slug || '') || !checkSig(action, p.lang, p.slug, p.sig)) {
    return { ...page('<p>This link is not valid.</p>'), statusCode: 403 };
  }
  const post = await getPost(p.lang, p.slug);
  if (!post) return { ...page('<p>Post not found.</p>'), statusCode: 404 };
  if (event.httpMethod !== 'POST') {
    return page(`<h1 style="font-size:22px">${action === 'publish' ? 'Publish' : 'Hide'} this post?</h1><p><b>${esc(post.title)}</b><br>${esc(post.lang)} · now: ${esc(post.status)}</p>`
      + `<form method="post"><input type="hidden" name="action" value="${action}"><input type="hidden" name="lang" value="${esc(p.lang)}"><input type="hidden" name="slug" value="${esc(p.slug)}"><input type="hidden" name="sig" value="${esc(p.sig)}">`
      + `<button style="font:inherit;padding:10px 18px;border-radius:999px;border:0;background:#143254;color:#fff">${action === 'publish' ? 'Publish' : 'Hide from the site'}</button></form>`);
  }
  await setStatus(p.lang, p.slug, action === 'publish' ? 'published' : 'hidden');
  return page(`<p>Done: the post is now <b>${action === 'publish' ? 'published' : 'hidden'}</b>.</p><p><a href="${postUrl(p.lang, p.slug)}">${esc(post.title)}</a></p>`);
}

// ---- JSON -----------------------------------------------------------------
async function api(event) {
  const q = event.queryStringParameters || {};
  if (q.action || event.httpMethod === 'POST') return adminAction(event);
  const lang = LANGS.includes(q.lang) ? q.lang : 'en';
  const citySlug = CITY[q.city] ? q.city : undefined;
  const track = q.track === 'lda' || q.track === 'immigration' ? q.track : undefined;
  const posts = (await listPosts({ lang, citySlug, track, limit: Math.min(20, Number(q.limit) || 6) }))
    .map(({ title, description, url, publishedAt, city }) => ({ title, description, url, publishedAt, city }));
  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=60, s-maxage=600' },
    body: JSON.stringify({ posts })
  };
}

exports.handler = async (event) => {
  connect(event);
  try {
    const route = parseRoute(event);
    if (route.kind === 'sitemap') return await sitemap();
    if (route.kind === 'list') return await listPage(route.lang, route.page);
    if (route.kind === 'post') return await postPage(route.lang, route.slug);
    return await api(event);
  } catch (err) {
    console.error('blog:', err && err.message ? err.message : err);
    return { statusCode: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }, body: 'The blog is temporarily unavailable.' };
  }
};

exports._test = { parseRoute, adminSig };

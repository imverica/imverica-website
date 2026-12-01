/**
 * Blog posts in Netlify Blobs (store "imverica-blog"):
 *   post/<lang>/<slug>  full post (markdown + rendered HTML + metadata)
 *   index               newest-first list of post summaries
 * Posts are public content; no client data is ever stored here.
 */
const STORE = 'imverica-blog';
const LANGS = ['en', 'ru', 'uk', 'es'];
const PREFIX = { en: '', ru: '/ru', uk: '/ua', es: '/mx' };

/**
 * Netlify needs each function invocation to hand its Blobs context to the
 * package (connectLambda) before getStore works; without it getStore throws
 * MissingBlobsEnvironmentError. Call once at the start of every handler.
 */
function connect(event) {
  try {
    const blobs = require('@netlify/blobs');
    if (event && typeof blobs.connectLambda === 'function') blobs.connectLambda(event);
  } catch { /* tests or local runs without a Blobs context */ }
}

function store() {
  try { return require('@netlify/blobs').getStore(STORE); } catch { return null; }
}

const postKey = (lang, slug) => `post/${lang}/${slug}`;
const postUrl = (lang, slug) => `${PREFIX[lang] || ''}/blog/${slug}/`;

function summary(post) {
  return {
    slug: post.slug, lang: post.lang, title: post.title, description: post.description,
    city: post.city || '', citySlug: post.citySlug || '', track: post.track, topic: post.topic,
    publishedAt: post.publishedAt, status: post.status, url: postUrl(post.lang, post.slug)
  };
}

async function readIndex(s = store()) {
  if (!s) return [];
  try { return (await s.get('index', { type: 'json' })) || []; } catch { return []; }
}

async function listPosts({ lang, citySlug, track, limit = 20, includeHidden = false } = {}) {
  const all = await readIndex();
  return all
    .filter((p) => includeHidden || p.status === 'published')
    .filter((p) => !lang || p.lang === lang)
    .filter((p) => !citySlug || p.citySlug === citySlug)
    .filter((p) => !track || p.track === track)
    .slice(0, Math.max(1, Math.min(200, Number(limit) || 20)));
}

async function getPost(lang, slug) {
  const s = store();
  if (!s || !LANGS.includes(lang) || !/^[a-z0-9-]{3,120}$/.test(slug)) return null;
  try { return await s.get(postKey(lang, slug), { type: 'json' }); } catch { return null; }
}

async function savePost(post) {
  const s = store();
  if (!s) throw new Error('blog storage unavailable');
  await s.setJSON(postKey(post.lang, post.slug), post);
  const index = (await readIndex(s)).filter((p) => !(p.lang === post.lang && p.slug === post.slug));
  index.unshift(summary(post));
  index.sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)));
  await s.setJSON('index', index.slice(0, 2000));
  return summary(post);
}

async function setStatus(lang, slug, status) {
  const post = await getPost(lang, slug);
  if (!post) return null;
  post.status = status;
  post.statusChangedAt = new Date().toISOString();
  return savePost(post);
}

/** Records a diagnostic note (no secrets) for scripts/blog-storage-check.js. */
async function note(key, data) {
  try {
    const s = store();
    if (s) await s.setJSON(key, { at: new Date().toISOString(), ...data });
  } catch (err) { console.error('blog note failed:', err && err.message); }
}

async function slugExists(lang, slug) { return Boolean(await getPost(lang, slug)); }

module.exports = { connect, note, LANGS, PREFIX, listPosts, getPost, savePost, setStatus, slugExists, postUrl, summary, store };

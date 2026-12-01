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

/**
 * One-time run tickets. Whoever can write to this store (the blog cron, or
 * the "Blog: write a post now" GitHub workflow with the Netlify token) leaves
 * a random ticket; the generator accepts a call that carries it, once, within
 * 15 minutes. Blobs reads are eventually consistent, so the check retries.
 */
async function issueRunTicket(s = store()) {
  const ticket = require('crypto').randomBytes(24).toString('hex');
  await s.setJSON('run-ticket', { ticket, at: Date.now() });
  return ticket;
}

async function useRunTicket(ticket, { tries = 18, waitMs = 5000 } = {}) {
  const s = store();
  if (!s || typeof ticket !== 'string' || !/^[0-9a-f]{48}$/.test(ticket)) return false;
  for (let i = 0; i < tries; i++) {
    const t = await s.get('run-ticket', { type: 'json' }).catch(() => null);
    if (t && t.ticket === ticket) {
      if (Date.now() - Number(t.at) > 15 * 60 * 1000) return false;
      await s.setJSON('run-ticket', { ticket: '', at: 0, usedAt: Date.now() });
      return true;
    }
    if (i < tries - 1) await new Promise((r) => setTimeout(r, waitMs));
  }
  return false;
}

async function slugExists(lang, slug) { return Boolean(await getPost(lang, slug)); }

module.exports = { connect, note, issueRunTicket, useRunTicket, LANGS, PREFIX, listPosts, getPost, savePost, setStatus, slugExists, postUrl, summary, store };

/**
 * Signed owner links for publishing or hiding a blog post. The key is
 * BLOG_ADMIN_SECRET, or, when that is not set, one derived from the
 * Anthropic key the site already has (never sent anywhere).
 */
const crypto = require('crypto');

function key() {
  const base = process.env.BLOG_ADMIN_SECRET || process.env.ANTHROPIC_API_KEY || '';
  return base ? crypto.createHmac('sha256', base).update('imverica-blog-admin-v1').digest() : null;
}

function adminSig(action, lang, slug) {
  const k = key();
  if (!k) return '';
  return crypto.createHmac('sha256', k).update(`${action}|${lang}|${slug}`).digest('base64url').slice(0, 32);
}

function checkSig(action, lang, slug, sig) {
  const want = adminSig(action, lang, slug);
  if (!want || typeof sig !== 'string' || sig.length !== want.length) return false;
  return crypto.timingSafeEqual(Buffer.from(want), Buffer.from(sig));
}

function adminLink(action, lang, slug) {
  const site = process.env.URL || 'https://imverica.com';
  return `${site}/api/blog?action=${action}&lang=${lang}&slug=${encodeURIComponent(slug)}&sig=${adminSig(action, lang, slug)}`;
}

module.exports = { adminSig, checkSig, adminLink };

/**
 * Address for the site's own server-to-server calls (the blog cron starting
 * the generator, the page-shell fallback, images handed to Instagram).
 * imverica.com sits behind Cloudflare, which answers automated requests with
 * a "Just a moment…" challenge, so these calls use the Netlify address,
 * which reaches the same deploy directly. BLOG_ORIGIN overrides it.
 */
function siteOrigin() {
  if (process.env.BLOG_ORIGIN) return process.env.BLOG_ORIGIN.replace(/\/+$/, '');
  return `https://${process.env.SITE_NAME || 'tourmaline-sunshine-788c33'}.netlify.app`;
}

module.exports = { siteOrigin };

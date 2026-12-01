// Prints what the blog generator left in Netlify Blobs (store "imverica-blog"):
// the rotation state, the post index and the last-run record. Read-only.
// Needs NETLIFY_AUTH_TOKEN and NETLIFY_SITE_ID (GitHub Actions secrets).
const { getStore } = require('@netlify/blobs');

(async () => {
  const s = getStore({ name: 'imverica-blog', siteID: process.env.NETLIFY_SITE_ID, token: process.env.NETLIFY_AUTH_TOKEN });
  const { blobs } = await s.list();
  console.log('keys:', blobs.map((b) => b.key).join(', ') || '(none)');
  for (const k of ['state', 'cron-last', 'bg-last', 'bg-refused']) console.log(k + ':', JSON.stringify(await s.get(k, { type: 'json' })));
  // Sanity check: stores other functions are known to write.
  for (const name of ['imverica-signups', 'imverica-analytics', 'imverica-otps', 'imverica-intakes']) {
    try {
      const o = getStore({ name, siteID: process.env.NETLIFY_SITE_ID, token: process.env.NETLIFY_AUTH_TOKEN });
      const r = await o.list();
      console.log(`store ${name}: ${r.blobs.length} keys`);
    } catch (e) { console.log(`store ${name}: error ${e.message}`); }
  }
  // Function logs through the Netlify API (endpoint names probed; read-only).
  const H = { Authorization: `Bearer ${process.env.NETLIFY_AUTH_TOKEN}` };
  const site = process.env.NETLIFY_SITE_ID;
  for (const path of [
    `sites/${site}/functions`,
    `sites/${site}/functions/blog-generate-background/logs`,
    `sites/${site}/functions/blog-cron/logs`
  ]) {
    try {
      const r = await fetch(`https://api.netlify.com/api/v1/${path}`, { headers: H });
      const t = await r.text();
      console.log(`api ${path}: ${r.status} ${t.replace(/\s+/g, ' ').slice(0, 600)}`);
    } catch (e) { console.log(`api ${path}: ${e.message}`); }
  }
  const index = (await s.get('index', { type: 'json' })) || [];
  console.log('index:', index.length, 'posts');
  for (const p of index.slice(0, 10)) console.log(' ', p.status, p.lang, p.url, '|', p.title);
  // Social sharing results of the newest post (error messages only, no tokens).
  if (index[0]) {
    const post = await s.get(`post/${index[0].lang}/${index[0].slug}`, { type: 'json' });
    console.log('social:', JSON.stringify(post && post.social));
  }
})().catch((err) => { console.error('storage check failed:', err.message); process.exit(1); });

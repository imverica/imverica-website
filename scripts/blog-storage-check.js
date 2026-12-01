// Prints what the blog generator left in Netlify Blobs (store "imverica-blog"):
// the rotation state, the post index and the last-run record. Read-only.
// Needs NETLIFY_AUTH_TOKEN and NETLIFY_SITE_ID (GitHub Actions secrets).
const { getStore } = require('@netlify/blobs');

(async () => {
  const s = getStore({ name: 'imverica-blog', siteID: process.env.NETLIFY_SITE_ID, token: process.env.NETLIFY_AUTH_TOKEN });
  const { blobs } = await s.list();
  console.log('keys:', blobs.map((b) => b.key).join(', ') || '(none)');
  for (const k of ['state', 'last-run']) console.log(k + ':', JSON.stringify(await s.get(k, { type: 'json' })));
  const index = (await s.get('index', { type: 'json' })) || [];
  console.log('index:', index.length, 'posts');
  for (const p of index.slice(0, 10)) console.log(' ', p.status, p.lang, p.url, '|', p.title);
})().catch((err) => { console.error('storage check failed:', err.message); process.exit(1); });

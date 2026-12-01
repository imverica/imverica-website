// Starts the blog generator on the live site right now and reports the
// result: leaves a one-time ticket in the blog store (Netlify Blobs, with the
// deploy token), calls blog-generate-background with it, then waits for the
// generator's "bg-last" note and the post index. Needs NETLIFY_AUTH_TOKEN and
// NETLIFY_SITE_ID. Run by the "Blog: write a post now" workflow.
const crypto = require('crypto');
const { getStore } = require('@netlify/blobs');

const ORIGIN = process.env.BLOG_ORIGIN || 'https://tourmaline-sunshine-788c33.netlify.app';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const s = getStore({ name: 'imverica-blog', siteID: process.env.NETLIFY_SITE_ID, token: process.env.NETLIFY_AUTH_TOKEN });
  const before = JSON.stringify(await s.get('bg-last', { type: 'json' }));
  const ticket = crypto.randomBytes(24).toString('hex');
  await s.setJSON('run-ticket', { ticket, at: Date.now() });
  await sleep(5000);
  const res = await fetch(`${ORIGIN}/.netlify/functions/blog-generate-background`, { method: 'POST', headers: { 'x-blog-ticket': ticket } });
  console.log('generator answered', res.status);
  for (let i = 0; i < 70; i++) {
    await sleep(10000);
    const last = await s.get('bg-last', { type: 'json' });
    const refused = await s.get('bg-refused', { type: 'json' });
    const now = JSON.stringify(last);
    if (refused && Date.parse(refused.at) > Date.now() - 15 * 60 * 1000) { console.log('REFUSED', JSON.stringify(refused)); process.exit(1); }
    if (now !== before && last) {
      console.log(`${i * 10 + 10}s`, now);
      if (last.stage !== 'started') {
        const index = (await s.get('index', { type: 'json' })) || [];
        console.log('posts in index:', index.length);
        for (const p of index.slice(0, 5)) console.log(' ', p.status, p.lang, p.url, '|', p.title);
        process.exit(last.ok ? 0 : 1);
      }
    }
  }
  console.log('no result after 11 minutes');
  process.exit(1);
})().catch((err) => { console.error('run failed:', err.message); process.exit(1); });

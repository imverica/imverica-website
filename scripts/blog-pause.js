// Pauses (or resumes) the daily blog without a deploy.
// The generator writes a post only when the next rotation slug is still free,
// and gives up after 40 taken slugs. Pausing writes invisible placeholder
// records ({ status: 'paused' }, not in the index) for the next 45 slugs, so
// every run ends without writing or calling Claude. Resuming deletes them.
// Usage: node scripts/blog-pause.js pause|resume [path-to-blog-topics.js]
// Needs NETLIFY_AUTH_TOKEN and NETLIFY_SITE_ID.
const path = require('path');
const { getStore } = require('@netlify/blobs');

const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

(async () => {
  const mode = process.argv[2];
  const topicsFile = path.resolve(process.argv[3] || path.join(__dirname, '..', 'netlify', 'functions', 'lib', 'blog-topics.js'));
  const s = getStore({ name: 'imverica-blog', siteID: process.env.NETLIFY_SITE_ID, token: process.env.NETLIFY_AUTH_TOKEN });
  if (mode === 'resume') {
    const { blobs } = await s.list({ prefix: 'post/' });
    let removed = 0;
    for (const b of blobs) {
      const p = await s.get(b.key, { type: 'json' });
      if (p && p.status === 'paused') { await s.delete(b.key); removed++; }
    }
    await s.delete('paused');
    console.log(`resumed: removed ${removed} placeholders`);
    return;
  }
  if (mode !== 'pause') throw new Error('usage: pause|resume');
  const { planFor } = require(topicsFile);
  const state = (await s.get('state', { type: 'json' })) || { n: 0 };
  let made = 0;
  for (let n = state.n; n < state.n + 45; n++) {
    const plan = planFor(n);
    const slug = `${plan.topic.id}-${slugify(plan.city.name.en)}`;
    const key = `post/${plan.lang}/${slug}`;
    if (!(await s.get(key, { type: 'json' }))) {
      await s.setJSON(key, { slug, lang: plan.lang, status: 'paused', paused: true });
      made++;
    }
  }
  await s.setJSON('paused', { at: new Date().toISOString(), fromN: state.n });
  console.log(`paused: ${made} placeholders from rotation n=${state.n}`);
})().catch((err) => { console.error('pause failed:', err.message); process.exit(1); });

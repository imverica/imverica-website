// Blog QA: generator rotation, UPL checks, storage, server-rendered pages,
// JSON, sitemap, owner links and social sharing — with Netlify Blobs, Claude,
// Resend and the Meta Graph API all stubbed (no network, no real keys).
// Needs the built page shell: npm --prefix astro-site run build.
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
process.chdir(ROOT);
assert.ok(fs.existsSync('astro-site/dist/blog-template/en/index.html'), 'build the site first (blog shell missing)');

process.env.ANTHROPIC_API_KEY = 'qa-not-a-real-key';
process.env.RESEND_API_KEY = 'qa-not-a-real-key';
process.env.META_PAGE_ID = '111';
process.env.META_PAGE_ACCESS_TOKEN = 'qa-token';
process.env.META_IG_USER_ID = '222';
process.env.BLOG_SOCIAL = 'on'; // sharing is opt-in; tested here, default checked below
delete process.env.BLOG_AUTOPUBLISH;

// ---- in-memory Netlify Blobs
const memory = new Map();
const connected = [];
const blobsPath = require.resolve('@netlify/blobs');
require.cache[blobsPath] = {
  id: blobsPath, filename: blobsPath, loaded: true,
  exports: {
    connectLambda: (event) => { connected.push(event); },
    getStore: () => ({
      async get(k, o) { const v = memory.get(k); if (v == null) return null; return o && o.type === 'json' ? JSON.parse(v) : v; },
      async set(k, v) { memory.set(k, v); },
      async setJSON(k, v) { memory.set(k, JSON.stringify(v)); }
    })
  }
};

// ---- network stubs
const calls = { claude: [], resend: [], graph: [] };
let claudeReplies = [];
global.fetch = async (url, init = {}) => {
  url = String(url);
  if (url.startsWith('https://api.anthropic.com/')) {
    const body = JSON.parse(init.body);
    calls.claude.push(body);
    const text = claudeReplies.shift();
    return { ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text }], stop_reason: 'end_turn' }) };
  }
  if (url.startsWith('https://api.resend.com/')) { calls.resend.push(JSON.parse(init.body)); return { ok: true, status: 200 }; }
  if (url.startsWith('https://graph.facebook.com/') && (!init.method || init.method === 'GET')) {
    // Stored token is a user token: /me is the user, the Page hands out its own token.
    calls.graph.push({ url, params: Object.fromEntries(new URL(url).searchParams) });
    if (/\/me\?/.test(url)) return { ok: true, status: 200, json: async () => ({ id: 'user-1' }) };
    if (/\/111\?/.test(url)) return { ok: true, status: 200, json: async () => ({ access_token: 'page-token-from-graph', id: '111' }) };
    return { ok: true, status: 200, json: async () => ({}) };
  }
  if (url.startsWith('https://graph.facebook.com/')) {
    const params = Object.fromEntries(new URLSearchParams(init.body));
    calls.graph.push({ url, params });
    const id = url.endsWith('/media') ? 'container-1' : url.endsWith('/media_publish') ? 'ig-post-1' : 'fb-post-1';
    return { ok: true, status: 200, json: async () => ({ id }) };
  }
  throw new Error('unexpected network call: ' + url);
};
const realSetTimeout = global.setTimeout;
global.setTimeout = (fn) => realSetTimeout(fn, 0); // skip Instagram processing waits

const F = (p) => path.join(ROOT, 'netlify', 'functions', p);
const { planFor, IMMIGRATION_TOPICS, LDA_TOPICS } = require(F('lib/blog-topics'));
const { checkPost, cleanLinks } = require(F('lib/blog-guard'));
const { markdownToHtml } = require(F('lib/blog-markdown'));
const gen = require(F('lib/blog-generator'));
const blog = require(F('blog'));
const { adminSig } = require(F('lib/blog-admin'));
const CITIES = require(F('data/california-cities.json'));

// A post the guard accepts (Los Angeles, English) — and one it must reject.
const words = (n) => Array.from({ length: n }, (_, i) => ['families', 'usually', 'gather', 'certificates', 'copies', 'and', 'translations', 'before', 'filing'][i % 9]).join(' ');
const GOOD = `TITLE: I-130 family petition paperwork in Los Angeles: what families gather
DESCRIPTION: How the I-130 family petition works for families in Los Angeles, California, and which civil documents petitioners usually collect.
SOCIAL: Families in Los Angeles often ask what goes into an I-130 family petition. Our new guide walks through the documents petitioners usually gather. #LosAngeles #I130 #USCIS #California
---
Residents of Los Angeles, California can prepare the I-130 family petition without leaving home. ${words(120)}

## What the I-130 is
According to [USCIS](https://www.uscis.gov/i-130), the form establishes a family relationship. ${words(150)}

## Documents families in Los Angeles usually gather
- Birth certificates
- Marriage certificates
- [Fake page](https://imverica.com/made-up-page)
- [Some blog](https://example.com/blog)

${words(200)} See the [family petition page](https://imverica.com/i-130-family-petition) and [prices](https://imverica.com/pricing).

Imverica prepares the documents you choose, at your direction, remotely. For legal advice, talk to a licensed attorney.`;
const BAD = GOOD.replace('the form establishes a family relationship.', 'you should file the I-130 right away, and the fee is $675.');

const state0 = () => { try { return JSON.parse(memory.get('state')).n; } catch { return 0; } };

(async () => {
  // ---- rotation
  const plans = Array.from({ length: 600 }, (_, n) => planFor(n));
  const lda = plans.filter((p) => p.track === 'lda');
  const imm = plans.filter((p) => p.track === 'immigration');
  assert.ok(Math.abs(lda.length - 200) <= 1, 'one LDA post in three');
  assert.ok(lda.every((p) => p.city.name.en === 'Sacramento'), 'court-form posts only for Sacramento (no small towns)');
  assert.strictEqual(new Set(imm.map((p) => p.city.slug)).size, CITIES.length, 'immigration posts reach every city');
  assert.strictEqual(new Set(imm.map((p) => p.topic.id)).size, IMMIGRATION_TOPICS.length, 'every immigration topic is used');
  assert.strictEqual(new Set(lda.map((p) => p.topic.id)).size, LDA_TOPICS.length, 'every LDA topic is used');
  for (const l of ['en', 'ru', 'uk', 'es']) assert.strictEqual(plans.filter((p) => p.lang === l).length, 150, `language ${l} gets a quarter`);
  for (let i = 1; i < 60; i++) {
    if (plans[i].track === 'immigration' && plans[i - 1].track === 'immigration') assert.notStrictEqual(plans[i].city.slug, plans[i - 1].city.slug, 'consecutive posts are about different cities');
  }

  // ---- every page a post may link to exists in its language
  for (const t of [...IMMIGRATION_TOPICS, ...LDA_TOPICS]) {
    for (const l of ['en', 'ru', 'uk', 'es']) {
      const p = gen.localPage(l, t.page);
      const prefix = { en: '', ru: '/ru', uk: '/ua', es: '/mx' }[l];
      const file = path.join(ROOT, 'astro-site', 'src', 'pages', `${p}.astro`);
      assert.ok(fs.existsSync(file), `linked page missing: ${p} (${t.id}, ${l}) — add it to EN_ONLY or fix the topic`);
    }
    assert.ok(t.sources.every((u) => /^https:\/\/(?:[a-z-]+\.)*(?:uscis\.gov|courts\.ca\.gov)\//.test(u)), `${t.id}: official sources only`);
  }

  // ---- guard
  const ok = gen.parseReply(GOOD);
  ok.markdown = cleanLinks(ok.markdown, ['/i-130-family-petition', '/pricing']);
  assert.ok(!ok.markdown.includes('made-up-page') && !ok.markdown.includes('example.com'), 'invented and outside links are stripped');
  assert.ok(ok.markdown.includes('(https://imverica.com/pricing)') && ok.markdown.includes('(https://www.uscis.gov/i-130)'), 'allowed links stay');
  assert.deepStrictEqual(checkPost(ok, { cityName: 'Los Angeles' }), [], 'good post passes');
  const bad = gen.parseReply(BAD);
  const probs = checkPost(bad, { cityName: 'Los Angeles' });
  assert.ok(probs.some((p) => /advice/.test(p)) && probs.some((p) => /dollar/.test(p)), 'advice and dollar amounts are caught');
  const sample = (md) => checkPost({ title: 'Los Angeles', description: 'x'.repeat(80), markdown: `## H\n[u](https://www.uscis.gov/x) Los Angeles Los Angeles ${md} ${words(500)}`, social: '' }, { cityName: 'Los Angeles' });
  for (const s of ['вам нужно подать I-130', 'ви маєте право на грін-карту', 'usted debe presentar el I-485', 'el formulario correcto es el I-130', 'we recommend filing', 'un notario puede ayudar', 'our attorneys', 'guaranteed approval', 'call (916) 555-1212', 'visit 1234 Main Street']) {
    assert.ok(sample(s).length > 0, `guard must reject: ${s}`);
  }
  assert.strictEqual(sample('USCIS describes whether applicants qualify on its page.').length, 0, 'neutral wording passes');
  assert.strictEqual(gen.cityStem('Пасадена', 'ru'), 'Пасаден');

  // ---- markdown is safe
  const h = markdownToHtml('## Hi <b>x</b>\n[a](javascript:alert(1)) [b](https://www.uscis.gov/i-130) <img src=x onerror=1>');
  assert.ok(!/<b>|<img|href="javascript/.test(h) && /target="_blank" rel="noopener"/.test(h), 'markdown escapes HTML and drops non-https links');

  // ---- generator: first answer breaks the rules, second passes
  claudeReplies = [BAD, GOOD];
  const r = await gen.generateNext({ now: new Date('2026-12-01T16:17:00Z') });
  assert.ok(r.ok, 'post generated: ' + JSON.stringify(r));
  assert.strictEqual(calls.claude.length, 2, 'one rewrite after failed checks');
  assert.match(calls.claude[1].messages.at(-1).content, /Fix these problems/);
  assert.strictEqual(calls.claude[0].model, 'claude-opus-5-5');
  assert.match(calls.claude[0].messages[0].content, /City: Los Angeles/);
  assert.strictEqual(r.status, 'published');
  assert.strictEqual(r.url, 'https://imverica.com/blog/i-130-documents-los-angeles/');

  // social
  const fb = calls.graph.find((c) => c.url.endsWith('/111/feed'));
  assert.ok(fb && fb.params.link === r.url && fb.params.message.includes(r.url), 'Facebook link post');
  assert.strictEqual(fb.params.access_token, 'page-token-from-graph', 'a stored user token is exchanged for the Page token before posting');
  const igMedia = calls.graph.find((c) => c.url.endsWith('/222/media'));
  assert.ok(igMedia && igMedia.params.image_url === 'https://tourmaline-sunshine-788c33.netlify.app/og/og-en.jpg' && /link in bio/.test(igMedia.params.caption), 'Instagram image + caption');
  assert.ok(calls.graph.some((c) => c.url.endsWith('/222/media_publish') && c.params.creation_id === 'container-1'), 'Instagram publish');

  // owner e-mail
  const mail = calls.resend.at(-1);
  assert.deepStrictEqual([...mail.to].sort(), ['imverica@gmail.com', 'info@imverica.com']);
  assert.match(mail.subject, /new post published/);
  assert.match(mail.text, /Hide it from the site: https:\/\/imverica\.com\/api\/blog\?action=unpublish&lang=en&slug=i-130-documents-los-angeles&sig=/);
  assert.match(mail.text, /Facebook: posted \(fb-post-1\)/);

  // ---- pages
  const get = (p, q = {}, method = 'GET', body) => blog.handler({ path: p, rawUrl: 'https://imverica.com' + p, httpMethod: method, queryStringParameters: q, headers: {}, body });
  const post = await get('/blog/i-130-documents-los-angeles/');
  assert.ok(connected.length > 0, 'blog function hands its Blobs context to the package (connectLambda)');
  assert.strictEqual(post.statusCode, 200);
  assert.ok(!/__BLOG_|blog-path-placeholder/.test(post.body), 'placeholders filled');
  assert.match(post.body, /<title>I-130 family petition paperwork in Los Angeles: what families gather \| Imverica<\/title>/);
  assert.match(post.body, /<link rel="canonical" href="https:\/\/imverica\.com\/blog\/i-130-documents-los-angeles\/">/);
  assert.match(post.body, /content="index,follow/);
  assert.match(post.body, /"@type":"BlogPosting"/);
  assert.match(post.body, /href="\/immigration-documents\/los-angeles\/"/);
  assert.match(post.body, /not a law firm/);
  assert.ok(!/<script>alert/.test(post.body), 'no script from the post');
  assert.match(post.body, /id="intake|openIntakeModal/, 'site wizard is on the page');

  const list = await get('/blog/');
  assert.strictEqual(list.statusCode, 200);
  assert.match(list.body, /href="\/blog\/i-130-documents-los-angeles\/"/);
  const ruList = await get('/ru/blog');
  assert.match(ruList.body, /<html lang="ru/);
  assert.match(ruList.body, /content="noindex,follow"/, 'empty language list is noindex');
  assert.strictEqual((await get('/blog/no-such-post/')).statusCode, 404);
  assert.strictEqual((await get('/blog/page/9/')).statusCode, 404);

  const json = JSON.parse((await get('/api/blog', { lang: 'en', city: 'los-angeles', limit: '5' })).body);
  assert.strictEqual(json.posts.length, 1);
  assert.deepStrictEqual(Object.keys(json.posts[0]).sort(), ['city', 'description', 'publishedAt', 'title', 'url']);
  assert.strictEqual(JSON.parse((await get('/api/blog', { lang: 'en', city: 'fresno' })).body).posts.length, 0);

  const sm = await get('/blog-sitemap.xml');
  assert.match(sm.body, /<loc>https:\/\/imverica\.com\/blog\/i-130-documents-los-angeles\/<\/loc>/);
  assert.match(sm.body, /<loc>https:\/\/imverica\.com\/mx\/blog\/<\/loc>/);

  // ---- owner links
  const slug = 'i-130-documents-los-angeles';
  const sig = adminSig('unpublish', 'en', slug);
  assert.strictEqual((await get('/api/blog', { action: 'unpublish', lang: 'en', slug, sig: 'x'.repeat(32) })).statusCode, 403, 'bad signature refused');
  const confirm = await get('/api/blog', { action: 'unpublish', lang: 'en', slug, sig });
  assert.match(confirm.body, /<form method="post">/, 'GET only asks for confirmation');
  assert.strictEqual((await get(`/blog/${slug}/`)).statusCode, 200, 'GET did not change anything');
  const done = await get('/api/blog', {}, 'POST', new URLSearchParams({ action: 'unpublish', lang: 'en', slug, sig }).toString());
  assert.match(done.body, /hidden/);
  assert.strictEqual((await get(`/blog/${slug}/`)).statusCode, 404, 'hidden post is gone');
  assert.strictEqual(JSON.parse((await get('/api/blog', { lang: 'en' })).body).posts.length, 0);

  // ---- drafts and failures
  process.env.BLOG_AUTOPUBLISH = 'false';
  const before = calls.graph.length;
  const p1 = planFor(1);
  assert.strictEqual(p1.lang, 'ru');
  const ruGood = GOOD.replace(/Los Angeles/g, p1.city.name.ru);
  claudeReplies = [ruGood];
  const d = await gen.generateNext({ now: new Date('2026-12-02T16:17:00Z') });
  assert.strictEqual(d.status, 'draft');
  assert.strictEqual(calls.graph.length, before, 'drafts are not shared');
  assert.match(calls.resend.at(-1).text, /Publish it: .*action=publish/);
  delete process.env.BLOG_AUTOPUBLISH;

  claudeReplies = [BAD, BAD, BAD];
  const f = await gen.generateNext({ now: new Date('2026-12-03T16:17:00Z') });
  assert.strictEqual(f.ok, false);
  assert.match(calls.resend.at(-1).subject, /not published/);
  assert.strictEqual(JSON.parse(memory.get('state')).n, 3, 'rotation moves on after a failure');
  assert.ok(!memory.has(`post/${planFor(2).lang}/${planFor(2).topic.id}`), 'failed post is not stored');

  claudeReplies = [];
  const e = await gen.generateNext({ now: new Date('2026-12-04T16:17:00Z') });
  assert.strictEqual(e.reason, 'model error');
  assert.match(calls.resend.at(-1).subject, /generator error/);

  // ---- background function refuses calls without the key
  const bg = require(F('blog-generate-background'));
  const n = calls.claude.length;
  assert.strictEqual((await bg.handler({ headers: {} })).statusCode, 403);
  assert.strictEqual(calls.claude.length, n, 'no API call without the key');
  const c0 = connected.length;
  await bg.handler({ headers: { 'x-blog-key': adminSig('generate', 'all', 'cron') }, blobs: 'ctx' });
  assert.ok(connected.slice(c0).some((e) => e && e.blobs === 'ctx'), 'background function connects Blobs before writing');
  assert.ok(memory.has('bg-refused') && memory.has('bg-last'), 'background runs leave diagnostic notes');
  assert.ok(!/sk-|qa-not-a-real-key/.test(memory.get('bg-last') + memory.get('bg-refused')), 'notes carry no secrets');

  // one-time ticket: accepted once, refused after use, refused when unknown
  const store = require(F('lib/blog-store'));
  const t1 = await store.issueRunTicket();
  assert.strictEqual(await store.useRunTicket('f'.repeat(48), { tries: 1 }), false, 'unknown ticket refused');
  assert.strictEqual(await store.useRunTicket(t1, { tries: 1 }), true, 'issued ticket accepted');
  assert.strictEqual(await store.useRunTicket(t1, { tries: 1 }), false, 'ticket works once');
  const t2 = await store.issueRunTicket();
  const before2 = calls.claude.length;
  claudeReplies = [GOOD];
  await bg.handler({ headers: { 'x-blog-ticket': t2 }, blobs: 'ctx' });
  assert.ok(calls.claude.length > before2, 'background accepts a call with a valid ticket');
  assert.match(memory.get('bg-last'), /"by":"ticket"/);

  // cron: starts the generator on the Netlify address and notes the answer
  const cron = require(F('blog-cron'));
  const realFetch = global.fetch;
  let cronCall = null;
  global.fetch = async (url, init) => { if (String(url).includes('blog-generate-background')) { cronCall = { url, init }; return { ok: true, status: 202 }; } return realFetch(url, init); };
  await cron.handler({ blobs: 'ctx' });
  assert.strictEqual(cronCall.url, 'https://tourmaline-sunshine-788c33.netlify.app/.netlify/functions/blog-generate-background');
  assert.strictEqual(cronCall.init.headers['x-blog-key'], adminSig('generate', 'all', 'cron'));
  assert.match(cronCall.init.headers['x-blog-ticket'], /^[0-9a-f]{48}$/, 'cron sends a one-time ticket too');
  assert.strictEqual(JSON.parse(memory.get('cron-last')).status, 202);
  const mails = calls.resend.length;
  global.fetch = async (url, init) => { if (String(url).includes('blog-generate-background')) throw new Error('connect refused'); return realFetch(url, init); };
  await cron.handler({ blobs: 'ctx' });
  assert.strictEqual(calls.resend.length, mails + 1, 'owner is e-mailed when the generator cannot be started');
  assert.match(calls.resend.at(-1).subject, /not started/);
  global.fetch = realFetch;

  // ---- social sharing is off unless BLOG_SOCIAL=on
  delete process.env.BLOG_SOCIAL;
  const g0 = calls.graph.length;
  claudeReplies = [GOOD.replace(/Los Angeles/g, planFor(state0()).city.name[planFor(state0()).lang])];
  const quiet = await gen.generateNext({ now: new Date('2026-12-05T20:00:00Z') });
  assert.strictEqual(calls.graph.length, g0, 'no Facebook/Instagram calls without BLOG_SOCIAL=on');
  if (quiet.ok) assert.strictEqual(quiet.social, null);
  process.env.BLOG_SOCIAL = 'on';

  // ---- routes
  const { parseRoute } = blog._test;
  assert.deepStrictEqual(parseRoute({ path: '/ua/blog/page/2/' }), { kind: 'list', lang: 'uk', page: 2 });
  assert.deepStrictEqual(parseRoute({ path: '/mx/blog/x-y' }), { kind: 'post', lang: 'es', slug: 'x-y' });
  assert.deepStrictEqual(parseRoute({ path: '/.netlify/functions/blog', rawUrl: 'https://imverica.com/ru/blog/' }), { kind: 'list', lang: 'ru', page: 1 });
  assert.strictEqual(parseRoute({ path: '/api/blog' }).kind, 'api');

  console.log('blog QA passed: rotation (LDA only in Sacramento County), UPL checks + rewrite, safe markdown, pages, JSON, sitemap, owner links, drafts, Facebook/Instagram sharing');
})().catch((err) => { console.error('blog QA failed:', err.stack || err.message); process.exit(1); });

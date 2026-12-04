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
    const reply = claudeReplies.shift();
    // A reply is the answer text plus the pages "found" by web search.
    const text = reply && typeof reply === 'object' ? reply.text : reply;
    const urls = reply && typeof reply === 'object' ? reply.urls : [];
    const content = [
      { type: 'server_tool_use', id: 'srv_1', name: 'web_search', input: { query: 'immigration story' } },
      { type: 'web_search_tool_result', tool_use_id: 'srv_1', content: (urls || []).map((u) => ({ type: 'web_search_result', url: u, title: 'Source' })) },
      { type: 'text', text }
    ];
    return { ok: true, status: 200, json: async () => ({ content, stop_reason: 'end_turn' }) };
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
const GOOD_TEXT = `TITLE: How families reunite: the I-130 family petition story
DESCRIPTION: How the I-130 family petition works for families in Los Angeles, California, and which civil documents petitioners usually collect.
SOCIAL: Families in Los Angeles often ask what goes into an I-130 family petition. Our new guide walks through the documents petitioners usually gather. #LosAngeles #I130 #USCIS #California
---
Residents of Los Angeles, California can prepare the I-130 family petition without leaving home. ${words(120)}

## What the I-130 is
According to [USCIS](https://www.uscis.gov/i-130) and [AP News](https://apnews.com/article/family-reunion), the form establishes a family relationship. ${words(150)}

## Documents families in Los Angeles usually gather
- Birth certificates
- Marriage certificates
- [Fake page](https://imverica.com/made-up-page)
- [Some blog](https://example.com/blog)

${words(200)} See the [family petition page](https://imverica.com/i-130-family-petition) and [prices](https://imverica.com/pricing).

Imverica prepares the documents you choose, at your direction, remotely. For legal advice, talk to a licensed attorney.`;
const story = (text, urls) => ({ text, urls });
const URLS_A = ['https://www.uscis.gov/i-130', 'https://apnews.com/article/family-reunion'];
const URLS_B = ['https://www.uscis.gov/family', 'https://www.nbcnews.com/news/reunited'];
const GOOD = story(GOOD_TEXT, URLS_A);
const BAD = story(GOOD_TEXT.replace('the form establishes a family relationship.', 'you should file the I-130 right away, and the fee is $675.'), URLS_A);
const SLUG = 'how-families-reunite-the-i-130-family-petition-story';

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
  const ok = gen.parseReply(GOOD.text);
  ok.markdown = cleanLinks(ok.markdown, ['/i-130-family-petition', '/pricing']);
  assert.ok(!ok.markdown.includes('made-up-page') && !ok.markdown.includes('example.com'), 'invented and outside links are stripped');
  assert.ok(ok.markdown.includes('(https://imverica.com/pricing)') && ok.markdown.includes('(https://www.uscis.gov/i-130)'), 'allowed links stay');
  assert.deepStrictEqual(checkPost(ok, { cityName: '' }), [], 'good post passes');
  const bad = gen.parseReply(BAD.text);
  const probs = checkPost(bad, { cityName: 'Los Angeles' });
  assert.ok(probs.some((p) => /advice/.test(p)) && probs.some((p) => /dollar/.test(p)), 'advice and dollar amounts are caught');
  const sample = (md) => checkPost({ title: 'Los Angeles', description: 'x'.repeat(80), markdown: `## H\n[u](https://www.uscis.gov/x) Los Angeles Los Angeles ${md} ${words(500)}`, social: '' }, { cityName: 'Los Angeles' });
  for (const s of ['вам нужно подать I-130', 'ви маєте право на грін-карту', 'usted debe presentar el I-485', 'el formulario correcto es el I-130', 'we recommend filing', 'un notario puede ayudar', 'our attorneys', 'guaranteed approval', 'call (916) 555-1212', 'visit 1234 Main Street']) {
    assert.ok(sample(s).length > 0, `guard must reject: ${s}`);
  }
  assert.strictEqual(sample('USCIS describes whether applicants qualify on its page.').length, 0, 'neutral wording passes');
  assert.strictEqual(gen.cityStem('Пасадена', 'ru'), 'Пасаден');

  // ---- story checks: only links the search returned, two sources, no off-limits topics
  const st = require(F('lib/blog-stories'));
  const found = st.foundUrls([{ type: 'web_search_tool_result', content: [{ url: 'https://apnews.com/a/' }, { url: 'https://www.uscis.gov/b' }] }, { type: 'text', text: 'x', citations: [{ url: 'https://pbs.org/c#x' }] }]);
  assert.deepStrictEqual([...found].sort(), ['https://apnews.com/a', 'https://pbs.org/c', 'https://www.uscis.gov/b']);
  assert.strictEqual(st.keepFoundLinks('[a](https://apnews.com/a) [b](https://made.up/x)', found), '[a](https://apnews.com/a) b', 'invented links are stripped');
  const sp = (title, md) => st.checkStory({ title, description: 'd'.repeat(130), social: 's', markdown: `## H\n${md} ${words(500)}` });
  assert.ok(sp('A centenarian becomes a citizen', '[a](https://apnews.com/a)').some((p) => /two links/.test(p)), 'one source is not enough');
  assert.strictEqual(sp('A centenarian becomes a citizen', '[a](https://apnews.com/a) [b](https://www.uscis.gov/b)').length, 0, 'two found sources pass');
  for (const t of ['Man arrested at border', 'ICE raid in Texas', 'Trump signs order', 'Judge blocks policy', 'Депортация семьи']) {
    assert.ok(sp(t, '[a](https://apnews.com/a) [b](https://www.uscis.gov/b)').some((p) => /off limits/.test(p)), `off-limits topic rejected: ${t}`);
  }
  assert.deepStrictEqual(st.storyPlan(0).lang, 'en');
  assert.strictEqual(new Set(Array.from({ length: 16 }, (_, n) => st.storyPlan(n).lang)).size, 4, 'all four languages rotate');
  const sps = Array.from({ length: 64 }, (_, n) => st.storyPlan(n));
  assert.deepStrictEqual(sps.slice(0, 8).map((p) => p.track), ['story', 'story', 'story', 'story', 'lda', 'lda', 'lda', 'lda'], 'four immigration days, then four court days');
  for (const tr of ['story', 'lda']) for (const l of ['en', 'ru', 'es', 'uk']) assert.ok(sps.some((p) => p.track === tr && p.lang === l), `${tr} posts in ${l}`);
  assert.strictEqual(new Set(sps.filter((p) => p.track === 'lda').map((p) => p.angle.id)).size, st.COURT_ANGLES.length, 'every court angle is used');
  assert.strictEqual(new Set(sps.filter((p) => p.track === 'story').map((p) => p.angle.id)).size, st.ANGLES.length, 'every immigration angle is used');
  const cp = (title) => st.checkStory({ title, description: 'd'.repeat(130), social: 's', markdown: `## H\n[a](https://apnews.com/a) [b](https://www.uscis.gov/b) ${words(500)}` }, { track: 'lda' });
  assert.strictEqual(cp('Driver wins red-light camera ticket in court').length, 0, 'court wins are allowed on the court track');
  assert.ok(cp('Man sentenced to prison').some((p) => /off limits/.test(p)), 'criminal cases stay off limits on the court track');
  assert.ok(st.COURT_SYSTEM.includes('Legal Document Assistant') && !st.COURT_SYSTEM.includes('immigration documents they choose'), 'court posts end with the LDA statement');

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
  assert.match(calls.claude[0].messages[0].content, /Find: /);
  assert.deepStrictEqual(calls.claude[0].tools.map((t) => t.type), ['web_search_20260209', 'web_fetch_20260209'], 'the story is found with web search');
  assert.strictEqual(r.status, 'published');
  assert.strictEqual(r.url, `https://imverica.com/blog/${SLUG}/`);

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
  assert.ok(mail.text.includes(`Hide it from the site: https://imverica.com/api/blog?action=unpublish&lang=en&slug=${SLUG}&sig=`));
  assert.match(mail.text, /Facebook: posted \(fb-post-1\)/);

  // ---- pages
  const get = (p, q = {}, method = 'GET', body) => blog.handler({ path: p, rawUrl: 'https://imverica.com' + p, httpMethod: method, queryStringParameters: q, headers: {}, body });
  const post = await get(`/blog/${SLUG}/`);
  assert.ok(connected.length > 0, 'blog function hands its Blobs context to the package (connectLambda)');
  assert.strictEqual(post.statusCode, 200);
  assert.ok(!/__BLOG_|blog-path-placeholder/.test(post.body), 'placeholders filled');
  assert.ok(post.body.includes('<title>How families reunite: the I-130 family petition story | Imverica</title>'));
  assert.ok(post.body.includes(`<link rel="canonical" href="https://imverica.com/blog/${SLUG}/">`));
  assert.match(post.body, /content="index,follow/);
  assert.match(post.body, /"@type":"BlogPosting"/);
  assert.ok(post.body.includes('href="https://apnews.com/article/family-reunion"'), 'found sources are linked');
  assert.ok(!post.body.includes('example.com'), 'links the search did not return are stripped');
  assert.match(post.body, /not a law firm/);
  assert.ok(!/<script>alert/.test(post.body), 'no script from the post');
  assert.match(post.body, /id="intake|openIntakeModal/, 'site wizard is on the page');

  const list = await get('/blog/');
  assert.strictEqual(list.statusCode, 200);
  assert.ok(list.body.includes(`href="/blog/${SLUG}/"`));
  const ruList = await get('/ru/blog');
  assert.match(ruList.body, /<html lang="ru/);
  assert.match(ruList.body, /content="noindex,follow"/, 'empty language list is noindex');
  assert.strictEqual((await get('/blog/no-such-post/')).statusCode, 404);
  assert.strictEqual((await get('/blog/page/9/')).statusCode, 404);

  const json = JSON.parse((await get('/api/blog', { lang: 'en', limit: '5' })).body);
  assert.strictEqual(json.posts.length, 1);
  assert.deepStrictEqual(Object.keys(json.posts[0]).sort(), ['city', 'description', 'publishedAt', 'title', 'url']);
  assert.strictEqual(JSON.parse((await get('/api/blog', { lang: 'en', city: 'fresno' })).body).posts.length, 0);

  const sm = await get('/blog-sitemap.xml');
  assert.ok(sm.body.includes(`<loc>https://imverica.com/blog/${SLUG}/</loc>`));
  assert.match(sm.body, /<loc>https:\/\/imverica\.com\/mx\/blog\/<\/loc>/);

  // ---- owner links
  const slug = SLUG;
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
  const used = story(GOOD_TEXT.replace('How families reunite', 'Reunited after twenty years'), URLS_A);
  const fresh = story(GOOD_TEXT.replace('How families reunite', 'Reunited after twenty years').replace(/apnews\.com\/article\/family-reunion/g, 'www.nbcnews.com/news/reunited').replace('uscis.gov/i-130)', 'uscis.gov/family)'), URLS_B);
  claudeReplies = [used, fresh];
  const d = await gen.generateNext({ now: new Date('2026-12-02T16:17:00Z') });
  assert.strictEqual(d.status, 'draft', JSON.stringify(d));
  assert.match(calls.claude.at(-1).messages.at(-1).content, /already published/, 'a story whose sources were used before is sent back');
  assert.strictEqual(calls.graph.length, before, 'drafts are not shared');
  assert.match(calls.resend.at(-1).text, /Publish it: .*action=publish/);
  delete process.env.BLOG_AUTOPUBLISH;

  claudeReplies = [BAD, BAD, BAD];
  const f = await gen.generateNext({ now: new Date('2026-12-03T16:17:00Z') });
  assert.strictEqual(f.ok, false);
  assert.match(calls.resend.at(-1).subject, /not published/);
  assert.strictEqual(JSON.parse(memory.get('state')).n, 3, 'rotation moves on after a failure');
  assert.strictEqual(JSON.parse(memory.get('index')).length, 2, 'failed post is not stored');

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
  claudeReplies = [story(GOOD_TEXT.replace('How families reunite', 'A quiet story').replace(/apnews\.com\/article\/family-reunion/g, 'www.pbs.org/newshour/quiet').replace('uscis.gov/i-130)', 'uscis.gov/quiet)'), ['https://www.uscis.gov/quiet', 'https://www.pbs.org/newshour/quiet'])];
  const quiet = await gen.generateNext({ now: new Date('2026-12-05T20:00:00Z') });
  assert.strictEqual(calls.graph.length, g0, 'no Facebook/Instagram calls without BLOG_SOCIAL=on');
  if (quiet.ok) assert.strictEqual(quiet.social, null);
  process.env.BLOG_SOCIAL = 'on';

  // ---- pause: a "paused" record stops the run before any Claude call
  memory.set('paused', JSON.stringify({ at: 'now' }));
  const c0p = calls.claude.length;
  const pz = await gen.generateNext({ now: new Date('2026-12-06T16:17:00Z') });
  assert.strictEqual(pz.reason, 'paused');
  assert.strictEqual(calls.claude.length, c0p, 'no Claude call while paused');
  memory.delete('paused');

  // ---- routes
  const { parseRoute } = blog._test;
  assert.deepStrictEqual(parseRoute({ path: '/ua/blog/page/2/' }), { kind: 'list', lang: 'uk', page: 2 });
  assert.deepStrictEqual(parseRoute({ path: '/mx/blog/x-y' }), { kind: 'post', lang: 'es', slug: 'x-y' });
  assert.deepStrictEqual(parseRoute({ path: '/.netlify/functions/blog', rawUrl: 'https://imverica.com/ru/blog/' }), { kind: 'list', lang: 'ru', page: 1 });
  assert.strictEqual(parseRoute({ path: '/api/blog' }).kind, 'api');

  console.log('blog QA passed: rotation (LDA only in Sacramento County), UPL checks + rewrite, safe markdown, pages, JSON, sitemap, owner links, drafts, Facebook/Instagram sharing');
})().catch((err) => { console.error('blog QA failed:', err.stack || err.message); process.exit(1); });

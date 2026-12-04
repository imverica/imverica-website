/**
 * Writes the next blog post: a real immigration story or fact from across
 * the U.S. (lib/blog-stories.js), found by Claude with web search, checked
 * (lib/blog-guard.js + checkStory), stored, and e-mailed to both owner
 * inboxes with a link to hide it (or to publish it, when auto-publish is off).
 * The older form-guide rotation (lib/blog-topics.js, writePost) is kept for
 * reference but no longer runs. A "paused" record in the store stops runs.
 *
 * Env:
 *   ANTHROPIC_API_KEY      required
 *   BLOG_AUTOPUBLISH       "false" keeps new posts as drafts until the owner
 *                          publishes them from the e-mail (default: publish)
 *   BLOG_SOCIAL            "on" also shares each published post to Facebook
 *                          and Instagram (default: off, website only)
 */
const { planFor } = require('./blog-topics');
const { checkPost, cleanLinks } = require('./blog-guard');
const { markdownToHtml } = require('./blog-markdown');
const { savePost, slugExists, store, postUrl, PREFIX } = require('./blog-store');
const { adminLink } = require('./blog-admin');
const { notifyOwners } = require('./owner-notify');
const { shareEverywhere } = require('./meta-post');
const CITIES = require('../data/california-cities.json');
const { siteOrigin } = require('./site-origin');
const stories = require('./blog-stories');

const SITE = 'https://imverica.com';
const CITY_PAGES = new Set(CITIES.map((c) => c.slug));
// Site pages that exist only in English (no /ru, /ua, /mx version).
const EN_ONLY = new Set(['/california-name-change']);
const LANG_NAME = { en: 'English', ru: 'Russian', uk: 'Ukrainian', es: 'Spanish (as used in California and Mexico)' };

const localPage = (lang, page) => (EN_ONLY.has(page) ? page : `${PREFIX[lang]}${page}`);
const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
// "Пасадена" → "Пасаден", so "в Пасадене" still counts as naming the city.
const cityStem = (name, lang) => (lang === 'ru' || lang === 'uk' ? name.replace(/[аяеоиіуы]$/i, '') : name);

const SYSTEM = `You write blog posts for Imverica Legal Solutions, a California document preparation company. Its founder is a registered California immigration consultant (Bus. & Prof. Code §§22440-22448) and a registered Legal Document Assistant (Bus. & Prof. Code §§6400-6415). Imverica is not a law firm, gives no legal advice, and prepares documents only at the client's direction: the client chooses the form.

Write a helpful, plain-language, accurate article for people in a specific California city. Rules — a post that breaks any of them is rejected:
- Explain what a form or process is, what it is used for according to the official source, what documents people usually gather, and the general steps the agency describes. Write about "applicants", "petitioners", "families", "people" — never tell the reader what they should file, whether they qualify, or which form is right for them. No "you should / you need to / you must / we recommend", in any language.
- No fee amounts, dollar figures, processing times, or deadlines that are not stated in the official sources given. For fees, say they change and point to the official fee page or the official form page.
- Do not invent facts about local offices, addresses, phone numbers, statistics or success rates. Do not mention any Imverica street address.
- Never use the words "notario", "notary", or claim Imverica is a law firm or has lawyers. No guarantees of results.
- If the topic touches immigration court (EOIR) or deportation, say only that people in court proceedings work with a licensed attorney; do not name court forms.
- Include at least two Markdown links to the official sources provided, and at most three links to the Imverica pages provided. No other links.
- Name the city naturally in the title and at least two more times in the text, together with California and, where natural, the county. Make the opening specific to the city (for example that residents of the city can prepare and file these forms without leaving home), without inventing local facts.
- End with a short paragraph saying that Imverica prepares the documents the reader chooses, at their direction, remotely, and that for legal advice they should talk to a licensed attorney.
- 650–1000 words. Markdown only: ## and ### headings, paragraphs, bullet or numbered lists, **bold**, [links](https://...). No HTML, no tables, no images, no H1.

Answer in exactly this format and nothing else:
TITLE: <60–95 characters, includes the city>
DESCRIPTION: <120–170 characters, includes the city>
SOCIAL: <2–3 sentences for Facebook/Instagram, then 4–6 hashtags including the city and the form; no links, no emoji walls>
---
<article in Markdown>`;

function userPrompt(plan, links) {
  const { lang, track, topic, city } = plan;
  const cityName = city.name[lang];
  return [
    `Language: ${LANG_NAME[lang]}. Write everything (title, description, social text, article) in this language; keep form numbers like ${topic.form} as they are.`,
    `City: ${cityName} (${city.name.en}), California${city.county ? `, ${city.county} County` : track === 'lda' ? ', Sacramento County' : ''}.`,
    `Track: ${track === 'lda' ? 'California court forms (Legal Document Assistant work)' : 'USCIS immigration forms (immigration consultant work)'}.`,
    `Topic: ${topic.angle}.`,
    `Official sources to cite: ${topic.sources.join(' , ')}`,
    `Imverica pages you may link to: ${links.map((l) => `${SITE}${l}`).join(' , ')}`,
    'Use Markdown links exactly with these URLs.'
  ].join('\n');
}

function parseReply(text) {
  const m = String(text || '').match(/TITLE:\s*(.+)\n+DESCRIPTION:\s*(.+)\n+SOCIAL:\s*([\s\S]+?)\n-{3,}\s*\n([\s\S]+)$/);
  if (!m) return null;
  return { title: m[1].trim().replace(/^["«]|["»]$/g, ''), description: m[2].trim(), social: m[3].trim(), markdown: m[4].trim() };
}

const MODELS = [
  { model: 'claude-opus-5-5', extra: { thinking: { type: 'adaptive' }, output_config: { effort: 'medium' } } },
  { model: 'claude-sonnet-5-5', extra: { thinking: { type: 'adaptive' }, output_config: { effort: 'medium' } } }
];

async function callClaude(messages) {
  let lastErr;
  for (const m of MODELS) {
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: m.model, max_tokens: 16000, ...m.extra, system: SYSTEM, messages }),
        signal: AbortSignal.timeout(6 * 60 * 1000)
      });
      if (!res.ok) throw new Error(`${m.model} HTTP ${res.status} ${(await res.text().catch(() => '')).slice(0, 200)}`);
      const data = await res.json();
      const text = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
      if (!text) throw new Error(`${m.model} empty reply (${data.stop_reason || ''})`);
      return { text, model: m.model };
    } catch (err) { lastErr = err; console.error('blog-generator:', err.message); }
  }
  throw lastErr || new Error('no model answered');
}

/** Writes and checks one post for a plan; returns { post } or { problems }. */
async function writePost(plan) {
  const { lang, track, topic, city } = plan;
  const cityName = city.name[lang];
  const links = [localPage(lang, topic.page), `${PREFIX[lang]}/pricing`];
  if (track === 'immigration' && CITY_PAGES.has(city.slug)) links.push(`${PREFIX[lang]}/immigration-documents/${city.slug}`);
  const messages = [{ role: 'user', content: userPrompt(plan, links) }];
  let problems = [];
  let parsed = null;
  let model = '';
  for (let attempt = 0; attempt < 3; attempt++) {
    const reply = await callClaude(messages);
    model = reply.model;
    parsed = parseReply(reply.text);
    if (!parsed) problems = ['the answer is not in the required TITLE / DESCRIPTION / SOCIAL / --- format'];
    else {
      parsed.markdown = cleanLinks(parsed.markdown, links);
      problems = checkPost(parsed, { cityName: cityStem(cityName, lang) });
    }
    if (!problems.length) break;
    messages.push({ role: 'assistant', content: reply.text });
    messages.push({ role: 'user', content: `Please rewrite the whole answer in the same format. Fix these problems:\n- ${problems.join('\n- ')}` });
  }
  if (problems.length) return { problems };
  return {
    post: {
      ...parsed,
      html: markdownToHtml(parsed.markdown),
      lang, track, topic: topic.id, form: topic.form,
      city: cityName, citySlug: track === 'immigration' && CITY_PAGES.has(city.slug) ? city.slug : '',
      model
    }
  };
}

const SEARCH_TOOLS = [
  { type: 'web_search_20260209', name: 'web_search', max_uses: 6 },
  { type: 'web_fetch_20260209', name: 'web_fetch', max_uses: 4 }
];

/**
 * One Claude answer with web search. Resumes pause_turn (the server-side
 * tool loop hit its step limit) a few times. Returns the full content of
 * the final assistant turn, its text, and every URL the tools returned.
 */
async function callClaudeWithSearch(messages, system = stories.SYSTEM) {
  let lastErr;
  for (const model of ['claude-opus-5-5', 'claude-sonnet-5-5']) {
    try {
      const convo = [...messages];
      let content = [];
      for (let step = 0; step < 4; step++) {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
          body: JSON.stringify({ model, max_tokens: 16000, thinking: { type: 'adaptive' }, output_config: { effort: 'medium' }, system, tools: SEARCH_TOOLS, messages: convo }),
          signal: AbortSignal.timeout(7 * 60 * 1000)
        });
        if (!res.ok) throw new Error(`${model} HTTP ${res.status} ${(await res.text().catch(() => '')).slice(0, 200)}`);
        const data = await res.json();
        content = content.concat(data.content || []);
        if (data.stop_reason === 'refusal') throw new Error(`${model} declined`);
        if (data.stop_reason !== 'pause_turn') break;
        convo.push({ role: 'assistant', content: data.content || [] });
      }
      const text = content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
      if (!text) throw new Error(`${model} empty reply`);
      return { content, text, found: stories.foundUrls(content), model };
    } catch (err) { lastErr = err; console.error('blog-generator:', err.message); }
  }
  throw lastErr || new Error('no model answered');
}

/** Finds, writes and checks one story; returns { post } or { problems }. */
async function writeStory(plan, history, today) {
  const usedUrls = new Set(history.flatMap((h) => h.urls || []));
  const messages = [{ role: 'user', content: stories.userPrompt(plan, history.slice(0, 25), today) }];
  let problems = [];
  let parsed = null;
  let model = '';
  for (let attempt = 0; attempt < 3; attempt++) {
    const reply = await callClaudeWithSearch(messages, stories.systemFor(plan.track));
    model = reply.model;
    parsed = parseReply(reply.text);
    if (!parsed) problems = ['the answer is not in the required TITLE / DESCRIPTION / SOCIAL / --- format'];
    else {
      parsed.markdown = stories.keepFoundLinks(parsed.markdown, reply.found);
      problems = stories.checkStory(parsed, { usedUrls, track: plan.track });
    }
    if (!problems.length) break;
    messages.push({ role: 'assistant', content: reply.content });
    messages.push({ role: 'user', content: `Please rewrite the whole answer in the same format. Fix these problems:\n- ${problems.join('\n- ')}` });
  }
  if (problems.length) return { problems };
  return {
    post: {
      ...parsed,
      html: markdownToHtml(parsed.markdown),
      lang: plan.lang, track: plan.track, topic: plan.angle.id, form: '',
      city: '', citySlug: '',
      sources: stories.sourceLinks(parsed.markdown),
      model
    }
  };
}

async function storySlug(lang, title, now) {
  const base = slugify(title).split('-').slice(0, 9).join('-').slice(0, 80) || `story-${now.toISOString().slice(0, 10)}`;
  for (const slug of [base, `${base}-${now.toISOString().slice(0, 10)}`, `${base}-${now.getTime()}`]) {
    if (slug.length >= 3 && !(await slugExists(lang, slug))) return slug;
  }
  return `story-${now.getTime()}`;
}

async function nextPlan(s) {
  const state = (await s.get('state', { type: 'json' }).catch(() => null)) || { n: 0 };
  for (let n = state.n; n < state.n + 40; n++) {
    const plan = planFor(n);
    const slug = `${plan.topic.id}-${slugify(plan.city.name.en)}`;
    if (!(await slugExists(plan.lang, slug))) return { plan: { ...plan, slug }, state };
  }
  return { plan: null, state };
}

/** Generates, stores, shares and reports one post. */
async function generateNext({ now = new Date() } = {}) {
  // Problems that stop the run before a post is written still reach the
  // owner, so a silent day without a post never goes unnoticed.
  if (!process.env.ANTHROPIC_API_KEY) {
    await notifyOwners({ subject: 'Blog: no post today (Claude API key missing)', text: 'ANTHROPIC_API_KEY is not set for Netlify functions, so the blog could not write today\'s post.' });
    return { ok: false, reason: 'ANTHROPIC_API_KEY is not set' };
  }
  const s = store();
  if (!s) {
    await notifyOwners({ subject: 'Blog: no post today (storage unavailable)', text: 'The blog could not open its storage (Netlify Blobs), so nothing was written today. Nothing was published or charged.' });
    return { ok: false, reason: 'blog storage unavailable' };
  }
  if (await s.get('paused', { type: 'json' }).catch(() => null)) return { ok: false, reason: 'paused' };
  const state = (await s.get('state', { type: 'json' }).catch(() => null)) || { n: 0 };
  const plan = stories.storyPlan(state.n);
  await s.setJSON('state', { n: plan.n + 1, lastRun: now.toISOString() });
  const history = (await s.get('story-history', { type: 'json' }).catch(() => null)) || [];
  const where = `${plan.lang} · ${plan.track} · ${plan.angle.id}`;

  let written;
  try {
    written = await writeStory(plan, history, now.toISOString().slice(0, 10));
  } catch (err) {
    await notifyOwners({ subject: `Blog: generator error (${plan.angle.id})`, text: `The Claude API did not answer, so nothing was published.\n\n${where}\n${String(err.message || err).slice(0, 300)}\n\nThe next run tries the next topic.` });
    return { ok: false, reason: 'model error', plan: where };
  }
  if (!written.post) {
    await notifyOwners({ subject: `Blog: post not published (${plan.angle.id})`, text: `The generator could not write a story that passes the checks.\n\n${where}\n\nProblems:\n- ${written.problems.join('\n- ')}\n\nNothing was published. The next run tries the next topic.` });
    return { ok: false, reason: 'checks failed', problems: written.problems, plan: where };
  }
  plan.slug = await storySlug(plan.lang, written.post.title, now);
  await s.setJSON('story-history', [{ title: written.post.title, urls: written.post.sources, at: now.toISOString() }, ...history].slice(0, 200));

  const publish = String(process.env.BLOG_AUTOPUBLISH || '').toLowerCase() !== 'false';
  const post = { ...written.post, slug: plan.slug, publishedAt: now.toISOString(), status: publish ? 'published' : 'draft' };
  await savePost(post);
  const url = `${SITE}${postUrl(post.lang, post.slug)}`;

  // Facebook / Instagram sharing is OFF unless BLOG_SOCIAL=on (owner,
  // Dec 2026: posts stay on the website only).
  const shareSocial = String(process.env.BLOG_SOCIAL || '').toLowerCase() === 'on';
  let social = null;
  if (publish && shareSocial) {
    social = await shareEverywhere({
      message: `${post.social}\n\n${url}`,
      link: url,
      caption: `${post.social}\n\n${{ en: 'Full article: link in bio · imverica.com/blog', ru: 'Полная статья: ссылка в профиле · imverica.com/ru/blog', uk: 'Повна стаття: посилання в профілі · imverica.com/ua/blog', es: 'Artículo completo: enlace en la biografía · imverica.com/mx/blog' }[post.lang]}`,
      // Meta fetches the image itself; the Netlify address avoids the
      // Cloudflare challenge on imverica.com.
      imageUrl: `${siteOrigin()}/og/og-${post.lang}.jpg`
    });
    await savePost({ ...post, social });
  }

  const socialLine = (name, r) => !r ? '' : r.ok ? `${name}: posted (${r.id})` : r.skipped ? `${name}: not connected` : `${name}: failed — ${r.error}`;
  await notifyOwners({
    subject: `Blog: ${publish ? 'new post published' : 'new draft'} — ${post.title}`,
    text: [
      `${publish ? 'Published' : 'Draft (not visible yet)'}: ${post.title}`,
      url,
      '',
      where,
      post.description,
      '',
      publish ? `Hide it from the site: ${adminLink('unpublish', post.lang, post.slug)}` : `Publish it: ${adminLink('publish', post.lang, post.slug)}`,
      social ? '' : '',
      social ? socialLine('Facebook', social.facebook) : '',
      social ? socialLine('Instagram', social.instagram) : '',
      social && (social.facebook.ok || social.instagram.ok) ? 'Hiding the post on the site does not delete the Facebook / Instagram posts.' : ''
    ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n')
  });
  return { ok: true, url, status: post.status, social, plan: where };
}

module.exports = { generateNext, writePost, writeStory, parseReply, planFor, localPage, EN_ONLY, cityStem, SYSTEM };

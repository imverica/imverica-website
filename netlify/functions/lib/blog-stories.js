/**
 * Blog posts as real immigration stories and facts from across the U.S.
 * (owner, Dec 2026: "real people's stories and genuinely interesting facts,
 * nationwide" instead of form guides for California cities).
 *
 * Claude finds the story itself with the web search / web fetch server
 * tools and retells it in its own words. Nothing may be invented: every
 * link in the post must be a page that actually came back from the search
 * (other links are stripped), at least two must remain, and the source
 * pages are remembered so a story is never retold.
 */
const { checkPost, wordCount } = require('./blog-guard');

const LANG_ORDER = ['en', 'ru', 'es', 'uk'];
const LANG_NAME = { en: 'English', ru: 'Russian', uk: 'Ukrainian', es: 'Spanish (as used in the U.S. and Mexico)' };

// What to look for; one per run, cycling. All human-interest or factual,
// none about crime, politics or court cases.
const ANGLES = [
  { id: 'citizenship-milestone', ask: 'a recent naturalization ceremony or citizenship milestone with a memorable person or story (for example a centenarian, a veteran, a whole family, or someone who waited decades)' },
  { id: 'family-reunion', ask: 'a recent story of an immigrant family reunited in the United States after years apart' },
  { id: 'immigrant-business', ask: 'a recent story of an immigrant who built a business, restaurant or company in the United States and what it means to their community' },
  { id: 'surprising-fact', ask: 'a surprising, well-sourced fact or statistic about immigration to the United States from an official or research source (USCIS, Census Bureau, State Department, Migration Policy Institute, Pew Research Center)' },
  { id: 'students-achievers', ask: 'a recent story of immigrant or first-generation students, scientists, doctors or athletes achieving something notable in the United States' },
  { id: 'history', ask: 'an interesting, well-documented piece of U.S. immigration history (Ellis Island, Angel Island, famous immigrants, how citizenship or green cards came to be) tied to a recent anniversary, exhibit or article' },
  { id: 'community', ask: 'a recent story of a community, volunteers or a local program welcoming and helping newcomers somewhere in the United States' },
  { id: 'veterans-service', ask: 'a recent story of immigrants serving in the U.S. military, as first responders, nurses or other public service' }
];

// Titles about these never run, whatever the angle.
const OFF_LIMITS = /\b(?:arrest|arrested|deport|deported|deportation|ice raid|raid|detain|detention|shoot|shooting|murder|kill|killed|dead|death|crash|cartel|smuggl|traffick|sentenc|prison|jail|lawsuit|sues|sued|court|judge|trump|biden|harris|vance|democrat|republican|election|congress|senat|border wall|crackdown|fraud|scam)\b|арест|депорт|убий|суд|фрод|arresto|deport|asesin|muert|tribunal|арешт|вбив|депорт/i;

const SYSTEM = `You write for the blog of Imverica Legal Solutions, a California company that prepares immigration documents at each client's direction. Its founder is a registered California immigration consultant (Bus. & Prof. Code §§22440-22448). Imverica is not a law firm and gives no legal advice.

Each post tells ONE real, verifiable story or striking fact about immigration to the United States, for immigrant families to read. Rules — a post that breaks any of them is rejected:
- Find it yourself with web search (and web fetch to read the page). It must be reported by a reputable outlet or an official or research source. Prefer stories published in the last 60 days; facts and history can be older if well sourced.
- Human-interest, hopeful or genuinely useful. Never crime, violence, deaths, arrests, raids, detention, deportation cases, lawsuits or court fights, partisan politics or politicians, or anyone's pending immigration case.
- Retell it in your own words. At most one short quote of 25 words or fewer. Invent nothing: every name, number, date, place and quote must come from the pages you read. Name only adults who are named in the sources; never name children.
- Cite at least two of the pages you used as Markdown links, with their exact URLs from the search results, ideally from two different sites. No other links.
- No legal advice: never tell readers what to file, whether they qualify, or what they should do; no "you should / you need to / we recommend" in any language. Do not state fees or other dollar amounts.
- End with one short paragraph saying that Imverica Legal Solutions helps families across California prepare the immigration documents they choose, at their direction, and that for legal advice they should talk to a licensed attorney.
- 450–800 words. Markdown only: ## headings, paragraphs, lists, **bold**, [links](https://...). No HTML, no H1, no images.

Answer in exactly this format and nothing else:
TITLE: <55–95 characters>
DESCRIPTION: <120–170 characters>
SOCIAL: <2–3 sentences, then 3–5 hashtags; no links>
---
<article in Markdown>`;

function storyPlan(n) {
  return { n, lang: LANG_ORDER[n % LANG_ORDER.length], angle: ANGLES[n % ANGLES.length] };
}

function userPrompt(plan, recent, today) {
  return [
    `Today is ${today}. Language: ${LANG_NAME[plan.lang]} — write everything (title, description, social text, article) in this language; the sources may be in English.`,
    `Find: ${plan.angle.ask}.`,
    recent.length ? `Already published — pick a different story and different source pages:\n${recent.map((r) => `- ${r.title}${r.urls && r.urls.length ? ` (${r.urls.slice(0, 2).join(' , ')})` : ''}`).join('\n')}` : ''
  ].filter(Boolean).join('\n\n');
}

const normUrl = (u) => {
  try { const x = new URL(u); x.hash = ''; return (x.origin + x.pathname).replace(/\/+$/, '') + x.search; } catch { return ''; }
};

/** Every page URL the server tools actually returned in this answer. */
function foundUrls(content) {
  const out = new Set();
  for (const b of content || []) {
    if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) {
      for (const r of b.content) if (r && r.url) out.add(normUrl(r.url));
    }
    if (b.type === 'web_fetch_tool_result' && b.content && b.content.url) out.add(normUrl(b.content.url));
    if (b.type === 'text' && Array.isArray(b.citations)) {
      for (const c of b.citations) if (c && c.url) out.add(normUrl(c.url));
    }
  }
  out.delete('');
  return out;
}

const LINK_RE = /\[([^\]\n]{1,160})\]\(([^)\s]{1,400})\)/g;

/** Keeps links to pages the search returned; strips the rest to plain text. */
function keepFoundLinks(markdown, found) {
  return String(markdown || '').replace(LINK_RE, (all, label, url) => (found.has(normUrl(url)) && /^https:\/\//.test(url) ? all : label));
}

function sourceLinks(markdown) {
  return [...new Set([...String(markdown).matchAll(LINK_RE)].map((m) => normUrl(m[2])).filter(Boolean))];
}

/** Problems with a story post; [] when it passes. */
function checkStory(parsed, { usedUrls = new Set() } = {}) {
  const problems = checkPost(parsed, { cityName: '', requireOfficial: false });
  const links = sourceLinks(parsed.markdown);
  if (links.length < 2) problems.push('it needs at least two links to pages you actually found and read (use the exact URLs from the search results)');
  const reused = links.filter((u) => usedUrls.has(u));
  if (reused.length) problems.push(`this story was already published (${reused[0]}); choose a different story`);
  const head = [parsed.title, parsed.description, parsed.social].join(' ');
  const m = head.match(OFF_LIMITS);
  if (m) problems.push(`the topic is off limits for this blog ("${m[0]}"): no crime, deaths, arrests, deportation, courts or politics — choose a different story`);
  const words = wordCount(parsed.markdown);
  if (words > 1000) problems.push(`the text is too long (${words} words; write 450–800)`);
  return [...new Set(problems)];
}

module.exports = { ANGLES, LANG_ORDER, SYSTEM, storyPlan, userPrompt, foundUrls, keepFoundLinks, sourceLinks, checkStory, normUrl, OFF_LIMITS };

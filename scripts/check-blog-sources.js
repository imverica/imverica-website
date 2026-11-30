// Opens every official source the blog generator cites
// (netlify/functions/lib/blog-topics.js) and fails if any of them does not
// answer with a page. Run from GitHub Actions ("Blog sources check"): the
// government sites are not reachable from every sandbox.
const { IMMIGRATION_TOPICS, LDA_TOPICS } = require('../netlify/functions/lib/blog-topics');

const urls = [...new Set([...IMMIGRATION_TOPICS, ...LDA_TOPICS].flatMap((t) => t.sources))];

// --find word,word: list California Courts self-help pages whose address
// contains one of the words (from the site's sitemap), to replace a page
// that moved.
async function find(words) {
  const seen = new Set();
  const queue = ['https://selfhelp.courts.ca.gov/sitemap.xml'];
  while (queue.length && seen.size < 30) {
    const u = queue.shift();
    if (seen.has(u)) continue;
    seen.add(u);
    const xml = await (await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (link check)' } })).text();
    for (const [, loc] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      if (/sitemap.*\.xml/.test(loc)) queue.push(loc);
      else if (words.some((w) => loc.toLowerCase().includes(w))) console.log('found', loc);
    }
  }
}

(async () => {
  const fi = process.argv.indexOf('--find');
  if (fi > 0) { await find(process.argv[fi + 1].split(',')); return; }
  let bad = 0;
  for (const url of urls) {
    let status = 0;
    let final = '';
    try {
      const res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (link check)' }, signal: AbortSignal.timeout(20000) });
      status = res.status;
      final = res.url !== url ? ` → ${res.url}` : '';
    } catch (err) { final = ` (${err.message})`; }
    // USCIS answers automated requests to some pages with 403 (bot
    // protection); those pages open normally in a browser.
    const ok = status >= 200 && status < 400;
    const blocked = status === 403 && /uscis\.gov/.test(url);
    if (!ok && !blocked) bad++;
    console.log(`${ok ? 'ok ' : blocked ? 'bot' : 'BAD'} ${status} ${url}${final}`);
  }
  console.log(`${urls.length - bad}/${urls.length} sources answer`);
  process.exit(bad ? 1 : 0);
})();

// Opens every official source the blog generator cites
// (netlify/functions/lib/blog-topics.js) and fails if any of them does not
// answer with a page. Run from GitHub Actions ("Blog sources check"): the
// government sites are not reachable from every sandbox.
const { IMMIGRATION_TOPICS, LDA_TOPICS } = require('../netlify/functions/lib/blog-topics');

const urls = [...new Set([...IMMIGRATION_TOPICS, ...LDA_TOPICS].flatMap((t) => t.sources))];
(async () => {
  let bad = 0;
  for (const url of urls) {
    let status = 0;
    let final = '';
    try {
      const res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (link check)' }, signal: AbortSignal.timeout(20000) });
      status = res.status;
      final = res.url !== url ? ` → ${res.url}` : '';
    } catch (err) { final = ` (${err.message})`; }
    const ok = status >= 200 && status < 400;
    if (!ok) bad++;
    console.log(`${ok ? 'ok ' : 'BAD'} ${status} ${url}${final}`);
  }
  console.log(`${urls.length - bad}/${urls.length} sources answer`);
  process.exit(bad ? 1 : 0);
})();

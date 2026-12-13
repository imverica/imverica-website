// Post-build: internal links to pages point at the trailing-slash URL.
// Every page's canonical and the sitemap use "/page/", but the templates
// link to "/page"; Google then indexes both addresses as separate pages
// and splits their ranking (Search Console, Dec 2026: /si-550-corporation-
// statement and /si-550-corporation-statement/ both listed). This rewrites
// href="/page", "/page#x" and "/page?x" to "/page/…" when dist/page/ is a
// built page directory. Files (with an extension), external links and
// function-served routes (no directory in dist) are left alone.
import fs from 'node:fs';
import path from 'node:path';

const DIST = path.join(path.dirname(path.dirname(new URL(import.meta.url).pathname)), 'dist');
const isPageDir = (p) => {
  try { return fs.statSync(path.join(DIST, p, 'index.html')).isFile(); } catch { return false; }
};
const cache = new Map();
const pageDir = (p) => {
  if (!cache.has(p)) cache.set(p, isPageDir(p));
  return cache.get(p);
};

let files = 0;
let links = 0;
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full);
    else if (e.name.endsWith('.html')) {
      const html = fs.readFileSync(full, 'utf8');
      const out = html.replace(/href="(\/[^"#?\s]*[^"#?\s/])([#?][^"]*)?"/g, (all, p, rest = '') => {
        if (/\.[a-z0-9]{1,5}$/i.test(p) || !pageDir(p.slice(1))) return all;
        links++;
        return `href="${p}/${rest}"`;
      });
      if (out !== html) { fs.writeFileSync(full, out); files++; }
    }
  }
}
walk(DIST);
console.log(`[trailing-slash-links] ${links} internal links fixed in ${files} pages`);

/**
 * Minimal, safe Markdown → HTML for blog posts written by the generator.
 * Everything is escaped first; only a small set of constructs is rendered:
 * ## / ### headings, paragraphs, - and 1. lists, **bold**, *italic* and
 * [text](https://...) links (https only; outside links open in a new tab).
 * No raw HTML, images, scripts or inline styles can pass through.
 */
const esc = (s) => String(s || '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function inline(text) {
  let s = esc(text);
  s = s.replace(/\[([^\]\n]{1,160})\]\((https:\/\/[^\s)]{1,300})\)/g, (_, label, url) => {
    const internal = /^https:\/\/(www\.)?imverica\.com\//.test(url);
    return `<a href="${url}"${internal ? '' : ' target="_blank" rel="noopener"'}>${label}</a>`;
  });
  s = s.replace(/\*\*([^*\n]{1,200})\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\n]{1,200})\*(?!\*)/g, '$1<em>$2</em>');
  return s;
}

function markdownToHtml(md) {
  const lines = String(md || '').replace(/\r/g, '').split('\n');
  const out = [];
  let para = [];
  let list = null; // { tag, items }
  const flushPara = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const flushList = () => { if (list) { out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`); list = null; } };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flushPara(); flushList(); continue; }
    const h = line.match(/^(#{2,3})\s+(.{1,200})$/);
    if (h) { flushPara(); flushList(); out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); continue; }
    const ul = line.match(/^[-*]\s+(.+)$/);
    const ol = line.match(/^\d{1,2}[.)]\s+(.+)$/);
    if (ul || ol) {
      flushPara();
      const tag = ul ? 'ul' : 'ol';
      if (!list || list.tag !== tag) { flushList(); list = { tag, items: [] }; }
      list.items.push((ul || ol)[1]);
      continue;
    }
    if (/^#\s/.test(line)) continue; // the title is rendered separately
    flushList();
    para.push(line);
  }
  flushPara(); flushList();
  return out.join('\n');
}

module.exports = { markdownToHtml, esc };

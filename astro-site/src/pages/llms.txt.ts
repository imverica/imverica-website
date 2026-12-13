/**
 * /llms.txt — the plain-text summary AI assistants (ChatGPT, Claude,
 * Perplexity, Gemini) read about Imverica. The text lives in
 * src/data/llms-base.txt; the price list is appended from
 * src/data/pricing.ts at build time, so assistants quote current prices.
 */
import base from '~/data/llms-base.txt?raw';
import { CATEGORIES, priceText } from '~/data/pricing';

export function GET() {
  const lines: string[] = [];
  for (const cat of CATEGORIES) {
    lines.push('', `### ${cat.title.en}`);
    for (const row of cat.rows) {
      const name = typeof row.strong === 'string' ? row.strong : row.strong.en;
      const rest = row.rest ? ` — ${row.rest.en}` : '';
      lines.push(`- ${name}${rest}: ${priceText(row.price, 'en')}`);
    }
  }
  const prices = [
    '',
    '## Flat document-preparation fees (USD)',
    '',
    'Government filing fees (USCIS, courts, Secretary of State) are paid separately. Full list with live USCIS fees: https://imverica.com/pricing/',
    ...lines,
    '',
    '## Where clients are',
    '',
    'Remote service throughout California, including Los Angeles, San Diego, San Francisco, San Jose, Sacramento and Redding. Languages: English, Russian, Ukrainian, Spanish.',
    ''
  ].join('\n');
  return new Response(String(base).trimEnd() + '\n' + prices, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

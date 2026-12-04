/**
 * Checks a generated blog post before it is stored. A post that fails is
 * sent back to the model once with the list of problems; if it still fails,
 * nothing is published.
 *
 * Hard rules (Bus. & Prof. Code §§22440-22448 for immigration consultants,
 * §§6400-6415 for LDAs, and the site's own no-advice policy):
 *   - no advice: no "you should file / you qualify / the right form is";
 *     the advice patterns mirror netlify/functions/chat.js
 *   - no "notario" / "notary" titles, no claims of being lawyers, no
 *     guarantees of results
 *   - no dollar amounts (fees change; posts link to the official fee page)
 *   - no street addresses or phone numbers
 *   - at least one link to an official government source; links only to
 *     allowed domains; links to imverica.com only to pages we supplied
 *   - the city is named in the title and in the text
 */
const ADVICE_PATTERNS = [
  /\byou(?:'ll| will| would)?\s+(?:need to|should|must|have to|ought to)\s+(?:file|submit|use|fill(?: out)?|complete|apply|send|request|choose|select|sign|go with)\b/i,
  /\byou\s+(?:need|require)\s+(?:form\s|an?\s+[A-Z]{1,5}-\d|the\s+[A-Z]{1,5}-\d|[A-Z]{1,5}-\d)/i,
  /\bthe\s+(?:right|correct|best|appropriate|proper)\s+form\s+(?:for\s+you\s+|for\s+your\s+\w+\s+)?is\b/i,
  /(?<!\b(?:whether|if|whether or not)\s)\byou(?:'re|\s+are)\s+(?:likely\s+|probably\s+|definitely\s+)?(?:eligible|qualified)\b/i,
  /(?<!\b(?:whether|if|whether or not)\s)\byou\s+(?:likely\s+|probably\s+|definitely\s+)?qualify\b/i,
  /\byou\s+will\s+(?:win|be approved|get approved|get your green card)\b/i,
  /\b(?:I|we)\s+(?:recommend|suggest|advise)\b/i,
  /вам\s+(?:нужно|надо|следует|необходимо|стоит|придётся|придется)\s+(?:подать|заполнить|использовать|подготовить|выбрать|отправить|оформить)/i,
  /(?:^|[\s,.])вы\s+(?:имеете\s+право|подходите|соответствуете\s+требованиям|квалифицируетесь)/i,
  /(?:правильная|нужная|подходящая|верная)\s+форма\s+(?:для\s+вас\s+)?(?:—|-|–|это)/i,
  /(?:рекомендую|советую|рекомендуем|советуем)/i,
  /вам\s+(?:потрібно|треба|слід|необхідно|варто|доведеться)\s+(?:подати|заповнити|використати|підготувати|обрати|надіслати|оформити)/i,
  /(?:^|[\s,.])ви\s+(?:маєте\s+право|підходите|відповідаєте\s+вимогам)/i,
  /(?:правильна|потрібна|відповідна|вірна)\s+форма\s+(?:для\s+вас\s+)?(?:—|-|–|це)/i,
  /(?:рекомендую|раджу|рекомендуємо|радимо)/i,
  /\b(?:usted\s+)?(?:necesita|debe|tiene que|deber[ií]a)\s+(?:presentar|llenar|usar|completar|enviar|solicitar|elegir)\b/i,
  /(?<!\b(?:si|whether)\s(?:usted\s)?)\b(?:usted\s+)?(?:califica|es elegible|cumple (?:con )?los requisitos)\b/i,
  /\bel\s+formulario\s+(?:correcto|adecuado|indicado|apropiado)\s+(?:para usted\s+)?es\b/i,
  /\b(?:le\s+)?(?:recomiendo|aconsejo|sugiero|recomendamos|aconsejamos|sugerimos)\b/i
];

const BANNED = [
  [/notari[oa]s?\b|нотариус|нотаріус|\bnotary\b/i, 'mentions a notario/notary title'],
  [/\b(?:our|we are|we're)\s+(?:attorneys?|lawyers?|law firm)\b|(?:^|[\s,.])(?:наши|наші)\s+адвокат|\bnuestros\s+abogados\b|\bsomos\s+abogados\b/i, 'claims to be lawyers'],
  [/guarant(?:ee|eed|ees)|гарант(?:ир|ую|ія|ия)|garantiz|garant[ií]a/i, 'promises or guarantees a result'],
  [/[$]\s?\d|\b\d[\d,.]*\s?(?:USD|dollars|долл|доларів|dólares)\b/i, 'states a dollar amount (fees change — link to the official fee page instead)'],
  [/\b\d{2,6}\s+[A-Z][A-Za-z]+\s+(?:St|Street|Ave|Avenue|Blvd|Boulevard|Rd|Road|Dr|Drive|Way|Suite|Ste)\b/, 'contains a street address'],
  [/\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/, 'contains a phone number'],
  [/\bEOIR-\d/i, 'names an immigration court (EOIR) form'],
  [/\b(?:100|100\s?%)\s?(?:%|percent)?\s?(?:approval|success)|approval rate|процент одобрени|tasa de aprobaci/i, 'claims approval or success rates']
];

const OFFICIAL = /^https:\/\/(?:[a-z0-9-]+\.)*(?:uscis\.gov|courts\.ca\.gov|ca\.gov|state\.gov|ecfr\.gov|federalregister\.gov|dhs\.gov|ssa\.gov|irs\.gov|usa\.gov)\//i;
const LINK_RE = /\[([^\]\n]{1,160})\]\(([^)\s]{1,300})\)/g;

/**
 * Removes links the post may not carry (unknown domains, invented
 * imverica.com pages) but keeps their text. Returns the cleaned markdown.
 */
function cleanLinks(markdown, allowedInternal) {
  return String(markdown || '').replace(LINK_RE, (all, label, url) => {
    if (OFFICIAL.test(url)) return all;
    const internal = url.match(/^(?:https:\/\/(?:www\.)?imverica\.com)?(\/[a-z0-9/._-]*)$/i);
    if (internal) {
      const p = internal[1].replace(/\/+$/, '') || '/';
      if (allowedInternal.some((a) => a.replace(/\/+$/, '') === p)) return `[${label}](https://imverica.com${internal[1]})`;
    }
    return label;
  });
}

function wordCount(s) { return (String(s).match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length; }

/** Problems with a post, as plain sentences for the model; [] when it passes. */
function checkPost({ title, description, markdown, social }, { cityName, requireOfficial = true } = {}) {
  const problems = [];
  const all = [title, description, markdown, social].join('\n');
  for (const re of ADVICE_PATTERNS) {
    const m = all.match(re);
    if (m) problems.push(`gives advice or tells the reader what to do ("${m[0].trim()}"); describe what forms are and what people usually gather, in the third person`);
  }
  for (const [re, why] of BANNED) {
    const m = all.match(re);
    if (m) problems.push(`${why} ("${m[0].trim()}")`);
  }
  const links = [...String(markdown).matchAll(LINK_RE)].map((m) => m[2]);
  if (requireOfficial && !links.some((u) => OFFICIAL.test(u))) problems.push('has no link to an official government source (use the sources provided)');
  if (cityName && !title.includes(cityName)) problems.push(`the title does not name ${cityName}`);
  if (cityName && (markdown.split(cityName).length - 1) < 2) problems.push(`the text names ${cityName} fewer than two times`);
  const words = wordCount(markdown);
  if (words < 450) problems.push(`the text is too short (${words} words; write 600–1100)`);
  if (words > 1600) problems.push(`the text is too long (${words} words; write 600–1100)`);
  if (!title || title.length > 110) problems.push('the title is missing or longer than 110 characters');
  if (!description || description.length < 60 || description.length > 200) problems.push('the description must be 60–200 characters');
  if (!/^##\s/m.test(markdown)) problems.push('the text has no ## section headings');
  if (/<[a-z!/][^>]*>/i.test(markdown)) problems.push('the text contains HTML; use Markdown only');
  return [...new Set(problems)];
}

module.exports = { checkPost, cleanLinks, wordCount, ADVICE_PATTERNS, OFFICIAL };

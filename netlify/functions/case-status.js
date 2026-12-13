/**
 * Public USCIS case status check (no sign-in).
 *
 *   POST /api/case-status { receipt, consent: true, lang, website }
 *     → { ok, status: { form, title, titleEn, text, modified, history } }
 *     → { ok: false, error: 'receipt' | 'consent' | 'not_live' | 'not_found' | 'unavailable' }
 *
 * Reads the official USCIS Case Status API. Until USCIS grants production
 * access, only its sandbox staging numbers answer; real numbers get
 * 'not_live' and the page links to the USCIS case status site instead.
 * Receipt numbers are not stored or logged here.
 */
const { originGuard, throttleOrReject, ensureBlobs } = require('./lib/abuse-guard');
const { normalizeReceipt, caseStatus, checkable, titleFor } = require('./lib/uscis-case-status');

const LANGS = ['en', 'ru', 'uk', 'es'];
const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(body)
});

exports.handler = async function handler(event) {
  ensureBlobs(event);
  if ((event.httpMethod || '').toUpperCase() !== 'POST') return json(405, { ok: false });
  const reject = originGuard(event);
  if (reject) return reject;
  let body;
  try { body = JSON.parse(event.body || '{}'); } catch { return json(400, { ok: false, error: 'bad request' }); }
  if (body.website) return json(200, { ok: false, error: 'not_found' }); // honeypot
  const lang = LANGS.includes(body.lang) ? body.lang : 'en';
  if (body.consent !== true) return json(400, { ok: false, error: 'consent' });
  const receipt = normalizeReceipt(body.receipt);
  if (!receipt) return json(400, { ok: false, error: 'receipt' });
  if (!checkable(receipt)) return json(200, { ok: false, error: 'not_live' });

  const throttled = await throttleOrReject(event, { action: 'case-status', limit: 6, windowSec: 600 });
  if (throttled) return throttled;

  const res = await caseStatus(receipt);
  if (!res.ok) return json(200, { ok: false, error: res.error === 'receipt' ? 'receipt' : res.error === 'not_found' ? 'not_found' : 'unavailable' });
  const s = res.status;
  return json(200, {
    ok: true,
    status: {
      form: s.form,
      title: titleFor(s, lang),
      titleEn: s.title.en,
      text: (lang === 'es' && s.text.es) || s.text.en || '',
      modified: s.modified,
      history: s.history.slice(0, 6).map((h) => ({ date: h.date, text: (lang === 'es' && h.es) || h.en }))
    }
  });
};

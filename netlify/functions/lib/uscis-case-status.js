/**
 * USCIS Case Status API (developer.uscis.gov, "Torch" program).
 *
 *   token:  POST {base}/oauth/accesstoken   (OAuth client credentials)
 *   status: GET  {base}/case-status/{receipt}
 *
 * Keys: USCIS_CLIENT_ID / USCIS_CLIENT_SECRET (Netlify env, GitHub secrets).
 * Base: USCIS_API_BASE, default the sandbox (https://api-int.uscis.gov).
 * Production (https://api.uscis.gov) is granted by USCIS only after its demo.
 * Receipt numbers are client data: never logged, never stored in plain text.
 */
const SANDBOX = 'https://api-int.uscis.gov';
const base = () => (process.env.USCIS_API_BASE || SANDBOX).replace(/\/+$/, '');

let cached = null; // { token, exp, base }

/** "eac 99-991-03402" → "EAC9999103402", or null. */
function normalizeReceipt(value) {
  const s = String(value || '').toUpperCase().replace(/[\s\-–—_.]/g, '');
  return /^[A-Z]{3}\d{10}$/.test(s) ? s : null;
}

async function fetchJson(url, init, timeoutMs = 10000) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  const text = await res.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = { raw: text.slice(0, 300) }; }
  return { status: res.status, ok: res.ok, body };
}

async function token() {
  const id = process.env.USCIS_CLIENT_ID;
  const secret = process.env.USCIS_CLIENT_SECRET;
  if (!id || !secret) throw Object.assign(new Error('USCIS keys are not configured'), { code: 'no_keys' });
  const b = base();
  if (cached && cached.base === b && cached.exp > Date.now() + 60000) return cached.token;
  const url = `${b}/oauth/accesstoken`;
  // Credentials in the form body; some gateways want them as Basic auth instead.
  let r = await fetchJson(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secret }).toString()
  });
  if (!r.ok || !r.body || !r.body.access_token) {
    r = await fetchJson(`${url}?grant_type=client_credentials`, {
      method: 'POST',
      headers: {
        Authorization: 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64'),
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json'
      },
      body: 'grant_type=client_credentials'
    });
  }
  if (!r.ok || !r.body || !r.body.access_token) {
    throw Object.assign(new Error(`USCIS token request failed (${r.status})`), { code: 'token', status: r.status });
  }
  const ttl = Number(r.body.expires_in) || 1500;
  cached = { token: r.body.access_token, exp: Date.now() + ttl * 1000, base: b };
  return cached.token;
}

/** USCIS status texts contain HTML links: keep the link text, drop tags. */
function plain(v) {
  if (v == null) return null;
  return String(v)
    .replace(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, '$1')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Plain summary of a case-status reply (USCIS gives English and Spanish). */
function summarize(body) {
  const c = (body && (body.case_status || body.caseStatus)) || {};
  const hist = Array.isArray(c.hist_case_status) ? c.hist_case_status : [];
  return {
    receipt: c.receiptNumber || c.receipt_number || null,
    form: c.formType || c.form_type || null,
    submitted: c.submittedDate || null,
    modified: c.modifiedDate || null,
    title: { en: plain(c.current_case_status_text_en), es: plain(c.current_case_status_text_es) },
    text: { en: plain(c.current_case_status_desc_en), es: plain(c.current_case_status_desc_es) },
    history: hist.map((h) => ({ date: h.date || null, en: plain(h.completed_text_en), es: plain(h.completed_text_es) })),
    message: (body && body.message) || null
  };
}

/**
 * { ok: true, status } or { ok: false, error: 'receipt' | 'not_found' | 'no_keys' | 'unavailable', http }.
 */
async function caseStatus(receiptInput) {
  const receipt = normalizeReceipt(receiptInput);
  if (!receipt) return { ok: false, error: 'receipt' };
  let t;
  try { t = await token(); } catch (err) { return { ok: false, error: err.code === 'no_keys' ? 'no_keys' : 'unavailable', http: err.status || null }; }
  let r;
  try {
    r = await fetchJson(`${base()}/case-status/${receipt}`, { headers: { Authorization: `Bearer ${t}`, Accept: 'application/json' } });
  } catch {
    return { ok: false, error: 'unavailable', http: null };
  }
  if (r.status === 401) { cached = null; return { ok: false, error: 'unavailable', http: 401 }; }
  if (r.status === 404 || r.status === 400 || r.status === 422) return { ok: false, error: 'not_found', http: r.status, message: r.body && (r.body.message || r.body.errors) };
  if (!r.ok) return { ok: false, error: 'unavailable', http: r.status, message: r.body && (r.body.message || r.body.fault || r.body.errors || r.body.raw) };
  return { ok: true, status: summarize(r.body) };
}

/** True once USCIS_API_BASE points at production (granted after the USCIS demo). */
const isLive = () => base() !== SANDBOX;
/** The sandbox answers only its own staging receipt numbers (API spec). */
const isStagingReceipt = (r) => /^EAC99991034\d\d$/.test(String(r || '')) || r === 'ABC1234567890';
/** Can this receipt be checked through the API right now? */
const checkable = (r) => isLive() || isStagingReceipt(r);

// USCIS gives status titles in English and Spanish; Russian and Ukrainian
// for the most common ones (others are shown in English).
const TITLES = {
  'Case Was Received': ['Дело получено', 'Справу отримано'],
  'Case Was Approved': ['Дело одобрено', 'Справу схвалено'],
  'Case Was Denied': ['В деле отказано', 'У справі відмовлено'],
  'Case Was Rejected': ['Заявление отклонено (rejected)', 'Заяву відхилено (rejected)'],
  'Case Is Being Actively Reviewed By USCIS': ['Дело активно рассматривается USCIS', 'Справа активно розглядається USCIS'],
  'Request for Additional Evidence Was Sent': ['Отправлен запрос дополнительных доказательств (RFE)', 'Надіслано запит додаткових доказів (RFE)'],
  'Response To USCIS\' Request For Evidence Was Received': ['Ответ на запрос доказательств получен', 'Відповідь на запит доказів отримано'],
  'Interview Was Scheduled': ['Назначено интервью', 'Призначено інтерв’ю'],
  'Interview Was Completed And My Case Must Be Reviewed': ['Интервью прошло, дело на рассмотрении', 'Інтерв’ю відбулося, справа на розгляді'],
  'Fingerprint Fee Was Received': ['Сбор за отпечатки получен', 'Збір за відбитки отримано'],
  'Case Was Updated To Show Fingerprints Were Taken': ['Отпечатки сданы', 'Відбитки здано'],
  'New Card Is Being Produced': ['Новая карта изготавливается', 'Нова картка виготовляється'],
  'Card Was Mailed To Me': ['Карта отправлена по почте', 'Картку надіслано поштою'],
  'Card Was Delivered To Me By The Post Office': ['Карта доставлена почтой', 'Картку доставлено поштою'],
  'Case Was Transferred And A New Office Has Jurisdiction': ['Дело передано в другой офис', 'Справу передано до іншого офісу'],
  'Notice Was Mailed': ['Уведомление отправлено по почте', 'Повідомлення надіслано поштою'],
  'Oath Ceremony Was Scheduled': ['Назначена церемония присяги', 'Призначено церемонію присяги'],
  'Case Was Reopened': ['Дело открыто заново', 'Справу відкрито знову'],
  'Case Approval Was Affirmed': ['Одобрение подтверждено, дело на финальной проверке', 'Схвалення підтверджено, справа на фінальній перевірці'],
  'Case Is Ready For Oath Scheduling': ['Дело готово к назначению присяги', 'Справа готова до призначення присяги'],
  'Case Under Supervisor Review Completed': ['Проверка руководителем завершена', 'Перевірку керівником завершено'],
  'Card Was Personally Delivered To Me': ['Карта вручена лично', 'Картку вручено особисто'],
  'Case Was Sent To The Department of State': ['Дело передано в Госдепартамент', 'Справу передано до Держдепартаменту'],
  'Card Has Been Re-Ordered': ['Карта заказана повторно', 'Картку замовлено повторно'],
  'Card Order Was Returned To The Approving Office': ['Заказ карты возвращён в офис, одобривший дело', 'Замовлення картки повернуто до офісу, що схвалив справу'],
  'Revocation Notice Was Sent': ['Отправлено уведомление об отзыве одобрения', 'Надіслано повідомлення про відкликання схвалення'],
  'Intent To Rescind Notice Was Mailed': ['Отправлено уведомление о намерении отменить решение', 'Надіслано повідомлення про намір скасувати рішення'],
  'Document Destroyed': ['Документ уничтожен (вернулся по почте)', 'Документ знищено (повернувся поштою)']
};
function titleFor(status, lang) {
  if (!status) return '';
  const en = status.title && status.title.en;
  if (lang === 'es' && status.title.es) return status.title.es;
  if ((lang === 'ru' || lang === 'uk') && en && TITLES[en]) return TITLES[en][lang === 'ru' ? 0 : 1];
  return en || '';
}

module.exports = { plain, normalizeReceipt, caseStatus, summarize, token, base, SANDBOX, isLive, isStagingReceipt, checkable, titleFor };

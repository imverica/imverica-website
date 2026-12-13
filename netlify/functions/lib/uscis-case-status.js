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

/** Plain summary of a case-status reply (USCIS gives English and Spanish). */
function summarize(body) {
  const c = (body && (body.case_status || body.caseStatus)) || {};
  const hist = Array.isArray(c.hist_case_status) ? c.hist_case_status : [];
  return {
    receipt: c.receiptNumber || c.receipt_number || null,
    form: c.formType || c.form_type || null,
    submitted: c.submittedDate || null,
    modified: c.modifiedDate || null,
    title: { en: c.current_case_status_text_en || null, es: c.current_case_status_text_es || null },
    text: { en: c.current_case_status_desc_en || null, es: c.current_case_status_desc_es || null },
    history: hist.map((h) => ({ date: h.date || null, en: h.completed_text_en || null, es: h.completed_text_es || null })),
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

module.exports = { normalizeReceipt, caseStatus, summarize, token, base, SANDBOX };

/**
 * Tracked USCIS cases of signed-in clients (store "imverica-uscis-cases").
 *
 *   key  c/<emailHash>/<id>
 *   rec  { id, emailHash, receipt(enc), email(enc), lang, consentAt,
 *          createdAt, status: { form, title{en,es}, text{en,es}, modified,
 *          history }, checkedAt, changedAt }
 *
 * The receipt number and e-mail are encrypted at rest (lib/crypto). The
 * client gives express consent before a number is added (USCIS developer
 * terms: no receipt numbers of people who did not agree).
 */
const crypto = require('crypto');
const { encryptRecord, decryptRecord, emailHash } = require('./crypto');
const { caseStatus, checkable, titleFor } = require('./uscis-case-status');

const STORE = 'imverica-uscis-cases';
const MAX_PER_CLIENT = 10;
const ENC = ['receipt', 'email'];

const store = () => require('@netlify/blobs').getStore(STORE);
const caseId = (hash, receipt) => crypto.createHash('sha256').update(`${hash}|${receipt}`).digest('hex').slice(0, 20);

/** Public view of a record (decrypted receipt, localized title). */
function view(rec, event, lang) {
  const d = decryptRecord(rec, ENC, event) || {};
  const s = rec.status || null;
  return {
    id: rec.id,
    receipt: d.receipt || '',
    form: s && s.form,
    title: s ? titleFor(s, lang) : '',
    titleEn: s && s.title ? s.title.en : '',
    text: s ? ((lang === 'es' && s.text.es) || s.text.en || '') : '',
    modified: s && s.modified,
    history: s ? s.history.slice(0, 6) : [],
    checkedAt: rec.checkedAt || null,
    changedAt: rec.changedAt || null,
    checkable: checkable(d.receipt)
  };
}

async function list(email, event, lang) {
  const hash = emailHash(email, event);
  const st = store();
  const { blobs } = await st.list({ prefix: `c/${hash}/` });
  const out = [];
  for (const b of blobs) {
    const rec = await st.get(b.key, { type: 'json' }).catch(() => null);
    if (rec) out.push(view(rec, event, lang));
  }
  return out.sort((a, b) => String(a.receipt).localeCompare(String(b.receipt)));
}

/** Fetch the status now when the API can answer for this number. */
async function refresh(rec, receipt) {
  if (!checkable(receipt)) return { rec, changed: false, checked: false };
  const res = await caseStatus(receipt);
  rec.checkedAt = new Date().toISOString();
  if (!res.ok) return { rec, changed: false, checked: false, error: res.error };
  const before = rec.status ? `${rec.status.modified}|${rec.status.title && rec.status.title.en}` : '';
  const after = `${res.status.modified}|${res.status.title && res.status.title.en}`;
  const changed = !!rec.status && before !== after;
  rec.status = { form: res.status.form, title: res.status.title, text: res.status.text, modified: res.status.modified, history: res.status.history };
  if (changed) rec.changedAt = rec.checkedAt;
  return { rec, changed, checked: true };
}

async function add(email, receipt, lang, event) {
  const hash = emailHash(email, event);
  const id = caseId(hash, receipt);
  const st = store();
  const key = `c/${hash}/${id}`;
  const existing = await st.get(key, { type: 'json' }).catch(() => null);
  if (!existing) {
    const { blobs } = await st.list({ prefix: `c/${hash}/` });
    if (blobs.length >= MAX_PER_CLIENT) return { ok: false, error: 'limit' };
  }
  let rec = existing || encryptRecord({
    id, emailHash: hash, receipt, email, lang,
    consentAt: new Date().toISOString(), createdAt: new Date().toISOString(),
    status: null, checkedAt: null, changedAt: null
  }, ENC, event);
  ({ rec } = await refresh(rec, receipt));
  await st.setJSON(key, rec);
  return { ok: true, case: view(rec, event, lang) };
}

async function remove(email, id, event) {
  const hash = emailHash(email, event);
  if (!/^[a-f0-9]{20}$/.test(String(id || ''))) return false;
  await store().delete(`c/${hash}/${id}`);
  return true;
}

async function refreshOne(email, id, lang, event) {
  const hash = emailHash(email, event);
  if (!/^[a-f0-9]{20}$/.test(String(id || ''))) return { ok: false, error: 'id' };
  const key = `c/${hash}/${id}`;
  const st = store();
  const rec = await st.get(key, { type: 'json' }).catch(() => null);
  if (!rec) return { ok: false, error: 'not_found' };
  if (rec.checkedAt && Date.now() - Date.parse(rec.checkedAt) < 10 * 60 * 1000) return { ok: true, case: view(rec, event, lang), recent: true };
  const d = decryptRecord(rec, ENC, event);
  const out = await refresh(rec, d.receipt);
  await st.setJSON(key, out.rec);
  return { ok: true, case: view(out.rec, event, lang) };
}

module.exports = { STORE, ENC, store, list, add, remove, refresh, refreshOne, view, caseId, MAX_PER_CLIENT };

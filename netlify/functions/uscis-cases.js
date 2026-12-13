/**
 * Client cabinet: "My USCIS cases" and deadline reminders.
 *
 *   GET  /api/uscis-cases?lang=ru                   → { cases, reminders, live }
 *   POST { action: 'add', receipt, consent: true, lang }
 *   POST { action: 'refresh', id, lang }
 *   POST { action: 'remove', id }
 *   POST { action: 'remove-reminder', id }
 *
 * Signed-in clients only (imv_session cookie). Each client sees and changes
 * only their own records (matched by the e-mail hash).
 */
const { ensureBlobs, originGuard, throttleOrReject } = require('./lib/abuse-guard');
const { sessionFromEvent } = require('./lib/session-auth');
const { emailHash } = require('./lib/crypto');
const { normalizeReceipt, isLive } = require('./lib/uscis-case-status');
const cases = require('./lib/uscis-cases');

const LANGS = ['en', 'ru', 'uk', 'es'];
const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(body)
});

async function reminders(email, event) {
  const hash = emailHash(email, event);
  const st = require('@netlify/blobs').getStore('imverica-reminders');
  const { blobs } = await st.list({ prefix: 'r/' });
  const out = [];
  for (const b of blobs) {
    const r = await st.get(b.key, { type: 'json' }).catch(() => null);
    if (r && r.emailHash === hash) out.push({ id: r.id, kind: r.kind, opens: r.opens, deadline: r.deadline, remind: r.remind, sent: r.sent || [] });
  }
  return out.sort((a, b) => String(a.opens).localeCompare(String(b.opens)));
}

async function removeReminder(email, id, event) {
  if (!/^[a-f0-9]{24}$/.test(String(id || ''))) return false;
  const st = require('@netlify/blobs').getStore('imverica-reminders');
  const r = await st.get(`r/${id}`, { type: 'json' }).catch(() => null);
  if (!r || r.emailHash !== emailHash(email, event)) return false;
  await st.delete(`r/${id}`);
  return true;
}

exports.handler = async function handler(event) {
  ensureBlobs(event);
  const session = sessionFromEvent(event);
  if (!session) return json(401, { ok: false, error: 'Not signed in' });
  const email = String(session.email).toLowerCase();
  const method = (event.httpMethod || '').toUpperCase();

  try {
    if (method === 'GET') {
      const q = event.queryStringParameters || {};
      const lang = LANGS.includes(q.lang) ? q.lang : 'en';
      const [c, r] = await Promise.all([cases.list(email, event, lang), reminders(email, event).catch(() => [])]);
      return json(200, { ok: true, live: isLive(), cases: c, reminders: r });
    }
    if (method !== 'POST') return json(405, { ok: false });
    const reject = originGuard(event);
    if (reject) return reject;
    let body;
    try { body = JSON.parse(event.body || '{}'); } catch { return json(400, { ok: false, error: 'bad request' }); }
    const lang = LANGS.includes(body.lang) ? body.lang : 'en';

    if (body.action === 'add') {
      const throttled = await throttleOrReject(event, { action: 'uscis-cases-add', limit: 10, windowSec: 3600 });
      if (throttled) return throttled;
      if (body.consent !== true) return json(400, { ok: false, error: 'consent' });
      const receipt = normalizeReceipt(body.receipt);
      if (!receipt) return json(400, { ok: false, error: 'receipt' });
      const out = await cases.add(email, receipt, lang, event);
      return json(out.ok ? 200 : 400, { ...out, live: isLive() });
    }
    if (body.action === 'refresh') {
      const out = await cases.refreshOne(email, body.id, lang, event);
      return json(out.ok ? 200 : 404, out);
    }
    if (body.action === 'remove') return json(200, { ok: await cases.remove(email, body.id, event) });
    if (body.action === 'remove-reminder') return json(200, { ok: await removeReminder(email, body.id, event) });
    return json(400, { ok: false, error: 'action' });
  } catch (err) {
    console.error('uscis-cases failed:', err && err.message);
    return json(500, { ok: false, error: 'server' });
  }
};

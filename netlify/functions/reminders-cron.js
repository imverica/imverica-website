/**
 * Daily sender for the deadline reminders (schedule in netlify.toml).
 * For each stored reminder whose next date has come, e-mails the client
 * once (several due dates at once still give one e-mail), records it, and
 * deletes the reminder 45 days after its last date.
 */
const { ensureBlobs } = require('./lib/abuse-guard');
const { decryptRecord } = require('./lib/crypto');
const mail = require('./lib/reminder-mail');
const { unsubscribeUrl } = require('./reminders');

const STORE = 'imverica-reminders';

async function run(event, today = new Date().toISOString().slice(0, 10)) {
  const store = require('@netlify/blobs').getStore(STORE);
  const { blobs } = await store.list({ prefix: 'r/' });
  const out = { scanned: 0, sent: 0, removed: 0, failed: 0 };
  const expire = (d) => new Date(Date.parse(d) + 45 * 86400000).toISOString().slice(0, 10);
  for (const b of blobs) {
    out.scanned += 1;
    let rec;
    try { rec = await store.get(b.key, { type: 'json' }); } catch { continue; }
    if (!rec || !Array.isArray(rec.remind)) continue;
    const sent = Array.isArray(rec.sent) ? rec.sent : [];
    const due = rec.remind.filter((d) => d <= today && !sent.includes(d));
    if (due.length) {
      let email = '';
      try { email = (decryptRecord(rec, ['email'], event) || {}).email || ''; } catch { email = ''; }
      const ok = email && await mail.send(mail.reminder({ email, kind: rec.kind, lang: rec.lang, opens: rec.opens }, unsubscribeUrl(rec.id)));
      if (ok) {
        rec.sent = sent.concat(due);
        await store.setJSON(b.key, rec);
        out.sent += 1;
      } else {
        out.failed += 1;
      }
    }
    const last = rec.remind[rec.remind.length - 1];
    if (last && today > expire(last) && (rec.sent || []).length >= rec.remind.length) {
      await store.delete(b.key);
      out.removed += 1;
    }
  }
  return out;
}

exports.handler = async function handler(event) {
  ensureBlobs(event);
  try {
    const out = await run(event);
    console.log('reminders-cron:', JSON.stringify(out));
    return { statusCode: 200, body: JSON.stringify(out) };
  } catch (err) {
    console.error('reminders-cron failed:', err && err.message);
    return { statusCode: 500, body: 'failed' };
  }
};

module.exports.run = run;

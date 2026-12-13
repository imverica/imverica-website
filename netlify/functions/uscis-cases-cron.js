/**
 * Daily check of the USCIS cases clients track in their cabinet (schedule in
 * netlify.toml, weekday mornings: the USCIS sandbox answers only M–F
 * 7 am–8 pm Eastern). When a status changes, the client and the owner get an
 * e-mail. Numbers the API cannot answer yet (before production access) are
 * skipped.
 */
const { ensureBlobs } = require('./lib/abuse-guard');
const { decryptRecord } = require('./lib/crypto');
const { titleFor, checkable } = require('./lib/uscis-case-status');
const cases = require('./lib/uscis-cases');
const { send } = require('./lib/reminder-mail');

const OWNER = ['info@imverica.com', 'imverica@gmail.com'];
const PREFIX = { en: '', ru: '/ru', uk: '/ua', es: '/mx' };
const COPY = {
  en: { subject: (t) => `Your USCIS case was updated: ${t}`, lead: 'USCIS updated your case', see: 'All your cases in your Imverica account', note: 'Status from the official USCIS Case Status API. Imverica is not USCIS and is not a law firm.' },
  ru: { subject: (t) => `Обновление по делу в USCIS: ${t}`, lead: 'USCIS обновил статус вашего дела', see: 'Все ваши дела в личном кабинете Imverica', note: 'Статус из официального Case Status API USCIS. Imverica — не USCIS и не юридическая фирма.' },
  uk: { subject: (t) => `Оновлення у справі в USCIS: ${t}`, lead: 'USCIS оновив статус вашої справи', see: 'Усі ваші справи в особистому кабінеті Imverica', note: 'Статус з офіційного Case Status API USCIS. Imverica — не USCIS і не юридична фірма.' },
  es: { subject: (t) => `Su caso de USCIS se actualizó: ${t}`, lead: 'USCIS actualizó su caso', see: 'Todos sus casos en su cuenta de Imverica', note: 'Estado del Case Status API oficial de USCIS. Imverica no es USCIS ni un bufete de abogados.' }
};
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function run(event) {
  const st = cases.store();
  const { blobs } = await st.list({ prefix: 'c/' });
  const out = { scanned: 0, checked: 0, changed: 0, skipped: 0 };
  for (const b of blobs) {
    out.scanned += 1;
    const rec = await st.get(b.key, { type: 'json' }).catch(() => null);
    if (!rec) continue;
    const d = decryptRecord(rec, cases.ENC, event) || {};
    if (!checkable(d.receipt)) { out.skipped += 1; continue; }
    await sleep(400); // USCIS limit: 5 requests per second
    const res = await cases.refresh(rec, d.receipt);
    if (!res.checked) continue;
    out.checked += 1;
    await st.setJSON(b.key, res.rec);
    if (!res.changed) continue;
    out.changed += 1;
    const lang = COPY[rec.lang] ? rec.lang : 'en';
    const t = COPY[lang];
    const s = res.rec.status;
    const title = titleFor(s, lang);
    const text = (lang === 'es' && s.text.es) || s.text.en || '';
    if (d.email) {
      await send({ to: d.email, subject: t.subject(title), text: `${t.lead}: ${d.receipt}${s.form ? ` (${s.form})` : ''}\n\n${title}\n${text}\n\n${t.see}: https://imverica.com/account.html\n\n${t.note}` });
    }
    await send({ to: OWNER[0], subject: `Client USCIS case updated: ${s.title.en || ''}`, text: `Receipt: ${d.receipt}${s.form ? ` (${s.form})` : ''}\nClient: ${d.email || ''}\nNew status: ${s.title.en || ''}\n${s.text.en || ''}` });
  }
  return out;
}

exports.handler = async function handler(event) {
  ensureBlobs(event);
  try {
    const out = await run(event);
    console.log('uscis-cases-cron:', JSON.stringify(out));
    return { statusCode: 200, body: JSON.stringify(out) };
  } catch (err) {
    console.error('uscis-cases-cron failed:', err && err.message);
    return { statusCode: 500, body: 'failed' };
  }
};

module.exports.run = run;

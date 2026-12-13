/**
 * Deadline reminders from the USCIS deadline calculator.
 *
 *   POST /api/reminders  { email, kind, date, years?, lang, website }
 *     Works out the filing window (lib/deadlines.js), stores the reminder
 *     (e-mail encrypted at rest), e-mails the client a confirmation and the
 *     owner a lead note. Nothing is stored when every reminder date has
 *     already passed: the page tells the visitor the window is open.
 *   GET  /api/reminders?action=unsubscribe&id=…&sig=…
 *     Deletes the reminder (signed link in every e-mail).
 *
 * The daily sender is reminders-cron.js.
 */
const crypto = require('crypto');
const { originGuard, throttleOrReject, ensureBlobs } = require('./lib/abuse-guard');
const { encryptRecord, emailHash } = require('./lib/crypto');
const { adminSig, checkSig } = require('./lib/blog-admin');
const { KINDS, compute } = require('./lib/deadlines');
const mail = require('./lib/reminder-mail');

const STORE = 'imverica-reminders';
const LANGS = ['en', 'ru', 'uk', 'es'];
const OWNER = ['info@imverica.com', 'imverica@gmail.com'];
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;

const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(body)
});

function store() {
  return require('@netlify/blobs').getStore(STORE);
}

function unsubscribeUrl(id) {
  const site = process.env.URL || 'https://imverica.com';
  return `${site}/api/reminders?action=unsubscribe&id=${id}&sig=${adminSig('unsubscribe', 'reminder', id)}`;
}

const DONE = {
  en: ['Reminders stopped', 'You will not get any more deadline reminders from Imverica.'],
  ru: ['Напоминания отключены', 'Больше напоминаний о сроках от Imverica не будет.'],
  uk: ['Нагадування вимкнено', 'Більше нагадувань про строки від Imverica не буде.'],
  es: ['Recordatorios cancelados', 'No recibirá más recordatorios de fechas de Imverica.']
};

function page(lang, title, text) {
  const l = LANGS.includes(lang) ? lang : 'en';
  return {
    statusCode: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
    body: `<!doctype html><html lang="${l}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><body style="font-family:system-ui,sans-serif;max-width:560px;margin:15vh auto;padding:0 16px;color:#0b1f3a"><h1 style="font-size:1.4rem">${title}</h1><p>${text}</p><p><a href="https://imverica.com/">imverica.com</a></p></body></html>`
  };
}

async function unsubscribe(event) {
  const q = event.queryStringParameters || {};
  const id = String(q.id || '');
  if (!/^[a-f0-9]{24}$/.test(id) || !checkSig('unsubscribe', 'reminder', id, q.sig)) {
    return page('en', 'Link not valid', 'This link is not valid. Reply to any reminder e-mail and we will remove you by hand.');
  }
  let lang = 'en';
  try {
    const rec = await store().get(`r/${id}`, { type: 'json' });
    if (rec && rec.lang) lang = rec.lang;
    await store().delete(`r/${id}`);
  } catch (err) {
    console.error('reminders: unsubscribe failed', err && err.message);
  }
  const [t, x] = DONE[lang] || DONE.en;
  return page(lang, t, x);
}

async function subscribe(event) {
  let body;
  try { body = JSON.parse(event.body || '{}'); } catch { return json(400, { ok: false, error: 'bad request' }); }
  if (body.website) return json(200, { ok: true, stored: true }); // honeypot

  const email = String(body.email || '').trim().toLowerCase();
  const kind = String(body.kind || '');
  const date = String(body.date || '');
  const years = Number(body.years) === 3 ? 3 : 5;
  const lang = LANGS.includes(body.lang) ? body.lang : 'en';
  if (!EMAIL_RE.test(email)) return json(400, { ok: false, error: 'email' });
  if (!KINDS.includes(kind)) return json(400, { ok: false, error: 'kind' });
  const plan = compute(kind, date, years);
  if (!plan) return json(400, { ok: false, error: 'date' });

  const today = new Date().toISOString().slice(0, 10);
  const remind = plan.remind.filter((d) => d > today);
  if (!remind.length) return json(200, { ok: true, stored: false, opens: plan.opens });

  const hash = emailHash(email, event);
  const id = crypto.createHash('sha256').update(`${hash}|${kind}|${date}|${years}`).digest('hex').slice(0, 24);
  const record = encryptRecord({
    id, kind, date, years, lang, emailHash: hash,
    opens: plan.opens, deadline: plan.deadline, remind, sent: [],
    createdAt: new Date().toISOString(), email
  }, ['email'], event);
  await store().setJSON(`r/${id}`, record);

  const r = { email, kind, lang, opens: plan.opens };
  await mail.send(mail.confirmation(r, unsubscribeUrl(id)));
  const what = mail.WHAT[kind].en;
  await mail.send({
    to: OWNER[0],
    subject: `New deadline reminder: ${what}`,
    text: `A visitor set a deadline reminder on the calculator.\n\nForm: ${what}\nTheir date: ${date}${kind === 'n400' ? ` (${years}-year rule)` : ''}\nWindow opens: ${plan.opens}\nReminders: ${remind.join(', ')}\nLanguage: ${lang}\nE-mail: ${email}\n\nThis is a lead: they told us when they will need the form.`
  });
  await mail.send({ to: OWNER[1], subject: `New deadline reminder: ${what}`, text: `Form: ${what}\nWindow opens: ${plan.opens}\nLanguage: ${lang}\nE-mail: ${email}` });
  return json(200, { ok: true, stored: true, opens: plan.opens, remind });
}

exports.handler = async function handler(event) {
  ensureBlobs(event);
  const method = (event.httpMethod || '').toUpperCase();
  if (method === 'GET') {
    const q = event.queryStringParameters || {};
    if (q.action === 'unsubscribe') return unsubscribe(event);
    return json(404, { ok: false });
  }
  if (method !== 'POST') return json(405, { ok: false });
  const reject = originGuard(event);
  if (reject) return reject;
  const throttled = await throttleOrReject(event, { action: 'reminders', limit: 5, windowSec: 600 });
  if (throttled) return throttled;
  try {
    return await subscribe(event);
  } catch (err) {
    console.error('reminders: subscribe failed', err && err.message);
    return json(500, { ok: false, error: 'server' });
  }
};

module.exports.unsubscribeUrl = unsubscribeUrl;

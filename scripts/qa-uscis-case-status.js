// USCIS Case Status API QA: receipt parsing, sandbox/live gating, public check,
// cabinet tracking (own cases only, consent, encryption, limit), daily
// change e-mails — with Netlify Blobs, the USCIS API and Resend stubbed.
const assert = require('assert');
const path = require('path');

process.chdir(path.join(__dirname, '..'));
process.env.USCIS_CLIENT_ID = 'qa-id';
process.env.USCIS_CLIENT_SECRET = 'qa-secret';
process.env.RESEND_API_KEY = 'qa-not-a-real-key';
process.env.DATA_ENCRYPTION_KEY = 'qa-data-key-0123456789abcdef0123456789abcdef';
process.env.SESSION_SECRET = 'qa-session-secret-0123456789abcdef';
delete process.env.USCIS_API_BASE;

const memory = new Map();
const blobsPath = require.resolve('@netlify/blobs');
require.cache[blobsPath] = {
  id: blobsPath, filename: blobsPath, loaded: true,
  exports: {
    connectLambda: () => {},
    getStore: (name) => ({
      async get(k, o) { const v = memory.get(`${name}:${k}`); if (v == null) return null; return o && o.type === 'json' ? JSON.parse(v) : v; },
      async set(k, v) { memory.set(`${name}:${k}`, v); },
      async setJSON(k, v) { memory.set(`${name}:${k}`, JSON.stringify(v)); },
      async delete(k) { memory.delete(`${name}:${k}`); },
      async list({ prefix = '' } = {}) { return { blobs: [...memory.keys()].filter((k) => k.startsWith(`${name}:${prefix}`)).map((k) => ({ key: k.slice(name.length + 1) })) }; }
    })
  }
};

const calls = { token: 0, status: [], mail: [] };
let statusTitle = 'Case Was Received';
global.fetch = async (url, init = {}) => {
  const u = String(url);
  if (u.includes('api.resend.com')) { calls.mail.push(JSON.parse(init.body)); return { ok: true, status: 200, text: async () => '{}' }; }
  if (u.endsWith('/oauth/accesstoken')) { calls.token += 1; return { ok: true, status: 200, text: async () => JSON.stringify({ access_token: 'qa-token', expires_in: '1799' }) }; }
  const m = /\/case-status\/([A-Z0-9]+)$/.exec(u);
  if (m) {
    calls.status.push({ url: u, auth: init.headers && init.headers.Authorization });
    if (m[1] === 'EAC9999103499') return { ok: false, status: 404, text: async () => JSON.stringify({ message: 'not found' }) };
    return { ok: true, status: 200, text: async () => JSON.stringify({ case_status: { receiptNumber: m[1], formType: 'I-130', submittedDate: '09-05-2023 14:28:46', modifiedDate: statusTitle === 'Case Was Received' ? '09-05-2023 14:28:46' : '10-01-2023 09:00:00', current_case_status_text_en: statusTitle, current_case_status_desc_en: `${statusTitle} text`, current_case_status_text_es: 'Caso', current_case_status_desc_es: 'Texto', hist_case_status: [{ date: '2023-09-05', completed_text_en: 'Received', completed_text_es: 'Recibido' }] }, message: 'Query was successful' }) };
  }
  throw new Error('unexpected fetch ' + u);
};

const lib = require('../netlify/functions/lib/uscis-case-status');
const publicCheck = require('../netlify/functions/case-status');
const cabinet = require('../netlify/functions/uscis-cases');
const cron = require('../netlify/functions/uscis-cases-cron');
const { signSession } = require('../netlify/functions/lib/session-auth');

const ip = () => '198.51.100.' + Math.floor(Math.random() * 250);
const post = (fn, body, extra = {}) => fn.handler({ httpMethod: 'POST', headers: { origin: 'https://imverica.com', 'x-nf-client-connection-ip': ip(), ...extra }, body: JSON.stringify(body) });

(async () => {
  // ---- parsing and gating
  assert.strictEqual(lib.normalizeReceipt(' eac-999-910-3403 '), 'EAC9999103403');
  assert.strictEqual(lib.normalizeReceipt('EAC12345'), null);
  assert.strictEqual(lib.isLive(), false, 'sandbox by default');
  assert.ok(lib.checkable('EAC9999103403') && !lib.checkable('IOE0912345678'), 'sandbox answers staging numbers only');
  assert.strictEqual(lib.titleFor({ title: { en: 'Card Was Mailed To Me', es: 'x' } }, 'uk'), 'Картку надіслано поштою');
  const sum = lib.summarize({ case_status: { current_case_status_text_en: 'Card Was Mailed To Me', current_case_status_desc_en: 'If you move, go to <a href="https://www.uscis.gov/addresschange" target="_blank">www.uscis.gov/addresschange</a> to give us your new mailing address.', hist_case_status: [{ date: '2023-09-05', completed_text_en: 'We <b>mailed</b> it.' }] } });
  assert.strictEqual(sum.text.en, 'If you move, go to www.uscis.gov/addresschange to give us your new mailing address.', 'HTML links from USCIS become plain text');
  assert.strictEqual(sum.history[0].en, 'We mailed it.');

  // ---- public check
  let res = await post(publicCheck, { receipt: 'EAC9999103403', consent: true, lang: 'ru' });
  let out = JSON.parse(res.body);
  assert.ok(out.ok, res.body);
  assert.strictEqual(out.status.title, 'Дело получено');
  assert.strictEqual(calls.status[0].auth, 'Bearer qa-token');
  assert.ok(calls.status[0].url.startsWith('https://api-int.uscis.gov/case-status/'));
  out = JSON.parse((await post(publicCheck, { receipt: 'IOE0912345678', consent: true })).body);
  assert.strictEqual(out.error, 'not_live', 'real numbers wait for production access');
  out = JSON.parse((await post(publicCheck, { receipt: 'EAC9999103403' })).body);
  assert.strictEqual(out.error, 'consent');
  out = JSON.parse((await post(publicCheck, { receipt: 'EAC9999103499', consent: true })).body);
  assert.strictEqual(out.error, 'not_found');
  res = await post(publicCheck, { receipt: 'EAC9999103403', consent: true }, { origin: 'https://evil.example' });
  assert.strictEqual(res.statusCode, 403);
  assert.strictEqual(calls.token, 1, 'token reused while valid');
  assert.ok(![...memory.keys()].some((k) => k.startsWith('imverica-uscis-cases:')), 'public check stores nothing');

  // ---- cabinet
  const cookie = (email) => `imv_session=${signSession(email, {})}`;
  const cab = (email, body) => cabinet.handler({ httpMethod: body ? 'POST' : 'GET', headers: { origin: 'https://imverica.com', cookie: cookie(email), 'x-nf-client-connection-ip': ip() }, queryStringParameters: { lang: 'ru' }, body: body ? JSON.stringify(body) : undefined });
  res = await cabinet.handler({ httpMethod: 'GET', headers: {} });
  assert.strictEqual(res.statusCode, 401, 'sign-in required');
  out = JSON.parse((await cab('anna@example.com', { action: 'add', receipt: 'EAC9999103403', lang: 'ru' })).body);
  assert.strictEqual(out.error, 'consent');
  out = JSON.parse((await cab('anna@example.com', { action: 'add', receipt: 'EAC9999103403', consent: true, lang: 'ru' })).body);
  assert.ok(out.ok && out.case.title === 'Дело получено', JSON.stringify(out));
  out = JSON.parse((await cab('anna@example.com', { action: 'add', receipt: 'IOE0912345678', consent: true, lang: 'ru' })).body);
  assert.ok(out.ok && out.case.checkable === false && !out.case.title, 'real number stored, waits for production');
  const raw = [...memory.entries()].filter(([k]) => k.startsWith('imverica-uscis-cases:')).map(([, v]) => v).join(' ');
  assert.ok(!raw.includes('IOE0912345678') && !raw.includes('anna@example.com'), 'receipt and e-mail encrypted at rest');
  out = JSON.parse((await cab('anna@example.com')).body);
  assert.strictEqual(out.cases.length, 2);
  assert.strictEqual(out.live, false);
  const other = JSON.parse((await cab('boris@example.com')).body);
  assert.strictEqual(other.cases.length, 0, 'clients see only their own cases');
  const annaId = out.cases.find((c) => c.receipt === 'IOE0912345678').id;
  out = JSON.parse((await cab('boris@example.com', { action: 'remove', id: annaId })).body);
  out = JSON.parse((await cab('anna@example.com')).body);
  assert.strictEqual(out.cases.length, 2, 'another client cannot delete it');
  for (let i = 0; i < 8; i += 1) await cab('anna@example.com', { action: 'add', receipt: `IOE09123456${10 + i}`, consent: true });
  out = JSON.parse((await cab('anna@example.com', { action: 'add', receipt: 'IOE0912345699', consent: true })).body);
  assert.strictEqual(out.error, 'limit', 'up to 10 cases');

  // reminders from the calculator show up in the cabinet
  const { emailHash } = require('../netlify/functions/lib/crypto');
  memory.set('imverica-reminders:r/aaaaaaaaaaaaaaaaaaaaaaaa', JSON.stringify({ id: 'aaaaaaaaaaaaaaaaaaaaaaaa', kind: 'ead', emailHash: emailHash('anna@example.com', {}), opens: '2030-01-01', deadline: '2030-06-30', remind: ['2029-12-18', '2030-01-01'], sent: [] }));
  out = JSON.parse((await cab('anna@example.com')).body);
  assert.strictEqual(out.reminders.length, 1);
  assert.strictEqual(JSON.parse((await cab('boris@example.com')).body).reminders.length, 0);
  await cab('boris@example.com', { action: 'remove-reminder', id: 'aaaaaaaaaaaaaaaaaaaaaaaa' });
  assert.ok(memory.has('imverica-reminders:r/aaaaaaaaaaaaaaaaaaaaaaaa'), 'another client cannot delete a reminder');
  await cab('anna@example.com', { action: 'remove-reminder', id: 'aaaaaaaaaaaaaaaaaaaaaaaa' });
  assert.ok(!memory.has('imverica-reminders:r/aaaaaaaaaaaaaaaaaaaaaaaa'));

  // ---- daily check: e-mail only on change
  calls.mail.length = 0;
  let r = await cron.run({});
  assert.strictEqual(r.changed, 0);
  assert.ok(r.skipped >= 9, 'real numbers skipped in sandbox');
  statusTitle = 'Case Was Approved';
  r = await cron.run({});
  assert.strictEqual(r.changed, 1);
  assert.strictEqual(calls.mail.length, 2, 'client + owner');
  assert.deepStrictEqual(calls.mail[0].to, ['anna@example.com']);
  assert.match(calls.mail[0].subject, /Дело одобрено/);
  assert.match(calls.mail[0].text, /EAC9999103403/);
  assert.deepStrictEqual(calls.mail[1].to, ['info@imverica.com']);
  r = await cron.run({});
  assert.strictEqual(r.changed, 0, 'no repeat e-mail');

  console.log('qa-uscis-case-status: ok');
})().catch((err) => { console.error(err); process.exit(1); });

// Deadline calculator + reminders QA: USCIS date rules (server and page
// copies agree), sign-up, encryption at rest, e-mails, unsubscribe and the
// daily sender — with Netlify Blobs and Resend stubbed (no network).
const assert = require('assert');
const path = require('path');

const ROOT = path.join(__dirname, '..');
process.chdir(ROOT);
process.env.RESEND_API_KEY = 'qa-not-a-real-key';
process.env.DATA_ENCRYPTION_KEY = 'qa-data-key-0123456789abcdef0123456789abcdef';
process.env.BLOG_ADMIN_SECRET = 'qa-admin-secret';
process.env.SESSION_SECRET = 'qa-session-secret-0123456789abcdef';

const memory = new Map();
const blobsPath = require.resolve('@netlify/blobs');
require.cache[blobsPath] = {
  id: blobsPath, filename: blobsPath, loaded: true,
  exports: {
    connectLambda: () => {},
    getStore: () => ({
      async get(k, o) { const v = memory.get(k); if (v == null) return null; return o && o.type === 'json' ? JSON.parse(v) : v; },
      async set(k, v) { memory.set(k, v); },
      async setJSON(k, v) { memory.set(k, JSON.stringify(v)); },
      async delete(k) { memory.delete(k); },
      async list({ prefix = '' } = {}) { return { blobs: [...memory.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }; }
    })
  }
};

const sent = [];
global.fetch = async (url, init = {}) => {
  if (String(url).includes('api.resend.com')) { sent.push(JSON.parse(init.body)); return { ok: true, status: 200, json: async () => ({ id: 'x' }) }; }
  throw new Error('unexpected fetch ' + url);
};

const { compute } = require('../netlify/functions/lib/deadlines');
const reminders = require('../netlify/functions/reminders');
const cron = require('../netlify/functions/reminders-cron');

(async () => {
  // ---- USCIS date rules
  assert.deepStrictEqual(compute('n400', '2022-03-15', 5).opens, '2026-12-15', 'N-400: 5 years minus 90 days');
  assert.deepStrictEqual(compute('n400', '2024-03-15', 3).opens, '2026-12-15', 'N-400: 3 years minus 90 days');
  assert.deepStrictEqual(compute('i751', '2027-06-30'), { opens: '2027-04-01', deadline: '2027-06-30', remind: ['2027-03-18', '2027-04-01'] });
  assert.deepStrictEqual(compute('ead', '2027-06-30').opens, '2027-01-01', 'EAD: 180 days before');
  assert.deepStrictEqual(compute('i90', '2027-08-31').opens, '2027-02-28', 'I-90: 6 months before (month end)');
  assert.deepStrictEqual(compute('doc', '2027-06-30').remind, ['2027-03-02', '2027-05-01']);
  assert.strictEqual(compute('n400', '2024-02-30'), null, 'invalid date rejected');
  assert.strictEqual(compute('xx', '2024-02-01'), null, 'unknown kind rejected');

  // ---- the page's copy of the rules gives the same dates
  const page = await import(path.join(ROOT, 'astro-site/src/scripts/deadline-rules.mjs'));
  for (const kind of ['n400', 'i751', 'ead', 'i90', 'doc']) {
    for (const d of ['2020-01-31', '2021-02-28', '2024-02-29', '2025-08-31', '2026-12-13', '2027-05-01']) {
      for (const y of [3, 5]) assert.deepStrictEqual(page.compute(kind, d, y), compute(kind, d, y), `page and server agree: ${kind} ${d} ${y}`);
    }
  }

  // ---- sign-up
  const post = (body, origin = 'https://imverica.com') => reminders.handler({ httpMethod: 'POST', headers: { origin, 'x-nf-client-connection-ip': '203.0.113.' + Math.floor(Math.random() * 200) }, body: JSON.stringify(body) });
  let res = await post({ email: 'Client@Example.com', kind: 'ead', date: '2030-06-30', lang: 'ru' });
  let out = JSON.parse(res.body);
  assert.strictEqual(res.statusCode, 200, res.body);
  assert.ok(out.stored && out.opens === '2030-01-01');
  const key = [...memory.keys()].find((k) => k.startsWith('r/'));
  const raw = memory.get(key);
  assert.ok(!raw.includes('client@example.com'), 'e-mail encrypted at rest');
  assert.strictEqual(sent.length, 3, 'confirmation + two owner notes');
  assert.deepStrictEqual(sent[0].to, ['client@example.com']);
  assert.match(sent[0].subject, /Напоминание/);
  assert.match(sent[0].text, /2030-01-01/);
  assert.match(sent[0].text, /не юридическая фирма/);
  assert.match(sent[0].text, /api\/reminders\?action=unsubscribe/);
  assert.deepStrictEqual(sent[1].to, ['info@imverica.com']);
  assert.match(sent[1].text, /client@example\.com/);

  res = await post({ email: 'x@example.com', kind: 'ead', date: '2030-06-30', lang: 'en' }, 'https://evil.example');
  assert.strictEqual(res.statusCode, 403, 'other sites rejected');
  res = await post({ email: 'not-an-email', kind: 'ead', date: '2030-06-30' });
  assert.strictEqual(res.statusCode, 400);
  res = await post({ email: 'x@example.com', kind: 'ead', date: '2030-02-31' });
  assert.strictEqual(res.statusCode, 400);
  const before = sent.length;
  res = await post({ email: 'late@example.com', kind: 'i90', date: '2020-01-01' });
  out = JSON.parse(res.body);
  assert.ok(out.ok && out.stored === false, 'window already open: nothing stored');
  assert.strictEqual(sent.length, before, 'no e-mail when nothing is stored');
  res = await post({ email: 'bot@example.com', kind: 'ead', date: '2030-06-30', website: 'spam' });
  assert.strictEqual(sent.length, before, 'honeypot: no e-mail');

  // ---- daily sender
  sent.length = 0;
  let r = await cron.run({}, '2029-12-17');
  assert.strictEqual(r.sent, 0, 'nothing due yet');
  r = await cron.run({}, '2029-12-18');
  assert.strictEqual(r.sent, 1);
  assert.match(sent[0].subject, /Напоминание/);
  assert.match(sent[0].text, /2030-01-01/);
  r = await cron.run({}, '2029-12-19');
  assert.strictEqual(r.sent, 0, 'same date not sent twice');
  r = await cron.run({}, '2030-01-01');
  assert.strictEqual(r.sent, 1, 'second reminder on the opening day');
  r = await cron.run({}, '2030-02-20');
  assert.strictEqual(r.removed, 1, 'removed 45 days after the last reminder');

  // ---- unsubscribe
  await post({ email: 'bye@example.com', kind: 'i751', date: '2031-06-30', lang: 'es' });
  const id = [...memory.keys()].find((k) => k.startsWith('r/')).slice(2);
  const link = reminders.unsubscribeUrl(id);
  const sig = new URL(link).searchParams.get('sig');
  res = await reminders.handler({ httpMethod: 'GET', headers: {}, queryStringParameters: { action: 'unsubscribe', id, sig: 'x'.repeat(sig.length) } });
  assert.ok(memory.has('r/' + id), 'bad signature keeps the reminder');
  res = await reminders.handler({ httpMethod: 'GET', headers: {}, queryStringParameters: { action: 'unsubscribe', id, sig } });
  assert.ok(!memory.has('r/' + id), 'unsubscribe deletes it');
  assert.match(res.body, /Recordatorios cancelados/);

  console.log('qa-reminders: ok');
})().catch((err) => { console.error(err); process.exit(1); });

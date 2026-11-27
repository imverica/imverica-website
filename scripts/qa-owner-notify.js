// Owner e-mails for portal activity (netlify/functions/lib/owner-notify.js):
// a first sign-up and every document upload reach both inboxes; a returning
// or pre-existing client does not trigger a sign-up e-mail; no file contents
// are sent; a failing e-mail service never breaks the client's action.
const assert = require('assert');
const path = require('path');

process.env.RESEND_API_KEY = 'qa-not-a-real-key';
const blobsPath = require.resolve('@netlify/blobs');
const memory = new Map();
require.cache[blobsPath] = {
  id: blobsPath, filename: blobsPath, loaded: true,
  exports: { getStore: () => ({ async get(k) { return memory.get(k) || null; }, async set(k, v) { memory.set(k, v); } }) }
};
const sent = [];
let failNext = false;
global.fetch = async (url, init) => {
  assert.ok(String(url).startsWith('https://api.resend.com'), 'only Resend may be called');
  if (failNext) { failNext = false; throw new Error('network down'); }
  sent.push(JSON.parse(init.body));
  return { ok: true, status: 200 };
};
const notifyPath = path.join(__dirname, '..', 'netlify', 'functions', 'lib', 'owner-notify.js');
const { notifyNewSignUp, notifyUpload, OWNER_INBOXES } = require(notifyPath);

(async () => {
  assert.deepStrictEqual([...OWNER_INBOXES].sort(), ['imverica@gmail.com', 'info@imverica.com']);

  assert.strictEqual(await notifyNewSignUp('new.client@example.com', 'code'), true);
  assert.strictEqual(sent.length, 1);
  assert.deepStrictEqual([...sent[0].to].sort(), ['imverica@gmail.com', 'info@imverica.com']);
  assert.match(sent[0].subject, /New portal sign-up — new\.client@example\.com/);
  assert.strictEqual(sent[0].reply_to, 'new.client@example.com');

  assert.strictEqual(await notifyNewSignUp('new.client@example.com', 'code'), false, 'second sign-in must not e-mail again');
  assert.strictEqual(await notifyNewSignUp('old.client@example.com', 'google', { known: true }), false, 'existing account must not e-mail');
  assert.strictEqual(await notifyNewSignUp('old.client@example.com', 'google'), false, 'existing account is remembered');
  assert.strictEqual(sent.length, 1);
  assert.ok(![...memory.keys()].some((k) => k.includes('@')), 'only a hash of the address is stored');

  await notifyUpload({ email: 'new.client@example.com', orderId: 'general', fileName: 'passport.pdf', size: 204800 });
  const up = sent[1];
  assert.match(up.subject, /Document uploaded — new\.client@example\.com · passport\.pdf/);
  assert.match(up.text, /personal documents \(no request yet\)/);
  assert.match(up.text, /200 KB/);
  assert.ok(!('attachments' in up), 'the file must not be attached');

  failNext = true;
  assert.strictEqual(await notifyUpload({ email: 'x@example.com', orderId: 'IMVERICA-1', fileName: 'a.pdf', size: 1 }), false, 'a failed e-mail must not throw');

  delete process.env.RESEND_API_KEY;
  assert.strictEqual(await notifyNewSignUp('another@example.com', 'code'), false, 'no Resend key: nothing is sent');

  console.log('owner notify QA passed: sign-up once per client, uploads always, both inboxes, no attachments, failures swallowed');
})().catch((err) => { console.error('owner notify QA failed:', err.message); process.exit(1); });

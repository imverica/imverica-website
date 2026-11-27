/**
 * Short e-mails to the owner's two inboxes about client activity that does
 * not create a request on its own: a new portal sign-up and a document
 * upload. Sent through Resend like the intake e-mails.
 *
 * Never throws and never blocks a client action for long: a failed or slow
 * e-mail is logged and dropped. The e-mail carries no document contents,
 * only who did what and where to find it.
 */
const crypto = require('crypto');

const OWNER_INBOXES = (process.env.OWNER_NOTIFY_TO || 'info@imverica.com,imverica@gmail.com')
  .split(',').map((s) => s.trim()).filter(Boolean);
const FROM = process.env.OTP_FROM_EMAIL || 'Imverica Legal Solutions <info@imverica.com>';
const SITE = () => process.env.URL || 'https://imverica.com';

function pacificTime(date = new Date()) {
  return date.toLocaleString('en-US', { timeZone: 'America/Los_Angeles', dateStyle: 'medium', timeStyle: 'short' }) + ' PT';
}

async function notifyOwners({ subject, text, replyTo }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to: OWNER_INBOXES, reply_to: replyTo || undefined, subject, text }),
      signal: AbortSignal.timeout(5000)
    });
    if (!res.ok) console.error('owner-notify: Resend answered', res.status);
    return res.ok;
  } catch (err) {
    console.error('owner-notify failed:', err && err.message ? err.message : err);
    return false;
  }
}

/**
 * True the first time this e-mail signs in to the portal. Remembers only a
 * hash of the address. If storage is unavailable it returns false, so a
 * storage problem never spams the inboxes.
 */
async function isFirstSignIn(email) {
  let store;
  try { store = require('@netlify/blobs').getStore('imverica-signups'); } catch { return false; }
  const key = 'seen/' + crypto.createHash('sha256').update(String(email).toLowerCase()).digest('hex');
  try {
    if (await store.get(key)) return false;
    await store.set(key, new Date().toISOString());
    return true;
  } catch (err) {
    console.error('owner-notify: sign-up check failed:', err && err.message ? err.message : err);
    return false;
  }
}

/**
 * E-mail the owner when a client signs in to the portal for the first time.
 * `known` marks an account that already existed before this check was added
 * (it has a saved profile): it is remembered without an e-mail.
 */
async function notifyNewSignUp(email, method, { known = false } = {}) {
  if (!(await isFirstSignIn(email)) || known) return false;
  return notifyOwners({
    subject: `[Imverica] New portal sign-up — ${email}`,
    replyTo: email,
    text: [
      'A new client created a portal account.',
      '',
      `Client: ${email}`,
      `Signed in with: ${method === 'google' ? 'Google' : 'e-mail code'}`,
      `When: ${pacificTime()}`,
      '',
      'They have not necessarily sent a request yet. Reply to this e-mail to write to them.',
      `Admin console: ${SITE()}/admin.html`
    ].join('\n')
  });
}

/** E-mail the owner when a client uploads a document. */
async function notifyUpload({ email, orderId, fileName, size, driveLink }) {
  const where = !orderId || orderId === 'general' ? 'personal documents (no request yet)' : `request ${orderId}`;
  const kb = Math.max(1, Math.round((Number(size) || 0) / 1024));
  return notifyOwners({
    subject: `[Imverica] Document uploaded — ${email} · ${fileName}`,
    replyTo: email,
    text: [
      'A client uploaded a document in the portal.',
      '',
      `Client: ${email}`,
      `File: ${fileName} (${kb} KB)`,
      `Saved to: ${where}`,
      `When: ${pacificTime()}`,
      ...(driveLink ? [`Google Drive copy: ${driveLink}`] : []),
      '',
      'The file itself is not attached to this e-mail.',
      `Admin console: ${SITE()}/admin.html`
    ].join('\n')
  });
}

module.exports = { notifyOwners, notifyNewSignUp, notifyUpload, isFirstSignIn, OWNER_INBOXES };

/**
 * Daily trigger for the blog (schedule in netlify.toml). Scheduled functions
 * stop after 30 seconds, so this only starts blog-generate-background, which
 * has 15 minutes to write, check, store and share the post.
 * Set BLOG_GENERATE=off to pause the blog without a code change.
 * Every run leaves a "cron-last" note in the blog store; if the generator
 * could not be started, both owner inboxes get an e-mail.
 */
const { adminSig } = require('./lib/blog-admin');
const { siteOrigin } = require('./lib/site-origin');
const { connect, note } = require('./lib/blog-store');
const { notifyOwners } = require('./lib/owner-notify');

exports.handler = async (event) => {
  connect(event);
  if (String(process.env.BLOG_GENERATE || '').toLowerCase() === 'off') {
    await note('cron-last', { paused: true });
    return { statusCode: 200, body: 'paused' };
  }
  const url = `${siteOrigin()}/.netlify/functions/blog-generate-background`;
  const key = adminSig('generate', 'all', 'cron');
  let status = 0;
  let error = '';
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'x-blog-key': key }, signal: AbortSignal.timeout(10000) });
    status = res.status;
  } catch (err) {
    error = String((err && err.message) || err).slice(0, 300);
  }
  console.log('blog-cron: generator', url, status, error);
  await note('cron-last', { url, status, error, hasKey: Boolean(key) });
  if (status !== 202) {
    await notifyOwners({
      subject: 'Blog: today\'s post was not started',
      text: `The daily blog trigger could not start the post generator.\n\nAddress: ${url}\nAnswer: ${status || 'none'} ${error}\nSigning key available: ${key ? 'yes' : 'no (ANTHROPIC_API_KEY / BLOG_ADMIN_SECRET missing)'}`
    });
  }
  return { statusCode: 200, body: status === 202 ? 'started' : 'not started' };
};

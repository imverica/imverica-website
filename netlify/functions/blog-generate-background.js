/**
 * Writes one blog post (lib/blog-generator.js). Background function: it may
 * run up to 15 minutes. Started by blog-cron with a signed key; anything else
 * is ignored, so outsiders cannot make it spend API credits.
 * Leaves a "bg-last" note in the blog store at the start and at the end of
 * every run (no secrets), and e-mails the owner if the run crashes.
 */
const { checkSig } = require('./lib/blog-admin');
const { generateNext } = require('./lib/blog-generator');
const { connect, note } = require('./lib/blog-store');
const { notifyOwners } = require('./lib/owner-notify');

exports.handler = async (event) => {
  connect(event);
  const headers = event.headers || {};
  const keyOk = checkSig('generate', 'all', 'cron', headers['x-blog-key'] || headers['X-Blog-Key']);
  const hasSecret = Boolean(process.env.BLOG_ADMIN_SECRET || process.env.ANTHROPIC_API_KEY);
  if (!keyOk) {
    console.warn('blog-generate: refused (bad key)');
    await note('bg-refused', { hasSecret, gotKey: Boolean(headers['x-blog-key']) });
    return { statusCode: 403 };
  }
  await note('bg-last', { stage: 'started' });
  try {
    const result = await generateNext();
    console.log('blog-generate:', JSON.stringify(result).slice(0, 800));
    await note('bg-last', { stage: 'finished', ok: result.ok, reason: result.reason || '', url: result.url || '', plan: result.plan || '' });
  } catch (err) {
    const message = String((err && err.message) || err).slice(0, 500);
    console.error('blog-generate failed:', message);
    await note('bg-last', { stage: 'crashed', error: message });
    await notifyOwners({ subject: 'Blog: today\'s post failed', text: `The blog generator stopped with an error, so nothing was published.\n\n${message}` });
  }
  return { statusCode: 202 };
};

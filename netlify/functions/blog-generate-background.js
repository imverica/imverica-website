/**
 * Writes one blog post (lib/blog-generator.js). Background function: it may
 * run up to 15 minutes. Started by blog-cron (signed key, or a one-time
 * ticket left in the blog store) or by the "Blog: write a post now" GitHub
 * workflow (ticket); anything else is ignored, so outsiders cannot make it
 * spend API credits.
 * Leaves a "bg-last" note in the blog store at the start and at the end of
 * every run (no secrets), and e-mails the owner if the run crashes.
 */
const { checkSig } = require('./lib/blog-admin');
const { generateNext } = require('./lib/blog-generator');
const { connect, note, useRunTicket } = require('./lib/blog-store');
const { notifyOwners } = require('./lib/owner-notify');

exports.handler = async (event) => {
  connect(event);
  const headers = event.headers || {};
  // Accepted with the signed key or with a one-time ticket from the store.
  const sigOk = checkSig('generate', 'all', 'cron', headers['x-blog-key'] || headers['X-Blog-Key']);
  const keyOk = sigOk || await useRunTicket(headers['x-blog-ticket'] || headers['X-Blog-Ticket']);
  const hasSecret = Boolean(process.env.BLOG_ADMIN_SECRET || process.env.ANTHROPIC_API_KEY);
  if (!keyOk) {
    console.warn('blog-generate: refused (bad key)');
    await note('bg-refused', { hasSecret, gotKey: Boolean(headers['x-blog-key']), gotTicket: Boolean(headers['x-blog-ticket']) });
    return { statusCode: 403 };
  }
  const by = sigOk ? 'key' : 'ticket';
  await note('bg-last', { stage: 'started', by });
  try {
    const result = await generateNext();
    console.log('blog-generate:', JSON.stringify(result).slice(0, 800));
    await note('bg-last', { stage: 'finished', by, ok: result.ok, reason: result.reason || '', url: result.url || '', plan: result.plan || '' });
  } catch (err) {
    const message = String((err && err.message) || err).slice(0, 500);
    console.error('blog-generate failed:', message);
    await note('bg-last', { stage: 'crashed', by, error: message });
    await notifyOwners({ subject: 'Blog: today\'s post failed', text: `The blog generator stopped with an error, so nothing was published.\n\n${message}` });
  }
  return { statusCode: 202 };
};

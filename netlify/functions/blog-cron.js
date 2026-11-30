/**
 * Daily trigger for the blog (schedule in netlify.toml). Scheduled functions
 * stop after 30 seconds, so this only starts blog-generate-background, which
 * has 15 minutes to write, check, store and share the post.
 * Set BLOG_GENERATE=off to pause the blog without a code change.
 */
const { adminSig } = require('./lib/blog-admin');
const { siteOrigin } = require('./lib/site-origin');

exports.handler = async () => {
  if (String(process.env.BLOG_GENERATE || '').toLowerCase() === 'off') return { statusCode: 200, body: 'paused' };
  const origin = siteOrigin();
  try {
    const res = await fetch(`${origin}/.netlify/functions/blog-generate-background`, {
      method: 'POST',
      headers: { 'x-blog-key': adminSig('generate', 'all', 'cron') },
      signal: AbortSignal.timeout(10000)
    });
    console.log('blog-cron: started generator', res.status);
    return { statusCode: 200, body: 'started' };
  } catch (err) {
    console.error('blog-cron:', err.message);
    return { statusCode: 200, body: 'not started' };
  }
};

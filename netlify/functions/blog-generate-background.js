/**
 * Writes one blog post (lib/blog-generator.js). Background function: it may
 * run up to 15 minutes. Started by blog-cron with a signed key; anything else
 * is ignored, so outsiders cannot make it spend API credits.
 */
const { checkSig } = require('./lib/blog-admin');
const { generateNext } = require('./lib/blog-generator');
const { connect } = require('./lib/blog-store');

exports.handler = async (event) => {
  const headers = event.headers || {};
  if (!checkSig('generate', 'all', 'cron', headers['x-blog-key'] || headers['X-Blog-Key'])) {
    console.warn('blog-generate: refused (bad key)');
    return { statusCode: 403 };
  }
  connect(event);
  try {
    const result = await generateNext();
    console.log('blog-generate:', JSON.stringify(result).slice(0, 800));
  } catch (err) {
    console.error('blog-generate failed:', err && err.message ? err.message : err);
  }
  return { statusCode: 202 };
};

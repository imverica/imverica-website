// Removes one blog post from the live blog (Netlify Blobs store
// "imverica-blog"): deletes the post record and its entry in the index, so
// the page, the lists, the homepage block and the sitemap no longer show it.
// Prints the post's Facebook/Instagram ids (those posts are removed by hand).
// Usage: node scripts/blog-remove-post.js <lang> <slug>   (or: all -)
// Needs NETLIFY_AUTH_TOKEN and NETLIFY_SITE_ID.
const { getStore } = require('@netlify/blobs');

(async () => {
  const [lang, slug] = process.argv.slice(2);
  if (lang === 'all') {
    // Every post in the index; pause placeholders (not in the index) stay.
    const s = getStore({ name: 'imverica-blog', siteID: process.env.NETLIFY_SITE_ID, token: process.env.NETLIFY_AUTH_TOKEN });
    const index = (await s.get('index', { type: 'json' })) || [];
    for (const p of index) {
      const post = await s.get(`post/${p.lang}/${p.slug}`, { type: 'json' });
      const social = post && post.social ? JSON.stringify({ facebook: post.social.facebook && post.social.facebook.id, instagram: post.social.instagram && post.social.instagram.id }) : '';
      await s.delete(`post/${p.lang}/${p.slug}`);
      console.log('removed', p.lang, p.slug, social);
    }
    await s.setJSON('index', []);
    console.log(`removed all; index ${index.length} -> 0`);
    return;
  }
  if (!/^(en|ru|uk|es)$/.test(lang || '') || !/^[a-z0-9-]{3,120}$/.test(slug || '')) throw new Error('usage: <lang> <slug>');
  const s = getStore({ name: 'imverica-blog', siteID: process.env.NETLIFY_SITE_ID, token: process.env.NETLIFY_AUTH_TOKEN });
  const key = `post/${lang}/${slug}`;
  const post = await s.get(key, { type: 'json' });
  if (process.env.POST_MODE === 'hide') {
    // Reversible: the post stays in storage with status "hidden" and leaves
    // every public list; set it back to "published" to show it again.
    if (!post) throw new Error('post not found');
    post.status = 'hidden';
    post.statusChangedAt = new Date().toISOString();
    await s.setJSON(key, post);
    const index = (await s.get('index', { type: 'json' })) || [];
    for (const p of index) if (p.lang === lang && p.slug === slug) p.status = 'hidden';
    await s.setJSON('index', index);
    console.log('hidden:', lang, slug, '|', post.title);
    return;
  }
  console.log('post found:', Boolean(post), post ? post.title : '');
  if (post && post.social) console.log('social ids:', JSON.stringify({ facebook: post.social.facebook && post.social.facebook.id, instagram: post.social.instagram && post.social.instagram.id }));
  const index = (await s.get('index', { type: 'json' })) || [];
  const left = index.filter((p) => !(p.lang === lang && p.slug === slug));
  await s.setJSON('index', left);
  await s.delete(key);
  console.log(`removed; index ${index.length} -> ${left.length}`);
})().catch((err) => { console.error('remove failed:', err.message); process.exit(1); });

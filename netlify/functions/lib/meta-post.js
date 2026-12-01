/**
 * Shares a published blog post to the Imverica Facebook Page and Instagram
 * account through the Meta Graph API. Does nothing unless the keys are set:
 *   META_PAGE_ID, META_PAGE_ACCESS_TOKEN   Facebook Page feed (link post)
 *   META_IG_USER_ID                        Instagram business account linked
 *                                          to that Page (image + caption)
 *   META_GRAPH_VERSION                     optional, default v23.0
 * Never throws: each network gets { ok, id } or { ok: false, error }.
 */
const GRAPH = () => `https://graph.facebook.com/${process.env.META_GRAPH_VERSION || 'v23.0'}`;

async function graphPost(path, params) {
  const res = await fetch(`${GRAPH()}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params).toString(),
    signal: AbortSignal.timeout(20000)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error((data.error && data.error.message) || `HTTP ${res.status}`);
  return data;
}

async function graphGet(path, params) {
  const res = await fetch(`${GRAPH()}/${path}?${new URLSearchParams(params)}`, { signal: AbortSignal.timeout(15000) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error((data.error && data.error.message) || `HTTP ${res.status}`);
  return data;
}

/**
 * Page posts need a Page access token. If META_PAGE_ACCESS_TOKEN holds the
 * admin's user token instead (Instagram accepts either), ask Graph for the
 * Page's own token. Also reports which kind of token was stored.
 */
async function pageToken(page, token) {
  let kind = 'unknown';
  try { kind = (await graphGet('me', { fields: 'id', access_token: token })).id === page ? 'page' : 'user'; } catch { /* keep unknown */ }
  if (kind === 'page') return { token, kind };
  try {
    const data = await graphGet(page, { fields: 'access_token', access_token: token });
    if (data.access_token) return { token: data.access_token, kind };
  } catch { /* fall back to the stored token */ }
  return { token, kind };
}

async function shareToFacebook({ message, link }) {
  const page = process.env.META_PAGE_ID;
  const stored = process.env.META_PAGE_ACCESS_TOKEN;
  if (!page || !stored) return { ok: false, skipped: true };
  const { token, kind } = await pageToken(page, stored);
  try {
    const data = await graphPost(`${page}/feed`, { message, link, access_token: token });
    return { ok: true, id: data.id, tokenKind: kind };
  } catch (err) {
    return { ok: false, error: String(err.message || err).slice(0, 200), tokenKind: kind };
  }
}

async function shareToInstagram({ caption, imageUrl }) {
  const ig = process.env.META_IG_USER_ID;
  const token = process.env.META_PAGE_ACCESS_TOKEN;
  if (!ig || !token) return { ok: false, skipped: true };
  try {
    const container = await graphPost(`${ig}/media`, { image_url: imageUrl, caption, access_token: token });
    // The container is processed asynchronously; publishing too early fails.
    let lastErr;
    for (let i = 0; i < 6; i++) {
      await new Promise((r) => setTimeout(r, i === 0 ? 3000 : 5000));
      try {
        const done = await graphPost(`${ig}/media_publish`, { creation_id: container.id, access_token: token });
        return { ok: true, id: done.id };
      } catch (err) { lastErr = err; }
    }
    throw lastErr || new Error('not published');
  } catch (err) {
    return { ok: false, error: String(err.message || err).slice(0, 200) };
  }
}

async function shareEverywhere({ message, link, caption, imageUrl }) {
  const [facebook, instagram] = await Promise.all([
    shareToFacebook({ message, link }),
    shareToInstagram({ caption, imageUrl })
  ]);
  return { facebook, instagram };
}

module.exports = { shareToFacebook, shareToInstagram, shareEverywhere };

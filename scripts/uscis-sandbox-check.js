// Checks the USCIS Case Status API sandbox with the keys in the
// environment (GitHub secrets USCIS_CLIENT_ID / USCIS_CLIENT_SECRET).
// Prints only mock sandbox data and HTTP codes, never the keys or token.
// Usage: node scripts/uscis-sandbox-check.js [RECEIPT ...]
const { caseStatus, token, base } = require('../netlify/functions/lib/uscis-case-status');

(async () => {
  console.log('base:', base());
  try {
    await token();
    console.log('token: ok');
  } catch (err) {
    console.log('token: FAILED', err.code || '', err.status || '', err.message);
    process.exit(1);
  }
  const receipts = process.argv.slice(2);
  if (!receipts.length) console.log('no receipt numbers given');
  for (const r of receipts) {
    await new Promise((ok) => setTimeout(ok, 2500)); // sandbox spike limit
    const out = await caseStatus(r);
    if (!out.ok) { console.log(`${r}: ${out.error} http=${out.http}${out.message ? ' ' + JSON.stringify(out.message).slice(0, 200) : ''}`); continue; }
    const s = out.status;
    console.log(`${r}: ${s.form} | ${s.title.en} | modified ${s.modified} | history ${s.history.length} | es: ${s.title.es ? 'yes' : 'no'}`);
    console.log('   ', (s.text.en || '').slice(0, 220));
  }
})();

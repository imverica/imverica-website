/**
 * USCIS timing rules behind the deadline calculator and reminders. Only the
 * dates USCIS publishes for when a form may be filed; no eligibility
 * decision of any kind (USCIS decides that).
 *
 *   n400  N-400 may be filed up to 90 days before the permanent-resident
 *         anniversary (5 years, or 3 years for spouses of U.S. citizens).
 *         USCIS Early Filing Calculator.
 *   i751  I-751 (joint) is filed in the 90 days before the conditional
 *         green card expires.
 *   ead   I-765 renewal may be filed up to 180 days before the current
 *         EAD expires.
 *   i90   I-90 renewal when the 10-year card expires within 6 months.
 *   doc   any other expiring document (U4U parole, TPS-based EAD, advance
 *         parole…): reminders 120 and 60 days before it expires.
 */
const KINDS = ['n400', 'i751', 'ead', 'i90', 'doc'];

const parse = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (d.getUTCMonth() !== +m[2] - 1 || d.getUTCFullYear() < 1990 || d.getUTCFullYear() > 2100) return null;
  return d;
};
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (d, n) => new Date(d.getTime() + n * 86400000);
function addMonths(d, n) {
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + n;
  const day = d.getUTCDate();
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(day, last)));
}
const addYears = (d, n) => addMonths(d, 12 * n);

/**
 * { opens, deadline?, remind: [iso…] } for a kind and its date, or null.
 * opens = first day USCIS accepts the filing (for "doc": the expiry date).
 */
function compute(kind, date, years = 5) {
  const d = parse(date);
  if (!d || !KINDS.includes(kind)) return null;
  let opens;
  let deadline = null;
  if (kind === 'n400') opens = addDays(addYears(d, years === 3 ? 3 : 5), -90);
  else if (kind === 'i751') { opens = addDays(d, -90); deadline = d; }
  else if (kind === 'ead') { opens = addDays(d, -180); deadline = d; }
  else if (kind === 'i90') { opens = addMonths(d, -6); deadline = d; }
  else { return { opens: iso(d), deadline: iso(d), remind: [iso(addDays(d, -120)), iso(addDays(d, -60))] }; }
  const before = kind === 'n400' ? 30 : 14;
  return { opens: iso(opens), deadline: deadline ? iso(deadline) : null, remind: [iso(addDays(opens, -before)), iso(opens)] };
}

module.exports = { KINDS, compute, parse, iso, addDays, addMonths, addYears };

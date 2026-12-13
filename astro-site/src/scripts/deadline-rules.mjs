// The page's copy of netlify/functions/lib/deadlines.js (USCIS filing
// windows). scripts/qa-reminders.js checks that both give the same dates.
export const KINDS = ['n400', 'i751', 'ead', 'i90', 'doc'];

export function parse(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (d.getUTCMonth() !== +m[2] - 1 || d.getUTCFullYear() < 1990 || d.getUTCFullYear() > 2100) return null;
  return d;
}
export const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (d, n) => new Date(d.getTime() + n * 86400000);
function addMonths(d, n) {
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + n;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), last)));
}
const addYears = (d, n) => addMonths(d, 12 * n);

export function compute(kind, date, years = 5) {
  const d = parse(date);
  if (!d || !KINDS.includes(kind)) return null;
  let opens;
  let deadline = null;
  if (kind === 'n400') opens = addDays(addYears(d, years === 3 ? 3 : 5), -90);
  else if (kind === 'i751') { opens = addDays(d, -90); deadline = d; }
  else if (kind === 'ead') { opens = addDays(d, -180); deadline = d; }
  else if (kind === 'i90') { opens = addMonths(d, -6); deadline = d; }
  else return { opens: iso(d), deadline: iso(d), remind: [iso(addDays(d, -120)), iso(addDays(d, -60))] };
  const before = kind === 'n400' ? 30 : 14;
  return { opens: iso(opens), deadline: deadline ? iso(deadline) : null, remind: [iso(addDays(opens, -before)), iso(opens)] };
}

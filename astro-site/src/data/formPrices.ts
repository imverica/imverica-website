/**
 * "From $X" prices for form pages, taken from the price list
 * (src/data/pricing.ts) so the two never disagree. A page is matched to a
 * price-list form code by its address (without the /ru, /ua, /mx prefix).
 * Pages without a published price show no box.
 */
import { CATEGORIES, uscisFee, type Row, type UscisFee } from '~/data/pricing';

export const SLUG_TO_CODE: Record<string, string> = {
  '/ar-11-change-of-address': 'AR-11',
  '/arts-gs-incorporation': 'ARTS-GS',
  '/si-550-corporation-statement': 'SI-550',
  '/california-expungement': 'CR-180',
  '/california-probate': 'DE-111',
  '/california-unlawful-detainer': 'UD-105',
  '/demand-letter': 'DEMAND',
  '/ej-001-abstract-of-judgment': 'WG-001',
  '/wg-001-wage-garnishment': 'WG-001',
  '/fbn-dba': 'FBN',
  '/fl-100-divorce': 'FL-100',
  '/fl-150-income-expense-declaration': 'FL-150',
  '/fl-160-property-declaration': 'FL-150',
  '/fl-300-request-for-order': 'FL-300',
  '/i-130-family-petition': 'I-130',
  '/i-131-travel-document': 'I-131',
  '/i-485-help': 'I-485',
  '/i-589-asylum-help': 'I-589',
  '/i-693-medical-examination': 'I-693',
  '/i-751-remove-conditions': 'I-751',
  '/i-765-work-permit-help': 'I-765',
  '/i-824-action-on-approved-application': 'I-824',
  '/i-864-affidavit-of-support': 'I-864',
  '/i-90-green-card-renewal': 'I-90',
  '/llc-1-form-an-llc': 'LLC-1',
  '/llc-12-statement-of-information': 'LLC-12',
  '/llc-1a-foreign-llc': 'LLC-1A',
  '/n-400-citizenship-help': 'N-400',
  '/operating-agreement': 'OA',
  '/sc-100-plaintiff-claim': 'SC-100',
  '/ss-4-ein': 'SS-4'
};

const rowsFor = (code: string): Row[] =>
  CATEGORIES.flatMap((c) => c.rows).filter((r) => r.formCode === code && r.price !== 'quote');

export interface FormPrice { code: string; amount: number; from: boolean; fee: UscisFee | null }

/** Lowest published price for a form code; "from" when there are several. */
export function formPrice(code: string): FormPrice | null {
  const rows = rowsFor(code);
  if (!rows.length) return null;
  const amounts = rows.map((r) => (r.price as { amount: number }).amount);
  const amount = Math.min(...amounts);
  const fee = rows.map((r) => uscisFee(r)).find(Boolean) || null;
  return { code, amount, from: rows.length > 1 || rows.some((r) => (r.price as { from?: boolean }).from || (r.price as { to?: number }).to), fee };
}

/** Price for the page at this address, or null. */
export function priceForPath(pathname: string): FormPrice | null {
  const slug = ('/' + pathname.replace(/^\/(ru|ua|mx)(?=\/)/, '').replace(/^\/+|\/+$/g, '')).replace(/^\/$/, '/');
  const code = SLUG_TO_CODE[slug];
  return code ? formPrice(code) : null;
}

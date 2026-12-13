/**
 * Published flat fees — extracted VERBATIM from the pricing page
 * (src/pages/pricing.astro). This module exists so tiles/cards can show
 * "From $X" without duplicating numbers by hand. If a price is not listed
 * here, the tile simply shows no price — never invent one.
 *
 * Government filing fees are always separate (stated on the pricing page).
 */

import { formPrice, SLUG_TO_CODE } from '~/data/formPrices';

export interface PublishedPrice {
  amount: number;
  from?: boolean; // "from $X" on the pricing page
}

export const PRICES: Record<string, PublishedPrice> = {
  // USCIS / immigration
  'I-90': { amount: 199 },
  'I-765': { amount: 199 },
  'I-131': { amount: 179 },
  'I-864': { amount: 199 },
  'I-693': { amount: 129 },
  'G-639': { amount: 149 },
  'AR-11': { amount: 79 },
  'I-130': { amount: 499 },
  'I-485': { amount: 999 },
  'I-751': { amount: 899 },
  'N-400': { amount: 469 },
  'I-824': { amount: 249 },
  'I-589': { amount: 1599, from: true },
  // California courts
  'FL-100': { amount: 799, from: true },
  'FL-300': { amount: 349 },
  'FL-150': { amount: 199 },
  'FL-160': { amount: 199 },
  'SC-100': { amount: 249 },
  'NC-100': { amount: 399, from: true }, // name change petition packet (NC-100/110/120/130)
  'WG-001': { amount: 199 },
  'EJ-001': { amount: 199 },
  'DE-111': { amount: 799, from: true },
  'CR-180': { amount: 449, from: true },
  'CR-181': { amount: 449, from: true },
  'DEMAND': { amount: 149 },
  // Business
  'LLC-1': { amount: 199 },
  'LLC-12': { amount: 129 },
  'SS-4': { amount: 99 },
  'FBN': { amount: 129 },
  'DBA': { amount: 129 },
  'ARTS': { amount: 549 } // corporation package (ARTS-GS + SI-550 + EIN + bylaws)
};

const TITLE_ALIASES: Record<string, string> = {
  'FBN | DBA': 'FBN',
  'Demand Letter': 'DEMAND'
};

const FROM: Record<string, string> = { en: 'from', ru: 'от', uk: 'від', es: 'desde' };

/**
 * Price label for a tile: by the form code in its title ("I-485 — …"), the
 * ?form= code in its link, or the form page it links to. The price list
 * (src/data/pricing.ts, via formPrice) wins over the older table above, so
 * tiles, form pages and the pricing page show the same amount.
 */
export function priceForTitle(title: string, href = '', lang = 'en'): string | null {
  const t = String(title || '').trim();
  const codes: string[] = [];
  if (TITLE_ALIASES[t]) codes.push(TITLE_ALIASES[t]);
  codes.push((t.split('—')[0] || '').trim().toUpperCase());
  const formParam = String(href).match(/[?&]form=([A-Za-z0-9-]+)/);
  if (formParam) codes.push(formParam[1].toUpperCase());
  const path = String(href).split(/[?#]/)[0].replace(/^\/(ru|ua|mx)(?=\/)/, '').replace(/\/+$/, '');
  if (SLUG_TO_CODE[path]) codes.push(SLUG_TO_CODE[path]);
  for (const code of codes) {
    const fp = code ? formPrice(code) : null;
    const hit = fp ? { amount: fp.amount, from: fp.from } : PRICES[code];
    if (hit) return `${hit.from ? FROM[lang] + ' ' : ''}$${hit.amount.toLocaleString('en-US')}`;
  }
  return null;
}


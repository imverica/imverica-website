/**
 * What the blog writes about, and where.
 *
 * Immigration track: USCIS forms, offered statewide (immigration consultant
 * registration covers all of California), so it rotates through every city
 * in data/california-cities.json.
 *
 * LDA track: California court forms. The Legal Document Assistant
 * registration is in Sacramento County, so these posts name only Sacramento
 * County cities.
 *
 * Each topic gives the official sources the post must cite and the site page
 * it may link to. Posts describe what a form is and what is usually
 * gathered; they never tell a reader which form to file.
 */
const CITIES = require('../data/california-cities.json');

const USCIS = (form) => `https://www.uscis.gov/${form.toLowerCase()}`;

const IMMIGRATION_TOPICS = [
  { id: 'i-130-documents', form: 'I-130', page: '/i-130-family-petition', angle: 'what the I-130 family petition is, which relationships it covers, and the civil documents families usually gather (birth and marriage certificates, proof of the petitioner’s status, translations)', sources: [USCIS('I-130')] },
  { id: 'i-485-checklist', form: 'I-485', page: '/i-485-help', angle: 'what an adjustment of status package usually contains (I-485 with supporting forms such as I-864 and I-693), the civil documents and photos commonly gathered, and how the USCIS biometrics step works', sources: [USCIS('I-485')] },
  { id: 'i-765-work-permit', form: 'I-765', page: '/i-765-work-permit-help', angle: 'what the I-765 work permit application is, the difference between an initial application and a renewal, the eligibility category code the applicant enters from the official instructions, and the documents usually attached', sources: [USCIS('I-765')] },
  { id: 'i-90-green-card', form: 'I-90', page: '/i-90-green-card-renewal', angle: 'renewing or replacing a green card with Form I-90: the common reasons listed in the form, what is usually gathered, and online versus paper filing', sources: [USCIS('I-90')] },
  { id: 'n-400-citizenship', form: 'N-400', page: '/n-400-citizenship-help', angle: 'the N-400 naturalization application: the information it asks for (addresses, travel, employment history), documents commonly gathered, and what the interview and civics test involve', sources: [USCIS('N-400'), 'https://www.uscis.gov/citizenship/find-study-materials-and-resources'] },
  { id: 'i-751-conditions', form: 'I-751', page: '/i-751-remove-conditions', angle: 'removing conditions on a two-year green card with Form I-751: the 90-day filing window described by USCIS, joint filing versus a waiver request, and the kinds of joint-life evidence couples usually collect', sources: [USCIS('I-751')] },
  { id: 'i-131-travel', form: 'I-131', page: '/i-131-travel-document', angle: 'Form I-131 travel documents: the difference between advance parole, a reentry permit and a refugee travel document, as USCIS describes them, and what applicants usually prepare', sources: [USCIS('I-131')] },
  { id: 'i-864-sponsor', form: 'I-864', page: '/i-864-affidavit-of-support', angle: 'the I-864 affidavit of support: who signs it, the income documents sponsors usually gather (tax transcripts, W-2s, pay stubs), and when a joint sponsor or household member (I-864A) appears', sources: [USCIS('I-864')] },
  { id: 'i-912-fee-waiver', form: 'I-912', page: '/i-912-fee-waiver', angle: 'the I-912 fee waiver request: which USCIS forms it can be used with according to the official instructions, and the three bases it lists (means-tested benefit, income, financial hardship) with the proof usually attached', sources: [USCIS('I-912')] },
  { id: 'i-821d-daca', form: 'I-821D', page: '/i-821d-daca', angle: 'DACA renewal paperwork: Form I-821D with I-765 and the worksheet, the timing USCIS suggests for renewals, and how to check the current status of the program on the official page', sources: [USCIS('I-821D'), 'https://www.uscis.gov/DACA'] },
  { id: 'n-600-certificate', form: 'N-600', page: '/n-600-certificate-of-citizenship', angle: 'the N-600 certificate of citizenship: what the certificate proves, and the parent and child documents usually gathered (birth certificates, parents’ naturalization or citizenship proof)', sources: [USCIS('N-600')] },
  { id: 'n-565-replacement', form: 'N-565', page: '/n-565-replacement-certificate', angle: 'replacing a lost, damaged or incorrect naturalization or citizenship certificate with Form N-565 and what is usually gathered', sources: [USCIS('N-565')] },
  { id: 'ar-11-address', form: 'AR-11', page: '/ar-11-change-of-address', angle: 'reporting a change of address to USCIS (AR-11 online and updating pending cases), and why mail from USCIS depends on a current address', sources: [USCIS('AR-11'), 'https://www.uscis.gov/addresschange'] },
  { id: 'i-134-financial-support', form: 'I-134', page: '/i-134-declaration-of-financial-support', angle: 'the I-134 declaration of financial support and how it differs from the I-864 affidavit of support, and the financial documents supporters usually gather', sources: [USCIS('I-134')] },
  { id: 'tps-reregistration', form: 'TPS', page: '/tps', angle: 'Temporary Protected Status re-registration: where USCIS announces each country’s registration period, the forms commonly involved (I-821, and I-765 for a work permit), and the identity documents usually prepared', sources: ['https://www.uscis.gov/humanitarian/temporary-protected-status'] },
  { id: 'translations', form: 'Translations', page: '/immigration', angle: 'translating foreign documents for USCIS: what the regulation at 8 CFR 103.2(b)(3) asks for (a full English translation with a translator’s certification of competence and accuracy), and how families usually organise copies', sources: ['https://www.uscis.gov/forms/filing-guidance/tips-for-filing-forms-by-mail'] },
  { id: 'filing-tips', form: 'Filing', page: '/immigration', angle: 'common reasons USCIS rejects a paper filing (missing signature, outdated edition, wrong fee, wrong address) as listed in the official filing tips, and how people check the current edition date and lockbox address before mailing', sources: ['https://www.uscis.gov/forms/filing-guidance/tips-for-filing-forms-by-mail', 'https://www.uscis.gov/forms/filing-fees'] },
  { id: 'case-status', form: 'Case status', page: '/immigration', angle: 'what a USCIS receipt notice (I-797C) is, how to read the receipt number, and how to follow a case with the official case status tool and processing times page', sources: ['https://egov.uscis.gov/casestatus/landing.do', 'https://egov.uscis.gov/processing-times/'] },
  { id: 'i-589-asylum', form: 'I-589', page: '/i-589-asylum-help', angle: 'the I-589 asylum application filed with USCIS (affirmative asylum): the one-year filing deadline mentioned in the instructions, the biographic information the form asks for, and the identity and country documents usually gathered; say clearly that anyone in immigration court proceedings works with an attorney', sources: [USCIS('I-589')] },
  { id: 'u4u-reparole', form: 'I-131', page: '/u4u', angle: 'Ukrainians in the United States who arrived under Uniting for Ukraine: the program has changed, so describe only what the official USCIS alert says about its current status, which forms USCIS mentions (such as I-131 and I-765), and the documents people usually keep ready; say clearly to check the official alert for the latest information', sources: ['https://www.uscis.gov/newsroom/alerts/update-on-form-i-134a', USCIS('I-131')] }
];

const LDA_TOPICS = [
  { id: 'divorce-forms', form: 'FL-100', page: '/fl-100-divorce', angle: 'the forms that usually start a California divorce or legal separation (FL-100 petition, FL-110 summons, and FL-105 when there are children), serving the other party, and the waiting period the courts describe', sources: ['https://selfhelp.courts.ca.gov/divorce'] },
  { id: 'divorce-response', form: 'FL-120', page: '/fl-120-divorce-response', angle: 'responding to a California divorce petition with FL-120: the 30-day response period the courts describe and the forms that usually go with it', sources: ['https://selfhelp.courts.ca.gov/respond-divorce-papers'] },
  { id: 'financial-disclosure', form: 'FL-150', page: '/fl-150-income-expense-declaration', angle: 'financial disclosures in a California family case: the FL-150 income and expense declaration and the FL-142 / FL-160 property schedules, and the pay stubs and statements people usually gather', sources: ['https://selfhelp.courts.ca.gov/divorce/financial-disclosures'] },
  { id: 'request-for-order', form: 'FL-300', page: '/fl-300-request-for-order', angle: 'the FL-300 request for order used to ask the family court for custody, visitation or support orders, and the hearing and service steps the courts describe', sources: ['https://selfhelp.courts.ca.gov/request-orders-fl-300'] },
  { id: 'small-claims', form: 'SC-100', page: '/sc-100-plaintiff-claim', angle: 'small claims court in California: the SC-100 plaintiff’s claim, the dollar limits published by the courts, demand-before-filing, and serving the claim (SC-104)', sources: ['https://selfhelp.courts.ca.gov/small-claims'] },
  { id: 'fee-waiver', form: 'FW-001', page: '/fw-001-fee-waiver', angle: 'asking the court to waive filing fees with FW-001: the three ways the form lists to qualify and the proof of income people usually prepare', sources: ['https://selfhelp.courts.ca.gov/fee-waiver'] },
  { id: 'name-change', form: 'NC-100', page: '/california-name-change', angle: 'an adult name change in California: the NC-100 petition and related forms, publication of the order to show cause, and the hearing step', sources: ['https://selfhelp.courts.ca.gov/name-change'] },
  { id: 'expungement', form: 'CR-180', page: '/california-expungement', angle: 'cleaning up a criminal record in California: the CR-180 petition for dismissal, what the courts say about eligibility being decided by the court, and the case documents people usually gather', sources: ['https://selfhelp.courts.ca.gov/clean-your-record'] },
  { id: 'eviction-answer', form: 'UD-105', page: '/california-unlawful-detainer', angle: 'what tenants receive in a California eviction (unlawful detainer) case, the short response deadline the courts describe, and the UD-105 answer form', sources: ['https://selfhelp.courts.ca.gov/eviction-tenant'] },
  { id: 'probate-small-estate', form: 'Probate', page: '/california-probate', angle: 'small estates in California: the small estate affidavit and the simplified court procedures the courts describe, and the documents families usually gather (death certificate, asset statements)', sources: ['https://selfhelp.courts.ca.gov/probate/small-estate'] },
  { id: 'restraining-orders', form: 'DV-100', page: '/california-restraining-orders', angle: 'the kinds of restraining orders California courts offer (domestic violence, civil harassment, elder abuse) and the forms and steps the courts describe; mention free court self-help centers and that anyone in danger calls 911', sources: ['https://selfhelp.courts.ca.gov/restraining-orders'] },
  { id: 'wage-garnishment', form: 'WG-001', page: '/wg-001-wage-garnishment', angle: 'how a creditor collects a California court judgment through wage garnishment (WG-001 application, writ of execution), and the claim of exemption the courts describe for the debtor', sources: ['https://selfhelp.courts.ca.gov/civil-lawsuit/judgment/collect/wage-garnishment'] }
];

// Sacramento County cities for the LDA track (registration county).
const LDA_CITIES = [
  { slug: 'sacramento', name: { en: 'Sacramento', ru: 'Сакраменто', uk: 'Сакраменто', es: 'Sacramento' } },
  { slug: 'elk-grove', name: { en: 'Elk Grove', ru: 'Элк-Гроув', uk: 'Елк-Гров', es: 'Elk Grove' } },
  { slug: '', name: { en: 'Citrus Heights', ru: 'Ситрус-Хайтс', uk: 'Ситрус-Гайтс', es: 'Citrus Heights' } },
  { slug: '', name: { en: 'Folsom', ru: 'Фолсом', uk: 'Фолсом', es: 'Folsom' } },
  { slug: '', name: { en: 'Rancho Cordova', ru: 'Ранчо-Кордова', uk: 'Ранчо-Кордова', es: 'Rancho Cordova' } },
  { slug: '', name: { en: 'Galt', ru: 'Голт', uk: 'Голт', es: 'Galt' } }
];

const IMMIGRATION_CITIES = CITIES.map((c) => ({ slug: c.slug, name: c.name, county: c.county }));
const LANG_ORDER = ['en', 'ru', 'es', 'uk'];

/**
 * The n-th post in the rotation: two immigration posts, then one LDA post;
 * languages cycle; cities step through the list so neighbouring posts are
 * about different places; topics cycle on their own.
 */
function planFor(n) {
  const lang = LANG_ORDER[n % LANG_ORDER.length];
  const lda = n % 3 === 2;
  const k = lda ? Math.floor(n / 3) : n - Math.floor((n + 1) / 3);
  const topics = lda ? LDA_TOPICS : IMMIGRATION_TOPICS;
  const cities = lda ? LDA_CITIES : IMMIGRATION_CITIES;
  const topic = topics[k % topics.length];
  const city = cities[(k * 5 + Math.floor(k / cities.length)) % cities.length];
  return { n, lang, track: lda ? 'lda' : 'immigration', topic, city };
}

module.exports = { IMMIGRATION_TOPICS, LDA_TOPICS, LDA_CITIES, IMMIGRATION_CITIES, planFor, LANG_ORDER };

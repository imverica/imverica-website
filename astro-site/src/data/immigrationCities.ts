/**
 * California cities with an "immigration document preparation" landing page
 * (/immigration-documents/<slug> and the /ru, /ua, /mx versions).
 *
 * Immigration-consultant services (USCIS forms) are offered statewide and
 * remotely, so any California city can have a page. California court forms
 * (Legal Document Assistant work) are NOT promoted on these pages.
 *
 * Each city has its own county, region and neighbours, which the page uses
 * for its own introduction and internal links. Facts are limited to the
 * county a city is in; nothing about local offices is claimed — the page
 * links to the official USCIS office locator instead.
 */
import type { Locale } from '~/data/i18n';

export interface City {
  slug: string;
  name: Record<Locale, string>;
  county: string;          // English county name, used as is in every language
  region: 'la' | 'oc' | 'sd' | 'bay' | 'sac' | 'north' | 'central';
  nearby: string[];        // slugs
}

const c = (slug: string, en: string, ru: string, uk: string, es: string, county: string, region: City['region'], nearby: string[]): City =>
  ({ slug, name: { en, ru, uk, es }, county, region, nearby });

export const CITIES: City[] = [
  c('los-angeles', 'Los Angeles', 'Лос-Анджелес', 'Лос-Анджелес', 'Los Ángeles', 'Los Angeles', 'la', ['glendale', 'west-hollywood', 'santa-monica', 'pasadena', 'long-beach']),
  c('glendale', 'Glendale', 'Глендейл', 'Глендейл', 'Glendale', 'Los Angeles', 'la', ['burbank', 'pasadena', 'los-angeles']),
  c('burbank', 'Burbank', 'Бербанк', 'Бербанк', 'Burbank', 'Los Angeles', 'la', ['glendale', 'los-angeles', 'pasadena']),
  c('pasadena', 'Pasadena', 'Пасадена', 'Пасадена', 'Pasadena', 'Los Angeles', 'la', ['glendale', 'los-angeles', 'burbank']),
  c('long-beach', 'Long Beach', 'Лонг-Бич', 'Лонг-Біч', 'Long Beach', 'Los Angeles', 'la', ['torrance', 'los-angeles', 'anaheim']),
  c('santa-monica', 'Santa Monica', 'Санта-Моника', 'Санта-Моніка', 'Santa Mónica', 'Los Angeles', 'la', ['west-hollywood', 'los-angeles', 'torrance']),
  c('west-hollywood', 'West Hollywood', 'Западный Голливуд', 'Західний Голлівуд', 'West Hollywood', 'Los Angeles', 'la', ['los-angeles', 'santa-monica', 'glendale']),
  c('torrance', 'Torrance', 'Торранс', 'Торранс', 'Torrance', 'Los Angeles', 'la', ['long-beach', 'santa-monica', 'los-angeles']),
  c('anaheim', 'Anaheim', 'Анахайм', 'Анагайм', 'Anaheim', 'Orange', 'oc', ['irvine', 'long-beach', 'los-angeles']),
  c('irvine', 'Irvine', 'Ирвайн', 'Ірвайн', 'Irvine', 'Orange', 'oc', ['anaheim', 'long-beach', 'san-diego']),
  c('san-diego', 'San Diego', 'Сан-Диего', 'Сан-Дієго', 'San Diego', 'San Diego', 'sd', ['chula-vista', 'irvine']),
  c('chula-vista', 'Chula Vista', 'Чула-Виста', 'Чула-Віста', 'Chula Vista', 'San Diego', 'sd', ['san-diego']),
  c('san-francisco', 'San Francisco', 'Сан-Франциско', 'Сан-Франциско', 'San Francisco', 'San Francisco', 'bay', ['oakland', 'san-jose', 'fremont']),
  c('oakland', 'Oakland', 'Окленд', 'Окленд', 'Oakland', 'Alameda', 'bay', ['san-francisco', 'fremont', 'san-jose']),
  c('san-jose', 'San Jose', 'Сан-Хосе', 'Сан-Хосе', 'San José', 'Santa Clara', 'bay', ['fremont', 'san-francisco', 'oakland']),
  c('fremont', 'Fremont', 'Фримонт', 'Фрімонт', 'Fremont', 'Alameda', 'bay', ['san-jose', 'oakland', 'san-francisco']),
  c('sacramento', 'Sacramento', 'Сакраменто', 'Сакраменто', 'Sacramento', 'Sacramento', 'sac', ['elk-grove', 'roseville']),
  c('elk-grove', 'Elk Grove', 'Элк-Гроув', 'Елк-Гров', 'Elk Grove', 'Sacramento', 'sac', ['sacramento', 'roseville']),
  c('roseville', 'Roseville', 'Розвилл', 'Розвілл', 'Roseville', 'Placer', 'sac', ['sacramento', 'elk-grove']),
  c('redding', 'Redding', 'Реддинг', 'Реддінг', 'Redding', 'Shasta', 'north', ['sacramento']),
  c('fresno', 'Fresno', 'Фресно', 'Фресно', 'Fresno', 'Fresno', 'central', ['bakersfield', 'sacramento']),
  c('bakersfield', 'Bakersfield', 'Бейкерсфилд', 'Бейкерсфілд', 'Bakersfield', 'Kern', 'central', ['fresno', 'los-angeles'])
];

export const CITY_BY_SLUG: Record<string, City> = Object.fromEntries(CITIES.map((city) => [city.slug, city]));

export const REGION_NAME: Record<City['region'], Record<Locale, string>> = {
  la: { en: 'Los Angeles area', ru: 'Лос-Анджелес и пригороды', uk: 'Лос-Анджелес і передмістя', es: 'Área de Los Ángeles' },
  oc: { en: 'Orange County', ru: 'Округ Ориндж', uk: 'Округ Орандж', es: 'Condado de Orange' },
  sd: { en: 'San Diego area', ru: 'Сан-Диего и окрестности', uk: 'Сан-Дієго й околиці', es: 'Área de San Diego' },
  bay: { en: 'San Francisco Bay Area', ru: 'Район залива Сан-Франциско', uk: 'Район затоки Сан-Франциско', es: 'Área de la Bahía de San Francisco' },
  sac: { en: 'Sacramento area', ru: 'Сакраменто и окрестности', uk: 'Сакраменто й околиці', es: 'Área de Sacramento' },
  north: { en: 'Northern California', ru: 'Северная Калифорния', uk: 'Північна Каліфорнія', es: 'Norte de California' },
  central: { en: 'Central Valley', ru: 'Центральная долина', uk: 'Центральна долина', es: 'Valle Central' }
};

export const CITY_SECTION_SLUG = '/immigration-documents';

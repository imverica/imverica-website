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
import citiesJson from '../../../netlify/functions/data/california-cities.json';

export interface City {
  slug: string;
  name: Record<Locale, string>;
  county: string;          // English county name, used as is in every language
  region: 'la' | 'oc' | 'sd' | 'bay' | 'sac' | 'north' | 'central';
  nearby: string[];        // slugs
}

// One list for the site and the blog functions:
// netlify/functions/data/california-cities.json.
export const CITIES: City[] = citiesJson as City[];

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

import { getLocales } from 'expo-localization';
import { I18n } from 'i18n-js';
import { en } from './en';
import { tr } from './tr';

const i18n = new I18n({ tr, en });

function detectLocale(): 'tr' | 'en' {
  try {
    const locales = getLocales();
    const lang = locales?.[0]?.languageCode?.toLowerCase();
    return lang === 'tr' ? 'tr' : 'en';
  } catch {
    return 'tr';
  }
}

export const currentLocale: 'tr' | 'en' = detectLocale();
i18n.locale = currentLocale;
i18n.defaultLocale = 'tr';
i18n.enableFallback = true;

export function t(key: string, options?: Record<string, string | number>): string {
  return i18n.t(key, options);
}

export function formatShortDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  const day = date.getDate();
  const months = currentLocale === 'tr' ? tr.monthsShort : en.monthsShort;
  const month = months[date.getMonth()] ?? '';
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month}, ${hours}:${minutes}`;
}

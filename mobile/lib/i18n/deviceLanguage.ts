import type { Language } from '@/store/languageStore';

export function languageFromLocale(locale?: string | null): Language {
  return locale?.trim().split(/[-_]/, 1)[0].toLowerCase() === 'vi' ? 'vi' : 'en';
}

function preferredLocale(): string | undefined {
  let localization: typeof import('expo-localization');
  try {
    // Bản cài cũ có thể chưa có module native của Expo.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    localization = require('expo-localization');
  } catch {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  }
  return localization.getLocales()[0]?.languageTag;
}

export function getDeviceLanguage(): Language {
  try {
    return languageFromLocale(preferredLocale());
  } catch {
    return 'en';
  }
}

import { createContext, useContext } from 'react';
import type { LocaleCode } from './languages';
import { UI_STRINGS, type UiStrings } from './ui';

export interface I18nContextValue {
  locale: LocaleCode;
  intlLocale: string;
  isLoadingLocale: boolean;
  i18nVersion: number;
  t: UiStrings;
  setLocale: (locale: LocaleCode) => void;
}

export const I18nContext = createContext<I18nContextValue>({
  locale: 'ja',
  intlLocale: 'ja',
  isLoadingLocale: false,
  i18nVersion: 0,
  t: UI_STRINGS.ja,
  setLocale: () => {},
});

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

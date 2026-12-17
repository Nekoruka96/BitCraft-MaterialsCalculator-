export type LocaleCode =
  | 'ja'
  | 'en'
  | 'fr'
  | 'de'
  | 'pl'
  | 'pt-BR'
  | 'ru'
  | 'zh-Hans'
  | 'es'
  | 'zh-Hant';

export interface LocaleMeta {
  code: LocaleCode;
  /** ヘッダーボタン用の簡潔な3文字コード (例: JPN, ENG) */
  shortCode: string;
  /** その言語での表記 */
  nativeName: string;
  /** 英語名（補助表記） */
  englishName: string;
  /** HTML lang属性用 */
  htmlLang: string;
  /** Intl / localeCompare用 */
  intlLocale: string;
}

export const SUPPORTED_LOCALES: LocaleMeta[] = [
  { code: 'ja', shortCode: 'JPN', nativeName: '日本語', englishName: 'Japanese', htmlLang: 'ja', intlLocale: 'ja' },
  { code: 'en', shortCode: 'ENG', nativeName: 'English', englishName: 'English', htmlLang: 'en', intlLocale: 'en' },
  { code: 'fr', shortCode: 'FRA', nativeName: 'Français', englishName: 'French', htmlLang: 'fr', intlLocale: 'fr' },
  { code: 'de', shortCode: 'DEU', nativeName: 'Deutsch', englishName: 'German', htmlLang: 'de', intlLocale: 'de' },
  { code: 'pl', shortCode: 'POL', nativeName: 'Polski', englishName: 'Polish', htmlLang: 'pl', intlLocale: 'pl' },
  { code: 'pt-BR', shortCode: 'PTB', nativeName: 'Português (BR)', englishName: 'Portuguese (Brazil)', htmlLang: 'pt-BR', intlLocale: 'pt-BR' },
  { code: 'ru', shortCode: 'RUS', nativeName: 'Русский', englishName: 'Russian', htmlLang: 'ru', intlLocale: 'ru' },
  { code: 'zh-Hans', shortCode: 'CHS', nativeName: '简体中文', englishName: 'Chinese (Simplified)', htmlLang: 'zh-Hans', intlLocale: 'zh-Hans' },
  { code: 'es', shortCode: 'ESL', nativeName: 'Español (LATAM)', englishName: 'Spanish (Latin America)', htmlLang: 'es-419', intlLocale: 'es-419' },
  { code: 'zh-Hant', shortCode: 'CHT', nativeName: '繁體中文', englishName: 'Chinese (Traditional)', htmlLang: 'zh-Hant', intlLocale: 'zh-Hant' },
];

export const LOCALE_MAP = new Map<LocaleCode, LocaleMeta>(
  SUPPORTED_LOCALES.map((l) => [l.code, l]),
);

export function getLocaleMeta(code: LocaleCode): LocaleMeta {
  return LOCALE_MAP.get(code) ?? SUPPORTED_LOCALES[0];
}

export function isLocaleCode(value: string): value is LocaleCode {
  return LOCALE_MAP.has(value as LocaleCode);
}

export const KOFI_URL = 'https://ko-fi.com/nekoruka96';

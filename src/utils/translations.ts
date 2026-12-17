import rawJaTranslations from '../data/ja_translations.json';
import type { LocaleCode } from '../i18n/languages';
import type { CraftRecipe, GameItem, TranslationsMap } from '../types/gameData';

type FullTranslations = Required<TranslationsMap>;

const EMPTY_TRANSLATIONS: FullTranslations = {
  items: {},
  facilities: {},
  skills: {},
  categories: {},
};

const BUNDLED_JA: FullTranslations = {
  items: (rawJaTranslations as Partial<TranslationsMap>).items ?? {},
  facilities: (rawJaTranslations as Partial<TranslationsMap>).facilities ?? {},
  skills: (rawJaTranslations as Partial<TranslationsMap>).skills ?? {},
  categories: (rawJaTranslations as Partial<TranslationsMap>).categories ?? {},
};

const dictionaryCache = new Map<LocaleCode, FullTranslations>([
  ['ja', BUNDLED_JA],
  ['en', EMPTY_TRANSLATIONS],
]);

const pendingLoads = new Map<LocaleCode, Promise<FullTranslations>>();

let currentLocale: LocaleCode = 'ja';
let translations: FullTranslations = BUNDLED_JA;

const SPRITE_CDN_BASE = 'https://cdn.brico.app/sprites';

export interface TranslatedText {
  text: string;
  isUntranslated: boolean;
}

export function getCurrentLocale(): LocaleCode {
  return currentLocale;
}

export function hasCachedLocale(locale: LocaleCode): boolean {
  return dictionaryCache.has(locale);
}

export function setActiveLocaleImmediate(locale: LocaleCode): boolean {
  currentLocale = locale;
  const cached = dictionaryCache.get(locale);
  if (cached) {
    translations = cached;
    return true;
  }
  // 未取得言語はフェッチ完了まで英語原文へ一時フォールバック
  translations = EMPTY_TRANSLATIONS;
  return false;
}

export async function loadLocaleDictionary(locale: LocaleCode): Promise<FullTranslations> {
  const cached = dictionaryCache.get(locale);
  if (cached) {
    if (currentLocale === locale) translations = cached;
    return cached;
  }

  const existing = pendingLoads.get(locale);
  if (existing) {
    const loaded = await existing;
    if (currentLocale === locale) translations = loaded;
    return loaded;
  }

  const promise = (async (): Promise<FullTranslations> => {
    const res = await fetch(`/i18n/${encodeURIComponent(locale)}.json`);
    if (!res.ok) {
      throw new Error(`Failed to load locale dictionary ${locale}: HTTP ${res.status}`);
    }
    const raw = (await res.json()) as Partial<TranslationsMap>;
    const full: FullTranslations = {
      items: raw.items ?? {},
      facilities: raw.facilities ?? {},
      skills: raw.skills ?? {},
      categories: raw.categories ?? {},
    };
    dictionaryCache.set(locale, full);
    return full;
  })();

  pendingLoads.set(locale, promise);
  try {
    const loaded = await promise;
    if (currentLocale === locale) {
      translations = loaded;
    }
    return loaded;
  } finally {
    pendingLoads.delete(locale);
  }
}

export function getItemJaName(item: Pick<GameItem, 'id' | 'enName'>): TranslatedText {
  if (currentLocale === 'en') {
    return { text: item.enName, isUntranslated: false };
  }
  const translated = translations.items[item.id] ?? translations.items[item.enName];
  if (translated && translated.trim().length > 0) {
    return { text: translated, isUntranslated: false };
  }
  return { text: item.enName, isUntranslated: true };
}

export const getItemName = getItemJaName;

export function getFacilityJaName(facilityId: string, facilityEnName: string): TranslatedText {
  if (currentLocale === 'en') {
    return { text: facilityEnName, isUntranslated: false };
  }
  const direct =
    translations.facilities[facilityId] ?? translations.facilities[facilityEnName];
  if (direct && direct.trim().length > 0) {
    return { text: direct, isUntranslated: false };
  }

  // "T3 Carpentry Station" -> "T3 " + localized("Carpentry Station")（日本語・中国語はスペースなし）
  const tierMatch = facilityEnName.match(/^(T\d+)\s+(.+)$/i);
  if (tierMatch) {
    const tierPrefix = tierMatch[1].toUpperCase();
    const baseName = tierMatch[2].trim();
    const baseLocalized = translations.facilities[baseName];
    if (baseLocalized && baseLocalized.trim().length > 0) {
      const sep =
        currentLocale === 'ja' || currentLocale === 'zh-Hans' || currentLocale === 'zh-Hant'
          ? ''
          : ' ';
      return { text: `${tierPrefix}${sep}${baseLocalized}`, isUntranslated: false };
    }
  }

  return { text: facilityEnName, isUntranslated: true };
}

export const getFacilityName = getFacilityJaName;

export function getCategoryJaName(category?: string): string | undefined {
  if (!category) return undefined;
  if (currentLocale === 'en') return category;
  const translated = translations.categories[category];
  return translated && translated.trim().length > 0 ? translated : category;
}

export const getCategoryName = getCategoryJaName;

export function getSkillJaName(skillId?: string, skillEnName?: string): TranslatedText | null {
  if (!skillId && !skillEnName) return null;
  const fallback = skillEnName ?? skillId ?? '';
  if (currentLocale === 'en') {
    return { text: fallback, isUntranslated: false };
  }
  const translated =
    (skillId ? translations.skills[skillId] : undefined) ??
    (skillEnName ? translations.skills[skillEnName] : undefined);
  if (translated && translated.trim().length > 0) {
    return { text: translated, isUntranslated: false };
  }
  return { text: fallback, isUntranslated: true };
}

export const getSkillName = getSkillJaName;

/**
 * 加工条件ラベル文字列を生成
 * 例: facility = "T1大工作業台", condition = "[大工:Lv5, T1Item]"
 */
export function formatRecipeCondition(recipe: CraftRecipe): {
  facilityText: string;
  conditionBadge: string;
  isFacilityUntranslated: boolean;
} {
  const facility = getFacilityJaName(recipe.facilityId, recipe.facilityEnName);
  const skill = getSkillJaName(recipe.skillId, recipe.skillEnName);

  const parts: string[] = [];
  if (skill && recipe.skillLevel && recipe.skillLevel > 0) {
    parts.push(`${skill.text}:Lv${recipe.skillLevel}`);
  } else if (skill) {
    parts.push(skill.text);
  } else if (recipe.skillLevel && recipe.skillLevel > 0) {
    parts.push(`Skill:Lv${recipe.skillLevel}`);
  }

  if (recipe.toolTier && recipe.toolTier > 0) {
    parts.push(`T${recipe.toolTier}Item`);
  }

  return {
    facilityText: facility.text,
    conditionBadge: parts.length > 0 ? `[${parts.join(', ')}]` : '',
    isFacilityUntranslated: facility.isUntranslated,
  };
}

/**
 * 表示言語名・英語原文・アイテムID・カテゴリタグのいずれでも部分一致検索
 */
export function filterItemsByQuery(items: GameItem[], query: string, limit = 30): GameItem[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return items.slice(0, limit);
  }

  const scored: Array<{ item: GameItem; score: number }> = [];
  for (const item of items) {
    const localized = getItemJaName(item).text.toLowerCase();
    const en = item.enName.toLowerCase();
    const id = item.id.toLowerCase();
    const cat = (item.category ?? '').toLowerCase();

    let score = 0;
    if (localized === q || en === q || id === q) {
      score = 100;
    } else if (localized.startsWith(q) || en.startsWith(q) || id.startsWith(q)) {
      score = 70;
    } else if (localized.includes(q) || en.includes(q) || id.includes(q)) {
      score = 40;
    } else if (cat.includes(q)) {
      score = 20;
    }

    if (score > 0) {
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const ta = a.item.tier > 0 ? a.item.tier : 99;
    const tb = b.item.tier > 0 ? b.item.tier : 99;
    if (ta !== tb) return ta - tb;
    return a.item.enName.localeCompare(b.item.enName);
  });

  return scored.slice(0, limit).map((s) => s.item);
}

/**
 * アイコンURLを解決
 */
export function resolveIconUrl(iconAsset?: string): string | null {
  if (!iconAsset) return null;
  let trimmed = iconAsset.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return trimmed;

  const bracketMatch = trimmed.match(/^(.+?)(\[(,\d+)+\])$/);
  if (bracketMatch) {
    trimmed = bracketMatch[1];
  }

  if (trimmed.includes('/')) {
    const cleanPath = trimmed.replace(/^\/+/, '').replace(/\.(png|webp)$/i, '');
    const encoded = cleanPath
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/');
    return `${SPRITE_CDN_BASE}/${encoded}.webp`;
  }

  return `/icons/${encodeURIComponent(trimmed.replace(/\.png$/i, ''))}.png`;
}

/**
 * 日本語翻訳辞書 双方向同期スクリプト（BitCraft公式 jp_official.csv 取り込み対応）
 *
 * 使い方:
 *   npm run sync-i18n
 *
 * 動作:
 *   1. raw_game_data/jp_official.csv（BitCraft公式ローカライズCSV: index,source,translation,validated）が
 *      存在する場合は、全アイテム・施設・スキル・カテゴリタグに公式日本語訳を一括適用する。
 *   2. raw_game_data/untranslated.csv にユーザーが記入した `ja_name` を ja_translations.json にマージする。
 *   3. まだ未翻訳の項目を raw_game_data/untranslated.csv (列: key, en_name, ja_name) に書き出す。
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CraftRecipe, GameItem, TranslationsMap } from '../src/types/gameData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'src', 'data');
const RAW_DIR = path.join(ROOT_DIR, 'raw_game_data');

const ITEMS_PATH = path.join(DATA_DIR, 'items.json');
const RECIPES_PATH = path.join(DATA_DIR, 'recipes.json');
const TRANSLATIONS_PATH = path.join(DATA_DIR, 'ja_translations.json');
const CSV_PATH = path.join(RAW_DIR, 'untranslated.csv');
const OFFICIAL_JP_CSV_PATH = path.join(RAW_DIR, 'jp_official.csv');

type DictSection = 'items' | 'facilities' | 'skills' | 'categories';

interface CsvRow {
  key: string;
  enName: string;
  jaName: string;
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function parseRawCsvRecords(content: string): string[][] {
  const cleaned = content.replace(/^\uFEFF/, '');
  const records: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      if (cleaned[i + 1] === '\n') i++;
      row.push(cell);
      records.push(row);
      row = [];
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      records.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    records.push(row);
  }
  return records;
}

function parseUntranslatedCsv(content: string): CsvRow[] {
  const records = parseRawCsvRecords(content);
  const parsed: CsvRow[] = [];
  for (let idx = 0; idx < records.length; idx++) {
    const cols = records[idx];
    if (cols.length < 3) continue;
    const key = cols[0].trim();
    const enName = cols[1].trim();
    const jaName = cols[2].trim();
    if (idx === 0 && key.toLowerCase() === 'key') continue;
    if (!key) continue;
    parsed.push({ key, enName, jaName });
  }
  return parsed;
}

/** BitCraft公式CSV (index,source,translation,validated) から source -> translation マップを構築 */
function loadOfficialJpMap(): Map<string, string> {
  const map = new Map<string, string>();
  if (!fs.existsSync(OFFICIAL_JP_CSV_PATH)) return map;

  const records = parseRawCsvRecords(fs.readFileSync(OFFICIAL_JP_CSV_PATH, 'utf-8'));
  for (let idx = 0; idx < records.length; idx++) {
    const cols = records[idx];
    if (cols.length < 3) continue;
    if (idx === 0 && cols[1].trim().toLowerCase() === 'source') continue;
    const source = cols[1].trim();
    const translation = cols[2].trim();
    if (!source || !translation) continue;
    // 公式のルールに従い最初の出現を優先
    if (!map.has(source)) {
      map.set(source, translation);
    }
  }
  return map;
}

function sortRecord(obj: Record<string, string>): Record<string, string> {
  const sorted: Record<string, string> = {};
  for (const key of Object.keys(obj).sort((a, b) => a.localeCompare(b))) {
    sorted[key] = obj[key];
  }
  return sorted;
}

function main() {
  console.log('=== BitCraft 日本語翻訳 双方向同期ツール ===');

  if (!fs.existsSync(ITEMS_PATH) || !fs.existsSync(RECIPES_PATH)) {
    console.error('[ERROR] src/data/items.json または recipes.json が見つかりません。');
    process.exit(1);
  }

  const items = JSON.parse(fs.readFileSync(ITEMS_PATH, 'utf-8')) as GameItem[];
  const recipes = JSON.parse(fs.readFileSync(RECIPES_PATH, 'utf-8')) as CraftRecipe[];

  let translations: Required<TranslationsMap> = {
    items: {},
    facilities: {},
    skills: {},
    categories: {},
  };
  if (fs.existsSync(TRANSLATIONS_PATH)) {
    const loaded = JSON.parse(fs.readFileSync(TRANSLATIONS_PATH, 'utf-8')) as Partial<TranslationsMap>;
    translations = {
      items: { ...(loaded.items ?? {}) },
      facilities: { ...(loaded.facilities ?? {}) },
      skills: { ...(loaded.skills ?? {}) },
      categories: { ...(loaded.categories ?? {}) },
    };
  }

  // 全項目の参照セットを構築
  const itemIds = new Map<string, string>();
  const uniqueItemEnNames = new Set<string>();
  const uniqueCategories = new Set<string>();
  for (const item of items) {
    itemIds.set(item.id, item.enName);
    uniqueItemEnNames.add(item.enName);
    if (item.category) uniqueCategories.add(item.category);
  }

  const facilityIds = new Map<string, string>();
  const skillIds = new Map<string, string>();
  for (const recipe of recipes) {
    if (recipe.facilityId) {
      facilityIds.set(recipe.facilityId, recipe.facilityEnName);
    }
    if (recipe.skillId) {
      skillIds.set(recipe.skillId, recipe.skillEnName ?? recipe.skillId);
    }
  }

  // Step 0: 公式 jp_official.csv から自動反映（英語名キーでマッピングすると重複名アイテムも一括網羅）
  const officialMap = loadOfficialJpMap();
  let officialMerged = 0;
  if (officialMap.size > 0) {
    console.log(`[OFFICIAL] jp_official.csv 読み込み: ${officialMap.size.toLocaleString()} エントリ`);

    for (const enName of uniqueItemEnNames) {
      const ja = officialMap.get(enName);
      if (ja && translations.items[enName] !== ja) {
        translations.items[enName] = ja;
        officialMerged++;
      }
    }

    for (const cat of uniqueCategories) {
      const ja = officialMap.get(cat);
      if (ja && translations.categories[cat] !== ja) {
        translations.categories[cat] = ja;
        officialMerged++;
      }
    }

    for (const [, enName] of facilityIds.entries()) {
      const tierMatch = enName.match(/^T\d+\s+(.+)$/i);
      const baseName = tierMatch ? tierMatch[1].trim() : enName;
      const ja = officialMap.get(baseName);
      if (ja && !translations.facilities[baseName]) {
        translations.facilities[baseName] = ja;
        officialMerged++;
      }
    }

    for (const [, enName] of skillIds.entries()) {
      const ja = officialMap.get(enName);
      if (ja && !translations.skills[enName]) {
        translations.skills[enName] = ja;
        officialMerged++;
      }
    }

    console.log(`[OFFICIAL] 公式日本語訳を ${officialMerged.toLocaleString()} 件反映しました。`);
  }

  // Step 1: 既存の untranslated.csv からユーザー手入力翻訳をマージ
  let csvMergedCount = 0;
  if (fs.existsSync(CSV_PATH)) {
    const csvRows = parseUntranslatedCsv(fs.readFileSync(CSV_PATH, 'utf-8'));
    for (const row of csvRows) {
      if (!row.jaName) continue;

      let section: DictSection | undefined;
      let pureKey = row.key;

      if (row.key.startsWith('items.')) {
        section = 'items';
        pureKey = row.key.slice('items.'.length);
      } else if (row.key.startsWith('facilities.')) {
        section = 'facilities';
        pureKey = row.key.slice('facilities.'.length);
      } else if (row.key.startsWith('skills.')) {
        section = 'skills';
        pureKey = row.key.slice('skills.'.length);
      } else if (row.key.startsWith('categories.')) {
        section = 'categories';
        pureKey = row.key.slice('categories.'.length);
      } else if (itemIds.has(row.key)) {
        section = 'items';
      } else if (facilityIds.has(row.key)) {
        section = 'facilities';
      } else if (skillIds.has(row.key)) {
        section = 'skills';
      }

      if (!section) continue;

      if (translations[section][pureKey] !== row.jaName) {
        translations[section][pureKey] = row.jaName;
        csvMergedCount++;
      }
    }
  }

  if (officialMerged > 0 || csvMergedCount > 0) {
    const normalized: Required<TranslationsMap> = {
      items: sortRecord(translations.items),
      facilities: sortRecord(translations.facilities),
      skills: sortRecord(translations.skills),
      categories: sortRecord(translations.categories),
    };
    fs.writeFileSync(TRANSLATIONS_PATH, `${JSON.stringify(normalized, null, 2)}\n`, 'utf-8');
    console.log(
      `[SAVE] src/data/ja_translations.json を更新しました (公式: +${officialMerged}, CSV手入力: +${csvMergedCount})`,
    );
  }

  // Step 2: 翻訳率集計 & 残りの未翻訳項目を CSV 出力
  const untranslatedRows: CsvRow[] = [];
  let translatedItemsCount = 0;
  const seenUntranslatedItemNames = new Set<string>();

  for (const [id, enName] of itemIds.entries()) {
    if (translations.items[id] || translations.items[enName]) {
      translatedItemsCount++;
    } else if (!seenUntranslatedItemNames.has(enName)) {
      seenUntranslatedItemNames.add(enName);
      untranslatedRows.push({ key: `items.${enName}`, enName, jaName: '' });
    }
  }

  for (const [id, enName] of facilityIds.entries()) {
    const tierMatch = enName.match(/^T\d+\s+(.+)$/i);
    const baseName = tierMatch ? tierMatch[1].trim() : null;
    if (
      !translations.facilities[id] &&
      !translations.facilities[enName] &&
      !(baseName && translations.facilities[baseName])
    ) {
      untranslatedRows.push({ key: `facilities.${enName}`, enName, jaName: '' });
    }
  }

  for (const [id, enName] of skillIds.entries()) {
    if (!translations.skills[id] && !translations.skills[enName]) {
      untranslatedRows.push({ key: `skills.${enName}`, enName, jaName: '' });
    }
  }

  untranslatedRows.sort((a, b) => a.key.localeCompare(b.key));

  fs.mkdirSync(RAW_DIR, { recursive: true });
  const csvLines = [
    'key,en_name,ja_name',
    ...untranslatedRows.map(
      (r) => `${escapeCsvCell(r.key)},${escapeCsvCell(r.enName)},${escapeCsvCell(r.jaName)}`,
    ),
  ];
  fs.writeFileSync(CSV_PATH, `\uFEFF${csvLines.join('\r\n')}\r\n`, 'utf-8');

  const rate = ((translatedItemsCount / Math.max(1, itemIds.size)) * 100).toFixed(1);
  console.log(`[STATS] アイテム日本語化率: ${translatedItemsCount.toLocaleString()} / ${itemIds.size.toLocaleString()} (${rate}%)`);
  console.log(`[EXPORT] 残り未翻訳項目 (ユニーク名): ${untranslatedRows.length.toLocaleString()} 件 -> ${CSV_PATH}`);
}

main();

/**
 * BitCraft 公式サポート10言語のローカライズ辞書一括生成スクリプト
 *
 * 使い方:
 *   npm run sync-all-i18n
 *
 * 動作:
 *   - cdn.brico.app/I18N/{file}.csv を raw_game_data/i18n/ へ取得（既存ファイルは再利用、--force で再取得）
 *   - src/data/items.json と src/data/recipes.json に含まれるアイテム・施設・スキル・カテゴリタグをマッピング
 *   - public/i18n/{locale}.json へ軽量なミニファイ済み辞書を書き出す（英語 en は原文利用のため不要）
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CraftRecipe, GameItem, TranslationsMap } from '../src/types/gameData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'src', 'data');
const RAW_I18N_DIR = path.join(ROOT_DIR, 'raw_game_data', 'i18n');
const PUBLIC_I18N_DIR = path.join(ROOT_DIR, 'public', 'i18n');

const ITEMS_PATH = path.join(DATA_DIR, 'items.json');
const RECIPES_PATH = path.join(DATA_DIR, 'recipes.json');
const JA_BUNDLED_PATH = path.join(DATA_DIR, 'ja_translations.json');
const LEGACY_JP_CSV = path.join(ROOT_DIR, 'raw_game_data', 'jp_official.csv');

const REMOTE_BASE = 'https://cdn.brico.app/I18N';

interface LocaleSpec {
  code: string;
  csvName: string;
}

const LOCALES: LocaleSpec[] = [
  { code: 'ja', csvName: 'jp.csv' },
  { code: 'fr', csvName: 'fr.csv' },
  { code: 'de', csvName: 'de.csv' },
  { code: 'pl', csvName: 'pl.csv' },
  { code: 'pt-BR', csvName: 'pt-BR.csv' },
  { code: 'ru', csvName: 'ru.csv' },
  { code: 'zh-Hans', csvName: 'zh-Hans.csv' },
  { code: 'es', csvName: 'es.csv' },
  { code: 'zh-Hant', csvName: 'zh-Hant.csv' },
];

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

function buildSourceMap(csvContent: string): Map<string, string> {
  const map = new Map<string, string>();
  const records = parseRawCsvRecords(csvContent);
  for (let idx = 0; idx < records.length; idx++) {
    const cols = records[idx];
    if (cols.length < 3) continue;
    if (idx === 0 && cols[1].trim().toLowerCase() === 'source') continue;
    const source = cols[1].trim();
    const translation = cols[2].trim();
    if (!source || !translation) continue;
    if (!map.has(source)) {
      map.set(source, translation);
    }
  }
  return map;
}

async function ensureCsv(spec: LocaleSpec, force: boolean): Promise<string> {
  fs.mkdirSync(RAW_I18N_DIR, { recursive: true });
  const localPath = path.join(RAW_I18N_DIR, spec.csvName);

  if (!force && spec.code === 'ja' && fs.existsSync(LEGACY_JP_CSV) && !fs.existsSync(localPath)) {
    fs.copyFileSync(LEGACY_JP_CSV, localPath);
  }

  if (!force && fs.existsSync(localPath) && fs.statSync(localPath).size > 1024) {
    return fs.readFileSync(localPath, 'utf-8');
  }

  const url = `${REMOTE_BASE}/${spec.csvName}`;
  console.log(`[FETCH] ${spec.code} <- ${url}`);
  const res = await fetch(url, {
    headers: { 'User-Agent': 'BitCraftMaterialsCalculator/1.0' },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: HTTP ${res.status}`);
  }
  const text = await res.text();
  fs.writeFileSync(localPath, text, 'utf-8');
  return text;
}

async function main() {
  const force = process.argv.includes('--force');
  console.log('=== BitCraft 公式10言語 辞書生成スクリプト ===');

  const items = JSON.parse(fs.readFileSync(ITEMS_PATH, 'utf-8')) as GameItem[];
  const recipes = JSON.parse(fs.readFileSync(RECIPES_PATH, 'utf-8')) as CraftRecipe[];

  const uniqueItemEnNames = new Set<string>();
  const uniqueCategories = new Set<string>();
  for (const item of items) {
    uniqueItemEnNames.add(item.enName);
    if (item.category) uniqueCategories.add(item.category);
  }

  const uniqueFacilityBaseNames = new Set<string>();
  const uniqueSkillEnNames = new Set<string>();
  for (const recipe of recipes) {
    if (recipe.facilityEnName) {
      const m = recipe.facilityEnName.match(/^T\d+\s+(.+)$/i);
      uniqueFacilityBaseNames.add(m ? m[1].trim() : recipe.facilityEnName.trim());
    }
    if (recipe.skillEnName) {
      uniqueSkillEnNames.add(recipe.skillEnName.trim());
    }
  }

  fs.mkdirSync(PUBLIC_I18N_DIR, { recursive: true });

  for (const spec of LOCALES) {
    try {
      const csvText = await ensureCsv(spec, force);
      const sourceMap = buildSourceMap(csvText);

      // ja のみ既存の手動調整（ja_translations.json）をベースに引き継ぐ
      let base: Required<TranslationsMap> = {
        items: {},
        facilities: {},
        skills: {},
        categories: {},
      };
      if (spec.code === 'ja' && fs.existsSync(JA_BUNDLED_PATH)) {
        const loaded = JSON.parse(fs.readFileSync(JA_BUNDLED_PATH, 'utf-8')) as Partial<TranslationsMap>;
        base = {
          items: { ...(loaded.items ?? {}) },
          facilities: { ...(loaded.facilities ?? {}) },
          skills: { ...(loaded.skills ?? {}) },
          categories: { ...(loaded.categories ?? {}) },
        };
      }

      let itemHits = 0;
      for (const enName of uniqueItemEnNames) {
        const tr = sourceMap.get(enName);
        if (tr) {
          base.items[enName] = tr;
          itemHits++;
        } else if (base.items[enName]) {
          itemHits++;
        }
      }

      for (const cat of uniqueCategories) {
        const tr = sourceMap.get(cat);
        if (tr) base.categories[cat] = tr;
      }

      for (const fac of uniqueFacilityBaseNames) {
        const tr = sourceMap.get(fac);
        if (tr && !base.facilities[fac]) base.facilities[fac] = tr;
      }

      for (const sk of uniqueSkillEnNames) {
        const tr = sourceMap.get(sk);
        if (tr && !base.skills[sk]) base.skills[sk] = tr;
      }

      const outPath = path.join(PUBLIC_I18N_DIR, `${spec.code}.json`);
      fs.writeFileSync(outPath, JSON.stringify(base), 'utf-8');
      const sizeKb = (fs.statSync(outPath).size / 1024).toFixed(1);
      const rate = ((itemHits / Math.max(1, uniqueItemEnNames.size)) * 100).toFixed(1);
      console.log(
        `[OK] ${spec.code.padEnd(7)} -> ${rate}% (${itemHits}/${uniqueItemEnNames.size} items, ${Object.keys(base.facilities).length} facilities, ${Object.keys(base.skills).length} skills) [${sizeKb} KB]`,
      );
    } catch (err) {
      console.error(`[ERR] ${spec.code}:`, err instanceof Error ? err.message : err);
      process.exitCode = 1;
    }
  }
}

void main();

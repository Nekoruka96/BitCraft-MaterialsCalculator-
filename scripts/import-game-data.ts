/**
 * BitCraft 生ゲームデータ (SpacetimeDB / BitCraft_GameData JSON) → アプリ用正規化データ変換スクリプト
 *
 * 使い方:
 *   npm run import-data
 *   npm run import-data -- --dry-run
 *
 * レシピ優先度設計:
 *   10: 通常アクティブクラフト（加工と採集の両方がある場合は加工を優先）
 *   15: 通常パッシブクラフト（溶鉱炉・窯・なめし桶・農地等）
 *   18: Hexite系ブースター付きクラフト
 *   25: 通常アイテム変換（水汲み等）
 *   28..62: フィールド採集資源（普遍的スコア順：成熟木・標準鉱脈・専用深根を優先、屋内/枯渇/枯れ木/若い木/植林は後順位）
 *   65: 低ティア出力に対する高ティア素材パッシブ設備
 *   68: 川の泥（Sift）系ふるい分け
 *   75: 精製(Refined)素材の分解ダウングレード
 *   85: 解体・スクラップ (Scrap Bench)
 *   95: 梱包展開・再鍛造 (Unpack / Recraft / Reforge / Salvage)
 *   98: 自己循環レシピ
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  CraftRecipe,
  GameItem,
  RecipeIngredient,
  RecipeOutput,
} from '../src/types/gameData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const RAW_DIR = path.join(ROOT_DIR, 'raw_game_data');
const DATA_DIR = path.join(ROOT_DIR, 'src', 'data');

type JsonRecord = Record<string, unknown>;

const isDryRun = process.argv.includes('--dry-run');

function unwrapOption<T = unknown>(val: unknown): T | undefined {
  if (val === null || val === undefined) return undefined;
  if (typeof val === 'object' && !Array.isArray(val)) {
    const obj = val as JsonRecord;
    if ('some' in obj) return obj.some as T;
    if ('Some' in obj) return obj.Some as T;
    if ('none' in obj || 'None' in obj) return undefined;
  }
  return val as T;
}

function readTableJson(fileName: string): JsonRecord[] {
  const filePath = path.join(RAW_DIR, fileName);
  if (!fs.existsSync(filePath)) return [];
  const rawText = fs.readFileSync(filePath, 'utf-8').replace(/^\uFEFF/, '');
  const parsed: unknown = JSON.parse(rawText);
  if (Array.isArray(parsed)) return parsed as JsonRecord[];
  if (parsed && typeof parsed === 'object') {
    const obj = parsed as JsonRecord;
    if (Array.isArray(obj.rows)) return obj.rows as JsonRecord[];
    if (Array.isArray(obj.data)) return obj.data as JsonRecord[];
    if (Array.isArray(obj.items)) return obj.items as JsonRecord[];
  }
  return [];
}

function toStringId(prefix: string, rawId: unknown): string {
  if (typeof rawId === 'string') {
    const trimmed = rawId.trim();
    return /^-?\d+$/.test(trimmed) ? `${prefix}_${trimmed}` : trimmed;
  }
  if (typeof rawId === 'number') {
    return `${prefix}_${rawId}`;
  }
  return `${prefix}_unknown`;
}

function toNumber(val: unknown, fallback = 0): number {
  const unwrapped = unwrapOption(val);
  if (typeof unwrapped === 'number' && Number.isFinite(unwrapped)) {
    return unwrapped;
  }
  if (typeof unwrapped === 'string' && unwrapped.trim() !== '') {
    const n = Number(unwrapped);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function normalizeIconAsset(rawIcon: unknown): string | undefined {
  const icon = unwrapOption<string>(rawIcon);
  if (!icon || typeof icon !== 'string') return undefined;
  const trimmed = icon.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return trimmed.replace(/^\/+/, '').replace(/\.(png|webp)$/i, '');
}

function slugifyFacilityId(name: string, tier?: number): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (tier && tier > 0 && !slug.includes(`t${tier}`)) {
    return `${slug}_t${tier}`;
  }
  return slug || 'unknown_facility';
}

function resolveItemPrefix(itemType: unknown): string {
  const unwrapped = unwrapOption(itemType);
  if (typeof unwrapped === 'number') {
    return unwrapped === 1 ? 'cargo' : 'item';
  }
  if (typeof unwrapped === 'string') {
    return unwrapped.toLowerCase().includes('cargo') ? 'cargo' : 'item';
  }
  if (unwrapped && typeof unwrapped === 'object') {
    const keys = Object.keys(unwrapped as JsonRecord).map((k) => k.toLowerCase());
    if (keys.some((k) => k.includes('cargo'))) return 'cargo';
  }
  return 'item';
}

interface ParsedStack {
  itemId: string;
  quantity: number;
  probability: number;
}

function parseItemStacks(rawStacks: unknown): ParsedStack[] {
  if (!Array.isArray(rawStacks)) return [];
  const result: ParsedStack[] = [];

  for (const entry of rawStacks) {
    if (!entry) continue;
    if (Array.isArray(entry) && entry.length >= 2) {
      result.push({
        itemId: toStringId('item', entry[0]),
        quantity: Math.max(1, toNumber(entry[1], 1)),
        probability: entry.length >= 3 ? Math.max(0.0001, toNumber(entry[2], 1)) : 1,
      });
      continue;
    }

    if (typeof entry === 'object') {
      const obj = entry as JsonRecord;
      const nested = unwrapOption<JsonRecord>(obj.item_stack);
      const stackObj = nested && typeof nested === 'object' ? nested : obj;

      const rawItemId =
        stackObj.item_id ??
        stackObj.itemId ??
        stackObj.id ??
        stackObj.cargo_id;
      if (rawItemId === undefined || rawItemId === null) continue;

      const prefix =
        stackObj.cargo_id !== undefined
          ? 'cargo'
          : resolveItemPrefix(stackObj.item_type ?? stackObj.itemType);
      const quantity = Math.max(
        1,
        toNumber(stackObj.quantity ?? stackObj.count ?? stackObj.amount, 1),
      );
      const rawProb = toNumber(obj.probability ?? stackObj.probability, 1);

      result.push({
        itemId: toStringId(prefix, rawItemId),
        quantity,
        probability: rawProb > 0 ? rawProb : 1,
      });
    }
  }

  return result;
}

function mergeIngredients(ingredients: RecipeIngredient[]): RecipeIngredient[] {
  const map = new Map<string, number>();
  for (const ing of ingredients) {
    map.set(ing.itemId, (map.get(ing.itemId) ?? 0) + ing.quantity);
  }
  return Array.from(map.entries()).map(([itemId, quantity]) => ({ itemId, quantity }));
}

const GENERIC_TIER_WORDS = new Set([
  'rough',
  'basic',
  'simple',
  'sturdy',
  'fine',
  'exquisite',
  'peerless',
  'ornate',
  'pristine',
  'magnificent',
  'flawless',
  'infused',
  'raw',
  'wild',
  'chunk',
  'piece',
  'plant',
  'wood',
  'the',
  'of',
]);

function extractMeaningfulKeywords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !GENERIC_TIER_WORDS.has(w));
}

/**
 * フィールド採集資源の普遍性スコア（小さいほどデフォルトで優先される: 概ね 28..62）
 */
function scoreFieldResourceExtraction(
  sourceItem: GameItem,
  outputItem: GameItem,
  rawResource: JsonRecord | undefined,
  rawExtProb: number,
  hasDestroyYield: boolean,
): number {
  let score = 44;
  const resName = sourceItem.enName.toLowerCase();
  const resTag = (sourceItem.category ?? '').toLowerCase();

  // 非普遍的・特殊・屋内・枯渇・植林・二次資源へのペナルティ
  if (/\bdepleted\b/.test(resName)) score += 22;
  if (/\binterior\b/.test(resName)) score += 15;
  if (/\b(hexite|corrupted|dungeon|boss|event)\b/.test(resName) || resTag.includes('hexite')) {
    score += 16;
  }
  if (/\b(planted|fully grown|growing)\b/.test(resName)) score += 12;
  if (/\b(dead|stump|fallen|rotten)\b/.test(resName)) score += 8;
  if (/\b(young|small|tiny|sapling)\b/.test(resName)) score += 5;
  if (/\bbaited\b/.test(resName)) score += 5;
  if (/\b(rich|bountiful)\b/.test(resName)) score += 3;

  const spawnPriority = rawResource ? toNumber(rawResource.spawn_priority, 1) : 1;
  if (rawResource && spawnPriority <= 0) {
    score += 12;
  }

  // 普遍的・専用フィールド資源へのボーナス
  // 1. 成熟した木 (Mature Birch Tree / Mature Beech Tree 等) を最優先
  if (/\bmature\b/.test(resName)) {
    score -= 6;
  }

  // 2. 出力アイテム名と資源名の意味キーワード一致（例: Plant Roots <-> Deep Roots, Pyrelite Ore Chunk <-> Pyrelite Vein, Sand <-> Sand Pile）
  const outWords = extractMeaningfulKeywords(outputItem.enName);
  const resWords = new Set(extractMeaningfulKeywords(`${sourceItem.enName} ${sourceItem.category ?? ''}`));
  let matchedKeywords = 0;
  for (const w of outWords) {
    if (resWords.has(w) || (w.endsWith('s') && resWords.has(w.slice(0, -1)))) {
      matchedKeywords++;
    }
  }
  if (matchedKeywords > 0) {
    score -= Math.min(8, matchedKeywords * 5);
  }

  // 3. 抽出確率が高い専用資源を優遇（例: 簡素な深根 rawExtProb=0.03024 vs マツの雑草 0.01008）
  if (rawExtProb > 0 && rawExtProb < 1) {
    score -= Math.min(6, rawExtProb * 180);
  } else if (rawExtProb >= 1) {
    score -= 3;
  }

  // 4. 標準フィールド鉱脈（Large/Medium/Rich/Interior/Depleted の付かないベース鉱脈）をわずかに優遇
  if (
    /\bvein\b/.test(resName) &&
    !/\b(large|medium|rich|interior|depleted)\b/.test(resName)
  ) {
    score -= 1.5;
  }

  // 5. 確定破壊ドロップ付き（ただし高抽出率の専用深根等より強すぎない軽微ボーナス）
  if (hasDestroyYield) {
    score -= 0.5;
  }

  // 6. 大型・高HPのフィールド資源をタイブレーカーで少し優遇（例: Mature Tree hp=22000 > Dendro 6000）
  const maxHp = rawResource ? toNumber(rawResource.max_health, 0) : 0;
  if (maxHp >= 15000 && !/\binterior\b/.test(resName)) {
    score -= 1.5;
  }

  // 7. ティアなし共通素材（樹液など）や低ティア素材に高ティア資源が選ばれるのを防ぐ
  const outTier = outputItem.tier > 0 ? outputItem.tier : 1;
  if (sourceItem.tier > outTier) {
    score += (sourceItem.tier - outTier) * 2.5;
  }

  return Math.max(28, Math.min(64, Math.round(score * 10) / 10));
}

function main() {
  console.log('=== BitCraft Game Data Importer ===');
  console.log(`参照フォルダ: ${RAW_DIR}`);

  const rawItems = readTableJson('item_desc.json');
  const rawCargos = readTableJson('cargo_desc.json');
  const rawResources = readTableJson('resource_desc.json');
  const rawItemLists = readTableJson('item_list_desc.json');
  const rawBuildings = readTableJson('building_desc.json');
  const rawBuildingTypes = readTableJson('building_type_desc.json');
  const rawSkills = readTableJson('skill_desc.json');
  const rawCraftingRecipes = readTableJson('crafting_recipe_desc.json');
  const rawExtractionRecipes = readTableJson('extraction_recipe_desc.json');
  const rawConversionRecipes = readTableJson('item_conversion_recipe_desc.json');
  const rawPlacementRecipes = readTableJson('resource_placement_recipe_desc.json');
  const rawGrowthRecipes = readTableJson('resource_growth_recipe_desc.json');

  if (rawItems.length === 0) {
    console.log('');
    console.log('[INFO] raw_game_data/item_desc.json が見つからないか空です。');
    console.log('既存の初期モックデータ (src/data/items.json, recipes.json) は変更されませんでした。');
    return;
  }

  const skillMap = new Map<string, string>();
  for (const s of rawSkills) {
    const id = s.id ?? s.skill_id;
    const name = String(s.name ?? s.title ?? '').trim();
    if (id !== undefined && name && name !== 'ANY') {
      skillMap.set(String(id), name);
    }
  }

  const buildingTypeMap = new Map<string, string>();
  for (const bt of rawBuildingTypes) {
    const id = bt.id ?? bt.building_type;
    const name = String(bt.name ?? '').trim();
    if (id !== undefined && name) {
      buildingTypeMap.set(String(id), name);
    }
  }
  for (const b of rawBuildings) {
    const id = b.id ?? b.building_id;
    const name = String(b.name ?? '').trim();
    if (id !== undefined && name && !buildingTypeMap.has(String(id))) {
      buildingTypeMap.set(String(id), name);
    }
  }

  const itemListsById = new Map<number, Array<{ probability: number; items: ParsedStack[] }>>();
  for (const listRow of rawItemLists) {
    const listId = toNumber(listRow.id, 0);
    if (listId <= 0 || !Array.isArray(listRow.possibilities)) continue;
    const possibilities: Array<{ probability: number; items: ParsedStack[] }> = [];
    for (const p of listRow.possibilities as JsonRecord[]) {
      const prob = toNumber(p.probability, 1);
      const stacks = parseItemStacks(p.items);
      if (stacks.length > 0 && prob > 0) {
        possibilities.push({ probability: Math.min(1, prob), items: stacks });
      }
    }
    if (possibilities.length > 0) {
      itemListsById.set(listId, possibilities);
    }
  }

  const wrapperItemToListId = new Map<string, number>();
  const compendiumItemIds = new Set<string>();
  const allItemsById = new Map<string, GameItem>();

  // 1. item_desc 読み込み
  for (const row of rawItems) {
    const rawId = row.id ?? row.item_id;
    const enName = String(row.name ?? '').trim();
    if (rawId === undefined || !enName) continue;

    const id = toStringId('item', rawId);
    const listId = toNumber(row.item_list_id, 0);
    const isCompendium = row.compendium_entry !== false;

    if (listId > 0 && !isCompendium) {
      wrapperItemToListId.set(id, listId);
      continue;
    }

    const tier = toNumber(row.tier, 0);
    const tag = typeof row.tag === 'string' && row.tag.trim() ? row.tag.trim() : undefined;
    const rarity = typeof row.rarity === 'string' && row.rarity.trim() ? row.rarity.trim() : undefined;

    if (isCompendium) compendiumItemIds.add(id);

    allItemsById.set(id, {
      id,
      enName,
      tier,
      category: tag,
      entityKind: 'item',
      rarity,
      iconAsset: normalizeIconAsset(row.icon_asset_name ?? row.iconAsset ?? row.icon),
    });
  }

  // 2. cargo_desc 読み込み
  for (const row of rawCargos) {
    const rawId = row.id ?? row.cargo_id;
    const enName = String(row.name ?? '').trim();
    if (rawId === undefined || !enName) continue;

    const id = toStringId('cargo', rawId);
    const tier = toNumber(row.tier, 0);
    const tag = typeof row.tag === 'string' && row.tag.trim() ? row.tag.trim() : 'Cargo';
    const rarity = typeof row.rarity === 'string' && row.rarity.trim() ? row.rarity.trim() : undefined;

    compendiumItemIds.add(id);
    allItemsById.set(id, {
      id,
      enName,
      tier,
      category: tag,
      entityKind: 'cargo',
      rarity,
      iconAsset: normalizeIconAsset(row.icon_asset_name ?? row.iconAsset ?? row.icon),
    });
  }

  // 3. resource_desc 読み込み
  const resourceMap = new Map<string, JsonRecord>();
  for (const row of rawResources) {
    const rawId = row.id ?? row.resource_id;
    const enName = String(row.name ?? '').trim();
    if (rawId === undefined || !enName) continue;

    const id = toStringId('resource', rawId);
    resourceMap.set(id, row);
    const tier = toNumber(row.tier, 0);
    const tag = typeof row.tag === 'string' && row.tag.trim() ? row.tag.trim() : 'Resource';
    const rarity = typeof row.rarity === 'string' && row.rarity.trim() ? row.rarity.trim() : undefined;
    const isCompendium = row.compendium_entry !== false;

    if (isCompendium) compendiumItemIds.add(id);

    allItemsById.set(id, {
      id,
      enName,
      tier,
      category: tag,
      entityKind: 'resource',
      rarity,
      iconAsset: normalizeIconAsset(row.icon_asset_name ?? row.iconAsset ?? row.icon),
    });
  }

  interface ExpandedOutput extends RecipeOutput {
    rawExtProb?: number;
  }

  /** ラッパーアイテム (item_list_id > 0) を実アイテム出力配列に展開する */
  function expandOutputs(stacks: ParsedStack[], isExtraction = false): ExpandedOutput[] {
    const result: ExpandedOutput[] = [];
    for (const s of stacks) {
      const listId = wrapperItemToListId.get(s.itemId);
      if (listId && itemListsById.has(listId)) {
        const possibilities = itemListsById.get(listId)!;

        const singleItems = possibilities
          .filter((p) => p.items.length === 1 && allItemsById.has(p.items[0].itemId))
          .map((p) => ({
            prob: p.probability,
            item: allItemsById.get(p.items[0].itemId)!,
            qty: p.items[0].quantity,
          }));
        const uniqueNames = new Set(singleItems.map((x) => x.item.enName));
        const isSameNameRarityRoll =
          singleItems.length === possibilities.length &&
          singleItems.length >= 2 &&
          uniqueNames.size === 1;

        // 同一アイテム名の品質抽選 OR 85%以上の通常品質 + 高品質ボーナス抽選 (例: 94% Simple Tree Bark + 6% High Quality)
        let basePrimaryItemId: string | null = null;
        if (isSameNameRarityRoll) {
          const commonEntry = singleItems.find((x) => x.item.rarity === 'Common');
          const highestEntry = [...singleItems].sort((a, b) => b.prob - a.prob)[0];
          basePrimaryItemId = (commonEntry ?? highestEntry)?.item.id ?? null;
        } else if (singleItems.length >= 1) {
          const highestEntry = [...singleItems].sort((a, b) => b.prob - a.prob)[0];
          if (highestEntry && highestEntry.prob >= 0.85) {
            basePrimaryItemId = highestEntry.item.id;
          }
        }

        for (const p of possibilities) {
          for (const inner of p.items) {
            if (!allItemsById.has(inner.itemId)) continue;
            if (possibilities.length > 1 && p.probability < 0.02) continue;
            const effectiveProb =
              isExtraction || inner.itemId === basePrimaryItemId
                ? 1
                : Math.min(1, p.probability);
            result.push({
              itemId: inner.itemId,
              quantity: Math.max(1, inner.quantity * s.quantity),
              probability: effectiveProb,
              rawExtProb: isExtraction ? s.probability * p.probability : undefined,
            });
          }
        }
      } else if (allItemsById.has(s.itemId)) {
        const qty =
          isExtraction && s.probability >= 1
            ? Math.max(1, Math.round(s.quantity * s.probability))
            : Math.max(1, s.quantity);
        const prob = isExtraction
          ? 1
          : s.probability > 0 && s.probability <= 1
            ? s.probability
            : 1;
        result.push({
          itemId: s.itemId,
          quantity: qty,
          probability: prob,
          rawExtProb: isExtraction ? s.probability : undefined,
        });
      }
    }

    const dedup = new Map<string, ExpandedOutput>();
    for (const o of result) {
      const prev = dedup.get(o.itemId);
      if (
        !prev ||
        (o.rawExtProb ?? 0) > (prev.rawExtProb ?? 0) ||
        (o.probability ?? 1) > (prev.probability ?? 1)
      ) {
        dedup.set(o.itemId, o);
      }
    }
    return Array.from(dedup.values());
  }

  const recipes: CraftRecipe[] = [];

  // 4. crafting_recipe_desc 変換
  for (const row of rawCraftingRecipes) {
    const rawId = row.id ?? row.recipe_id;
    const recipeName = String(row.name ?? '').trim();
    const rawInputs = parseItemStacks(row.consumed_item_stacks ?? row.inputs);
    const rawOutputs = parseItemStacks(row.crafted_item_stacks ?? row.outputs);

    const inputs = mergeIngredients(
      rawInputs
        .filter((s) => allItemsById.has(s.itemId))
        .map((s) => ({ itemId: s.itemId, quantity: s.quantity })),
    );
    const outputs = expandOutputs(rawOutputs, false).map(({ rawExtProb: _, ...rest }) => rest);

    if (inputs.length === 0 || outputs.length === 0) continue;

    const buildingReq = unwrapOption<JsonRecord>(row.building_requirement);
    const rawBuildingType = buildingReq?.building_type ?? row.building_type ?? row.building_id;
    const buildingTier = toNumber(
      buildingReq?.tier ?? row.required_building_tier ?? row.building_tier,
      0,
    );
    const baseFacilityName =
      (rawBuildingType !== undefined ? buildingTypeMap.get(String(rawBuildingType)) : undefined) ??
      (rawBuildingType !== undefined ? `Building #${rawBuildingType}` : 'Workbench');
    const facilityEnName =
      buildingTier > 0 && !/^T\d+/i.test(baseFacilityName)
        ? `T${buildingTier} ${baseFacilityName}`
        : baseFacilityName;
    const facilityId = slugifyFacilityId(baseFacilityName, buildingTier > 0 ? buildingTier : undefined);

    let skillId: string | undefined;
    let skillEnName: string | undefined;
    let skillLevel: number | undefined;
    const levelReqs = Array.isArray(row.level_requirements)
      ? (row.level_requirements as JsonRecord[])
      : [];
    if (levelReqs.length > 0) {
      const firstReq = levelReqs[0];
      const rawSkill = firstReq.skill_id ?? firstReq.skill;
      if (rawSkill !== undefined && skillMap.has(String(rawSkill))) {
        skillEnName = skillMap.get(String(rawSkill));
        skillId = skillEnName;
      }
      const lvl = toNumber(firstReq.level, 0);
      if (lvl > 0) skillLevel = lvl;
    }

    let toolTier: number | undefined;
    const toolReqs = Array.isArray(row.tool_requirements)
      ? (row.tool_requirements as JsonRecord[])
      : [];
    if (toolReqs.length > 0) {
      const t = toNumber(toolReqs[0].level ?? toolReqs[0].tier, 0);
      if (t > 0) toolTier = t;
    }

    const lowerName = recipeName.toLowerCase();
    const inputIdSet = new Set(inputs.map((i) => i.itemId));
    const inputItems = inputs.map((i) => allItemsById.get(i.itemId)).filter((x): x is GameItem => !!x);
    const outputItems = outputs.map((o) => allItemsById.get(o.itemId)).filter((x): x is GameItem => !!x);

    const isSelfConsuming = outputs.some((o) => inputIdSet.has(o.itemId));
    const isRecraftOrUnpack =
      lowerName.includes('recraft') ||
      lowerName.includes('reforge') ||
      lowerName.includes('unpack') ||
      lowerName.includes('salvage') ||
      lowerName.includes('deconstruct') ||
      lowerName.includes('reclaim') ||
      lowerName.includes('disassemble');
    const isScrapRecipe =
      lowerName.includes('scrap') ||
      baseFacilityName.toLowerCase().includes('scrap bench');

    // 精製素材を未精製素材へ逆戻し分解するレシピ（例: Split Refined Rough Leather -> Rough Leather）
    const isRefinedDowngrade =
      inputItems.some((i) => /\brefined\b/i.test(i.enName)) &&
      outputItems.every((o) => !/\brefined\b/i.test(o.enName)) &&
      /split|break|unrefine/i.test(lowerName);

    // 川の泥 (Sift / River Muck) のふるい分けレシピ（鉱石塊や砂山より後順位にする）
    const isSiftRecipe = inputItems.some(
      (i) => (i.category ?? '').toLowerCase() === 'sift' || /river muck/i.test(i.enName),
    );

    // Hexite ブースター消費の倍増レシピ
    const isHexiteBooster = inputItems.some((i) => /hexite.*fragment/i.test(i.enName));

    const isPassive = row.is_passive === true;
    const maxInputT = inputItems.reduce((m, inp) => Math.max(m, inp.tier ?? 0), 0);
    const maxOutputT = outputItems.reduce((m, out) => Math.max(m, out.tier ?? 0), 0);
    const isOverTierPassive = isPassive && maxOutputT <= 1 && maxInputT >= 4;

    let priority = 10;
    if (isSelfConsuming) {
      priority = 98;
    } else if (isRecraftOrUnpack) {
      priority = 95;
    } else if (isScrapRecipe) {
      priority = 85;
    } else if (isRefinedDowngrade) {
      priority = 75;
    } else if (isSiftRecipe) {
      priority = 68;
    } else if (isOverTierPassive) {
      priority = 65;
    } else if (isHexiteBooster) {
      priority = 18;
    } else if (isPassive) {
      priority = 15;
    }

    const craftTime = toNumber(row.time_requirement, 0);

    recipes.push({
      id: toStringId('craft', rawId ?? recipes.length + 1),
      name: recipeName || undefined,
      type: 'crafting',
      facilityId,
      facilityEnName,
      skillId,
      skillEnName,
      skillLevel,
      toolTier,
      inputs,
      outputs,
      craftTimeSeconds: craftTime > 0 ? craftTime : undefined,
      priority,
    });
  }

  // 5. item_conversion_recipe_desc 変換
  for (const row of rawConversionRecipes) {
    const rawId = row.id;
    const rawInputs = parseItemStacks(row.input_items);
    const outSingle = unwrapOption<JsonRecord>(row.output_item);
    const rawOutputs = outSingle ? parseItemStacks([outSingle]) : [];

    const inputs = mergeIngredients(
      rawInputs
        .filter((s) => allItemsById.has(s.itemId))
        .map((s) => ({ itemId: s.itemId, quantity: s.quantity })),
    );
    const outputs = expandOutputs(rawOutputs, false).map(({ rawExtProb: _, ...rest }) => rest);
    if (inputs.length === 0 || outputs.length === 0) continue;

    const actionName = String(row.string_context ?? row.name ?? 'Convert').trim() || 'Convert';
    const eqTier = toNumber(row.required_equipment_tier, 0);
    const convName = String(row.name ?? '').trim();
    const isUnpackConv = /unpack|salvage|deconstruct/i.test(`${actionName} ${convName}`);

    recipes.push({
      id: toStringId('conv', rawId ?? recipes.length + 1),
      name: convName || undefined,
      type: 'crafting',
      facilityId: slugifyFacilityId(actionName),
      facilityEnName: actionName,
      toolTier: eqTier > 0 ? eqTier : undefined,
      inputs,
      outputs,
      craftTimeSeconds: toNumber(row.time_cost, 0) || undefined,
      priority: isUnpackConv ? 90 : 25,
    });
  }

  // 6 & 7. フィールド採集レシピ統合（extraction_recipe_desc + resource_desc.on_destroy_yield）
  // 同一 (sourceId -> outputItemId) の重複を排除し、出力アイテムごとに普遍的フィールド資源スコアを付与する
  interface ExtractionCandidate {
    sourceId: string;
    outputItemId: string;
    quantity: number;
    verb: string;
    skillId?: string;
    skillEnName?: string;
    skillLevel?: number;
    toolTier?: number;
    craftTime?: number;
    rawExtProb: number;
    hasDestroyYield: boolean;
    recipeId: string;
  }

  const extractionCandidates = new Map<string, ExtractionCandidate>();

  // まず extraction_recipe_desc を登録
  for (const row of rawExtractionRecipes) {
    const rawId = row.id ?? row.recipe_id;
    const rawOutputs = parseItemStacks(row.extracted_item_stacks ?? row.outputs);
    const outputs = expandOutputs(rawOutputs, true);
    if (outputs.length === 0) continue;

    let sourceId: string | undefined;
    const rawResId = toNumber(row.resource_id, 0);
    const rawCargoId = toNumber(row.cargo_id, 0);
    if (rawCargoId > 0) {
      const cId = toStringId('cargo', rawCargoId);
      if (allItemsById.has(cId)) sourceId = cId;
    } else if (rawResId > 0) {
      const rId = toStringId('resource', rawResId);
      if (allItemsById.has(rId)) sourceId = rId;
    }
    if (!sourceId) continue;

    const verb = String(row.verb_phrase ?? row.action_name ?? 'Extract').trim() || 'Extract';
    let skillId: string | undefined;
    let skillEnName: string | undefined;
    let skillLevel: number | undefined;
    const levelReqs = Array.isArray(row.level_requirements)
      ? (row.level_requirements as JsonRecord[])
      : [];
    if (levelReqs.length > 0) {
      const firstReq = levelReqs[0];
      const rawSkill = firstReq.skill_id ?? firstReq.skill;
      if (rawSkill !== undefined && skillMap.has(String(rawSkill))) {
        skillEnName = skillMap.get(String(rawSkill));
        skillId = skillEnName;
      }
      const lvl = toNumber(firstReq.level, 0);
      if (lvl > 0) skillLevel = lvl;
    }

    let toolTier: number | undefined;
    const toolReqs = Array.isArray(row.tool_requirements)
      ? (row.tool_requirements as JsonRecord[])
      : [];
    if (toolReqs.length > 0) {
      const t = toNumber(toolReqs[0].level ?? toolReqs[0].tier, 0);
      if (t > 0) toolTier = t;
    }

    const craftTime = toNumber(row.time_requirement, 0) || undefined;

    for (const out of outputs) {
      const pairKey = `${sourceId}__${out.itemId}`;
      const prev = extractionCandidates.get(pairKey);
      const prob = out.rawExtProb ?? 0;
      if (!prev || prob > prev.rawExtProb) {
        extractionCandidates.set(pairKey, {
          sourceId,
          outputItemId: out.itemId,
          quantity: out.quantity,
          verb,
          skillId,
          skillEnName,
          skillLevel,
          toolTier,
          craftTime,
          rawExtProb: prob,
          hasDestroyYield: prev?.hasDestroyYield ?? false,
          recipeId: `ext_${sourceId}_${out.itemId}_${rawId}`,
        });
      }
    }
  }

  // 次に resource_desc.on_destroy_yield をマージ（既存の (resource -> item) があれば統合し重複させない）
  for (const [resourceId, row] of resourceMap.entries()) {
    const yieldStacks = parseItemStacks(row.on_destroy_yield);
    if (yieldStacks.length === 0) continue;
    const outputs = expandOutputs(yieldStacks, true);
    if (outputs.length === 0) continue;

    const resTag = String(row.tag ?? '').toLowerCase();
    const isTree = resTag.includes('tree');
    const isOre =
      resTag.includes('ore') ||
      resTag.includes('rock') ||
      resTag.includes('sand') ||
      resTag.includes('clay');
    const verb = isTree ? 'Chop' : isOre ? 'Mine' : 'Harvest';
    const skillName = isTree ? 'Forestry' : isOre ? 'Mining' : 'Foraging';
    const tier = toNumber(row.tier, 1);

    for (const out of outputs) {
      const pairKey = `${resourceId}__${out.itemId}`;
      const existing = extractionCandidates.get(pairKey);
      if (existing) {
        existing.hasDestroyYield = true;
        existing.quantity = Math.max(existing.quantity, out.quantity);
      } else {
        extractionCandidates.set(pairKey, {
          sourceId: resourceId,
          outputItemId: out.itemId,
          quantity: out.quantity,
          verb,
          skillId: skillName,
          skillEnName: skillName,
          toolTier: tier > 0 ? tier : undefined,
          rawExtProb: 0,
          hasDestroyYield: true,
          recipeId: `yield_${resourceId}_${out.itemId}`,
        });
      }
    }
  }

  // 各採集候補を個別レシピとして出力（出力アイテムごとに普遍的フィールド資源スコアを正確に適用するため）
  for (const cand of extractionCandidates.values()) {
    const sourceItem = allItemsById.get(cand.sourceId);
    const outputItem = allItemsById.get(cand.outputItemId);
    if (!sourceItem || !outputItem) continue;

    const rawRes = resourceMap.get(cand.sourceId);
    const priority = scoreFieldResourceExtraction(
      sourceItem,
      outputItem,
      rawRes,
      cand.rawExtProb,
      cand.hasDestroyYield,
    );

    recipes.push({
      id: cand.recipeId,
      type: 'extraction',
      facilityId: slugifyFacilityId(cand.verb),
      facilityEnName: cand.verb,
      skillId: cand.skillId,
      skillEnName: cand.skillEnName,
      skillLevel: cand.skillLevel,
      toolTier: cand.toolTier,
      inputs: [{ itemId: cand.sourceId, quantity: 1 }],
      outputs: [{ itemId: cand.outputItemId, quantity: cand.quantity, probability: 1 }],
      craftTimeSeconds: cand.craftTime,
      priority,
    });
  }

  // 8. 植林・栽培レシピ（プレイヤーが意図的に植える Planted 系のみ展開し、野生資源のリスポーンは展開しない）
  for (const row of rawPlacementRecipes) {
    const targetResId = toStringId('resource', row.resource_description_id);
    const targetRes = allItemsById.get(targetResId);
    if (!targetRes) continue;
    const inputs = mergeIngredients([
      ...parseItemStacks(row.consumed_item_stacks),
      ...parseItemStacks(row.consumed_cargo_stacks),
    ]
      .filter((s) => allItemsById.has(s.itemId))
      .map((s) => ({ itemId: s.itemId, quantity: s.quantity })));

    if (inputs.length === 0) continue;

    let skillId: string | undefined;
    let skillEnName: string | undefined;
    let skillLevel: number | undefined;
    const levelReqs = Array.isArray(row.level_requirements)
      ? (row.level_requirements as JsonRecord[])
      : [];
    if (levelReqs.length > 0) {
      const rawSkill = levelReqs[0].skill_id;
      if (rawSkill !== undefined && skillMap.has(String(rawSkill))) {
        skillEnName = skillMap.get(String(rawSkill));
        skillId = skillEnName;
      }
      const lvl = toNumber(levelReqs[0].level, 0);
      if (lvl > 0) skillLevel = lvl;
    }

    recipes.push({
      id: toStringId('plant', row.id),
      type: 'cultivation',
      facilityId: 'plant_action',
      facilityEnName: 'Plant',
      skillId,
      skillEnName,
      skillLevel,
      inputs,
      outputs: [{ itemId: targetResId, quantity: 1, probability: 1 }],
      priority: 52,
    });
  }

  for (const row of rawGrowthRecipes) {
    const srcResId = toStringId('resource', row.resource_id);
    const grownResId = toStringId('resource', row.grown_resource_id);
    const srcRes = allItemsById.get(srcResId);
    const grownRes = allItemsById.get(grownResId);
    if (!srcRes || !grownRes || srcResId === grownResId) continue;

    // 野生リスポーン（Depleted -> Vein や Growing Sapling -> Young Tree）は除外し、
    // プレイヤーが植林した Planted 系のみ育成チェーンとして保持する
    if (!/^planted\b/i.test(srcRes.enName)) continue;

    recipes.push({
      id: toStringId('grow', row.id),
      type: 'cultivation',
      facilityId: 'growth_action',
      facilityEnName: 'Grow',
      skillId: 'Forestry',
      skillEnName: 'Forestry',
      inputs: [{ itemId: srcResId, quantity: 1 }],
      outputs: [{ itemId: grownResId, quantity: 1, probability: 1 }],
      priority: 55,
    });
  }

  const referencedInRecipes = new Set<string>();
  for (const r of recipes) {
    for (const i of r.inputs) referencedInRecipes.add(i.itemId);
    for (const o of r.outputs) referencedInRecipes.add(o.itemId);
  }

  const normalizedItems = Array.from(allItemsById.values())
    .filter((item) => compendiumItemIds.has(item.id) || referencedInRecipes.has(item.id))
    .sort((a, b) => {
      if (a.tier !== b.tier) return a.tier - b.tier;
      const catA = a.category ?? 'zzz';
      const catB = b.category ?? 'zzz';
      if (catA !== catB) return catA.localeCompare(catB);
      return a.enName.localeCompare(b.enName);
    });

  const maxInputTierOf = (r: CraftRecipe): number => {
    let maxT = 0;
    for (const inp of r.inputs) {
      const t = allItemsById.get(inp.itemId)?.tier ?? 0;
      if (t > maxT) maxT = t;
    }
    return maxT;
  };

  recipes.sort((a, b) => {
    const pa = a.priority ?? 50;
    const pb = b.priority ?? 50;
    if (pa !== pb) return pa - pb;
    const ta = maxInputTierOf(a);
    const tb = maxInputTierOf(b);
    if (ta !== tb) return ta - tb;
    const la = a.skillLevel ?? 0;
    const lb = b.skillLevel ?? 0;
    if (la !== lb) return la - lb;
    if (a.inputs.length !== b.inputs.length) return a.inputs.length - b.inputs.length;
    return a.id.localeCompare(b.id);
  });

  console.log(`変換結果:`);
  console.log(`  - アイテム総数: ${normalizedItems.length}`);
  console.log(
    `    (Item: ${normalizedItems.filter((i) => i.entityKind === 'item').length}, Cargo: ${normalizedItems.filter((i) => i.entityKind === 'cargo').length}, Resource: ${normalizedItems.filter((i) => i.entityKind === 'resource').length})`,
  );
  console.log(`  - レシピ総数  : ${recipes.length}`);
  console.log(
    `    (Crafting: ${recipes.filter((r) => r.type === 'crafting').length}, Extraction: ${recipes.filter((r) => r.type === 'extraction').length}, Cultivation: ${recipes.filter((r) => r.type === 'cultivation').length})`,
  );

  if (isDryRun) {
    console.log('[DRY RUN] ファイルへの書き込みをスキップしました。');
    return;
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(path.join(DATA_DIR, 'items.json'), JSON.stringify(normalizedItems), 'utf-8');
  fs.writeFileSync(path.join(DATA_DIR, 'recipes.json'), JSON.stringify(recipes), 'utf-8');

  console.log(`書き込み完了:`);
  console.log(`  - ${path.join(DATA_DIR, 'items.json')} (${(fs.statSync(path.join(DATA_DIR, 'items.json')).size / 1024).toFixed(1)} KB)`);
  console.log(`  - ${path.join(DATA_DIR, 'recipes.json')} (${(fs.statSync(path.join(DATA_DIR, 'recipes.json')).size / 1024).toFixed(1)} KB)`);
}

main();

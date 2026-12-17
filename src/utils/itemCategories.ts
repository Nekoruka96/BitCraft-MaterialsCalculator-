import type { GameItem } from '../types/gameData';

export type ItemCategoryGroupId =
  | 'wood'
  | 'mineral'
  | 'plant'
  | 'alchemy'
  | 'food'
  | 'textile'
  | 'tool'
  | 'equipment'
  | 'building'
  | 'cargo'
  | 'resource'
  | 'other';

export interface ItemCategoryGroupMeta {
  id: ItemCategoryGroupId;
  label: string;
  order: number;
}

export const ITEM_CATEGORY_GROUPS: ItemCategoryGroupMeta[] = [
  { id: 'wood', label: '木材・加工材', order: 1 },
  { id: 'mineral', label: '鉱石・金属・石材・ガラス', order: 2 },
  { id: 'plant', label: '植物・種・採取・農業', order: 3 },
  { id: 'alchemy', label: '錬金・学問・研究', order: 4 },
  { id: 'food', label: '料理・魚・食材', order: 5 },
  { id: 'textile', label: '繊維・革・布', order: 6 },
  { id: 'tool', label: 'ツール・道具', order: 7 },
  { id: 'equipment', label: '武器・防具・装飾', order: 8 },
  { id: 'building', label: '建築・家具・権利書', order: 9 },
  { id: 'cargo', label: '梱包・カーゴ・動物', order: 10 },
  { id: 'resource', label: '採取リソース（フィールド資源）', order: 11 },
  { id: 'other', label: '通貨・コスメ・その他', order: 12 },
];

const GROUP_MAP = new Map<ItemCategoryGroupId, ItemCategoryGroupMeta>(
  ITEM_CATEGORY_GROUPS.map((g) => [g.id, g]),
);

export function getCategoryGroupMeta(id: ItemCategoryGroupId): ItemCategoryGroupMeta {
  return GROUP_MAP.get(id) ?? ITEM_CATEGORY_GROUPS[ITEM_CATEGORY_GROUPS.length - 1];
}

/**
 * BitCraft の tag・entityKind から整理された日本語大分類（種類グループ）を決定
 */
export function classifyItemCategoryGroup(item: GameItem): ItemCategoryGroupId {
  const tag = (item.category ?? '').toLowerCase();
  const name = item.enName.toLowerCase();

  // 採取リソース（フィールドの自然資源）
  if (item.entityKind === 'resource') {
    return 'resource';
  }

  // 梱包・パッケージ・カーゴ
  if (
    tag.includes('package') ||
    tag.includes('shipment') ||
    tag.includes('bundle') ||
    tag === 'cargo'
  ) {
    return 'cargo';
  }

  // ツール・道具
  if (
    tag.includes('tool') ||
    tag.includes("treeplanter's pot") ||
    tag === 'tap' ||
    tag.includes('empty bucket')
  ) {
    return 'tool';
  }

  // 武器・防具・装飾
  if (
    tag.includes('armor') ||
    tag.includes('weapon') ||
    tag.includes('clothing') ||
    tag.includes('jewelry') ||
    tag.includes('trinket') ||
    tag.includes('dungeon equipment') ||
    tag.includes('shield')
  ) {
    return 'equipment';
  }

  // 建築・家具・権利書
  if (
    tag.includes('furniture') ||
    tag.includes('deed') ||
    tag.includes('structure') ||
    tag.includes('building') ||
    tag.includes('ornament') ||
    tag.includes('paving') ||
    tag.includes('wall')
  ) {
    return 'building';
  }

  // 木材・林業加工材
  if (
    tag.includes('plank') ||
    tag.includes('wood') ||
    tag.includes('timber') ||
    tag.includes('log') ||
    tag.includes('trunk') ||
    tag.includes('bark') ||
    tag.includes('stick') ||
    tag.includes('charcoal') ||
    tag.includes('lumber') ||
    tag.includes('dowel')
  ) {
    return 'wood';
  }

  // 錬金・学問・研究・油・樹脂
  if (
    tag.includes('polish') ||
    tag.includes('resin') ||
    tag.includes('pitch') ||
    tag.includes('oil') ||
    tag.includes('elixir') ||
    tag.includes('potion') ||
    tag.includes('codex') ||
    tag.includes('research') ||
    tag.includes('journal') ||
    tag.includes('parchment') ||
    tag.includes('ink') ||
    tag.includes('alchemy') ||
    tag.includes('energy') ||
    tag.includes('catalyst') ||
    tag.includes('essence') ||
    tag.includes('powder')
  ) {
    return 'alchemy';
  }

  // 鉱石・金属・石材・ガラス・宝石
  if (
    tag.includes('ore') ||
    tag.includes('ingot') ||
    tag.includes('metal') ||
    tag.includes('bar') ||
    tag.includes('stone') ||
    tag.includes('brick') ||
    tag.includes('clay') ||
    tag.includes('sand') ||
    tag.includes('glass') ||
    tag.includes('vial') ||
    tag.includes('gem') ||
    tag.includes('rock') ||
    tag.includes('pebble') ||
    tag.includes('chunk') ||
    tag.includes('sift') ||
    tag.includes('flint') ||
    tag.includes('mortar') ||
    tag.includes('molten') ||
    tag.includes('scrap') ||
    tag.includes('mineral')
  ) {
    return 'mineral';
  }

  // 繊維・革・布
  if (
    tag.includes('cloth') ||
    tag.includes('leather') ||
    tag.includes('hide') ||
    tag.includes('pelt') ||
    tag.includes('thread') ||
    tag.includes('rope') ||
    tag.includes('string') ||
    tag.includes('fabric') ||
    tag.includes('wool') ||
    tag.includes('silk') ||
    tag.includes('feather') ||
    tag.includes('tallow') ||
    tag.includes('bone')
  ) {
    return 'textile';
  }

  // 植物・種・農業・採取
  if (
    tag.includes('sapling') ||
    tag.includes('seed') ||
    tag.includes('flower') ||
    tag.includes('berry') ||
    tag.includes('grain') ||
    tag.includes('vegetable') ||
    tag.includes('mushroom') ||
    tag.includes('fiber') ||
    tag.includes('plant') ||
    tag.includes('fertilizer') ||
    tag.includes('sap') ||
    tag.includes('herb') ||
    tag.includes('crop') ||
    tag.includes('mulch')
  ) {
    return 'plant';
  }

  // 料理・魚・食材
  if (
    tag.includes('meal') ||
    tag.includes('food') ||
    tag.includes('fish') ||
    tag.includes('bait') ||
    tag.includes('meat') ||
    tag.includes('tea') ||
    tag.includes('water') ||
    tag.includes('flour') ||
    tag.includes('bread') ||
    tag.includes('soup') ||
    tag.includes('spice') ||
    tag.includes('egg') ||
    tag.includes('milk')
  ) {
    return 'food';
  }

  // カーゴ（動物などその他カーゴ）
  if (item.entityKind === 'cargo' || tag.includes('animal')) {
    return 'cargo';
  }

  if (name.includes('plank') || name.includes('wood')) return 'wood';
  return 'other';
}

export interface GroupedItemsSection<T> {
  group: ItemCategoryGroupMeta;
  entries: T[];
}

/**
 * 任意のアイテム配列（またはアイテムを含むラッパー配列）を
 * 種類グループ順 → 細分類タグ(category)順 → ティア順 → 名前順 に整然とグルーピング
 */
export function groupByCategory<T>(
  entries: T[],
  getItem: (entry: T) => GameItem,
  getLabel: (entry: T) => string,
): GroupedItemsSection<T>[] {
  const buckets = new Map<ItemCategoryGroupId, T[]>();

  for (const entry of entries) {
    const item = getItem(entry);
    const groupId = classifyItemCategoryGroup(item);
    const list = buckets.get(groupId);
    if (list) {
      list.push(entry);
    } else {
      buckets.set(groupId, [entry]);
    }
  }

  const sections: GroupedItemsSection<T>[] = [];
  for (const group of ITEM_CATEGORY_GROUPS) {
    const list = buckets.get(group.id);
    if (!list || list.length === 0) continue;

    list.sort((a, b) => {
      const ia = getItem(a);
      const ib = getItem(b);
      const catA = (ia.category ?? 'zzz').toLowerCase();
      const catB = (ib.category ?? 'zzz').toLowerCase();
      if (catA !== catB) return catA.localeCompare(catB);

      const ta = ia.tier > 0 ? ia.tier : 99;
      const tb = ib.tier > 0 ? ib.tier : 99;
      if (ta !== tb) return ta - tb;

      return getLabel(a).localeCompare(getLabel(b), 'ja');
    });

    sections.push({ group, entries: list });
  }

  return sections;
}

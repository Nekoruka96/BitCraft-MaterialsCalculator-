/**
 * Bitjita 公開API連携クライアント（全ストレージ個別ON/OFF & 保管場所内訳トラッキング対応）
 * Viteプロキシ `/api/bitjita/*` -> `https://bitjita.com/api/*` 経由でCORSを回避して取得する。
 */

import type { OwnedLocationEntry } from '../types/gameData';

const API_BASE = '/api/bitjita';

export type StorageCategory =
  | 'hand'
  | 'toolbelt'
  | 'wallet'
  | 'regional_bank'
  | 'town_stash'
  | 'vehicle'
  | 'personal_cache'
  | 'recovery'
  | 'housing'
  | 'claim';

export interface StorageCategoryGroupMeta {
  id: string;
  label: string;
  categories: StorageCategory[];
}

export const STORAGE_CATEGORY_GROUPS: StorageCategoryGroupMeta[] = [
  { id: 'personal', label: '手持ち・ツールベルト・ウォレット', categories: ['hand', 'toolbelt', 'wallet'] },
  { id: 'regional_bank', label: 'リージョン銀行（リージョン別）', categories: ['regional_bank'] },
  { id: 'town_stash', label: 'タウン個人倉庫 (Settlement Stash)', categories: ['town_stash'] },
  { id: 'vehicle', label: '乗り物（馬・荷車・船など）', categories: ['vehicle'] },
  { id: 'personal_cache', label: '個人キャッシュ・露店', categories: ['personal_cache'] },
  { id: 'recovery', label: '回収チェスト (Recovery Chest)', categories: ['recovery'] },
  { id: 'housing', label: '個人ハウス倉庫', categories: ['housing'] },
  { id: 'claim', label: 'クレーム倉庫', categories: ['claim'] },
];

export interface BitjitaPlayerSummary {
  entityId: string;
  username: string;
  signedIn?: boolean;
  regionId?: number;
}

export interface BitjitaClaimSummary {
  entityId: string;
  name: string;
  regionId?: number;
  regionName?: string;
  isOwner?: boolean;
  hasInventoryPermission?: boolean;
}

export interface BitjitaPlayerProfile extends BitjitaPlayerSummary {
  claims: BitjitaClaimSummary[];
}

export interface SyncConfig {
  player: BitjitaPlayerSummary | null;
  /** 取得対象クレーム（所属クレーム + 手動追加クレーム） */
  selectedClaims: BitjitaClaimSummary[];
  /** 個別にOFF（除外）にしたストレージソースID一覧 */
  disabledSourceIds: string[];
  /** 自動更新間隔（秒）。0 の場合は手動更新のみ */
  autoRefreshSeconds: number;
}

export interface SyncedStorageEntry {
  itemId: string;
  quantity: number;
  /** どのチェスト・銀行・乗り物に入っているかの詳細表示名 */
  detailLocation: string;
}

export interface SyncedStorageSource {
  id: string;
  category: StorageCategory;
  label: string;
  subLabel?: string;
  regionId?: number;
  stackCount: number;
  totalQuantity: number;
  entries: SyncedStorageEntry[];
}

export interface SyncSnapshot {
  sources: SyncedStorageSource[];
  syncedAt: number;
  warnings: string[];
}

export interface AggregatedInventory {
  ownedQuantities: Record<string, number>;
  ownedLocations: Record<string, OwnedLocationEntry[]>;
  enabledSourceCount: number;
  totalSourceCount: number;
  uniqueItemsCount: number;
  totalQuantity: number;
}

export const DEFAULT_SYNC_CONFIG: SyncConfig = {
  player: null,
  selectedClaims: [],
  disabledSourceIds: [],
  autoRefreshSeconds: 30,
};

type JsonRecord = Record<string, unknown>;

async function fetchJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) detail = body.error;
    } catch {
      // ignore
    }
    const err = new Error(detail) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return (await res.json()) as T;
}

export async function searchBitjitaPlayers(
  query: string,
  signal?: AbortSignal,
): Promise<BitjitaPlayerSummary[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const data = await fetchJson<{ players?: JsonRecord[] }>(
    `/players?q=${encodeURIComponent(trimmed)}`,
    signal,
  );
  return (data.players ?? [])
    .map((p) => ({
      entityId: String(p.entityId ?? ''),
      username: String(p.username ?? ''),
      signedIn: Boolean(p.signedIn),
      regionId: typeof p.regionId === 'number' ? p.regionId : undefined,
    }))
    .filter((p) => p.entityId && p.username);
}

export async function fetchBitjitaPlayerProfile(
  playerId: string,
  signal?: AbortSignal,
): Promise<BitjitaPlayerProfile> {
  const data = await fetchJson<{ player?: JsonRecord }>(
    `/players/${encodeURIComponent(playerId)}`,
    signal,
  );
  const p = data.player ?? {};
  const rawClaims = Array.isArray(p.claims) ? (p.claims as JsonRecord[]) : [];
  const claims: BitjitaClaimSummary[] = rawClaims
    .map((c) => {
      const perms = (c.memberPermissions ?? {}) as JsonRecord;
      return {
        entityId: String(c.entityId ?? ''),
        name: String(c.name ?? 'Unnamed Claim'),
        regionId: typeof c.regionId === 'number' ? c.regionId : undefined,
        regionName: typeof c.regionName === 'string' ? c.regionName : undefined,
        isOwner: Boolean(c.isOwner),
        hasInventoryPermission:
          Boolean(c.isOwner) ||
          Number(perms.inventoryPermission ?? 0) > 0 ||
          Number(perms.coOwnerPermission ?? 0) > 0,
      };
    })
    .filter((c) => c.entityId);

  return {
    entityId: String(p.entityId ?? playerId),
    username: String(p.username ?? ''),
    signedIn: Boolean(p.signedIn),
    regionId: typeof p.regionId === 'number' ? p.regionId : undefined,
    claims,
  };
}

export async function searchBitjitaClaims(
  query: string,
  signal?: AbortSignal,
): Promise<BitjitaClaimSummary[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const data = await fetchJson<{ claims?: JsonRecord[] }>(
    `/claims?q=${encodeURIComponent(trimmed)}&limit=15`,
    signal,
  );
  return (data.claims ?? [])
    .map((c) => ({
      entityId: String(c.entityId ?? ''),
      name: String(c.name ?? 'Unnamed Claim'),
      regionId: typeof c.regionId === 'number' ? c.regionId : undefined,
      regionName: typeof c.regionName === 'string' ? c.regionName : undefined,
    }))
    .filter((c) => c.entityId);
}

function parsePocketsToEntries(
  pockets: unknown,
  detailLocation: string,
): { entries: SyncedStorageEntry[]; stackCount: number; totalQuantity: number } {
  if (!Array.isArray(pockets)) {
    return { entries: [], stackCount: 0, totalQuantity: 0 };
  }

  const byItem = new Map<string, number>();
  let stackCount = 0;
  let totalQuantity = 0;

  for (const pocket of pockets) {
    if (!pocket || typeof pocket !== 'object') continue;
    const contents = (pocket as JsonRecord).contents;
    if (!contents || typeof contents !== 'object') continue;

    const c = contents as JsonRecord;
    const rawId = c.itemId ?? c.item_id;
    const qty = Number(c.quantity ?? 0);
    if (rawId === undefined || rawId === null || !Number.isFinite(qty) || qty <= 0) {
      continue;
    }

    const rawType = c.itemType ?? c.item_type;
    const isCargo =
      rawType === 1 ||
      rawType === '1' ||
      (typeof rawType === 'string' && rawType.toLowerCase().includes('cargo'));

    const normalizedId = `${isCargo ? 'cargo' : 'item'}_${String(rawId)}`;
    const floored = Math.floor(qty);
    byItem.set(normalizedId, (byItem.get(normalizedId) ?? 0) + floored);
    stackCount++;
    totalQuantity += floored;
  }

  const entries: SyncedStorageEntry[] = Array.from(byItem.entries()).map(
    ([itemId, quantity]) => ({
      itemId,
      quantity,
      detailLocation,
    }),
  );

  return { entries, stackCount, totalQuantity };
}

function classifyPlayerInventory(inv: JsonRecord): {
  sourceId: string;
  category: StorageCategory;
  label: string;
  subLabel?: string;
  regionId?: number;
  mergeKey?: string;
} {
  const entityId = String(inv.entityId ?? '');
  const invName = typeof inv.inventoryName === 'string' ? inv.inventoryName.trim() : '';
  const bldgName = typeof inv.buildingName === 'string' ? inv.buildingName.trim() : '';
  const claimName = typeof inv.claimName === 'string' ? inv.claimName.trim() : '';
  const regionId = typeof inv.regionId === 'number' ? inv.regionId : undefined;
  const ownerEntityId = String(inv.ownerEntityId ?? '');
  const lower = invName.toLowerCase();
  const regionTag = regionId !== undefined ? `R${regionId}` : undefined;

  if (lower === 'inventory') {
    return {
      sourceId: `inv_hand_${entityId}`,
      category: 'hand',
      label: '手持ち (Inventory)',
      subLabel: regionTag,
      regionId,
    };
  }
  if (lower === 'toolbelt') {
    return {
      sourceId: `inv_toolbelt_${entityId}`,
      category: 'toolbelt',
      label: 'ツールベルト (Toolbelt)',
      subLabel: regionTag,
      regionId,
    };
  }
  if (lower === 'wallet') {
    return {
      sourceId: `inv_wallet_${entityId}`,
      category: 'wallet',
      label: 'ウォレット (Wallet)',
      subLabel: regionTag,
      regionId,
    };
  }
  if (lower.startsWith('recovery chest')) {
    // 同じリージョンの回収チェストはリージョン単位でまとめる
    const key = `recovery_${regionTag ?? 'unknown'}`;
    return {
      sourceId: key,
      category: 'recovery',
      label: `回収チェスト (${regionTag ?? '不明'})`,
      subLabel: 'Recovery Chest',
      regionId,
      mergeKey: key,
    };
  }
  // リージョン銀行: inventoryName=null かつ ownerEntityId="0" または名前に Regional Bank / Bank を含む
  if (
    (!invName && ownerEntityId === '0') ||
    lower.includes('regional bank') ||
    bldgName.toLowerCase().includes('regional bank')
  ) {
    const key = `regional_bank_${regionTag ?? entityId}`;
    return {
      sourceId: key,
      category: 'regional_bank',
      label: `リージョン銀行 (${regionTag ?? entityId})`,
      subLabel: claimName || 'Regional Bank',
      regionId,
      mergeKey: key,
    };
  }
  // タウン個人倉庫 (Settlement Stash / Bank)
  if (
    lower.includes('settlement stash') ||
    bldgName.toLowerCase().includes('settlement stash') ||
    lower.includes('bank') ||
    bldgName.toLowerCase().includes('bank')
  ) {
    return {
      sourceId: `stash_${entityId}`,
      category: 'town_stash',
      label: claimName ? `個人倉庫: ${claimName}` : invName || bldgName,
      subLabel: [bldgName || invName, regionTag].filter(Boolean).join(' · '),
      regionId,
    };
  }
  // 個人キャッシュ・露店
  if (
    lower.includes('personal cache') ||
    lower.includes('trader stand') ||
    lower.includes('barter') ||
    lower.includes('cache')
  ) {
    return {
      sourceId: `cache_${entityId}`,
      category: 'personal_cache',
      label: invName || `個人キャッシュ (${entityId})`,
      subLabel: [claimName, regionTag].filter(Boolean).join(' · ') || undefined,
      regionId,
    };
  }
  // 馬・荷車・船などの乗り物 / デプロイアブル
  return {
    sourceId: `vehicle_${entityId}`,
    category: 'vehicle',
    label: invName || bldgName || `移動手段 (${regionTag ?? entityId})`,
    subLabel: [claimName, regionTag].filter(Boolean).join(' · ') || undefined,
    regionId,
  };
}

/**
 * プレイヤーのすべてのストレージ（手持ち・ツールベルト・リージョン銀行・タウン倉庫・乗り物・ハウス・選択クレーム）を
 * 個別ソース単位でスナップショット取得する
 */
export async function fetchSyncSnapshot(
  config: SyncConfig,
  signal?: AbortSignal,
): Promise<SyncSnapshot> {
  const sourcesById = new Map<string, SyncedStorageSource>();
  const warnings: string[] = [];
  const tasks: Array<Promise<void>> = [];

  const upsertSource = (
    meta: {
      sourceId: string;
      category: StorageCategory;
      label: string;
      subLabel?: string;
      regionId?: number;
    },
    entries: SyncedStorageEntry[],
    stackCount: number,
    totalQuantity: number,
  ) => {
    const existing = sourcesById.get(meta.sourceId);
    if (existing) {
      existing.entries.push(...entries);
      existing.stackCount += stackCount;
      existing.totalQuantity += totalQuantity;
    } else {
      sourcesById.set(meta.sourceId, {
        id: meta.sourceId,
        category: meta.category,
        label: meta.label,
        subLabel: meta.subLabel,
        regionId: meta.regionId,
        stackCount,
        totalQuantity,
        entries: [...entries],
      });
    }
  };

  // 1. 個人インベントリ全件（手持ち・ツールベルト・ウォレット・リージョン銀行・タウン倉庫・乗り物・キャッシュ・回収チェスト）
  if (config.player) {
    const playerId = config.player.entityId;
    tasks.push(
      fetchJson<{ inventories?: JsonRecord[] }>(
        `/players/${encodeURIComponent(playerId)}/inventories`,
        signal,
      )
        .then((data) => {
          for (const inv of data.inventories ?? []) {
            const meta = classifyPlayerInventory(inv);
            const detailLoc = meta.subLabel
              ? `${meta.label} (${meta.subLabel})`
              : meta.label;
            const parsed = parsePocketsToEntries(inv.pockets, detailLoc);
            upsertSource(meta, parsed.entries, parsed.stackCount, parsed.totalQuantity);
          }
        })
        .catch((err: unknown) => {
          warnings.push(
            `個人インベントリ取得失敗: ${err instanceof Error ? err.message : String(err)}`,
          );
        }),
    );

    // 2. 個人ハウス全棟（1棟ごとに個別ソース化、中のチェスト名・ニックネームも詳細位置として保持）
    tasks.push(
      fetchJson<unknown>(`/players/${encodeURIComponent(playerId)}/housing`, signal)
        .then(async (raw) => {
          const houses: JsonRecord[] = Array.isArray(raw)
            ? (raw as JsonRecord[])
            : Array.isArray((raw as JsonRecord)?.housing)
              ? ((raw as JsonRecord).housing as JsonRecord[])
              : [];

          await Promise.all(
            houses
              .filter((h) => h && h.buildingEntityId)
              .map(async (h) => {
                const houseId = String(h.buildingEntityId);
                const houseName = String(h.buildingName ?? '個人ハウス');
                const claimName = typeof h.claimName === 'string' ? h.claimName : '';
                const regionId = typeof h.regionId === 'number' ? h.regionId : undefined;
                const regionTag = regionId !== undefined ? `R${regionId}` : '';

                if (h.isEmpty === true) {
                  upsertSource(
                    {
                      sourceId: `house_${houseId}`,
                      category: 'housing',
                      label: houseName,
                      subLabel: [claimName, regionTag].filter(Boolean).join(' · ') || undefined,
                      regionId,
                    },
                    [],
                    0,
                    0,
                  );
                  return;
                }

                try {
                  const detail = await fetchJson<{ inventories?: JsonRecord[] }>(
                    `/players/${encodeURIComponent(playerId)}/housing/${encodeURIComponent(houseId)}`,
                    signal,
                  );

                  const allEntries: SyncedStorageEntry[] = [];
                  let totalStacks = 0;
                  let totalQty = 0;

                  for (const inv of detail.inventories ?? []) {
                    const chestName = String(inv.buildingName ?? 'チェスト');
                    const chestNick =
                      typeof inv.buildingNickname === 'string' && inv.buildingNickname.trim()
                        ? `「${inv.buildingNickname.trim()}」`
                        : '';
                    const detailLoc = `個人ハウス(${claimName || houseName}) / ${chestName}${chestNick}`;
                    const parsed = parsePocketsToEntries(
                      inv.inventory ?? inv.pockets,
                      detailLoc,
                    );
                    allEntries.push(...parsed.entries);
                    totalStacks += parsed.stackCount;
                    totalQty += parsed.totalQuantity;
                  }

                  upsertSource(
                    {
                      sourceId: `house_${houseId}`,
                      category: 'housing',
                      label: claimName ? `${houseName} (${claimName})` : houseName,
                      subLabel: regionTag || undefined,
                      regionId,
                    },
                    allEntries,
                    totalStacks,
                    totalQty,
                  );
                } catch (err: unknown) {
                  warnings.push(
                    `ハウス倉庫 (${houseName}) 取得失敗: ${
                      err instanceof Error ? err.message : String(err)
                    }`,
                  );
                }
              }),
          );
        })
        .catch((err: unknown) => {
          const status = (err as { status?: number })?.status;
          if (status !== 404) {
            warnings.push(
              `個人ハウス一覧取得失敗: ${err instanceof Error ? err.message : String(err)}`,
            );
          }
        }),
    );
  }

  // 3. 選択クレーム倉庫全件（1クレームごとに個別ソース化、チェスト名＋ニックネームを詳細位置として保持）
  for (const claim of config.selectedClaims) {
    tasks.push(
      fetchJson<{ buildings?: JsonRecord[] }>(
        `/claims/${encodeURIComponent(claim.entityId)}/inventories`,
        signal,
      )
        .then((data) => {
          const allEntries: SyncedStorageEntry[] = [];
          let totalStacks = 0;
          let totalQty = 0;

          for (const b of data.buildings ?? []) {
            const chestName = String(b.buildingName ?? 'チェスト');
            const chestNick =
              typeof b.buildingNickname === 'string' && b.buildingNickname.trim()
                ? `「${b.buildingNickname.trim()}」`
                : '';
            const detailLoc = `クレーム[${claim.name}] / ${chestName}${chestNick}`;
            const parsed = parsePocketsToEntries(b.inventory ?? b.pockets, detailLoc);
            allEntries.push(...parsed.entries);
            totalStacks += parsed.stackCount;
            totalQty += parsed.totalQuantity;
          }

          const regionTag =
            claim.regionName || (claim.regionId !== undefined ? `R${claim.regionId}` : undefined);

          upsertSource(
            {
              sourceId: `claim_${claim.entityId}`,
              category: 'claim',
              label: `クレーム: ${claim.name}`,
              subLabel: regionTag,
              regionId: claim.regionId,
            },
            allEntries,
            totalStacks,
            totalQty,
          );
        })
        .catch((err: unknown) => {
          warnings.push(
            `クレーム倉庫 (${claim.name}) 取得失敗: ${
              err instanceof Error ? err.message : String(err)
            }`,
          );
        }),
    );
  }

  await Promise.all(tasks);

  const categoryOrder: Record<StorageCategory, number> = {
    hand: 1,
    toolbelt: 2,
    wallet: 3,
    regional_bank: 4,
    town_stash: 5,
    vehicle: 6,
    personal_cache: 7,
    recovery: 8,
    housing: 9,
    claim: 10,
  };

  const sources = Array.from(sourcesById.values()).sort((a, b) => {
    const oa = categoryOrder[a.category] ?? 99;
    const ob = categoryOrder[b.category] ?? 99;
    if (oa !== ob) return oa - ob;
    if ((a.regionId ?? 999) !== (b.regionId ?? 999)) {
      return (a.regionId ?? 999) - (b.regionId ?? 999);
    }
    return a.label.localeCompare(b.label, 'ja');
  });

  return {
    sources,
    syncedAt: Date.now(),
    warnings,
  };
}

/**
 * スナップショットから「個別ONになっているストレージのみ」を高速合算し、
 * アイテム別の合計所持数と「どこに何個あるか（保管場所内訳）」を生成する
 */
export function aggregateEnabledSources(
  sources: SyncedStorageSource[],
  disabledSourceIds: string[],
): AggregatedInventory {
  const disabledSet = new Set(disabledSourceIds);
  const totals = new Map<string, number>();
  // itemId -> Map<detailLocation, { sourceId, regionId, quantity }>
  const locMaps = new Map<
    string,
    Map<string, { sourceId: string; regionId?: number; quantity: number }>
  >();

  let enabledSourceCount = 0;

  for (const src of sources) {
    if (disabledSet.has(src.id)) continue;
    enabledSourceCount++;

    for (const entry of src.entries) {
      if (entry.quantity <= 0) continue;
      totals.set(entry.itemId, (totals.get(entry.itemId) ?? 0) + entry.quantity);

      let byLoc = locMaps.get(entry.itemId);
      if (!byLoc) {
        byLoc = new Map();
        locMaps.set(entry.itemId, byLoc);
      }
      const prev = byLoc.get(entry.detailLocation);
      if (prev) {
        prev.quantity += entry.quantity;
      } else {
        byLoc.set(entry.detailLocation, {
          sourceId: src.id,
          regionId: src.regionId,
          quantity: entry.quantity,
        });
      }
    }
  }

  const ownedQuantities: Record<string, number> = {};
  const ownedLocations: Record<string, OwnedLocationEntry[]> = {};
  let totalQuantity = 0;

  for (const [itemId, qty] of totals.entries()) {
    ownedQuantities[itemId] = qty;
    totalQuantity += qty;

    const byLoc = locMaps.get(itemId);
    if (byLoc) {
      ownedLocations[itemId] = Array.from(byLoc.entries())
        .map(([locationLabel, meta]) => ({
          sourceId: meta.sourceId,
          locationLabel,
          regionId: meta.regionId,
          quantity: meta.quantity,
        }))
        .sort((a, b) => b.quantity - a.quantity);
    }
  }

  return {
    ownedQuantities,
    ownedLocations,
    enabledSourceCount,
    totalSourceCount: sources.length,
    uniqueItemsCount: totals.size,
    totalQuantity,
  };
}

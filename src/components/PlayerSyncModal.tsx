import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Archive,
  Backpack,
  Bookmark,
  Building2,
  Car,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Coffee,
  Home,
  Landmark,
  Loader2,
  Minus,
  Moon,
  Package,
  Palette,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Sun,
  Trash2,
  Unlink,
  User,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { KOFI_URL } from '../i18n/languages';
import { fmt } from '../i18n/ui';
import type { CraftTarget, GameItem, TargetPreset } from '../types/gameData';
import { getTierStyle } from '../utils/tierStyles';
import { getItemJaName } from '../utils/translations';
import { ItemIcon } from './ItemIcon';
import {
  STORAGE_CATEGORY_GROUPS,
  fetchBitjitaPlayerProfile,
  searchBitjitaClaims,
  searchBitjitaPlayers,
  type AggregatedInventory,
  type BitjitaClaimSummary,
  type BitjitaPlayerSummary,
  type SyncConfig,
  type SyncSnapshot,
  type SyncedStorageSource,
} from '../utils/bitjitaSync';

const REFRESH_OPTIONS = [
  { value: 0, label: 'OFF（手動更新のみ）' },
  { value: 15, label: '15秒ごとに自動更新' },
  { value: 30, label: '30秒ごとに自動更新（推奨）' },
  { value: 60, label: '60秒ごとに自動更新' },
  { value: 180, label: '3分ごとに自動更新' },
];

function getGroupIcon(groupId: string) {
  switch (groupId) {
    case 'personal':
      return <Backpack className="w-4 h-4 text-emerald-400" />;
    case 'regional_bank':
      return <Landmark className="w-4 h-4 text-sky-400" />;
    case 'town_stash':
      return <Landmark className="w-4 h-4 text-cyan-400" />;
    case 'vehicle':
      return <Car className="w-4 h-4 text-amber-400" />;
    case 'personal_cache':
      return <Package className="w-4 h-4 text-orange-400" />;
    case 'recovery':
      return <Archive className="w-4 h-4 text-rose-400" />;
    case 'housing':
      return <Home className="w-4 h-4 text-yellow-400" />;
    case 'claim':
      return <Building2 className="w-4 h-4 text-violet-400" />;
    default:
      return <Package className="w-4 h-4 text-slate-400" />;
  }
}

interface PlayerSyncModalProps {
  isOpen: boolean;
  config: SyncConfig;
  snapshot: SyncSnapshot | null;
  aggregated: AggregatedInventory | null;
  isSyncing: boolean;
  syncError: string | null;
  defaultTheme: 'dark' | 'cream';
  presets: TargetPreset[];
  allItems: GameItem[];
  itemsById: Map<string, GameItem>;
  onClose: () => void;
  onUpdateConfig: (updater: (prev: SyncConfig) => SyncConfig) => void;
  onTriggerSync: (overrideConfig?: SyncConfig) => void;
  onDisconnect: () => void;
  onChangeDefaultTheme: (theme: 'dark' | 'cream') => void;
  onRenamePreset: (presetId: string, newName: string) => void;
  onUpdatePresetTargets: (presetId: string, nextTargets: CraftTarget[]) => void;
  onDeletePreset: (presetId: string) => void;
  onLoadPreset: (presetId: string) => void;
}

export function PlayerSyncModal({
  isOpen,
  config,
  snapshot,
  aggregated,
  isSyncing,
  syncError,
  defaultTheme,
  presets,
  allItems,
  itemsById,
  onClose,
  onUpdateConfig,
  onTriggerSync,
  onDisconnect,
  onChangeDefaultTheme,
  onRenamePreset,
  onUpdatePresetTargets,
  onDeletePreset,
  onLoadPreset,
}: PlayerSyncModalProps) {
  const { intlLocale, i18nVersion, t } = useI18n();
  const [playerQuery, setPlayerQuery] = useState('');
  const [playerResults, setPlayerResults] = useState<BitjitaPlayerSummary[]>([]);
  const [isSearchingPlayers, setIsSearchingPlayers] = useState(false);
  const [playerSearchError, setPlayerSearchError] = useState<string | null>(null);

  const [affiliatedClaims, setAffiliatedClaims] = useState<BitjitaClaimSummary[]>([]);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);

  const [claimQuery, setClaimQuery] = useState('');
  const [claimResults, setClaimResults] = useState<BitjitaClaimSummary[]>([]);
  const [isSearchingClaims, setIsSearchingClaims] = useState(false);
  const [claimSearchError, setClaimSearchError] = useState<string | null>(null);

  // プリセット編集用ローカルステート
  const [renamingPresetId, setRenamingPresetId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [presetItemQuery, setPresetItemQuery] = useState('');

  const presetAddCandidates = useMemo(() => {
    const q = presetItemQuery.trim().toLowerCase();
    if (!editingPresetId || q.length === 0) return [];
    const results: GameItem[] = [];
    for (const item of allItems) {
      const ja = getItemJaName(item).text.toLowerCase();
      if (ja.includes(q) || item.enName.toLowerCase().includes(q) || item.id.toLowerCase().includes(q)) {
        results.push(item);
        if (results.length >= 15) break;
      }
    }
    return results;
  }, [allItems, editingPresetId, presetItemQuery, i18nVersion]);

  useEffect(() => {
    if (!isOpen || !config.player) return;
    let cancelled = false;
    setIsLoadingProfile(true);
    fetchBitjitaPlayerProfile(config.player.entityId)
      .then((profile) => {
        if (!cancelled) setAffiliatedClaims(profile.claims);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsLoadingProfile(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, config.player]);

  if (!isOpen) return null;

  const disabledSet = new Set(config.disabledSourceIds);

  const handleSearchPlayers = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = playerQuery.trim();
    if (q.length < 2) {
      setPlayerSearchError('プレイヤー名は2文字以上で入力してください');
      return;
    }
    setIsSearchingPlayers(true);
    setPlayerSearchError(null);
    try {
      const list = await searchBitjitaPlayers(q);
      setPlayerResults(list);
      if (list.length === 0) {
        setPlayerSearchError(`「${q}」に一致するプレイヤーが見つかりませんでした`);
      }
    } catch (err) {
      setPlayerSearchError(
        `検索エラー: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      setIsSearchingPlayers(false);
    }
  };

  const handleSelectPlayer = async (player: BitjitaPlayerSummary) => {
    setPlayerResults([]);
    setPlayerQuery('');
    setPlayerSearchError(null);
    setIsLoadingProfile(true);

    let discoveredClaims: BitjitaClaimSummary[] = [];
    try {
      const profile = await fetchBitjitaPlayerProfile(player.entityId);
      discoveredClaims = profile.claims;
      setAffiliatedClaims(discoveredClaims);
    } catch {
      setAffiliatedClaims([]);
    } finally {
      setIsLoadingProfile(false);
    }

    const permClaims = discoveredClaims.filter((c) => c.hasInventoryPermission);
    const defaultClaims = permClaims.length > 0 ? permClaims : discoveredClaims;

    const nextConfig: SyncConfig = {
      ...config,
      player,
      selectedClaims: defaultClaims,
      disabledSourceIds: [],
    };
    onUpdateConfig(() => nextConfig);
    onTriggerSync(nextConfig);
  };

  const handleSearchClaims = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = claimQuery.trim();
    if (q.length < 2) {
      setClaimSearchError('クレーム名は2文字以上で入力してください');
      return;
    }
    setIsSearchingClaims(true);
    setClaimSearchError(null);
    try {
      const list = await searchBitjitaClaims(q);
      setClaimResults(list);
      if (list.length === 0) {
        setClaimSearchError(`「${q}」に一致するクレームが見つかりませんでした`);
      }
    } catch (err) {
      setClaimSearchError(
        `検索エラー: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      setIsSearchingClaims(false);
    }
  };

  const toggleSourceEnabled = (sourceId: string) => {
    onUpdateConfig((prev) => {
      const isCurrentlyDisabled = prev.disabledSourceIds.includes(sourceId);
      const nextDisabled = isCurrentlyDisabled
        ? prev.disabledSourceIds.filter((id) => id !== sourceId)
        : [...prev.disabledSourceIds, sourceId];
      return { ...prev, disabledSourceIds: nextDisabled };
    });
  };

  const setGroupSourcesEnabled = (sources: SyncedStorageSource[], enable: boolean) => {
    const ids = new Set(sources.map((s) => s.id));
    onUpdateConfig((prev) => {
      const filtered = prev.disabledSourceIds.filter((id) => !ids.has(id));
      return {
        ...prev,
        disabledSourceIds: enable ? filtered : [...filtered, ...Array.from(ids)],
      };
    });
  };

  const addClaimToSync = (claim: BitjitaClaimSummary) => {
    const exists = config.selectedClaims.some((c) => c.entityId === claim.entityId);
    if (!exists) {
      const nextConfig: SyncConfig = {
        ...config,
        selectedClaims: [...config.selectedClaims, claim],
      };
      onUpdateConfig(() => nextConfig);
      onTriggerSync(nextConfig);
    }
    setClaimResults([]);
    setClaimQuery('');
  };

  const removeClaimFromSync = (claimId: string) => {
    const nextConfig: SyncConfig = {
      ...config,
      selectedClaims: config.selectedClaims.filter((c) => c.entityId !== claimId),
      disabledSourceIds: config.disabledSourceIds.filter((id) => id !== `claim_${claimId}`),
    };
    onUpdateConfig(() => nextConfig);
    onTriggerSync(nextConfig);
  };

  const allSources = snapshot?.sources ?? [];
  const canSync = Boolean(config.player) || config.selectedClaims.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700/90 shadow-2xl shadow-black/80 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ヘッダ */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3 bg-slate-950/75">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center">
              <Settings className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">
                {t.modalTitle}
              </h2>
              <p className="text-xs text-slate-400">
                {t.modalSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            aria-label="閉じる"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* コンテンツ本体 */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* 1. プレイヤー選択 */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-100 flex items-center gap-1.5">
                <User className="w-4 h-4 text-indigo-400" />
                {t.sec1Player}
              </h3>
              {config.player && (
                <button
                  type="button"
                  onClick={() => {
                    setAffiliatedClaims([]);
                    onDisconnect();
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-xs font-bold text-rose-200 transition cursor-pointer"
                >
                  <Unlink className="w-3.5 h-3.5" />
                  {t.disconnect}
                </button>
              )}
            </div>

            {config.player && (
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/45">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      config.player.signedIn
                        ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                        : 'bg-slate-500'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-white truncate">
                      {config.player.username}
                    </div>
                    <div className="text-xs text-slate-400 font-mono">
                      ID: {config.player.entityId}
                      {config.player.regionId ? ` · Region ${config.player.regionId}` : ''}
                    </div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-xs font-bold text-emerald-200 shrink-0">
                  連携中
                </span>
              </div>
            )}

            <form onSubmit={handleSearchPlayers} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={playerQuery}
                  onChange={(e) => setPlayerQuery(e.target.value)}
                  placeholder={t.playerPlaceholder}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/90 pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
                />
              </div>
              <button
                type="submit"
                disabled={isSearchingPlayers}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-bold text-white transition cursor-pointer shrink-0 flex items-center gap-1.5"
              >
                {isSearchingPlayers ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                検索
              </button>
            </form>

            {playerSearchError && (
              <div className="text-xs text-amber-300 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{playerSearchError}</span>
              </div>
            )}

            {playerResults.length > 0 && (
              <div className="max-h-44 overflow-y-auto rounded-xl bg-slate-950 border border-slate-700/80 divide-y divide-slate-800/80">
                {playerResults.map((p) => (
                  <button
                    key={p.entityId}
                    type="button"
                    onClick={() => handleSelectPlayer(p)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-indigo-600/20 text-left transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          p.signedIn ? 'bg-emerald-400' : 'bg-slate-600'
                        }`}
                      />
                      <span className="text-sm font-bold text-slate-100 truncate">
                        {p.username}
                      </span>
                      {p.signedIn && (
                        <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                          オンライン
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-mono text-slate-500 shrink-0">
                      {p.entityId}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* 2. 全ストレージ個別ON/OFF */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-slate-100">
                {t.sec2Storage}
              </h3>
              {allSources.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGroupSourcesEnabled(allSources, true)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/50 text-xs font-bold text-emerald-200 cursor-pointer transition"
                  >
                    {t.allOn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setGroupSourcesEnabled(allSources, false)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-300 cursor-pointer transition"
                  >
                    {t.allOff}
                  </button>
                </div>
              )}
            </div>

            {allSources.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-400 text-center">
                {isSyncing
                  ? 'ストレージ一覧を取得しています...'
                  : 'プレイヤーを選択（またはクレームを追加）して同期すると、利用中の手持ち・ツールベルト・リージョン別銀行・乗り物・ハウス・クレーム倉庫がすべて個別に表示されます。'}
              </div>
            ) : (
              <div className="space-y-3">
                {STORAGE_CATEGORY_GROUPS.map((group) => {
                  const groupSources = allSources.filter((s) =>
                    group.categories.includes(s.category),
                  );
                  if (groupSources.length === 0) return null;
                  const enabledInGroup = groupSources.filter(
                    (s) => !disabledSet.has(s.id),
                  ).length;

                  return (
                    <div
                      key={group.id}
                      className="rounded-xl bg-slate-950/80 border border-slate-800 overflow-hidden"
                    >
                      <div className="px-3.5 py-2 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-extrabold text-slate-100">
                          {getGroupIcon(group.id)}
                          <span>{t.storageGroups[group.id] ?? group.label}</span>
                          <span className="px-1.5 py-0.2 rounded-full bg-slate-800 text-emerald-300 text-[11px] tabular-nums">
                            {enabledInGroup}/{groupSources.length}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setGroupSourcesEnabled(groupSources, true)}
                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-emerald-300 cursor-pointer"
                          >
                            全ON
                          </button>
                          <button
                            type="button"
                            onClick={() => setGroupSourcesEnabled(groupSources, false)}
                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-400 hover:text-slate-200 cursor-pointer"
                          >
                            全OFF
                          </button>
                        </div>
                      </div>

                      <div className="p-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {groupSources.map((src) => {
                          const enabled = !disabledSet.has(src.id);
                          const isClaim = src.category === 'claim';
                          const claimId = isClaim ? src.id.replace(/^claim_/, '') : '';

                          return (
                            <div
                              key={src.id}
                              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border transition ${
                                enabled
                                  ? 'bg-emerald-950/25 border-emerald-500/40 text-slate-100'
                                  : 'bg-slate-900/50 border-slate-800/90 text-slate-500'
                              }`}
                            >
                              <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={enabled}
                                  onChange={() => toggleSourceEnabled(src.id)}
                                  className="w-4 h-4 accent-emerald-500 rounded cursor-pointer shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="text-xs font-bold truncate">
                                    {src.label}
                                  </div>
                                  <div className="text-[11px] text-slate-400 truncate flex items-center gap-1.5">
                                    {src.subLabel && <span>{src.subLabel}</span>}
                                    <span className="tabular-nums">
                                      {src.stackCount}枠 / {src.totalQuantity.toLocaleString()}個
                                    </span>
                                  </div>
                                </div>
                              </label>

                              {isClaim && (
                                <button
                                  type="button"
                                  onClick={() => removeClaimFromSync(claimId)}
                                  className="p-1 rounded text-slate-500 hover:text-rose-300 hover:bg-rose-500/15 cursor-pointer shrink-0"
                                  title="このクレームを同期対象から削除"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* クレーム倉庫の追加（所属クレーム未追加分 + クレーム名検索） */}
            <div className="p-3.5 rounded-xl bg-slate-950/75 border border-violet-500/35 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-violet-200 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" />
                  クレーム倉庫を追加
                </span>
                {isLoadingProfile && (
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    所属クレーム確認中...
                  </span>
                )}
              </div>

              {affiliatedClaims.filter(
                (ac) => !config.selectedClaims.some((sc) => sc.entityId === ac.entityId),
              ).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {affiliatedClaims
                    .filter(
                      (ac) => !config.selectedClaims.some((sc) => sc.entityId === ac.entityId),
                    )
                    .map((claim) => (
                      <button
                        key={claim.entityId}
                        type="button"
                        onClick={() => addClaimToSync(claim)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-500/20 hover:bg-violet-500/35 border border-violet-400/45 text-xs font-bold text-violet-100 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        所属クレームを追加: {claim.name}
                      </button>
                    ))}
                </div>
              )}

              <form onSubmit={handleSearchClaims} className="flex gap-2">
                <input
                  type="text"
                  value={claimQuery}
                  onChange={(e) => setClaimQuery(e.target.value)}
                  placeholder="任意のクレーム名で検索して追加（2文字以上）..."
                  className="flex-1 rounded-lg bg-slate-900 border border-slate-700/90 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-400"
                />
                <button
                  type="submit"
                  disabled={isSearchingClaims}
                  className="px-3 py-1.5 rounded-lg bg-violet-600/80 hover:bg-violet-500 disabled:opacity-50 text-xs font-bold text-white transition cursor-pointer shrink-0 flex items-center gap-1"
                >
                  {isSearchingClaims ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  クレーム検索
                </button>
              </form>

              {claimSearchError && (
                <div className="text-xs text-amber-300">{claimSearchError}</div>
              )}

              {claimResults.length > 0 && (
                <div className="max-h-36 overflow-y-auto rounded-lg bg-slate-900 border border-slate-700 divide-y divide-slate-800">
                  {claimResults.map((c) => {
                    const already = config.selectedClaims.some(
                      (sc) => sc.entityId === c.entityId,
                    );
                    return (
                      <button
                        key={c.entityId}
                        type="button"
                        onClick={() => addClaimToSync(c)}
                        className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-xs hover:bg-violet-600/20 transition cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-bold text-slate-100 truncate">{c.name}</span>
                          {c.regionName && (
                            <span className="text-slate-400 shrink-0">({c.regionName})</span>
                          )}
                        </div>
                        {already ? (
                          <span className="inline-flex items-center gap-1 text-emerald-300 font-bold shrink-0">
                            <Check className="w-3.5 h-3.5" />
                            追加済
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-violet-300 font-bold shrink-0">
                            <Plus className="w-3.5 h-3.5" />
                            追加
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* 3. 定期自動更新設定 */}
          <section className="space-y-2">
            <h3 className="text-sm font-extrabold text-slate-100 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-emerald-400" />
              {t.sec3AutoRefresh}
            </h3>
            <select
              value={config.autoRefreshSeconds}
              onChange={(e) =>
                onUpdateConfig((prev) => ({
                  ...prev,
                  autoRefreshSeconds: Number(e.target.value),
                }))
              }
              className="w-full rounded-xl bg-slate-950 border border-slate-700/90 px-3.5 py-2.5 text-sm font-bold text-slate-100 focus:outline-none focus:border-emerald-400 cursor-pointer"
            >
              {REFRESH_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </section>

          {/* 4. デフォルトテーマ設定 */}
          <section className="space-y-2.5 pt-2 border-t border-slate-800/80">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-slate-100 flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-amber-400" />
                {t.sec4DefaultTheme}
              </h3>
              <span className="text-[11px] text-slate-400">{t.savedInBrowser}</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onChangeDefaultTheme('cream')}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                  defaultTheme === 'cream'
                    ? 'bg-amber-950/60 border-amber-400/75 text-amber-100 ring-1 ring-amber-400/50'
                    : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-extrabold">{t.lightCream}</div>
                  <div className="text-[11px] opacity-75 truncate">{t.lightCreamDesc}</div>
                </div>
                {defaultTheme === 'cream' && (
                  <Check className="w-4 h-4 text-amber-400 shrink-0" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onChangeDefaultTheme('dark')}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                  defaultTheme === 'dark'
                    ? 'bg-indigo-950/70 border-indigo-400/75 text-indigo-100 ring-1 ring-indigo-400/50'
                    : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <Moon className="w-4 h-4 text-indigo-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-extrabold">{t.darkSlate}</div>
                  <div className="text-[11px] opacity-75 truncate">{t.darkSlateDesc}</div>
                </div>
                {defaultTheme === 'dark' && (
                  <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                )}
              </button>
            </div>
          </section>

          {/* 5. 作成済みプリセットリストの管理（名前変更・編集・削除） */}
          <section className="space-y-2.5 pt-2 border-t border-slate-800/80">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-slate-100 flex items-center gap-1.5">
                <Bookmark className="w-4 h-4 text-indigo-400" />
                {t.sec5Presets}
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-slate-800 text-indigo-200 text-[11px] font-bold tabular-nums">
                {presets.length}件
              </span>
            </div>

            {presets.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-400 text-center">
                {t.noPresetsModal}
              </div>
            ) : (
              <div className="space-y-2">
                {presets.map((preset) => {
                  const isRenaming = renamingPresetId === preset.id;
                  const isEditing = editingPresetId === preset.id;

                  return (
                    <div
                      key={preset.id}
                      className="rounded-xl bg-slate-950/80 border border-slate-800 overflow-hidden"
                    >
                      <div className="px-3 py-2.5 flex items-center justify-between gap-2 flex-wrap">
                        {isRenaming ? (
                          <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
                            <input
                              type="text"
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && renameDraft.trim()) {
                                  onRenamePreset(preset.id, renameDraft.trim());
                                  setRenamingPresetId(null);
                                }
                                if (e.key === 'Escape') {
                                  setRenamingPresetId(null);
                                }
                              }}
                              className="flex-1 min-w-0 rounded-lg bg-slate-900 border border-indigo-400 px-2.5 py-1 text-xs font-bold text-slate-100 focus:outline-none"
                              autoFocus
                            />
                            <button
                              type="button"
                              disabled={!renameDraft.trim()}
                              onClick={() => {
                                onRenamePreset(preset.id, renameDraft.trim());
                                setRenamingPresetId(null);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                            >
                              決定
                            </button>
                            <button
                              type="button"
                              onClick={() => setRenamingPresetId(null)}
                              className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
                            >
                              取消
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPresetId(isEditing ? null : preset.id);
                              setPresetItemQuery('');
                            }}
                            className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            {isEditing ? (
                              <ChevronDown className="w-4 h-4 text-indigo-400 shrink-0" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <span className="text-xs sm:text-sm font-extrabold text-slate-100 truncate">
                              {preset.name}
                            </span>
                            <span className="px-1.5 py-0.2 rounded bg-slate-800 text-[11px] font-bold text-indigo-200 tabular-nums shrink-0">
                              {preset.targets.length}品目
                            </span>
                          </button>
                        )}

                        {!isRenaming && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onLoadPreset(preset.id);
                                onClose();
                              }}
                              title="このリストを呼び出して計算する"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/45 text-[11px] font-bold text-emerald-200 cursor-pointer transition"
                            >
                              <Play className="w-3 h-3" />
                              {t.load}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPresetId(isEditing ? null : preset.id);
                                setPresetItemQuery('');
                              }}
                              title={t.edit}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition ${
                                isEditing
                                  ? 'bg-indigo-600 border-indigo-400 text-white'
                                  : 'bg-slate-800 border-slate-700 text-slate-200 hover:border-indigo-400/60'
                              }`}
                            >
                              {t.edit}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingPresetId(preset.id);
                                setRenameDraft(preset.name);
                              }}
                              title={t.rename}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-slate-200 cursor-pointer transition"
                            >
                              <Pencil className="w-3 h-3" />
                              {t.rename}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (editingPresetId === preset.id) setEditingPresetId(null);
                                onDeletePreset(preset.id);
                              }}
                              title="このリストを削除"
                              className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/40 text-rose-300 cursor-pointer transition"
                              aria-label={`${preset.name}を削除`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* プリセット内容エディタ（アイテム追加・数量変更・削除） */}
                      {isEditing && (
                        <div className="px-3 pb-3 pt-2 border-t border-slate-800/90 bg-slate-900/50 space-y-2">
                          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                            {preset.targets.map((t) => {
                              const item = itemsById.get(t.itemId);
                              if (!item) return null;
                              const tierStyle = getTierStyle(item.tier);
                              const jaName = getItemJaName(item).text;
                              return (
                                <div
                                  key={t.itemId}
                                  className="flex items-center gap-2 p-1.5 rounded-lg bg-slate-950/75 border border-slate-800"
                                >
                                  <ItemIcon item={item} size="sm" />
                                  <div className="min-w-0 flex-1 flex items-center gap-1.5">
                                    <span
                                      className={`px-1 py-0 text-[10px] font-extrabold rounded border shrink-0 ${tierStyle.badgeBg} ${tierStyle.badgeText} ${tierStyle.badgeBorder}`}
                                    >
                                      {tierStyle.label}
                                    </span>
                                    <span className="text-xs font-bold text-slate-100 truncate">
                                      {jaName}
                                    </span>
                                  </div>

                                  <div className="inline-flex items-center rounded-md bg-slate-900 border border-slate-700 p-0.5 shrink-0">
                                    <button
                                      type="button"
                                      disabled={t.quantity <= 1}
                                      onClick={() =>
                                        onUpdatePresetTargets(
                                          preset.id,
                                          preset.targets.map((x) =>
                                            x.itemId === t.itemId
                                              ? { ...x, quantity: Math.max(1, x.quantity - 1) }
                                              : x,
                                          ),
                                        )
                                      }
                                      className="w-6 h-6 rounded flex items-center justify-center text-slate-200 hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                                    >
                                      <Minus className="w-3 h-3" />
                                    </button>
                                    <input
                                      type="number"
                                      min={1}
                                      max={99999}
                                      value={t.quantity}
                                      onChange={(e) => {
                                        const parsed = parseInt(e.target.value, 10);
                                        const safe = Number.isNaN(parsed)
                                          ? 1
                                          : Math.max(1, Math.min(99999, parsed));
                                        onUpdatePresetTargets(
                                          preset.id,
                                          preset.targets.map((x) =>
                                            x.itemId === t.itemId ? { ...x, quantity: safe } : x,
                                          ),
                                        );
                                      }}
                                      className="w-11 text-center bg-transparent text-xs font-extrabold text-indigo-200 tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onUpdatePresetTargets(
                                          preset.id,
                                          preset.targets.map((x) =>
                                            x.itemId === t.itemId
                                              ? {
                                                  ...x,
                                                  quantity: Math.min(99999, x.quantity + 1),
                                                }
                                              : x,
                                          ),
                                        )
                                      }
                                      className="w-6 h-6 rounded flex items-center justify-center text-slate-200 hover:bg-slate-800 cursor-pointer"
                                    >
                                      <Plus className="w-3 h-3" />
                                    </button>
                                  </div>

                                  {preset.targets.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onUpdatePresetTargets(
                                          preset.id,
                                          preset.targets.filter((x) => x.itemId !== t.itemId),
                                        )
                                      }
                                      title="このアイテムをリストから削除"
                                      className="p-1 rounded text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 cursor-pointer shrink-0"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* アイテム追加検索 */}
                          <div className="space-y-1">
                            <div className="relative flex items-center">
                              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 pointer-events-none" />
                              <input
                                type="text"
                                value={presetItemQuery}
                                onChange={(e) => setPresetItemQuery(e.target.value)}
                                placeholder="アイテム名で検索してこのリストへ追加..."
                                className="w-full rounded-lg bg-slate-950 border border-slate-700 pl-8 pr-7 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
                              />
                              {presetItemQuery && (
                                <button
                                  type="button"
                                  onClick={() => setPresetItemQuery('')}
                                  className="absolute right-2 text-slate-400 hover:text-slate-200 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            {presetAddCandidates.length > 0 && (
                              <div className="max-h-36 overflow-y-auto rounded-lg bg-slate-950 border border-slate-700 divide-y divide-slate-800">
                                {presetAddCandidates.map((cand) => {
                                  const exists = preset.targets.some(
                                    (t) => t.itemId === cand.id,
                                  );
                                  const tierStyle = getTierStyle(cand.tier);
                                  return (
                                    <button
                                      key={cand.id}
                                      type="button"
                                      onClick={() => {
                                        if (!exists) {
                                          onUpdatePresetTargets(preset.id, [
                                            ...preset.targets,
                                            { itemId: cand.id, quantity: 1 },
                                          ]);
                                        }
                                        setPresetItemQuery('');
                                      }}
                                      className="w-full px-2.5 py-1.5 flex items-center justify-between gap-2 text-left text-xs hover:bg-indigo-600/20 cursor-pointer"
                                    >
                                      <span className="flex items-center gap-1.5 min-w-0">
                                        <span
                                          className={`px-1 py-0 text-[10px] font-bold rounded border shrink-0 ${tierStyle.badgeBg} ${tierStyle.badgeText} ${tierStyle.badgeBorder}`}
                                        >
                                          {tierStyle.label}
                                        </span>
                                        <span className="font-bold text-slate-100 truncate">
                                          {getItemJaName(cand).text}
                                        </span>
                                      </span>
                                      <span className="text-[11px] font-bold text-indigo-300 shrink-0">
                                        {exists ? '追加済' : '＋追加'}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 同期結果・エラー表示 */}
          {syncError && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/50 text-xs text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>{syncError}</div>
            </div>
          )}

          {snapshot && aggregated && (
            <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-emerald-300">
                  {t.lastSynced}: {new Date(snapshot.syncedAt).toLocaleTimeString(intlLocale)} ({aggregated.enabledSourceCount} / {aggregated.totalSourceCount})
                </span>
                <span className="font-extrabold text-white tabular-nums">
                  {fmt(t.syncSummaryTotal, {
                    kinds: aggregated.uniqueItemsCount.toLocaleString(),
                    qty: aggregated.totalQuantity.toLocaleString(),
                  })}
                </span>
              </div>
              {snapshot.warnings.length > 0 && (
                <div className="text-[11px] text-amber-300 space-y-0.5 pt-1">
                  {snapshot.warnings.map((w, idx) => (
                    <div key={idx}>※ {w}</div>
                  ))}
                </div>
              )}
            </div>
          )}
          {/* 任意チップ（Ko-fi）案内 — 設定ウィンドウ最下部に控えめに配置 */}
          <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <span className="text-slate-400 flex-1 min-w-[200px]">
              {t.kofiModalText}
            </span>
            <a
              href={KOFI_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-bold transition shrink-0"
            >
              <Coffee className="w-3.5 h-3.5 shrink-0" />
              <span>{t.kofiModalButton}</span>
            </a>
          </div>
        </div>

        {/* フッターボタン */}
        <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/80 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-bold text-slate-200 transition cursor-pointer"
          >
            {t.close}
          </button>
          <button
            type="button"
            disabled={!canSync || isSyncing}
            onClick={() => onTriggerSync()}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-sm font-extrabold text-white shadow-lg shadow-emerald-600/25 transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? t.syncing : t.refreshNow}
          </button>
        </div>
      </div>
    </div>
  );
}

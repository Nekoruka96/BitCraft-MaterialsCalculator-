import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Filter,
  Hammer,
  Layers,
  Leaf,
  MapPin,
  Minus,
  Package,
  PackageCheck,
  Pickaxe,
  Plus,
  Save,
  Search,
  Share2,
  Sprout,
  Trash2,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { fmt } from '../i18n/ui';
import type {
  AppMode,
  CraftTarget,
  GameItem,
  OwnedLocationEntry,
  RawMaterialSummaryItem,
  TargetPreset,
} from '../types/gameData';
import type {
  ReverseDerivedSummaryItem,
  TargetWorkstationInfo,
} from '../utils/treeBuilder';
import { groupByCategory } from '../utils/itemCategories';
import { getTierStyle, normalizeTierValue } from '../utils/tierStyles';
import { getCategoryJaName, getItemJaName } from '../utils/translations';
import { TIER_OPTIONS } from './CompendiumPanel';
import { ItemIcon } from './ItemIcon';

type TierFilterValue = 'all' | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10';
const INITIAL_GROUP_LIMIT = 40;

interface SummaryPanelProps {
  itemsById: Map<string, GameItem>;
  mode: AppMode;
  targets: CraftTarget[];
  targetWorkstations: Record<string, TargetWorkstationInfo>;
  presets: TargetPreset[];
  activePresetId: string | null;
  rawMaterials: RawMaterialSummaryItem[];
  intermediateMaterials: RawMaterialSummaryItem[];
  showIntermediates: boolean;
  derivedItems: ReverseDerivedSummaryItem[];
  ownedQuantities: Record<string, number>;
  ownedLocations: Record<string, OwnedLocationEntry[]>;
  totalNodeCount: number;
  prunedNodeCount: number;
  isPruningEnabled: boolean;
  onSelectItem: (itemId: string) => void;
  onChangeTargetQuantity: (itemId: string, qty: number) => void;
  onRemoveTarget: (itemId: string) => void;
  onToggleShowIntermediates: () => void;
  onSavePreset: (name: string, overwriteId?: string) => void;
  onLoadPreset: (presetId: string) => void;
  onDeletePreset: (presetId: string) => void;
  onOpenCompendium: () => void;
  onChangeOwned: (itemId: string, quantity: number) => void;
  onClearAllOwned: () => void;
  className?: string;
}

export function SummaryPanel({
  itemsById,
  mode,
  targets,
  targetWorkstations,
  presets,
  activePresetId,
  rawMaterials,
  intermediateMaterials,
  showIntermediates,
  derivedItems,
  ownedQuantities,
  ownedLocations,
  totalNodeCount,
  prunedNodeCount,
  isPruningEnabled,
  onSelectItem,
  onChangeTargetQuantity,
  onRemoveTarget,
  onToggleShowIntermediates,
  onSavePreset,
  onLoadPreset,
  onDeletePreset,
  onOpenCompendium,
  onChangeOwned,
  onClearAllOwned,
  className = '',
}: SummaryPanelProps) {
  const { locale, intlLocale, i18nVersion, t } = useI18n();
  const [copied, setCopied] = useState(false);
  const [summaryTier, setSummaryTier] = useState<TierFilterValue>('all');
  const [showOwnedList, setShowOwnedList] = useState(false);
  const [ownedSearchQuery, setOwnedSearchQuery] = useState('');
  const [showPresetDrawer, setShowPresetDrawer] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [presetSavedNotice, setPresetSavedNotice] = useState<string | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [expandedLimits, setExpandedLimits] = useState<Record<string, number>>({});

  const toggleGroup = (key: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activePreset = useMemo(
    () => presets.find((p) => p.id === activePresetId) ?? null,
    [presets, activePresetId],
  );

  const resolvedTargets = useMemo(() => {
    return targets
      .map((t) => {
        const item = itemsById.get(t.itemId);
        if (!item) return null;
        return {
          ...t,
          item,
          jaName: getItemJaName(item).text,
          workstation: targetWorkstations[t.itemId],
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [targets, itemsById, targetWorkstations, i18nVersion]);

  const totalRawCount = rawMaterials.reduce((sum, r) => sum + r.totalQuantity, 0);

  const totalOwnedKinds = useMemo(
    () => Object.values(ownedQuantities).filter((q) => q > 0).length,
    [ownedQuantities],
  );

  const ownedEntries = useMemo(() => {
    const q = ownedSearchQuery.trim().toLowerCase();
    const list: Array<{
      item: GameItem;
      quantity: number;
      locations: OwnedLocationEntry[];
    }> = [];
    for (const [id, qty] of Object.entries(ownedQuantities)) {
      if (qty > 0) {
        const item = itemsById.get(id);
        if (!item) continue;
        const locs = ownedLocations[id] ?? [];
        if (q) {
          const ja = getItemJaName(item).text.toLowerCase();
          const en = item.enName.toLowerCase();
          const locMatch = locs.some((l) => l.locationLabel.toLowerCase().includes(q));
          if (!ja.includes(q) && !en.includes(q) && !locMatch) continue;
        }
        list.push({ item, quantity: qty, locations: locs });
      }
    }
    list.sort((a, b) =>
      getItemJaName(a.item).text.localeCompare(getItemJaName(b.item).text, intlLocale),
    );
    return list;
  }, [ownedQuantities, ownedLocations, itemsById, ownedSearchQuery, i18nVersion, intlLocale]);

  // 表示対象の必要素材（採取一次素材 ＋ 中間素材ON時は作業所加工が必要な中間素材を統合）
  const combinedForwardMaterials = useMemo(() => {
    const list = showIntermediates
      ? [...rawMaterials, ...intermediateMaterials]
      : [...rawMaterials];
    if (summaryTier === 'all') return list;
    const targetT = Number(summaryTier);
    return list.filter((m) => normalizeTierValue(m.item.tier) === targetT);
  }, [rawMaterials, intermediateMaterials, showIntermediates, summaryTier]);

  const groupedForwardMaterials = useMemo(
    () =>
      groupByCategory(
        combinedForwardMaterials,
        (entry) => entry.item,
        (entry) => getItemJaName(entry.item).text,
      ),
    [combinedForwardMaterials, i18nVersion],
  );

  const filteredDerivedItems = useMemo(() => {
    if (summaryTier === 'all') return derivedItems;
    const targetT = Number(summaryTier);
    return derivedItems.filter((d) => normalizeTierValue(d.item.tier) === targetT);
  }, [derivedItems, summaryTier]);

  const groupedDerivedItems = useMemo(
    () =>
      groupByCategory(
        filteredDerivedItems,
        (entry) => entry.item,
        (entry) => getItemJaName(entry.item).text,
      ),
    [filteredDerivedItems, i18nVersion],
  );

  const handleSaveNewPreset = () => {
    const trimmed = presetNameInput.trim();
    if (!trimmed || resolvedTargets.length === 0) return;
    onSavePreset(trimmed);
    setPresetNameInput('');
    setPresetSavedNotice(fmt(t.presetSaved, { name: trimmed }));
    setTimeout(() => setPresetSavedNotice(null), 2200);
  };

  const handleOverwriteActivePreset = () => {
    if (!activePreset || resolvedTargets.length === 0) return;
    onSavePreset(activePreset.name, activePreset.id);
    setPresetSavedNotice(fmt(t.presetOverwritten, { name: activePreset.name }));
    setTimeout(() => setPresetSavedNotice(null), 2200);
  };

  const handleCopySummary = async () => {
    let text = '';
    if (mode === 'forward') {
      const targetHeader = resolvedTargets
        .map((t) => `${t.jaName} × ${t.quantity}`)
        .join(' / ');
      const header = targetHeader ? `${fmt(t.copyHeaderForward, { items: targetHeader })}\n` : '';

      const filteredRaws = combinedForwardMaterials.filter((m) => m.kind === 'raw');
      const filteredMids = combinedForwardMaterials.filter((m) => m.kind === 'intermediate');

      const sections: string[] = [];
      if (filteredRaws.length > 0) {
        sections.push(
          `${t.copySectionRaw}\n` +
            filteredRaws
              .map((m) => `${getItemJaName(m.item).text} × ${m.totalQuantity}`)
              .join('\n'),
        );
      }
      if (showIntermediates && filteredMids.length > 0) {
        sections.push(
          `${t.copySectionMid}\n` +
            filteredMids
              .map((m) => {
                const fac = m.facilityName ? ` [${m.facilityName}]` : '';
                return `${getItemJaName(m.item).text} × ${m.totalQuantity}${fac}`;
              })
              .join('\n'),
        );
      }
      text = `${header}${sections.join('\n\n')}`;
    } else {
      const primary = resolvedTargets[0];
      const header = primary ? `${fmt(t.copyHeaderReverse, { item: primary.jaName })}\n` : '';
      const lines = filteredDerivedItems.map(
        (d) =>
          `[${getTierStyle(d.item.tier).label}] ${getItemJaName(d.item).text} (${d.consumedPerCraft} → ${d.producedPerCraft})`,
      );
      text = `${header}${lines.join('\n')}`;
    }

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const renderMaterialBadge = (entry: RawMaterialSummaryItem) => {
    if (entry.kind === 'raw') {
      return (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-emerald-500/15 border border-emerald-500/45 text-[10px] font-extrabold text-emerald-300 shrink-0">
          <Pickaxe className="w-2.5 h-2.5 shrink-0" />
          {t.gather}
        </span>
      );
    }
    if (entry.acquisitionType === 'gather') {
      return (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-teal-500/20 border border-teal-400/50 text-[10px] font-extrabold text-teal-200 shrink-0">
          <Pickaxe className="w-2.5 h-2.5 shrink-0" />
          {t.gatherCraft}
        </span>
      );
    }
    if (entry.acquisitionType === 'cultivate') {
      return (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-cyan-500/20 border border-cyan-400/50 text-[10px] font-extrabold text-cyan-200 shrink-0">
          <Sprout className="w-2.5 h-2.5 shrink-0" />
          {t.cultivate}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-indigo-500/20 border border-indigo-400/50 text-[10px] font-extrabold text-indigo-200 shrink-0">
        <Hammer className="w-2.5 h-2.5 shrink-0" />
        {t.craft}
      </span>
    );
  };

  return (
    <section
      className={`flex flex-col h-full bg-slate-950/95 border-r border-slate-800/90 overflow-hidden ${className}`}
    >
      {/* パネルヘッダ（左のアイテム図鑑と h-12 で高さを統一） */}
      <div className="h-12 shrink-0 px-3.5 border-b border-slate-800/90 bg-slate-900/60 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {mode === 'forward' ? (
            <Leaf className="w-4 h-4 text-indigo-400 shrink-0" />
          ) : (
            <Share2 className="w-4 h-4 text-violet-400 shrink-0" />
          )}
          <h2 className="text-sm font-extrabold text-slate-100 truncate">
            {mode === 'forward' ? t.summaryHeaderForward : t.summaryHeaderReverse}
          </h2>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-indigo-200 text-xs font-bold tabular-nums shrink-0">
          {mode === 'forward'
            ? `${combinedForwardMaterials.length}${locale === 'ja' ? t.kindsUnit : ''}`
            : `${derivedItems.length}${locale === 'ja' ? t.kindsUnit : ''}`}
        </span>
      </div>

      {/* 現在の選択ターゲット（複数対応） ＋ プリセット保存・呼び出し */}
      <div className="p-2.5 border-b border-slate-800/80 bg-slate-900/45 space-y-2">
        {/* プリセット管理バー */}
        <div className="flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={() => setShowPresetDrawer((v) => !v)}
            className={`flex-1 min-w-0 inline-flex items-center justify-between gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold transition cursor-pointer ${
              showPresetDrawer || activePreset
                ? 'bg-indigo-950/60 border-indigo-400/55 text-indigo-100 hover:bg-indigo-950/80'
                : 'bg-slate-950/80 border-slate-700/80 text-slate-200 hover:border-indigo-400/60'
            }`}
            title="複数アイテム選択のプリセットを保存・呼び出し"
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <Bookmark className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span className="truncate">
                {activePreset ? `${t.presetActivePrefix}${activePreset.name}` : t.presetSaveLoad}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 shrink-0 text-[11px] text-slate-400">
              <span className="px-1.5 py-0 rounded bg-slate-800 text-indigo-200 tabular-nums">
                {presets.length}
              </span>
              {showPresetDrawer ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </span>
          </button>

          {resolvedTargets.length > 1 && (
            <span className="shrink-0 px-2 py-1 rounded-lg bg-indigo-500/20 border border-indigo-400/45 text-[11px] font-extrabold text-indigo-200 tabular-nums">
              {resolvedTargets.length}品目
            </span>
          )}
        </div>

        {/* プリセット保存・呼び出しドロワー */}
        {showPresetDrawer && (
          <div className="rounded-xl bg-slate-950/90 border border-indigo-500/35 p-2.5 space-y-2">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={presetNameInput}
                onChange={(e) => setPresetNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveNewPreset();
                }}
                placeholder={t.presetNamePlaceholder}
                className="flex-1 min-w-0 rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
              <button
                type="button"
                disabled={!presetNameInput.trim() || resolvedTargets.length === 0}
                onClick={handleSaveNewPreset}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold transition cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {t.save}
              </button>
            </div>

            {activePreset && (
              <button
                type="button"
                onClick={handleOverwriteActivePreset}
                className="w-full py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-indigo-400/45 text-[11px] font-bold text-indigo-200 transition cursor-pointer"
              >
                {fmt(t.overwritePreset, { name: activePreset.name })}
              </button>
            )}

            {presetSavedNotice && (
              <div className="text-[11px] font-bold text-emerald-300 px-1">
                ✓ {presetSavedNotice}
              </div>
            )}

            <div className="max-h-40 overflow-y-auto space-y-1 pr-0.5">
              {presets.length === 0 ? (
                <div className="text-[11px] text-slate-400 text-center py-2">
                  {t.noPresets}
                </div>
              ) : (
                presets.map((preset) => {
                  const isActive = preset.id === activePresetId;
                  const preview = preset.targets
                    .slice(0, 3)
                    .map((t) => {
                      const it = itemsById.get(t.itemId);
                      const nm = it ? getItemJaName(it).text : t.itemId;
                      return `${nm}×${t.quantity}`;
                    })
                    .join(', ');
                  const moreCount = Math.max(0, preset.targets.length - 3);
                  return (
                    <div
                      key={preset.id}
                      className={`flex items-center gap-1.5 p-1.5 rounded-lg border transition ${
                        isActive
                          ? 'bg-indigo-600/20 border-indigo-400/60'
                          : 'bg-slate-900/80 border-slate-800 hover:border-indigo-400/50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onLoadPreset(preset.id);
                          setShowPresetDrawer(false);
                        }}
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-extrabold text-slate-100 truncate">
                            {preset.name}
                          </span>
                          <span className="px-1.5 py-0 rounded bg-slate-800 text-[10px] font-bold text-indigo-200 shrink-0 tabular-nums">
                            {preset.targets.length}品
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate mt-0.5">
                          {preview}
                          {moreCount > 0 ? ` 他${moreCount}品` : ''}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePreset(preset.id)}
                        title={`「${preset.name}」を削除`}
                        aria-label={`${preset.name}を削除`}
                        className="shrink-0 p-1 rounded-md text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* 選択中のアイテム一覧（未選択時は赤字案内表示、スマホ時はタップでアイテム図鑑へ遷移） */}
        {resolvedTargets.length === 0 ? (
          <button
            type="button"
            onClick={onOpenCompendium}
            className="w-full px-3 py-3.5 rounded-xl border text-center transition cursor-pointer empty-selection-notice hover:opacity-90"
          >
            <div className="text-sm font-extrabold">
              {t.emptySelectNotice}
            </div>
            <div className="text-[11px] font-bold opacity-85 mt-1 lg:hidden">
              {t.tapToOpenCompendium}
            </div>
          </button>
        ) : (
          <div
            className={`space-y-1.5 ${
              resolvedTargets.length > 2 ? 'max-h-44 overflow-y-auto pr-0.5' : ''
            }`}
          >
            {resolvedTargets.map((target) => {
              const tierStyle = getTierStyle(target.item.tier);
              const ws = target.workstation;
              return (
                <div
                  key={target.itemId}
                  className="flex items-center gap-2 p-1.5 rounded-xl bg-slate-950/60 border border-slate-800/85"
                >
                  <ItemIcon item={target.item} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <span
                        className={`px-1 py-0 text-[10px] font-extrabold rounded border shrink-0 ${tierStyle.badgeBg} ${tierStyle.badgeText} ${tierStyle.badgeBorder}`}
                      >
                        {tierStyle.label}
                      </span>
                      <span
                        className="text-xs sm:text-sm font-extrabold text-white truncate"
                        title={target.jaName}
                      >
                        {target.jaName}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400 truncate mt-0.5">
                      {mode === 'forward' && ws ? (
                        <span className="inline-flex items-center gap-1 text-indigo-300 font-bold truncate">
                          <Hammer className="w-2.5 h-2.5 shrink-0" />
                          <span className="truncate">{ws.facilityName}</span>
                        </span>
                      ) : (
                        <span className="truncate">
                          {target.item.enName}
                          {target.item.category
                            ? ` · ${getCategoryJaName(target.item.category)}`
                            : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  {mode === 'forward' && (
                    <div
                      className="shrink-0 inline-flex items-center rounded-lg bg-slate-950 border border-indigo-400/55 p-0.5 shadow-sm"
                      title="作成目標数"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          onChangeTargetQuantity(
                            target.itemId,
                            Math.max(1, target.quantity - 1),
                          )
                        }
                        disabled={target.quantity <= 1}
                        className="w-6 h-6 rounded-md text-slate-200 hover:bg-slate-800 disabled:opacity-35 flex items-center justify-center transition cursor-pointer"
                        aria-label={`${target.jaName}の作成目標数を1減らす`}
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={99999}
                        value={target.quantity}
                        onChange={(e) => {
                          const parsed = parseInt(e.target.value, 10);
                          onChangeTargetQuantity(
                            target.itemId,
                            Number.isNaN(parsed)
                              ? 1
                              : Math.max(1, Math.min(99999, parsed)),
                          );
                        }}
                        aria-label={`${target.jaName}の作成目標数`}
                        className="w-11 text-center bg-transparent text-indigo-100 font-extrabold text-xs tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onChangeTargetQuantity(
                            target.itemId,
                            Math.min(99999, target.quantity + 1),
                          )
                        }
                        className="w-6 h-6 rounded-md text-slate-200 hover:bg-slate-800 flex items-center justify-center transition cursor-pointer"
                        aria-label={`${target.jaName}の作成目標数を1増やす`}
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  {resolvedTargets.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onRemoveTarget(target.itemId)}
                      title={`${target.jaName}をリストから外す`}
                      aria-label={`${target.jaName}をリストから外す`}
                      className="shrink-0 p-1 rounded-md text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {mode === 'reverse' && resolvedTargets.length > 1 && (
          <div className="px-2 py-1 rounded-lg bg-violet-950/50 border border-violet-500/40 text-[10px] font-bold text-violet-200">
            {fmt(t.reverseMultiNote, { n: resolvedTargets.length })}
          </div>
        )}

        {mode === 'forward' && isPruningEnabled && prunedNodeCount > 0 && (
          <div className="px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-[11px] font-bold text-emerald-200">
            {fmt(t.pruningActiveBanner, { n: prunedNodeCount })}
          </div>
        )}
        {mode === 'forward' && !isPruningEnabled && totalOwnedKinds > 0 && (
          <div className="px-2.5 py-1 rounded-lg bg-amber-950/60 border border-amber-500/40 text-[11px] font-bold text-amber-200">
            {t.pruningOffBanner}
          </div>
        )}
      </div>

      {/* ティア絞り込み ＋ 一覧コピー ＋ 中間素材表示切替 */}
      <div className="px-3 py-2 border-b border-slate-800/80 space-y-2 bg-slate-900/30">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={summaryTier}
              onChange={(e) => setSummaryTier(e.target.value as TierFilterValue)}
              aria-label="必要素材ティア絞り込み"
              className="w-full rounded-lg bg-slate-900 border border-slate-700/80 px-2 py-1 text-xs font-bold text-slate-100 focus:outline-none focus:border-indigo-400 cursor-pointer"
            >
              {TIER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.value === 'all'
                    ? t.allTiers
                    : opt.value === '0'
                      ? t.noTier
                      : opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleCopySummary}
            disabled={
              mode === 'forward'
                ? combinedForwardMaterials.length === 0
                : filteredDerivedItems.length === 0
            }
            className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
              copied
                ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                : 'bg-slate-900 border-slate-700 text-slate-100 hover:bg-slate-800 hover:border-indigo-400/70 disabled:opacity-40 disabled:cursor-not-allowed'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                {t.copied}
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                {t.copy}
              </>
            )}
          </button>
        </div>

        {/* 中間素材（作業所加工）の表示/非表示切替バー */}
        {mode === 'forward' && (
          <div className="flex items-center justify-between gap-2">
            <label
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer select-none ${
                showIntermediates
                  ? 'bg-indigo-950/60 border-indigo-400/55 text-indigo-100'
                  : 'bg-slate-900 border-slate-700/80 text-slate-300 hover:border-slate-500'
              }`}
              title="在庫だけでは不足しており、作業所での加工が必要な中間素材も一覧に表示します"
            >
              <input
                type="checkbox"
                checked={showIntermediates}
                onChange={onToggleShowIntermediates}
                className="w-3.5 h-3.5 accent-indigo-500 rounded cursor-pointer"
              />
              <span>{t.showIntermediatesLabel}</span>
            </label>

            <div className="inline-flex items-center gap-1 text-[10px] font-extrabold tabular-nums">
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300">
                {t.gather} {rawMaterials.length}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded border ${
                  showIntermediates
                    ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200'
                    : 'bg-slate-900 border-slate-700/70 text-slate-400 line-through'
                }`}
              >
                {t.craft} {intermediateMaterials.length}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 所持一覧・保管場所検索 */}
      {mode === 'forward' && totalOwnedKinds > 0 && (
        <div className="px-3 py-2 border-b border-emerald-500/30 bg-emerald-950/30">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowOwnedList((v) => !v)}
              className="flex items-center gap-1.5 text-xs font-bold text-emerald-200 hover:text-emerald-100 cursor-pointer"
            >
              {showOwnedList ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
              <Package className="w-3.5 h-3.5 text-emerald-400" />
              <span>{fmt(t.ownedSearch, { n: totalOwnedKinds })}</span>
            </button>
            <button
              type="button"
              onClick={onClearAllOwned}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/40 text-[11px] font-bold text-rose-200 transition cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              {t.reset}
            </button>
          </div>

          {showOwnedList && (
            <div className="mt-2 space-y-2">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={ownedSearchQuery}
                  onChange={(e) => setOwnedSearchQuery(e.target.value)}
                  placeholder={t.ownedSearchPlaceholder}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700/90 pl-8 pr-7 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
                {ownedSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setOwnedSearchQuery('')}
                    className="absolute right-2 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                {ownedEntries.length === 0 ? (
                  <div className="text-xs text-slate-400 text-center py-2">{t.noResults}</div>
                ) : (
                  ownedEntries.slice(0, 60).map(({ item, quantity, locations }) => (
                    <div
                      key={item.id}
                      className="p-2 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => onSelectItem(item.id)}
                          className="truncate text-slate-100 hover:text-white font-bold cursor-pointer text-left flex-1"
                        >
                          {getItemJaName(item).text}
                        </button>
                        <span className="shrink-0 text-emerald-300 font-extrabold tabular-nums">
                          ×{quantity.toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => onChangeOwned(item.id, 0)}
                          className="text-slate-400 hover:text-rose-300 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {locations.length > 0 && (
                        <div className="space-y-0.5 pl-1 border-l-2 border-sky-500/40">
                          {locations.map((loc, idx) => (
                            <div
                              key={`${loc.sourceId}_${idx}`}
                              className="flex items-start justify-between gap-2 text-[11px] text-slate-300"
                            >
                              <span className="inline-flex items-start gap-1 leading-tight">
                                <MapPin className="w-3 h-3 text-sky-400 shrink-0 mt-0.5" />
                                <span className="break-words">{loc.locationLabel}</span>
                              </span>
                              <span className="shrink-0 font-bold text-sky-200 tabular-nums">
                                ×{loc.quantity.toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 素材/派生リスト本体 */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
        {resolvedTargets.length === 0 ? (
          <div className="rounded-xl border border-slate-800/80 bg-slate-900/35 p-4 text-center text-xs text-slate-400">
            {t.emptySummaryHint}
          </div>
        ) : mode === 'forward' ? (
          groupedForwardMaterials.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5 text-center text-xs text-slate-400">
              {isPruningEnabled && totalOwnedKinds > 0
                ? t.allFulfilled
                : t.noMaterials}
            </div>
          ) : (
            groupedForwardMaterials.map(({ group, entries }) => {
              const key = `fwd:${group.id}`;
              const isCollapsed = !!collapsedGroups[key];
              return (
                <div key={key} className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => toggleGroup(key)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-900/95 border border-slate-800 text-xs font-extrabold text-slate-200 hover:text-white cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      {isCollapsed ? (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      )}
                      <span className="truncate">{t.categories[group.id] ?? group.label}</span>
                    </span>
                    <span className="px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-300 text-[11px] tabular-nums shrink-0">
                      {entries.length}
                    </span>
                  </button>

                  {!isCollapsed && (
                    <div className="space-y-1.5 pl-0.5">
                      {entries.map((entry) => {
                        const { text: jaName, isUntranslated } = getItemJaName(entry.item);
                        const jaCat = getCategoryJaName(entry.item.category);
                        const tierStyle = getTierStyle(entry.item.tier);
                        const isIntermediate = entry.kind === 'intermediate';
                        const isCraft = isIntermediate && entry.acquisitionType === 'craft';
                        const isCultivate =
                          isIntermediate && entry.acquisitionType === 'cultivate';
                        const isExtractMid =
                          isIntermediate && entry.acquisitionType === 'gather';

                        const rowBorderClass = isCraft
                          ? 'border-indigo-500/35 hover:border-indigo-400/75'
                          : isCultivate
                            ? 'border-cyan-500/35 hover:border-cyan-400/75'
                            : isExtractMid
                              ? 'border-teal-500/35 hover:border-teal-400/75'
                              : 'border-emerald-500/30 hover:border-emerald-400/70';

                        const qtyBadgeClass = isCraft
                          ? 'bg-indigo-500/20 border-indigo-400/55 text-indigo-100'
                          : isCultivate
                            ? 'bg-cyan-500/20 border-cyan-400/55 text-cyan-200'
                            : isExtractMid
                              ? 'bg-teal-500/20 border-teal-400/55 text-teal-200'
                              : 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300';

                        return (
                          <button
                            key={`${entry.kind}_${entry.item.id}`}
                            type="button"
                            onClick={() => onSelectItem(entry.item.id)}
                            className={`w-full flex items-center gap-2.5 p-2 rounded-xl bg-slate-900/75 border hover:bg-slate-900 transition text-left cursor-pointer group ${rowBorderClass}`}
                          >
                            <ItemIcon item={entry.item} size="sm" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1 flex-wrap">
                                <span
                                  className={`px-1.5 py-0.2 text-[10px] font-bold rounded border shrink-0 ${tierStyle.badgeBg} ${tierStyle.badgeText} ${tierStyle.badgeBorder}`}
                                >
                                  {tierStyle.label}
                                </span>
                                {renderMaterialBadge(entry)}
                                <span className="text-sm font-bold text-slate-100 truncate group-hover:text-white">
                                  {jaName}
                                </span>
                                {isUntranslated && (
                                  <span className="px-1 text-[10px] rounded bg-amber-500/20 text-amber-300 border border-amber-400/40 shrink-0">
                                    未訳
                                  </span>
                                )}
                              </div>

                              {/* 作業所情報（中間素材）またはカテゴリ・英語名（一次素材） */}
                              {isIntermediate && entry.facilityName ? (
                                <div className="flex items-center gap-1.5 text-[11px] mt-0.5 flex-wrap">
                                  <span
                                    className={`inline-flex items-center gap-1 font-bold truncate ${
                                      isCraft
                                        ? 'text-indigo-300'
                                        : isCultivate
                                          ? 'text-cyan-300'
                                          : 'text-teal-300'
                                    }`}
                                  >
                                    {entry.facilityName}
                                  </span>
                                  {entry.skillLabel && (
                                    <span className="text-[10px] text-slate-400 truncate">
                                      [{entry.skillLabel}]
                                    </span>
                                  )}
                                  {entry.ownedQuantity > 0 && (
                                    <span className="text-[10px] text-emerald-300 font-semibold tabular-nums">
                                      {t.ownedPrefix}{entry.ownedQuantity.toLocaleString()}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate mt-0.5">
                                  <span className="truncate">
                                    {jaCat ? `[${jaCat}] ` : ''}
                                    {entry.item.enName}
                                  </span>
                                  {entry.ownedQuantity > 0 && (
                                    <span className="shrink-0 text-[10px] text-emerald-300 font-semibold tabular-nums">
                                      {t.ownedPrefix}{entry.ownedQuantity.toLocaleString()}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                            <div className="shrink-0 flex flex-col items-end gap-0.5">
                              <div
                                className={`px-2 py-0.5 rounded-lg border font-extrabold text-sm tabular-nums ${qtyBadgeClass}`}
                              >
                                ×{entry.totalQuantity.toLocaleString()}
                              </div>
                              {isIntermediate &&
                                entry.craftsNeeded !== undefined &&
                                entry.craftsNeeded !== entry.totalQuantity && (
                                  <span className="text-[10px] font-bold text-slate-400 tabular-nums">
                                    ({entry.craftsNeeded.toLocaleString()}回)
                                  </span>
                                )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )
        ) : groupedDerivedItems.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5 text-center text-xs text-slate-400">
            {t.noDerived}
          </div>
        ) : (
          groupedDerivedItems.map(({ group, entries }) => {
            const key = `rev:${group.id}`;
            const isCollapsed = !!collapsedGroups[key];
            const limit = expandedLimits[key] ?? INITIAL_GROUP_LIMIT;
            const visible = entries.slice(0, limit);

            return (
              <div key={key} className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => toggleGroup(key)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-900/95 border border-slate-800 text-xs font-extrabold text-slate-200 hover:text-white cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 truncate">
                    {isCollapsed ? (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                    )}
                    <span className="truncate">{t.categories[group.id] ?? group.label}</span>
                  </span>
                  <span className="px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-300 text-[11px] tabular-nums shrink-0">
                    {entries.length}
                  </span>
                </button>

                {!isCollapsed && (
                  <div className="space-y-1.5 pl-0.5">
                    {visible.map((entry) => {
                      const { text: jaName } = getItemJaName(entry.item);
                      const jaCat = getCategoryJaName(entry.item.category);
                      const tierStyle = getTierStyle(entry.item.tier);
                      return (
                        <button
                          key={entry.item.id}
                          type="button"
                          onClick={() => onSelectItem(entry.item.id)}
                          className="w-full flex items-center gap-2.5 p-2 rounded-xl bg-slate-900/75 border border-slate-800 hover:border-violet-500/60 hover:bg-slate-900 transition text-left cursor-pointer group"
                        >
                          <ItemIcon item={entry.item} size="sm" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`px-1.5 py-0.2 text-[10px] font-bold rounded border shrink-0 ${tierStyle.badgeBg} ${tierStyle.badgeText} ${tierStyle.badgeBorder}`}
                              >
                                {tierStyle.label}
                              </span>
                              <span className="text-sm font-bold text-slate-100 truncate group-hover:text-white">
                                {jaName}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 truncate mt-0.5">
                              {jaCat ? `[${jaCat}] ` : ''}
                              {entry.item.enName}
                            </div>
                          </div>
                          <div className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-violet-500/15 border border-violet-500/45 text-violet-200 font-extrabold text-xs tabular-nums">
                            <span>{entry.consumedPerCraft}</span>
                            <ArrowRight className="w-3 h-3 text-violet-400" />
                            <span>{entry.producedPerCraft}</span>
                          </div>
                        </button>
                      );
                    })}
                    {entries.length > limit && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedLimits((prev) => ({ ...prev, [key]: limit + 60 }))
                        }
                        className="w-full py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
                      >
                        さらに表示（残り {entries.length - limit} 件）
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* フッター統計 */}
      <div className="p-2.5 border-t border-slate-800/80 bg-slate-900/60 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg bg-slate-950/80 border border-slate-800/80 px-2.5 py-1.5 flex items-center justify-between">
          <span className="text-slate-400 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            {t.nodes}
          </span>
          <span className="font-extrabold text-slate-100 tabular-nums">
            {totalNodeCount}
          </span>
        </div>
        <div className="rounded-lg bg-slate-950/80 border border-slate-800/80 px-2.5 py-1.5 flex items-center justify-between">
          <span className="text-slate-400 flex items-center gap-1">
            <PackageCheck className="w-3.5 h-3.5 text-emerald-400" />
            {mode === 'forward' ? t.totalGather : t.derivedKinds}
          </span>
          <span className="font-extrabold text-slate-100 tabular-nums">
            {mode === 'forward'
              ? totalRawCount.toLocaleString()
              : derivedItems.length.toLocaleString()}
          </span>
        </div>
      </div>
    </section>
  );
}

import { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  List,
  ListPlus,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { fmt } from '../i18n/ui';
import type { GameItem } from '../types/gameData';
import {
  ITEM_CATEGORY_GROUPS,
  classifyItemCategoryGroup,
  groupByCategory,
  type ItemCategoryGroupId,
} from '../utils/itemCategories';
import { getRarityBadge, getTierStyle, normalizeTierValue } from '../utils/tierStyles';
import { getCategoryJaName, getItemJaName } from '../utils/translations';
import { ItemIcon } from './ItemIcon';

export type CompendiumViewMode = 'grid' | 'card';
type TierFilterValue = 'all' | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10';
type CategoryFilterValue = 'all' | ItemCategoryGroupId;

export const TIER_OPTIONS: Array<{ value: TierFilterValue; label: string }> = [
  { value: 'all', label: 'すべてのティア' },
  { value: '1', label: 'Tier 1 (T1)' },
  { value: '2', label: 'Tier 2 (T2)' },
  { value: '3', label: 'Tier 3 (T3)' },
  { value: '4', label: 'Tier 4 (T4)' },
  { value: '5', label: 'Tier 5 (T5)' },
  { value: '6', label: 'Tier 6 (T6)' },
  { value: '7', label: 'Tier 7 (T7)' },
  { value: '8', label: 'Tier 8 (T8)' },
  { value: '9', label: 'Tier 9 (T9)' },
  { value: '10', label: 'Tier 10 (T10)' },
  { value: '0', label: 'ティアなし (T-)' },
];

const INITIAL_CARD_LIMIT = 40;
const INITIAL_GRID_LIMIT = 120;

interface CompendiumPanelProps {
  allItems: GameItem[];
  selectedTargetIds: Set<string>;
  onSelectItem: (itemId: string) => void;
  onToggleTargetItem: (itemId: string) => void;
  className?: string;
}

export function CompendiumPanel({
  allItems,
  selectedTargetIds,
  onSelectItem,
  onToggleTargetItem,
  className = '',
}: CompendiumPanelProps) {
  const { t, i18nVersion } = useI18n();
  const [viewMode, setViewMode] = useState<CompendiumViewMode>('grid');
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [tierFilter, setTierFilter] = useState<TierFilterValue>('1');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilterValue>('all');
  const [query, setQuery] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [expandedLimits, setExpandedLimits] = useState<Record<string, number>>({});

  const toggleGroup = (key: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const targetT = tierFilter === 'all' ? null : Number(tierFilter);

    return allItems.filter((item) => {
      if (targetT !== null && normalizeTierValue(item.tier) !== targetT) {
        return false;
      }
      if (categoryFilter !== 'all' && classifyItemCategoryGroup(item) !== categoryFilter) {
        return false;
      }
      if (q) {
        const ja = getItemJaName(item).text.toLowerCase();
        const en = item.enName.toLowerCase();
        const cat = (item.category ?? '').toLowerCase();
        const jaCat = (getCategoryJaName(item.category) ?? '').toLowerCase();
        if (
          !ja.includes(q) &&
          !en.includes(q) &&
          !cat.includes(q) &&
          !jaCat.includes(q) &&
          !item.id.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [allItems, tierFilter, categoryFilter, query, i18nVersion]);

  const grouped = useMemo(
    () =>
      groupByCategory(
        filteredItems,
        (item) => item,
        (item) => getItemJaName(item).text,
      ),
    [filteredItems, i18nVersion],
  );

  const defaultLimit = viewMode === 'grid' ? INITIAL_GRID_LIMIT : INITIAL_CARD_LIMIT;

  return (
    <section
      className={`flex flex-col h-full bg-slate-950/95 border-r border-slate-800/90 overflow-hidden ${className}`}
    >
      {/* パネルヘッダ + グリッド/カード切替（高さを右パネルと h-12 で統一） */}
      <div className="h-12 shrink-0 px-3.5 border-b border-slate-800/90 bg-slate-900/60 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" />
          <h2 className="text-sm font-extrabold text-slate-100 truncate">
            {t.compendium}
          </h2>
          <span className="px-1.5 py-0.2 rounded-full bg-slate-800 text-emerald-300 text-[11px] font-bold tabular-nums shrink-0">
            {filteredItems.length.toLocaleString()}
          </span>
        </div>

        {/* グリッド表示 / カード表示 切替スイッチ */}
        <div className="inline-flex items-center rounded-lg bg-slate-950 border border-slate-700/90 p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            title="グリッド表示（ゲーム内インベントリ風・高密度）"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.grid}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('card')}
            title={t.card}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
              viewMode === 'card'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.card}</span>
          </button>
        </div>
      </div>

      {/* 絞り込みフィルタ */}
      <div className="p-3 border-b border-slate-800/80 space-y-2 bg-slate-900/35">
        <div className="grid grid-cols-2 gap-2">
          <select
            value={tierFilter}
            onChange={(e) => {
              setTierFilter(e.target.value as TierFilterValue);
              setExpandedLimits({});
            }}
            aria-label="ティア絞り込み"
            className="w-full rounded-lg bg-slate-900 border border-slate-700/90 px-2.5 py-1.5 text-xs font-bold text-slate-100 focus:outline-none focus:border-emerald-400 cursor-pointer"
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

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value as CategoryFilterValue);
              setExpandedLimits({});
            }}
            aria-label={t.allCategories}
            className="w-full rounded-lg bg-slate-900 border border-slate-700/90 px-2.5 py-1.5 text-xs font-bold text-slate-100 focus:outline-none focus:border-emerald-400 cursor-pointer"
          >
            <option value="all">{t.allCategories}</option>
            {ITEM_CATEGORY_GROUPS.map((g) => (
              <option key={g.id} value={g.id}>
                {t.categories[g.id] ?? g.label}
              </option>
            ))}
          </select>
        </div>

        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchCompendiumPlaceholder}
            className="w-full rounded-lg bg-slate-950 border border-slate-700/80 pl-8 pr-7 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2 text-slate-400 hover:text-slate-200 cursor-pointer"
              aria-label="図鑑検索をクリア"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* 複数選択（同時作成リスト追加）モード切替 */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMultiSelectMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
              multiSelectMode
                ? 'bg-indigo-600 border-indigo-400 text-white shadow-sm'
                : 'bg-slate-900 border-slate-700/80 text-slate-300 hover:border-indigo-400/60 hover:text-slate-100'
            }`}
            title={t.multiSelectTitle}
          >
            <ListPlus className="w-3.5 h-3.5 shrink-0" />
            <span>{multiSelectMode ? t.multiSelectOn : t.multiSelect}</span>
          </button>
          <span className="text-[11px] font-bold text-slate-400 tabular-nums">
            {selectedTargetIds.size > 1
              ? fmt(t.selectedCount, { n: selectedTargetIds.size })
              : t.plusToAddHint}
          </span>
        </div>
      </div>

      {/* アイテム一覧本体 */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
        {grouped.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5 text-center text-xs text-slate-400">
            {t.noMatchingItems}
          </div>
        ) : (
          grouped.map(({ group, entries }) => {
            const key = group.id;
            const isCollapsed = !!collapsedGroups[key];
            const limit = expandedLimits[key] ?? defaultLimit;
            const visible = entries.slice(0, limit);

            return (
              <div key={key} className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => toggleGroup(key)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-900/95 border border-slate-800 text-xs font-extrabold text-slate-100 hover:border-emerald-500/50 hover:text-white transition cursor-pointer sticky top-0 z-10 backdrop-blur-md"
                >
                  <span className="flex items-center gap-1.5 truncate">
                    {isCollapsed ? (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}
                    <span className="truncate">{t.categories[group.id] ?? group.label}</span>
                  </span>
                  <span className="px-1.5 py-0.2 rounded-full bg-slate-800 text-emerald-300 text-[11px] tabular-nums shrink-0">
                    {entries.length.toLocaleString()}
                  </span>
                </button>

                {!isCollapsed &&
                  (viewMode === 'grid' ? (
                    /* ゲーム内インベントリ風グリッド表示（左上にティア表記、右下に＋追加ボタン） */
                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5 px-0.5">
                      {visible.map((item) => {
                        const { text: jaName } = getItemJaName(item);
                        const jaCat = getCategoryJaName(item.category);
                        const tierStyle = getTierStyle(item.tier);
                        const rarityBadge = getRarityBadge(item.rarity);
                        const isSelected = selectedTargetIds.has(item.id);

                        return (
                          <div
                            key={item.id}
                            role="button"
                            tabIndex={0}
                            onClick={(e) => {
                              if (multiSelectMode || e.ctrlKey || e.metaKey || e.shiftKey) {
                                onToggleTargetItem(item.id);
                              } else {
                                onSelectItem(item.id);
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                if (multiSelectMode) {
                                  onToggleTargetItem(item.id);
                                } else {
                                  onSelectItem(item.id);
                                }
                              }
                            }}
                            title={`${jaName} (${item.enName})${jaCat ? ` [${jaCat}]` : ''}${rarityBadge ? ` / レアリティ: ${rarityBadge.jaLabel}` : ''}`}
                            className={`group relative flex flex-col items-center justify-center rounded-xl border p-1.5 pt-2.5 transition cursor-pointer select-none ${
                              isSelected
                                ? 'bg-indigo-600/30 border-indigo-400 ring-2 ring-indigo-400/70'
                                : `${tierStyle.cardBg} ${tierStyle.cardBorder} hover:border-emerald-400 hover:scale-[1.03]`
                            }`}
                          >
                            {/* 左上ティア表記バッジ */}
                            <span
                              className={`absolute top-0.5 left-0.5 z-10 px-1 py-0 text-[9px] leading-tight font-extrabold rounded border shadow ${tierStyle.badgeBg} ${tierStyle.badgeText} ${tierStyle.badgeBorder}`}
                            >
                              {tierStyle.label}
                            </span>

                            {/* 右上レアリティ色分け文字バッジ（ティア表記と同サイズ） */}
                            {rarityBadge && (
                              <span
                                className={`absolute top-0.5 right-0.5 z-10 px-1 py-0 text-[9px] leading-tight font-extrabold rounded border shadow ${rarityBadge.badgeClass}`}
                                title={`レアリティ: ${rarityBadge.jaLabel}`}
                              >
                                {rarityBadge.shortLabel}
                              </span>
                            )}

                            {/* 右下: 1クリック複数追加/解除ボタン */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleTargetItem(item.id);
                              }}
                              title={
                                isSelected
                                  ? '複数選択リストから外す'
                                  : '現在の選択リストに追加（同時計算）'
                              }
                              aria-label={isSelected ? `${jaName}を選択解除` : `${jaName}をリストに追加`}
                              className={`absolute bottom-5 right-0.5 z-10 w-4 h-4 rounded-full flex items-center justify-center border shadow transition cursor-pointer ${
                                isSelected
                                  ? 'bg-indigo-600 border-indigo-300 text-white opacity-100'
                                  : 'bg-slate-900/90 border-slate-600 text-slate-300 opacity-75 group-hover:opacity-100 hover:bg-emerald-600 hover:border-emerald-300 hover:text-white'
                              }`}
                            >
                              {isSelected ? (
                                <Check className="w-2.5 h-2.5" />
                              ) : (
                                <Plus className="w-2.5 h-2.5" />
                              )}
                            </button>

                            <ItemIcon item={item} size="sm" />
                            <span className="mt-1 w-full text-[10px] leading-tight font-semibold text-slate-200 group-hover:text-white truncate text-center">
                              {jaName}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* カードリスト表示（名称・カテゴリを大きく表示＋右端に追加ボタン） */
                    <div className="space-y-1.5 pl-0.5">
                      {visible.map((item) => {
                        const { text: jaName, isUntranslated } = getItemJaName(item);
                        const jaCat = getCategoryJaName(item.category);
                        const tierStyle = getTierStyle(item.tier);
                        const rarityBadge = getRarityBadge(item.rarity);
                        const isSelected = selectedTargetIds.has(item.id);

                        return (
                          <div
                            key={item.id}
                            role="button"
                            tabIndex={0}
                            onClick={(e) => {
                              if (multiSelectMode || e.ctrlKey || e.metaKey || e.shiftKey) {
                                onToggleTargetItem(item.id);
                              } else {
                                onSelectItem(item.id);
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                if (multiSelectMode) {
                                  onToggleTargetItem(item.id);
                                } else {
                                  onSelectItem(item.id);
                                }
                              }
                            }}
                            className={`w-full flex items-center gap-2 p-2 rounded-xl border transition text-left cursor-pointer group ${
                              isSelected
                                ? 'bg-indigo-600/25 border-indigo-400/80'
                                : 'bg-slate-900/65 border-slate-800/90 hover:border-emerald-500/55 hover:bg-slate-900'
                            }`}
                          >
                            <ItemIcon item={item} size="sm" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`px-1.5 py-0.2 text-[10px] font-extrabold rounded border shrink-0 ${tierStyle.badgeBg} ${tierStyle.badgeText} ${tierStyle.badgeBorder}`}
                                >
                                  {tierStyle.label}
                                </span>
                                {rarityBadge && (
                                  <span
                                    className={`px-1.5 py-0.2 text-[10px] font-extrabold rounded border shrink-0 ${rarityBadge.badgeClass}`}
                                    title={`レアリティ: ${rarityBadge.jaLabel}`}
                                  >
                                    {rarityBadge.shortLabel}
                                  </span>
                                )}
                                <span className="text-sm font-bold text-slate-100 truncate group-hover:text-white">
                                  {jaName}
                                </span>
                                {isUntranslated && (
                                  <span className="px-1 text-[10px] rounded bg-amber-500/15 text-amber-300 border border-amber-400/35 shrink-0">
                                    {t.untranslatedShort}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mt-0.5">
                                <span className="truncate">
                                  {isUntranslated ? item.id : item.enName}
                                </span>
                                {jaCat && (
                                  <span className="shrink-0 px-1.5 py-0.2 rounded bg-slate-800/90 text-slate-300 text-[10px] max-w-[100px] truncate">
                                    {jaCat}
                                  </span>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleTargetItem(item.id);
                              }}
                              title={
                                isSelected
                                  ? '複数選択リストから外す'
                                  : '現在の選択リストに追加（同時計算）'
                              }
                              aria-label={isSelected ? `${jaName}を選択解除` : `${jaName}をリストに追加`}
                              className={`shrink-0 w-7 h-7 rounded-lg border flex items-center justify-center transition cursor-pointer ${
                                isSelected
                                  ? 'bg-indigo-600 border-indigo-400 text-white'
                                  : 'bg-slate-950 border-slate-700 text-slate-300 hover:bg-emerald-600 hover:border-emerald-400 hover:text-white'
                              }`}
                            >
                              {isSelected ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Plus className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ))}

                {!isCollapsed && entries.length > limit && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedLimits((prev) => ({ ...prev, [key]: limit + 120 }))
                    }
                    className="w-full py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-bold text-emerald-300 hover:bg-slate-800 hover:border-emerald-500/40 cursor-pointer"
                  >
                    {fmt(t.showMore, { n: (entries.length - limit).toLocaleString() })}
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

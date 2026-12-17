import { memo, useState } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  GitMerge,
  Layers,
  Leaf,
  MapPin,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Scissors,
  Sparkles,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { fmt } from '../i18n/ui';
import type { ItemNodeData } from '../types/gameData';
import { getTierStyle } from '../utils/tierStyles';
import {
  getCategoryJaName,
  getFacilityJaName,
  getItemJaName,
} from '../utils/translations';
import { ItemIcon } from './ItemIcon';

type ItemFlowNode = Node<ItemNodeData, 'itemNode'>;

function ItemNodeComponent({ data }: NodeProps<ItemFlowNode>) {
  const { locale, t } = useI18n();
  const {
    item,
    mode,
    isRoot,
    requiredQuantity,
    grossQuantity,
    ownedQuantity,
    ownedLocations,
    isFulfilled,
    hasPrunedChildren,
    consumedPerCraft,
    producedPerCraft,
    outputProbability,
    availableRecipes,
    recipeLabels,
    selectedRecipeId,
    isConverged,
    isCycleTruncated,
    isRawMaterial,
    onSelectRecipe,
    onChangeOwned,
    onFocusItem,
  } = data;

  const [showLocations, setShowLocations] = useState(false);
  const tierStyle = getTierStyle(item.tier);
  const { text: jaName, isUntranslated } = getItemJaName(item);
  const jaCategory = getCategoryJaName(item.category);
  const hasMultipleRecipes = mode === 'forward' && availableRecipes.length > 1;
  const isPartiallyOwned =
    mode === 'forward' && ownedQuantity > 0 && !isFulfilled;

  const formatRecipeOption = (recipeId: string) => {
    if (recipeLabels?.[recipeId]) return recipeLabels[recipeId];
    const recipe = availableRecipes.find((r) => r.id === recipeId);
    if (!recipe) return recipeId;
    const facility = getFacilityJaName(recipe.facilityId, recipe.facilityEnName).text;
    const ingLabels = recipe.inputs
      .map((inp) => `${inp.itemId}×${inp.quantity}`)
      .join(' + ');
    return `${ingLabels} (${facility})`;
  };

  const cardSurfaceClass = isFulfilled
    ? 'border-emerald-500/80 bg-gradient-to-br from-emerald-950/75 to-slate-900/95 shadow-emerald-500/20'
    : `${tierStyle.cardBg} ${tierStyle.cardBorder} ${tierStyle.cardGlow}`;

  return (
    <div
      onClick={() => onFocusItem(item.id)}
      title={t.clickToFocus}
      className={`group relative w-[316px] rounded-2xl border-2 px-3.5 py-3 transition-all duration-150 cursor-pointer select-none shadow-xl ${cardSurfaceClass} ${
        isRoot
          ? 'ring-2 ring-indigo-400/90 ring-offset-2 ring-offset-slate-950'
          : 'hover:border-indigo-400/90 hover:-translate-y-0.5'
      }`}
    >
      {/* 4辺ハンドル（順引き: 素材->終点 / 逆引き: 起点->派生品 の両方に対応） */}
      <Handle
        id="t-left"
        type="target"
        position={Position.Left}
        className="!w-2.5 !h-2.5 !bg-slate-400/80 !border-2 !border-slate-900"
      />
      <Handle
        id="t-right"
        type="target"
        position={Position.Right}
        className="!w-2.5 !h-2.5 !bg-slate-400/80 !border-2 !border-slate-900"
      />
      <Handle
        id="t-top"
        type="target"
        position={Position.Top}
        className="!w-2.5 !h-2.5 !bg-slate-400/80 !border-2 !border-slate-900"
      />
      <Handle
        id="t-bottom"
        type="target"
        position={Position.Bottom}
        className="!w-2.5 !h-2.5 !bg-slate-400/80 !border-2 !border-slate-900"
      />

      <Handle
        id="s-left"
        type="source"
        position={Position.Left}
        className={`!w-2.5 !h-2.5 !border-2 !border-slate-900 ${
          isFulfilled ? '!bg-emerald-400' : '!bg-indigo-400'
        }`}
      />
      <Handle
        id="s-right"
        type="source"
        position={Position.Right}
        className={`!w-2.5 !h-2.5 !border-2 !border-slate-900 ${
          isFulfilled ? '!bg-emerald-400' : '!bg-indigo-400'
        }`}
      />
      <Handle
        id="s-top"
        type="source"
        position={Position.Top}
        className={`!w-2.5 !h-2.5 !border-2 !border-slate-900 ${
          isFulfilled ? '!bg-emerald-400' : '!bg-indigo-400'
        }`}
      />
      <Handle
        id="s-bottom"
        type="source"
        position={Position.Bottom}
        className={`!w-2.5 !h-2.5 !border-2 !border-slate-900 ${
          isFulfilled ? '!bg-emerald-400' : '!bg-indigo-400'
        }`}
      />

      {/* 上部バッジ行 */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className={`inline-flex items-center px-2 py-0.5 text-xs font-extrabold tracking-wider rounded-md border ${tierStyle.badgeBg} ${tierStyle.badgeText} ${tierStyle.badgeBorder}`}
          >
            {tierStyle.label}
          </span>
          {isRoot && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-bold rounded-md bg-indigo-500/25 text-indigo-200 border border-indigo-400/50">
              <Sparkles className="w-3 h-3" />
              {mode === 'forward' ? t.endBadge : t.startBadge}
            </span>
          )}
          {hasPrunedChildren && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-bold rounded-md bg-emerald-500/25 text-emerald-200 border border-emerald-400/55"
              title="所持数で充足しているため、この先の下流分岐を間引いています"
            >
              <Scissors className="w-3 h-3" />
              {t.pruningDownstream}
            </span>
          )}
          {item.entityKind === 'cargo' && !hasPrunedChildren && (
            <span className="inline-flex items-center px-2 py-0.5 text-xs font-bold rounded-md bg-orange-500/20 text-orange-200 border border-orange-400/45">
              {t.cargo}
            </span>
          )}
          {item.entityKind === 'resource' && !hasPrunedChildren && (
            <span className="inline-flex items-center px-2 py-0.5 text-xs font-bold rounded-md bg-teal-500/20 text-teal-200 border border-teal-400/45">
              {t.resource}
            </span>
          )}
          {isRawMaterial && mode === 'forward' && !isRoot && item.entityKind !== 'resource' && !hasPrunedChildren && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-bold rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
              <Leaf className="w-3 h-3" />
              {t.rawMaterial}
            </span>
          )}
          {isConverged && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-bold rounded-md bg-cyan-500/20 text-cyan-200 border border-cyan-400/45"
              title="複数ルートから合流して合算されています"
            >
              <GitMerge className="w-3 h-3" />
              {t.converged}
            </span>
          )}
          {isUntranslated && (
            <span className="inline-flex items-center px-2 py-0.5 text-xs font-bold rounded-md bg-amber-500/20 text-amber-300 border border-amber-400/45">
              {t.untranslated}
            </span>
          )}
          {isCycleTruncated && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-bold rounded-md bg-rose-500/20 text-rose-300 border border-rose-400/45"
              title="循環参照が検出されたため展開を停止しました"
            >
              <AlertTriangle className="w-3 h-3" />
              {t.cycleStopped}
            </span>
          )}
        </div>

        {/* 右上: 必要数 / 充足済 / 消費→生成バッジ */}
        {mode === 'forward' ? (
          isFulfilled ? (
            <div className="shrink-0 flex flex-col items-end">
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/25 border border-emerald-400/70 text-emerald-200 font-extrabold text-sm shadow-inner">
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                <span>{t.fulfilled}</span>
              </div>
              <span className="text-[10px] text-emerald-300/80 font-semibold mt-0.5 tabular-nums">
                {t.neededLabel} {grossQuantity.toLocaleString()} / {t.ownedPrefix.trim()} {ownedQuantity.toLocaleString()}
              </span>
            </div>
          ) : isPartiallyOwned ? (
            <div className="shrink-0 flex flex-col items-end">
              <div className="inline-flex items-baseline gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/65 text-amber-100 font-extrabold text-base tabular-nums shadow-inner">
                <span className="text-xs text-amber-300">{t.remainingShort}</span>
                <span>×{requiredQuantity.toLocaleString()}</span>
              </div>
              <span className="text-[10px] text-slate-300 font-semibold mt-0.5 tabular-nums">
                {t.totalPrefix.trim()} {grossQuantity.toLocaleString()} / {t.ownedPrefix.trim()} {ownedQuantity.toLocaleString()}
              </span>
            </div>
          ) : (
            <div className="shrink-0 flex items-baseline gap-0.5 px-2.5 py-1 rounded-lg bg-indigo-500/25 border border-indigo-400/60 text-indigo-50 font-extrabold text-lg tabular-nums shadow-inner">
              <span className="text-sm text-indigo-300">×</span>
              <span>{requiredQuantity.toLocaleString()}</span>
            </div>
          )
        ) : isRoot ? (
          <div className="shrink-0 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-bold text-xs">
            {t.startMaterial}
          </div>
        ) : (
          <div
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-500/25 border border-violet-400/55 text-violet-100 font-extrabold text-sm tabular-nums"
            title="1クラフトあたりの必要消費数 → 生成数"
          >
            <span>{consumedPerCraft ?? 1}</span>
            <ArrowRight className="w-3.5 h-3.5 text-violet-300" />
            <span>{producedPerCraft ?? 1}</span>
            {outputProbability !== undefined && outputProbability < 1 && (
              <span className="text-xs text-amber-300 ml-0.5">
                ({Math.round(outputProbability * 100)}%)
              </span>
            )}
          </div>
        )}
      </div>

      {/* メインコンテンツ: アイコン + 名称 */}
      <div className="flex items-center gap-3.5">
        <ItemIcon item={item} size="lg" />
        <div className="min-w-0 flex-1">
          <div
            className={`text-base font-extrabold leading-snug truncate ${
              isFulfilled ? 'text-emerald-100' : 'text-slate-50 group-hover:text-white'
            }`}
            title={jaName}
          >
            {jaName}
          </div>
          <div
            className="text-xs text-slate-400 leading-snug truncate mt-1"
            title={item.enName}
          >
            {isUntranslated || locale === 'en' ? (jaCategory ?? item.id) : item.enName}
          </div>
          {jaCategory && !isUntranslated && (
            <div className="text-[11px] text-slate-500 leading-tight truncate mt-0.5">
              {jaCategory}
              {item.rarity && item.rarity !== 'Common' ? ` · ${item.rarity}` : ''}
            </div>
          )}
        </div>
      </div>

      {/* 順引き時: 所持数入力（中間間引き）コントロール */}
      {mode === 'forward' && (
        <div
          className="mt-3 pt-2.5 border-t border-slate-700/75 space-y-2 nodrag nopan"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300 shrink-0">
              <Package className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t.ownedPrefix.trim()}</span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onChangeOwned(item.id, Math.max(0, ownedQuantity - 1))}
                disabled={ownedQuantity <= 0}
                className="w-7 h-7 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-100 flex items-center justify-center transition cursor-pointer"
                aria-label="所持数を1減らす"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>

              <input
                type="number"
                min={0}
                max={999999}
                value={ownedQuantity}
                onChange={(e) => {
                  const parsed = parseInt(e.target.value, 10);
                  onChangeOwned(
                    item.id,
                    Number.isNaN(parsed) ? 0 : Math.max(0, Math.min(999999, parsed)),
                  );
                }}
                className="w-16 text-center rounded-md bg-slate-950 border border-slate-600/90 py-1 text-xs font-extrabold text-emerald-200 tabular-nums focus:outline-none focus:border-emerald-400"
                aria-label="所持数"
              />

              <button
                type="button"
                onClick={() => onChangeOwned(item.id, Math.min(999999, ownedQuantity + 1))}
                className="w-7 h-7 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-100 flex items-center justify-center transition cursor-pointer"
                aria-label="所持数を1増やす"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {isFulfilled ? (
              <button
                type="button"
                onClick={() => onChangeOwned(item.id, 0)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-200 transition cursor-pointer shrink-0"
                title="所持数を0に戻し、下流分岐を再展開します"
              >
                <RotateCcw className="w-3 h-3" />
                {t.clearOwned}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onChangeOwned(item.id, grossQuantity)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/60 text-xs font-bold text-emerald-200 transition cursor-pointer shrink-0"
                title={`所持数を ${grossQuantity} に設定し、この先の下流分岐を間引きます`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {t.markOwned}
              </button>
            )}
          </div>

          {ownedLocations && ownedLocations.length > 0 && (
            <button
              type="button"
              onClick={() => setShowLocations((v) => !v)}
              className="w-full flex items-center justify-between px-2 py-1 rounded-md bg-slate-950/80 hover:bg-slate-800/90 border border-slate-700/80 text-[11px] font-bold text-sky-300 transition cursor-pointer"
            >
              <span className="inline-flex items-center gap-1 truncate">
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  {fmt(t.checkLocations, { n: ownedLocations.length })}
                </span>
              </span>
              <span className="text-[10px] text-slate-400 shrink-0">
                {showLocations ? t.close : t.show}
              </span>
            </button>
          )}
        </div>
      )}

      {/* 保管場所ポップオーバー（カード下に浮かせて表示し、レイアウトを崩さない） */}
      {showLocations && ownedLocations && ownedLocations.length > 0 && (
        <div
          className="absolute left-0 right-0 top-full mt-2 z-50 rounded-xl bg-slate-950/98 border border-sky-500/55 shadow-2xl shadow-black/90 p-3 nodrag nopan"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-800">
            <span className="text-xs font-extrabold text-sky-200 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-sky-400" />
              {fmt(t.locationBreakdown, { n: ownedLocations.length })}
            </span>
            <button
              type="button"
              onClick={() => setShowLocations(false)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
            {ownedLocations.map((loc, idx) => (
              <div
                key={`${loc.sourceId}_${idx}`}
                className="flex items-start justify-between gap-2 text-xs bg-slate-900/90 border border-slate-800 rounded-lg px-2.5 py-1.5"
              >
                <span className="text-slate-200 leading-snug break-words">
                  {loc.locationLabel}
                </span>
                <span className="shrink-0 font-extrabold text-emerald-300 tabular-nums">
                  ×{loc.quantity.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 複数レシピ切替ドロップダウン（順引き時） */}
      {hasMultipleRecipes && (
        <div
          className="mt-2.5 pt-2.5 border-t border-slate-700/75 nodrag nopan"
          onClick={(e) => e.stopPropagation()}
        >
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 mb-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            <span>{fmt(t.recipeSwitch, { n: availableRecipes.length })}</span>
          </label>
          <select
            value={selectedRecipeId ?? availableRecipes[0].id}
            onChange={(e) => onSelectRecipe(item.id, e.target.value)}
            className="w-full rounded-lg bg-slate-950/95 border border-slate-600/90 text-xs font-medium text-slate-100 px-2.5 py-1.5 focus:outline-none focus:border-indigo-400 cursor-pointer"
          >
            {availableRecipes.map((r) => (
              <option key={r.id} value={r.id}>
                {formatRecipeOption(r.id)}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}

export const ItemNode = memo(ItemNodeComponent);

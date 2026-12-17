import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  Background,
  BackgroundVariant,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
} from '@xyflow/react';
import {
  ArrowDownUp,
  ArrowLeftRight,
  Eye,
  GitBranch,
  Maximize,
  Minus,
  Plus,
  Share2,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { AppMode, ItemNodeData, RecipeEdgeData } from '../types/gameData';
import {
  NODE_WIDTH,
  getNodeHeight,
  type LayoutDirection,
} from '../utils/layoutEngine';
import { getTierStyle } from '../utils/tierStyles';
import { ItemNode } from './ItemNode';
import { RecipeEdge } from './RecipeEdge';

const nodeTypes = {
  itemNode: ItemNode,
};

const edgeTypes = {
  recipeEdge: RecipeEdge,
};

/** FullHD でカードの文字が確実に読める最小自動ズーム倍率 */
const READABLE_MIN_ZOOM = 0.72;

interface CraftTreeCanvasProps {
  nodes: Node<ItemNodeData>[];
  edges: Edge<RecipeEdgeData>[];
  hasTargets: boolean;
  mode: AppMode;
  direction: LayoutDirection;
  theme: 'dark' | 'cream';
  viewKey: string;
  treeOpenSeq: number;
  prunedNodeCount?: number;
  isPruningEnabled: boolean;
  hasAnyOwned: boolean;
  isGraphTruncated?: boolean;
  onChangeMode: (mode: AppMode) => void;
  onChangeDirection: (dir: LayoutDirection) => void;
  onTogglePruning: () => void;
  onOpenCompendium: () => void;
}

function CraftTreeInner({
  nodes,
  edges,
  hasTargets,
  mode,
  direction,
  theme,
  viewKey,
  treeOpenSeq,
  prunedNodeCount = 0,
  isPruningEnabled,
  hasAnyOwned,
  isGraphTruncated,
  onChangeMode,
  onChangeDirection,
  onTogglePruning,
  onOpenCompendium,
}: CraftTreeCanvasProps) {
  const { t } = useI18n();
  const { fitView, setCenter, zoomIn, zoomOut } = useReactFlow();

  const decoratedEdges = useMemo(() => {
    const isCream = theme === 'cream';
    return edges.map((edge) => ({
      ...edge,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 22,
        height: 22,
        color:
          edge.data?.recipe.type === 'extraction'
            ? isCream
              ? '#059669'
              : '#34d399'
            : edge.data?.recipe.type === 'cultivation'
              ? isCream
                ? '#0d9488'
                : '#2dd4bf'
              : mode === 'reverse'
                ? isCream
                  ? '#7c3aed'
                  : '#c084fc'
                : isCream
                  ? '#4f46e5'
                  : '#818cf8',
      },
    }));
  }, [edges, mode, theme]);

  const handleFitAll = useCallback(() => {
    if (nodes.length === 0) return;
    fitView({
      padding: 0.1,
      duration: 240,
      minZoom: 0.18,
      maxZoom: 1.05,
    });
  }, [nodes.length, fitView]);

  // FullHD で文字が読める倍率(>= 0.72)で終点/起点と直近分岐へフォーカス（👁ボタン用）
  const focusReadable = useCallback(() => {
    if (nodes.length === 0) return;

    if (nodes.length <= 10) {
      fitView({
        padding: 0.14,
        duration: 240,
        minZoom: READABLE_MIN_ZOOM,
        maxZoom: 1.0,
      });
      return;
    }

    const rootNode = nodes.find((n) => n.data.isRoot) ?? nodes[0];
    const h = getNodeHeight(rootNode.data);
    const centerX =
      direction === 'LR'
        ? rootNode.position.x + NODE_WIDTH + 160
        : rootNode.position.x + NODE_WIDTH / 2;
    const centerY =
      direction === 'LR'
        ? rootNode.position.y + h / 2
        : rootNode.position.y + h + 150;

    setCenter(centerX, centerY, { zoom: 0.78, duration: 240 });
  }, [nodes, direction, fitView, setCenter]);

  const handleFitAllRef = useRef(handleFitAll);
  handleFitAllRef.current = handleFitAll;

  // ツリーパネル呼出時（1024px閾値レイアウト判定直後）および対象アイテム・モード変更時に「全体表示」を実行。
  // ※ direction は依存配列に含めないため、ウィンドウリサイズで1024px閾値を跨いだ時は全体表示を自動実行しない。
  // ※ 定期自動同期や所持数・間引きON/OFFでもカメラを動かさない。
  useEffect(() => {
    if (!hasTargets) return;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        handleFitAllRef.current();
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, [viewKey, treeOpenSeq, hasTargets]);

  return (
    <div className="relative flex-1 h-full bg-slate-950 min-w-0 overflow-hidden">
      {/* 未選択時の中央赤字案内（スマホ時はタップでアイテム図鑑へ遷移） */}
      {!hasTargets && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-6">
          <button
            type="button"
            onClick={onOpenCompendium}
            className="pointer-events-auto max-w-sm w-full px-6 py-5 rounded-2xl border-2 shadow-xl text-center transition cursor-pointer empty-selection-notice hover:opacity-95"
          >
            <div className="text-base font-extrabold">
              {t.emptySelectNotice}
            </div>
            <div className="text-xs font-bold opacity-85 mt-1.5 lg:hidden">
              {t.tapToOpenCompendium}
            </div>
          </button>
        </div>
      )}

      {/* 大規模ツリーで上位制限がかかっている場合のみ控えめに表示 */}
      {hasTargets && isGraphTruncated && (
        <div className="pointer-events-none absolute top-3 left-3 z-20">
          <span className="px-2.5 py-1 rounded-lg bg-amber-950/90 border border-amber-500/45 text-xs font-bold text-amber-200 shadow-md">
            {t.truncatedBadge}
          </span>
        </div>
      )}

      <ReactFlow
        nodes={nodes}
        edges={decoratedEdges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        minZoom={0.18}
        maxZoom={1.8}
        nodesDraggable={true}
        nodesConnectable={false}
        elementsSelectable={true}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1.25}
          color={theme === 'cream' ? '#cec2aa' : '#334563'}
        />

        {/* ミニマップ（左下L字コントロールと干渉しないよう xl 以上でコンパクト表示） */}
        {hasTargets && (
          <MiniMap
            className="hidden xl:block"
            position="bottom-right"
            style={{ width: 156, height: 104 }}
            pannable
            zoomable
            nodeColor={(node) => {
              const data = node.data as ItemNodeData | undefined;
              if (data?.isFulfilled) return '#10b981';
              return getTierStyle(data?.item.tier ?? 1).accentHex;
            }}
            maskColor={
              theme === 'cream'
                ? 'rgba(243, 237, 224, 0.78)'
                : 'rgba(17, 25, 39, 0.72)'
            }
          />
        )}
      </ReactFlow>

      {/* 左下 L字型コントロール群: 縦棒(+ / - / □全体 / 👁可読) + 横棒(単ボタン切替 × 2 + 間引きチェック) */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-20 flex items-end gap-1.5 max-w-[calc(100%-24px)] xl:max-w-[calc(100%-192px)]">
        {/* L字の縦ライン: +, -, □(全体), 👁(可読) */}
        <div className="pointer-events-auto shrink-0 flex flex-col rounded-xl border border-slate-700/85 bg-slate-900/95 backdrop-blur-md shadow-lg overflow-hidden divide-y divide-slate-700/75">
          <button
            type="button"
            onClick={() => zoomIn({ duration: 180 })}
            title={t.zoomIn}
            aria-label={t.zoomIn}
            className="w-9 h-9 flex items-center justify-center text-slate-200 hover:bg-slate-800 hover:text-indigo-300 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => zoomOut({ duration: 180 })}
            title={t.zoomOut}
            aria-label={t.zoomOut}
            className="w-9 h-9 flex items-center justify-center text-slate-200 hover:bg-slate-800 hover:text-indigo-300 transition cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleFitAll}
            title={t.fitAll}
            aria-label={t.fitAll}
            className="w-9 h-9 flex items-center justify-center text-slate-200 hover:bg-slate-800 hover:text-indigo-300 transition cursor-pointer"
          >
            <Maximize className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={focusReadable}
            title={t.readableSize}
            aria-label={t.readableSize}
            className="w-9 h-9 flex items-center justify-center text-slate-200 hover:bg-slate-800 hover:text-emerald-300 transition cursor-pointer"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>

        {/* L字の横ライン（省スペース単ボタン設計）: 「逆引きへ/順引きへ」+「縦展開へ/横展開へ」+「間引き」 */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 min-w-0">
          {/* 順引き ⇔ 逆引き 単ボタン */}
          <button
            type="button"
            onClick={() => onChangeMode(mode === 'forward' ? 'reverse' : 'forward')}
            title={
              mode === 'forward'
                ? '現在: 順引き（クリックで逆引きへ切替）'
                : '現在: 逆引き（クリックで順引きへ切替）'
            }
            className={`inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl border shadow-lg text-xs font-bold transition cursor-pointer whitespace-nowrap backdrop-blur-md ${
              mode === 'forward'
                ? 'bg-slate-900/95 border-violet-400/60 text-violet-200 hover:bg-slate-800'
                : 'bg-slate-900/95 border-indigo-400/60 text-indigo-200 hover:bg-slate-800'
            }`}
          >
            {mode === 'forward' ? (
              <>
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span>{t.toReverse}</span>
              </>
            ) : (
              <>
                <GitBranch className="w-3.5 h-3.5 shrink-0" />
                <span>{t.toForward}</span>
              </>
            )}
          </button>

          {/* 横展開 ⇔ 縦展開 単ボタン */}
          <button
            type="button"
            onClick={() => onChangeDirection(direction === 'LR' ? 'TB' : 'LR')}
            title={direction === 'LR' ? t.toVertical : t.toHorizontal}
            className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl bg-slate-900/95 backdrop-blur-md border border-slate-700/85 hover:border-indigo-400/70 text-slate-200 text-xs font-bold shadow-lg transition cursor-pointer whitespace-nowrap"
          >
            {direction === 'LR' ? (
              <>
                <ArrowDownUp className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <span>{t.toVertical}</span>
              </>
            ) : (
              <>
                <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <span>{t.toHorizontal}</span>
              </>
            )}
          </button>

          {/* 間引き ON/OFF チェックボックス（ストレージ選択状態は保持したまま一時切替） */}
          <label
            className={`inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl backdrop-blur-md border shadow-lg text-xs font-bold transition cursor-pointer select-none whitespace-nowrap ${
              isPruningEnabled
                ? 'bg-emerald-950/85 border-emerald-500/60 text-emerald-100 hover:bg-emerald-900/80'
                : 'bg-slate-900/95 border-slate-700/85 text-slate-300 hover:border-slate-500'
            }`}
            title={t.pruneTitle}
          >
            <input
              type="checkbox"
              checked={isPruningEnabled}
              onChange={onTogglePruning}
              className="w-3.5 h-3.5 accent-emerald-500 rounded cursor-pointer"
            />
            <span>{t.prune}</span>
            {mode === 'forward' && isPruningEnabled && prunedNodeCount > 0 && (
              <span className="px-1 py-0 rounded bg-emerald-500/25 border border-emerald-400/45 text-[10px] font-extrabold text-emerald-200 tabular-nums">
                -{prunedNodeCount}
              </span>
            )}
            {mode === 'forward' && !isPruningEnabled && hasAnyOwned && (
              <span className="px-1 py-0 rounded bg-slate-800 border border-slate-600/60 text-[10px] font-bold text-slate-400">
                OFF
              </span>
            )}
          </label>
        </div>
      </div>
    </div>
  );
}

export function CraftTreeCanvas(props: CraftTreeCanvasProps) {
  return (
    <ReactFlowProvider>
      <CraftTreeInner {...props} />
    </ReactFlowProvider>
  );
}

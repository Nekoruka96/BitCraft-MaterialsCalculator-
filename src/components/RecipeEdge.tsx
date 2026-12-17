import { memo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';
import { useI18n } from '../i18n/I18nContext';
import type { EdgePoint, RecipeEdgeData } from '../types/gameData';
import { formatRecipeCondition } from '../utils/translations';

type RecipeFlowEdge = Edge<RecipeEdgeData, 'recipeEdge'>;

/** 直交ウェイポイント配列から角丸4pxのシャープなトーナメント罫線SVGパスを生成 */
function buildOrthogonalSvgPath(points: EdgePoint[], radius = 5): string {
  if (points.length < 2) return '';
  let d = `M ${points[0].x} ${points[0].y}`;

  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];

    const dx1 = curr.x - prev.x;
    const dy1 = curr.y - prev.y;
    const len1 = Math.hypot(dx1, dy1);

    const dx2 = next.x - curr.x;
    const dy2 = next.y - curr.y;
    const len2 = Math.hypot(dx2, dy2);

    const r = Math.min(radius, len1 / 2, len2 / 2);
    if (r < 1) {
      d += ` L ${curr.x} ${curr.y}`;
      continue;
    }

    const pBeforeX = curr.x - (dx1 / len1) * r;
    const pBeforeY = curr.y - (dy1 / len1) * r;
    const pAfterX = curr.x + (dx2 / len2) * r;
    const pAfterY = curr.y + (dy2 / len2) * r;

    d += ` L ${pBeforeX.toFixed(1)} ${pBeforeY.toFixed(1)} Q ${curr.x} ${curr.y} ${pAfterX.toFixed(1)} ${pAfterY.toFixed(1)}`;
  }

  const last = points[points.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

function RecipeEdgeComponent({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  markerEnd,
}: EdgeProps<RecipeFlowEdge>) {
  // 言語切替時にメモ化エッジを確実に再描画する
  useI18n();
  let edgePath: string;
  let labelX: number;
  let labelY: number;

  const hasValidWaypoints =
    data?.waypoints &&
    data.waypoints.length >= 2 &&
    Math.hypot(sourceX - data.waypoints[0].x, sourceY - data.waypoints[0].y) <= 160 &&
    Math.hypot(
      targetX - data.waypoints[data.waypoints.length - 1].x,
      targetY - data.waypoints[data.waypoints.length - 1].y,
    ) <= 160;

  if (hasValidWaypoints && data?.waypoints) {
    edgePath = buildOrthogonalSvgPath(data.waypoints, 5);
    if (data.labelPosition) {
      labelX = data.labelPosition.x;
      labelY = data.labelPosition.y;
    } else {
      const midIdx = Math.floor(data.waypoints.length / 2);
      labelX = data.waypoints[midIdx].x;
      labelY = data.waypoints[midIdx].y;
    }
  } else {
    [edgePath, labelX, labelY] = getSmoothStepPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      borderRadius: 5,
      offset: 26,
    });
  }

  if (!data) {
    return <BaseEdge id={id} path={edgePath} markerEnd={markerEnd} />;
  }

  const { recipe, mode, inputQuantity, outputQuantity, probability } = data;
  const { facilityText, conditionBadge } = formatRecipeCondition(recipe);

  const edgeColor =
    recipe.type === 'extraction'
      ? 'var(--edge-extract)'
      : recipe.type === 'cultivation'
        ? 'var(--edge-cultivate)'
        : mode === 'reverse'
          ? 'var(--edge-reverse)'
          : 'var(--edge-craft)';

  const pillBorderClass =
    recipe.type === 'extraction'
      ? 'border-emerald-500/75 text-emerald-100'
      : recipe.type === 'cultivation'
        ? 'border-teal-500/75 text-teal-100'
        : mode === 'reverse'
          ? 'border-violet-500/75 text-violet-100'
          : 'border-indigo-500/75 text-indigo-100';

  return (
    <>
      {/* 背面コントラスト用縁取り線（交差時に線が視認しやすいよう背景色で縁取る） */}
      <path
        d={edgePath}
        fill="none"
        stroke="var(--edge-halo)"
        strokeWidth={6.5}
        strokeLinecap="square"
        strokeLinejoin="miter"
        className="react-flow__edge-path pointer-events-none"
      />
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          stroke: edgeColor,
          strokeWidth: 3.2,
          strokeOpacity: 0.96,
        }}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            pointerEvents: 'all',
          }}
          className="nodrag nopan z-20"
        >
          <div
            className={`edge-pill flex flex-col items-center rounded-lg border-2 px-2.5 py-1 shadow-lg text-center leading-snug max-w-[210px] ${pillBorderClass}`}
          >
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold whitespace-nowrap">
              <span className="truncate max-w-[140px]">{facilityText}</span>
              <span className="edge-qty-badge px-1.5 py-0.2 rounded font-extrabold text-[11px] tabular-nums border">
                {mode === 'forward'
                  ? `×${inputQuantity}`
                  : `${inputQuantity}→${outputQuantity}`}
              </span>
            </div>
            {(conditionBadge || (probability !== undefined && probability < 1)) && (
              <div className="edge-cond-text text-[10px] font-bold whitespace-nowrap mt-0.5">
                {conditionBadge}
                {probability !== undefined && probability < 1
                  ? ` ${Math.round(probability * 100)}%`
                  : ''}
              </div>
            )}
          </div>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

export const RecipeEdge = memo(RecipeEdgeComponent);

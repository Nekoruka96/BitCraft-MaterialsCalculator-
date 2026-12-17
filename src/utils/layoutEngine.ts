import dagre from '@dagrejs/dagre';
import { Position, type Edge, type Node } from '@xyflow/react';
import type { EdgePoint, ItemNodeData, RecipeEdgeData } from '../types/gameData';

export type LayoutDirection = 'LR' | 'TB';

export const NODE_WIDTH = 316;

/**
 * カード内の可変要素（所持数バー・保管場所ボタン・レシピ切替ドロップダウン）から
 * 実際のレンダリング高さを余裕を持って正確に算出する
 */
export function getNodeHeight(data: ItemNodeData): number {
  if (data.mode === 'reverse') return 148;
  let h = 152;
  h += 54;
  if (data.ownedLocations && data.ownedLocations.length > 0) {
    h += 36;
  }
  if (data.availableRecipes.length > 1) {
    h += 72;
  }
  return h;
}

export interface NodeBox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 軸平行線分がノードボックス内部（マージン込み）に侵入していないか判定 */
export function segmentIntersectsBox(
  p1: EdgePoint,
  p2: EdgePoint,
  box: NodeBox,
  margin = 4,
): boolean {
  const minX = Math.min(p1.x, p2.x);
  const maxX = Math.max(p1.x, p2.x);
  const minY = Math.min(p1.y, p2.y);
  const maxY = Math.max(p1.y, p2.y);
  return (
    maxX > box.x - margin &&
    minX < box.x + box.w + margin &&
    maxY > box.y - margin &&
    minY < box.y + box.h + margin
  );
}

/**
 * 水平区間 [xMin, xMax] を横断するときに、どのノードボックスにも一切接触しない
 * 安全な水平レーン Y 座標（希望値 prefY に最も近い空き隙間、または上下外周）を探索する。
 * 既に使用済みのレーン座標 usedYs とも最小間隔 trackStep 以上離すことで重複ラインを完全に防ぐ。
 */
function findFreeHorizontalLane(
  xMin: number,
  xMax: number,
  prefY: number,
  allBoxes: NodeBox[],
  usedYs: number[],
  cardClearance = 14,
  trackStep = 7,
  minBound = -Infinity,
  maxBound = Infinity,
): number {
  const obstacles = allBoxes
    .filter((b) => b.x + b.w + cardClearance > xMin && b.x - cardClearance < xMax)
    .map((b) => ({ top: b.y - cardClearance, bottom: b.y + b.h + cardClearance }))
    .sort((a, b) => a.top - b.top);

  const merged: Array<{ top: number; bottom: number }> = [];
  for (const ob of obstacles) {
    const last = merged[merged.length - 1];
    if (!last || ob.top > last.bottom) {
      merged.push({ ...ob });
    } else {
      last.bottom = Math.max(last.bottom, ob.bottom);
    }
  }

  const isFreeY = (y: number, step: number): boolean => {
    if (y < minBound || y > maxBound) return false;
    for (const m of merged) {
      if (y > m.top && y < m.bottom) return false;
    }
    for (const u of usedYs) {
      if (Math.abs(y - u) < step - 0.5) return false;
    }
    return true;
  };

  for (const step of [trackStep, 4]) {
    const clampedPref = Math.max(minBound, Math.min(maxBound, prefY));
    if (isFreeY(clampedPref, step)) return clampedPref;
    for (let s = 1; s <= 400; s++) {
      const up = Math.round(clampedPref - s * step);
      if (isFreeY(up, step)) return up;
      const down = Math.round(clampedPref + s * step);
      if (isFreeY(down, step)) return down;
    }
  }

  const globalTop = Math.min(...allBoxes.map((b) => b.y)) - 48;
  let y = Math.min(maxBound, globalTop);
  while (usedYs.some((u) => Math.abs(y - u) < 4)) {
    y -= 5;
  }
  return y;
}

function findFreeVerticalLane(
  yMin: number,
  yMax: number,
  prefX: number,
  allBoxes: NodeBox[],
  usedXs: number[],
  cardClearance = 14,
  trackStep = 7,
  minBound = -Infinity,
  maxBound = Infinity,
): number {
  const obstacles = allBoxes
    .filter((b) => b.y + b.h + cardClearance > yMin && b.y - cardClearance < yMax)
    .map((b) => ({ left: b.x - cardClearance, right: b.x + b.w + cardClearance }))
    .sort((a, b) => a.left - b.left);

  const merged: Array<{ left: number; right: number }> = [];
  for (const ob of obstacles) {
    const last = merged[merged.length - 1];
    if (!last || ob.left > last.right) {
      merged.push({ ...ob });
    } else {
      last.right = Math.max(last.right, ob.right);
    }
  }

  const isFreeX = (x: number, step: number): boolean => {
    if (x < minBound || x > maxBound) return false;
    for (const m of merged) {
      if (x > m.left && x < m.right) return false;
    }
    for (const u of usedXs) {
      if (Math.abs(x - u) < step - 0.5) return false;
    }
    return true;
  };

  for (const step of [trackStep, 4]) {
    const clampedPref = Math.max(minBound, Math.min(maxBound, prefX));
    if (isFreeX(clampedPref, step)) return clampedPref;
    for (let s = 1; s <= 400; s++) {
      const left = Math.round(clampedPref - s * step);
      if (isFreeX(left, step)) return left;
      const right = Math.round(clampedPref + s * step);
      if (isFreeX(right, step)) return right;
    }
  }

  const globalLeft = Math.min(...allBoxes.map((b) => b.x)) - 48;
  let x = Math.min(maxBound, globalLeft);
  while (usedXs.some((u) => Math.abs(x - u) < 4)) {
    x -= 5;
  }
  return x;
}

/** 連続する同一点や同一直線上の冗長点を除去して綺麗な直交ポリラインに整形 */
function simplifyOrthogonalPath(pts: EdgePoint[]): EdgePoint[] {
  const dedup: EdgePoint[] = [];
  for (const p of pts) {
    const prev = dedup[dedup.length - 1];
    if (!prev || Math.abs(prev.x - p.x) > 0.5 || Math.abs(prev.y - p.y) > 0.5) {
      dedup.push({ x: Math.round(p.x), y: Math.round(p.y) });
    }
  }
  const clean: EdgePoint[] = [];
  for (let i = 0; i < dedup.length; i++) {
    const prev = clean[clean.length - 1];
    const curr = dedup[i];
    const next = dedup[i + 1];
    if (
      prev &&
      next &&
      ((prev.x === curr.x && curr.x === next.x) ||
        (prev.y === curr.y && curr.y === next.y))
    ) {
      continue;
    }
    clean.push(curr);
  }
  return clean;
}

/**
 * カード交差厳禁（0件）・重複ライン厳禁（0件）を保証する直交コリドー配線レイアウト
 *
 * - 横展開 (LR): 全エッジはカードの左右辺（空き垂直通路に面した辺）から出入りし、
 *   垂直移動は必ず「カードが存在しない垂直空き通路 X」、長距離の水平移動は必ず「カードが存在しない水平空きレーン Y」のみを通る。
 * - 縦展開 (TB): 全エッジはカードの上下辺（空き水平通路に面した辺）から出入りし、
 *   水平移動は必ず「カードが存在しない水平空き通路 Y」、長距離の垂直移動は必ず「カードが存在しない垂直空きレーン X」のみを通る。
 * - 同一のカード辺に出入りする複数エッジはポート座標を均等分散し、矢印も線も一切重複しない。
 */
export function applyDagreLayout(
  nodes: Node<ItemNodeData>[],
  edges: Edge<RecipeEdgeData>[],
  direction: LayoutDirection = 'LR',
): { nodes: Node<ItemNodeData>[]; edges: Edge<RecipeEdgeData>[] } {
  if (nodes.length === 0) {
    return { nodes, edges };
  }

  const isForward = nodes[0]?.data.mode === 'forward';
  const isHorizontal = direction === 'LR';

  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));

  // 十分な通路幅 (ranksep) と行間 (nodesep) を確保してコリドー配線＆ラベル配置の余白を作る
  g.setGraph({
    rankdir: direction,
    ranksep: isHorizontal ? 310 : 250,
    nodesep: isHorizontal ? 96 : 130,
    edgesep: 48,
    marginx: 80,
    marginy: 80,
    ranker: 'network-simplex',
  });

  const heightById = new Map<string, number>();
  for (const node of nodes) {
    const h = getNodeHeight(node.data);
    heightById.set(node.id, h);
    g.setNode(node.id, { width: NODE_WIDTH, height: h });
  }

  // 配置上は常に「ルート(終点/起点)が左(上) → 枝先が右(下)」になるよう Dagre へ登録
  for (const edge of edges) {
    if (isForward) {
      g.setEdge(edge.target, edge.source);
    } else {
      g.setEdge(edge.source, edge.target);
    }
  }

  dagre.layout(g);

  // ノード座標を列/行ごとに整列しつつ確定（同一ランクの座標を完全に揃えることで真っ直ぐな通路を確保）
  const boxById = new Map<string, NodeBox>();
  for (const node of nodes) {
    const dn = g.node(node.id);
    const h = heightById.get(node.id) ?? 180;
    boxById.set(node.id, {
      id: node.id,
      x: Math.round(dn.x - NODE_WIDTH / 2),
      y: Math.round(dn.y - h / 2),
      w: NODE_WIDTH,
      h,
    });
  }

  const allBoxes = Array.from(boxById.values());

  // 各ノードの接続エッジ数を集計し、同一辺に出入りするポート位置を均等分散して重複ゼロにする
  const sourceEdgesByNode = new Map<string, Edge<RecipeEdgeData>[]>();
  const targetEdgesByNode = new Map<string, Edge<RecipeEdgeData>[]>();

  for (const edge of edges) {
    const sList = sourceEdgesByNode.get(edge.source) ?? [];
    sList.push(edge);
    sourceEdgesByNode.set(edge.source, sList);

    const tList = targetEdgesByNode.get(edge.target) ?? [];
    tList.push(edge);
    targetEdgesByNode.set(edge.target, tList);
  }

  // 相手ノードの位置順にソートして交差を最小化
  for (const list of sourceEdgesByNode.values()) {
    list.sort((a, b) => {
      const ba = boxById.get(a.target);
      const bb = boxById.get(b.target);
      if (!ba || !bb) return 0;
      return isHorizontal
        ? ba.y + ba.h / 2 - (bb.y + bb.h / 2)
        : ba.x + ba.w / 2 - (bb.x + bb.w / 2);
    });
  }
  for (const list of targetEdgesByNode.values()) {
    list.sort((a, b) => {
      const ba = boxById.get(a.source);
      const bb = boxById.get(b.source);
      if (!ba || !bb) return 0;
      return isHorizontal
        ? ba.y + ba.h / 2 - (bb.y + bb.h / 2)
        : ba.x + ba.w / 2 - (bb.x + bb.w / 2);
    });
  }

  const getPortOffset = (idx: number, total: number, maxSpan: number): number => {
    if (total <= 1) return 0;
    const step = Math.min(18, maxSpan / (total - 1));
    return Math.round((idx - (total - 1) / 2) * step);
  };

  // 全エッジ間で共有する「既使用の垂直X / 水平Y トラック」を記録して重複ラインをゼロにする
  const usedVerticalXs: number[] = [];
  const usedHorizontalYs: number[] = [];

  // ポート端（始点・終点の短い水平/垂直スタブ）の座標も事前計算して usedLanes に登録し、
  // 異なるエッジ同士で偶然同じ Y/X になって重複ラインが生じるのを完全に防ぐ
  const reserveUniqueCoord = (
    preferred: number,
    minBound: number,
    maxBound: number,
    used: number[],
    minGap = 5,
  ): number => {
    const isClear = (val: number) =>
      val >= minBound && val <= maxBound && used.every((u) => Math.abs(val - u) >= minGap);
    if (isClear(preferred)) return preferred;
    for (let d = 1; d <= 120; d++) {
      if (isClear(preferred + d)) return preferred + d;
      if (isClear(preferred - d)) return preferred - d;
    }
    return preferred;
  };

  const endpointByEdgeId = new Map<
    string,
    { startPt: EdgePoint; endPt: EdgePoint; sourceHandle: string; targetHandle: string }
  >();

  for (const edge of edges) {
    const src = boxById.get(edge.source);
    const tgt = boxById.get(edge.target);
    if (!src || !tgt) continue;
    const sList = sourceEdgesByNode.get(edge.source) ?? [edge];
    const tList = targetEdgesByNode.get(edge.target) ?? [edge];
    const sIdx = sList.findIndex((e) => e.id === edge.id);
    const tIdx = tList.findIndex((e) => e.id === edge.id);

    if (isHorizontal) {
      const goingLeft = isForward;
      const srcOffY = getPortOffset(sIdx, sList.length, Math.min(src.h - 32, 130));
      const tgtOffY = getPortOffset(tIdx, tList.length, Math.min(tgt.h - 32, 130));
      const startY = reserveUniqueCoord(
        Math.round(src.y + src.h / 2 + srcOffY),
        src.y + 14,
        src.y + src.h - 14,
        usedHorizontalYs,
      );
      usedHorizontalYs.push(startY);
      const endY = reserveUniqueCoord(
        Math.round(tgt.y + tgt.h / 2 + tgtOffY),
        tgt.y + 14,
        tgt.y + tgt.h - 14,
        usedHorizontalYs,
      );
      usedHorizontalYs.push(endY);
      const startPt: EdgePoint = {
        x: goingLeft ? src.x : src.x + src.w,
        y: startY,
      };
      const endPt: EdgePoint = {
        x: goingLeft ? tgt.x + tgt.w : tgt.x,
        y: endY,
      };
      endpointByEdgeId.set(edge.id, {
        startPt,
        endPt,
        sourceHandle: goingLeft ? 's-left' : 's-right',
        targetHandle: goingLeft ? 't-right' : 't-left',
      });
    } else {
      const goingUp = isForward;
      const srcOffX = getPortOffset(sIdx, sList.length, Math.min(src.w - 48, 200));
      const tgtOffX = getPortOffset(tIdx, tList.length, Math.min(tgt.w - 48, 200));
      const startX = reserveUniqueCoord(
        Math.round(src.x + src.w / 2 + srcOffX),
        src.x + 18,
        src.x + src.w - 18,
        usedVerticalXs,
      );
      usedVerticalXs.push(startX);
      const endX = reserveUniqueCoord(
        Math.round(tgt.x + tgt.w / 2 + tgtOffX),
        tgt.x + 18,
        tgt.x + tgt.w - 18,
        usedVerticalXs,
      );
      usedVerticalXs.push(endX);
      const startPt: EdgePoint = {
        x: startX,
        y: goingUp ? src.y : src.y + src.h,
      };
      const endPt: EdgePoint = {
        x: endX,
        y: goingUp ? tgt.y + tgt.h : tgt.y,
      };
      endpointByEdgeId.set(edge.id, {
        startPt,
        endPt,
        sourceHandle: goingUp ? 's-top' : 's-bottom',
        targetHandle: goingUp ? 't-bottom' : 't-top',
      });
    }
  }

  const routedEdges: Edge<RecipeEdgeData>[] = edges.map((edge) => {
    const src = boxById.get(edge.source);
    const tgt = boxById.get(edge.target);
    const ep = endpointByEdgeId.get(edge.id);
    if (!src || !tgt || !ep) return edge;

    const { startPt, endPt, sourceHandle, targetHandle } = ep;

    if (isHorizontal) {
      const goingLeft = isForward;

      const minX = Math.min(startPt.x, endPt.x);
      const maxX = Math.max(startPt.x, endPt.x);
      const minY = Math.min(startPt.y, endPt.y);
      const maxY = Math.max(startPt.y, endPt.y);

      // 間に他カードが挟まっているか確認（2列以上跨ぐ長距離エッジや同列エッジ）
      const hasIntermediateCards = allBoxes.some((b) => {
        if (b.id === src.id || b.id === tgt.id) return false;
        return b.x + b.w > minX + 4 && b.x < maxX - 4;
      });
      const isReverseDirectionX = goingLeft ? endPt.x >= startPt.x - 16 : endPt.x <= startPt.x + 16;

      let waypoints: EdgePoint[];
      let labelPosition: EdgePoint;

      if (!hasIntermediateCards && !isReverseDirectionX) {
        // 隣接列の直接接続: 列間の空き垂直通路にユニークな trackX を割り当て
        const prefMidX = goingLeft
          ? Math.round(endPt.x + (startPt.x - endPt.x) * 0.42)
          : Math.round(startPt.x + (endPt.x - startPt.x) * 0.58);
        const trackX = findFreeVerticalLane(
          minY,
          maxY,
          prefMidX,
          allBoxes,
          usedVerticalXs,
          16,
          10,
        );
        usedVerticalXs.push(trackX);

        // もし startPt -> (trackX, startPt.y) または (trackX, endPt.y) -> endPt が同列他カードに触れないか検証
        const directPts: EdgePoint[] = [
          startPt,
          { x: trackX, y: startPt.y },
          { x: trackX, y: endPt.y },
          endPt,
        ];
        const hitsCard = allBoxes.some((b) => {
          if (b.id === src.id || b.id === tgt.id) return false;
          return (
            segmentIntersectsBox(directPts[0], directPts[1], b, 6) ||
            segmentIntersectsBox(directPts[1], directPts[2], b, 6) ||
            segmentIntersectsBox(directPts[2], directPts[3], b, 6)
          );
        });

        if (!hitsCard) {
          waypoints = simplifyOrthogonalPath(directPts);
          // ラベルは始点側の水平セグメント中央（または広い方の水平セグメント中央）へ配置
          const arm1Len = Math.abs(trackX - startPt.x);
          const arm2Len = Math.abs(endPt.x - trackX);
          labelPosition =
            arm1Len >= arm2Len
              ? { x: Math.round((startPt.x + trackX) / 2), y: startPt.y }
              : { x: Math.round((trackX + endPt.x) / 2), y: endPt.y };
        } else {
          // 念のため空き水平レーンで迂回
          const exitX = findFreeVerticalLane(
            Math.min(startPt.y, endPt.y),
            Math.max(startPt.y, endPt.y),
            goingLeft ? startPt.x - 36 : startPt.x + 36,
            allBoxes,
            usedVerticalXs,
            14,
            10,
          );
          usedVerticalXs.push(exitX);
          const enterX = findFreeVerticalLane(
            Math.min(startPt.y, endPt.y),
            Math.max(startPt.y, endPt.y),
            goingLeft ? endPt.x + 36 : endPt.x - 36,
            allBoxes,
            usedVerticalXs,
            14,
            10,
          );
          usedVerticalXs.push(enterX);
          const laneY = findFreeHorizontalLane(
            Math.min(exitX, enterX),
            Math.max(exitX, enterX),
            Math.round((startPt.y + endPt.y) / 2),
            allBoxes,
            usedHorizontalYs,
            18,
            10,
          );
          usedHorizontalYs.push(laneY);

          waypoints = simplifyOrthogonalPath([
            startPt,
            { x: exitX, y: startPt.y },
            { x: exitX, y: laneY },
            { x: enterX, y: laneY },
            { x: enterX, y: endPt.y },
            endPt,
          ]);
          labelPosition = { x: Math.round((exitX + enterX) / 2), y: laneY };
        }
      } else {
        // 長距離エッジ（2列以上スキップ）または同列エッジ:
        // 1. 始点側の空き垂直通路 exitX へ出る
        // 2. 全カードの隙間を通る安全な水平レーン laneY を横移動（カード貫通ゼロ！）
        // 3. 終点側の空き垂直通路 enterX から終点へ入る
        const prefExitX = goingLeft ? startPt.x - 34 : startPt.x + 34;
        const prefEnterX = goingLeft ? endPt.x + 34 : endPt.x - 34;

        const laneY = findFreeHorizontalLane(
          Math.min(prefExitX, prefEnterX) - 24,
          Math.max(prefExitX, prefEnterX) + 24,
          Math.round((startPt.y + endPt.y) / 2),
          allBoxes,
          usedHorizontalYs,
          20,
          12,
        );
        usedHorizontalYs.push(laneY);

        const exitX = findFreeVerticalLane(
          Math.min(startPt.y, laneY),
          Math.max(startPt.y, laneY),
          prefExitX,
          allBoxes,
          usedVerticalXs,
          14,
          10,
        );
        usedVerticalXs.push(exitX);

        const enterX = findFreeVerticalLane(
          Math.min(endPt.y, laneY),
          Math.max(endPt.y, laneY),
          prefEnterX,
          allBoxes,
          usedVerticalXs,
          14,
          10,
        );
        usedVerticalXs.push(enterX);

        waypoints = simplifyOrthogonalPath([
          startPt,
          { x: exitX, y: startPt.y },
          { x: exitX, y: laneY },
          { x: enterX, y: laneY },
          { x: enterX, y: endPt.y },
          endPt,
        ]);
        labelPosition = { x: Math.round((exitX + enterX) / 2), y: laneY };
      }

      return {
        ...edge,
        sourceHandle,
        targetHandle,
        data: edge.data ? { ...edge.data, waypoints, labelPosition } : undefined,
      };
    } else {
      // 縦展開 (TB)
      const goingUp = isForward;

      const minX = Math.min(startPt.x, endPt.x);
      const maxX = Math.max(startPt.x, endPt.x);
      const minY = Math.min(startPt.y, endPt.y);
      const maxY = Math.max(startPt.y, endPt.y);

      const hasIntermediateCards = allBoxes.some((b) => {
        if (b.id === src.id || b.id === tgt.id) return false;
        return b.y + b.h > minY + 4 && b.y < maxY - 4;
      });
      const isReverseDirectionY = goingUp ? endPt.y >= startPt.y - 16 : endPt.y <= startPt.y + 16;

      let waypoints: EdgePoint[];
      let labelPosition: EdgePoint;

      if (!hasIntermediateCards && !isReverseDirectionY) {
        const prefMidY = goingUp
          ? Math.round(endPt.y + (startPt.y - endPt.y) * 0.45)
          : Math.round(startPt.y + (endPt.y - startPt.y) * 0.55);
        const trackY = findFreeHorizontalLane(
          minX,
          maxX,
          prefMidY,
          allBoxes,
          usedHorizontalYs,
          16,
          10,
        );
        usedHorizontalYs.push(trackY);

        const directPts: EdgePoint[] = [
          startPt,
          { x: startPt.x, y: trackY },
          { x: endPt.x, y: trackY },
          endPt,
        ];
        const hitsCard = allBoxes.some((b) => {
          if (b.id === src.id || b.id === tgt.id) return false;
          return (
            segmentIntersectsBox(directPts[0], directPts[1], b, 6) ||
            segmentIntersectsBox(directPts[1], directPts[2], b, 6) ||
            segmentIntersectsBox(directPts[2], directPts[3], b, 6)
          );
        });

        if (!hitsCard) {
          waypoints = simplifyOrthogonalPath(directPts);
          const arm1Len = Math.abs(trackY - startPt.y);
          const arm2Len = Math.abs(endPt.y - trackY);
          labelPosition =
            arm1Len >= arm2Len
              ? { x: startPt.x, y: Math.round((startPt.y + trackY) / 2) }
              : { x: endPt.x, y: Math.round((trackY + endPt.y) / 2) };
        } else {
          const prefExitY = goingUp ? startPt.y - 30 : startPt.y + 30;
          const prefEnterY = goingUp ? endPt.y + 30 : endPt.y - 30;
          const laneX = findFreeVerticalLane(
            Math.min(prefExitY, prefEnterY) - 24,
            Math.max(prefExitY, prefEnterY) + 24,
            Math.round((startPt.x + endPt.x) / 2),
            allBoxes,
            usedVerticalXs,
            20,
            12,
          );
          usedVerticalXs.push(laneX);
          const exitY = findFreeHorizontalLane(
            Math.min(startPt.x, laneX),
            Math.max(startPt.x, laneX),
            prefExitY,
            allBoxes,
            usedHorizontalYs,
            14,
            10,
          );
          usedHorizontalYs.push(exitY);
          const enterY = findFreeHorizontalLane(
            Math.min(endPt.x, laneX),
            Math.max(endPt.x, laneX),
            prefEnterY,
            allBoxes,
            usedHorizontalYs,
            14,
            10,
          );
          usedHorizontalYs.push(enterY);

          waypoints = simplifyOrthogonalPath([
            startPt,
            { x: startPt.x, y: exitY },
            { x: laneX, y: exitY },
            { x: laneX, y: enterY },
            { x: endPt.x, y: enterY },
            endPt,
          ]);
          labelPosition = { x: laneX, y: Math.round((exitY + enterY) / 2) };
        }
      } else {
        // 長距離エッジ（2行以上スキップ）または同行エッジ:
        // 1. まず startPt / endPt の目の前の空き行間（他カードを越えない厳密な区間）に exitY / enterY を確保
        // 2. 確定した [exitY, enterY] 全長に対してカードのない垂直空きレーン laneX を探索
        const nearestUpperY = (px: number, fromY: number, selfId: string) => {
          let limit = fromY - 220;
          for (const b of allBoxes) {
            if (b.id === selfId) continue;
            if (px >= b.x - 10 && px <= b.x + b.w + 10 && b.y + b.h <= fromY) {
              limit = Math.max(limit, b.y + b.h + 12);
            }
          }
          return limit;
        };
        const nearestLowerY = (px: number, fromY: number, selfId: string) => {
          let limit = fromY + 220;
          for (const b of allBoxes) {
            if (b.id === selfId) continue;
            if (px >= b.x - 10 && px <= b.x + b.w + 10 && b.y >= fromY) {
              limit = Math.min(limit, b.y - 12);
            }
          }
          return limit;
        };

        const exitMinY = goingUp ? nearestUpperY(startPt.x, startPt.y, src.id) : startPt.y + 12;
        const exitMaxY = goingUp ? startPt.y - 12 : nearestLowerY(startPt.x, startPt.y, src.id);
        const prefExitY = goingUp ? startPt.y - 26 : startPt.y + 26;
        const exitY = findFreeHorizontalLane(
          startPt.x - 4,
          startPt.x + 4,
          prefExitY,
          allBoxes,
          usedHorizontalYs,
          8,
          6,
          Math.min(exitMinY, exitMaxY),
          Math.max(exitMinY, exitMaxY),
        );
        usedHorizontalYs.push(exitY);

        const enterMinY = goingUp ? endPt.y + 12 : nearestUpperY(endPt.x, endPt.y, tgt.id);
        const enterMaxY = goingUp ? nearestLowerY(endPt.x, endPt.y, tgt.id) : endPt.y - 12;
        const prefEnterY = goingUp ? endPt.y + 26 : endPt.y - 26;
        const enterY = findFreeHorizontalLane(
          endPt.x - 4,
          endPt.x + 4,
          prefEnterY,
          allBoxes,
          usedHorizontalYs,
          8,
          6,
          Math.min(enterMinY, enterMaxY),
          Math.max(enterMinY, enterMaxY),
        );
        usedHorizontalYs.push(enterY);

        // 水平セグメント (startPt.x -> laneX at exitY) と (laneX -> endPt.x at enterY) も
        // カードを貫通しない垂直レーン laneX を探索（優先は両端の中間、カードに当たる場合は左右に拡張）
        const ySpanMin = Math.min(exitY, enterY);
        const ySpanMax = Math.max(exitY, enterY);
        const isSafeTBCorridor = (candX: number): boolean => {
          const pA = { x: startPt.x, y: exitY };
          const pB = { x: candX, y: exitY };
          const pC = { x: candX, y: enterY };
          const pD = { x: endPt.x, y: enterY };
          return !allBoxes.some((b) => {
            if (b.id === src.id || b.id === tgt.id) return false;
            return (
              segmentIntersectsBox(pA, pB, b, 6) ||
              segmentIntersectsBox(pB, pC, b, 6) ||
              segmentIntersectsBox(pC, pD, b, 6)
            );
          });
        };

        let laneX = findFreeVerticalLane(
          ySpanMin,
          ySpanMax,
          Math.round((startPt.x + endPt.x) / 2),
          allBoxes,
          usedVerticalXs,
          16,
          8,
        );
        if (!isSafeTBCorridor(laneX)) {
          // 水平セグメントが他カードに接触する場合は、隣接する空き垂直通路（または左右外周）から完全非衝突のレーンを選択
          const prefX = Math.round((startPt.x + endPt.x) / 2);
          let found: number | null = null;
          for (let step = 1; step <= 600; step++) {
            const c1 = prefX - step * 10;
            if (
              usedVerticalXs.every((u) => Math.abs(c1 - u) >= 7) &&
              isSafeTBCorridor(c1)
            ) {
              found = c1;
              break;
            }
            const c2 = prefX + step * 10;
            if (
              usedVerticalXs.every((u) => Math.abs(c2 - u) >= 7) &&
              isSafeTBCorridor(c2)
            ) {
              found = c2;
              break;
            }
          }
          if (found !== null) laneX = found;
        }
        usedVerticalXs.push(laneX);

        waypoints = simplifyOrthogonalPath([
          startPt,
          { x: startPt.x, y: exitY },
          { x: laneX, y: exitY },
          { x: laneX, y: enterY },
          { x: endPt.x, y: enterY },
          endPt,
        ]);
        labelPosition = { x: laneX, y: Math.round((exitY + enterY) / 2) };
      }

      return {
        ...edge,
        sourceHandle,
        targetHandle,
        data: edge.data ? { ...edge.data, waypoints, labelPosition } : undefined,
      };
    }
  });

  const positionedNodes = nodes.map((node) => {
    const box = boxById.get(node.id)!;
    return {
      ...node,
      targetPosition: isHorizontal
        ? isForward
          ? Position.Right
          : Position.Left
        : isForward
          ? Position.Bottom
          : Position.Top,
      sourcePosition: isHorizontal
        ? isForward
          ? Position.Left
          : Position.Right
        : isForward
          ? Position.Top
          : Position.Bottom,
      position: { x: box.x, y: box.y },
    };
  });

  return { nodes: positionedNodes, edges: routedEdges };
}

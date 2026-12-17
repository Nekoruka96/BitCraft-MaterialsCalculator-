import type { Edge, Node } from '@xyflow/react';
import type {
  CraftRecipe,
  CraftTarget,
  GameItem,
  ItemNodeData,
  MaterialAcquisitionType,
  OwnedLocationEntry,
  RawMaterialSummaryItem,
  RecipeEdgeData,
} from '../types/gameData';
import { getFacilityJaName, getItemJaName, getSkillJaName } from './translations';

export interface GameDataIndex {
  itemsById: Map<string, GameItem>;
  /** itemId -> このアイテムを生成するレシピ一覧（順引き用） */
  recipesByOutput: Map<string, CraftRecipe[]>;
  /** itemId -> このアイテムを素材として消費するレシピ一覧（逆引き用） */
  recipesByInput: Map<string, CraftRecipe[]>;
}

export function buildGameDataIndex(
  items: GameItem[],
  recipes: CraftRecipe[],
): GameDataIndex {
  const itemsById = new Map<string, GameItem>();
  for (const item of items) {
    itemsById.set(item.id, item);
  }

  const recipesByOutput = new Map<string, CraftRecipe[]>();
  const recipesByInput = new Map<string, CraftRecipe[]>();

  for (const recipe of recipes) {
    for (const out of recipe.outputs) {
      const list = recipesByOutput.get(out.itemId) ?? [];
      if (!list.some((r) => r.id === recipe.id)) {
        list.push(recipe);
      }
      recipesByOutput.set(out.itemId, list);
    }
    for (const inp of recipe.inputs) {
      const list = recipesByInput.get(inp.itemId) ?? [];
      if (!list.some((r) => r.id === recipe.id)) {
        list.push(recipe);
      }
      recipesByInput.set(inp.itemId, list);
    }
  }

  return { itemsById, recipesByOutput, recipesByInput };
}

/** 必要生成数に対するクラフト回数を切り上げ計算（確率・複数生成対応） */
export function calculateCraftsNeeded(
  requiredQuantity: number,
  outputQuantity: number,
  probability = 1,
): number {
  if (requiredQuantity <= 0) return 0;
  const safeOutput = Math.max(1, outputQuantity);
  const safeProb = probability > 0 && probability <= 1 ? probability : 1;
  const effectivePerCraft = safeOutput * safeProb;
  return Math.max(1, Math.ceil(requiredQuantity / effectivePerCraft - 1e-9));
}

function buildRecipeLabels(
  recipes: CraftRecipe[],
  itemsById: Map<string, GameItem>,
): Record<string, string> {
  const labels: Record<string, string> = {};
  for (const recipe of recipes) {
    const facility = getFacilityJaName(recipe.facilityId, recipe.facilityEnName).text;
    const ingLabels = recipe.inputs
      .slice(0, 3)
      .map((inp) => {
        const ingItem = itemsById.get(inp.itemId);
        const ingName = ingItem ? getItemJaName(ingItem).text : inp.itemId;
        return `${ingName}×${inp.quantity}`;
      })
      .join(' + ');
    const more = recipe.inputs.length > 3 ? ` 他${recipe.inputs.length - 3}` : '';
    const isUnpack = (recipe.priority ?? 50) >= 90;
    const prefix = isUnpack ? '[梱包展開] ' : '';
    labels[recipe.id] = `${prefix}${ingLabels}${more} (${facility})`;
  }
  return labels;
}

export interface TargetWorkstationInfo {
  facilityName: string;
  skillLabel?: string;
  craftsNeeded: number;
  remainingQuantity: number;
  acquisitionType: MaterialAcquisitionType;
}

export interface ForwardTreeResult {
  nodes: Node<ItemNodeData>[];
  edges: Edge<RecipeEdgeData>[];
  rawMaterials: RawMaterialSummaryItem[];
  intermediateMaterials: RawMaterialSummaryItem[];
  targetWorkstations: Record<string, TargetWorkstationInfo>;
  totalNodeCount: number;
  prunedNodeCount: number;
  hasCycleDetected: boolean;
  isGraphTruncated: boolean;
}

export interface TreeBuildCallbacks {
  onSelectRecipe: (itemId: string, recipeId: string) => void;
  onChangeOwned: (itemId: string, quantity: number) => void;
  onFocusItem: (itemId: string) => void;
}

function getAcquisitionType(recipe: CraftRecipe): MaterialAcquisitionType {
  if (recipe.type === 'extraction') return 'gather';
  if (recipe.type === 'cultivation') return 'cultivate';
  return 'craft';
}

function formatRecipeSkillLabel(recipe: CraftRecipe): string | undefined {
  if (!recipe.skillId && !recipe.skillEnName) return undefined;
  const skillJa = getSkillJaName(recipe.skillId, recipe.skillEnName)?.text;
  if (!skillJa) return undefined;
  return recipe.skillLevel && recipe.skillLevel > 0
    ? `${skillJa}:Lv${recipe.skillLevel}`
    : skillJa;
}

/**
 * 複数ターゲット対応 順引きDAG（完成品群 → 中間素材 → 一次採取素材）を構築
 * - 複数ターゲット間で共通する中間素材・一次採取素材を自動合算し、所持数も二重控除せず正確に差し引く
 * - 所持数 >= 総必要数（充足）となったノードは緑表示で残しつつ、その下流分岐は自動間引き（消滅）
 * - 採取リソース（rawMaterials）と作業所加工が必要な中間素材（intermediateMaterials）を両方集計
 */
export function buildMultiForwardTree(
  rawTargets: CraftTarget[],
  index: GameDataIndex,
  selectedRecipes: Record<string, string>,
  ownedQuantities: Record<string, number>,
  callbacks: TreeBuildCallbacks,
  maxNodes = 160,
  ownedLocations: Record<string, OwnedLocationEntry[]> = {},
): ForwardTreeResult {
  // 有効なターゲットを重複統合（同一アイテムが複数あれば数量合算）
  const targetQtyMap = new Map<string, number>();
  for (const t of rawTargets) {
    if (!t.itemId || !index.itemsById.has(t.itemId)) continue;
    const safeQty = Math.max(1, Math.floor(t.quantity || 1));
    targetQtyMap.set(t.itemId, (targetQtyMap.get(t.itemId) ?? 0) + safeQty);
  }

  if (targetQtyMap.size === 0) {
    return {
      nodes: [],
      edges: [],
      rawMaterials: [],
      intermediateMaterials: [],
      targetWorkstations: {},
      totalNodeCount: 0,
      prunedNodeCount: 0,
      hasCycleDetected: false,
      isGraphTruncated: false,
    };
  }

  const targetItemIds = new Set(targetQtyMap.keys());
  const effectiveMaxNodes = Math.max(maxNodes, targetItemIds.size + 40);

  const activeRecipeByItem = new Map<string, CraftRecipe>();
  const adjacency = new Map<
    string,
    Array<{ childId: string; recipe: CraftRecipe; inputQty: number }>
  >();
  const inDegree = new Map<string, number>();
  const visited = new Set<string>();
  const cycleTruncatedItems = new Set<string>();
  let hasCycleDetected = false;
  let isGraphTruncated = false;

  const ensureNode = (itemId: string) => {
    if (!inDegree.has(itemId)) inDegree.set(itemId, 0);
    if (!adjacency.has(itemId)) adjacency.set(itemId, []);
  };

  // Phase 1: 3色DFSで全ターゲットから到達可能な非循環DAG構造を構築
  const explore = (itemId: string, pathStack: Set<string>) => {
    ensureNode(itemId);
    if (visited.has(itemId)) return;
    visited.add(itemId);

    if (!targetItemIds.has(itemId) && visited.size >= effectiveMaxNodes) {
      isGraphTruncated = true;
      return;
    }

    const candidates = index.recipesByOutput.get(itemId) ?? [];
    if (candidates.length === 0) return;

    const chosenId = selectedRecipes[itemId];
    const recipe = candidates.find((r) => r.id === chosenId) ?? candidates[0];
    if (!recipe || recipe.inputs.length === 0) return;

    activeRecipeByItem.set(itemId, recipe);
    pathStack.add(itemId);

    for (const ing of recipe.inputs) {
      if (!index.itemsById.has(ing.itemId)) continue;
      if (pathStack.has(ing.itemId)) {
        hasCycleDetected = true;
        cycleTruncatedItems.add(itemId);
        continue;
      }
      if (!visited.has(ing.itemId) && !targetItemIds.has(ing.itemId) && visited.size >= effectiveMaxNodes) {
        isGraphTruncated = true;
        continue;
      }
      ensureNode(ing.itemId);
      const children = adjacency.get(itemId)!;
      const existing = children.find((c) => c.childId === ing.itemId);
      if (existing) {
        existing.inputQty += ing.quantity;
      } else {
        children.push({ childId: ing.itemId, recipe, inputQty: ing.quantity });
        inDegree.set(ing.itemId, (inDegree.get(ing.itemId) ?? 0) + 1);
      }
      explore(ing.itemId, pathStack);
    }

    pathStack.delete(itemId);
  };

  for (const tid of targetItemIds) {
    explore(tid, new Set());
  }

  // Phase 2: Kahn法トポロジカルソートで親→子へ「所持数を差し引いた残り必要数」のみ伝播
  const queue: string[] = [];
  for (const [itemId, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(itemId);
  }

  const grossDemandMap = new Map<string, number>();
  const remainingDemandMap = new Map<string, number>();
  const craftsNeededMap = new Map<string, number>();
  const activeParentCount = new Map<string, number>();
  for (const [tid, qty] of targetQtyMap.entries()) {
    grossDemandMap.set(tid, qty);
  }

  const edgeFlowList: Array<{
    parentId: string;
    childId: string;
    recipe: CraftRecipe;
    totalInputQty: number;
    outputQty: number;
    probability: number;
    craftsNeeded: number;
  }> = [];

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    const gross = grossDemandMap.get(currentId) ?? 0;
    const owned = Math.max(0, Math.floor(ownedQuantities[currentId] ?? 0));
    const remaining = Math.max(0, gross - owned);
    remainingDemandMap.set(currentId, remaining);

    const recipe = activeRecipeByItem.get(currentId);
    const children = adjacency.get(currentId) ?? [];

    if (children.length > 0) {
      if (recipe && remaining > 0) {
        const outputSpec = recipe.outputs.find((o) => o.itemId === currentId);
        const outputQty = outputSpec?.quantity ?? 1;
        const probability = outputSpec?.probability ?? 1;
        const craftsNeeded = calculateCraftsNeeded(remaining, outputQty, probability);
        craftsNeededMap.set(currentId, craftsNeeded);

        for (const child of children) {
          const edgeInputTotal = craftsNeeded * child.inputQty;
          grossDemandMap.set(
            child.childId,
            (grossDemandMap.get(child.childId) ?? 0) + edgeInputTotal,
          );
          activeParentCount.set(
            child.childId,
            (activeParentCount.get(child.childId) ?? 0) + 1,
          );

          edgeFlowList.push({
            parentId: currentId,
            childId: child.childId,
            recipe,
            totalInputQty: edgeInputTotal,
            outputQty: craftsNeeded * outputQty,
            probability,
            craftsNeeded,
          });
        }
      }

      for (const child of children) {
        const nextDeg = (inDegree.get(child.childId) ?? 1) - 1;
        inDegree.set(child.childId, nextDeg);
        if (nextDeg === 0) {
          queue.push(child.childId);
        }
      }
    }
  }

  // Phase 3: grossDemand > 0 のノードのみ可視ツリーに残す（充足済みノードの下流で需要0になったノードは間引き消滅）
  const nodes: Node<ItemNodeData>[] = [];
  const rawMaterials: RawMaterialSummaryItem[] = [];
  const intermediateMaterials: RawMaterialSummaryItem[] = [];
  const targetWorkstations: Record<string, TargetWorkstationInfo> = {};
  let visibleCount = 0;

  for (const itemId of visited) {
    const grossQuantity = grossDemandMap.get(itemId) ?? 0;
    if (grossQuantity <= 0) continue;

    const item = index.itemsById.get(itemId);
    if (!item) continue;
    visibleCount++;

    const availableRecipes = index.recipesByOutput.get(itemId) ?? [];
    const activeRecipe = activeRecipeByItem.get(itemId);
    const children = adjacency.get(itemId) ?? [];
    const isRawMaterial = children.length === 0;
    const isTarget = targetItemIds.has(itemId);
    const ownedQuantity = Math.max(0, Math.floor(ownedQuantities[itemId] ?? 0));
    const requiredQuantity = remainingDemandMap.get(itemId) ?? 0;
    const isFulfilled = grossQuantity > 0 && requiredQuantity === 0;
    const hasPrunedChildren = isFulfilled && children.length > 0;
    const parentCount = activeParentCount.get(itemId) ?? 0;
    const isConverged = parentCount >= 2;

    if (isTarget && activeRecipe) {
      const facilityName = getFacilityJaName(
        activeRecipe.facilityId,
        activeRecipe.facilityEnName,
      ).text;
      targetWorkstations[itemId] = {
        facilityName,
        skillLabel: formatRecipeSkillLabel(activeRecipe),
        craftsNeeded: craftsNeededMap.get(itemId) ?? 0,
        remainingQuantity: requiredQuantity,
        acquisitionType: getAcquisitionType(activeRecipe),
      };
    }

    // 一次素材（採取リソース等）で、かつ残りの必要数が1以上あるものを集計
    if (isRawMaterial && requiredQuantity > 0) {
      rawMaterials.push({
        item,
        kind: 'raw',
        acquisitionType: 'gather',
        totalQuantity: requiredQuantity,
        grossQuantity,
        ownedQuantity,
        sources: Math.max(1, parentCount),
      });
    }

    // 中間素材（作業所で加工・採取・育成が必要で、所持数だけでは足りていないもの）を集計
    // ※ 最終ターゲット自身は「選択中のアイテム」欄に作業所付きで表示されるため、他ターゲットの素材を兼ねない限り重複除外
    const isPureTarget = isTarget && parentCount === 0;
    if (!isRawMaterial && activeRecipe && requiredQuantity > 0 && !isPureTarget) {
      const facilityName = getFacilityJaName(
        activeRecipe.facilityId,
        activeRecipe.facilityEnName,
      ).text;
      intermediateMaterials.push({
        item,
        kind: 'intermediate',
        acquisitionType: getAcquisitionType(activeRecipe),
        totalQuantity: requiredQuantity,
        grossQuantity,
        ownedQuantity,
        facilityName,
        skillLabel: formatRecipeSkillLabel(activeRecipe),
        craftsNeeded: craftsNeededMap.get(itemId) ?? requiredQuantity,
        sources: Math.max(1, parentCount),
      });
    }

    nodes.push({
      id: itemId,
      type: 'itemNode',
      position: { x: 0, y: 0 },
      data: {
        item,
        mode: 'forward',
        isRoot: isTarget,
        requiredQuantity,
        grossQuantity,
        ownedQuantity,
        ownedLocations: ownedLocations[itemId],
        isFulfilled,
        hasPrunedChildren,
        availableRecipes,
        recipeLabels:
          availableRecipes.length > 1
            ? buildRecipeLabels(availableRecipes, index.itemsById)
            : undefined,
        selectedRecipeId: activeRecipe?.id,
        isConverged,
        isCycleTruncated: cycleTruncatedItems.has(itemId),
        isRawMaterial,
        onSelectRecipe: callbacks.onSelectRecipe,
        onChangeOwned: callbacks.onChangeOwned,
        onFocusItem: callbacks.onFocusItem,
      },
    });
  }

  // 順引きエッジは「素材(childId) -> 生成物(parentId)」向きにし、矢印が最終完成品（終点）へ向かうようにする
  const edges: Edge<RecipeEdgeData>[] = edgeFlowList.map((ef) => ({
    id: `fwd_${ef.childId}__${ef.parentId}__${ef.recipe.id}`,
    source: ef.childId,
    target: ef.parentId,
    type: 'recipeEdge',
    animated: false,
    data: {
      recipe: ef.recipe,
      mode: 'forward',
      inputQuantity: ef.totalInputQty,
      outputQuantity: ef.outputQty,
      probability: ef.probability,
      craftsNeeded: ef.craftsNeeded,
    },
  }));

  const sortSummary = (a: RawMaterialSummaryItem, b: RawMaterialSummaryItem) => {
    if (b.totalQuantity !== a.totalQuantity) return b.totalQuantity - a.totalQuantity;
    const ta = a.item.tier > 0 ? a.item.tier : 99;
    const tb = b.item.tier > 0 ? b.item.tier : 99;
    if (ta !== tb) return ta - tb;
    return a.item.enName.localeCompare(b.item.enName);
  };
  rawMaterials.sort(sortSummary);
  intermediateMaterials.sort(sortSummary);

  return {
    nodes,
    edges,
    rawMaterials,
    intermediateMaterials,
    targetWorkstations,
    totalNodeCount: nodes.length,
    prunedNodeCount: Math.max(0, visited.size - visibleCount),
    hasCycleDetected,
    isGraphTruncated,
  };
}

/**
 * 単一ターゲット向けラッパー（後方互換用）
 */
export function buildForwardTree(
  rootItemId: string,
  targetQuantity: number,
  index: GameDataIndex,
  selectedRecipes: Record<string, string>,
  ownedQuantities: Record<string, number>,
  callbacks: TreeBuildCallbacks,
  maxNodes = 140,
  ownedLocations: Record<string, OwnedLocationEntry[]> = {},
): ForwardTreeResult {
  return buildMultiForwardTree(
    [{ itemId: rootItemId, quantity: targetQuantity }],
    index,
    selectedRecipes,
    ownedQuantities,
    callbacks,
    maxNodes,
    ownedLocations,
  );
}

export interface ReverseDerivedSummaryItem {
  item: GameItem;
  depth: number;
  consumedPerCraft: number;
  producedPerCraft: number;
}

export interface ReverseTreeResult {
  nodes: Node<ItemNodeData>[];
  edges: Edge<RecipeEdgeData>[];
  derivedItems: ReverseDerivedSummaryItem[];
  totalNodeCount: number;
  hasCycleDetected: boolean;
  isGraphTruncated: boolean;
}

/**
 * 逆引きDAG（素材 → 中間素材 → 最終完成品）を構築
 */
export function buildReverseTree(
  rootItemId: string,
  index: GameDataIndex,
  callbacks: TreeBuildCallbacks,
  maxDepth = 4,
  maxGraphNodes = 60,
  maxSummaryItems = 400,
): ReverseTreeResult {
  const rootItem = index.itemsById.get(rootItemId);
  if (!rootItem) {
    return {
      nodes: [],
      edges: [],
      derivedItems: [],
      totalNodeCount: 0,
      hasCycleDetected: false,
      isGraphTruncated: false,
    };
  }

  const graphNodeIds = new Set<string>([rootItemId]);
  const summaryVisited = new Set<string>([rootItemId]);
  const depthMap = new Map<string, number>([[rootItemId, 0]]);
  const ratioMap = new Map<
    string,
    { consumed: number; produced: number; probability: number }
  >();
  const incomingCount = new Map<string, number>();
  const edgesMap = new Map<string, Edge<RecipeEdgeData>>();
  let hasCycleDetected = false;
  let isGraphTruncated = false;

  const bfsQueue: Array<{ itemId: string; depth: number }> = [
    { itemId: rootItemId, depth: 0 },
  ];

  while (bfsQueue.length > 0) {
    const { itemId: currentId, depth } = bfsQueue.shift()!;
    if (depth >= maxDepth) continue;

    const recipes = index.recipesByInput.get(currentId) ?? [];

    for (const recipe of recipes) {
      const inputSpec = recipe.inputs.find((i) => i.itemId === currentId);
      const consumedQty = inputSpec?.quantity ?? 1;

      for (const out of recipe.outputs) {
        const targetId = out.itemId;
        if (!index.itemsById.has(targetId)) continue;
        if (targetId === currentId) {
          hasCycleDetected = true;
          continue;
        }

        const existingDepth = depthMap.get(targetId);
        if (existingDepth !== undefined && existingDepth <= depth) {
          hasCycleDetected = true;
          continue;
        }

        if (!summaryVisited.has(targetId)) {
          if (summaryVisited.size < maxSummaryItems) {
            summaryVisited.add(targetId);
            depthMap.set(targetId, depth + 1);
            ratioMap.set(targetId, {
              consumed: consumedQty,
              produced: out.quantity,
              probability: out.probability ?? 1,
            });
            bfsQueue.push({ itemId: targetId, depth: depth + 1 });
          } else {
            isGraphTruncated = true;
          }
        }

        if (graphNodeIds.has(currentId)) {
          if (!graphNodeIds.has(targetId)) {
            if (graphNodeIds.size < maxGraphNodes) {
              graphNodeIds.add(targetId);
            } else {
              isGraphTruncated = true;
              continue;
            }
          }

          if (graphNodeIds.has(targetId)) {
            const edgeKey = `rev_${currentId}__${targetId}__${recipe.id}`;
            if (!edgesMap.has(edgeKey)) {
              edgesMap.set(edgeKey, {
                id: edgeKey,
                source: currentId,
                target: targetId,
                type: 'recipeEdge',
                animated: false,
                data: {
                  recipe,
                  mode: 'reverse',
                  inputQuantity: consumedQty,
                  outputQuantity: out.quantity,
                  probability: out.probability ?? 1,
                },
              });
              incomingCount.set(targetId, (incomingCount.get(targetId) ?? 0) + 1);
            }
          }
        }
      }
    }
  }

  const nodes: Node<ItemNodeData>[] = [];
  for (const itemId of graphNodeIds) {
    const item = index.itemsById.get(itemId);
    if (!item) continue;
    const isRoot = itemId === rootItemId;
    const ratio = ratioMap.get(itemId);

    nodes.push({
      id: itemId,
      type: 'itemNode',
      position: { x: 0, y: 0 },
      data: {
        item,
        mode: 'reverse',
        isRoot,
        requiredQuantity: 1,
        grossQuantity: 1,
        ownedQuantity: 0,
        consumedPerCraft: ratio?.consumed,
        producedPerCraft: ratio?.produced,
        outputProbability: ratio?.probability,
        availableRecipes: [],
        isConverged: (incomingCount.get(itemId) ?? 0) >= 2,
        isRawMaterial: false,
        onSelectRecipe: callbacks.onSelectRecipe,
        onChangeOwned: callbacks.onChangeOwned,
        onFocusItem: callbacks.onFocusItem,
      },
    });
  }

  const derivedItems: ReverseDerivedSummaryItem[] = [];
  for (const itemId of summaryVisited) {
    if (itemId === rootItemId) continue;
    const item = index.itemsById.get(itemId);
    const ratio = ratioMap.get(itemId);
    if (!item || !ratio) continue;
    derivedItems.push({
      item,
      depth: depthMap.get(itemId) ?? 1,
      consumedPerCraft: ratio.consumed,
      producedPerCraft: ratio.produced,
    });
  }

  derivedItems.sort((a, b) => {
    if (a.depth !== b.depth) return a.depth - b.depth;
    const ta = a.item.tier > 0 ? a.item.tier : 99;
    const tb = b.item.tier > 0 ? b.item.tier : 99;
    if (ta !== tb) return ta - tb;
    return a.item.enName.localeCompare(b.item.enName);
  });

  return {
    nodes,
    edges: Array.from(edgesMap.values()),
    derivedItems,
    totalNodeCount: nodes.length,
    hasCycleDetected,
    isGraphTruncated,
  };
}

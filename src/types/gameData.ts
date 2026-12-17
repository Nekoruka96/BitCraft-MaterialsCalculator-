export type RecipeType = 'crafting' | 'extraction' | 'cultivation';
export type EntityKind = 'item' | 'cargo' | 'resource';

export interface GameItem {
  id: string;
  enName: string;
  tier: number;
  category?: string;
  entityKind?: EntityKind;
  rarity?: string;
  /** BitCraft icon_asset_name (例: GeneratedIcons/Items/PlankTreated) またはローカル/外部URL */
  iconAsset?: string;
  description?: string;
}

export interface RecipeIngredient {
  itemId: string;
  quantity: number;
}

export interface RecipeOutput {
  itemId: string;
  quantity: number;
  /** ドロップ・生成確率 (0 < p <= 1, 省略時は 1.0) */
  probability?: number;
}

export interface CraftRecipe {
  id: string;
  name?: string;
  type: RecipeType;
  facilityId: string;
  facilityEnName: string;
  skillId?: string;
  skillEnName?: string;
  skillLevel?: number;
  /** 必要ツール/アイテムティア (例: 1 => T1Item) */
  toolTier?: number;
  inputs: RecipeIngredient[];
  outputs: RecipeOutput[];
  craftTimeSeconds?: number;
  /** 優先度（小さいほどデフォルトレシピとして優先: 通常クラフト < 変換 < 採取 < Unpack/解体） */
  priority?: number;
}

export interface TranslationsMap {
  items: Record<string, string>;
  facilities: Record<string, string>;
  skills: Record<string, string>;
  categories?: Record<string, string>;
}

export type AppMode = 'forward' | 'reverse';

export interface CraftTarget {
  itemId: string;
  quantity: number;
}

export interface TargetPreset {
  id: string;
  name: string;
  targets: CraftTarget[];
  createdAt: number;
  updatedAt: number;
}

export type MaterialAcquisitionType = 'gather' | 'craft' | 'cultivate';

export interface RawMaterialSummaryItem {
  item: GameItem;
  /** 採取一次素材(raw)か、作業所での加工が必要な中間素材(intermediate)か */
  kind: 'raw' | 'intermediate';
  /** 入手手段区分（色分け・ラベル表示用） */
  acquisitionType: MaterialAcquisitionType;
  /** 所持数を差し引いた残りの必要数（0より大きいもののみ格納） */
  totalQuantity: number;
  /** 所持数差し引き前の総必要数 */
  grossQuantity: number;
  /** このアイテムに設定された所持数 */
  ownedQuantity: number;
  /** 加工・採取・育成に必要な作業所・施設名（日本語解決済み） */
  facilityName?: string;
  /** 必要スキル・レベル表記（例: 大工:Lv2） */
  skillLabel?: string;
  /** 必要クラフト回数（1回で複数生成・確率生成時の目安） */
  craftsNeeded?: number;
  sources: number;
}

export interface OwnedLocationEntry {
  sourceId: string;
  locationLabel: string;
  regionId?: number;
  quantity: number;
}

export interface ItemNodeData extends Record<string, unknown> {
  item: GameItem;
  mode: AppMode;
  isRoot: boolean;
  /** 順引き時の残り必要数（総必要数 - 所持数、下限0） */
  requiredQuantity: number;
  /** 順引き時の所持数差し引き前の総必要数 */
  grossQuantity: number;
  /** ユーザーが入力した（または同期された）所持数 */
  ownedQuantity: number;
  /** 同期された所持アイテムの保管場所内訳（どこに何個あるか） */
  ownedLocations?: OwnedLocationEntry[];
  /** 所持数により必要数が完全に満たされ、下流が間引かれているか */
  isFulfilled?: boolean;
  /** 充足により下流レシピの展開を省略したか */
  hasPrunedChildren?: boolean;
  /** 逆引き時の1クラフトあたり消費数 */
  consumedPerCraft?: number;
  /** 逆引き時の1クラフトあたり生成数 */
  producedPerCraft?: number;
  /** 逆引き時の生成確率 */
  outputProbability?: number;
  /** 順引き時: 対象アイテムを作成できるレシピ一覧（複数ある場合に切替可能） */
  availableRecipes: CraftRecipe[];
  /** レシピID -> ドロップダウン表示用ラベル（日本語/英語名解決済み） */
  recipeLabels?: Record<string, string>;
  /** 現在選択されているレシピID */
  selectedRecipeId?: string;
  /** 順引き時: 複数経路から合流しているか */
  isConverged?: boolean;
  /** 循環参照により展開を打ち切ったか */
  isCycleTruncated?: boolean;
  /** 最下層の一次素材（これ以上分解できない）か */
  isRawMaterial?: boolean;
  /** レシピ切替コールバック */
  onSelectRecipe: (itemId: string, recipeId: string) => void;
  /** 所持数変更コールバック */
  onChangeOwned: (itemId: string, quantity: number) => void;
  /** ノードを新ルートにするコールバック */
  onFocusItem: (itemId: string) => void;
}

export interface EdgePoint {
  x: number;
  y: number;
}

export interface RecipeEdgeData extends Record<string, unknown> {
  recipe: CraftRecipe;
  mode: AppMode;
  /** エッジ上の移動数量（順引き: 必要入力数 / 逆引き: 消費→生成） */
  inputQuantity: number;
  outputQuantity: number;
  probability?: number;
  craftsNeeded?: number;
  /** カードを絶対に回避し重複ラインを持たない直交折れ線ウェイポイント */
  waypoints?: EdgePoint[];
  /** エッジ条件ピルの安全な表示座標 */
  labelPosition?: EdgePoint;
}

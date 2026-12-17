import type { LocaleCode } from './languages';

export interface UiStrings {
  // Brand
  appTitle: string;
  appShort: string;
  pageTitle: string;
  resetHomeTitle: string;

  // Header
  back: string;
  forward: string;
  noPrevHistory: string;
  noNextHistory: string;
  materials: string;
  derived: string;
  tree: string;
  toggleSummaryTitle: string;
  toggleTreeTitle: string;
  playerUnlinked: string;
  playerLinkedSuffix: string; // e.g. "{name}と連携中" -> prefix/suffix
  claimLinked: string;
  settings: string;
  syncButtonTitle: string;
  manualSync: string;
  manualSyncNeedLink: string;
  manualSyncNow: string;
  lastSynced: string;
  languageSelect: string;
  lightMode: string;
  darkMode: string;
  switchToLight: string;
  switchToDark: string;
  themeToggleAria: string;
  kindsUnit: string;
  itemsUnit: string;
  countUnit: string;

  // Mobile nav
  compendium: string;

  // Compendium
  grid: string;
  card: string;
  allTiers: string;
  noTier: string;
  allCategories: string;
  searchCompendiumPlaceholder: string;
  multiSelectOn: string;
  multiSelect: string;
  multiSelectTitle: string;
  selectedCount: string;
  plusToAddHint: string;
  noMatchingItems: string;
  showMore: string;
  remaining: string;
  addToList: string;
  removeFromList: string;
  untranslatedShort: string;
  untranslated: string;

  // Summary Panel
  summaryHeaderForward: string;
  summaryHeaderReverse: string;
  presetSaveLoad: string;
  presetActivePrefix: string;
  presetNamePlaceholder: string;
  save: string;
  overwritePreset: string;
  presetSaved: string;
  presetOverwritten: string;
  noPresets: string;
  emptySelectNotice: string;
  tapToOpenCompendium: string;
  emptySummaryHint: string;
  reverseMultiNote: string;
  pruningActiveBanner: string;
  pruningOffBanner: string;
  copy: string;
  copied: string;
  showIntermediatesLabel: string;
  showIntermediatesTitle: string;
  gather: string;
  craft: string;
  gatherCraft: string;
  cultivate: string;
  ownedSearch: string;
  reset: string;
  ownedSearchPlaceholder: string;
  noResults: string;
  allFulfilled: string;
  noMaterials: string;
  noDerived: string;
  ownedPrefix: string;
  totalPrefix: string;
  nodes: string;
  totalGather: string;
  derivedKinds: string;
  targetQtyTitle: string;
  copyHeaderForward: string;
  copyHeaderReverse: string;
  copySectionRaw: string;
  copySectionMid: string;
  othersPrefix: string;

  // Tree Canvas
  truncatedBadge: string;
  zoomIn: string;
  zoomOut: string;
  fitAll: string;
  readableSize: string;
  toReverse: string;
  toForward: string;
  toVertical: string;
  toHorizontal: string;
  prune: string;
  pruneTitle: string;
  off: string;

  // Item Node
  endBadge: string;
  startBadge: string;
  pruningDownstream: string;
  cargo: string;
  resource: string;
  rawMaterial: string;
  converged: string;
  cycleStopped: string;
  fulfilled: string;
  neededLabel: string;
  remainingShort: string;
  startMaterial: string;
  markOwned: string;
  clearOwned: string;
  checkLocations: string;
  locationsUnit: string;
  show: string;
  close: string;
  locationBreakdown: string;
  recipeSwitch: string;
  optionsUnit: string;
  clickToFocus: string;

  // Settings / Sync Modal
  modalTitle: string;
  modalSubtitle: string;
  sec1Player: string;
  disconnect: string;
  linkedBadge: string;
  playerPlaceholder: string;
  search: string;
  playerMinChars: string;
  playerNotFound: string;
  searchError: string;
  online: string;
  sec2Storage: string;
  allOn: string;
  allOff: string;
  allOnShort: string;
  allOffShort: string;
  fetchingStorage: string;
  noStorageHint: string;
  slotsUnit: string;
  addClaimTitle: string;
  checkingClaims: string;
  addAffiliatedClaim: string;
  claimPlaceholder: string;
  claimSearch: string;
  claimMinChars: string;
  claimNotFound: string;
  added: string;
  add: string;
  removeClaimTitle: string;
  sec3AutoRefresh: string;
  refreshOff: string;
  refresh15: string;
  refresh30: string;
  refresh60: string;
  refresh180: string;
  sec4DefaultTheme: string;
  savedInBrowser: string;
  lightCream: string;
  lightCreamDesc: string;
  darkSlate: string;
  darkSlateDesc: string;
  sec5Presets: string;
  noPresetsModal: string;
  confirm: string;
  cancel: string;
  load: string;
  edit: string;
  rename: string;
  delete: string;
  addPresetItemPlaceholder: string;
  syncSummaryTotal: string;
  syncing: string;
  refreshNow: string;

  // Ko-fi & Legal
  kofiFooterLabel: string;
  kofiModalText: string;
  kofiModalButton: string;
  unofficialNotice: string;
  copyrightShort: string;
  licenseCredits: string;
  legalModalTitle: string;
  legalSec1Title: string;
  legalSec1Body: string;
  legalSec2Title: string;
  legalSec2Code: string;
  legalSec2Data: string;
  legalSec2Api: string;
  legalSec3Title: string;
  legalSec3Body: string;

  // Category groups (12)
  categories: Record<string, string>;
  // Storage groups (8)
  storageGroups: Record<string, string>;
}

const JA: UiStrings = {
  appTitle: 'Bitcraft素材計算機',
  appShort: 'BMC',
  pageTitle: 'Bitcraft素材計算機 — BitCraftMaterialsCalculator (BMC)',
  resetHomeTitle: '初期画面に戻る（選択をリセット）',

  back: '戻る',
  forward: '進む',
  noPrevHistory: '前の履歴はありません',
  noNextHistory: '次の履歴はありません',
  materials: '必要素材',
  derived: '派生品',
  tree: 'ツリー',
  toggleSummaryTitle: '必要素材パネルの表示/非表示を切り替え',
  toggleTreeTitle: 'クラフトツリーパネルの表示/非表示を切り替え',
  playerUnlinked: 'プレイヤー未連携',
  playerLinkedSuffix: '{name}と連携中',
  claimLinked: 'クレーム連携中',
  settings: '設定',
  syncButtonTitle: 'プレイヤー連携・アプリ設定を開く',
  manualSync: '手動同期',
  manualSyncNeedLink: 'プレイヤーを連携すると手動同期できます',
  manualSyncNow: '今すぐ在庫を手動同期',
  lastSynced: '最終同期',
  languageSelect: '表示言語を切り替え',
  lightMode: 'ライト',
  darkMode: 'ダーク',
  switchToLight: '目にやさしいクリーム色（ライト）テーマへ切替',
  switchToDark: 'グレー・濃青（ダーク）テーマへ切替',
  themeToggleAria: 'ライト・ダーク切り替え',
  kindsUnit: '種',
  itemsUnit: '品目',
  countUnit: '個',

  compendium: 'アイテム図鑑',

  grid: 'グリッド',
  card: 'カード',
  allTiers: 'すべてのティア',
  noTier: 'ティアなし (T-)',
  allCategories: 'すべての種類',
  searchCompendiumPlaceholder: '図鑑を検索（日本語・英語・種類）...',
  multiSelectOn: '複数選択モード: ON',
  multiSelect: '複数選択モード',
  multiSelectTitle: 'ONにするとクリックで作成リストへ複数追加・解除できます',
  selectedCount: '現在 {n}品目を選択中',
  plusToAddHint: '＋でリストに追加可',
  noMatchingItems: '条件に一致するアイテムがありません',
  showMore: 'さらに表示（残り {n} 件）',
  remaining: '残り',
  addToList: '現在の選択リストに追加（同時計算）',
  removeFromList: '選択リストから外す',
  untranslatedShort: '未訳',
  untranslated: '未翻訳',

  summaryHeaderForward: '選択中のアイテム・必要素材',
  summaryHeaderReverse: '選択中のアイテム・派生品',
  presetSaveLoad: 'プリセット保存・呼出',
  presetActivePrefix: 'プリセット: ',
  presetNamePlaceholder: 'プリセット名（例: 魚料理用 / T3道具一式）',
  save: '保存',
  overwritePreset: '現在の内容で「{name}」を上書き保存',
  presetSaved: '「{name}」を保存しました',
  presetOverwritten: '「{name}」を上書き保存しました',
  noPresets: '保存済みプリセットはありません。複数アイテムを選んで名前を付けて保存できます。',
  emptySelectNotice: 'アイテム図鑑から素材を選択してください',
  tapToOpenCompendium: 'タップしてアイテム図鑑を開く',
  emptySummaryHint: 'アイテム図鑑（または保存済みプリセット）から作成したいアイテムを選ぶと、ここに必要な採取・加工リストが表示されます。',
  reverseMultiNote: '逆引きは先頭アイテムを対象に表示中（順引きに戻すと全{n}品目の合算へ復帰）',
  pruningActiveBanner: '所持数により {n} ノード分の素材を自動間引き中',
  pruningOffBanner: '間引きOFF中（全必要素材を表示・倉庫選択は保持）',
  copy: 'コピー',
  copied: '完了',
  showIntermediatesLabel: '加工が必要な中間素材も表示',
  showIntermediatesTitle: '在庫だけでは不足しており、作業所での加工が必要な中間素材も一覧に表示します',
  gather: '採取',
  craft: '加工',
  gatherCraft: '採取加工',
  cultivate: '育成',
  ownedSearch: '所持・保管場所検索（{n}種）',
  reset: 'リセット',
  ownedSearchPlaceholder: 'アイテム名・チェスト名で検索...',
  noResults: '該当なし',
  allFulfilled: '所持数によりすべての必要素材が充足しています！',
  noMaterials: '該当する素材がありません',
  noDerived: '該当する派生アイテムがありません',
  ownedPrefix: '所持',
  totalPrefix: '計',
  nodes: 'ノード',
  totalGather: '総採取',
  derivedKinds: '派生種',
  targetQtyTitle: '作成目標数',
  copyHeaderForward: '【{items} の必要素材リスト】',
  copyHeaderReverse: '【{item} から派生する生成品一覧】',
  copySectionRaw: '■ 採取・一次素材',
  copySectionMid: '■ 中間素材（作業所加工）',
  othersPrefix: '他',

  truncatedBadge: '上位ノード表示中',
  zoomIn: '拡大 (+)',
  zoomOut: '縮小 (-)',
  fitAll: '全体表示',
  readableSize: '可読サイズ',
  toReverse: '逆引きへ',
  toForward: '順引きへ',
  toVertical: '縦展開へ',
  toHorizontal: '横展開へ',
  prune: '間引き',
  pruneTitle: '所持数による中間素材の間引きをON/OFF（倉庫チェック設定は保持）',
  off: 'OFF',

  endBadge: '終点',
  startBadge: '起点',
  pruningDownstream: '下流間引き中',
  cargo: 'カーゴ',
  resource: '採取資源',
  rawMaterial: '一次素材',
  converged: '合流',
  cycleStopped: '循環停止',
  fulfilled: '充足済',
  neededLabel: '必要',
  remainingShort: '残',
  startMaterial: '起点素材',
  markOwned: '所持済',
  clearOwned: '解除',
  checkLocations: '保管場所を確認（{n}箇所）',
  locationsUnit: '箇所',
  show: '表示',
  close: '閉じる',
  locationBreakdown: '保管場所の内訳（全{n}箇所）',
  recipeSwitch: 'レシピ切替 ({n}通り)',
  optionsUnit: '通り',
  clickToFocus: 'クリックでこのアイテムを選択',

  modalTitle: 'プレイヤー連携・アプリ設定',
  modalSubtitle: 'リアルタイム在庫連携・デフォルトテーマ設定・保存済みプリセットリストの管理',
  sec1Player: '1. 連携プレイヤー',
  disconnect: '連携解除',
  linkedBadge: '連携中',
  playerPlaceholder: 'ゲーム内プレイヤー名を入力（2文字以上）...',
  search: '検索',
  playerMinChars: 'プレイヤー名は2文字以上で入力してください',
  playerNotFound: '「{q}」に一致するプレイヤーが見つかりませんでした',
  searchError: '検索エラー',
  online: 'オンライン',
  sec2Storage: '2. 反映するストレージ（個別ON/OFF・即時反映）',
  allOn: 'すべてON',
  allOff: 'すべてOFF',
  allOnShort: '全ON',
  allOffShort: '全OFF',
  fetchingStorage: 'ストレージ一覧を取得しています...',
  noStorageHint: 'プレイヤーを選択（またはクレームを追加）して同期すると、利用中の手持ち・銀行・乗り物・ハウス・クレーム倉庫が表示されます。',
  slotsUnit: '枠',
  addClaimTitle: 'クレーム倉庫を追加',
  checkingClaims: '所属クレーム確認中...',
  addAffiliatedClaim: '所属クレームを追加',
  claimPlaceholder: '任意のクレーム名で検索して追加（2文字以上）...',
  claimSearch: 'クレーム検索',
  claimMinChars: 'クレーム名は2文字以上で入力してください',
  claimNotFound: '「{q}」に一致するクレームが見つかりませんでした',
  added: '追加済',
  add: '追加',
  removeClaimTitle: 'このクレームを同期対象から削除',
  sec3AutoRefresh: '3. 定期自動更新',
  refreshOff: 'OFF（手動更新のみ）',
  refresh15: '15秒ごとに自動更新',
  refresh30: '30秒ごとに自動更新（推奨）',
  refresh60: '60秒ごとに自動更新',
  refresh180: '3分ごとに自動更新',
  sec4DefaultTheme: '4. デフォルトテーマ（起動時の表示テーマ）',
  savedInBrowser: 'ブラウザに保存されます',
  lightCream: 'ライト（クリーム）',
  lightCreamDesc: '目にやさしい暖色系',
  darkSlate: 'ダーク（濃青グレー）',
  darkSlateDesc: '落ち着いた暗色系',
  sec5Presets: '5. 保存済みリスト管理（編集・名前変更・削除）',
  noPresetsModal: '保存されたプリセットリストはまだありません。必要素材パネルの「プリセット保存・呼出」から作成できます。',
  confirm: '決定',
  cancel: '取消',
  load: '呼出',
  edit: '編集',
  rename: '名前',
  delete: '削除',
  addPresetItemPlaceholder: 'アイテム名で検索してこのリストへ追加...',
  syncSummaryTotal: '{kinds} 種 / 合計 {qty} 個',
  syncing: '同期中...',
  refreshNow: '最新データを再取得',

  kofiFooterLabel: 'Ko-fiで支援',
  kofiModalText: 'BMCは全機能無料・広告なしです。お役に立ちましたら任意で応援いただけます。',
  kofiModalButton: 'Ko-fiでTipを送る',
  unofficialNotice: '非公式ファンメイドツール（Not affiliated with Clockwork Labs）',
  copyrightShort: 'ゲームデータ・アイコンの著作権は Clockwork Labs に帰属します（BitCraft Community License 準拠・非商用）',
  licenseCredits: 'ライセンス・権利表記',
  legalModalTitle: 'ライセンスおよび権利表記について',
  legalSec1Title: '1. 非公式ファンメイドツールであることの明記',
  legalSec1Body: '本アプリケーション「Bitcraft素材計算機 / BitCraftMaterialsCalculator (BMC)」は MMORPG「BitCraft Online」の非公式ファンメイドツールです。開発元である Clockwork Labs との公式な提携・承認関係はありません（Unofficial fan-made tool. Not affiliated with or endorsed by Clockwork Labs）。',
  legalSec2Title: '2. 著作権およびライセンス区分',
  legalSec2Code: 'プログラムコード（UI・計算ロジック等）：MIT License に基づいて公開・提供されます。',
  legalSec2Data: 'ゲーム内データ・アイテムアイコン・公式テキストおよび多言語ローカライズデータ：著作権はすべて Clockwork Labs に帰属し、BitCraft Community License（および EULA）の非商用・ファン活動ルールに準拠して利用しています。',
  legalSec2Api: 'コミュニティデータ・API クレジット：静的ゲームデータおよびスプライト・公式翻訳に BitCraftToolBox（BitCraft_GameData / Brico）、任意機能の在庫連携に Bitjita 公開 API を利用しています。',
  legalSec3Title: '3. 非商用（Non-commercial）の原則',
  legalSec3Body: '本ツールは BitCraft Community License に従い、全機能を完全無料・ペイウォールなし（非商用）で提供します。Ko-fi による任意のチップ（寄付）に見返りや限定機能はありません。',

  categories: {
    wood: '木材・加工材',
    mineral: '鉱石・金属・石材・ガラス',
    plant: '植物・種・採取・農業',
    alchemy: '錬金・学問・研究',
    food: '料理・魚・食材',
    textile: '繊維・革・布',
    tool: 'ツール・道具',
    equipment: '武器・防具・装飾',
    building: '建築・家具・権利書',
    cargo: '梱包・カーゴ・動物',
    resource: '採取リソース（フィールド資源）',
    other: '通貨・コスメ・その他',
  },
  storageGroups: {
    personal: '手持ち・ツールベルト・ウォレット',
    regional_bank: 'リージョン銀行（リージョン別）',
    town_stash: 'タウン個人倉庫 (Settlement Stash)',
    vehicle: '乗り物（馬・荷車・船など）',
    personal_cache: '個人キャッシュ・露店',
    recovery: '回収チェスト (Recovery Chest)',
    housing: '個人ハウス倉庫',
    claim: 'クレーム倉庫',
  },
};

const EN: UiStrings = {
  appTitle: 'BitCraftMaterialsCalculator',
  appShort: 'BMC',
  pageTitle: 'BitCraftMaterialsCalculator (BMC)',
  resetHomeTitle: 'Return to Home (Clear selection)',

  back: 'Back',
  forward: 'Forward',
  noPrevHistory: 'No previous history',
  noNextHistory: 'No next history',
  materials: 'Materials',
  derived: 'Uses',
  tree: 'Tree',
  toggleSummaryTitle: 'Toggle Materials panel',
  toggleTreeTitle: 'Toggle Craft Tree panel',
  playerUnlinked: 'Player unlinked',
  playerLinkedSuffix: '{name} linked',
  claimLinked: 'Claim linked',
  settings: 'Settings',
  syncButtonTitle: 'Open Player Sync & App Settings',
  manualSync: 'Sync now',
  manualSyncNeedLink: 'Link a player first to sync manually',
  manualSyncNow: 'Sync inventory now',
  lastSynced: 'Last synced',
  languageSelect: 'Switch language',
  lightMode: 'Light',
  darkMode: 'Dark',
  switchToLight: 'Switch to warm cream (Light) theme',
  switchToDark: 'Switch to slate-navy (Dark) theme',
  themeToggleAria: 'Toggle Light/Dark theme',
  kindsUnit: 'types',
  itemsUnit: 'items',
  countUnit: '',

  compendium: 'Compendium',

  grid: 'Grid',
  card: 'Card',
  allTiers: 'All Tiers',
  noTier: 'No Tier (T-)',
  allCategories: 'All Categories',
  searchCompendiumPlaceholder: 'Search items (name, ID, tag)...',
  multiSelectOn: 'Multi-select: ON',
  multiSelect: 'Multi-select',
  multiSelectTitle: 'When ON, click items to add/remove them from your craft list',
  selectedCount: '{n} selected',
  plusToAddHint: 'Click + to add',
  noMatchingItems: 'No matching items found',
  showMore: 'Show more ({n} left)',
  remaining: 'left',
  addToList: 'Add to craft list (batch calc)',
  removeFromList: 'Remove from craft list',
  untranslatedShort: 'Raw',
  untranslated: 'Untranslated',

  summaryHeaderForward: 'Selected Items & Materials',
  summaryHeaderReverse: 'Selected Items & Uses',
  presetSaveLoad: 'Presets (Save / Load)',
  presetActivePrefix: 'Preset: ',
  presetNamePlaceholder: 'Preset name (e.g. Fish Meals / T3 Tools)',
  save: 'Save',
  overwritePreset: 'Overwrite "{name}"',
  presetSaved: 'Saved "{name}"',
  presetOverwritten: 'Updated "{name}"',
  noPresets: 'No saved presets yet. Select multiple items and save them here.',
  emptySelectNotice: 'Please select an item from the Compendium',
  tapToOpenCompendium: 'Tap to open Compendium',
  emptySummaryHint: 'Select items from the Compendium (or load a saved preset) to view required gathering and crafting lists.',
  reverseMultiNote: 'Reverse mode shows the first item only (all {n} items kept for forward mode)',
  pruningActiveBanner: 'Auto-pruning {n} nodes using owned inventory',
  pruningOffBanner: 'Pruning OFF (showing full requirements; storage checkboxes kept)',
  copy: 'Copy',
  copied: 'Copied',
  showIntermediatesLabel: 'Show intermediate items to craft',
  showIntermediatesTitle: 'Also list intermediate materials that are short in stock and need crafting',
  gather: 'Gather',
  craft: 'Craft',
  gatherCraft: 'Extract',
  cultivate: 'Grow',
  ownedSearch: 'Owned & Locations ({n})',
  reset: 'Reset',
  ownedSearchPlaceholder: 'Search item or chest...',
  noResults: 'No matches',
  allFulfilled: 'All required materials are covered by your inventory!',
  noMaterials: 'No matching materials',
  noDerived: 'No matching derived items',
  ownedPrefix: 'Owned ',
  totalPrefix: 'Total ',
  nodes: 'Nodes',
  totalGather: 'To Gather',
  derivedKinds: 'Uses',
  targetQtyTitle: 'Target quantity',
  copyHeaderForward: '[{items} — Required Materials]',
  copyHeaderReverse: '[Items crafted from {item}]',
  copySectionRaw: '■ Raw / Gatherable',
  copySectionMid: '■ Intermediate (Craft)',
  othersPrefix: '+',

  truncatedBadge: 'Top nodes shown',
  zoomIn: 'Zoom in (+)',
  zoomOut: 'Zoom out (-)',
  fitAll: 'Fit all',
  readableSize: 'Readable size',
  toReverse: 'Reverse',
  toForward: 'Forward',
  toVertical: 'Vertical',
  toHorizontal: 'Horizontal',
  prune: 'Prune',
  pruneTitle: 'Toggle inventory pruning ON/OFF (keeps your storage selections)',
  off: 'OFF',

  endBadge: 'Target',
  startBadge: 'Source',
  pruningDownstream: 'Pruned',
  cargo: 'Cargo',
  resource: 'Resource',
  rawMaterial: 'Raw',
  converged: 'Merged',
  cycleStopped: 'Cycle',
  fulfilled: 'Ready',
  neededLabel: 'Need',
  remainingShort: 'Left',
  startMaterial: 'Source',
  markOwned: 'Have',
  clearOwned: 'Clear',
  checkLocations: 'Locations ({n})',
  locationsUnit: '',
  show: 'Show',
  close: 'Close',
  locationBreakdown: 'Storage Breakdown ({n})',
  recipeSwitch: 'Recipe ({n})',
  optionsUnit: '',
  clickToFocus: 'Click to select this item',

  modalTitle: 'Player Sync & Settings',
  modalSubtitle: 'Live inventory sync, default theme, and saved preset management',
  sec1Player: '1. Linked Player',
  disconnect: 'Disconnect',
  linkedBadge: 'Linked',
  playerPlaceholder: 'Enter in-game player name (2+ chars)...',
  search: 'Search',
  playerMinChars: 'Enter at least 2 characters',
  playerNotFound: 'No player found matching "{q}"',
  searchError: 'Search error',
  online: 'Online',
  sec2Storage: '2. Storage Sources (Individual ON/OFF)',
  allOn: 'All ON',
  allOff: 'All OFF',
  allOnShort: 'ON',
  allOffShort: 'OFF',
  fetchingStorage: 'Fetching storage sources...',
  noStorageHint: 'Select a player (or add a claim) and sync to see inventories, banks, vehicles, housing, and claim storages.',
  slotsUnit: 'slots',
  addClaimTitle: 'Add Claim Storage',
  checkingClaims: 'Checking claims...',
  addAffiliatedClaim: 'Add claim',
  claimPlaceholder: 'Search claim name (2+ chars)...',
  claimSearch: 'Search',
  claimMinChars: 'Enter at least 2 characters',
  claimNotFound: 'No claim found matching "{q}"',
  added: 'Added',
  add: 'Add',
  removeClaimTitle: 'Remove claim from sync',
  sec3AutoRefresh: '3. Auto Refresh',
  refreshOff: 'OFF (Manual only)',
  refresh15: 'Every 15 seconds',
  refresh30: 'Every 30 seconds (Recommended)',
  refresh60: 'Every 60 seconds',
  refresh180: 'Every 3 minutes',
  sec4DefaultTheme: '4. Default Theme (on startup)',
  savedInBrowser: 'Saved in browser',
  lightCream: 'Light (Cream)',
  lightCreamDesc: 'Easy-on-the-eyes warm tone',
  darkSlate: 'Dark (Slate Navy)',
  darkSlateDesc: 'Calm dark theme',
  sec5Presets: '5. Saved Presets (Edit / Rename / Delete)',
  noPresetsModal: 'No saved presets yet. Create one from the Presets drawer in the Materials panel.',
  confirm: 'OK',
  cancel: 'Cancel',
  load: 'Load',
  edit: 'Edit',
  rename: 'Rename',
  delete: 'Delete',
  addPresetItemPlaceholder: 'Search item to add to this list...',
  syncSummaryTotal: '{kinds} types / {qty} total',
  syncing: 'Syncing...',
  refreshNow: 'Refresh now',

  kofiFooterLabel: 'Support on Ko-fi',
  kofiModalText: 'BMC is completely free and ad-free. Optional tips are appreciated if you find it helpful.',
  kofiModalButton: 'Tip on Ko-fi',
  unofficialNotice: 'Unofficial fan-made tool (Not affiliated with Clockwork Labs)',
  copyrightShort: 'Game data & icons © Clockwork Labs (BitCraft Community License, Non-commercial)',
  licenseCredits: 'License & Credits',
  legalModalTitle: 'License & Credits',
  legalSec1Title: '1. Unofficial Fan-Made Tool',
  legalSec1Body: 'BitCraftMaterialsCalculator (BMC) is an unofficial fan-made tool for BitCraft Online. It is not affiliated with or endorsed by Clockwork Labs.',
  legalSec2Title: '2. Copyright & Licensing',
  legalSec2Code: 'Application code (UI & calculation logic): Licensed under the MIT License.',
  legalSec2Data: 'Game data, item icons, and official localization texts: Copyright © Clockwork Labs, used under the non-commercial terms of the BitCraft Community License (and EULA).',
  legalSec2Api: 'Community Data & APIs: Static game data, sprites, and official translations via BitCraftToolBox (BitCraft_GameData / Brico); optional live inventory sync via the Bitjita public API.',
  legalSec3Title: '3. Non-Commercial Principle',
  legalSec3Body: 'All features are provided completely free with no paywalls. Optional Ko-fi tips carry no exclusive features or rewards.',

  categories: {
    wood: 'Wood & Timber',
    mineral: 'Ore, Metal, Stone & Glass',
    plant: 'Plants, Seeds & Farming',
    alchemy: 'Alchemy, Scholar & Research',
    food: 'Food, Fish & Ingredients',
    textile: 'Fiber, Leather & Cloth',
    tool: 'Tools',
    equipment: 'Weapons, Armor & Gear',
    building: 'Building, Furniture & Deeds',
    cargo: 'Packages, Cargo & Animals',
    resource: 'Gatherable Resources',
    other: 'Currency, Cosmetics & Other',
  },
  storageGroups: {
    personal: 'Inventory, Toolbelt & Wallet',
    regional_bank: 'Regional Banks',
    town_stash: 'Settlement Stash',
    vehicle: 'Vehicles (Mounts, Carts, Ships)',
    personal_cache: 'Personal Cache & Stalls',
    recovery: 'Recovery Chest',
    housing: 'Personal Housing',
    claim: 'Claim Storage',
  },
};

function merge(base: UiStrings, over: Partial<UiStrings>): UiStrings {
  return {
    ...base,
    ...over,
    categories: { ...base.categories, ...(over.categories ?? {}) },
    storageGroups: { ...base.storageGroups, ...(over.storageGroups ?? {}) },
  };
}

const FR = merge(EN, {
  resetHomeTitle: "Retour à l'accueil (Réinitialiser)",
  back: 'Retour',
  forward: 'Avancer',
  materials: 'Matériaux',
  derived: 'Usages',
  tree: 'Arbre',
  playerUnlinked: 'Joueur non lié',
  playerLinkedSuffix: '{name} lié',
  claimLinked: 'Claim lié',
  settings: 'Paramètres',
  manualSync: 'Synchroniser',
  lightMode: 'Clair',
  darkMode: 'Sombre',
  compendium: 'Compendium',
  grid: 'Grille',
  card: 'Carte',
  allTiers: 'Tous les paliers',
  noTier: 'Sans palier (T-)',
  allCategories: 'Toutes catégories',
  searchCompendiumPlaceholder: 'Rechercher un objet...',
  multiSelectOn: 'Multi-sélection : ON',
  multiSelect: 'Multi-sélection',
  selectedCount: '{n} sélectionnés',
  plusToAddHint: '+ pour ajouter',
  noMatchingItems: 'Aucun objet trouvé',
  showMore: 'Afficher plus ({n} restants)',
  summaryHeaderForward: 'Objets sélectionnés & Matériaux',
  summaryHeaderReverse: 'Objets sélectionnés & Usages',
  presetSaveLoad: 'Préréglages (Sauver / Charger)',
  presetActivePrefix: 'Préréglage : ',
  presetNamePlaceholder: 'Nom du préréglage...',
  save: 'Sauver',
  emptySelectNotice: 'Veuillez sélectionner un objet dans le Compendium',
  tapToOpenCompendium: 'Appuyer pour ouvrir le Compendium',
  copy: 'Copier',
  copied: 'Copié',
  showIntermediatesLabel: 'Afficher les intermédiaires à fabriquer',
  gather: 'Récolte',
  craft: 'Fabriquer',
  gatherCraft: 'Extraire',
  cultivate: 'Cultiver',
  ownedSearch: 'Inventaire & Emplacements ({n})',
  reset: 'Réinit.',
  nodes: 'Nœuds',
  totalGather: 'À récolter',
  toReverse: 'Inverser',
  toForward: 'Direct',
  toVertical: 'Vertical',
  toHorizontal: 'Horizontal',
  prune: 'Filtrer',
  modalTitle: 'Synchro Joueur & Paramètres',
  sec1Player: '1. Joueur lié',
  disconnect: 'Délier',
  search: 'Chercher',
  sec2Storage: '2. Stockages (ON/OFF)',
  sec3AutoRefresh: '3. Actualisation auto',
  sec4DefaultTheme: '4. Thème par défaut',
  sec5Presets: '5. Préréglages enregistrés',
  lightCream: 'Clair (Crème)',
  darkSlate: 'Sombre (Ardoise)',
  load: 'Charger',
  edit: 'Modifier',
  rename: 'Renommer',
  delete: 'Supprimer',
  close: 'Fermer',
  refreshNow: 'Actualiser',
  kofiFooterLabel: 'Soutenir sur Ko-fi',
  kofiModalButton: 'Donner sur Ko-fi',
  licenseCredits: 'Licence & Crédits',
});

const DE = merge(EN, {
  resetHomeTitle: 'Zur Startseite (Auswahl leeren)',
  back: 'Zurück',
  forward: 'Vor',
  materials: 'Materialien',
  derived: 'Verwendung',
  tree: 'Baum',
  playerUnlinked: 'Nicht verknüpft',
  playerLinkedSuffix: '{name} verknüpft',
  claimLinked: 'Claim verknüpft',
  settings: 'Einstellungen',
  manualSync: 'Synchronisieren',
  lightMode: 'Hell',
  darkMode: 'Dunkel',
  compendium: 'Kompendium',
  grid: 'Raster',
  card: 'Liste',
  allTiers: 'Alle Stufen',
  noTier: 'Ohne Stufe (T-)',
  allCategories: 'Alle Kategorien',
  searchCompendiumPlaceholder: 'Gegenstand suchen...',
  multiSelectOn: 'Mehrfachauswahl: AN',
  multiSelect: 'Mehrfachauswahl',
  selectedCount: '{n} ausgewählt',
  plusToAddHint: '+ zum Hinzufügen',
  noMatchingItems: 'Keine Treffer',
  showMore: 'Mehr anzeigen ({n} übrig)',
  summaryHeaderForward: 'Auswahl & Materialien',
  summaryHeaderReverse: 'Auswahl & Verwendung',
  presetSaveLoad: 'Vorlagen (Speichern / Laden)',
  presetActivePrefix: 'Vorlage: ',
  presetNamePlaceholder: 'Vorlagenname...',
  save: 'Speichern',
  emptySelectNotice: 'Bitte wähle einen Gegenstand im Kompendium aus',
  tapToOpenCompendium: 'Tippen zum Öffnen des Kompendiums',
  copy: 'Kopieren',
  copied: 'Kopiert',
  showIntermediatesLabel: 'Zu fertigende Zwischenprodukte anzeigen',
  gather: 'Sammeln',
  craft: 'Herstellen',
  gatherCraft: 'Gewinnen',
  cultivate: 'Anbauen',
  ownedSearch: 'Besitz & Lagerorte ({n})',
  reset: 'Zurücksetzen',
  nodes: 'Knoten',
  totalGather: 'Sammeln',
  toReverse: 'Rückwärts',
  toForward: 'Vorwärts',
  toVertical: 'Vertikal',
  toHorizontal: 'Horizontal',
  prune: 'Abziehen',
  modalTitle: 'Spieler-Sync & Einstellungen',
  sec1Player: '1. Verknüpfter Spieler',
  disconnect: 'Trennen',
  search: 'Suchen',
  sec2Storage: '2. Lagerquellen (EIN/AUS)',
  sec3AutoRefresh: '3. Auto-Aktualisierung',
  sec4DefaultTheme: '4. Standard-Design',
  sec5Presets: '5. Gespeicherte Vorlagen',
  lightCream: 'Hell (Creme)',
  darkSlate: 'Dunkel (Schiefer)',
  load: 'Laden',
  edit: 'Bearbeiten',
  rename: 'Umbenennen',
  delete: 'Löschen',
  close: 'Schließen',
  refreshNow: 'Aktualisieren',
  kofiFooterLabel: 'Auf Ko-fi unterstützen',
  kofiModalButton: 'Ko-fi Trinkgeld',
  licenseCredits: 'Lizenz & Credits',
});

const PL = merge(EN, {
  back: 'Wstecz',
  forward: 'Dalej',
  materials: 'Materiały',
  derived: 'Zastosowania',
  tree: 'Drzewo',
  playerUnlinked: 'Niepołączony',
  playerLinkedSuffix: 'Połączono: {name}',
  claimLinked: 'Połączony claim',
  settings: 'Ustawienia',
  manualSync: 'Synchronizuj',
  lightMode: 'Jasny',
  darkMode: 'Ciemny',
  compendium: 'Kompendium',
  grid: 'Siatka',
  card: 'Lista',
  allTiers: 'Wszystkie poziomy',
  noTier: 'Bez poziomu (T-)',
  allCategories: 'Wszystkie kategorie',
  searchCompendiumPlaceholder: 'Szukaj przedmiotu...',
  multiSelectOn: 'Wielokrotny wybór: WŁ',
  multiSelect: 'Wielokrotny wybór',
  selectedCount: 'Wybrano: {n}',
  presetSaveLoad: 'Zestawy (Zapisz / Wczytaj)',
  save: 'Zapisz',
  emptySelectNotice: 'Wybierz przedmiot z Kompendium',
  tapToOpenCompendium: 'Dotknij, aby otworzyć Kompendium',
  copy: 'Kopiuj',
  copied: 'Skopiowano',
  showIntermediatesLabel: 'Pokaż półprodukty do wytworzenia',
  gather: 'Zbiór',
  craft: 'Wytwórz',
  gatherCraft: 'Wydobycie',
  cultivate: 'Uprawa',
  toReverse: 'Odwrotne',
  toForward: 'Proste',
  toVertical: 'Pionowo',
  toHorizontal: 'Poziomo',
  prune: 'Odejmij',
  modalTitle: 'Synchronizacja i Ustawienia',
  sec1Player: '1. Połączony gracz',
  sec2Storage: '2. Magazyny (WŁ/WYŁ)',
  sec3AutoRefresh: '3. Auto-odświeżanie',
  sec4DefaultTheme: '4. Domyślny motyw',
  sec5Presets: '5. Zapisane zestawy',
  load: 'Wczytaj',
  edit: 'Edytuj',
  rename: 'Nazwa',
  delete: 'Usuń',
  close: 'Zamknij',
  refreshNow: 'Odśwież teraz',
  kofiFooterLabel: 'Wesprzyj na Ko-fi',
  licenseCredits: 'Licencja i Autorzy',
});

const PT_BR = merge(EN, {
  back: 'Voltar',
  forward: 'Avançar',
  materials: 'Materiais',
  derived: 'Usos',
  tree: 'Árvore',
  playerUnlinked: 'Não vinculado',
  playerLinkedSuffix: '{name} vinculado',
  claimLinked: 'Claim vinculado',
  settings: 'Configurações',
  manualSync: 'Sincronizar',
  lightMode: 'Claro',
  darkMode: 'Escuro',
  compendium: 'Compêndio',
  grid: 'Grade',
  card: 'Lista',
  allTiers: 'Todos os níveis',
  noTier: 'Sem nível (T-)',
  allCategories: 'Todas as categorias',
  searchCompendiumPlaceholder: 'Buscar item...',
  multiSelectOn: 'Seleção múltipla: ON',
  multiSelect: 'Seleção múltipla',
  selectedCount: '{n} selecionados',
  presetSaveLoad: 'Predefinições (Salvar / Carregar)',
  save: 'Salvar',
  emptySelectNotice: 'Selecione um item no Compêndio',
  tapToOpenCompendium: 'Toque para abrir o Compêndio',
  copy: 'Copiar',
  copied: 'Copiado',
  showIntermediatesLabel: 'Mostrar intermediários para fabricar',
  gather: 'Coleta',
  craft: 'Fabricar',
  gatherCraft: 'Extrair',
  cultivate: 'Cultivar',
  toReverse: 'Reverso',
  toForward: 'Direto',
  toVertical: 'Vertical',
  toHorizontal: 'Horizontal',
  prune: 'Descontar',
  modalTitle: 'Sincronização e Configurações',
  sec1Player: '1. Jogador vinculado',
  sec2Storage: '2. Armazenamentos (ON/OFF)',
  sec3AutoRefresh: '3. Atualização automática',
  sec4DefaultTheme: '4. Tema padrão',
  sec5Presets: '5. Listas salvas',
  load: 'Carregar',
  edit: 'Editar',
  rename: 'Renomear',
  delete: 'Excluir',
  close: 'Fechar',
  refreshNow: 'Atualizar agora',
  kofiFooterLabel: 'Apoiar no Ko-fi',
  licenseCredits: 'Licença e Créditos',
});

const RU = merge(EN, {
  back: 'Назад',
  forward: 'Вперёд',
  materials: 'Материалы',
  derived: 'Применение',
  tree: 'Дерево',
  playerUnlinked: 'Игрок не привязан',
  playerLinkedSuffix: '{name} привязан',
  claimLinked: 'Клейм привязан',
  settings: 'Настройки',
  manualSync: 'Синхр.',
  lightMode: 'Светлая',
  darkMode: 'Тёмная',
  compendium: 'Справочник',
  grid: 'Сетка',
  card: 'Список',
  allTiers: 'Все уровни',
  noTier: 'Без уровня (T-)',
  allCategories: 'Все категории',
  searchCompendiumPlaceholder: 'Поиск предмета...',
  multiSelectOn: 'Мультивыбор: ВКЛ',
  multiSelect: 'Мультивыбор',
  selectedCount: 'Выбрано: {n}',
  presetSaveLoad: 'Пресеты (Сохр. / Загр.)',
  save: 'Сохр.',
  emptySelectNotice: 'Выберите предмет в Справочнике',
  tapToOpenCompendium: 'Нажмите, чтобы открыть Справочник',
  copy: 'Копировать',
  copied: 'Скопировано',
  showIntermediatesLabel: 'Показать промежуточные для крафта',
  gather: 'Сбор',
  craft: 'Крафт',
  gatherCraft: 'Добыча',
  cultivate: 'Выращ.',
  toReverse: 'Обратный',
  toForward: 'Прямой',
  toVertical: 'Вертик.',
  toHorizontal: 'Горизонт.',
  prune: 'Вычесть',
  modalTitle: 'Синхронизация и Настройки',
  sec1Player: '1. Игрок',
  sec2Storage: '2. Хранилища (ВКЛ/ВЫКЛ)',
  sec3AutoRefresh: '3. Автообновление',
  sec4DefaultTheme: '4. Тема по умолчанию',
  sec5Presets: '5. Сохранённые списки',
  load: 'Загр.',
  edit: 'Изм.',
  rename: 'Имя',
  delete: 'Удалить',
  close: 'Закрыть',
  refreshNow: 'Обновить',
  kofiFooterLabel: 'Поддержать на Ko-fi',
  licenseCredits: 'Лицензия',
});

const ZH_HANS = merge(EN, {
  resetHomeTitle: '返回首页（清空选择）',
  back: '返回',
  forward: '前进',
  materials: '所需材料',
  derived: '衍生用途',
  tree: '配方树',
  playerUnlinked: '未关联玩家',
  playerLinkedSuffix: '已关联 {name}',
  claimLinked: '已关联领地',
  settings: '设置',
  manualSync: '手动同步',
  lightMode: '浅色',
  darkMode: '深色',
  compendium: '物品图鉴',
  grid: '网格',
  card: '列表',
  allTiers: '全部阶位',
  noTier: '无阶位 (T-)',
  allCategories: '全部分类',
  searchCompendiumPlaceholder: '搜索物品（名称、英文、ID）...',
  multiSelectOn: '多选模式: 开',
  multiSelect: '多选模式',
  selectedCount: '已选 {n} 项',
  plusToAddHint: '点 ＋ 添加到列表',
  noMatchingItems: '未找到匹配物品',
  showMore: '显示更多（剩余 {n} 项）',
  summaryHeaderForward: '已选物品与所需材料',
  summaryHeaderReverse: '已选物品与衍生用途',
  presetSaveLoad: '预设列表（保存 / 读取）',
  presetActivePrefix: '预设: ',
  presetNamePlaceholder: '预设名称（如：鱼料理 / T3工具）',
  save: '保存',
  emptySelectNotice: '请从物品图鉴中选择素材',
  tapToOpenCompendium: '点击打开物品图鉴',
  copy: '复制',
  copied: '已复制',
  showIntermediatesLabel: '同时显示需要加工的中间材料',
  gather: '采集',
  craft: '加工',
  gatherCraft: '采掘',
  cultivate: '种植',
  ownedSearch: '库存与位置（{n}种）',
  reset: '重置',
  nodes: '节点',
  totalGather: '总采集',
  toReverse: '反查用途',
  toForward: '正查配方',
  toVertical: '纵向展开',
  toHorizontal: '横向展开',
  prune: '扣除库存',
  modalTitle: '玩家联动与应用设置',
  sec1Player: '1. 关联玩家',
  disconnect: '解除关联',
  search: '搜索',
  sec2Storage: '2. 仓库来源（单独开关）',
  sec3AutoRefresh: '3. 自动刷新',
  sec4DefaultTheme: '4. 默认主题',
  sec5Presets: '5. 已保存列表管理',
  lightCream: '浅色（米白）',
  darkSlate: '深色（藏青）',
  load: '读取',
  edit: '编辑',
  rename: '重命名',
  delete: '删除',
  close: '关闭',
  refreshNow: '立即刷新',
  kofiFooterLabel: 'Ko-fi 支持',
  kofiModalButton: '前往 Ko-fi 打赏',
  licenseCredits: '许可与版权',
});

const ES = merge(EN, {
  back: 'Atrás',
  forward: 'Adelante',
  materials: 'Materiales',
  derived: 'Usos',
  tree: 'Árbol',
  playerUnlinked: 'Sin vincular',
  playerLinkedSuffix: '{name} vinculado',
  claimLinked: 'Claim vinculado',
  settings: 'Ajustes',
  manualSync: 'Sincronizar',
  lightMode: 'Claro',
  darkMode: 'Oscuro',
  compendium: 'Compendio',
  grid: 'Cuadrícula',
  card: 'Lista',
  allTiers: 'Todos los niveles',
  noTier: 'Sin nivel (T-)',
  allCategories: 'Todas las categorías',
  searchCompendiumPlaceholder: 'Buscar objeto...',
  multiSelectOn: 'Selección múltiple: ON',
  multiSelect: 'Selección múltiple',
  selectedCount: '{n} seleccionados',
  presetSaveLoad: 'Preajustes (Guardar / Cargar)',
  save: 'Guardar',
  emptySelectNotice: 'Selecciona un objeto del Compendio',
  tapToOpenCompendium: 'Toca para abrir el Compendio',
  copy: 'Copiar',
  copied: 'Copiado',
  showIntermediatesLabel: 'Mostrar intermedios por fabricar',
  gather: 'Recolección',
  craft: 'Fabricar',
  gatherCraft: 'Extraer',
  cultivate: 'Cultivar',
  toReverse: 'Inverso',
  toForward: 'Directo',
  toVertical: 'Vertical',
  toHorizontal: 'Horizontal',
  prune: 'Descontar',
  modalTitle: 'Sincronización y Ajustes',
  sec1Player: '1. Jugador vinculado',
  sec2Storage: '2. Almacenes (ON/OFF)',
  sec3AutoRefresh: '3. Actualización automática',
  sec4DefaultTheme: '4. Tema predeterminado',
  sec5Presets: '5. Listas guardadas',
  load: 'Cargar',
  edit: 'Editar',
  rename: 'Renombrar',
  delete: 'Eliminar',
  close: 'Cerrar',
  refreshNow: 'Actualizar ahora',
  kofiFooterLabel: 'Apoyar en Ko-fi',
  licenseCredits: 'Licencia y Créditos',
});

const ZH_HANT = merge(EN, {
  resetHomeTitle: '返回首頁（清空選擇）',
  back: '返回',
  forward: '前進',
  materials: '所需材料',
  derived: '衍生用途',
  tree: '配方樹',
  playerUnlinked: '未連動玩家',
  playerLinkedSuffix: '已連動 {name}',
  claimLinked: '已連動領地',
  settings: '設定',
  manualSync: '手動同步',
  lightMode: '淺色',
  darkMode: '深色',
  compendium: '物品圖鑑',
  grid: '格狀',
  card: '清單',
  allTiers: '全部階位',
  noTier: '無階位 (T-)',
  allCategories: '全部分類',
  searchCompendiumPlaceholder: '搜尋物品（名稱、英文、ID）...',
  multiSelectOn: '多選模式: 開',
  multiSelect: '多選模式',
  selectedCount: '已選 {n} 項',
  plusToAddHint: '點 ＋ 加入清單',
  noMatchingItems: '找不到符合的物品',
  showMore: '顯示更多（剩餘 {n} 項）',
  summaryHeaderForward: '已選物品與所需材料',
  summaryHeaderReverse: '已選物品與衍生用途',
  presetSaveLoad: '預設清單（儲存 / 讀取）',
  presetActivePrefix: '預設: ',
  presetNamePlaceholder: '預設名稱（如：魚料理 / T3工具）',
  save: '儲存',
  emptySelectNotice: '請從物品圖鑑中選擇素材',
  tapToOpenCompendium: '點擊開啟物品圖鑑',
  copy: '複製',
  copied: '已複製',
  showIntermediatesLabel: '同時顯示需要加工的中間材料',
  gather: '採集',
  craft: '加工',
  gatherCraft: '採掘',
  cultivate: '種植',
  ownedSearch: '庫存與位置（{n}種）',
  reset: '重設',
  nodes: '節點',
  totalGather: '總採集',
  toReverse: '反查用途',
  toForward: '正查配方',
  toVertical: '縱向展開',
  toHorizontal: '橫向展開',
  prune: '扣除庫存',
  modalTitle: '玩家連動與應用設定',
  sec1Player: '1. 連動玩家',
  disconnect: '解除連動',
  search: '搜尋',
  sec2Storage: '2. 倉庫來源（單獨開關）',
  sec3AutoRefresh: '3. 自動重新整理',
  sec4DefaultTheme: '4. 預設主題',
  sec5Presets: '5. 已儲存清單管理',
  lightCream: '淺色（米白）',
  darkSlate: '深色（藏青）',
  load: '讀取',
  edit: '編輯',
  rename: '重新命名',
  delete: '刪除',
  close: '關閉',
  refreshNow: '立即更新',
  kofiFooterLabel: 'Ko-fi 贊助',
  kofiModalButton: '前往 Ko-fi 贊助',
  licenseCredits: '授權與版權',
});

export const UI_STRINGS: Record<LocaleCode, UiStrings> = {
  ja: JA,
  en: EN,
  fr: FR,
  de: DE,
  pl: PL,
  'pt-BR': PT_BR,
  ru: RU,
  'zh-Hans': ZH_HANS,
  es: ES,
  'zh-Hant': ZH_HANT,
};

export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) =>
    k in vars ? String(vars[k]) : `{${k}}`,
  );
}

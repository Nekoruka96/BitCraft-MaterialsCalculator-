import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Leaf, Network } from 'lucide-react';
import rawItems from './data/items.json';
import rawRecipes from './data/recipes.json';
import { I18nContext } from './i18n/I18nContext';
import { getLocaleMeta, isLocaleCode, type LocaleCode } from './i18n/languages';
import { UI_STRINGS } from './i18n/ui';
import type {
  AppMode,
  CraftRecipe,
  CraftTarget,
  GameItem,
  TargetPreset,
} from './types/gameData';
import {
  DEFAULT_SYNC_CONFIG,
  aggregateEnabledSources,
  fetchSyncSnapshot,
  type SyncConfig,
  type SyncSnapshot,
} from './utils/bitjitaSync';
import {
  buildGameDataIndex,
  buildMultiForwardTree,
  buildReverseTree,
} from './utils/treeBuilder';
import { applyDagreLayout, type LayoutDirection } from './utils/layoutEngine';
import { loadLocaleDictionary, setActiveLocaleImmediate } from './utils/translations';
import { CompendiumPanel } from './components/CompendiumPanel';
import { CraftTreeCanvas } from './components/CraftTreeCanvas';
import { Header } from './components/Header';
import { LegalFooter } from './components/LegalFooter';
import { PlayerSyncModal } from './components/PlayerSyncModal';
import { SummaryPanel } from './components/SummaryPanel';

const OWNED_STORAGE_KEY = 'sozaiviewcalc_owned_v1';
const SYNC_CONFIG_STORAGE_KEY = 'sozaiviewcalc_sync_config_v2';
const DEFAULT_THEME_STORAGE_KEY = 'sozaiviewcalc_default_theme_v1';
const PRUNING_STORAGE_KEY = 'sozaiviewcalc_pruning_enabled_v1';
const SHOW_INTERMEDIATES_STORAGE_KEY = 'sozaiviewcalc_show_intermediates_v1';
const PRESETS_STORAGE_KEY = 'sozaiviewcalc_presets_v1';
const LOCALE_STORAGE_KEY = 'bmc_locale_v1';

type AppTheme = 'dark' | 'cream';
type MobilePane = 'compendium' | 'summary' | 'tree';

function loadLocale(): LocaleCode {
  try {
    const raw = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (raw && isLocaleCode(raw)) return raw;
  } catch {
    // ignore
  }
  return 'ja';
}

function loadDefaultTheme(): AppTheme {
  try {
    const raw = localStorage.getItem(DEFAULT_THEME_STORAGE_KEY);
    if (raw === 'cream' || raw === 'dark') return raw;
  } catch {
    // ignore
  }
  return 'cream';
}

function loadBoolStorage(key: string, fallback: boolean): boolean {
  try {
    const raw = localStorage.getItem(key);
    if (raw === 'false') return false;
    if (raw === 'true') return true;
  } catch {
    // ignore
  }
  return fallback;
}

function loadPresets(): TargetPreset[] {
  try {
    const raw = localStorage.getItem(PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const clean: TargetPreset[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const obj = entry as Partial<TargetPreset>;
      if (typeof obj.id !== 'string' || typeof obj.name !== 'string') continue;
      if (!Array.isArray(obj.targets)) continue;
      const validTargets: CraftTarget[] = obj.targets
        .filter(
          (t): t is CraftTarget =>
            Boolean(t) &&
            typeof t.itemId === 'string' &&
            typeof t.quantity === 'number' &&
            Number.isFinite(t.quantity) &&
            t.quantity >= 1,
        )
        .map((t) => ({ itemId: t.itemId, quantity: Math.floor(t.quantity) }));
      if (validTargets.length === 0) continue;
      clean.push({
        id: obj.id,
        name: obj.name,
        targets: validTargets,
        createdAt: typeof obj.createdAt === 'number' ? obj.createdAt : Date.now(),
        updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : Date.now(),
      });
    }
    return clean;
  } catch {
    return [];
  }
}

function loadOwnedQuantities(): Record<string, number> {
  try {
    const raw = localStorage.getItem(OWNED_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        clean[k] = Math.floor(v);
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function loadSyncConfig(): SyncConfig {
  try {
    const raw =
      localStorage.getItem(SYNC_CONFIG_STORAGE_KEY) ??
      localStorage.getItem('sozaiviewcalc_sync_config_v1');
    if (!raw) return DEFAULT_SYNC_CONFIG;
    const parsed = JSON.parse(raw) as Partial<SyncConfig>;
    return {
      player: parsed.player ?? null,
      selectedClaims: Array.isArray(parsed.selectedClaims) ? parsed.selectedClaims : [],
      disabledSourceIds: Array.isArray(parsed.disabledSourceIds)
        ? parsed.disabledSourceIds
        : [],
      autoRefreshSeconds:
        typeof parsed.autoRefreshSeconds === 'number'
          ? parsed.autoRefreshSeconds
          : DEFAULT_SYNC_CONFIG.autoRefreshSeconds,
    };
  } catch {
    return DEFAULT_SYNC_CONFIG;
  }
}

function getViewportLayoutDirection(): LayoutDirection {
  return typeof window !== 'undefined' && window.innerWidth < 1024 ? 'TB' : 'LR';
}

export default function App() {
  const items = rawItems as GameItem[];
  const recipes = rawRecipes as CraftRecipe[];

  const dataIndex = useMemo(
    () => buildGameDataIndex(items, recipes),
    [items, recipes],
  );

  // 初期状態は未選択（ユーザーがアイテム図鑑またはプリセットから選択する）
  const [targets, setTargets] = useState<CraftTarget[]>([]);
  const [history, setHistory] = useState<CraftTarget[][]>([]);
  const [forwardHistory, setForwardHistory] = useState<CraftTarget[][]>([]);
  const [presets, setPresets] = useState<TargetPreset[]>(() => loadPresets());
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  const [mode, setMode] = useState<AppMode>('forward');
  const [selectedRecipes, setSelectedRecipes] = useState<Record<string, string>>({});
  const [manualOwned, setManualOwned] = useState<Record<string, number>>(() =>
    loadOwnedQuantities(),
  );
  const [isPruningEnabled, setIsPruningEnabled] = useState<boolean>(() =>
    loadBoolStorage(PRUNING_STORAGE_KEY, true),
  );
  const [showIntermediates, setShowIntermediates] = useState<boolean>(() =>
    loadBoolStorage(SHOW_INTERMEDIATES_STORAGE_KEY, true),
  );

  // 多言語（BitCraft公式10言語）ステート
  const [locale, setLocaleState] = useState<LocaleCode>(() => {
    const initial = loadLocale();
    setActiveLocaleImmediate(initial);
    return initial;
  });
  const [isLoadingLocale, setIsLoadingLocale] = useState(false);
  const [i18nVersion, setI18nVersion] = useState(0);

  const handleSetLocale = useCallback((nextLocale: LocaleCode) => {
    setLocaleState(nextLocale);
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
    } catch {
      // ignore
    }
    const wasCached = setActiveLocaleImmediate(nextLocale);
    setI18nVersion((v) => v + 1);
    if (!wasCached) {
      setIsLoadingLocale(true);
      loadLocaleDictionary(nextLocale)
        .then(() => {
          setI18nVersion((v) => v + 1);
        })
        .catch(() => {
          // フォールバックとして英語原文を表示
        })
        .finally(() => {
          setIsLoadingLocale(false);
        });
    }
  }, []);

  // 初回マウント時に保存言語がキャッシュ外なら非同期取得
  useEffect(() => {
    let cancelled = false;
    const wasCached = setActiveLocaleImmediate(locale);
    const meta = getLocaleMeta(locale);
    document.documentElement.lang = meta.htmlLang;
    document.title = UI_STRINGS[locale].pageTitle;
    if (!wasCached) {
      setIsLoadingLocale(true);
      loadLocaleDictionary(locale)
        .then(() => {
          if (!cancelled) setI18nVersion((v) => v + 1);
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setIsLoadingLocale(false);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const i18nValue = useMemo(() => {
    const meta = getLocaleMeta(locale);
    return {
      locale,
      intlLocale: meta.intlLocale,
      isLoadingLocale,
      i18nVersion,
      t: UI_STRINGS[locale],
      setLocale: handleSetLocale,
    };
  }, [locale, isLoadingLocale, i18nVersion, handleSetLocale]);

  // デフォルトテーマ（設定モーダルで保存）と現在の表示テーマ
  const [defaultTheme, setDefaultTheme] = useState<AppTheme>(() => loadDefaultTheme());
  const [theme, setTheme] = useState<AppTheme>(() => loadDefaultTheme());

  // 1024px未満は縦展開(TB)、1024px以上は横展開(LR)
  const [direction, setDirection] = useState<LayoutDirection>(() =>
    getViewportLayoutDirection(),
  );
  // ツリーパネルが明示的に呼び出された回数をカウントし、呼出直後の全体表示トリガーに使う
  const [treeOpenSeq, setTreeOpenSeq] = useState<number>(1);

  // テーマ属性の反映
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'cream' : 'dark'));
  }, []);

  const handleChangeDefaultTheme = useCallback((nextDefault: AppTheme) => {
    setDefaultTheme(nextDefault);
    setTheme(nextDefault);
    try {
      localStorage.setItem(DEFAULT_THEME_STORAGE_KEY, nextDefault);
    } catch {
      // ignore
    }
  }, []);

  // 間引き ON/OFF 状態の永続化（ストレージの個別チェック設定は一切変更しない）
  useEffect(() => {
    try {
      localStorage.setItem(PRUNING_STORAGE_KEY, String(isPruningEnabled));
    } catch {
      // ignore
    }
  }, [isPruningEnabled]);

  // 中間素材表示 ON/OFF 状態の永続化
  useEffect(() => {
    try {
      localStorage.setItem(SHOW_INTERMEDIATES_STORAGE_KEY, String(showIntermediates));
    } catch {
      // ignore
    }
  }, [showIntermediates]);

  // プリセット一覧の永続化
  useEffect(() => {
    try {
      localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(presets));
    } catch {
      // ignore
    }
  }, [presets]);

  // 画面幅 1024px 境界での縦展開(TB) / 横展開(LR) 自動スイッチ
  // ※ ここでは treeOpenSeq を増やさないため、リサイズで閾値を跨いでも全体表示は自動実行されない
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 1023px)');
    const handleChange = (e: MediaQueryListEvent) => {
      setDirection(e.matches ? 'TB' : 'LR');
    };
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }
    mq.addListener(handleChange);
    return () => mq.removeListener(handleChange);
  }, []);

  // PCパネル制御: アイテム図鑑は左端に固定、「必要素材」と「ツリー」を上部バーからON/OFF
  const [isSummaryVisible, setIsSummaryVisible] = useState(true);
  const [isTreeVisible, setIsTreeVisible] = useState(true);
  // スマホ・狭幅画面時のアクティブタブ（初期表示はアイテム図鑑）
  const [mobilePane, setMobilePane] = useState<MobilePane>('compendium');

  // ツリーパネル呼び出し時: 1024px閾値で縦/横を判定し、その直後に全体表示を実行する
  const handleToggleTreeDesktop = useCallback(() => {
    setIsTreeVisible((prev) => {
      const next = !prev;
      if (next) {
        setDirection(getViewportLayoutDirection());
        setTreeOpenSeq((n) => n + 1);
      }
      return next;
    });
  }, []);

  const handleOpenTreeMobile = useCallback(() => {
    setDirection(getViewportLayoutDirection());
    setIsTreeVisible(true);
    setMobilePane('tree');
    setTreeOpenSeq((n) => n + 1);
  }, []);

  // Bitjita プレイヤー・倉庫リアルタイム連携ステート
  const [syncConfig, setSyncConfig] = useState<SyncConfig>(() => loadSyncConfig());
  const [syncSnapshot, setSyncSnapshot] = useState<SyncSnapshot | null>(null);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const syncAbortRef = useRef<AbortController | null>(null);

  const aggregated = useMemo(
    () =>
      syncSnapshot
        ? aggregateEnabledSources(syncSnapshot.sources, syncConfig.disabledSourceIds)
        : null,
    [syncSnapshot, syncConfig.disabledSourceIds],
  );

  const effectiveOwnedQuantities = useMemo(() => {
    if (!aggregated) return manualOwned;
    const merged: Record<string, number> = { ...aggregated.ownedQuantities };
    for (const [id, qty] of Object.entries(manualOwned)) {
      if (qty <= 0) {
        delete merged[id];
      } else {
        merged[id] = qty;
      }
    }
    return merged;
  }, [aggregated, manualOwned]);

  const effectiveOwnedLocations = useMemo(
    () => aggregated?.ownedLocations ?? {},
    [aggregated],
  );

  const hasAnyOwned = useMemo(
    () => Object.values(effectiveOwnedQuantities).some((q) => q > 0),
    [effectiveOwnedQuantities],
  );

  // 間引きOFF時は計算にのみ空オブジェクトを渡し、倉庫チェック状態・所持数データ自体はそのまま保持する
  const activeOwnedForCalc = useMemo(
    () => (isPruningEnabled ? effectiveOwnedQuantities : {}),
    [isPruningEnabled, effectiveOwnedQuantities],
  );

  useEffect(() => {
    try {
      localStorage.setItem(OWNED_STORAGE_KEY, JSON.stringify(manualOwned));
    } catch {
      // ignore
    }
  }, [manualOwned]);

  useEffect(() => {
    try {
      localStorage.setItem(SYNC_CONFIG_STORAGE_KEY, JSON.stringify(syncConfig));
    } catch {
      // ignore
    }
  }, [syncConfig]);

  const runSync = useCallback(
    async (overrideConfig?: SyncConfig) => {
      const active = overrideConfig ?? syncConfig;
      const hasTarget = Boolean(active.player) || active.selectedClaims.length > 0;
      if (!hasTarget) return;

      syncAbortRef.current?.abort();
      const controller = new AbortController();
      syncAbortRef.current = controller;

      setIsSyncing(true);
      setSyncError(null);
      try {
        const snap = await fetchSyncSnapshot(active, controller.signal);
        if (controller.signal.aborted) return;
        setSyncSnapshot(snap);
        setManualOwned({});
      } catch (err) {
        if (controller.signal.aborted) return;
        setSyncError(
          `在庫同期エラー: ${err instanceof Error ? err.message : String(err)}`,
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsSyncing(false);
        }
      }
    },
    [syncConfig],
  );

  const selectedClaimKey = syncConfig.selectedClaims.map((c) => c.entityId).join(',');

  useEffect(() => {
    const hasTarget = Boolean(syncConfig.player) || syncConfig.selectedClaims.length > 0;
    if (!hasTarget) return;

    if (!syncSnapshot) {
      void runSync(syncConfig);
    }

    if (syncConfig.autoRefreshSeconds <= 0) return;

    const intervalMs = Math.max(10, syncConfig.autoRefreshSeconds) * 1000;
    const timerId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void runSync(syncConfig);
      }
    }, intervalMs);

    return () => window.clearInterval(timerId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncConfig.player?.entityId, selectedClaimKey, syncConfig.autoRefreshSeconds]);

  const handleDisconnectSync = useCallback(() => {
    syncAbortRef.current?.abort();
    setSyncConfig(DEFAULT_SYNC_CONFIG);
    setSyncSnapshot(null);
    setSyncError(null);
    setManualOwned({});
  }, []);

  const commitTargets = useCallback(
    (nextTargets: CraftTarget[], nextPresetId: string | null = null) => {
      setHistory((prev) => [...prev.slice(-29), targets]);
      setForwardHistory([]);
      setTargets(nextTargets);
      setActivePresetId(nextPresetId);
    },
    [targets],
  );

  const handleFocusItem = useCallback(
    (nextItemId: string) => {
      if (!nextItemId || !dataIndex.itemsById.has(nextItemId)) return;
      if (targets.length === 1 && targets[0].itemId === nextItemId) return;
      commitTargets([{ itemId: nextItemId, quantity: 1 }], null);
    },
    [targets, dataIndex, commitTargets],
  );

  // 図鑑から単体選択した際、スマホ幅では自動的に必要素材ペインへフォーカス
  const handleSelectFromCompendium = useCallback(
    (nextItemId: string) => {
      handleFocusItem(nextItemId);
      setMobilePane('summary');
    },
    [handleFocusItem],
  );

  // 図鑑の複数選択モード / ＋ボタンでアイテムをリストへ追加・解除
  const handleToggleTargetItem = useCallback(
    (itemId: string) => {
      if (!itemId || !dataIndex.itemsById.has(itemId)) return;
      const exists = targets.some((t) => t.itemId === itemId);
      if (exists) {
        commitTargets(
          targets.filter((t) => t.itemId !== itemId),
          activePresetId,
        );
      } else {
        if (mode === 'reverse' && targets.length > 0) setMode('forward');
        commitTargets([...targets, { itemId, quantity: 1 }], activePresetId);
      }
    },
    [targets, dataIndex, mode, activePresetId, commitTargets],
  );

  const handleChangeTargetQuantity = useCallback((itemId: string, qty: number) => {
    const safe = Math.max(1, Math.min(99999, Math.floor(qty || 1)));
    setTargets((prev) =>
      prev.map((t) => (t.itemId === itemId ? { ...t, quantity: safe } : t)),
    );
  }, []);

  const handleRemoveTarget = useCallback(
    (itemId: string) => {
      commitTargets(
        targets.filter((t) => t.itemId !== itemId),
        activePresetId,
      );
    },
    [targets, activePresetId, commitTargets],
  );

  const handleSavePreset = useCallback(
    (name: string, overwriteId?: string) => {
      const trimmed = name.trim();
      if (!trimmed || targets.length === 0) return;
      const snapshot = targets.map((t) => ({ itemId: t.itemId, quantity: t.quantity }));
      const now = Date.now();

      if (overwriteId) {
        setPresets((prev) =>
          prev.map((p) =>
            p.id === overwriteId
              ? { ...p, name: trimmed, targets: snapshot, updatedAt: now }
              : p,
          ),
        );
        setActivePresetId(overwriteId);
        return;
      }

      const newId = `preset_${now}_${Math.random().toString(36).slice(2, 7)}`;
      const newPreset: TargetPreset = {
        id: newId,
        name: trimmed,
        targets: snapshot,
        createdAt: now,
        updatedAt: now,
      };
      setPresets((prev) => [newPreset, ...prev]);
      setActivePresetId(newId);
    },
    [targets],
  );

  const handleRenamePreset = useCallback((presetId: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setPresets((prev) =>
      prev.map((p) =>
        p.id === presetId ? { ...p, name: trimmed, updatedAt: Date.now() } : p,
      ),
    );
  }, []);

  const handleUpdatePresetTargets = useCallback(
    (presetId: string, nextTargets: CraftTarget[]) => {
      if (nextTargets.length === 0) return;
      const clean = nextTargets.map((t) => ({
        itemId: t.itemId,
        quantity: Math.max(1, Math.min(99999, Math.floor(t.quantity || 1))),
      }));
      setPresets((prev) =>
        prev.map((p) =>
          p.id === presetId ? { ...p, targets: clean, updatedAt: Date.now() } : p,
        ),
      );
      if (activePresetId === presetId) {
        setTargets(clean);
      }
    },
    [activePresetId],
  );

  const handleLoadPreset = useCallback(
    (presetId: string) => {
      const found = presets.find((p) => p.id === presetId);
      if (!found) return;
      const valid = found.targets.filter((t) => dataIndex.itemsById.has(t.itemId));
      if (valid.length === 0) return;
      commitTargets(
        valid.map((t) => ({ itemId: t.itemId, quantity: t.quantity })),
        found.id,
      );
      setMode('forward');
      setMobilePane('summary');
    },
    [presets, dataIndex, commitTargets],
  );

  const handleDeletePreset = useCallback(
    (presetId: string) => {
      setPresets((prev) => prev.filter((p) => p.id !== presetId));
      if (activePresetId === presetId) {
        setActivePresetId(null);
      }
    },
    [activePresetId],
  );

  const handleGoBack = useCallback(() => {
    if (history.length === 0) return;
    const prevTargets = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setForwardHistory((prev) => [...prev.slice(-29), targets]);
    setTargets(prevTargets);
    setActivePresetId(null);
  }, [history, targets]);

  const handleGoForward = useCallback(() => {
    if (forwardHistory.length === 0) return;
    const nextTargets = forwardHistory[forwardHistory.length - 1];
    setForwardHistory((prev) => prev.slice(0, -1));
    setHistory((prev) => [...prev.slice(-29), targets]);
    setTargets(nextTargets);
    setActivePresetId(null);
  }, [forwardHistory, targets]);

  const handleSelectRecipe = useCallback((itemId: string, recipeId: string) => {
    setSelectedRecipes((prev) => ({ ...prev, [itemId]: recipeId }));
  }, []);

  const handleChangeOwned = useCallback(
    (itemId: string, quantity: number) => {
      const safe = Math.max(0, Math.floor(quantity || 0));
      if (safe > 0) {
        setIsPruningEnabled(true);
      }
      setManualOwned((prev) => {
        if (!aggregated && safe <= 0) {
          if (!(itemId in prev)) return prev;
          const next = { ...prev };
          delete next[itemId];
          return next;
        }
        return { ...prev, [itemId]: safe };
      });
    },
    [aggregated],
  );

  const handleClearAllOwned = useCallback(() => {
    setManualOwned({});
    if (syncSnapshot) {
      setSyncConfig((prev) => ({
        ...prev,
        disabledSourceIds: syncSnapshot.sources.map((s) => s.id),
      }));
    }
  }, [syncSnapshot]);

  // 左上アイコンクリック: 初期画面（未選択状態）へ戻す
  const handleResetHome = useCallback(() => {
    if (targets.length > 0) {
      commitTargets([], null);
    }
    setMode('forward');
    setSelectedRecipes({});
    setIsSummaryVisible(true);
    setIsTreeVisible(true);
    setMobilePane('compendium');
  }, [targets.length, commitTargets]);

  const callbacks = useMemo(
    () => ({
      onSelectRecipe: handleSelectRecipe,
      onChangeOwned: handleChangeOwned,
      onFocusItem: handleFocusItem,
    }),
    [handleSelectRecipe, handleChangeOwned, handleFocusItem],
  );

  const hasTargets = targets.length > 0;
  const primaryRootId = targets[0]?.itemId ?? '';
  const selectedTargetIds = useMemo(
    () => new Set(targets.map((t) => t.itemId)),
    [targets],
  );

  const treeData = useMemo(() => {
    if (!hasTargets) {
      return {
        nodes: [],
        edges: [],
        rawMaterials: [],
        intermediateMaterials: [],
        targetWorkstations: {},
        derivedItems: [],
        totalNodeCount: 0,
        prunedNodeCount: 0,
        isGraphTruncated: false,
      };
    }

    if (mode === 'forward') {
      const maxNodes = targets.length > 1 ? 180 : 140;
      const fwd = buildMultiForwardTree(
        targets,
        dataIndex,
        selectedRecipes,
        activeOwnedForCalc,
        callbacks,
        maxNodes,
        effectiveOwnedLocations,
      );
      const laidOut = applyDagreLayout(fwd.nodes, fwd.edges, direction);
      return {
        nodes: laidOut.nodes,
        edges: laidOut.edges,
        rawMaterials: fwd.rawMaterials,
        intermediateMaterials: fwd.intermediateMaterials,
        targetWorkstations: fwd.targetWorkstations,
        derivedItems: [],
        totalNodeCount: fwd.totalNodeCount,
        prunedNodeCount: fwd.prunedNodeCount,
        isGraphTruncated: fwd.isGraphTruncated,
      };
    }

    const rev = buildReverseTree(primaryRootId, dataIndex, callbacks);
    const laidOut = applyDagreLayout(rev.nodes, rev.edges, direction);
    return {
      nodes: laidOut.nodes,
      edges: laidOut.edges,
      rawMaterials: [],
      intermediateMaterials: [],
      targetWorkstations: {},
      derivedItems: rev.derivedItems,
      totalNodeCount: rev.totalNodeCount,
      prunedNodeCount: 0,
      isGraphTruncated: rev.isGraphTruncated,
    };
  }, [
    hasTargets,
    mode,
    targets,
    primaryRootId,
    dataIndex,
    selectedRecipes,
    activeOwnedForCalc,
    effectiveOwnedLocations,
    callbacks,
    direction,
    i18nVersion,
  ]);

  const previousItem =
    history.length > 0 && history[history.length - 1][0]
      ? dataIndex.itemsById.get(history[history.length - 1][0].itemId)
      : undefined;
  const nextItem =
    forwardHistory.length > 0 && forwardHistory[forwardHistory.length - 1][0]
      ? dataIndex.itemsById.get(forwardHistory[forwardHistory.length - 1][0].itemId)
      : undefined;

  // カメラ全体表示トリガー用の識別キー（数量変更・定期同期・リサイズでは変化しない）
  const targetIdSignature = targets.map((t) => t.itemId).join(',');
  const viewKey = `${mode}:${targetIdSignature}:${JSON.stringify(selectedRecipes)}`;

  // PC時の各パネル幅を、必要素材・ツリーのON/OFF状態に応じて最適配分（アイテム図鑑は常時固定）
  const compendiumDesktopClass =
    !isSummaryVisible && !isTreeVisible
      ? 'lg:flex lg:flex-1 lg:border-r-0'
      : isTreeVisible
        ? 'lg:flex lg:w-[348px] lg:shrink-0'
        : 'lg:flex lg:w-1/2 lg:shrink-0';

  const summaryDesktopClass = isSummaryVisible
    ? isTreeVisible
      ? 'lg:flex lg:w-[356px] lg:shrink-0'
      : 'lg:flex lg:flex-1 lg:border-r-0'
    : 'lg:hidden';

  return (
    <I18nContext.Provider value={i18nValue}>
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      <Header
        mode={mode}
        previousItem={previousItem}
        nextItem={nextItem}
        canGoBack={history.length > 0}
        canGoForward={forwardHistory.length > 0}
        theme={theme}
        isSummaryVisible={isSummaryVisible}
        isTreeVisible={isTreeVisible}
        syncConfig={syncConfig}
        isSyncing={isSyncing}
        syncSnapshot={syncSnapshot}
        aggregated={aggregated}
        onResetHome={handleResetHome}
        onGoBack={handleGoBack}
        onGoForward={handleGoForward}
        onToggleTheme={handleToggleTheme}
        onToggleSummary={() => setIsSummaryVisible((v) => !v)}
        onToggleTree={handleToggleTreeDesktop}
        onOpenSyncModal={() => setIsSyncModalOpen(true)}
        onQuickSync={() => void runSync()}
      />

      {/* スマホ・タブレット向け 3ペイン切替バー (lg未満で表示) */}
      <nav className="lg:hidden shrink-0 grid grid-cols-3 border-b border-slate-800 bg-slate-900/95 p-1 gap-1">
        <button
          type="button"
          onClick={() => setMobilePane('compendium')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
            mobilePane === 'compendium'
              ? 'bg-emerald-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          {i18nValue.t.compendium}
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('summary')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
            mobilePane === 'summary'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Leaf className="w-4 h-4" />
          {mode === 'forward' ? i18nValue.t.materials : i18nValue.t.derived}
          {targets.length > 1 && (
            <span className="px-1.5 py-0 rounded-full bg-white/20 text-[10px] font-extrabold tabular-nums">
              {targets.length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={handleOpenTreeMobile}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
            mobilePane === 'tree'
              ? 'bg-violet-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Network className="w-4 h-4" />
          {i18nValue.t.tree}
        </button>
      </nav>

      {/* メイン 3ペインレイアウト: [左: アイテム図鑑(固定)] [中央: 必要素材(ON/OFF)] [右: ツリー(ON/OFF)] */}
      <main className="flex-1 flex min-h-0 overflow-hidden">
        {/* パネル1: アイテム図鑑（PCでは常時固定表示） */}
        <CompendiumPanel
          allItems={items}
          selectedTargetIds={selectedTargetIds}
          onSelectItem={handleSelectFromCompendium}
          onToggleTargetItem={handleToggleTargetItem}
          className={`${
            mobilePane === 'compendium' ? 'flex w-full' : 'hidden'
          } md:w-1/2 ${mobilePane !== 'tree' ? 'md:flex' : ''} ${compendiumDesktopClass}`}
        />

        {/* パネル2: 選択中のアイテム（複数・プリセット対応）・必要素材（採取＋中間加工） */}
        <SummaryPanel
          itemsById={dataIndex.itemsById}
          mode={mode}
          targets={targets}
          targetWorkstations={treeData.targetWorkstations}
          presets={presets}
          activePresetId={activePresetId}
          rawMaterials={treeData.rawMaterials}
          intermediateMaterials={treeData.intermediateMaterials}
          showIntermediates={showIntermediates}
          derivedItems={treeData.derivedItems}
          ownedQuantities={effectiveOwnedQuantities}
          ownedLocations={effectiveOwnedLocations}
          totalNodeCount={treeData.totalNodeCount}
          prunedNodeCount={treeData.prunedNodeCount}
          isPruningEnabled={isPruningEnabled}
          onSelectItem={handleFocusItem}
          onChangeTargetQuantity={handleChangeTargetQuantity}
          onRemoveTarget={handleRemoveTarget}
          onToggleShowIntermediates={() => setShowIntermediates((v) => !v)}
          onSavePreset={handleSavePreset}
          onLoadPreset={handleLoadPreset}
          onDeletePreset={handleDeletePreset}
          onOpenCompendium={() => setMobilePane('compendium')}
          onChangeOwned={handleChangeOwned}
          onClearAllOwned={handleClearAllOwned}
          className={`${
            mobilePane === 'summary' ? 'flex w-full' : 'hidden'
          } md:w-1/2 ${mobilePane !== 'tree' ? 'md:flex' : ''} ${summaryDesktopClass}`}
        />

        {/* パネル3: トーナメント表風クラフトツリー（上部バーでON/OFF） */}
        {isTreeVisible && (
          <div
            className={`${
              mobilePane === 'tree' ? 'flex flex-1' : 'hidden'
            } lg:flex lg:flex-1 min-w-0 h-full`}
          >
            <CraftTreeCanvas
              nodes={treeData.nodes}
              edges={treeData.edges}
              hasTargets={hasTargets}
              mode={mode}
              direction={direction}
              theme={theme}
              viewKey={viewKey}
              treeOpenSeq={treeOpenSeq}
              prunedNodeCount={treeData.prunedNodeCount}
              isPruningEnabled={isPruningEnabled}
              hasAnyOwned={hasAnyOwned}
              isGraphTruncated={treeData.isGraphTruncated}
              onChangeMode={setMode}
              onChangeDirection={setDirection}
              onTogglePruning={() => setIsPruningEnabled((v) => !v)}
              onOpenCompendium={() => setMobilePane('compendium')}
            />
          </div>
        )}
      </main>

      {/* 非公式ファンメイドツール明記・権利表記フッター */}
      <LegalFooter />

      <PlayerSyncModal
        isOpen={isSyncModalOpen}
        config={syncConfig}
        snapshot={syncSnapshot}
        aggregated={aggregated}
        isSyncing={isSyncing}
        syncError={syncError}
        defaultTheme={defaultTheme}
        presets={presets}
        allItems={items}
        itemsById={dataIndex.itemsById}
        onClose={() => setIsSyncModalOpen(false)}
        onUpdateConfig={setSyncConfig}
        onTriggerSync={(override) => void runSync(override)}
        onDisconnect={handleDisconnectSync}
        onChangeDefaultTheme={handleChangeDefaultTheme}
        onRenamePreset={handleRenamePreset}
        onUpdatePresetTargets={handleUpdatePresetTargets}
        onDeletePreset={handleDeletePreset}
        onLoadPreset={handleLoadPreset}
      />
    </div>
    </I18nContext.Provider>
  );
}

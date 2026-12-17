import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Leaf,
  Loader2,
  Moon,
  Network,
  RefreshCw,
  Settings,
  Sun,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { SUPPORTED_LOCALES, getLocaleMeta } from '../i18n/languages';
import { fmt } from '../i18n/ui';
import type { AppMode, GameItem } from '../types/gameData';
import type { AggregatedInventory, SyncConfig, SyncSnapshot } from '../utils/bitjitaSync';
import { getItemJaName } from '../utils/translations';

/** 素材（葉）＋計算機モチーフのブランドアイコン */
function MaterialCalcLogo() {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-6 h-6"
      aria-hidden="true"
    >
      <rect
        x="11"
        y="12"
        width="20"
        height="21"
        rx="4"
        fill="rgba(255,255,255,0.16)"
        stroke="#FFFFFF"
        strokeWidth="2.1"
      />
      <rect x="15" y="16" width="12" height="4.5" rx="1.2" fill="#FFFFFF" />
      <circle cx="16.5" cy="24.5" r="1.4" fill="#FFFFFF" />
      <circle cx="21" cy="24.5" r="1.4" fill="#FFFFFF" />
      <circle cx="25.5" cy="24.5" r="1.4" fill="#A5F3FC" />
      <circle cx="16.5" cy="29" r="1.4" fill="#FFFFFF" />
      <circle cx="21" cy="29" r="1.4" fill="#FFFFFF" />
      <circle cx="25.5" cy="29" r="1.4" fill="#A5F3FC" />
      <path
        d="M5 17C5 9.5 10.5 4 19 4C18.5 11.5 13.5 17 5 17Z"
        fill="#6EE7B7"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M7 15L14.5 8"
        stroke="#065F46"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface HeaderProps {
  mode: AppMode;
  previousItem?: GameItem;
  nextItem?: GameItem;
  canGoBack: boolean;
  canGoForward: boolean;
  theme: 'dark' | 'cream';
  isSummaryVisible: boolean;
  isTreeVisible: boolean;
  syncConfig: SyncConfig;
  isSyncing: boolean;
  syncSnapshot: SyncSnapshot | null;
  aggregated: AggregatedInventory | null;
  onResetHome: () => void;
  onGoBack: () => void;
  onGoForward: () => void;
  onToggleTheme: () => void;
  onToggleSummary: () => void;
  onToggleTree: () => void;
  onOpenSyncModal: () => void;
  onQuickSync: () => void;
}

export function Header({
  mode,
  previousItem,
  nextItem,
  canGoBack,
  canGoForward,
  theme,
  isSummaryVisible,
  isTreeVisible,
  syncConfig,
  isSyncing,
  syncSnapshot,
  aggregated,
  onResetHome,
  onGoBack,
  onGoForward,
  onToggleTheme,
  onToggleSummary,
  onToggleTree,
  onOpenSyncModal,
  onQuickSync,
}: HeaderProps) {
  const { locale, intlLocale, isLoadingLocale, t, setLocale } = useI18n();
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!langMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [langMenuOpen]);

  const currentLocaleMeta = getLocaleMeta(locale);
  const prevLabel = previousItem ? getItemJaName(previousItem).text : '';
  const nextLabel = nextItem ? getItemJaName(nextItem).text : '';
  const isLinked =
    Boolean(syncConfig.player) || syncConfig.selectedClaims.length > 0;

  return (
    <header className="shrink-0 z-30 border-b border-slate-800/90 bg-slate-950/95 backdrop-blur-xl px-2.5 sm:px-4 py-2">
      {/* 常に1行固定（flex-nowrap）で、どの画面幅でも絶対に段増えしない */}
      <div className="flex flex-nowrap items-center gap-1.5 sm:gap-2 min-w-0">
        {/* 1. 素材＋計算機アイコン（クリックで初期画面へ遷移） */}
        <button
          type="button"
          onClick={onResetHome}
          title={`${t.appTitle} (${t.appShort}) — ${t.resetHomeTitle}`}
          className="flex items-center gap-2 shrink-0 rounded-xl p-1 pr-1.5 hover:bg-slate-900 transition cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-emerald-600 flex items-center justify-center shadow-md shadow-indigo-500/25 group-hover:scale-105 transition">
            <MaterialCalcLogo />
          </div>
          <div className="leading-tight text-left hidden xl:block">
            <div className="text-sm font-extrabold tracking-tight theme-heading text-white whitespace-nowrap">
              {t.appTitle}
            </div>
            <div className="text-[10px] text-slate-400 whitespace-nowrap font-bold">
              {t.appShort}
            </div>
          </div>
        </button>

        {/* 2. 戻る / 3. 進む */}
        <div className="inline-flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={!canGoBack}
            onClick={onGoBack}
            title={canGoBack ? `${t.back}: ${prevLabel}` : t.noPrevHistory}
            className={`inline-flex items-center justify-center gap-1 px-2 sm:px-2.5 h-9 rounded-xl border text-xs font-bold transition ${
              canGoBack
                ? 'bg-slate-900 border-slate-700 text-slate-100 hover:bg-slate-800 hover:border-slate-500 cursor-pointer'
                : 'bg-slate-900/40 border-slate-800/70 text-slate-500 opacity-50 cursor-not-allowed'
            }`}
            aria-label={t.back}
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span className="hidden md:inline whitespace-nowrap">{t.back}</span>
          </button>

          <button
            type="button"
            disabled={!canGoForward}
            onClick={onGoForward}
            title={canGoForward ? `${t.forward}: ${nextLabel}` : t.noNextHistory}
            className={`inline-flex items-center justify-center gap-1 px-2 sm:px-2.5 h-9 rounded-xl border text-xs font-bold transition ${
              canGoForward
                ? 'bg-slate-900 border-slate-700 text-slate-100 hover:bg-slate-800 hover:border-slate-500 cursor-pointer'
                : 'bg-slate-900/40 border-slate-800/70 text-slate-500 opacity-50 cursor-not-allowed'
            }`}
            aria-label={t.forward}
          >
            <span className="hidden md:inline whitespace-nowrap">{t.forward}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>

        {/* PC幅のみ: パネル表示切替（必要素材 / ツリー） */}
        <div className="hidden lg:inline-flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleSummary}
            className={`inline-flex items-center gap-1 px-2.5 h-9 rounded-xl border text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              isSummaryVisible
                ? 'bg-emerald-600/20 border-emerald-500/55 text-emerald-200 hover:bg-emerald-600/30'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
            title={t.toggleSummaryTitle}
          >
            <Leaf className="w-3.5 h-3.5 shrink-0" />
            <span>{mode === 'forward' ? t.materials : t.derived}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTree}
            className={`inline-flex items-center gap-1 px-2.5 h-9 rounded-xl border text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              isTreeVisible
                ? 'bg-indigo-600/25 border-indigo-400/60 text-indigo-200 hover:bg-indigo-600/35'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
            title={t.toggleTreeTitle}
          >
            <Network className="w-3.5 h-3.5 shrink-0" />
            <span>{t.tree}</span>
          </button>
        </div>

        {/* 4. プレイヤー連携・設定ボタン（未連携=グレー / 連携中=グリーン、可変幅で段ずれゼロ） */}
        <button
          type="button"
          onClick={onOpenSyncModal}
          className={`flex-1 min-w-0 max-w-md ml-auto inline-flex items-center justify-between gap-2 px-3 h-9 rounded-xl border text-xs sm:text-sm font-bold transition cursor-pointer overflow-hidden ${
            isLinked
              ? 'bg-emerald-950/65 border-emerald-500/65 text-emerald-100 hover:bg-emerald-900/60'
              : 'bg-slate-800/80 border-slate-600/80 text-slate-300 hover:bg-slate-800 hover:border-slate-500'
          }`}
          title={t.syncButtonTitle}
        >
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isLinked
                  ? syncConfig.autoRefreshSeconds > 0
                    ? 'bg-emerald-400 animate-pulse'
                    : 'bg-emerald-400'
                  : 'bg-slate-500'
              }`}
            />
            <span className="truncate">
              {isLinked
                ? syncConfig.player
                  ? fmt(t.playerLinkedSuffix, { name: syncConfig.player.username })
                  : `${t.claimLinked} (${syncConfig.selectedClaims.length})`
                : t.playerUnlinked}
            </span>
            <span className="shrink-0 opacity-60">・</span>
            <span className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
              <Settings className="w-3.5 h-3.5 shrink-0" />
              <span>{t.settings}</span>
            </span>
          </span>

          {isLinked && aggregated && (
            <span className="hidden sm:inline-block px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-200 text-[11px] font-extrabold tabular-nums shrink-0 whitespace-nowrap">
              {aggregated.uniqueItemsCount}
              {locale === 'ja' ? t.kindsUnit : ''}
            </span>
          )}
        </button>

        {/* 5. 手動同期（リロード）ボタン */}
        <button
          type="button"
          disabled={!isLinked || isSyncing}
          onClick={onQuickSync}
          title={
            !isLinked
              ? t.manualSyncNeedLink
              : syncSnapshot
                ? `${t.lastSynced}: ${new Date(syncSnapshot.syncedAt).toLocaleTimeString(intlLocale)}`
                : t.manualSyncNow
          }
          className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border transition shrink-0 ${
            isLinked
              ? 'bg-slate-900 border-slate-700 hover:border-emerald-400/70 text-emerald-300 hover:text-emerald-200 cursor-pointer disabled:opacity-50'
              : 'bg-slate-900/40 border-slate-800/70 text-slate-500 opacity-50 cursor-not-allowed'
          }`}
          aria-label={t.manualSync}
        >
          <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
        </button>

        {/* 6. 言語切替ボタン（簡素な3文字表記: JPN / ENG 等、リロードとテーマ切替の間） */}
        <div className="relative shrink-0" ref={langMenuRef}>
          <button
            type="button"
            onClick={() => setLangMenuOpen((v) => !v)}
            title={`${t.languageSelect} (${currentLocaleMeta.nativeName})`}
            aria-label={t.languageSelect}
            aria-expanded={langMenuOpen}
            className="inline-flex items-center justify-center min-w-[44px] h-9 px-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-indigo-400/70 text-slate-200 text-xs font-extrabold tracking-wide transition cursor-pointer whitespace-nowrap"
          >
            {isLoadingLocale ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
            ) : (
              <span>{currentLocaleMeta.shortCode}</span>
            )}
          </button>

          {langMenuOpen && (
            <div className="absolute right-0 mt-1.5 w-48 rounded-xl bg-slate-900 border border-slate-700/90 shadow-2xl shadow-black/70 py-1 z-50 overflow-hidden">
              {SUPPORTED_LOCALES.map((opt) => {
                const isActive = opt.code === locale;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => {
                      setLocale(opt.code);
                      setLangMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-xs transition cursor-pointer ${
                      isActive
                        ? 'bg-indigo-600/25 text-indigo-200 font-extrabold'
                        : 'text-slate-200 hover:bg-slate-800 font-semibold'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="w-7 font-mono text-[11px] font-extrabold opacity-75 shrink-0">
                        {opt.shortCode}
                      </span>
                      <span className="truncate">{opt.nativeName}</span>
                    </span>
                    {isActive && <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 7. ライト・ダーク切替ボタン */}
        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? t.switchToLight : t.switchToDark}
          className="inline-flex items-center justify-center gap-1.5 px-2.5 h-9 rounded-xl bg-slate-900 border border-slate-700 hover:border-amber-400/70 text-slate-200 text-xs font-bold transition cursor-pointer shrink-0 whitespace-nowrap"
          aria-label={t.themeToggleAria}
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="hidden sm:inline">{t.lightMode}</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-indigo-500 shrink-0" />
              <span className="hidden sm:inline">{t.darkMode}</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}

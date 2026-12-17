export interface TierStyle {
  tier: number;
  label: string;
  cardBorder: string;
  cardBg: string;
  cardGlow: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  iconBg: string;
  iconText: string;
  accentHex: string;
}

const NO_TIER_STYLE: TierStyle = {
  tier: 0,
  label: 'T-',
  cardBorder: 'border-zinc-600/60',
  cardBg: 'bg-zinc-900/95',
  cardGlow: 'shadow-zinc-500/10',
  badgeBg: 'bg-zinc-700/90',
  badgeText: 'text-zinc-200',
  badgeBorder: 'border-zinc-500/70',
  iconBg: 'bg-zinc-800 border-zinc-600/70',
  iconText: 'text-zinc-300',
  accentHex: '#71717a',
};

const TIER_STYLES: Record<number, TierStyle> = {
  1: {
    tier: 1,
    label: 'T1',
    cardBorder: 'border-slate-500/60',
    cardBg: 'bg-slate-900/95',
    cardGlow: 'shadow-slate-500/15',
    badgeBg: 'bg-slate-700/90',
    badgeText: 'text-slate-100',
    badgeBorder: 'border-slate-500/70',
    iconBg: 'bg-slate-800 border-slate-600/70',
    iconText: 'text-slate-300',
    accentHex: '#94a3b8',
  },
  2: {
    tier: 2,
    label: 'T2',
    cardBorder: 'border-emerald-500/65',
    cardBg: 'bg-gradient-to-br from-slate-900/95 to-emerald-950/40',
    cardGlow: 'shadow-emerald-500/15',
    badgeBg: 'bg-emerald-600/90',
    badgeText: 'text-emerald-50',
    badgeBorder: 'border-emerald-400/70',
    iconBg: 'bg-emerald-950/90 border-emerald-500/60',
    iconText: 'text-emerald-300',
    accentHex: '#10b981',
  },
  3: {
    tier: 3,
    label: 'T3',
    cardBorder: 'border-sky-500/65',
    cardBg: 'bg-gradient-to-br from-slate-900/95 to-sky-950/45',
    cardGlow: 'shadow-sky-500/15',
    badgeBg: 'bg-sky-600/90',
    badgeText: 'text-sky-50',
    badgeBorder: 'border-sky-400/70',
    iconBg: 'bg-sky-950/90 border-sky-500/60',
    iconText: 'text-sky-300',
    accentHex: '#38bdf8',
  },
  4: {
    tier: 4,
    label: 'T4',
    cardBorder: 'border-purple-500/65',
    cardBg: 'bg-gradient-to-br from-slate-900/95 to-purple-950/45',
    cardGlow: 'shadow-purple-500/20',
    badgeBg: 'bg-purple-600/90',
    badgeText: 'text-purple-50',
    badgeBorder: 'border-purple-400/70',
    iconBg: 'bg-purple-950/90 border-purple-500/60',
    iconText: 'text-purple-300',
    accentHex: '#a855f7',
  },
  5: {
    tier: 5,
    label: 'T5',
    cardBorder: 'border-amber-500/70',
    cardBg: 'bg-gradient-to-br from-slate-900/95 to-amber-950/40',
    cardGlow: 'shadow-amber-500/20',
    badgeBg: 'bg-amber-600/90',
    badgeText: 'text-amber-50',
    badgeBorder: 'border-amber-400/70',
    iconBg: 'bg-amber-950/90 border-amber-500/60',
    iconText: 'text-amber-300',
    accentHex: '#f59e0b',
  },
  6: {
    tier: 6,
    label: 'T6',
    cardBorder: 'border-rose-500/70',
    cardBg: 'bg-gradient-to-br from-slate-900/95 to-rose-950/40',
    cardGlow: 'shadow-rose-500/20',
    badgeBg: 'bg-rose-600/90',
    badgeText: 'text-rose-50',
    badgeBorder: 'border-rose-400/70',
    iconBg: 'bg-rose-950/90 border-rose-500/60',
    iconText: 'text-rose-300',
    accentHex: '#f43f5e',
  },
  7: {
    tier: 7,
    label: 'T7',
    cardBorder: 'border-cyan-400/70',
    cardBg: 'bg-gradient-to-br from-slate-900/95 to-cyan-950/45',
    cardGlow: 'shadow-cyan-400/20',
    badgeBg: 'bg-cyan-600/90',
    badgeText: 'text-cyan-50',
    badgeBorder: 'border-cyan-300/70',
    iconBg: 'bg-cyan-950/90 border-cyan-400/60',
    iconText: 'text-cyan-300',
    accentHex: '#22d3ee',
  },
  8: {
    tier: 8,
    label: 'T8',
    cardBorder: 'border-fuchsia-500/70',
    cardBg: 'bg-gradient-to-br from-slate-900/95 to-fuchsia-950/45',
    cardGlow: 'shadow-fuchsia-500/20',
    badgeBg: 'bg-fuchsia-600/90',
    badgeText: 'text-fuchsia-50',
    badgeBorder: 'border-fuchsia-400/70',
    iconBg: 'bg-fuchsia-950/90 border-fuchsia-500/60',
    iconText: 'text-fuchsia-300',
    accentHex: '#d946ef',
  },
  9: {
    tier: 9,
    label: 'T9',
    cardBorder: 'border-orange-500/70',
    cardBg: 'bg-gradient-to-br from-slate-900/95 to-orange-950/45',
    cardGlow: 'shadow-orange-500/20',
    badgeBg: 'bg-orange-600/90',
    badgeText: 'text-orange-50',
    badgeBorder: 'border-orange-400/70',
    iconBg: 'bg-orange-950/90 border-orange-500/60',
    iconText: 'text-orange-300',
    accentHex: '#f97316',
  },
  10: {
    tier: 10,
    label: 'T10',
    cardBorder: 'border-yellow-400/80',
    cardBg: 'bg-gradient-to-br from-slate-900/95 to-yellow-950/45',
    cardGlow: 'shadow-yellow-400/25',
    badgeBg: 'bg-yellow-500/90',
    badgeText: 'text-slate-950',
    badgeBorder: 'border-yellow-300/80',
    iconBg: 'bg-yellow-950/90 border-yellow-400/70',
    iconText: 'text-yellow-300',
    accentHex: '#facc15',
  },
};

export function getTierStyle(tier: number): TierStyle {
  if (!tier || tier <= 0) return NO_TIER_STYLE;
  const clamped = Math.max(1, Math.min(10, Math.round(tier)));
  return TIER_STYLES[clamped] ?? TIER_STYLES[1];
}

export function normalizeTierValue(tier: number): number {
  if (!tier || tier <= 0) return 0;
  return Math.max(1, Math.min(10, Math.round(tier)));
}

export interface RarityBadgeInfo {
  shortLabel: string;
  jaLabel: string;
  badgeClass: string;
}

/**
 * Common/Default 以外のレアリティをティア表記と同サイズの色分け文字バッジとして返す
 */
export function getRarityBadge(rarity?: string): RarityBadgeInfo | null {
  if (!rarity) return null;
  switch (rarity.toLowerCase()) {
    case 'uncommon':
      return {
        shortLabel: 'UC',
        jaLabel: 'アンコモン (Uncommon)',
        badgeClass: 'bg-emerald-600/95 text-emerald-50 border-emerald-400/80',
      };
    case 'rare':
      return {
        shortLabel: 'R',
        jaLabel: 'レア (Rare)',
        badgeClass: 'bg-sky-600/95 text-sky-50 border-sky-400/80',
      };
    case 'epic':
      return {
        shortLabel: 'E',
        jaLabel: 'エピック (Epic)',
        badgeClass: 'bg-purple-600/95 text-purple-50 border-purple-400/80',
      };
    case 'legendary':
      return {
        shortLabel: 'L',
        jaLabel: 'レジェンダリー (Legendary)',
        badgeClass: 'bg-amber-500/95 text-slate-950 border-amber-300/85',
      };
    case 'mythic':
      return {
        shortLabel: 'M',
        jaLabel: 'ミシック (Mythic)',
        badgeClass: 'bg-rose-600/95 text-rose-50 border-rose-300/85',
      };
    default:
      return null;
  }
}

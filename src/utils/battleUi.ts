import type { CSSProperties } from 'react';
import { TYPE_COLORS } from '../data/typeChart';
import type { ElementType, StatusCondition } from '../types/game';
import { getGameSettings } from './settings';

export function getMoveButtonStyle(type: ElementType): CSSProperties {
  const color = TYPE_COLORS[type] || '#64748b';
  return {
    borderColor: color,
    backgroundImage: `linear-gradient(180deg, rgba(9, 13, 22, 0.30) 0%, rgba(9, 13, 22, 0.62) 100%), linear-gradient(135deg, ${color}eb 0%, ${color}ad 55%, ${color}70 100%)`,
    boxShadow: `0 4px 14px -3px ${color}66, inset 0 1px 0 rgba(255, 255, 255, 0.24)`,
  };
}

export function getHpBarGradient(hp: number, max: number, status?: StatusCondition): string {
  if (status === 'freeze') {
    return 'from-cyan-200 via-sky-400 to-cyan-300 shadow-[0_0_10px_rgba(56,189,248,0.75)]';
  }
  const ratio = hp / Math.max(1, max);
  if (ratio > 0.5) return 'from-emerald-400 to-emerald-500';
  if (ratio > 0.22) return 'from-amber-400 to-amber-500';
  return 'from-rose-400 to-rose-500';
}

export interface StatusUiMeta {
  code: string;
  label: string;
  badgeClass: string;
  cardAccentClass?: string;
  hpTrackClass?: string;
}

const STATUS_UI_MAP: Record<Exclude<StatusCondition, 'none'>, StatusUiMeta & { labelEn: string }> = {
  freeze: {
    code: 'FRZ',
    label: 'Congelado',
    labelEn: 'Frozen',
    badgeClass: 'bg-cyan-400/25 border-cyan-300 text-cyan-100 shadow-[0_0_8px_rgba(34,211,238,0.45)]',
    cardAccentClass: 'border-cyan-300/80 shadow-[0_0_16px_rgba(34,211,238,0.28)]',
    hpTrackClass: 'bg-cyan-950/90 border-cyan-300/65',
  },
  burn: {
    code: 'BRN',
    label: 'Queimado',
    labelEn: 'Burned',
    badgeClass: 'bg-orange-500/25 border-orange-400/80 text-orange-100',
  },
  paralyze: {
    code: 'PAR',
    label: 'Paralisado',
    labelEn: 'Paralyzed',
    badgeClass: 'bg-amber-400/25 border-amber-300/80 text-amber-100',
  },
  poison: {
    code: 'PSN',
    label: 'Envenenado',
    labelEn: 'Poisoned',
    badgeClass: 'bg-purple-500/25 border-purple-400/80 text-purple-100',
  },
  toxic: {
    code: 'TXC',
    label: 'Envenenado (grave)',
    labelEn: 'Badly Poisoned',
    badgeClass: 'bg-fuchsia-600/30 border-fuchsia-400/80 text-fuchsia-100 shadow-[0_0_8px_rgba(217,70,239,0.45)]',
  },
  sleep: {
    code: 'SLP',
    label: 'Dormindo',
    labelEn: 'Asleep',
    badgeClass: 'bg-indigo-500/25 border-indigo-400/80 text-indigo-100',
  },
};

export function getStatusUi(status?: StatusCondition): StatusUiMeta | null {
  if (!status || status === 'none') return null;
  const meta = STATUS_UI_MAP[status];
  if (!meta) return null;
  return getGameSettings().uiLanguage === 'en' ? { ...meta, label: meta.labelEn } : meta;
}

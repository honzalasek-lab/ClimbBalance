import { SportType } from '../types/training';

export interface SportVisualTheme {
  hex: string;
  hexLight: string;
  /** Icon box with distinct color-coded border and fill (light + dark) */
  iconBoxClass: string;
  /** Distinct text accent for sport title / AU metric (light + dark) */
  textAccentClass: string;
  /** Subtle tinted row / card border for sport recognition */
  softCardClass: string;
  /** Selected chip / toggle button for this sport */
  activeChipClass: string;
  /** Primary action button styled in this sport's color */
  primaryBtnClass: string;
  /** Quick Log photo card border accent */
  quickBorderClass: string;
  /** Small solid color bar / indicator */
  barBgClass: string;
}

export const SPORT_VISUAL_THEMES: Record<SportType, SportVisualTheme> = {
  climbing: {
    hex: '#F59E0B',
    hexLight: '#D97706',
    iconBoxClass:
      'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:bg-amber-500/18 dark:border-amber-400/45 dark:text-amber-400',
    textAccentClass: 'text-amber-700 dark:text-amber-400',
    softCardClass:
      'bg-amber-50/70 border-amber-300/60 dark:bg-amber-950/20 dark:border-amber-500/30',
    activeChipClass:
      'bg-amber-500/15 border-amber-500 text-amber-900 dark:bg-amber-500/20 dark:border-amber-400 dark:text-amber-200',
    primaryBtnClass:
      'bg-amber-500 hover:bg-amber-600 text-slate-950 dark:bg-amber-400 dark:hover:bg-amber-300 dark:text-slate-950',
    quickBorderClass: 'border-amber-500/45 hover:border-amber-400/80',
    barBgClass: 'bg-amber-500 dark:bg-amber-400',
  },
  badminton: {
    hex: '#10B981',
    hexLight: '#059669',
    iconBoxClass:
      'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:bg-emerald-500/18 dark:border-emerald-400/45 dark:text-emerald-400',
    textAccentClass: 'text-emerald-700 dark:text-emerald-400',
    softCardClass:
      'bg-emerald-50/70 border-emerald-300/60 dark:bg-emerald-950/20 dark:border-emerald-500/30',
    activeChipClass:
      'bg-emerald-500/15 border-emerald-500 text-emerald-900 dark:bg-emerald-500/20 dark:border-emerald-400 dark:text-emerald-200',
    primaryBtnClass:
      'bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-950',
    quickBorderClass: 'border-emerald-500/45 hover:border-emerald-400/80',
    barBgClass: 'bg-emerald-500 dark:bg-emerald-400',
  },
  home: {
    hex: '#3B82F6',
    hexLight: '#2563EB',
    iconBoxClass:
      'bg-blue-500/15 border-blue-500/40 text-blue-700 dark:bg-sky-400/18 dark:border-sky-400/45 dark:text-[#A8C7FA]',
    textAccentClass: 'text-blue-700 dark:text-[#A8C7FA]',
    softCardClass:
      'bg-blue-50/70 border-blue-300/60 dark:bg-blue-950/20 dark:border-sky-400/30',
    activeChipClass:
      'bg-blue-500/15 border-blue-600 text-blue-950 dark:bg-sky-400/20 dark:border-[#A8C7FA] dark:text-[#DCEBFF]',
    primaryBtnClass:
      'bg-blue-600 hover:bg-blue-700 text-white dark:bg-[#A8C7FA] dark:hover:bg-[#BED6FB] dark:text-[#062E6F]',
    quickBorderClass: 'border-blue-500/45 hover:border-sky-400/80',
    barBgClass: 'bg-blue-600 dark:bg-[#A8C7FA]',
  },
  cycling: {
    hex: '#EC4899',
    hexLight: '#DB2777',
    iconBoxClass:
      'bg-pink-500/15 border-pink-500/40 text-pink-700 dark:bg-pink-500/18 dark:border-pink-400/45 dark:text-pink-400',
    textAccentClass: 'text-pink-700 dark:text-pink-400',
    softCardClass:
      'bg-pink-50/70 border-pink-300/60 dark:bg-pink-950/20 dark:border-pink-500/30',
    activeChipClass:
      'bg-pink-500/15 border-pink-500 text-pink-950 dark:bg-pink-500/20 dark:border-pink-400 dark:text-pink-200',
    primaryBtnClass:
      'bg-pink-600 hover:bg-pink-700 text-white dark:bg-pink-400 dark:hover:bg-pink-300 dark:text-slate-950',
    quickBorderClass: 'border-pink-500/45 hover:border-pink-400/80',
    barBgClass: 'bg-pink-500 dark:bg-pink-400',
  },
};

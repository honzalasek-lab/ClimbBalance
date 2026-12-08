import React, { useState } from 'react';
import { X } from 'lucide-react';
import { AnatomyMap } from './AnatomyMap';
import { SportVectorIcon } from './SportVectorIcon';
import { SPORT_VISUAL_THEMES } from '../data/sportThemes';
import {
  AnatomyMapMode,
  JointTendonId,
  JointTendonStats,
  MuscleGroupId,
  MuscleStats,
  RecoverySummary,
  WorkoutEntry,
} from '../types/training';
import { formatCzShortDate, getSportLabel } from '../utils/calculations';

interface RecoveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  recovery: RecoverySummary;
  muscleStats: Record<MuscleGroupId, MuscleStats>;
  jointStats: Record<JointTendonId, JointTendonStats>;
  recentWorkouts: WorkoutEntry[];
  onSelectMuscle: (id: MuscleGroupId) => void;
  onSelectJoint: (id: JointTendonId) => void;
}

export const RecoveryModal: React.FC<RecoveryModalProps> = ({
  isOpen,
  onClose,
  recovery,
  muscleStats,
  jointStats,
  recentWorkouts,
  onSelectMuscle,
  onSelectJoint,
}) => {
  const [mapMode, setMapMode] = useState<AnatomyMapMode>('all');

  if (!isOpen) return null;

  const badgeTone = (level: 'low' | 'moderate' | 'high') => {
    if (level === 'high') return 'text-red-600 dark:text-[#F87171]';
    if (level === 'moderate') return 'text-amber-600 dark:text-[#FBBF24]';
    return 'text-emerald-700 dark:text-[#4ADE80]';
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-surface border border-line-strong p-5 pb-8 text-ink space-y-5 shadow-2xl"
      >
        <div className="mx-auto h-1.5 w-10 rounded-full bg-line-strong sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-ink-muted">Orientační fyziologický přehled</p>
            <h2 className="text-xl font-bold tracking-tight text-ink">
              Podrobná regenerace, svaly &amp; šlachy
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zavřít okno regenerace"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-elevated text-ink hover:bg-elevated-hover transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Recommendation */}
        <div
          className={`rounded-2xl p-4 border ${
            recovery.overallLevel === 'conservative'
              ? 'bg-red-50 border-red-400/50 dark:bg-[#2A1B1C] dark:border-[#EF4444]/35'
              : recovery.overallLevel === 'caution'
                ? 'bg-orange-50 border-orange-400/50 dark:bg-[#281B0E] dark:border-[#F97316]/35'
                : recovery.overallLevel === 'active'
                  ? 'bg-lime-50 border-lime-500/50 dark:bg-[#1A2809] dark:border-[#84CC16]/35'
                  : 'bg-emerald-50 border-emerald-500/45 dark:bg-[#0F2517] dark:border-[#16A34A]/35'
          }`}
        >
          <div className="text-xs font-semibold text-ink-secondary">Aktuální doporučení</div>
          <div className="mt-1 text-lg font-bold text-ink">{recovery.headline}</div>
          <p className="mt-1 text-sm text-ink-secondary leading-relaxed">{recovery.summaryText}</p>
          <ul className="mt-2.5 space-y-1 text-xs text-ink-secondary">
            {recovery.recommendations.map((rec, i) => (
              <li key={i}>• {rec}</li>
            ))}
          </ul>
          <div className="mt-3 pt-3 border-t border-line grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl bg-surface/85 dark:bg-[#0E1113]/55 border border-line p-2.5 space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">Pauza na regeneraci</span>
                <span className="font-mono-tabular font-bold text-ink">
                  {recovery.pauseRecommendation.windowHoursLabel}
                </span>
              </div>
              <p className="text-[11px] text-ink-secondary leading-snug">
                {recovery.pauseRecommendation.detail}
              </p>
            </div>
            <div className="rounded-xl bg-surface/85 dark:bg-[#0E1113]/55 border border-line p-2.5 space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">Spánek pro regeneraci</span>
                <span className="font-mono-tabular font-bold text-accent">
                  Cíl {recovery.sleepAssessment.recommendedLabel}
                </span>
              </div>
              <p className="text-[11px] text-ink-secondary leading-snug">
                {recovery.sleepAssessment.detail}
              </p>
            </div>
          </div>
        </div>

        {/* 3 Pillar Cards: Grip, Legs, Overall Fatigue */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-inset border border-line p-3.5 space-y-1">
            <div className="text-xs text-ink-muted">Úchop a předloktí</div>
            <div className={`text-sm font-bold ${badgeTone(recovery.gripAndForearms.level)}`}>
              {recovery.gripAndForearms.label}
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              {recovery.gripAndForearms.detail}
            </p>
          </div>

          <div className="rounded-2xl bg-inset border border-line p-3.5 space-y-1">
            <div className="text-xs text-ink-muted">Nohy a odrazy</div>
            <div className={`text-sm font-bold ${badgeTone(recovery.legsAndRebounds.level)}`}>
              {recovery.legsAndRebounds.label}
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              {recovery.legsAndRebounds.detail}
            </p>
          </div>

          <div className="rounded-2xl bg-inset border border-line p-3.5 space-y-1">
            <div className="text-xs text-ink-muted">Celková únava &amp; spánek</div>
            <div
              className={`text-sm font-bold ${badgeTone(
                recovery.neuromuscularAndSystemic.level
              )}`}
            >
              {recovery.neuromuscularAndSystemic.label}
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              Spánek: {recovery.neuromuscularAndSystemic.latestSleep ?? '—'} h (norma{' '}
              {String(recovery.sleepAssessment.baselineHours).replace('.', ',')} h) · Cíl{' '}
              {recovery.sleepAssessment.recommendedLabel} · Únava:{' '}
              {recovery.neuromuscularAndSystemic.latestFatigue ?? '—'}/5
            </p>
          </div>
        </div>

        {/* Post-Activity Stretching (shown when appropriate after recent activity) */}
        {recovery.stretching?.suitable && (
          <div className="rounded-2xl bg-inset border border-accent/35 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-semibold text-accent">
                {recovery.stretching.headline}
              </div>
              <span className="text-[11px] font-mono-tabular text-ink-muted">
                před {recovery.stretching.hoursAgo} h
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {recovery.stretching.tips.map((tip, i) => (
                <div
                  key={i}
                  className="rounded-xl bg-surface border border-line p-3 text-xs space-y-1"
                >
                  <div className="font-semibold text-ink">{tip.target}</div>
                  <div className="text-ink-muted leading-snug">{tip.exercise}</div>
                  <div className="font-mono-tabular text-[11px] text-accent">{tip.dosage}</div>
                </div>
              ))}
            </div>
            {recovery.stretching.safetyNote && (
              <p className="rounded-xl bg-red-50 border border-red-400/50 text-red-800 dark:bg-[#2A1B1C]/70 dark:border-[#EF4444]/30 dark:text-[#FECACA] px-3 py-2 text-xs">
                {recovery.stretching.safetyNote}
              </p>
            )}
          </div>
        )}

        {/* Interactive 48h Map with Svaly / Klouby / Vše */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-ink">
              Anatomická mapa posledních 48 hodin
            </h3>
            <div className="flex items-center gap-1 rounded-xl bg-inset p-1 border border-line">
              {(
                [
                  { id: 'fatigue_48h', label: 'Svaly' },
                  { id: 'joints', label: 'Klouby' },
                  { id: 'all', label: 'Vše' },
                ] as { id: AnatomyMapMode; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setMapMode(t.id)}
                  className={`min-h-[38px] rounded-lg px-3 text-xs font-medium transition-colors ${
                    mapMode === t.id
                      ? 'bg-accent text-accent-fg font-semibold'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <AnatomyMap
            mode={mapMode}
            muscleStats={muscleStats}
            jointStats={jointStats}
            onSelectMuscle={onSelectMuscle}
            onSelectJoint={onSelectJoint}
            compact
          />
        </div>

        {/* 5 Dimensions & Morning Joint State */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl bg-inset border border-line p-4 space-y-2">
            <h4 className="text-sm font-semibold text-ink">
              Stav kloubů a šlach (48 h + check-in)
            </h4>
            <div className="space-y-1.5">
              {Object.values(jointStats).map((j) => {
                const loadZone =
                  j.loadZone48h ??
                  (j.recentLoad48h >= 70
                    ? 'high'
                    : j.recentLoad48h >= 40
                      ? 'moderate'
                      : j.recentLoad48h >= 15
                        ? 'light'
                        : 'rested');

                let colorClass = 'text-ink-muted';
                let statusText = 'Nevyplněno';

                if (j.checkInStatus === 'pain') {
                  colorClass = 'text-red-600 dark:text-[#EB5C52]';
                  statusText = 'Bolí';
                } else if (j.checkInStatus === 'sensitive') {
                  colorClass =
                    j.recentLoad48h >= 50
                      ? 'text-red-600 dark:text-[#EB5C52]'
                      : 'text-orange-600 dark:text-[#EF9D3E]';
                  statusText = j.recentLoad48h >= 50 ? 'Citlivé + zátěž' : 'Citlivé';
                } else if (loadZone === 'high') {
                  colorClass = 'text-red-600 dark:text-[#EB5C52]';
                  statusText = 'Přetížení';
                } else if (loadZone === 'moderate') {
                  colorClass = 'text-orange-600 dark:text-[#EF9D3E]';
                  statusText = 'Výrazná zátěž';
                } else if (loadZone === 'light') {
                  colorClass = 'text-amber-700 dark:text-[#E0BE5E]';
                  statusText = 'Mírná zátěž';
                } else if (j.checkInStatus === 'ok') {
                  colorClass = 'text-emerald-700 dark:text-[#4ADE80]';
                  statusText = 'OK';
                }

                return (
                  <button
                    key={j.id}
                    type="button"
                    onClick={() => onSelectJoint(j.id)}
                    className="w-full min-h-[40px] flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs hover:bg-elevated/70 transition-colors text-left"
                  >
                    <span className="text-ink font-medium">{j.name}</span>
                    <span className={`font-semibold font-mono-tabular ${colorClass}`}>
                      {statusText} · {j.recentLoad48h}/100
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-inset border border-line p-4 space-y-2">
            <h4 className="text-sm font-semibold text-ink">
              Historie zátěže (poslední jednotky)
            </h4>
            {recentWorkouts.length === 0 ? (
              <p className="text-xs text-ink-muted">Zatím žádné zapsané jednotky.</p>
            ) : (
              <div className="divide-y divide-line">
                {recentWorkouts.slice(0, 5).map((w) => {
                  const spTheme = SPORT_VISUAL_THEMES[w.sport];
                  return (
                    <div
                      key={w.id}
                      className="flex items-center justify-between gap-2.5 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${spTheme.iconBoxClass}`}
                        >
                          <SportVectorIcon sport={w.sport} className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className={`font-bold truncate ${spTheme.textAccentClass}`}>
                            {getSportLabel(w.sport)}
                          </div>
                          <div className="text-ink-muted">
                            {formatCzShortDate(w.date)} · {w.durationMin} min
                          </div>
                        </div>
                      </div>
                      <div className="font-mono-tabular text-right shrink-0">
                        <div className={`font-bold ${spTheme.textAccentClass}`}>{w.au} AU</div>
                        <div className="text-ink-muted">RPE {w.rpe}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <p className="text-[11px] text-ink-muted leading-relaxed">
          Upozornění: Všechny údaje regenerace jsou orientační model vycházející ze zapsaných
          tréninků, spánku a subjektivních check-inů. Nejde o přímé biologické měření obnovy
          tkání.
        </p>
      </div>
    </div>
  );
};

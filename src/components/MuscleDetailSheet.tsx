import React from 'react';
import { X } from 'lucide-react';
import { SYMPTOM_AREA_LABELS } from '../data/physiology';
import { SPORT_VISUAL_THEMES } from '../data/sportThemes';
import { JointTendonStats, MuscleStats, SportType } from '../types/training';
import { formatCzShortDate, formatRelativeHours, getSportLabel } from '../utils/calculations';

interface MuscleDetailSheetProps {
  muscle: MuscleStats | null;
  joint: JointTendonStats | null;
  onClose: () => void;
}

export const MuscleDetailSheet: React.FC<MuscleDetailSheetProps> = ({
  muscle,
  joint,
  onClose,
}) => {
  if (!muscle && !joint) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-surface border border-line-strong p-5 pb-8 text-ink shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line-strong sm:hidden" />

        {muscle && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-ink-muted">{muscle.latinName}</p>
                <h3 className="text-xl font-bold tracking-tight text-ink">
                  {muscle.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Zavřít detail"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-elevated text-ink hover:bg-elevated-hover transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Key Metrics Grid */}
            {(() => {
              const pDays = muscle.periodDays || 7;
              const pTag = pDays === 365 ? '1r' : `${pDays}d`;
              const pVolume = muscle.weightedVolumePeriod ?? muscle.weightedVolume7d;
              const pDirect = muscle.directSetsPeriod ?? muscle.directSets7d;
              const pIndirect = muscle.indirectSetsPeriod ?? muscle.indirectSets7d;
              return (
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-2xl bg-inset border border-line p-3">
                    <div className="text-[11px] text-ink-muted">Vážený objem ({pTag})</div>
                    <div className="mt-1 text-xl font-bold font-mono-tabular text-ink">
                      {pVolume}
                    </div>
                    <div className="text-[11px] text-ink-muted">ekv. sérií</div>
                  </div>
                  <div className="rounded-2xl bg-inset border border-line p-3">
                    <div className="text-[11px] text-ink-muted">Přímé / Nepřímé ({pTag})</div>
                    <div className="mt-1 text-xl font-bold font-mono-tabular text-ink">
                      {pDirect} / {pIndirect}
                    </div>
                    <div className="text-[11px] text-ink-muted">sérií</div>
                  </div>
                  <div className="rounded-2xl bg-inset border border-line p-3">
                    <div className="text-[11px] text-ink-muted">Zátěž za 48 h</div>
                    <div className="mt-1 text-xl font-bold font-mono-tabular text-ink">
                      {muscle.weightedVolume48h}
                    </div>
                    <div className="text-[11px] text-ink-muted">
                      {muscle.directSets48h}př · {muscle.indirectSets48h}nepř
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Last loaded + Orientation recovery */}
            <div className="rounded-2xl bg-inset border border-line p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-ink-muted">Poslední zatížení</span>
                <span className="font-mono-tabular font-medium text-ink">
                  {formatRelativeHours(muscle.hoursSinceLastLoad)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="text-ink-muted">Orientační stav obnovy</span>
                <span
                  className={`font-semibold text-right ${
                    muscle.fatigue48hZone === 'high'
                      ? 'text-red-600 dark:text-[#F87171]'
                      : muscle.fatigue48hZone === 'moderate'
                        ? 'text-orange-600 dark:text-[#EF9D3E]'
                        : muscle.fatigue48hZone === 'light'
                          ? 'text-amber-700 dark:text-[#E0BE5E]'
                          : 'text-emerald-700 dark:text-[#5D8466]'
                  }`}
                >
                  {muscle.orientationRecoveryLabel}
                </span>
              </div>
            </div>

            {/* Sport Breakdown */}
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-ink">
                Zátěž z jednotlivých sportů (
                {muscle.periodDays === 365 ? '1 rok' : `${muscle.periodDays || 7} dní`})
              </h4>
              <div className="rounded-2xl bg-inset border border-line p-3.5 space-y-2">
                {(['climbing', 'badminton', 'home', 'cycling'] as SportType[]).map((sp) => {
                  const breakdown = muscle.sportBreakdownPeriod ?? muscle.sportBreakdown7d;
                  const totalVol = muscle.weightedVolumePeriod ?? muscle.weightedVolume7d;
                  const val = breakdown[sp] || 0;
                  const maxVal = Math.max(1, totalVol);
                  const pct = Math.min(100, Math.round((val / maxVal) * 100));
                  const spTheme = SPORT_VISUAL_THEMES[sp];
                  return (
                    <div key={sp} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className={`font-semibold ${spTheme.textAccentClass}`}>
                          {getSportLabel(sp)}
                        </span>
                        <span className="font-mono-tabular font-medium text-ink">{val} v.s.</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-surface overflow-hidden">
                        <div
                          className={`h-full rounded-full ${spTheme.barBgClass}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Subjective complaints */}
            <div className="space-y-1.5">
              <h4 className="text-sm font-semibold text-ink">
                Subjektivní obtíže v okolí partie
              </h4>
              {muscle.relatedSymptoms.length > 0 ? (
                <div className="rounded-2xl bg-red-50 border border-red-400/50 text-red-800 dark:bg-[#2A1B1C] dark:border-[#EF4444]/30 dark:text-[#FECACA] p-3 text-xs">
                  {muscle.relatedSymptoms.map((s, idx) => (
                    <div key={idx}>
                      {SYMPTOM_AREA_LABELS[s.area]}:{' '}
                      <span className="font-semibold">
                        {s.severity === 'pain' ? 'Bolí' : 'Citlivé'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-ink-muted">
                  Žádné aktivní obtíže v posledním check-inu (48 h) pro související oblasti.
                </p>
              )}
            </div>

            {/* Recommendation */}
            <div className="rounded-2xl bg-accent-soft border border-accent/35 p-3.5">
              <div className="text-xs font-semibold text-accent mb-1">
                Praktické doporučení
              </div>
              <p className="text-sm text-ink leading-relaxed">{muscle.recommendation}</p>
            </div>

            {/* History */}
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-ink">Historie partie</h4>
              {muscle.historyEvents.length === 0 ? (
                <p className="text-xs text-ink-muted">Zatím žádné tréninky s touto partií.</p>
              ) : (
                <div className="divide-y divide-line rounded-2xl bg-inset border border-line">
                  {muscle.historyEvents.slice(0, 6).map((ev) => (
                    <div
                      key={ev.workoutId}
                      className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <span className={`font-semibold ${SPORT_VISUAL_THEMES[ev.sport].textAccentClass}`}>
                          {getSportLabel(ev.sport)}
                        </span>
                        <span className="text-ink-muted"> · {formatCzShortDate(ev.date)}</span>
                      </div>
                      <div className="font-mono-tabular text-ink-secondary">
                        {ev.weightedSets} v.s. · RPE {ev.rpe}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {joint && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-ink-muted">{joint.subLabel}</p>
                <h3 className="text-xl font-bold tracking-tight text-ink">
                  {joint.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Zavřít detail"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-elevated text-ink hover:bg-elevated-hover transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-inset border border-line p-3">
                <div className="text-[11px] text-ink-muted">Ranní stav</div>
                <div
                  className={`mt-1 text-base font-bold ${
                    joint.checkInStatus === 'pain'
                      ? 'text-red-600 dark:text-[#F87171]'
                      : joint.checkInStatus === 'sensitive'
                        ? 'text-amber-600 dark:text-[#FBBF24]'
                        : joint.checkInStatus === 'ok'
                          ? 'text-emerald-700 dark:text-[#4ADE80]'
                          : 'text-ink-muted'
                  }`}
                >
                  {joint.checkInStatus === 'ok'
                    ? 'OK'
                    : joint.checkInStatus === 'sensitive'
                      ? 'Citlivé'
                      : joint.checkInStatus === 'pain'
                        ? 'Bolí'
                        : 'Nevyplněno'}
                </div>
              </div>
              <div className="rounded-2xl bg-inset border border-line p-3">
                <div className="text-[11px] text-ink-muted">Zátěž šlach (48 h)</div>
                <div
                  className={`mt-1 text-xl font-bold font-mono-tabular ${
                    joint.loadZone48h === 'high'
                      ? 'text-red-600 dark:text-[#EB5C52]'
                      : joint.loadZone48h === 'moderate'
                        ? 'text-orange-600 dark:text-[#EF9D3E]'
                        : joint.loadZone48h === 'light'
                          ? 'text-amber-700 dark:text-[#E0BE5E]'
                          : 'text-emerald-700 dark:text-[#4ADE80]'
                  }`}
                >
                  {joint.recentLoad48h}/100
                </div>
                <div className="text-[11px] text-ink-muted">
                  {joint.loadZone48h === 'high'
                    ? 'Přetížení (48–72 h)'
                    : joint.loadZone48h === 'moderate'
                      ? 'Výrazná zátěž'
                      : joint.loadZone48h === 'light'
                        ? 'Mírná zátěž'
                        : 'Klidový stav'}
                </div>
              </div>
              <div className="rounded-2xl bg-inset border border-line p-3">
                <div className="text-[11px] text-ink-muted">Hlášení v řadě</div>
                <div className="mt-1 text-xl font-bold font-mono-tabular text-ink">
                  {joint.consecutiveDaysReported} d
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-accent-soft border border-accent/35 p-3.5">
              <div className="text-xs font-semibold text-accent mb-1">
                Doporučení pro šlachy a kloub
              </div>
              <p className="text-sm text-ink leading-relaxed">{joint.recommendation}</p>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-ink">
                Časová osa zátěže a obtíží
              </h4>
              {joint.historyEvents.length === 0 ? (
                <p className="text-xs text-ink-muted">Zatím bez záznamů pro tuto strukturu.</p>
              ) : (
                <div className="divide-y divide-line rounded-2xl bg-inset border border-line">
                  {joint.historyEvents.map((ev, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                    >
                      <span
                        className={
                          ev.type === 'checkin'
                            ? ev.severity === 'pain'
                              ? 'text-red-600 dark:text-[#F87171] font-medium'
                              : 'text-amber-600 dark:text-[#FBBF24] font-medium'
                            : 'text-ink'
                        }
                      >
                        {ev.label}
                      </span>
                      <span className="font-mono-tabular text-ink-muted">
                        {formatCzShortDate(ev.date)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

import React from 'react';
import { X } from 'lucide-react';
import { SYMPTOM_AREA_LABELS } from '../data/physiology';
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
        className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#171B1F] border border-white/[0.1] p-5 pb-8 text-[#E6E9ED] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/20 sm:hidden" />

        {muscle && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-[#9BA3AF]">{muscle.latinName}</p>
                <h3 className="text-xl font-bold tracking-tight text-[#E6E9ED]">
                  {muscle.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Zavřít detail"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-[#222830] text-[#E6E9ED] hover:bg-[#2B323C] transition-colors"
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
                  <div className="rounded-2xl bg-[#111518] border border-white/[0.06] p-3">
                    <div className="text-[11px] text-[#9BA3AF]">Vážený objem ({pTag})</div>
                    <div className="mt-1 text-xl font-bold font-mono-tabular text-[#E6E9ED]">
                      {pVolume}
                    </div>
                    <div className="text-[11px] text-[#9BA3AF]">ekv. sérií</div>
                  </div>
                  <div className="rounded-2xl bg-[#111518] border border-white/[0.06] p-3">
                    <div className="text-[11px] text-[#9BA3AF]">Přímé / Nepřímé ({pTag})</div>
                    <div className="mt-1 text-xl font-bold font-mono-tabular text-[#E6E9ED]">
                      {pDirect} / {pIndirect}
                    </div>
                    <div className="text-[11px] text-[#9BA3AF]">sérií</div>
                  </div>
              <div className="rounded-2xl bg-[#111518] border border-white/[0.06] p-3">
                <div className="text-[11px] text-[#9BA3AF]">Zátěž za 48 h</div>
                <div className="mt-1 text-xl font-bold font-mono-tabular text-[#E6E9ED]">
                  {muscle.weightedVolume48h}
                </div>
                <div className="text-[11px] text-[#9BA3AF]">
                  {muscle.directSets48h}př · {muscle.indirectSets48h}nepř
                </div>
              </div>
                </div>
              );
            })()}

            {/* Last loaded + Orientation recovery */}
            <div className="rounded-2xl bg-[#111518] border border-white/[0.06] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#9BA3AF]">Poslední zatížení</span>
                <span className="font-mono-tabular font-medium text-[#E6E9ED]">
                  {formatRelativeHours(muscle.hoursSinceLastLoad)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="text-[#9BA3AF]">Orientační stav obnovy</span>
                <span
                  className={`font-medium text-right ${
                    muscle.fatigue48hZone === 'high'
                      ? 'text-[#F87171]'
                      : muscle.fatigue48hZone === 'moderate'
                        ? 'text-[#EF9D3E]'
                        : muscle.fatigue48hZone === 'light'
                          ? 'text-[#E0BE5E]'
                          : 'text-[#5D8466]'
                  }`}
                >
                  {muscle.orientationRecoveryLabel}
                </span>
              </div>
            </div>

            {/* Sport Breakdown */}
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-[#E6E9ED]">
                Zátěž z jednotlivých sportů (
                {muscle.periodDays === 365 ? '1 rok' : `${muscle.periodDays || 7} dní`})
              </h4>
              <div className="rounded-2xl bg-[#111518] border border-white/[0.06] p-3.5 space-y-2">
                {(['climbing', 'badminton', 'home', 'cycling'] as SportType[]).map((sp) => {
                  const breakdown = muscle.sportBreakdownPeriod ?? muscle.sportBreakdown7d;
                  const totalVol = muscle.weightedVolumePeriod ?? muscle.weightedVolume7d;
                  const val = breakdown[sp] || 0;
                  const maxVal = Math.max(1, totalVol);
                  const pct = Math.min(100, Math.round((val / maxVal) * 100));
                  return (
                    <div key={sp} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#CBD5E1]">{getSportLabel(sp)}</span>
                        <span className="font-mono-tabular text-[#E6E9ED]">{val} v.s.</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#A8C7FA]"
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
              <h4 className="text-sm font-semibold text-[#E6E9ED]">
                Subjektivní obtíže v okolí partie
              </h4>
              {muscle.relatedSymptoms.length > 0 ? (
                <div className="rounded-2xl bg-[#2A1B1C] border border-[#EF4444]/30 p-3 text-xs text-[#FECACA]">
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
                <p className="text-xs text-[#9BA3AF]">
                  Žádné aktivní obtíže v posledním check-inu (48 h) pro související oblasti.
                </p>
              )}
            </div>

            {/* Recommendation */}
            <div className="rounded-2xl bg-[#1A2433] border border-[#A8C7FA]/25 p-3.5">
              <div className="text-xs font-semibold text-[#A8C7FA] mb-1">
                Praktické doporučení
              </div>
              <p className="text-sm text-[#E6E9ED] leading-relaxed">{muscle.recommendation}</p>
            </div>

            {/* History */}
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-[#E6E9ED]">Historie partie</h4>
              {muscle.historyEvents.length === 0 ? (
                <p className="text-xs text-[#9BA3AF]">Zatím žádné tréninky s touto partií.</p>
              ) : (
                <div className="divide-y divide-white/[0.06] rounded-2xl bg-[#111518] border border-white/[0.06]">
                  {muscle.historyEvents.slice(0, 6).map((ev) => (
                    <div
                      key={ev.workoutId}
                      className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-medium text-[#E6E9ED]">
                          {getSportLabel(ev.sport)}
                        </span>
                        <span className="text-[#9BA3AF]"> · {formatCzShortDate(ev.date)}</span>
                      </div>
                      <div className="font-mono-tabular text-[#CBD5E1]">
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
                <p className="text-xs text-[#9BA3AF]">{joint.subLabel}</p>
                <h3 className="text-xl font-bold tracking-tight text-[#E6E9ED]">
                  {joint.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Zavřít detail"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-[#222830] text-[#E6E9ED] hover:bg-[#2B323C] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-[#111518] border border-white/[0.06] p-3">
                <div className="text-[11px] text-[#9BA3AF]">Ranní stav</div>
                <div
                  className={`mt-1 text-base font-bold ${
                    joint.checkInStatus === 'pain'
                      ? 'text-[#F87171]'
                      : joint.checkInStatus === 'sensitive'
                        ? 'text-[#FBBF24]'
                        : joint.checkInStatus === 'ok'
                          ? 'text-[#4ADE80]'
                          : 'text-[#9BA3AF]'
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
              <div className="rounded-2xl bg-[#111518] border border-white/[0.06] p-3">
                <div className="text-[11px] text-[#9BA3AF]">Zátěž šlach (48 h)</div>
                <div
                  className={`mt-1 text-xl font-bold font-mono-tabular ${
                    joint.loadZone48h === 'high'
                      ? 'text-[#EB5C52]'
                      : joint.loadZone48h === 'moderate'
                        ? 'text-[#EF9D3E]'
                        : joint.loadZone48h === 'light'
                          ? 'text-[#E0BE5E]'
                          : 'text-[#4ADE80]'
                  }`}
                >
                  {joint.recentLoad48h}/100
                </div>
                <div className="text-[11px] text-[#9BA3AF]">
                  {joint.loadZone48h === 'high'
                    ? 'Přetížení (48–72 h)'
                    : joint.loadZone48h === 'moderate'
                      ? 'Výrazná zátěž'
                      : joint.loadZone48h === 'light'
                        ? 'Mírná zátěž'
                        : 'Klidový stav'}
                </div>
              </div>
              <div className="rounded-2xl bg-[#111518] border border-white/[0.06] p-3">
                <div className="text-[11px] text-[#9BA3AF]">Hlášení v řadě</div>
                <div className="mt-1 text-xl font-bold font-mono-tabular text-[#E6E9ED]">
                  {joint.consecutiveDaysReported} d
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#1A2433] border border-[#A8C7FA]/25 p-3.5">
              <div className="text-xs font-semibold text-[#A8C7FA] mb-1">
                Doporučení pro šlachy a kloub
              </div>
              <p className="text-sm text-[#E6E9ED] leading-relaxed">{joint.recommendation}</p>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-[#E6E9ED]">
                Časová osa zátěže a obtíží
              </h4>
              {joint.historyEvents.length === 0 ? (
                <p className="text-xs text-[#9BA3AF]">Zatím bez záznamů pro tuto strukturu.</p>
              ) : (
                <div className="divide-y divide-white/[0.06] rounded-2xl bg-[#111518] border border-white/[0.06]">
                  {joint.historyEvents.map((ev, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                    >
                      <span
                        className={
                          ev.type === 'checkin'
                            ? ev.severity === 'pain'
                              ? 'text-[#F87171] font-medium'
                              : 'text-[#FBBF24] font-medium'
                            : 'text-[#E6E9ED]'
                        }
                      >
                        {ev.label}
                      </span>
                      <span className="font-mono-tabular text-[#9BA3AF]">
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

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { AnatomyMap } from './AnatomyMap';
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
    if (level === 'high') return 'text-[#F87171]';
    if (level === 'moderate') return 'text-[#FBBF24]';
    return 'text-[#4ADE80]';
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#171B1F] border border-white/[0.1] p-5 pb-8 text-[#E6E9ED] space-y-5"
      >
        <div className="mx-auto h-1.5 w-10 rounded-full bg-white/20 sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-[#9BA3AF]">Orientační fyziologický přehled</p>
            <h2 className="text-xl font-bold tracking-tight">
              Podrobná regenerace, svaly & šlachy
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zavřít okno regenerace"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-[#222830] text-[#E6E9ED]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Recommendation */}
        <div
          className={`rounded-2xl p-4 border ${
            recovery.overallLevel === 'conservative'
              ? 'bg-[#2A1B1C] border-[#EF4444]/35'
              : recovery.overallLevel === 'caution'
                ? 'bg-[#281B0E] border-[#F97316]/35'
                : recovery.overallLevel === 'active'
                  ? 'bg-[#1A2809] border-[#84CC16]/35'
                  : 'bg-[#0F2517] border-[#16A34A]/35'
          }`}
        >
          <div className="text-xs font-semibold text-[#CBD5E1]">Aktuální doporučení</div>
          <div className="mt-1 text-lg font-bold text-[#E6E9ED]">{recovery.headline}</div>
          <p className="mt-1 text-sm text-[#CBD5E1] leading-relaxed">{recovery.summaryText}</p>
          <ul className="mt-2.5 space-y-1 text-xs text-[#CBD5E1]">
            {recovery.recommendations.map((rec, i) => (
              <li key={i}>• {rec}</li>
            ))}
          </ul>
          <div className="mt-3 pt-3 border-t border-white/[0.1] grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl bg-[#0E1113]/55 border border-white/[0.07] p-2.5 space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#9BA3AF]">Pauza na regeneraci</span>
                <span className="font-mono-tabular font-bold text-[#E6E9ED]">
                  {recovery.pauseRecommendation.windowHoursLabel}
                </span>
              </div>
              <p className="text-[11px] text-[#CBD5E1] leading-snug">
                {recovery.pauseRecommendation.detail}
              </p>
            </div>
            <div className="rounded-xl bg-[#0E1113]/55 border border-white/[0.07] p-2.5 space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#9BA3AF]">Spánek pro regeneraci</span>
                <span className="font-mono-tabular font-bold text-[#A8C7FA]">
                  Cíl {recovery.sleepAssessment.recommendedLabel}
                </span>
              </div>
              <p className="text-[11px] text-[#CBD5E1] leading-snug">
                {recovery.sleepAssessment.detail}
              </p>
            </div>
          </div>
        </div>

        {/* 3 Pillar Cards: Grip, Legs, Overall Fatigue */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#111518] border border-white/[0.06] p-3.5 space-y-1">
            <div className="text-xs text-[#9BA3AF]">Úchop a předloktí</div>
            <div className={`text-sm font-bold ${badgeTone(recovery.gripAndForearms.level)}`}>
              {recovery.gripAndForearms.label}
            </div>
            <p className="text-xs text-[#9BA3AF] leading-relaxed">
              {recovery.gripAndForearms.detail}
            </p>
          </div>

          <div className="rounded-2xl bg-[#111518] border border-white/[0.06] p-3.5 space-y-1">
            <div className="text-xs text-[#9BA3AF]">Nohy a odrazy</div>
            <div className={`text-sm font-bold ${badgeTone(recovery.legsAndRebounds.level)}`}>
              {recovery.legsAndRebounds.label}
            </div>
            <p className="text-xs text-[#9BA3AF] leading-relaxed">
              {recovery.legsAndRebounds.detail}
            </p>
          </div>

          <div className="rounded-2xl bg-[#111518] border border-white/[0.06] p-3.5 space-y-1">
            <div className="text-xs text-[#9BA3AF]">Celková únava & spánek</div>
            <div
              className={`text-sm font-bold ${badgeTone(
                recovery.neuromuscularAndSystemic.level
              )}`}
            >
              {recovery.neuromuscularAndSystemic.label}
            </div>
            <p className="text-xs text-[#9BA3AF] leading-relaxed">
              Spánek: {recovery.neuromuscularAndSystemic.latestSleep ?? '—'} h (norma{' '}
              {String(recovery.sleepAssessment.baselineHours).replace('.', ',')} h) · Cíl{' '}
              {recovery.sleepAssessment.recommendedLabel} · Únava:{' '}
              {recovery.neuromuscularAndSystemic.latestFatigue ?? '—'}/5
            </p>
          </div>
        </div>

        {/* Post-Activity Stretching (shown when appropriate after recent activity) */}
        {recovery.stretching?.suitable && (
          <div className="rounded-2xl bg-[#111518] border border-[#A8C7FA]/25 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-semibold text-[#A8C7FA]">
                {recovery.stretching.headline}
              </div>
              <span className="text-[11px] font-mono-tabular text-[#9BA3AF]">
                před {recovery.stretching.hoursAgo} h
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {recovery.stretching.tips.map((tip, i) => (
                <div
                  key={i}
                  className="rounded-xl bg-[#171B1F] border border-white/[0.06] p-3 text-xs space-y-1"
                >
                  <div className="font-semibold text-[#E6E9ED]">{tip.target}</div>
                  <div className="text-[#9BA3AF] leading-snug">{tip.exercise}</div>
                  <div className="font-mono-tabular text-[11px] text-[#A8C7FA]">{tip.dosage}</div>
                </div>
              ))}
            </div>
            {recovery.stretching.safetyNote && (
              <p className="rounded-xl bg-[#2A1B1C]/70 border border-[#EF4444]/30 px-3 py-2 text-xs text-[#FECACA]">
                {recovery.stretching.safetyNote}
              </p>
            )}
          </div>
        )}

        {/* Interactive 48h Map with Svaly / Klouby / Vše */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#E6E9ED]">
              Anatomická mapa posledních 48 hodin
            </h3>
            <div className="flex items-center gap-1 rounded-xl bg-[#111518] p-1 border border-white/[0.06]">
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
                      ? 'bg-[#A8C7FA] text-[#062E6F] font-semibold'
                      : 'text-[#9BA3AF] hover:text-[#E6E9ED]'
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
          <div className="rounded-2xl bg-[#111518] border border-white/[0.06] p-4 space-y-2">
            <h4 className="text-sm font-semibold text-[#E6E9ED]">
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

                let colorClass = 'text-[#9BA3AF]';
                let statusText = 'Nevyplněno';

                if (j.checkInStatus === 'pain') {
                  colorClass = 'text-[#EB5C52]';
                  statusText = 'Bolí';
                } else if (j.checkInStatus === 'sensitive') {
                  colorClass = j.recentLoad48h >= 50 ? 'text-[#EB5C52]' : 'text-[#EF9D3E]';
                  statusText = j.recentLoad48h >= 50 ? 'Citlivé + zátěž' : 'Citlivé';
                } else if (loadZone === 'high') {
                  colorClass = 'text-[#EB5C52]';
                  statusText = 'Přetížení';
                } else if (loadZone === 'moderate') {
                  colorClass = 'text-[#EF9D3E]';
                  statusText = 'Výrazná zátěž';
                } else if (loadZone === 'light') {
                  colorClass = 'text-[#E0BE5E]';
                  statusText = 'Mírná zátěž';
                } else if (j.checkInStatus === 'ok') {
                  colorClass = 'text-[#4ADE80]';
                  statusText = 'OK';
                }

                return (
                  <button
                    key={j.id}
                    type="button"
                    onClick={() => onSelectJoint(j.id)}
                    className="w-full min-h-[40px] flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs hover:bg-white/[0.04] transition-colors text-left"
                  >
                    <span className="text-[#E6E9ED] font-medium">{j.name}</span>
                    <span className={`font-medium font-mono-tabular ${colorClass}`}>
                      {statusText} · {j.recentLoad48h}/100
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-[#111518] border border-white/[0.06] p-4 space-y-2">
            <h4 className="text-sm font-semibold text-[#E6E9ED]">
              Historie zátěže (poslední jednotky)
            </h4>
            {recentWorkouts.length === 0 ? (
              <p className="text-xs text-[#9BA3AF]">Zatím žádné zapsané jednotky.</p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {recentWorkouts.slice(0, 5).map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between py-2 text-xs"
                  >
                    <div>
                      <div className="font-medium text-[#E6E9ED]">{getSportLabel(w.sport)}</div>
                      <div className="text-[#9BA3AF]">
                        {formatCzShortDate(w.date)} · {w.durationMin} min
                      </div>
                    </div>
                    <div className="font-mono-tabular text-right text-[#CBD5E1]">
                      <div>{w.au} AU</div>
                      <div className="text-[#9BA3AF]">RPE {w.rpe}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <p className="text-[11px] text-[#9BA3AF] leading-relaxed">
          Upozornění: Všechny údaje regenerace jsou orientační model vycházející ze zapsaných
          tréninků, spánku a subjektivních check-inů. Nejde o přímé biologické měření obnovy
          tkání.
        </p>
      </div>
    </div>
  );
};

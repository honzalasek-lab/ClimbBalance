import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Wind,
  X,
} from 'lucide-react';
import {
  MobilityPhase,
  SPORT_MOBILITY_PROTOCOLS,
  getSportMobilitySafetyNote,
} from '../data/mobilityProtocols';
import { SPORT_VISUAL_THEMES } from '../data/sportThemes';
import {
  AppSettings,
  JointTendonId,
  JointTendonStats,
  SportType,
  WorkoutEntry,
} from '../types/training';
import { getSportLabel } from '../utils/calculations';
import { playTimerChime, triggerHaptic, unlockAudio } from '../utils/hapticsAndAudio';
import { SportVectorIcon } from './SportVectorIcon';

interface PostWorkoutMobilityModalProps {
  sport: SportType;
  initialPhase?: MobilityPhase;
  completedWorkout?: WorkoutEntry | null;
  allowSportSwitch?: boolean;
  enabledSports: SportType[];
  settings: AppSettings;
  jointStats: Record<JointTendonId, JointTendonStats>;
  onClose: () => void;
}

export const PostWorkoutMobilityModal: React.FC<PostWorkoutMobilityModalProps> = ({
  sport,
  initialPhase = 'stretch',
  completedWorkout = null,
  allowSportSwitch = false,
  enabledSports,
  settings,
  jointStats,
  onClose,
}) => {
  const [selectedSport, setSelectedSport] = useState<SportType>(sport);
  const [phase, setPhase] = useState<MobilityPhase>(initialPhase);
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [activeTimerItemId, setActiveTimerItemId] = useState<string | null>(null);
  const [timerEndAtMs, setTimerEndAtMs] = useState<number | null>(null);
  const [timerLeftSec, setTimerLeftSec] = useState<number>(0);

  const protocol = SPORT_MOBILITY_PROTOCOLS[selectedSport];
  const spTheme = SPORT_VISUAL_THEMES[selectedSport];
  const items = phase === 'warmup' ? protocol.warmupItems : protocol.stretchItems;
  const safetyNote = getSportMobilitySafetyNote(selectedSport, jointStats);

  const completedCount = items.filter((it) => checkedIds[it.id]).length;
  const allDone = items.length > 0 && completedCount === items.length;

  // Drift-free stretch countdown synced against wall clock
  useEffect(() => {
    if (timerEndAtMs === null) return;
    const tick = () => {
      const rem = Math.ceil((timerEndAtMs - Date.now()) / 1000);
      if (rem <= 0) {
        setTimerEndAtMs(null);
        setTimerLeftSec(0);
        playTimerChime(settings.soundEnabled, settings.timerSound ?? 'stopwatch');
        triggerHaptic('timer', settings.timerVibrateEnabled ?? settings.hapticsEnabled);
        if (activeTimerItemId) {
          setCheckedIds((prev) => ({ ...prev, [activeTimerItemId]: true }));
        }
        setActiveTimerItemId(null);
      } else {
        setTimerLeftSec(rem);
      }
    };
    tick();
    const interval = window.setInterval(tick, 200);
    return () => window.clearInterval(interval);
  }, [
    timerEndAtMs,
    activeTimerItemId,
    settings.soundEnabled,
    settings.timerSound,
    settings.timerVibrateEnabled,
    settings.hapticsEnabled,
  ]);

  const stopStretchTimer = () => {
    setTimerEndAtMs(null);
    setTimerLeftSec(0);
    setActiveTimerItemId(null);
  };

  const toggleItemTimer = (itemId: string, durationSec: number) => {
    unlockAudio();
    triggerHaptic('tap', settings.hapticsEnabled);
    if (activeTimerItemId === itemId && timerEndAtMs !== null) {
      stopStretchTimer();
      return;
    }
    setActiveTimerItemId(itemId);
    setTimerLeftSec(durationSec);
    setTimerEndAtMs(Date.now() + durationSec * 1000);
  };

  const toggleCheck = (itemId: string) => {
    triggerHaptic('tap', settings.hapticsEnabled);
    setCheckedIds((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const handlePhaseChange = (nextPhase: MobilityPhase) => {
    triggerHaptic('tap', settings.hapticsEnabled);
    stopStretchTimer();
    setPhase(nextPhase);
  };

  const handleSportSwitch = (nextSport: SportType) => {
    triggerHaptic('tap', settings.hapticsEnabled);
    stopStretchTimer();
    setSelectedSport(nextSport);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Doporučení rozcvičky a strečinku"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-surface border border-line-strong p-5 pb-7 text-ink space-y-4 shadow-2xl"
      >
        <div className="mx-auto h-1.5 w-10 rounded-full bg-ink-muted/30 sm:hidden" />

        {/* Sport-colored Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${spTheme.iconBoxClass}`}
            >
              <SportVectorIcon sport={selectedSport} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              {completedWorkout ? (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-[#4ADE80]">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Aktivita uložena · {completedWorkout.durationMin} min · {completedWorkout.au} AU
                  </span>
                </div>
              ) : (
                <div className={`text-xs font-semibold ${spTheme.textAccentClass}`}>
                  Rozcvička a strečink · {getSportLabel(selectedSport)}
                </div>
              )}
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-ink leading-tight mt-0.5">
                {phase === 'stretch'
                  ? `Strečink po aktivitě (${getSportLabel(selectedSport)})`
                  : `Rozcvička před aktivitou (${getSportLabel(selectedSport)})`}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Zavřít"
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-full bg-elevated hover:bg-elevated-hover text-ink shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Optional Sport Switcher when opened from guide */}
        {allowSportSwitch && enabledSports.length > 1 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {enabledSports.map((sp) => {
              const t = SPORT_VISUAL_THEMES[sp];
              const active = selectedSport === sp;
              return (
                <button
                  key={sp}
                  type="button"
                  onClick={() => handleSportSwitch(sp)}
                  className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-bold transition-all whitespace-nowrap ${
                    active
                      ? t.activeChipClass
                      : 'bg-inset border-line text-ink-secondary hover:border-line-strong'
                  }`}
                >
                  <SportVectorIcon sport={sp} className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{getSportLabel(sp)}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Phase Switcher: Strečink po / Rozcvička před */}
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-inset p-1 border border-line">
          <button
            type="button"
            onClick={() => handlePhaseChange('stretch')}
            className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-all whitespace-nowrap ${
              phase === 'stretch'
                ? `${spTheme.primaryBtnClass} shadow-sm`
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Wind className="w-3.5 h-3.5 shrink-0" />
            <span>Strečink po ({protocol.stretchDurationLabel})</span>
          </button>
          <button
            type="button"
            onClick={() => handlePhaseChange('warmup')}
            className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-all whitespace-nowrap ${
              phase === 'warmup'
                ? `${spTheme.primaryBtnClass} shadow-sm`
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Flame className="w-3.5 h-3.5 shrink-0" />
            <span>Rozcvička ({protocol.warmupDurationLabel})</span>
          </button>
        </div>

        {/* Concise goal line + checklist counter */}
        <div className="flex items-start justify-between gap-3 text-xs">
          <p className="text-ink-secondary leading-relaxed">
            {phase === 'stretch' ? protocol.stretchGoal : protocol.warmupGoal}
          </p>
          <span className="font-mono-tabular font-bold text-ink shrink-0">
            {completedCount}/{items.length}
          </span>
        </div>

        {/* Joint-aware Safety Note */}
        {safetyNote && (
          <div className="flex items-start gap-2.5 rounded-2xl bg-amber-50 dark:bg-[#271C0B] border border-amber-500/45 px-3.5 py-2.5 text-xs text-amber-950 dark:text-[#FDE68A] leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <span>{safetyNote}</span>
          </div>
        )}

        {/* Active stretch timer banner when ticking */}
        {activeTimerItemId && timerEndAtMs !== null && (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#1F1306] border-2 border-amber-400 px-3.5 py-2.5 text-amber-50 shadow-md">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-400 text-slate-950">
                <Timer className="w-4 h-4 stroke-[2.2]" />
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Odpočet výdrže
                </div>
                <div className="text-lg font-extrabold font-mono-tabular text-white leading-none mt-0.5">
                  00:{String(timerLeftSec).padStart(2, '0')}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={stopStretchTimer}
              className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-amber-950 border border-amber-400/40 px-3 text-xs font-bold text-amber-200 hover:text-white"
            >
              <Pause className="w-3.5 h-3.5" />
              Zastavit
            </button>
          </div>
        )}

        {/* Interactive Exercise Checklist */}
        <div className="space-y-2">
          {items.map((item) => {
            const done = Boolean(checkedIds[item.id]);
            const isTiming = activeTimerItemId === item.id && timerEndAtMs !== null;
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-3 transition-all ${
                  isTiming
                    ? 'bg-amber-500/10 border-amber-500/60'
                    : done
                      ? 'bg-emerald-50/80 border-emerald-500/45 dark:bg-[#14231B] dark:border-[#22C55E]/40'
                      : 'bg-inset border-line'
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleCheck(item.id)}
                    aria-label={done ? `Odznačit ${item.target}` : `Označit ${item.target} jako hotové`}
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      done
                        ? 'bg-emerald-600 border-emerald-600 text-white dark:bg-[#22C55E] dark:border-[#22C55E] dark:text-[#052E16]'
                        : 'border-line-strong bg-surface hover:border-accent'
                    }`}
                  >
                    {done && <Check className="w-4 h-4 stroke-[2.8]" />}
                  </button>

                  <div
                    onClick={() => toggleCheck(item.id)}
                    className="flex-1 min-w-0 cursor-pointer space-y-0.5"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`text-sm font-bold leading-snug ${
                          done ? 'text-ink-muted line-through' : 'text-ink'
                        }`}
                      >
                        {item.target}
                      </span>
                      <span className={`font-mono-tabular text-xs font-bold shrink-0 ${spTheme.textAccentClass}`}>
                        {item.dosage}
                      </span>
                    </div>
                    <p className="text-xs text-ink-secondary leading-snug">{item.exercise}</p>
                  </div>

                  {item.timerSec && (
                    <button
                      type="button"
                      onClick={() => toggleItemTimer(item.id, item.timerSec!)}
                      aria-label={
                        isTiming ? 'Zastavit odpočet cviku' : `Spustit odpočet ${item.timerSec} sekund`
                      }
                      className={`min-h-[38px] shrink-0 inline-flex items-center gap-1 rounded-xl border px-2.5 text-xs font-bold font-mono-tabular transition-all active:scale-[0.97] ${
                        isTiming
                          ? 'bg-amber-400 border-amber-400 text-slate-950'
                          : 'bg-surface border-line-strong text-ink hover:border-amber-500/60'
                      }`}
                    >
                      {isTiming ? (
                        <>
                          <Pause className="w-3.5 h-3.5 fill-current" />
                          <span>{timerLeftSec}s</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3 fill-current text-amber-600 dark:text-amber-400" />
                          <span>{item.timerSec}s</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center gap-2 pt-1">
          {completedCount > 0 && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap', settings.hapticsEnabled);
                stopStretchTimer();
                setCheckedIds({});
              }}
              aria-label="Vynulovat zaškrtnuté cviky"
              className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-2xl bg-elevated hover:bg-elevated-hover text-ink-secondary transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              triggerHaptic(allDone ? 'success' : 'tap', settings.hapticsEnabled);
              onClose();
            }}
            className={`flex-1 min-h-[48px] rounded-2xl text-sm font-bold transition-all active:scale-[0.99] shadow-md ${
              allDone
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-[#22C55E] dark:text-[#052E16]'
                : spTheme.primaryBtnClass
            }`}
          >
            {allDone
              ? 'Skvělé, hotovo!'
              : completedWorkout
                ? 'Hotovo / Zavřít'
                : 'Zavřít průvodce'}
          </button>
        </div>
      </div>
    </div>
  );
};

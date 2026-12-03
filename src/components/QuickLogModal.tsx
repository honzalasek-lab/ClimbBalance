import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, StickyNote, X } from 'lucide-react';
import { EXERCISE_LIBRARY } from '../data/physiology';
import {
  AppSettings,
  BadmintonDetails,
  ClimbingDetails,
  ClimbingGripType,
  CyclingDetails,
  FeelingState,
  HomeExerciseLog,
  SportType,
  WorkoutEntry,
} from '../types/training';
import {
  formatCzShortDate,
  getLatestHomeWorkout,
  getSportLabel,
  getSupportLevelLabel,
  getTodayDateStr,
  getYesterdayDateStr,
} from '../utils/calculations';
import { TouchTimeControl } from './TouchTimeControl';

interface QuickLogModalProps {
  initialSport: SportType;
  initialDurationMin: number;
  settings: AppSettings;
  workouts: WorkoutEntry[];
  onSave: (entry: WorkoutEntry) => void;
  onClose: () => void;
}

const SPORT_PRESETS: Record<SportType, number[]> = {
  climbing: [60, 90, 120, 150, 180],
  badminton: [45, 60, 75, 90, 120],
  home: [20, 30, 35, 45, 60],
  cycling: [45, 60, 90, 120, 180],
};

export const QuickLogModal: React.FC<QuickLogModalProps> = ({
  initialSport,
  initialDurationMin,
  settings,
  workouts,
  onSave,
  onClose,
}) => {
  const todayStr = getTodayDateStr();
  const yesterdayStr = getYesterdayDateStr();
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [showCalendarBar, setShowCalendarBar] = useState(false);
  const dateInputRef = useRef<HTMLInputElement | null>(null);

  const [durationMin, setDurationMin] = useState(
    initialDurationMin || settings.defaultSportDurations?.[initialSport] || 60
  );
  const [rpe, setRpe] = useState(
    settings.defaultSportRpe?.[initialSport] ??
      (initialSport === 'climbing' || initialSport === 'badminton' ? 7 : 6)
  );
  const [feeling, setFeeling] = useState<FeelingState>('normal');
  const [note, setNote] = useState('');
  const [showNote, setShowNote] = useState(false);

  const isToday = selectedDate === todayStr;
  const isYesterday = selectedDate === yesterdayStr;
  const isCustomPastDate = !isToday && !isYesterday;

  // Lock background page scroll while QuickLogModal is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Quick 1-tap sport context
  const [climbStyle, setClimbStyle] = useState<ClimbingDetails['style']>('boulder');
  const [climbAngle, setClimbAngle] = useState<ClimbingDetails['wallAngle']>('vertical');
  const [climbGrip, setClimbGrip] = useState<ClimbingGripType>('mixed');
  const [badmintonType, setBadmintonType] = useState<BadmintonDetails['matchType']>('singles');
  const [cyclingTerrain, setCyclingTerrain] = useState<CyclingDetails['terrain']>('rolling');
  const [cyclingIntensity, setCyclingIntensity] = useState<CyclingDetails['intensity']>('z2');

  const latestHomeWorkout = useMemo(
    () => (initialSport === 'home' ? getLatestHomeWorkout(workouts) : null),
    [initialSport, workouts]
  );

  // Build home exercises preview & payload from last logged home workout (or minimal climbing-supplement defaults)
  const preparedHomeExercises = useMemo((): HomeExerciseLog[] => {
    if (initialSport !== 'home') return [];
    const now = Date.now();
    if (latestHomeWorkout?.homeExercises && latestHomeWorkout.homeExercises.length > 0) {
      const activeBlocks = latestHomeWorkout.homeExercises.filter((ex) =>
        ex.sets.some((s) => s.completed)
      );
      if (activeBlocks.length > 0) {
        return activeBlocks.map((ex, idx) => {
          const completedSets = ex.sets.filter((s) => s.completed);
          return {
            id: `ql-ex-${now}-${idx}`,
            pattern: ex.pattern,
            exerciseId: ex.exerciseId,
            name: ex.name,
            ...(ex.supportLevel ? { supportLevel: ex.supportLevel } : {}),
            sets: completedSets.map((s, sIdx) => ({
              id: `ql-s-${now}-${idx}-${sIdx}`,
              reps: s.reps,
              addedWeightKg: s.addedWeightKg,
              rir: s.rir,
              completed: true,
              completedAt: now,
            })),
          };
        });
      }
    }

    // Minimal climbing-supplement fallback: push (couch), legs (single-leg squat), core/shoulders
    const fallbackIds = [
      settings.preferredVariants.push || 'decline_couch_pushups',
      settings.preferredVariants.legs || 'single_leg_squat',
      settings.preferredVariants.core || 'face_pulls_core',
    ];
    return fallbackIds.map((exId, idx) => {
      const def =
        EXERCISE_LIBRARY.find((ex) => ex.id === exId) || EXERCISE_LIBRARY[0];
      return {
        id: `ql-ex-${now}-${idx}`,
        pattern: def.pattern,
        exerciseId: def.id,
        name: def.name,
        ...(def.supportsAssistance
          ? { supportLevel: def.defaultSupportLevel ?? 'assisted' }
          : {}),
        sets: Array.from({ length: def.defaultSets }, (_, sIdx) => ({
          id: `ql-s-${now}-${idx}-${sIdx}`,
          reps: def.defaultReps,
          addedWeightKg: def.defaultAddedWeightKg,
          rir: 2 as const,
          completed: true,
          completedAt: now,
        })),
      };
    });
  }, [initialSport, latestHomeWorkout, settings.preferredVariants]);

  const formatDurationLabel = (mins: number) => {
    const minsStr = String(mins).replace('.', ',');
    if (mins < 60) return `${minsStr} min`;
    const h = Math.floor(mins / 60);
    const m = Number((mins % 60).toFixed(1));
    const remStr = String(m).replace('.', ',');
    return m > 0 ? `${minsStr} min (${h} h ${remStr} m)` : `${minsStr} min (${h} h)`;
  };

  const openCalendarPicker = () => {
    setShowCalendarBar(true);
    window.requestAnimationFrame(() => {
      const input = dateInputRef.current;
      if (!input) return;
      input.focus();
      try {
        (input as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
      } catch {
        // Fallback: inline date input bar is already visible for manual tap
      }
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const safeDuration = Math.max(10, Math.min(300, Number(durationMin) || initialDurationMin));
    const safeRpe = Math.max(1, Math.min(10, Number(rpe) || 6));

    const latestTodayStr = getTodayDateStr();
    const entryDate =
      /^\d{4}-\d{2}-\d{2}$/.test(selectedDate) && selectedDate <= latestTodayStr
        ? selectedDate
        : latestTodayStr;

    let entryTimestamp = Date.now();
    if (entryDate !== latestTodayStr) {
      const parsed = new Date(`${entryDate}T18:00:00`).getTime();
      entryTimestamp = Number.isFinite(parsed)
        ? Math.min(Date.now() - 3600 * 1000, parsed)
        : Date.now() - 24 * 3600 * 1000;
    }

    const homeExercises =
      initialSport === 'home'
        ? preparedHomeExercises.map((ex) => ({
            ...ex,
            sets: ex.sets.map((s) => ({ ...s, completedAt: entryTimestamp })),
          }))
        : undefined;

    const entry: WorkoutEntry = {
      id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: entryDate,
      timestamp: entryTimestamp,
      sport: initialSport,
      durationMin: safeDuration,
      rpe: safeRpe,
      feeling,
      note: note.trim(),
      au: Math.round(safeDuration * safeRpe),
      ...(initialSport === 'climbing'
        ? {
            climbingDetails: {
              style: climbStyle,
              grade: '6A–6B',
              routeCount: climbStyle === 'hangboard' ? 6 : 10,
              wallAngle: climbAngle,
              intensity: climbStyle === 'boulder' ? 'power' : 'endurance',
              gripType: climbGrip,
            },
          }
        : {}),
      ...(initialSport === 'badminton'
        ? {
            badmintonDetails: {
              matchType: badmintonType,
              setsCount: 3,
            },
          }
        : {}),
      ...(initialSport === 'cycling'
        ? {
            cyclingDetails: {
              distanceKm: Math.round((safeDuration / 60) * 24),
              terrain: cyclingTerrain,
              intensity: cyclingIntensity,
            },
          }
        : {}),
      ...(homeExercises ? { homeExercises } : {}),
    };

    onSave(entry);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm overscroll-contain"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[92dvh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl bg-[#171B1F] border border-white/[0.1] text-[#E6E9ED] shadow-2xl"
      >
        <div className="px-4 pt-3 pb-2.5 border-b border-white/[0.06] shrink-0 space-y-2">
          <div className="mx-auto h-1 w-10 rounded-full bg-white/20 sm:hidden" />
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base sm:text-lg font-bold truncate">
              {getSportLabel(initialSport)}
            </h3>
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Compact 1-tap Today / Yesterday / Calendar Switch */}
              <div className="flex items-center gap-0.5 rounded-xl bg-[#111518] p-0.5 border border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDate(todayStr);
                    setShowCalendarBar(false);
                  }}
                  className={`min-h-[34px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                    isToday
                      ? 'bg-[#A8C7FA] text-[#062E6F]'
                      : 'text-[#9BA3AF] hover:text-[#E6E9ED]'
                  }`}
                >
                  Dnes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDate(yesterdayStr);
                    setShowCalendarBar(false);
                  }}
                  className={`min-h-[34px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                    isYesterday
                      ? 'bg-[#A8C7FA] text-[#062E6F]'
                      : 'text-[#9BA3AF] hover:text-[#E6E9ED]'
                  }`}
                >
                  Včera
                </button>
                <button
                  type="button"
                  onClick={openCalendarPicker}
                  aria-label="Vybrat jiné datum z kalendáře"
                  title="Vybrat datum z kalendáře"
                  className={`min-h-[34px] min-w-[34px] inline-flex items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold transition-colors ${
                    isCustomPastDate || showCalendarBar
                      ? 'bg-[#A8C7FA] text-[#062E6F]'
                      : 'text-[#9BA3AF] hover:text-[#E6E9ED]'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  {isCustomPastDate && (
                    <span className="font-mono-tabular text-[11px]">
                      {formatCzShortDate(selectedDate)}
                    </span>
                  )}
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Zavřít"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full bg-[#222830] text-[#E6E9ED] hover:bg-[#2B333E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {(showCalendarBar || isCustomPastDate) && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-[#111518] border border-white/[0.06] px-2.5 py-1.5">
              <label htmlFor="quick-log-date" className="text-xs text-[#CBD5E1] font-medium">
                Datum aktivity
              </label>
              <input
                ref={dateInputRef}
                id="quick-log-date"
                type="date"
                max={todayStr}
                value={selectedDate}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val && val <= todayStr) {
                    setSelectedDate(val);
                  }
                }}
                style={{ colorScheme: 'dark' }}
                className="min-h-[32px] rounded-lg bg-[#171B1F] border border-white/[0.12] px-2 text-xs font-mono-tabular text-[#E6E9ED] focus:outline-none focus:border-[#A8C7FA]"
              />
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-3 space-y-3">
          {/* Touch Duration Control (Compact, no keyboard) */}
          <TouchTimeControl
            compact
            label="Délka aktivity"
            value={durationMin}
            min={15}
            max={240}
            step={5}
            sliderStep={5}
            unit="min"
            presets={SPORT_PRESETS[initialSport]}
            hapticsEnabled={settings.hapticsEnabled}
            soundEnabled={settings.soundEnabled}
            onChange={setDurationMin}
            formatValue={formatDurationLabel}
            formatPreset={(m) => `${m}m`}
            subtitle={`~${Math.round(durationMin * rpe)} AU`}
          />

          {/* Quick 1-tap Home Workout Preview (from last workout) */}
          {initialSport === 'home' && preparedHomeExercises.length > 0 && (
            <div className="rounded-2xl bg-[#111518] border border-white/[0.06] px-3 py-2 space-y-0.5">
              <div className="text-[11px] font-medium text-[#A8C7FA]">
                {latestHomeWorkout
                  ? 'Zapíše se podle posledního domácího tréninku:'
                  : 'Zapíše se základní doplněk k lezení:'}
              </div>
              <div className="text-xs text-[#CBD5E1] leading-snug line-clamp-2">
                {preparedHomeExercises
                  .map((ex) => {
                    const maxW = Math.max(...ex.sets.map((s) => s.addedWeightKg));
                    const shortName = ex.name.split(' (')[0];
                    const tags = [
                      maxW > 0 ? `+${maxW} kg` : null,
                      ex.supportLevel ? getSupportLevelLabel(ex.supportLevel) : null,
                    ]
                      .filter(Boolean)
                      .join(', ');
                    return tags ? `${shortName} (${tags})` : shortName;
                  })
                  .join(' · ')}
              </div>
            </div>
          )}

          {/* Quick 1-tap Climbing Style, Wall Angle & Dominant Grip */}
          {initialSport === 'climbing' && (
            <div className="space-y-1.5 rounded-2xl bg-[#111518] border border-white/[0.06] p-2.5">
              <div className="flex items-center justify-between text-[11px] text-[#9BA3AF]">
                <span className="font-medium text-[#CBD5E1]">Typ, sklon a úchop</span>
                <span>
                  {climbGrip === 'crimps' ? 'Vyšší zátěž poutek A2/A4' : 'Pro odhad šlach'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'boulder', label: 'Boulder' },
                    { id: 'lead', label: 'Lano' },
                    { id: 'hangboard', label: 'Lišta / Vis' },
                  ] as { id: ClimbingDetails['style']; label: string }[]
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setClimbStyle(st.id)}
                    className={`min-h-[34px] rounded-xl text-xs font-semibold transition-colors ${
                      climbStyle === st.id
                        ? 'bg-[#A8C7FA] text-[#062E6F]'
                        : 'bg-[#171B1F] text-[#9BA3AF] border border-white/[0.06]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'slab', label: 'Položená' },
                    { id: 'vertical', label: 'Kolmá' },
                    { id: 'overhang', label: 'Převis' },
                  ] as { id: ClimbingDetails['wallAngle']; label: string }[]
                ).map((ang) => (
                  <button
                    key={ang.id}
                    type="button"
                    onClick={() => setClimbAngle(ang.id)}
                    className={`min-h-[34px] rounded-xl text-xs font-semibold transition-colors ${
                      climbAngle === ang.id
                        ? 'bg-[#A8C7FA]/25 border border-[#A8C7FA] text-[#A8C7FA]'
                        : 'bg-[#171B1F] text-[#9BA3AF] border border-white/[0.06]'
                    }`}
                  >
                    {ang.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: 'crimps', label: 'Lišty' },
                    { id: 'slopers', label: 'Obliny' },
                    { id: 'jugs', label: 'Madla' },
                    { id: 'mixed', label: 'Mix' },
                  ] as { id: ClimbingGripType; label: string }[]
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setClimbGrip(g.id)}
                    className={`min-h-[34px] rounded-xl text-xs font-semibold transition-colors ${
                      climbGrip === g.id
                        ? 'bg-[#F59E0B]/20 border border-[#F59E0B] text-[#FBBF24]'
                        : 'bg-[#171B1F] text-[#9BA3AF] border border-white/[0.06]'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quick 1-tap Badminton Profile */}
          {initialSport === 'badminton' && (
            <div className="space-y-1.5 rounded-2xl bg-[#111518] border border-white/[0.06] p-2.5">
              <div className="text-[11px] font-medium text-[#CBD5E1]">Herní formát</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'singles', label: 'Dvouhra' },
                    { id: 'doubles', label: 'Čtyřhra' },
                    { id: 'drills', label: 'Trénink' },
                  ] as { id: BadmintonDetails['matchType']; label: string }[]
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setBadmintonType(m.id)}
                    className={`min-h-[36px] rounded-xl text-xs font-semibold transition-colors ${
                      badmintonType === m.id
                        ? 'bg-[#A8C7FA] text-[#062E6F]'
                        : 'bg-[#171B1F] text-[#9BA3AF] border border-white/[0.06]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quick 1-tap Cycling Profile */}
          {initialSport === 'cycling' && (
            <div className="space-y-1.5 rounded-2xl bg-[#111518] border border-white/[0.06] p-2.5">
              <div className="text-[11px] font-medium text-[#CBD5E1]">Profil &amp; tempo jízdy</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'flat', label: 'Rovina' },
                    { id: 'rolling', label: 'Zvlněné' },
                    { id: 'hills', label: 'Kopce' },
                  ] as { id: CyclingDetails['terrain']; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCyclingTerrain(t.id)}
                    className={`min-h-[34px] rounded-xl text-xs font-semibold transition-colors ${
                      cyclingTerrain === t.id
                        ? 'bg-[#A8C7FA] text-[#062E6F]'
                        : 'bg-[#171B1F] text-[#9BA3AF] border border-white/[0.06]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'z2', label: 'Pohoda (Z2)' },
                    { id: 'tempo', label: 'Tempo' },
                    { id: 'intervals', label: 'Intervaly' },
                  ] as { id: CyclingDetails['intensity']; label: string }[]
                ).map((int) => (
                  <button
                    key={int.id}
                    type="button"
                    onClick={() => setCyclingIntensity(int.id)}
                    className={`min-h-[34px] rounded-xl text-xs font-semibold transition-colors ${
                      cyclingIntensity === int.id
                        ? 'bg-[#A8C7FA]/25 border border-[#A8C7FA] text-[#A8C7FA]'
                        : 'bg-[#171B1F] text-[#9BA3AF] border border-white/[0.06]'
                    }`}
                  >
                    {int.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* RPE 1-10 */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="text-[#CBD5E1] font-medium">Náročnost RPE (1–10)</span>
              <span className="font-mono-tabular font-bold text-[#A8C7FA]">{rpe} / 10</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setRpe(val)}
                  className={`min-h-[36px] rounded-xl font-mono-tabular text-sm font-semibold transition-colors ${
                    rpe === val
                      ? 'bg-[#A8C7FA] text-[#062E6F]'
                      : 'bg-[#111518] text-[#CBD5E1] border border-white/[0.06] hover:bg-[#222830]'
                  }`}
                >
                  {val}
                </button>
              ))}
            </div>
          </div>

          {/* Feeling + Optional Note Toggle */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm text-[#CBD5E1] font-medium">Celkový pocit</span>
              <button
                type="button"
                onClick={() => setShowNote((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#9BA3AF] hover:text-[#A8C7FA] py-0.5"
              >
                <StickyNote className="w-3.5 h-3.5" />
                {showNote || note.trim() ? 'Skrýt poznámku' : '+ Poznámka'}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'fresh', label: 'Svěží' },
                  { id: 'normal', label: 'Normální' },
                  { id: 'exhausted', label: 'Vyčerpaný' },
                ] as { id: FeelingState; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFeeling(opt.id)}
                  className={`min-h-[38px] rounded-xl text-xs sm:text-sm font-medium transition-colors ${
                    feeling === opt.id
                      ? 'bg-[#A8C7FA] text-[#062E6F] font-semibold'
                      : 'bg-[#111518] text-[#CBD5E1] border border-white/[0.06]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {(showNote || note.trim().length > 0) && (
              <input
                id="quick-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Např. převislé bouldery, dobrý pocit…"
                className="min-h-[40px] w-full rounded-xl bg-[#111518] border border-white/[0.08] px-3 text-sm text-[#E6E9ED] placeholder:text-[#64748B]"
              />
            )}
          </div>
        </div>

        {/* Always-visible pinned Save footer */}
        <div className="shrink-0 border-t border-white/[0.06] bg-[#171B1F] px-4 pt-2.5 pb-4">
          <button
            type="submit"
            className="w-full min-h-[46px] rounded-2xl bg-[#A8C7FA] text-[#062E6F] font-semibold text-base hover:bg-[#BED6FB] active:scale-[0.99] transition-transform"
          >
            Uložit aktivitu
          </button>
        </div>
      </form>
    </div>
  );
};

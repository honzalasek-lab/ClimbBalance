import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCheck,
  Copy,
  Info,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import sportBadmintonImg from '../assets/images/sport_badminton_1796244675307.jpg';
import sportClimbingImg from '../assets/images/sport_climbing_1796244673766.jpg';
import sportCyclingImg from '../assets/images/sport_cycling_1796244675214.jpg';
import sportHomeWorkoutImg from '../assets/images/sport_home_mat_1796246279932.jpg';
import { SportVectorIcon } from './SportVectorIcon';
import {
  EXERCISE_LIBRARY,
  MOVEMENT_PATTERN_LABELS,
  MUSCLE_META,
} from '../data/physiology';
import {
  AppSettings,
  BadmintonDetails,
  ClimbingDetails,
  ClimbingGripType,
  CyclingDetails,
  FeelingState,
  HomeExerciseLog,
  MovementPattern,
  MuscleGroupId,
  RirValue,
  SportType,
  SupportLevel,
  WorkoutEntry,
} from '../types/training';
import {
  clearWorkoutDraft,
  computeWorkoutContribution,
  formatCzShortDate,
  getLatestHomeExerciseSnapshot,
  getSupportLevelLabel,
  getTodayDateStr,
  getYesterdayDateStr,
  loadWorkoutDraft,
  saveWorkoutDraft,
} from '../utils/calculations';
import { playTimerChime, triggerHaptic } from '../utils/hapticsAndAudio';
import { TouchTimeControl } from './TouchTimeControl';

interface WorkoutTabProps {
  settings: AppSettings;
  workouts: WorkoutEntry[];
  editingWorkout: WorkoutEntry | null;
  repeatingWorkout?: WorkoutEntry | null;
  onCancelEdit: () => void;
  onSaveWorkout: (workout: WorkoutEntry, isEdit: boolean) => void;
}

const CLIMBING_MIN_PATTERNS: MovementPattern[] = ['push', 'legs', 'core'];
const FULL_BODY_PATTERNS: MovementPattern[] = ['push', 'pull', 'legs', 'core'];
const ADDABLE_PATTERNS: { pattern: MovementPattern; shortLabel: string }[] = [
  { pattern: 'push', shortLabel: '+ Tlak' },
  { pattern: 'pull', shortLabel: '+ Tah' },
  { pattern: 'legs', shortLabel: '+ Nohy' },
  { pattern: 'core', shortLabel: '+ Ramena/Core' },
  { pattern: 'hang', shortLabel: '+ Vis' },
  { pattern: 'grip', shortLabel: '+ Úchop' },
];

const SPORT_DURATION_PRESETS: Record<SportType, number[]> = {
  home: [20, 30, 35, 45, 60],
  climbing: [60, 90, 120, 150, 180],
  badminton: [45, 60, 75, 90, 120],
  cycling: [45, 60, 90, 120, 180],
};

const SPORT_TAB_CARDS: {
  id: SportType;
  label: string;
  image: string;
  imageClassName: string;
  cardBorderClass: string;
  activeButtonClass: string;
  iconColorClass: string;
  activeScrimClass: string;
}[] = [
  {
    id: 'home',
    label: 'Doma',
    image: sportHomeWorkoutImg,
    imageClassName: 'object-cover object-[50%_58%]',
    cardBorderClass: 'border-[#A8C7FA]/28',
    activeButtonClass:
      'bg-[#1B2A3E]/88 border-[#A8C7FA] text-white ring-1 ring-[#A8C7FA]/45',
    iconColorClass: 'text-[#A8C7FA]',
    activeScrimClass: 'from-[#0E1113]/85 via-[#111822]/62 to-[#1B3352]/28',
  },
  {
    id: 'climbing',
    label: 'Lezení',
    image: sportClimbingImg,
    imageClassName: 'object-cover object-[50%_32%]',
    cardBorderClass: 'border-[#F59E0B]/28',
    activeButtonClass:
      'bg-[#2C1E0B]/88 border-[#F59E0B] text-white ring-1 ring-[#F59E0B]/45',
    iconColorClass: 'text-[#F59E0B]',
    activeScrimClass: 'from-[#0E1113]/85 via-[#1C160E]/62 to-[#4D2E08]/28',
  },
  {
    id: 'badminton',
    label: 'Badminton',
    image: sportBadmintonImg,
    imageClassName: 'object-cover object-center',
    cardBorderClass: 'border-[#34D399]/28',
    activeButtonClass:
      'bg-[#0D2920]/88 border-[#34D399] text-white ring-1 ring-[#34D399]/45',
    iconColorClass: 'text-[#34D399]',
    activeScrimClass: 'from-[#0E1113]/85 via-[#0F1B17]/62 to-[#0E4030]/28',
  },
  {
    id: 'cycling',
    label: 'Kolo',
    image: sportCyclingImg,
    imageClassName: 'object-cover object-[50%_35%]',
    cardBorderClass: 'border-[#F472B6]/28',
    activeButtonClass:
      'bg-[#2B1222]/88 border-[#F472B6] text-white ring-1 ring-[#F472B6]/45',
    iconColorClass: 'text-[#F472B6]',
    activeScrimClass: 'from-[#0E1113]/85 via-[#1B1118]/62 to-[#4C1737]/28',
  },
];

function computeSyncedTimestamp(
  selectedDate: string,
  todayStr: string,
  editingWorkout: WorkoutEntry | null
): number {
  if (editingWorkout && selectedDate === editingWorkout.date) {
    return editingWorkout.timestamp;
  }
  if (selectedDate === todayStr) {
    return Date.now();
  }
  // Preserve time-of-day from edited workout if available, otherwise default to 17:00 local time
  let hours = 17;
  let minutes = 0;
  if (editingWorkout) {
    const orig = new Date(editingWorkout.timestamp);
    if (!Number.isNaN(orig.getTime())) {
      hours = orig.getHours();
      minutes = orig.getMinutes();
    }
  }
  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  const parsed = new Date(`${selectedDate}T${hh}:${mm}:00`).getTime();
  return Number.isFinite(parsed) ? parsed : Date.now();
}

function buildExerciseFromDef(
  pattern: MovementPattern,
  exerciseId: string,
  workouts: WorkoutEntry[] = []
): HomeExerciseLog {
  const def =
    EXERCISE_LIBRARY.find((e) => e.id === exerciseId) ||
    EXERCISE_LIBRARY.find((e) => e.pattern === pattern)!;
  const snapshot = getLatestHomeExerciseSnapshot(workouts, def.id);

  return {
    id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    pattern,
    exerciseId: def.id,
    name: def.name,
    ...(def.supportsAssistance
      ? { supportLevel: snapshot?.supportLevel ?? def.defaultSupportLevel ?? 'assisted' }
      : {}),
    sets: snapshot
      ? snapshot.sets.map((s, i) => ({
          id: `set-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
          reps: s.reps,
          addedWeightKg: s.addedWeightKg,
          rir: s.rir,
          completed: false,
        }))
      : Array.from({ length: def.defaultSets }, (_, i) => ({
          id: `set-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
          reps: def.defaultReps,
          addedWeightKg: def.defaultAddedWeightKg,
          rir: 2 as RirValue,
          completed: false,
        })),
  };
}

export const WorkoutTab: React.FC<WorkoutTabProps> = ({
  settings,
  workouts,
  editingWorkout,
  repeatingWorkout = null,
  onCancelEdit,
  onSaveWorkout,
}) => {
  const initialDraftRef = useRef(
    !editingWorkout && !repeatingWorkout ? loadWorkoutDraft() : null
  );
  const draft = initialDraftRef.current;
  const sourceWorkout = editingWorkout ?? repeatingWorkout;

  const [restoredFromDraft, setRestoredFromDraft] = useState<boolean>(() =>
    Boolean(
      draft &&
        (draft.homeExercises?.some((ex) => ex.sets.some((s) => s.completed)) ||
          Boolean(draft.timerEndAtMs && draft.timerEndAtMs > Date.now()) ||
          Boolean(draft.note?.trim()))
    )
  );
  const [sport, setSport] = useState<SportType>(
    sourceWorkout?.sport ?? draft?.sport ?? 'home'
  );
  const [date, setDate] = useState<string>(
    editingWorkout ? editingWorkout.date : draft?.date ?? getTodayDateStr()
  );
  const [showCustomDate, setShowCustomDate] = useState<boolean>(false);
  const [failedSportImages, setFailedSportImages] = useState<Partial<Record<SportType, boolean>>>({});
  const [durationMin, setDurationMin] = useState<number>(
    sourceWorkout?.durationMin ?? draft?.durationMin ?? settings.defaultSportDurations?.home ?? 35
  );
  const [rpe, setRpe] = useState<number>(
    sourceWorkout?.rpe ?? draft?.rpe ?? settings.defaultSportRpe?.home ?? 7
  );
  const [feeling, setFeeling] = useState<FeelingState>(
    sourceWorkout?.feeling ?? draft?.feeling ?? 'normal'
  );
  const [note, setNote] = useState<string>(editingWorkout?.note ?? draft?.note ?? '');
  const [showZeroSetsGuard, setShowZeroSetsGuard] = useState<boolean>(false);
  const [showRirHelp, setShowRirHelp] = useState<boolean>(false);

  // Climbing details
  const [climbingDetails, setClimbingDetails] = useState<ClimbingDetails>(
    sourceWorkout?.climbingDetails ??
      draft?.climbingDetails ?? {
        style: 'boulder',
        grade: '6A–6B',
        routeCount: 10,
        wallAngle: 'overhang',
        intensity: 'power',
        gripType: 'mixed',
      }
  );

  // Badminton details
  const [badmintonDetails, setBadmintonDetails] = useState<BadmintonDetails>(
    sourceWorkout?.badmintonDetails ??
      draft?.badmintonDetails ?? {
        matchType: 'singles',
        setsCount: 3,
      }
  );

  // Cycling details
  const [cyclingDetails, setCyclingDetails] = useState<CyclingDetails>(
    sourceWorkout?.cyclingDetails ??
      draft?.cyclingDetails ?? {
        distanceKm: 32,
        terrain: 'rolling',
        intensity: 'z2',
      }
  );

  // Home strength exercises
  const [homeExercises, setHomeExercises] = useState<HomeExerciseLog[]>(() => {
    if (sourceWorkout?.homeExercises && sourceWorkout.homeExercises.length > 0) {
      return sourceWorkout.homeExercises.map((ex, idx) => ({
        ...ex,
        id: editingWorkout ? ex.id : `rep-ex-${Date.now()}-${idx}`,
        sets: ex.sets.map((s, sIdx) => ({
          ...s,
          id: editingWorkout ? s.id : `rep-s-${Date.now()}-${idx}-${sIdx}`,
          completed: editingWorkout ? s.completed : false,
          completedAt: editingWorkout ? s.completedAt : undefined,
        })),
      }));
    }
    if (draft?.homeExercises && draft.homeExercises.length > 0) {
      return draft.homeExercises;
    }
    return CLIMBING_MIN_PATTERNS.map((p) =>
      buildExerciseFromDef(p, settings.preferredVariants[p], workouts)
    );
  });

  // Drift-free rest timer state (backed by absolute target timestamp)
  const [timerEndAtMs, setTimerEndAtMs] = useState<number | null>(() => {
    if (draft?.timerEndAtMs && draft.timerEndAtMs > Date.now()) {
      return draft.timerEndAtMs;
    }
    return null;
  });
  const [timerPausedSec, setTimerPausedSec] = useState<number>(() => {
    if (draft?.timerEndAtMs && draft.timerEndAtMs > Date.now()) {
      return Math.max(0, Math.ceil((draft.timerEndAtMs - Date.now()) / 1000));
    }
    return draft?.timerPausedSec ?? 0;
  });
  const [timerSecondsLeft, setTimerSecondsLeft] = useState<number>(() => {
    if (draft?.timerEndAtMs && draft.timerEndAtMs > Date.now()) {
      return Math.max(0, Math.ceil((draft.timerEndAtMs - Date.now()) / 1000));
    }
    return draft?.timerPausedSec ?? 0;
  });
  const timerRunning = timerEndAtMs !== null;
  const [timerMuted, setTimerMuted] = useState<boolean>(!settings.soundEnabled);

  // Sync if editingWorkout or repeatingWorkout changes
  useEffect(() => {
    const src = editingWorkout ?? repeatingWorkout;
    if (src) {
      setRestoredFromDraft(false);
      setShowZeroSetsGuard(false);
      setSport(src.sport);
      setDate(editingWorkout ? editingWorkout.date : getTodayDateStr());
      setShowCustomDate(
        Boolean(
          editingWorkout &&
            editingWorkout.date !== getTodayDateStr() &&
            editingWorkout.date !== getYesterdayDateStr()
        )
      );
      setDurationMin(src.durationMin);
      setRpe(src.rpe);
      setFeeling(editingWorkout ? editingWorkout.feeling : 'normal');
      setNote(editingWorkout ? editingWorkout.note : '');
      if (src.climbingDetails) {
        setClimbingDetails({ gripType: 'mixed', ...src.climbingDetails });
      }
      if (src.badmintonDetails) setBadmintonDetails(src.badmintonDetails);
      if (src.cyclingDetails) setCyclingDetails(src.cyclingDetails);
      if (src.homeExercises) {
        setHomeExercises(
          src.homeExercises.map((ex, idx) => ({
            ...ex,
            id: editingWorkout ? ex.id : `rep-ex-${Date.now()}-${idx}`,
            sets: ex.sets.map((s, sIdx) => ({
              ...s,
              id: editingWorkout ? s.id : `rep-s-${Date.now()}-${idx}-${sIdx}`,
              completed: editingWorkout ? s.completed : false,
              completedAt: editingWorkout ? s.completedAt : undefined,
            })),
          }))
        );
      }
    }
  }, [editingWorkout, repeatingWorkout]);

  // Auto-save draft for non-editing sessions so switching tabs never loses work or timer
  useEffect(() => {
    if (editingWorkout) return;
    saveWorkoutDraft({
      savedAt: Date.now(),
      sport,
      date,
      durationMin,
      rpe,
      feeling,
      note,
      climbingDetails,
      badmintonDetails,
      cyclingDetails,
      homeExercises,
      timerEndAtMs,
      timerPausedSec,
    });
  }, [
    editingWorkout,
    sport,
    date,
    durationMin,
    rpe,
    feeling,
    note,
    climbingDetails,
    badmintonDetails,
    cyclingDetails,
    homeExercises,
    timerEndAtMs,
    timerPausedSec,
  ]);

  // Drift-free countdown synced against wall clock (works accurately even after screen lock)
  useEffect(() => {
    if (timerEndAtMs === null) return;

    const tick = () => {
      const remaining = Math.ceil((timerEndAtMs - Date.now()) / 1000);
      if (remaining <= 0) {
        setTimerEndAtMs(null);
        setTimerPausedSec(0);
        setTimerSecondsLeft(0);
        playTimerChime(!timerMuted && settings.soundEnabled);
        triggerHaptic('timer', settings.hapticsEnabled);
      } else {
        setTimerSecondsLeft(remaining);
      }
    };

    tick();
    const interval = window.setInterval(tick, 250);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [timerEndAtMs, timerMuted, settings.soundEnabled, settings.hapticsEnabled]);

  const handleSportChange = (next: SportType) => {
    setSport(next);
    setShowZeroSetsGuard(false);
    triggerHaptic('tap', settings.hapticsEnabled);
    if (!editingWorkout) {
      setDurationMin(settings.defaultSportDurations?.[next] ?? 60);
      setRpe(settings.defaultSportRpe?.[next] ?? 7);
    }
  };

  const startRestTimer = useCallback(
    (customSec?: number) => {
      const targetSec = customSec ?? (settings.defaultRestSec || 120);
      setTimerEndAtMs(Date.now() + targetSec * 1000);
      setTimerPausedSec(targetSec);
      setTimerSecondsLeft(targetSec);
    },
    [settings.defaultRestSec]
  );

  const adjustRestTimer = (deltaSec: number) => {
    triggerHaptic('tap', settings.hapticsEnabled);
    if (timerEndAtMs !== null) {
      const nextRemaining = Math.max(0, Math.ceil((timerEndAtMs - Date.now()) / 1000) + deltaSec);
      if (nextRemaining === 0) {
        setTimerEndAtMs(null);
        setTimerPausedSec(0);
        setTimerSecondsLeft(0);
      } else {
        setTimerEndAtMs(Date.now() + nextRemaining * 1000);
        setTimerSecondsLeft(nextRemaining);
      }
    } else {
      const base = timerSecondsLeft > 0 ? timerSecondsLeft : settings.defaultRestSec || 120;
      const next = Math.max(0, base + deltaSec);
      setTimerPausedSec(next);
      setTimerSecondsLeft(next);
    }
  };

  const toggleTimerRunning = () => {
    triggerHaptic('tap', settings.hapticsEnabled);
    if (timerEndAtMs !== null) {
      const rem = Math.max(0, Math.ceil((timerEndAtMs - Date.now()) / 1000));
      setTimerEndAtMs(null);
      setTimerPausedSec(rem);
      setTimerSecondsLeft(rem);
    } else {
      const startFrom = timerSecondsLeft > 0 ? timerSecondsLeft : settings.defaultRestSec || 120;
      setTimerEndAtMs(Date.now() + startFrom * 1000);
      setTimerSecondsLeft(startFrom);
    }
  };

  const resetRestTimer = () => {
    triggerHaptic('tap', settings.hapticsEnabled);
    setTimerEndAtMs(null);
    setTimerPausedSec(0);
    setTimerSecondsLeft(0);
  };

  const discardDraft = () => {
    triggerHaptic('warning', settings.hapticsEnabled);
    clearWorkoutDraft();
    setRestoredFromDraft(false);
    setShowZeroSetsGuard(false);
    setSport('home');
    setDate(getTodayDateStr());
    setDurationMin(settings.defaultSportDurations?.home ?? 35);
    setRpe(settings.defaultSportRpe?.home ?? 7);
    setFeeling('normal');
    setNote('');
    setTimerEndAtMs(null);
    setTimerPausedSec(0);
    setTimerSecondsLeft(0);
    setHomeExercises(
      CLIMBING_MIN_PATTERNS.map((p) =>
        buildExerciseFromDef(p, settings.preferredVariants[p], workouts)
      )
    );
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const toggleSetCompleted = (exIdx: number, setIdx: number) => {
    setHomeExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, j) => {
            if (j !== setIdx) return s;
            const nextCompleted = !s.completed;
            if (nextCompleted) {
              triggerHaptic('success', settings.hapticsEnabled);
              startRestTimer();
            } else {
              triggerHaptic('tap', settings.hapticsEnabled);
            }
            return {
              ...s,
              completed: nextCompleted,
              completedAt: nextCompleted ? Date.now() : undefined,
            };
          }),
        };
      })
    );
  };

  const markAllSetsDone = (exIdx: number) => {
    triggerHaptic('success', settings.hapticsEnabled);
    setHomeExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const allDone = ex.sets.every((s) => s.completed);
        return {
          ...ex,
          sets: ex.sets.map((s) => ({
            ...s,
            completed: !allDone,
            completedAt: !allDone ? Date.now() : undefined,
          })),
        };
      })
    );
  };

  const copyFirstSetToAll = (exIdx: number) => {
    triggerHaptic('tap', settings.hapticsEnabled);
    setHomeExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx || ex.sets.length === 0) return ex;
        const first = ex.sets[0];
        return {
          ...ex,
          sets: ex.sets.map((s) => ({
            ...s,
            reps: first.reps,
            addedWeightKg: first.addedWeightKg,
            rir: first.rir,
          })),
        };
      })
    );
  };

  const updateSetField = (
    exIdx: number,
    setIdx: number,
    patch: Partial<{ reps: number; addedWeightKg: number; rir: RirValue }>
  ) => {
    setHomeExercises((prev) =>
      prev.map((ex, i) =>
        i === exIdx
          ? {
              ...ex,
              sets: ex.sets.map((s, j) => (j === setIdx ? { ...s, ...patch } : s)),
            }
          : ex
      )
    );
  };

  const addSet = (exIdx: number) => {
    triggerHaptic('tap', settings.hapticsEnabled);
    setHomeExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: `set-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              reps: last?.reps ?? 10,
              addedWeightKg: last?.addedWeightKg ?? 0,
              rir: last?.rir ?? 2,
              completed: false,
            },
          ],
        };
      })
    );
  };

  const removeLastSet = (exIdx: number) => {
    triggerHaptic('tap', settings.hapticsEnabled);
    setHomeExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx || ex.sets.length <= 1) return ex;
        return { ...ex, sets: ex.sets.slice(0, -1) };
      })
    );
  };

  const changeExerciseVariant = (exIdx: number, newExerciseId: string) => {
    const def = EXERCISE_LIBRARY.find((e) => e.id === newExerciseId);
    if (!def) return;
    const snapshot = getLatestHomeExerciseSnapshot(workouts, def.id);
    setHomeExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        // Preserve user's already checked-off sets if they already started logging this block
        const hasCompletedSets = ex.sets.some((s) => s.completed);
        return {
          ...ex,
          exerciseId: def.id,
          name: def.name,
          supportLevel: def.supportsAssistance
            ? snapshot?.supportLevel ?? ex.supportLevel ?? def.defaultSupportLevel ?? 'assisted'
            : undefined,
          ...(!hasCompletedSets && snapshot
            ? {
                sets: snapshot.sets.map((s, sIdx) => ({
                  id: `set-${Date.now()}-${sIdx}-${Math.random().toString(36).slice(2, 5)}`,
                  reps: s.reps,
                  addedWeightKg: s.addedWeightKg,
                  rir: s.rir,
                  completed: false,
                })),
              }
            : {}),
        };
      })
    );
  };

  const updateExerciseSupportLevel = (exIdx: number, supportLevel: SupportLevel) => {
    triggerHaptic('tap', settings.hapticsEnabled);
    setHomeExercises((prev) =>
      prev.map((ex, i) => (i === exIdx ? { ...ex, supportLevel } : ex))
    );
  };

  const removeExerciseBlock = (exIdx: number) => {
    triggerHaptic('warning', settings.hapticsEnabled);
    setHomeExercises((prev) => prev.filter((_, i) => i !== exIdx));
  };

  const addExerciseBlock = (pattern: MovementPattern) => {
    triggerHaptic('tap', settings.hapticsEnabled);
    const existingIds = new Set(homeExercises.map((e) => e.exerciseId));
    const preferredId = settings.preferredVariants[pattern];
    const fallbackAlt = EXERCISE_LIBRARY.find(
      (e) => e.pattern === pattern && !existingIds.has(e.id)
    )?.id;
    const targetId = existingIds.has(preferredId) && fallbackAlt ? fallbackAlt : preferredId;
    setHomeExercises((prev) => [...prev, buildExerciseFromDef(pattern, targetId, workouts)]);
  };

  const applyHomeTemplate = (preset: 'climbing_min' | 'full_body') => {
    triggerHaptic('tap', settings.hapticsEnabled);
    if (preset === 'climbing_min') {
      setHomeExercises([
        buildExerciseFromDef('push', 'decline_couch_pushups', workouts),
        buildExerciseFromDef('legs', 'single_leg_squat', workouts),
        buildExerciseFromDef('core', 'face_pulls_core', workouts),
      ]);
    } else {
      setHomeExercises(
        FULL_BODY_PATTERNS.map((p) =>
          buildExerciseFromDef(p, settings.preferredVariants[p], workouts)
        )
      );
    }
  };

  const todayStr = getTodayDateStr();
  const yesterdayStr = getYesterdayDateStr();

  // Live workout object for immediate muscle contribution preview!
  const syncedTimestamp = computeSyncedTimestamp(date, todayStr, editingWorkout);
  const previewWorkout: WorkoutEntry = {
    id: editingWorkout?.id || 'preview',
    date,
    timestamp: syncedTimestamp,
    sport,
    durationMin: Math.max(5, Number(durationMin) || 30),
    rpe,
    feeling,
    note,
    au: Math.round((Number(durationMin) || 30) * rpe),
    climbingDetails: sport === 'climbing' ? climbingDetails : undefined,
    badmintonDetails: sport === 'badminton' ? badmintonDetails : undefined,
    cyclingDetails: sport === 'cycling' ? cyclingDetails : undefined,
    homeExercises: sport === 'home' ? homeExercises : undefined,
  };

  const liveContrib = computeWorkoutContribution(previewWorkout, settings);
  const completedSetsTotal =
    sport === 'home'
      ? homeExercises.reduce((acc, ex) => acc + ex.sets.filter((s) => s.completed).length, 0)
      : 0;

  const commitSave = (exercisesOverride?: HomeExerciseLog[]) => {
    const finalExercises = exercisesOverride ?? homeExercises;
    const finalEntry: WorkoutEntry = {
      ...previewWorkout,
      id: editingWorkout?.id || `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: computeSyncedTimestamp(date, todayStr, editingWorkout),
      note: note.trim(),
      homeExercises: sport === 'home' ? finalExercises : undefined,
    };
    if (!editingWorkout) {
      clearWorkoutDraft();
    }
    setShowZeroSetsGuard(false);
    setTimerEndAtMs(null);
    setTimerPausedSec(0);
    setTimerSecondsLeft(0);
    onSaveWorkout(finalEntry, Boolean(editingWorkout));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (sport === 'home' && homeExercises.length > 0 && completedSetsTotal === 0) {
      triggerHaptic('warning', settings.hapticsEnabled);
      setShowZeroSetsGuard(true);
      return;
    }
    commitSave();
  };

  const handleCompleteAllAndSave = () => {
    const now = Date.now();
    const marked = homeExercises.map((ex) => ({
      ...ex,
      sets: ex.sets.map((s) => ({
        ...s,
        completed: true,
        completedAt: s.completedAt ?? now,
      })),
    }));
    setHomeExercises(marked);
    commitSave(marked);
  };

  const showFloatingTimer = sport === 'home' && (timerRunning || timerSecondsLeft > 0);

  return (
    <form
      onSubmit={handleSave}
      className={`space-y-5 ${showFloatingTimer ? 'pb-36 lg:pb-24' : 'pb-20 lg:pb-6'}`}
    >
      {(editingWorkout || repeatingWorkout) && (
        <div className="flex items-center justify-between rounded-2xl bg-[#1A2433] border border-[#A8C7FA]/30 px-4 py-3 text-xs">
          <span className="font-semibold text-[#A8C7FA]">
            {editingWorkout
              ? `Upravuješ existující záznam z ${editingWorkout.date}`
              : 'Předvyplněno podle minulého tréninku – stačí odškrtat série a uložit'}
          </span>
          <button
            type="button"
            onClick={onCancelEdit}
            className="min-h-[36px] px-2 font-semibold text-[#E6E9ED] underline shrink-0 ml-2"
          >
            Zrušit
          </button>
        </div>
      )}

      {!editingWorkout && !repeatingWorkout && restoredFromDraft && (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#17251E] border border-[#22C55E]/30 px-4 py-2.5 text-xs">
          <span className="font-medium text-[#86EFAC]">
            Rozpracovaný trénink obnoven – série i pauza zůstaly zachovány
          </span>
          <button
            type="button"
            onClick={discardDraft}
            className="min-h-[36px] px-2 font-semibold text-[#CBD5E1] hover:text-white underline shrink-0"
          >
            Začít znovu
          </button>
        </div>
      )}

      {/* Sport Selector with Crisp Vector Icons & Subtle Active Sport Backdrop */}
      {(() => {
        const activeSportCard =
          SPORT_TAB_CARDS.find((item) => item.id === sport) ?? SPORT_TAB_CARDS[0];
        const backdropFailed = Boolean(failedSportImages[activeSportCard.id]);
        return (
          <section
            className={`relative overflow-hidden rounded-3xl bg-[#15191D] border p-4 sm:p-5 transition-colors ${activeSportCard.cardBorderClass}`}
          >
            {!backdropFailed && (
              <img
                key={activeSportCard.id}
                src={activeSportCard.image}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedSportImages((prev) => ({
                    ...prev,
                    [activeSportCard.id]: true,
                  }))
                }
                className={`pointer-events-none select-none absolute inset-0 h-full w-full opacity-48 transition-opacity duration-300 ${activeSportCard.imageClassName}`}
              />
            )}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${activeSportCard.activeScrimClass}`}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1113]/80 via-[#0E1113]/22 to-[#0E1113]/28"
            />

            <div className="relative z-10 space-y-4">
              <div
                className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
                role="tablist"
                aria-label="Výběr aktivity"
              >
                {SPORT_TAB_CARDS.map((item) => {
                  const isActive = sport === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSportChange(item.id)}
                      className={`group min-h-[82px] sm:min-h-[88px] flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-3 py-2.5 backdrop-blur-sm transition-all active:scale-[0.98] ${
                        isActive
                          ? item.activeButtonClass
                          : 'bg-[#111518]/65 border-white/[0.1] text-[#E2E8F0] hover:bg-[#171D23]/80 hover:border-white/[0.2] hover:text-white'
                      }`}
                    >
                      <SportVectorIcon
                        sport={item.id}
                        className={`w-7 h-7 sm:w-8 sm:h-8 transition-transform duration-150 group-hover:scale-105 ${
                          isActive ? item.iconColorClass : 'text-[#9BA3AF] group-hover:text-[#E6E9ED]'
                        }`}
                      />
                      <span
                        className={`text-xs sm:text-sm font-semibold tracking-tight whitespace-nowrap ${
                          isActive ? 'text-white' : 'text-[#CBD5E1]'
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>

        {/* Keyboard-free Date Selector */}
        <div className="space-y-2">
          <span className="block text-xs font-medium text-[#CBD5E1] drop-shadow-sm">Datum aktivity</span>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                setDate(todayStr);
                setShowCustomDate(false);
              }}
              className={`min-h-[42px] rounded-xl text-xs font-semibold transition-colors ${
                date === todayStr && !showCustomDate
                  ? 'bg-[#A8C7FA] text-[#062E6F]'
                  : 'bg-[#111518]/80 backdrop-blur-xs text-[#CBD5E1] border border-white/[0.08]'
              }`}
            >
              Dnes
            </button>
            <button
              type="button"
              onClick={() => {
                setDate(yesterdayStr);
                setShowCustomDate(false);
              }}
              className={`min-h-[42px] rounded-xl text-xs font-semibold transition-colors ${
                date === yesterdayStr && !showCustomDate
                  ? 'bg-[#A8C7FA] text-[#062E6F]'
                  : 'bg-[#111518]/80 backdrop-blur-xs text-[#CBD5E1] border border-white/[0.08]'
              }`}
            >
              Včera
            </button>
            <button
              type="button"
              onClick={() => setShowCustomDate((v) => !v)}
              className={`min-h-[42px] rounded-xl text-xs font-semibold transition-colors ${
                showCustomDate || (date !== todayStr && date !== yesterdayStr)
                  ? 'bg-[#A8C7FA]/25 border border-[#A8C7FA] text-[#A8C7FA]'
                  : 'bg-[#111518]/80 backdrop-blur-xs text-[#CBD5E1] border border-white/[0.08]'
              }`}
            >
              Jiný den
            </button>
          </div>
          {(showCustomDate || (date !== todayStr && date !== yesterdayStr)) && (
            <input
              id="w-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="min-h-[44px] w-full rounded-xl bg-[#111518]/88 border border-white/[0.1] px-3 text-sm font-mono-tabular text-[#E6E9ED]"
            />
          )}
        </div>

        {/* Keyboard-free Duration Picker */}
        <TouchTimeControl
          label="Délka aktivity"
          value={durationMin}
          min={10}
          max={240}
          step={5}
          sliderStep={5}
          unit="min"
          presets={SPORT_DURATION_PRESETS[sport]}
          hapticsEnabled={settings.hapticsEnabled}
          soundEnabled={settings.soundEnabled}
          onChange={setDurationMin}
          formatPreset={(m) => `${m}m`}
          subtitle={`${previewWorkout.au} AU`}
        />

        {/* RPE 1-10 */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs drop-shadow-sm">
            <span className="text-[#E2E8F0] font-medium">Náročnost RPE (1–10)</span>
            <span className="font-mono-tabular font-bold text-[#A8C7FA]">{rpe} / 10</span>
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setRpe(val)}
                className={`min-h-[42px] rounded-xl font-mono-tabular text-sm font-semibold transition-colors ${
                  rpe === val
                    ? 'bg-[#A8C7FA] text-[#062E6F]'
                    : 'bg-[#111518]/80 backdrop-blur-xs text-[#CBD5E1] border border-white/[0.08]'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>

        {/* Feeling */}
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'fresh', label: 'Svěží' },
              { id: 'normal', label: 'Normální' },
              { id: 'exhausted', label: 'Vyčerpaný' },
            ] as { id: FeelingState; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFeeling(f.id)}
              className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-medium transition-colors ${
                feeling === f.id
                  ? 'bg-[#A8C7FA] text-[#062E6F] font-semibold'
                  : 'bg-[#111518]/80 backdrop-blur-xs text-[#CBD5E1] border border-white/[0.08]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
            </div>
          </section>
        );
      })()}

      {/* Sport-specific details */}
      {sport === 'climbing' && (
        <section className="rounded-3xl bg-[#171B1F] border border-white/[0.07] p-4 sm:p-5 space-y-4">
          <h2 className="text-base font-semibold text-[#E6E9ED]">Podrobnosti lezení</h2>

          {/* 1-tap Style chips */}
          <div className="space-y-1.5">
            <span className="block text-xs text-[#9BA3AF]">Styl lezení</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'boulder', label: 'Bouldering' },
                  { id: 'lead', label: 'Lano (tahání)' },
                  { id: 'toprope', label: 'Top-rope' },
                  { id: 'hangboard', label: 'Vis na liště' },
                ] as { id: ClimbingDetails['style']; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap', settings.hapticsEnabled);
                    setClimbingDetails((p) => ({ ...p, style: opt.id }));
                  }}
                  className={`min-h-[44px] rounded-xl px-2.5 text-xs font-semibold transition-colors ${
                    climbingDetails.style === opt.id
                      ? 'bg-[#A8C7FA] text-[#062E6F]'
                      : 'bg-[#111518] text-[#CBD5E1] border border-white/[0.06]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 1-tap Wall Angle & Grip Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="block text-xs text-[#9BA3AF]">Profil stěny</span>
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
                    onClick={() => {
                      triggerHaptic('tap', settings.hapticsEnabled);
                      setClimbingDetails((p) => ({ ...p, wallAngle: ang.id }));
                    }}
                    className={`min-h-[44px] rounded-xl text-xs font-semibold transition-colors ${
                      climbingDetails.wallAngle === ang.id
                        ? 'bg-[#A8C7FA] text-[#062E6F]'
                        : 'bg-[#111518] text-[#CBD5E1] border border-white/[0.06]'
                    }`}
                  >
                    {ang.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#9BA3AF]">Převažující úchop</span>
                <span className="text-[11px] text-[#FBBF24]">
                  {climbingDetails.gripType === 'crimps'
                    ? 'Vyšší zátěž poutek A2/A4'
                    : climbingDetails.gripType === 'slopers'
                      ? 'Více zápěstí & ramena'
                      : 'Zpřesňuje zátěž šlach'}
                </span>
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
                    onClick={() => {
                      triggerHaptic('tap', settings.hapticsEnabled);
                      setClimbingDetails((p) => ({ ...p, gripType: g.id }));
                    }}
                    className={`min-h-[44px] rounded-xl text-xs font-semibold transition-colors ${
                      (climbingDetails.gripType ?? 'mixed') === g.id
                        ? 'bg-[#F59E0B]/20 border border-[#F59E0B] text-[#FBBF24]'
                        : 'bg-[#111518] text-[#CBD5E1] border border-white/[0.06]'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 1-tap Intensity & Grade */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="block text-xs text-[#9BA3AF]">Charakter</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'tech', label: 'Technika' },
                    { id: 'endurance', label: 'Vytrvalost' },
                    { id: 'power', label: 'Síla / limit' },
                  ] as { id: ClimbingDetails['intensity']; label: string }[]
                ).map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('tap', settings.hapticsEnabled);
                      setClimbingDetails((p) => ({ ...p, intensity: ch.id }));
                    }}
                    className={`min-h-[44px] rounded-xl px-1.5 text-xs font-semibold transition-colors ${
                      climbingDetails.intensity === ch.id
                        ? 'bg-[#A8C7FA]/25 border border-[#A8C7FA] text-[#A8C7FA]'
                        : 'bg-[#111518] text-[#CBD5E1] border border-white/[0.06]'
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs text-[#9BA3AF]">Obtížnost</span>
              <div className="grid grid-cols-5 gap-1">
                {['5+–6A', '6A–6B', '6B+–6C', '7A–7A+', '7B+'].map((gr) => (
                  <button
                    key={gr}
                    type="button"
                    onClick={() => {
                      triggerHaptic('tap', settings.hapticsEnabled);
                      setClimbingDetails((p) => ({ ...p, grade: gr }));
                    }}
                    className={`min-h-[44px] rounded-xl px-1 text-[11px] font-mono-tabular font-semibold transition-colors ${
                      climbingDetails.grade === gr
                        ? 'bg-[#A8C7FA] text-[#062E6F]'
                        : 'bg-[#111518] text-[#CBD5E1] border border-white/[0.06]'
                    }`}
                  >
                    {gr}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Route / boulder count */}
          <div>
            <span className="block text-xs text-[#9BA3AF] mb-1.5">Počet cest / boulderů</span>
            <div className="flex items-center gap-2 rounded-xl bg-[#111518] border border-white/[0.08] px-2 py-1">
              <button
                type="button"
                onClick={() =>
                  setClimbingDetails((p) => ({ ...p, routeCount: Math.max(1, p.routeCount - 2) }))
                }
                aria-label="Snížit počet cest"
                className="min-h-[40px] min-w-[44px] flex items-center justify-center rounded-lg bg-[#1E2329]"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="flex-1 text-center font-mono-tabular text-sm font-semibold">
                {climbingDetails.routeCount} cest / boulderů
              </span>
              <button
                type="button"
                onClick={() =>
                  setClimbingDetails((p) => ({ ...p, routeCount: Math.min(80, p.routeCount + 2) }))
                }
                aria-label="Zvýšit počet cest"
                className="min-h-[40px] min-w-[44px] flex items-center justify-center rounded-lg bg-[#1E2329]"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      )}

      {sport === 'badminton' && (
        <section className="rounded-3xl bg-[#171B1F] border border-white/[0.07] p-4 sm:p-5 space-y-4">
          <h2 className="text-base font-semibold text-[#E6E9ED]">Podrobnosti badmintonu</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#9BA3AF] mb-1">Disciplína</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'singles', label: 'Singl' },
                    { id: 'doubles', label: 'Debl' },
                    { id: 'drills', label: 'Nácvik' },
                  ] as { id: BadmintonDetails['matchType']; label: string }[]
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      setBadmintonDetails((p) => ({ ...p, matchType: m.id }))
                    }
                    className={`min-h-[44px] rounded-xl text-xs font-medium ${
                      badmintonDetails.matchType === m.id
                        ? 'bg-[#A8C7FA] text-[#062E6F] font-semibold'
                        : 'bg-[#111518] text-[#CBD5E1] border border-white/[0.06]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="block text-xs text-[#9BA3AF] mb-1">Počet setů</span>
              <div className="grid grid-cols-5 gap-1.5">
                {[2, 3, 4, 5, 6].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setBadmintonDetails((p) => ({ ...p, setsCount: cnt }))}
                    className={`min-h-[44px] rounded-xl font-mono-tabular text-sm font-semibold ${
                      badmintonDetails.setsCount === cnt
                        ? 'bg-[#A8C7FA] text-[#062E6F]'
                        : 'bg-[#111518] text-[#CBD5E1] border border-white/[0.06]'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {sport === 'cycling' && (
        <section className="rounded-3xl bg-[#171B1F] border border-white/[0.07] p-4 sm:p-5 space-y-4">
          <h2 className="text-base font-semibold text-[#E6E9ED]">Podrobnosti jízdy na kole</h2>
          <TouchTimeControl
            label="Ujetá vzdálenost"
            value={cyclingDetails.distanceKm}
            min={5}
            max={160}
            step={5}
            sliderStep={1}
            unit="km"
            presets={[15, 25, 35, 50, 75, 100]}
            hapticsEnabled={settings.hapticsEnabled}
            soundEnabled={settings.soundEnabled}
            onChange={(km) => setCyclingDetails((p) => ({ ...p, distanceKm: km }))}
            formatPreset={(k) => `${k}km`}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#9BA3AF] mb-1">Terén</label>
              <select
                value={cyclingDetails.terrain}
                onChange={(e) =>
                  setCyclingDetails((p) => ({
                    ...p,
                    terrain: e.target.value as CyclingDetails['terrain'],
                  }))
                }
                className="min-h-[44px] w-full rounded-xl bg-[#111518] border border-white/[0.08] px-3 text-sm text-[#E6E9ED]"
              >
                <option value="flat">Rovina</option>
                <option value="rolling">Zvlněný profil</option>
                <option value="hills">Kopce / stoupání</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#9BA3AF] mb-1">Intenzita</label>
              <select
                value={cyclingDetails.intensity}
                onChange={(e) =>
                  setCyclingDetails((p) => ({
                    ...p,
                    intensity: e.target.value as CyclingDetails['intensity'],
                  }))
                }
                className="min-h-[44px] w-full rounded-xl bg-[#111518] border border-white/[0.08] px-3 text-sm text-[#E6E9ED]"
              >
                <option value="z2">Lehká vytrvalost (Z2)</option>
                <option value="tempo">Tempo</option>
                <option value="intervals">Intervaly / práh</option>
              </select>
            </div>
          </div>
        </section>
      )}

      {/* Home Strength Training */}
      {sport === 'home' && (
        <div className="space-y-4">
          {/* Rest Timer Bar */}
          <section className="rounded-3xl bg-[#171B1F] border border-[#A8C7FA]/25 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-[#9BA3AF]">
                {timerRunning
                  ? 'Pauza běží (přesný odpočet i při zhasnutém displeji)'
                  : 'Časovač pauzy (spouští se po sérii)'}
              </div>
              <div className="text-2xl font-bold font-mono-tabular text-[#A8C7FA]">
                {timerSecondsLeft > 0
                  ? formatTimer(timerSecondsLeft)
                  : formatTimer(settings.defaultRestSec)}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => adjustRestTimer(-15)}
                className="min-h-[44px] px-3 rounded-xl bg-[#222830] text-xs font-semibold font-mono-tabular hover:bg-[#2B333E]"
              >
                −15 s
              </button>
              <button
                type="button"
                onClick={() => adjustRestTimer(15)}
                className="min-h-[44px] px-3 rounded-xl bg-[#222830] text-xs font-semibold font-mono-tabular hover:bg-[#2B333E]"
              >
                +15 s
              </button>
              <button
                type="button"
                onClick={toggleTimerRunning}
                aria-label={timerRunning ? 'Pozastavit časovač' : 'Spustit časovač'}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#A8C7FA] text-[#062E6F]"
              >
                {timerRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </button>
              <button
                type="button"
                onClick={resetRestTimer}
                aria-label="Obnovit výchozí pauzu"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#222830] text-[#E6E9ED]"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setTimerMuted((m) => !m)}
                aria-label={timerMuted ? 'Zapnout zvuk' : 'Ztlumit zvuk'}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#222830] text-[#CBD5E1]"
              >
                {timerMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </section>

          {/* Home Templates & Free Block Add */}
          <div className="rounded-3xl bg-[#171B1F] border border-white/[0.07] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#CBD5E1]">Sestava domácího tréninku</span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => applyHomeTemplate('climbing_min')}
                  className="min-h-[36px] rounded-xl bg-[#A8C7FA]/15 border border-[#A8C7FA]/45 px-3 text-xs font-semibold text-[#A8C7FA] hover:bg-[#A8C7FA]/25"
                >
                  Doplněk k lezení (minimum)
                </button>
                <button
                  type="button"
                  onClick={() => applyHomeTemplate('full_body')}
                  className="min-h-[36px] rounded-xl bg-[#111518] border border-white/[0.08] px-3 text-xs font-medium text-[#CBD5E1] hover:bg-[#222830]"
                >
                  Celé tělo (4 bloky)
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {ADDABLE_PATTERNS.map((item) => (
                <button
                  key={item.pattern}
                  type="button"
                  onClick={() => addExerciseBlock(item.pattern)}
                  className="min-h-[36px] rounded-xl bg-[#111518] border border-white/[0.07] px-2.5 text-xs font-medium text-[#9BA3AF] hover:text-[#E6E9ED] hover:border-white/20 transition-colors"
                >
                  {item.shortLabel}
                </button>
              ))}
            </div>
          </div>

          {/* Exercise Blocks with Keyboard-free Steppers */}
          <div className="space-y-4">
            {homeExercises.map((ex, exIdx) => {
              const variants = EXERCISE_LIBRARY.filter((e) => e.pattern === ex.pattern);
              const exDef = EXERCISE_LIBRARY.find((e) => e.id === ex.exerciseId);
              const showSupportToggle = Boolean(exDef?.supportsAssistance || ex.supportLevel);
              const activeSupport: SupportLevel =
                ex.supportLevel ?? exDef?.defaultSupportLevel ?? 'assisted';
              const doneCount = ex.sets.filter((s) => s.completed).length;
              const prevSnapshot = getLatestHomeExerciseSnapshot(workouts, ex.exerciseId);

              return (
                <section
                  key={ex.id}
                  className="rounded-3xl bg-[#171B1F] border border-white/[0.07] p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#A8C7FA]">
                      {MOVEMENT_PATTERN_LABELS[ex.pattern]}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => copyFirstSetToAll(exIdx)}
                        title="Zkopírovat hodnoty 1. série do ostatních"
                        className="min-h-[40px] inline-flex items-center gap-1 rounded-xl bg-[#222830] px-2.5 text-xs text-[#CBD5E1] hover:text-white"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Dle 1. série
                      </button>
                      <button
                        type="button"
                        onClick={() => markAllSetsDone(exIdx)}
                        className="min-h-[40px] inline-flex items-center gap-1 rounded-xl bg-[#17251E] border border-[#22C55E]/30 px-2.5 text-xs font-medium text-[#4ADE80]"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        {doneCount}/{ex.sets.length}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeExerciseBlock(exIdx)}
                        aria-label="Odebrat cvik z tréninku"
                        title="Odebrat tento cvik z tréninku"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#222830] text-[#9BA3AF] hover:text-[#F87171]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={ex.exerciseId}
                      onChange={(e) => changeExerciseVariant(exIdx, e.target.value)}
                      className="min-h-[44px] flex-1 rounded-xl bg-[#111518] border border-white/[0.08] px-3 text-sm font-semibold text-[#E6E9ED]"
                    >
                      {variants.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => removeLastSet(exIdx)}
                        aria-label="Odebrat sérii"
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#222830] text-[#E6E9ED]"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => addSet(exIdx)}
                        aria-label="Přidat sérii"
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#222830] text-[#E6E9ED]"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {prevSnapshot && (
                    <div className="text-[11px] text-[#9BA3AF] font-mono-tabular">
                      Minule ({formatCzShortDate(prevSnapshot.date)}): {prevSnapshot.setsCount}×
                      {prevSnapshot.typicalReps}
                      {prevSnapshot.maxWeightKg > 0
                        ? ` · +${String(prevSnapshot.maxWeightKg).replace('.', ',')} kg`
                        : ''}
                      {prevSnapshot.supportLevel
                        ? ` · ${getSupportLevelLabel(prevSnapshot.supportLevel)}`
                        : ''}
                    </div>
                  )}

                  {showSupportToggle && (
                    <div className="rounded-2xl bg-[#111518] border border-white/[0.06] p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#9BA3AF]">Provedení cviku (progres)</span>
                        <span className="font-semibold text-[#A8C7FA]">
                          {getSupportLevelLabel(activeSupport)}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'assisted', label: 'S oporou' },
                            { id: 'light_support', label: 'Lehká opora' },
                            { id: 'unassisted', label: 'Bez opory' },
                          ] as { id: SupportLevel; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateExerciseSupportLevel(exIdx, opt.id)}
                            className={`min-h-[38px] rounded-xl text-xs font-semibold transition-colors ${
                              activeSupport === opt.id
                                ? 'bg-[#A8C7FA] text-[#062E6F]'
                                : 'bg-[#171B1F] text-[#CBD5E1] border border-white/[0.06]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Sets list with touch − / + steppers */}
                  <div className="space-y-2">
                    <div className="grid grid-cols-12 items-center gap-1.5 px-1 text-[11px] text-[#9BA3AF]">
                      <div className="col-span-4">Opakování</div>
                      <div className="col-span-4">+ kg</div>
                      <div className="col-span-2 flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => setShowRirHelp((v) => !v)}
                          aria-label="Co znamená RIR"
                          className="inline-flex items-center gap-1 text-[#A8C7FA] hover:underline py-1"
                        >
                          <span>RIR</span>
                          <Info className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="col-span-2 text-right">Hotovo</div>
                    </div>

                    {showRirHelp && exIdx === 0 && (
                      <div className="rounded-xl bg-[#111518] border border-white/[0.06] px-3 py-2 text-[11px] text-[#CBD5E1]">
                        <strong className="text-[#A8C7FA]">RIR (rezerva opakování):</strong> kolik
                        čistých opakování bys na konci série ještě zvládl (0 = maximum, 2 = ideální
                        rezerva pro sílu i regeneraci).
                      </div>
                    )}

                    {ex.sets.map((s, sIdx) => (
                      <div
                        key={s.id}
                        className={`grid grid-cols-12 items-center gap-1.5 rounded-2xl p-1.5 transition-colors ${
                          s.completed
                            ? 'bg-[#17251E] border border-[#22C55E]/30'
                            : 'bg-[#111518] border border-white/[0.05]'
                        }`}
                      >
                        {/* Reps − / + */}
                        <div className="col-span-4 flex items-center justify-between rounded-xl bg-[#171B1F] px-1 py-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateSetField(exIdx, sIdx, { reps: Math.max(1, s.reps - 1) })
                            }
                            aria-label={`Snížit opakování série ${sIdx + 1}`}
                            className="min-h-[36px] min-w-[28px] flex items-center justify-center rounded-lg text-[#CBD5E1] hover:bg-white/[0.06]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono-tabular text-sm font-semibold text-[#E6E9ED]">
                            {s.reps}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateSetField(exIdx, sIdx, { reps: Math.min(100, s.reps + 1) })
                            }
                            aria-label={`Zvýšit opakování série ${sIdx + 1}`}
                            className="min-h-[36px] min-w-[28px] flex items-center justify-center rounded-lg text-[#CBD5E1] hover:bg-white/[0.06]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Added Weight − / + (±1 kg) */}
                        <div className="col-span-4 flex items-center justify-between rounded-xl bg-[#171B1F] px-1 py-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateSetField(exIdx, sIdx, {
                                addedWeightKg: Math.max(0, Number((s.addedWeightKg - 1).toFixed(1))),
                              })
                            }
                            aria-label={`Snížit zátěž série ${sIdx + 1}`}
                            className="min-h-[36px] min-w-[28px] flex items-center justify-center rounded-lg text-[#CBD5E1] hover:bg-white/[0.06]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono-tabular text-sm font-semibold text-[#E6E9ED]">
                            {s.addedWeightKg}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateSetField(exIdx, sIdx, {
                                addedWeightKg: Math.min(200, Number((s.addedWeightKg + 1).toFixed(1))),
                              })
                            }
                            aria-label={`Zvýšit zátěž série ${sIdx + 1}`}
                            className="min-h-[36px] min-w-[28px] flex items-center justify-center rounded-lg text-[#CBD5E1] hover:bg-white/[0.06]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* RIR tap cycle (0 -> 1 -> 2 -> 3) */}
                        <div className="col-span-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateSetField(exIdx, sIdx, {
                                rir: ((s.rir + 1) % 4) as RirValue,
                              })
                            }
                            aria-label={`RIR série ${sIdx + 1}`}
                            className="min-h-[40px] w-full rounded-xl bg-[#171B1F] font-mono-tabular text-sm font-semibold text-[#A8C7FA]"
                          >
                            {s.rir}
                          </button>
                        </div>

                        {/* Complete toggle */}
                        <div className="col-span-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() => toggleSetCompleted(exIdx, sIdx)}
                            aria-label={`Označit sérii ${sIdx + 1} jako ${
                              s.completed ? 'nedokončenou' : 'dokončenou'
                            }`}
                            className={`min-h-[40px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
                              s.completed
                                ? 'bg-[#22C55E] text-[#052E16]'
                                : 'bg-[#222830] text-[#9BA3AF] hover:text-[#E6E9ED]'
                            }`}
                          >
                            <Check className="w-5 h-5 stroke-[2.5]" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* Live Muscle Impact Preview */}
      <section className="rounded-3xl bg-[#171B1F] border border-white/[0.07] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#E6E9ED]">
            Živý dopad na svalovou mapu
          </h3>
          {sport === 'home' && (
            <span className="font-mono-tabular text-xs text-[#9BA3AF]">
              Dokončeno: {completedSetsTotal} sérií
            </span>
          )}
        </div>

        {Object.keys(liveContrib.muscles).length === 0 ? (
          <p className="text-xs text-[#9BA3AF]">
            {sport === 'home'
              ? 'Zaškrtni alespoň jednu dokončenou sérii.'
              : 'Zvol délku a RPE pro výpočet zatížení.'}
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {(
              Object.entries(liveContrib.muscles) as [
                MuscleGroupId,
                { directSets: number; indirectSets: number; weightedSets: number },
              ][]
            )
              .sort((a, b) => b[1].weightedSets - a[1].weightedSets)
              .map(([mId, val]) => (
                <div
                  key={mId}
                  className="rounded-xl bg-[#111518] border border-white/[0.05] px-3 py-2 text-xs"
                >
                  <div className="font-medium text-[#E6E9ED] truncate">
                    {MUSCLE_META[mId].name}
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-[#A8C7FA]">
                    {val.weightedSets.toFixed(1)} v.s.{' '}
                    <span className="text-[#9BA3AF]">
                      ({val.directSets}př/{val.indirectSets}nepř)
                    </span>
                  </div>
                </div>
              ))}
          </div>
        )}
      </section>

      {/* Note + Save Button */}
      <section className="rounded-3xl bg-[#171B1F] border border-white/[0.07] p-4 sm:p-5 space-y-3">
        <label htmlFor="w-note" className="block text-xs text-[#9BA3AF]">
          Poznámka k tréninku (nepovinné)
        </label>
        <textarea
          id="w-note"
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Poznámka ke kvalitě pohybu, pocitům v kloubech nebo podmínkám…"
          className="w-full rounded-xl bg-[#111518] border border-white/[0.08] p-3 text-sm text-[#E6E9ED] placeholder:text-[#64748B]"
        />

        {showZeroSetsGuard && sport === 'home' && completedSetsTotal === 0 && (
          <div className="rounded-2xl bg-[#251E14] border border-[#F59E0B]/40 p-3.5 space-y-2.5">
            <div className="flex items-start gap-2 text-xs text-[#FDE68A]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FBBF24]" />
              <span>
                Nemáš odškrtnutou žádnou dokončenou sérii – trénink by se nepromítl do svalové mapy
                ani grafu progresu.
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCompleteAllAndSave}
                className="min-h-[44px] rounded-xl bg-[#22C55E] px-3 text-xs font-bold text-[#052E16]"
              >
                Označit všechny série jako hotové a uložit
              </button>
              <button
                type="button"
                onClick={() => commitSave()}
                className="min-h-[44px] rounded-xl bg-[#222830] px-3 text-xs font-medium text-[#CBD5E1]"
              >
                Uložit i bez sérií
              </button>
            </div>
          </div>
        )}

        <button
          type="submit"
          className="w-full min-h-[50px] rounded-2xl bg-[#A8C7FA] text-[#062E6F] font-bold text-base hover:bg-[#BED6FB] active:scale-[0.99] transition-transform"
        >
          {editingWorkout ? 'Uložit změny tréninku' : 'Uložit trénink'}
        </button>
      </section>

      {/* Floating Sticky Rest Timer Bar (visible while scrolling through exercises) */}
      {showFloatingTimer && (
        <div
          role="region"
          aria-label="Běžící časovač pauzy"
          className="fixed bottom-[calc(88px_+_max(28px,env(safe-area-inset-bottom)))] md:bottom-5 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-24px)] max-w-md rounded-2xl bg-[#1A2433]/95 backdrop-blur-md border border-[#A8C7FA]/40 px-3.5 py-2.5 shadow-2xl flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#A8C7FA]/20 text-[#A8C7FA]">
              <Timer className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] text-[#9BA3AF] leading-none">
                {timerRunning ? 'Pauza mezi sériemi' : 'Pauza pozastavena'}
              </div>
              <div className="mt-0.5 text-lg font-bold font-mono-tabular text-[#E6E9ED] leading-tight">
                {formatTimer(timerSecondsLeft)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => adjustRestTimer(30)}
              className="min-h-[40px] px-2.5 rounded-xl bg-[#222830] text-xs font-semibold font-mono-tabular text-[#E6E9ED] hover:bg-[#2B333E]"
            >
              +30 s
            </button>
            <button
              type="button"
              onClick={toggleTimerRunning}
              aria-label={timerRunning ? 'Pozastavit pauzu' : 'Pokračovat v pauze'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#A8C7FA] text-[#062E6F]"
            >
              {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={resetRestTimer}
              aria-label="Přeskočit pauzu"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#222830] text-[#CBD5E1] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </form>
  );
};

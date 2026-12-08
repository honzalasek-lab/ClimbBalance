import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Copy,
  Dumbbell,
  Flame,
  Gauge,
  Info,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  StickyNote,
  Timer,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import sportBadmintonImg from '../assets/images/sport_badminton_1796244675307.jpg';
import sportClimbingImg from '../assets/images/sport_climbing_1796244673766.jpg';
import sportCyclingImg from '../assets/images/sport_cycling_1796244675214.jpg';
import sportHomeWorkoutImg from '../assets/images/sport_home_mat_1796246279932.jpg';
import { SportVectorIcon } from './SportVectorIcon';
import { ExercisePictogram, PATTERN_VISUAL_THEMES } from './ExercisePictogram';
import { RpeSliderControl } from './RpeSliderControl';
import {
  MobilityPhase,
  SPORT_MOBILITY_PROTOCOLS,
  getSportMobilitySafetyNote,
} from '../data/mobilityProtocols';
import { SPORT_VISUAL_THEMES } from '../data/sportThemes';
import {
  EXERCISE_LIBRARY,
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
  JointTendonId,
  JointTendonStats,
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
  getSportLabel,
  getSupportLevelLabel,
  getTodayDateStr,
  getYesterdayDateStr,
  loadWorkoutDraft,
  saveWorkoutDraft,
} from '../utils/calculations';
import { playTimerChime, triggerHaptic, unlockAudio } from '../utils/hapticsAndAudio';
import { TouchTimeControl } from './TouchTimeControl';

interface WorkoutTabProps {
  settings: AppSettings;
  workouts: WorkoutEntry[];
  jointStats?: Record<JointTendonId, JointTendonStats>;
  editingWorkout: WorkoutEntry | null;
  repeatingWorkout?: WorkoutEntry | null;
  onActiveSportChange?: (sport: SportType) => void;
  onOpenMobilityGuide?: (sport: SportType, phase: MobilityPhase) => void;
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
  inactiveButtonClass: string;
  iconBoxClass: string;
  iconColorClass: string;
  activeScrimClass: string;
}[] = [
  {
    id: 'home',
    label: 'Doma',
    image: sportHomeWorkoutImg,
    imageClassName: 'object-cover object-[50%_58%]',
    cardBorderClass: 'border-[#3B82F6]/45 dark:border-[#A8C7FA]/35',
    activeButtonClass:
      'bg-[#1D4ED8]/90 border-[#93C5FD] text-white ring-2 ring-[#93C5FD]/50 shadow-lg shadow-blue-950/40',
    inactiveButtonClass:
      'bg-[#111824]/78 border-[#60A5FA]/35 text-[#E2E8F0] hover:bg-[#172438]/90 hover:border-[#60A5FA]/70',
    iconBoxClass: 'bg-[#60A5FA]/20 border-[#60A5FA]/45 text-[#93C5FD]',
    iconColorClass: 'text-[#93C5FD]',
    activeScrimClass: 'from-[#0E1113]/85 via-[#111822]/62 to-[#1B3352]/28',
  },
  {
    id: 'climbing',
    label: 'Lezení',
    image: sportClimbingImg,
    imageClassName: 'object-cover object-[50%_32%]',
    cardBorderClass: 'border-[#F59E0B]/45 dark:border-[#F59E0B]/35',
    activeButtonClass:
      'bg-[#B45309]/92 border-[#FCD34D] text-white ring-2 ring-[#F59E0B]/55 shadow-lg shadow-amber-950/40',
    inactiveButtonClass:
      'bg-[#1C160C]/78 border-[#F59E0B]/35 text-[#FEF3C7] hover:bg-[#2B1F0D]/90 hover:border-[#F59E0B]/70',
    iconBoxClass: 'bg-[#F59E0B]/20 border-[#F59E0B]/45 text-[#FBBF24]',
    iconColorClass: 'text-[#FBBF24]',
    activeScrimClass: 'from-[#0E1113]/85 via-[#1C160E]/62 to-[#4D2E08]/28',
  },
  {
    id: 'badminton',
    label: 'Badminton',
    image: sportBadmintonImg,
    imageClassName: 'object-cover object-center',
    cardBorderClass: 'border-[#10B981]/45 dark:border-[#34D399]/35',
    activeButtonClass:
      'bg-[#047857]/92 border-[#6EE7B7] text-white ring-2 ring-[#34D399]/55 shadow-lg shadow-emerald-950/40',
    inactiveButtonClass:
      'bg-[#0C1C17]/78 border-[#34D399]/35 text-[#D1FAE5] hover:bg-[#102B22]/90 hover:border-[#34D399]/70',
    iconBoxClass: 'bg-[#34D399]/20 border-[#34D399]/45 text-[#34D399]',
    iconColorClass: 'text-[#34D399]',
    activeScrimClass: 'from-[#0E1113]/85 via-[#0F1B17]/62 to-[#0E4030]/28',
  },
  {
    id: 'cycling',
    label: 'Kolo',
    image: sportCyclingImg,
    imageClassName: 'object-cover object-[50%_35%]',
    cardBorderClass: 'border-[#EC4899]/45 dark:border-[#F472B6]/35',
    activeButtonClass:
      'bg-[#BE185D]/92 border-[#F9A8D4] text-white ring-2 ring-[#F472B6]/55 shadow-lg shadow-pink-950/40',
    inactiveButtonClass:
      'bg-[#1D0F18]/78 border-[#F472B6]/35 text-[#FCE7F3] hover:bg-[#2E1424]/90 hover:border-[#F472B6]/70',
    iconBoxClass: 'bg-[#F472B6]/20 border-[#F472B6]/45 text-[#F472B6]',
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
  jointStats,
  editingWorkout,
  repeatingWorkout = null,
  onActiveSportChange,
  onOpenMobilityGuide,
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
  const enabledSports: SportType[] =
    settings.enabledSports && settings.enabledSports.length > 0
      ? settings.enabledSports
      : ['climbing', 'badminton', 'home', 'cycling'];
  const simplifiedMode = settings.simplifiedWorkoutEntry !== false;
  const singleRowMode = settings.singleRowSetEntry !== false;

  const initialSportChoice: SportType =
    sourceWorkout?.sport ??
    (draft?.sport && enabledSports.includes(draft.sport) ? draft.sport : null) ??
    (enabledSports.includes('home') ? 'home' : enabledSports[0]);

  const [sport, setSport] = useState<SportType>(initialSportChoice);
  const [date, setDate] = useState<string>(
    editingWorkout ? editingWorkout.date : draft?.date ?? getTodayDateStr()
  );
  const [showCustomDate, setShowCustomDate] = useState<boolean>(false);
  const dateInputRef = useRef<HTMLInputElement | null>(null);
  const [failedSportImages, setFailedSportImages] = useState<Partial<Record<SportType, boolean>>>({});
  const [durationMin, setDurationMin] = useState<number>(
    sourceWorkout?.durationMin ??
      draft?.durationMin ??
      settings.defaultSportDurations?.[initialSportChoice] ??
      35
  );
  const [rpe, setRpe] = useState<number>(
    sourceWorkout?.rpe ?? draft?.rpe ?? settings.defaultSportRpe?.[initialSportChoice] ?? 7
  );
  const [feeling, setFeeling] = useState<FeelingState>(
    sourceWorkout?.feeling ?? draft?.feeling ?? 'normal'
  );
  const [note, setNote] = useState<string>(editingWorkout?.note ?? draft?.note ?? '');
  const [showZeroSetsGuard, setShowZeroSetsGuard] = useState<boolean>(false);
  const [showRirHelp, setShowRirHelp] = useState<boolean>(false);
  const [showClimbingAdvanced, setShowClimbingAdvanced] = useState<boolean>(false);
  const [showMusclePreview, setShowMusclePreview] = useState<boolean>(false);
  const [showNoteInput, setShowNoteInput] = useState<boolean>(
    Boolean(editingWorkout?.note?.trim() || draft?.note?.trim())
  );
  const [openExerciseTipId, setOpenExerciseTipId] = useState<string | null>(null);
  const [showMobilityPanel, setShowMobilityPanel] = useState<boolean>(false);
  const [mobilityPhase, setMobilityPhase] = useState<MobilityPhase>('warmup');
  const [editingSetIdxByExercise, setEditingSetIdxByExercise] = useState<Record<string, number | null>>({});
  const [removedExerciseUndo, setRemovedExerciseUndo] = useState<{
    exercise: HomeExerciseLog;
    index: number;
  } | null>(null);

  // Climbing details (Default: Lano / lead)
  const [climbingDetails, setClimbingDetails] = useState<ClimbingDetails>(
    sourceWorkout?.climbingDetails ??
      draft?.climbingDetails ?? {
        style: 'lead',
        grade: '6A–6B',
        routeCount: 10,
        wallAngle: 'vertical',
        intensity: 'endurance',
        gripType: 'mixed',
      }
  );

  // Badminton details
  const [badmintonDetails, setBadmintonDetails] = useState<BadmintonDetails>(
    sourceWorkout?.badmintonDetails ??
      draft?.badmintonDetails ?? {
        matchType: 'singles',
        setsCount: 6,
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
  const [timerInitialSec, setTimerInitialSec] = useState<number>(() =>
    Math.max(settings.defaultRestSec || 120, draft?.timerPausedSec ?? 0)
  );
  const timerRunning = timerEndAtMs !== null;
  const [timerMuted, setTimerMuted] = useState<boolean>(!settings.soundEnabled);

  // Sync active sport upward for dynamic sport-reactive backdrop
  useEffect(() => {
    onActiveSportChange?.(sport);
  }, [sport, onActiveSportChange]);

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
      setEditingSetIdxByExercise({});
    }
  }, [editingWorkout, repeatingWorkout]);

  // Keep active sport in sync if user disables it in Settings
  useEffect(() => {
    if (!editingWorkout && !enabledSports.includes(sport)) {
      const next = enabledSports[0] ?? 'home';
      setSport(next);
      setDurationMin(settings.defaultSportDurations?.[next] ?? 60);
      setRpe(settings.defaultSportRpe?.[next] ?? 7);
    }
  }, [editingWorkout, enabledSports, sport, settings.defaultSportDurations, settings.defaultSportRpe]);

  // In single-row mode, ensure every exercise has a dedicated pending "next set" row (e.g. when editing a saved workout)
  useEffect(() => {
    if (!singleRowMode) return;
    const needsPendingSlot = homeExercises.some(
      (ex) => ex.sets.length === 0 || ex.sets.every((s) => s.completed)
    );
    if (!needsPendingSlot) return;
    setHomeExercises((prev) =>
      prev.map((ex) => {
        if (ex.sets.length > 0 && ex.sets.some((s) => !s.completed)) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: `set-next-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              reps: last?.reps ?? 10,
              addedWeightKg: last?.addedWeightKg ?? 0,
              rir: last?.rir ?? 2,
              completed: false,
            },
          ],
        };
      })
    );
  }, [singleRowMode, homeExercises]);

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
        playTimerChime(
          !timerMuted && settings.soundEnabled,
          settings.timerSound ?? 'stopwatch'
        );
        triggerHaptic('timer', settings.timerVibrateEnabled ?? settings.hapticsEnabled);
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
  }, [
    timerEndAtMs,
    timerMuted,
    settings.soundEnabled,
    settings.timerSound,
    settings.timerVibrateEnabled,
    settings.hapticsEnabled,
  ]);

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
      unlockAudio();
      const targetSec = customSec ?? (settings.defaultRestSec || 120);
      setTimerInitialSec(targetSec);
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
        setTimerInitialSec((prev) => Math.max(prev, nextRemaining));
        setTimerEndAtMs(Date.now() + nextRemaining * 1000);
        setTimerSecondsLeft(nextRemaining);
      }
    } else {
      const base = timerSecondsLeft > 0 ? timerSecondsLeft : settings.defaultRestSec || 120;
      const next = Math.max(0, base + deltaSec);
      setTimerInitialSec(Math.max(next, settings.defaultRestSec || 120));
      setTimerPausedSec(next);
      setTimerSecondsLeft(next);
    }
  };

  const toggleTimerRunning = () => {
    unlockAudio();
    triggerHaptic('tap', settings.hapticsEnabled);
    if (timerEndAtMs !== null) {
      const rem = Math.max(0, Math.ceil((timerEndAtMs - Date.now()) / 1000));
      setTimerEndAtMs(null);
      setTimerPausedSec(rem);
      setTimerSecondsLeft(rem);
    } else {
      const startFrom = timerSecondsLeft > 0 ? timerSecondsLeft : settings.defaultRestSec || 120;
      setTimerInitialSec((prev) => Math.max(prev, startFrom));
      setTimerEndAtMs(Date.now() + startFrom * 1000);
      setTimerSecondsLeft(startFrom);
    }
  };

  const resetRestTimer = () => {
    triggerHaptic('tap', settings.hapticsEnabled);
    setTimerEndAtMs(null);
    setTimerPausedSec(0);
    setTimerSecondsLeft(0);
    setTimerInitialSec(settings.defaultRestSec || 120);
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

  // Single-row sequential mode: complete active set & auto-advance to next set number in place
  const completeActiveSetSequential = (exIdx: number) => {
    const targetEx = homeExercises[exIdx];
    if (!targetEx) return;
    const editingIdx = editingSetIdxByExercise[targetEx.id];
    if (editingIdx !== null && editingIdx !== undefined && targetEx.sets[editingIdx]) {
      // Finish editing an earlier completed set and return to the next pending set
      triggerHaptic('tap', settings.hapticsEnabled);
      setEditingSetIdxByExercise((cur) => ({ ...cur, [targetEx.id]: null }));
      return;
    }

    triggerHaptic('success', settings.hapticsEnabled);
    startRestTimer();
    setShowZeroSetsGuard(false);
    setHomeExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const pendingIdx = ex.sets.findIndex((s) => !s.completed);
        if (pendingIdx === -1) {
          // All existing sets completed -> append & complete a new set, then append next pending draft
          const last = ex.sets[ex.sets.length - 1];
          const baseReps = last?.reps ?? 10;
          const baseWeight = last?.addedWeightKg ?? 0;
          const baseRir = last?.rir ?? 2;
          return {
            ...ex,
            sets: [
              ...ex.sets,
              {
                id: `set-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                reps: baseReps,
                addedWeightKg: baseWeight,
                rir: baseRir,
                completed: true,
                completedAt: Date.now(),
              },
              {
                id: `set-${Date.now()}-next-${Math.random().toString(36).slice(2, 5)}`,
                reps: baseReps,
                addedWeightKg: baseWeight,
                rir: baseRir,
                completed: false,
              },
            ],
          };
        }

        const currentSet = ex.sets[pendingIdx];
        const updatedSets = ex.sets.map((s, j) =>
          j === pendingIdx ? { ...s, completed: true, completedAt: Date.now() } : s
        );

        const nextPendingIdx = updatedSets.findIndex((s) => !s.completed);
        if (nextPendingIdx === -1) {
          // Auto-prepare the next set row copying the just-finished set's values
          updatedSets.push({
            id: `set-${Date.now()}-next-${Math.random().toString(36).slice(2, 5)}`,
            reps: currentSet.reps,
            addedWeightKg: currentSet.addedWeightKg,
            rir: currentSet.rir,
            completed: false,
          });
        } else {
          // Keep next preloaded set synced with weight/reps if user adjusted weight on set #1
          const nextSet = updatedSets[nextPendingIdx];
          if (
            nextSet.addedWeightKg !== currentSet.addedWeightKg ||
            nextSet.reps !== currentSet.reps
          ) {
            updatedSets[nextPendingIdx] = {
              ...nextSet,
              reps: currentSet.reps,
              addedWeightKg: currentSet.addedWeightKg,
              rir: currentSet.rir,
            };
          }
        }

        return { ...ex, sets: updatedSets };
      })
    );
  };

  const undoLastCompletedSet = (exIdx: number) => {
    const targetEx = homeExercises[exIdx];
    if (!targetEx) return;
    triggerHaptic('tap', settings.hapticsEnabled);
    setEditingSetIdxByExercise((cur) => ({ ...cur, [targetEx.id]: null }));
    setHomeExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        let lastDoneIdx = -1;
        for (let idx = ex.sets.length - 1; idx >= 0; idx -= 1) {
          if (ex.sets[idx].completed) {
            lastDoneIdx = idx;
            break;
          }
        }
        if (lastDoneIdx === -1) return ex;
        // Uncomplete the last done set and drop any auto-appended trailing pending sets after it
        const nextSets = ex.sets.slice(0, lastDoneIdx + 1).map((s, idx) =>
          idx === lastDoneIdx ? { ...s, completed: false, completedAt: undefined } : s
        );
        return { ...ex, sets: nextSets };
      })
    );
  };

  const deleteCompletedSet = (exIdx: number, setIdx: number) => {
    const targetEx = homeExercises[exIdx];
    if (!targetEx) return;
    triggerHaptic('warning', settings.hapticsEnabled);
    setEditingSetIdxByExercise((cur) => ({ ...cur, [targetEx.id]: null }));
    setHomeExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const remaining = ex.sets.filter((_, j) => j !== setIdx);
        if (remaining.length === 0) {
          const fallback = ex.sets[setIdx];
          return {
            ...ex,
            sets: [
              {
                id: `set-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                reps: fallback?.reps ?? 10,
                addedWeightKg: fallback?.addedWeightKg ?? 0,
                rir: fallback?.rir ?? 2,
                completed: false,
              },
            ],
          };
        }
        return { ...ex, sets: remaining };
      })
    );
  };

  const openCalendarPicker = () => {
    setShowCustomDate(true);
    window.requestAnimationFrame(() => {
      const input = dateInputRef.current;
      if (!input) return;
      input.focus();
      try {
        (input as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
      } catch {
        // Fallback: inline date input is shown
      }
    });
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
    const removed = homeExercises[exIdx];
    if (!removed) return;
    triggerHaptic('warning', settings.hapticsEnabled);
    setRemovedExerciseUndo({ exercise: removed, index: exIdx });
    setEditingSetIdxByExercise((cur) => {
      if (!(removed.id in cur)) return cur;
      const next = { ...cur };
      delete next[removed.id];
      return next;
    });
    setHomeExercises((prev) => prev.filter((ex) => ex.id !== removed.id));
  };

  const restoreRemovedExercise = () => {
    if (!removedExerciseUndo) return;
    triggerHaptic('tap', settings.hapticsEnabled);
    const { exercise, index } = removedExerciseUndo;
    setHomeExercises((prev) => {
      if (prev.some((ex) => ex.id === exercise.id)) return prev;
      const safeIndex = Math.max(0, Math.min(index, prev.length));
      return [...prev.slice(0, safeIndex), exercise, ...prev.slice(safeIndex)];
    });
    setRemovedExerciseUndo(null);
  };

  const addExerciseBlock = (pattern: MovementPattern) => {
    triggerHaptic('tap', settings.hapticsEnabled);
    setRemovedExerciseUndo(null);
    setHomeExercises((prev) => {
      const existingIds = new Set(prev.map((e) => e.exerciseId));
      const preferredId = settings.preferredVariants[pattern];
      const fallbackAlt = EXERCISE_LIBRARY.find(
        (e) => e.pattern === pattern && !existingIds.has(e.id)
      )?.id;
      const targetId = existingIds.has(preferredId) && fallbackAlt ? fallbackAlt : preferredId;
      return [...prev, buildExerciseFromDef(pattern, targetId, workouts)];
    });
  };

  const applyHomeTemplate = (preset: 'climbing_min' | 'full_body') => {
    triggerHaptic('tap', settings.hapticsEnabled);
    setRemovedExerciseUndo(null);
    const targetSpecs: { pattern: MovementPattern; exerciseId: string }[] =
      preset === 'climbing_min'
        ? [
            {
              pattern: 'push',
              exerciseId: settings.preferredVariants.push || 'decline_couch_pushups',
            },
            {
              pattern: 'legs',
              exerciseId: settings.preferredVariants.legs || 'single_leg_squat',
            },
            {
              pattern: 'core',
              exerciseId: settings.preferredVariants.core || 'face_pulls_core',
            },
          ]
        : FULL_BODY_PATTERNS.map((p) => ({
            pattern: p,
            exerciseId: settings.preferredVariants[p],
          }));

    // Merge non-destructively: reuse existing blocks & NEVER drop exercises that already have completed sets
    setHomeExercises((prev) => {
      const usedIds = new Set<string>();
      const merged: HomeExerciseLog[] = [];

      for (const spec of targetSpecs) {
        const existing =
          prev.find(
            (ex) =>
              !usedIds.has(ex.id) &&
              ex.pattern === spec.pattern &&
              ex.sets.some((s) => s.completed)
          ) ?? prev.find((ex) => !usedIds.has(ex.id) && ex.pattern === spec.pattern);

        if (existing) {
          usedIds.add(existing.id);
          merged.push(existing);
        } else {
          merged.push(buildExerciseFromDef(spec.pattern, spec.exerciseId, workouts));
        }
      }

      for (const ex of prev) {
        if (usedIds.has(ex.id)) continue;
        const hasLoggedSets = ex.sets.some((s) => s.completed);
        if (hasLoggedSets || preset === 'full_body') {
          usedIds.add(ex.id);
          merged.push(ex);
        }
      }

      return merged;
    });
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
    const rawExercises = exercisesOverride ?? homeExercises;
    // In single-row sequential mode, strip trailing uncompleted placeholder set(s) so saved history only keeps completed sets
    const finalExercises =
      sport === 'home'
        ? rawExercises.map((ex) => {
            if (!singleRowMode) return ex;
            const doneOnly = ex.sets.filter((s) => s.completed);
            return doneOnly.length > 0 ? { ...ex, sets: doneOnly } : ex;
          })
        : undefined;
    const finalEntry: WorkoutEntry = {
      ...previewWorkout,
      id: editingWorkout?.id || `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: computeSyncedTimestamp(date, todayStr, editingWorkout),
      note: note.trim(),
      homeExercises: finalExercises,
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
      sets: singleRowMode
        ? [
            {
              ...(ex.sets[0] ?? {
                id: `set-${now}`,
                reps: 10,
                addedWeightKg: 0,
                rir: 2 as RirValue,
              }),
              completed: true,
              completedAt: now,
            },
          ]
        : ex.sets.map((s) => ({
            ...s,
            completed: true,
            completedAt: s.completedAt ?? now,
          })),
    }));
    setHomeExercises(marked);
    commitSave(marked);
  };

  const showFloatingTimer = sport === 'home' && (timerRunning || timerSecondsLeft > 0);
  const timerProgressPct =
    timerSecondsLeft > 0
      ? Math.max(0, Math.min(100, Math.round((timerSecondsLeft / Math.max(1, timerInitialSec)) * 100)))
      : 100;
  const activeSportTheme = SPORT_VISUAL_THEMES[sport];

  return (
    <form
      onSubmit={handleSave}
      className={`space-y-5 ${showFloatingTimer ? 'pb-36 lg:pb-24' : 'pb-20 lg:pb-6'}`}
    >
      {(editingWorkout || repeatingWorkout) && (
        <div className="flex items-center justify-between rounded-2xl bg-accent-soft border border-accent/35 px-4 py-3 text-xs">
          <span className="font-semibold text-accent">
            {editingWorkout
              ? `Upravuješ existující záznam z ${editingWorkout.date}`
              : 'Předvyplněno podle minulého tréninku – stačí odškrtat série a uložit'}
          </span>
          <button
            type="button"
            onClick={onCancelEdit}
            className="min-h-[36px] px-2 font-semibold text-ink underline shrink-0 ml-2"
          >
            Zrušit
          </button>
        </div>
      )}

      {!editingWorkout && !repeatingWorkout && restoredFromDraft && (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-emerald-50 dark:bg-[#17251E] border border-emerald-500/35 px-4 py-2.5 text-xs">
          <span className="font-medium text-emerald-800 dark:text-[#86EFAC]">
            Rozpracovaný trénink obnoven – série i pauza zůstaly zachovány
          </span>
          <button
            type="button"
            onClick={discardDraft}
            className="min-h-[36px] px-2 font-semibold text-ink-secondary hover:text-ink underline shrink-0"
          >
            Začít znovu
          </button>
        </div>
      )}

      {/* 1. Compact Activity & Date Selector (Photo-scrimmed dark card stays rich in both Light & Dark modes) */}
      {(() => {
        const activeSportCard =
          SPORT_TAB_CARDS.find((item) => item.id === sport) ?? SPORT_TAB_CARDS[0];
        const backdropFailed = Boolean(failedSportImages[activeSportCard.id]);
        return (
          <section
            className={`relative overflow-hidden rounded-3xl bg-[#15191D] border-2 p-4 sm:p-5 transition-colors shadow-md dark:shadow-none ${activeSportCard.cardBorderClass}`}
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
                className={`pointer-events-none select-none absolute inset-0 h-full w-full opacity-45 transition-opacity duration-300 ${activeSportCard.imageClassName}`}
              />
            )}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${activeSportCard.activeScrimClass}`}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1113]/85 via-[#0E1113]/30 to-[#0E1113]/32"
            />

            <div className="relative z-10 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-[#F1F5F9] drop-shadow-sm">
                  Aktivita a datum
                </h2>
                <span className="font-mono-tabular text-xs font-semibold text-[#CBD5E1] drop-shadow-sm">
                  {date === todayStr
                    ? 'Dnes'
                    : date === yesterdayStr
                      ? 'Včera'
                      : formatCzShortDate(date)}
                </span>
              </div>

              {(() => {
                const visibleCards = SPORT_TAB_CARDS.filter(
                  (item) => enabledSports.includes(item.id) || item.id === sport
                );
                const gridColsClass =
                  visibleCards.length <= 1
                    ? 'grid-cols-1'
                    : visibleCards.length === 2
                      ? 'grid-cols-2'
                      : visibleCards.length === 3
                        ? 'grid-cols-3'
                        : 'grid-cols-2 sm:grid-cols-4';
                return (
                  <div
                    className={`grid ${gridColsClass} gap-2.5`}
                    role="tablist"
                    aria-label="Výběr aktivity"
                  >
                    {visibleCards.map((item) => {
                      const isActive = sport === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => handleSportChange(item.id)}
                          className={`group min-h-[76px] sm:min-h-[82px] flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-3 py-2 backdrop-blur-sm transition-all active:scale-[0.98] ${
                            isActive ? item.activeButtonClass : item.inactiveButtonClass
                          }`}
                        >
                          <div
                            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-transform duration-150 group-hover:scale-105 ${
                              isActive
                                ? 'bg-white/15 border-white/30 text-white'
                                : item.iconBoxClass
                            }`}
                          >
                            <SportVectorIcon sport={item.id} className="w-5 h-5" />
                          </div>
                          <span
                            className={`text-xs sm:text-sm font-bold tracking-tight whitespace-nowrap ${
                              isActive ? 'text-white' : 'text-[#E2E8F0]'
                            }`}
                          >
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })()}

              {/* Unified Date Selector (Dnes | Včera | Kalendář) */}
              <div className="space-y-2 pt-1 border-t border-white/[0.12]">
                <span className="block text-xs sm:text-[13px] font-semibold text-[#E2E8F0] drop-shadow-sm">
                  Datum
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDate(todayStr);
                      setShowCustomDate(false);
                    }}
                    className={`min-h-[42px] flex-1 rounded-xl text-xs font-semibold transition-colors ${
                      date === todayStr
                        ? 'bg-[#A8C7FA] text-[#062E6F]'
                        : 'bg-[#111518]/80 backdrop-blur-xs text-[#CBD5E1] border border-white/[0.12]'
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
                    className={`min-h-[42px] flex-1 rounded-xl text-xs font-semibold transition-colors ${
                      date === yesterdayStr
                        ? 'bg-[#A8C7FA] text-[#062E6F]'
                        : 'bg-[#111518]/80 backdrop-blur-xs text-[#CBD5E1] border border-white/[0.12]'
                    }`}
                  >
                    Včera
                  </button>
                  <button
                    type="button"
                    onClick={openCalendarPicker}
                    aria-label="Vybrat jiné datum z kalendáře"
                    className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      date !== todayStr && date !== yesterdayStr
                        ? 'bg-[#A8C7FA] text-[#062E6F]'
                        : showCustomDate
                          ? 'bg-[#A8C7FA]/25 border border-[#A8C7FA] text-[#A8C7FA]'
                          : 'bg-[#111518]/80 backdrop-blur-xs text-[#CBD5E1] border border-white/[0.12]'
                    }`}
                  >
                    <Calendar className="w-4 h-4 shrink-0" />
                    {date !== todayStr && date !== yesterdayStr ? (
                      <span className="font-mono-tabular">{formatCzShortDate(date)}</span>
                    ) : (
                      <span>Kalendář</span>
                    )}
                  </button>
                </div>
                {(showCustomDate || (date !== todayStr && date !== yesterdayStr)) && (
                  <input
                    ref={dateInputRef}
                    id="w-date"
                    type="date"
                    max={todayStr}
                    value={date}
                    onChange={(e) => {
                      if (e.target.value) setDate(e.target.value);
                    }}
                    style={{ colorScheme: 'dark' }}
                    className="min-h-[44px] w-full rounded-xl bg-[#111518]/88 border border-white/[0.12] px-3 text-sm font-mono-tabular text-[#E6E9ED]"
                  />
                )}
              </div>
            </div>
          </section>
        );
      })()}

      {/* Collapsible Sport-Specific Warm-up & Stretching Bar */}
      {settings.showStretchingTips !== false &&
        (() => {
          const protocol = SPORT_MOBILITY_PROTOCOLS[sport];
          const items =
            mobilityPhase === 'warmup' ? protocol.warmupItems : protocol.stretchItems;
          const safetyNote = getSportMobilitySafetyNote(sport, jointStats);
          return (
            <section className="rounded-2xl bg-surface/95 backdrop-blur-md border border-line-strong shadow-sm dark:shadow-none overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap', settings.hapticsEnabled);
                  setShowMobilityPanel((v) => !v);
                }}
                className="w-full min-h-[48px] flex items-center justify-between gap-3 px-3.5 sm:px-4 py-2.5 text-left hover:bg-elevated/40 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${activeSportTheme.iconBoxClass}`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-ink truncate">
                      Rozcvička a strečink · {getSportLabel(sport)}
                    </div>
                    <div className="text-[11px] text-ink-muted truncate">
                      Před ({protocol.warmupDurationLabel}) · Po ({protocol.stretchDurationLabel})
                    </div>
                  </div>
                </div>
                {showMobilityPanel ? (
                  <ChevronUp className="w-4 h-4 text-ink-muted shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" />
                )}
              </button>

              {showMobilityPanel && (
                <div className="px-3.5 sm:px-4 pb-4 pt-1 border-t border-line space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <div className="grid grid-cols-2 gap-1 rounded-xl bg-inset p-1 border border-line flex-1 min-w-[220px]">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('tap', settings.hapticsEnabled);
                          setMobilityPhase('warmup');
                        }}
                        className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold transition-all whitespace-nowrap ${
                          mobilityPhase === 'warmup'
                            ? 'bg-surface text-ink shadow-sm border border-line'
                            : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span>Rozcvička ({protocol.warmupDurationLabel})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('tap', settings.hapticsEnabled);
                          setMobilityPhase('stretch');
                        }}
                        className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold transition-all whitespace-nowrap ${
                          mobilityPhase === 'stretch'
                            ? 'bg-surface text-ink shadow-sm border border-line'
                            : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        <Wind className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span>Strečink ({protocol.stretchDurationLabel})</span>
                      </button>
                    </div>

                    {onOpenMobilityGuide && (
                      <button
                        type="button"
                        onClick={() => onOpenMobilityGuide(sport, mobilityPhase)}
                        className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-all active:scale-[0.97] whitespace-nowrap ${activeSportTheme.primaryBtnClass}`}
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        S časovačem
                      </button>
                    )}
                  </div>

                  {safetyNote && (
                    <div className="flex items-start gap-2 rounded-xl bg-amber-50 dark:bg-[#271C0B] border border-amber-500/40 px-3 py-2 text-[11px] text-amber-950 dark:text-[#FDE68A] leading-relaxed">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <span>{safetyNote}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl bg-inset border border-line px-3 py-2 space-y-0.5"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-bold text-ink truncate">{item.target}</span>
                          <span
                            className={`font-mono-tabular text-[11px] font-bold shrink-0 ${activeSportTheme.textAccentClass}`}
                          >
                            {item.dosage}
                          </span>
                        </div>
                        <p className="text-[11px] text-ink-secondary leading-snug">
                          {item.exercise}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          );
        })()}

      {/* Sport-specific details */}
      {sport === 'climbing' && (
        <section className="rounded-3xl bg-surface/95 backdrop-blur-md border border-amber-500/35 p-4 sm:p-5 space-y-4 shadow-sm dark:shadow-none">
          <div className="flex items-center gap-2.5">
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${SPORT_VISUAL_THEMES.climbing.iconBoxClass}`}>
              <SportVectorIcon sport="climbing" className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink">
              Podrobnosti lezení
            </h2>
          </div>

          {/* 1-tap Style chips: Lano / Boulder */}
          <div className="space-y-1.5">
            <span className="block text-xs sm:text-[13px] font-semibold text-ink-secondary">Styl lezení</span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'lead', label: 'Lano' },
                  { id: 'boulder', label: 'Boulder' },
                ] as { id: ClimbingDetails['style']; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap', settings.hapticsEnabled);
                    setClimbingDetails((p) => ({ ...p, style: opt.id }));
                  }}
                  className={`min-h-[44px] rounded-xl px-2.5 text-xs sm:text-sm font-semibold transition-colors ${
                    climbingDetails.style === opt.id
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                      : 'bg-inset text-ink-secondary border border-line hover:border-line-strong'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 1-tap Grip Type: Madla, Obliny, Lišty, Mix */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-xs sm:text-[13px] font-semibold text-ink-secondary">Typ chytů</span>
              <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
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
                  { id: 'jugs', label: 'Madla' },
                  { id: 'slopers', label: 'Obliny' },
                  { id: 'crimps', label: 'Lišty' },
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
                  className={`min-h-[44px] rounded-xl text-xs font-semibold transition-colors border ${
                    (climbingDetails.gripType ?? 'mixed') === g.id
                      ? SPORT_VISUAL_THEMES.climbing.activeChipClass
                      : 'bg-inset text-ink-secondary border-line hover:border-line-strong'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* Advanced climbing details (collapsible in simplified mode) */}
          {simplifiedMode ? (
            <div className="pt-1 border-t border-line">
              <button
                type="button"
                onClick={() => setShowClimbingAdvanced((v) => !v)}
                className="w-full min-h-[40px] flex items-center justify-between text-xs font-medium text-ink-muted hover:text-ink"
              >
                <span>
                  Pokročilé parametry ({climbingDetails.grade} · {climbingDetails.routeCount} cest)
                </span>
                {showClimbingAdvanced ? (
                  <ChevronUp className="w-4 h-4 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0" />
                )}
              </button>
            </div>
          ) : null}

          {(!simplifiedMode || showClimbingAdvanced) && (
            <>
              <div className="space-y-1.5">
                <span className="block text-xs sm:text-[13px] font-semibold text-ink-secondary">Profil stěny</span>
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
                          ? 'bg-accent text-accent-fg'
                          : 'bg-inset text-ink-secondary border border-line'
                      }`}
                    >
                      {ang.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <span className="block text-xs text-ink-muted">Charakter</span>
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
                        className={`min-h-[44px] rounded-xl px-1.5 text-xs font-semibold transition-colors border ${
                          climbingDetails.intensity === ch.id
                            ? 'bg-accent-soft border-accent text-accent'
                            : 'bg-inset text-ink-secondary border-line'
                        }`}
                      >
                        {ch.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs text-ink-muted">Obtížnost</span>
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
                            ? 'bg-accent text-accent-fg'
                            : 'bg-inset text-ink-secondary border border-line'
                        }`}
                      >
                        {gr}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <span className="block text-xs text-ink-muted mb-1.5">Počet cest / boulderů</span>
                <div className="flex items-center gap-2 rounded-xl bg-inset border border-line px-2 py-1">
                  <button
                    type="button"
                    onClick={() =>
                      setClimbingDetails((p) => ({ ...p, routeCount: Math.max(1, p.routeCount - 2) }))
                    }
                    aria-label="Snížit počet cest"
                    className="min-h-[40px] min-w-[44px] flex items-center justify-center rounded-lg bg-elevated text-ink"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="flex-1 text-center font-mono-tabular text-sm font-semibold text-ink">
                    {climbingDetails.routeCount} cest / boulderů
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setClimbingDetails((p) => ({ ...p, routeCount: Math.min(80, p.routeCount + 2) }))
                    }
                    aria-label="Zvýšit počet cest"
                    className="min-h-[40px] min-w-[44px] flex items-center justify-center rounded-lg bg-elevated text-ink"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {sport === 'badminton' && (
        <section className="rounded-3xl bg-surface/95 backdrop-blur-md border border-emerald-500/35 p-4 sm:p-5 space-y-4 shadow-sm dark:shadow-none">
          <div className="flex items-center gap-2.5">
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${SPORT_VISUAL_THEMES.badminton.iconBoxClass}`}>
              <SportVectorIcon sport="badminton" className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink">
              Podrobnosti badmintonu
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <span className="block text-xs sm:text-[13px] font-semibold text-ink-secondary">
                Disciplína
              </span>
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
                    onClick={() =>
                      setBadmintonDetails((p) => ({ ...p, matchType: m.id }))
                    }
                    className={`min-h-[44px] rounded-xl text-xs font-semibold transition-colors ${
                      badmintonDetails.matchType === m.id
                        ? 'bg-emerald-600 dark:bg-emerald-400 text-white dark:text-slate-950 font-bold'
                        : 'bg-inset text-ink-secondary border border-line'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-[13px] font-semibold text-ink-secondary">
                  Počet setů
                </span>
                <div className="inline-flex items-center gap-1 rounded-lg bg-inset border border-line p-0.5">
                  <button
                    type="button"
                    aria-label="Ubrat set"
                    onClick={() =>
                      setBadmintonDetails((p) => ({
                        ...p,
                        setsCount: Math.max(1, p.setsCount - 1),
                      }))
                    }
                    className="h-6 w-6 flex items-center justify-center rounded-md text-xs font-bold text-ink-secondary hover:bg-elevated hover:text-ink transition-colors"
                  >
                    −
                  </button>
                  <span className="min-w-[2.25rem] text-center font-mono-tabular text-xs font-bold text-ink">
                    {badmintonDetails.setsCount}
                  </span>
                  <button
                    type="button"
                    aria-label="Přidat set"
                    onClick={() =>
                      setBadmintonDetails((p) => ({
                        ...p,
                        setsCount: Math.min(15, p.setsCount + 1),
                      }))
                    }
                    className="h-6 w-6 flex items-center justify-center rounded-md text-xs font-bold text-ink-secondary hover:bg-elevated hover:text-ink transition-colors"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[4, 5, 6, 7, 8].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setBadmintonDetails((p) => ({ ...p, setsCount: cnt }))}
                    className={`min-h-[44px] rounded-xl font-mono-tabular text-sm font-semibold transition-colors ${
                      badmintonDetails.setsCount === cnt
                        ? 'bg-emerald-600 dark:bg-emerald-400 text-white dark:text-slate-950 font-bold'
                        : 'bg-inset text-ink-secondary border border-line'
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
        <section className="rounded-3xl bg-surface/95 backdrop-blur-md border border-pink-500/35 p-4 sm:p-5 space-y-4 shadow-sm dark:shadow-none">
          <div className="flex items-center gap-2.5">
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${SPORT_VISUAL_THEMES.cycling.iconBoxClass}`}>
              <SportVectorIcon sport="cycling" className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink">
              Podrobnosti jízdy na kole
            </h2>
          </div>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="block text-xs sm:text-[13px] font-semibold text-ink-secondary">
                Terén
              </label>
              <select
                value={cyclingDetails.terrain}
                onChange={(e) =>
                  setCyclingDetails((p) => ({
                    ...p,
                    terrain: e.target.value as CyclingDetails['terrain'],
                  }))
                }
                className="min-h-[44px] w-full rounded-xl bg-inset border border-line-strong px-3 text-sm font-medium text-ink"
              >
                <option value="flat">Rovina</option>
                <option value="rolling">Zvlněný profil</option>
                <option value="hills">Kopce / stoupání</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs sm:text-[13px] font-semibold text-ink-secondary">
                Intenzita
              </label>
              <select
                value={cyclingDetails.intensity}
                onChange={(e) =>
                  setCyclingDetails((p) => ({
                    ...p,
                    intensity: e.target.value as CyclingDetails['intensity'],
                  }))
                }
                className="min-h-[44px] w-full rounded-xl bg-inset border border-line-strong px-3 text-sm font-medium text-ink"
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
          {/* COMPACT STANDOUT ATHLETIC STOPWATCH REST TIMER STRIP */}
          <section
            aria-label="Časovač pauzy"
            className={`relative overflow-hidden rounded-2xl border-2 px-3 py-2.5 sm:px-3.5 transition-all ${
              timerRunning
                ? 'bg-gradient-to-r from-[#2B1504] via-[#3A1B05] to-[#231103] border-amber-400 text-amber-50 shadow-lg shadow-amber-500/20'
                : 'bg-[#1D140A] border-amber-500/75 text-amber-50 shadow-md shadow-amber-950/20'
            }`}
          >
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    timerRunning
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-amber-500/20 border border-amber-400/50 text-amber-300'
                  }`}
                >
                  <Timer className="w-4 h-4 stroke-[2.2]" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl sm:text-2xl font-extrabold font-mono-tabular tracking-tight text-white leading-none">
                    {timerSecondsLeft > 0
                      ? formatTimer(timerSecondsLeft)
                      : formatTimer(settings.defaultRestSec)}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-amber-300/90">
                    {timerRunning ? 'Běží' : 'Pauza'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => adjustRestTimer(-15)}
                  className="min-h-[38px] px-2 rounded-lg bg-amber-950/85 border border-amber-400/35 text-[11px] font-bold font-mono-tabular text-amber-100 hover:bg-amber-900/90 active:scale-[0.97] transition-all"
                >
                  −15
                </button>
                <button
                  type="button"
                  onClick={() => adjustRestTimer(15)}
                  className="min-h-[38px] px-2 rounded-lg bg-amber-950/85 border border-amber-400/35 text-[11px] font-bold font-mono-tabular text-amber-100 hover:bg-amber-900/90 active:scale-[0.97] transition-all"
                >
                  +15
                </button>
                <button
                  type="button"
                  onClick={toggleTimerRunning}
                  aria-label={timerRunning ? 'Pozastavit časovač' : 'Spustit časovač'}
                  className="min-h-[38px] px-3 inline-flex items-center justify-center gap-1 rounded-lg bg-amber-400 text-slate-950 font-extrabold text-xs hover:bg-amber-300 active:scale-[0.97] transition-all shadow-sm"
                >
                  {timerRunning ? (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-current" />
                      <span>Pauza</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Start</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={resetRestTimer}
                  aria-label="Obnovit výchozí pauzu"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-amber-950/85 border border-amber-400/30 text-amber-200 hover:bg-amber-900/90"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setTimerMuted((m) => !m)}
                  aria-label={timerMuted ? 'Zapnout zvuk' : 'Ztlumit zvuk'}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-amber-950/85 border border-amber-400/30 text-amber-200 hover:bg-amber-900/90"
                >
                  {timerMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Slim live depleting progress bar */}
            <div className="relative z-10 mt-2 h-1 w-full rounded-full bg-amber-950/90 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  timerRunning ? 'bg-amber-400' : 'bg-amber-500/65'
                }`}
                style={{ width: `${timerProgressPct}%` }}
              />
            </div>
          </section>

          {/* Home Templates & Free Block Add (Clearly separated interactive block) */}
          {(() => {
            const hasPull = homeExercises.some((ex) => ex.pattern === 'pull');
            const isFullBodyActive =
              FULL_BODY_PATTERNS.every((pat) => homeExercises.some((ex) => ex.pattern === pat));
            const isClimbingMinActive =
              !hasPull &&
              CLIMBING_MIN_PATTERNS.every((pat) => homeExercises.some((ex) => ex.pattern === pat));
            return (
              <section className="rounded-3xl bg-surface/95 backdrop-blur-md border border-line-strong p-4 sm:p-5 space-y-4 shadow-sm dark:shadow-none">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${SPORT_VISUAL_THEMES.home.iconBoxClass}`}>
                      <Dumbbell className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink">
                        Sestava cviků
                      </h2>
                      <p className="text-xs text-ink-muted">
                        Vyber šablonu nebo přidej další blok
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-xs font-semibold text-ink-secondary shrink-0">
                    {homeExercises.length} {homeExercises.length === 1 ? 'cvik' : homeExercises.length < 5 ? 'cviky' : 'cviků'}
                  </span>
                </div>

                {/* Group 1: Quick Templates */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-ink-secondary">Rychlá šablona</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => applyHomeTemplate('climbing_min')}
                      className={`min-h-[48px] flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-left transition-all active:scale-[0.99] ${
                        isClimbingMinActive
                          ? 'bg-accent-soft border-accent text-ink'
                          : 'bg-inset border-line text-ink-secondary hover:border-line-strong hover:text-ink'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold truncate">
                          Doplněk k lezení
                        </div>
                        <div className="text-[11px] text-ink-muted">
                          Tlak · Nohy · Core (3 cviky)
                        </div>
                      </div>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          isClimbingMinActive
                            ? 'bg-accent border-accent text-accent-fg'
                            : 'border-line-strong'
                        }`}
                      >
                        {isClimbingMinActive && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => applyHomeTemplate('full_body')}
                      className={`min-h-[48px] flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-left transition-all active:scale-[0.99] ${
                        isFullBodyActive
                          ? 'bg-accent-soft border-accent text-ink'
                          : 'bg-inset border-line text-ink-secondary hover:border-line-strong hover:text-ink'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold truncate">
                          Celé tělo
                        </div>
                        <div className="text-[11px] text-ink-muted">
                          Tlak · Tah · Nohy · Core (4 cviky)
                        </div>
                      </div>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          isFullBodyActive
                            ? 'bg-accent border-accent text-accent-fg'
                            : 'border-line-strong'
                        }`}
                      >
                        {isFullBodyActive && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Group 2: Add Exercise Block */}
                <div className="space-y-2 pt-3 border-t border-line">
                  <div className="text-xs font-semibold text-ink-secondary">Přidat cvik</div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {ADDABLE_PATTERNS.map((item) => {
                      const patTheme = PATTERN_VISUAL_THEMES[item.pattern];
                      return (
                        <button
                          key={item.pattern}
                          type="button"
                          onClick={() => addExerciseBlock(item.pattern)}
                          className="min-h-[40px] rounded-xl bg-inset border border-line px-2 text-xs font-semibold text-ink-secondary hover:bg-elevated hover:text-ink hover:border-line-strong active:scale-[0.97] transition-all whitespace-nowrap truncate"
                        >
                          <span className={patTheme.accentText}>+</span>{' '}
                          {item.shortLabel.replace(/^\+\s*/, '')}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          })()}

          {removedExerciseUndo && (
            <div className="flex items-center justify-between gap-2 rounded-2xl bg-elevated border border-line-strong px-4 py-2.5 text-xs">
              <span className="text-ink-secondary truncate">
                Cvik <strong className="text-ink">{removedExerciseUndo.exercise.name.split(' (')[0]}</strong> odebrán
                {removedExerciseUndo.exercise.sets.some((s) => s.completed)
                  ? ` (${removedExerciseUndo.exercise.sets.filter((s) => s.completed).length} hot. sérií)`
                  : ''}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={restoreRemovedExercise}
                  className="min-h-[34px] inline-flex items-center gap-1 rounded-xl bg-accent px-3 text-xs font-semibold text-accent-fg"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  Vrátit zpět
                </button>
                <button
                  type="button"
                  onClick={() => setRemovedExerciseUndo(null)}
                  aria-label="Zavřít"
                  className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-xl text-ink-muted hover:text-ink"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Exercise Blocks with Bold Number + Athletic Pictogram for Instant Superset Recognition */}
          <div className="space-y-3.5">
            {homeExercises.map((ex, exIdx) => {
              const variants = EXERCISE_LIBRARY.filter((e) => e.pattern === ex.pattern);
              const exDef = EXERCISE_LIBRARY.find((e) => e.id === ex.exerciseId);
              const patTheme = PATTERN_VISUAL_THEMES[ex.pattern];
              const showSupportToggle = Boolean(exDef?.supportsAssistance || ex.supportLevel);
              const activeSupport: SupportLevel =
                ex.supportLevel ?? exDef?.defaultSupportLevel ?? 'assisted';
              const completedSets = ex.sets
                .map((s, idx) => ({ s, idx }))
                .filter((item) => item.s.completed);
              const doneCount = completedSets.length;
              const prevSnapshot = getLatestHomeExerciseSnapshot(workouts, ex.exerciseId);
              const showRirColumn = !simplifiedMode;
              const isTipOpen = openExerciseTipId === ex.id;

              // Determine active set index for single-row sequential mode
              const editingIdx = editingSetIdxByExercise[ex.id];
              const firstPendingIdx = ex.sets.findIndex((s) => !s.completed);
              const isEditingPastSet =
                editingIdx !== null && editingIdx !== undefined && Boolean(ex.sets[editingIdx]);
              const activeSetIdx = isEditingPastSet
                ? editingIdx!
                : firstPendingIdx !== -1
                  ? firstPendingIdx
                  : ex.sets.length - 1;
              const activeSet = ex.sets[activeSetIdx];
              const activeSetNumber = isEditingPastSet ? activeSetIdx + 1 : doneCount + 1;

              return (
                <section
                  key={ex.id}
                  className={`rounded-3xl bg-surface/95 backdrop-blur-md border p-4 sm:p-5 space-y-3 transition-colors shadow-sm dark:shadow-none ${patTheme.cardBorder}`}
                >
                  {/* Visually unmistakable Exercise Identity Header: Pictogram + Bold Number + Exercise Picker */}
                  <div className="flex items-start gap-3">
                    <div
                      className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${patTheme.tileBg} ${patTheme.tileBorder}`}
                    >
                      <ExercisePictogram
                        exerciseId={ex.exerciseId}
                        pattern={ex.pattern}
                        className="w-10 h-10"
                      />
                      <span
                        aria-label={`Cvik číslo ${exIdx + 1}`}
                        className={`absolute -top-2 -left-2 flex h-6 min-w-[24px] items-center justify-center rounded-lg px-1.5 font-mono-tabular text-xs font-extrabold shadow-md ring-2 ring-surface ${patTheme.badgeBg} ${patTheme.badgeText}`}
                      >
                        {exIdx + 1}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={`text-xs font-bold truncate ${patTheme.accentText}`}>
                            {patTheme.shortName}
                          </span>
                          {singleRowMode && doneCount > 0 && (
                            <span className="text-xs font-mono-tabular font-semibold text-emerald-700 dark:text-[#4ADE80] shrink-0">
                              · {doneCount} {doneCount === 1 ? 'série' : doneCount < 5 ? 'série' : 'sérií'}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {exDef?.description && (
                            <button
                              type="button"
                              onClick={() =>
                                setOpenExerciseTipId((cur) => (cur === ex.id ? null : ex.id))
                              }
                              aria-label="Detail cviku"
                              className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl transition-colors ${
                                isTipOpen
                                  ? 'bg-elevated text-accent'
                                  : 'text-ink-muted hover:bg-elevated hover:text-ink'
                              }`}
                            >
                              <Info className="w-4 h-4" />
                            </button>
                          )}
                          {!singleRowMode && (
                            <>
                              <button
                                type="button"
                                onClick={() => copyFirstSetToAll(exIdx)}
                                title="Zkopírovat hodnoty 1. série do ostatních"
                                className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-elevated px-2.5 text-xs text-ink-secondary hover:text-ink"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                Dle 1.
                              </button>
                              <button
                                type="button"
                                onClick={() => markAllSetsDone(exIdx)}
                                className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 border border-emerald-500/35 px-2.5 text-xs font-semibold text-emerald-700 dark:text-[#4ADE80]"
                              >
                                <CheckCheck className="w-3.5 h-3.5" />
                                {doneCount}/{ex.sets.length}
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => removeExerciseBlock(exIdx)}
                            aria-label="Odebrat cvik z tréninku"
                            title="Odebrat tento cvik z tréninku"
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-elevated text-ink-muted hover:text-red-500 dark:hover:text-[#F87171]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <select
                          value={ex.exerciseId}
                          onChange={(e) => changeExerciseVariant(exIdx, e.target.value)}
                          aria-label={`Výběr cviku číslo ${exIdx + 1}`}
                          className="min-h-[42px] w-full flex-1 rounded-xl bg-inset border border-line-strong px-3 text-sm font-bold text-ink"
                        >
                          {variants.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name}
                            </option>
                          ))}
                        </select>
                        {!singleRowMode && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => removeLastSet(exIdx)}
                              aria-label="Odebrat sérii"
                              className="min-h-[42px] min-w-[40px] flex items-center justify-center rounded-xl bg-elevated text-ink"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => addSet(exIdx)}
                              aria-label="Přidat sérii"
                              className="min-h-[42px] min-w-[40px] flex items-center justify-center rounded-xl bg-elevated text-ink"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {isTipOpen && exDef?.description && (
                    <p className="rounded-xl bg-inset border border-line px-3 py-2 text-xs text-ink-secondary leading-relaxed">
                      {exDef.description}
                    </p>
                  )}

                  {prevSnapshot && (
                    <div className="text-[11px] text-ink-muted font-mono-tabular">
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
                    <div className="rounded-2xl bg-inset border border-line p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-ink-muted">Provedení cviku</span>
                        <span className="font-semibold text-accent">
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
                                ? 'bg-accent text-accent-fg'
                                : 'bg-surface text-ink-secondary border border-line'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {singleRowMode && activeSet ? (
                    <div className="space-y-2.5">
                      <div
                        className="grid grid-cols-12 items-center gap-1.5 px-1 text-[11px] text-ink-muted"
                      >
                        <div className="col-span-2">Série</div>
                        <div className={showRirColumn ? 'col-span-3' : 'col-span-4'}>Opakování</div>
                        <div className={showRirColumn ? 'col-span-3' : 'col-span-4'}>+ kg</div>
                        {showRirColumn && (
                          <div className="col-span-2 flex items-center justify-center">
                            <button
                              type="button"
                              onClick={() => setShowRirHelp((v) => !v)}
                              aria-label="Co znamená RIR"
                              className="inline-flex items-center gap-1 text-accent hover:underline py-1"
                            >
                              <span>RIR</span>
                              <Info className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                        <div className="col-span-2 text-right">
                          {isEditingPastSet ? 'Uložit' : 'Hotovo'}
                        </div>
                      </div>

                      {showRirColumn && showRirHelp && exIdx === 0 && (
                        <div className="rounded-xl bg-inset border border-line px-3 py-2 text-[11px] text-ink-secondary">
                          <strong className="text-accent">RIR (rezerva opakování):</strong> kolik
                          čistých opakování bys na konci série ještě zvládl (0 = maximum, 2 = ideální
                          rezerva pro sílu i regeneraci).
                        </div>
                      )}

                      <div
                        className={`grid grid-cols-12 items-center gap-1.5 rounded-2xl p-1.5 border transition-colors ${
                          isEditingPastSet
                            ? 'bg-accent-soft border-accent/60'
                            : 'bg-inset border-line'
                        }`}
                      >
                        {/* Active Set Number */}
                        <div className="col-span-2 flex flex-col items-center justify-center rounded-xl bg-surface border border-line min-h-[42px] px-1">
                          <span className={`font-mono-tabular text-base font-extrabold leading-none ${patTheme.accentText}`}>
                            {activeSetNumber}.
                          </span>
                          <span className="text-[9px] font-medium text-ink-muted leading-none mt-0.5">
                            {isEditingPastSet ? 'úprava' : 'série'}
                          </span>
                        </div>

                        {/* Reps − / + */}
                        <div
                          className={`${
                            showRirColumn ? 'col-span-3' : 'col-span-4'
                          } flex items-center justify-between rounded-xl bg-surface border border-line px-1 py-0.5`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              updateSetField(exIdx, activeSetIdx, {
                                reps: Math.max(1, activeSet.reps - 1),
                              })
                            }
                            aria-label={`Snížit opakování série ${activeSetNumber}`}
                            className="min-h-[38px] min-w-[28px] flex items-center justify-center rounded-lg text-ink-secondary hover:bg-elevated"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono-tabular text-sm font-bold text-ink">
                            {activeSet.reps}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateSetField(exIdx, activeSetIdx, {
                                reps: Math.min(100, activeSet.reps + 1),
                              })
                            }
                            aria-label={`Zvýšit opakování série ${activeSetNumber}`}
                            className="min-h-[38px] min-w-[28px] flex items-center justify-center rounded-lg text-ink-secondary hover:bg-elevated"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Added Weight − / + */}
                        <div
                          className={`${
                            showRirColumn ? 'col-span-3' : 'col-span-4'
                          } flex items-center justify-between rounded-xl bg-surface border border-line px-1 py-0.5`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              updateSetField(exIdx, activeSetIdx, {
                                addedWeightKg: Math.max(
                                  0,
                                  Number((activeSet.addedWeightKg - 1).toFixed(1))
                                ),
                              })
                            }
                            aria-label={`Snížit zátěž série ${activeSetNumber}`}
                            className="min-h-[38px] min-w-[28px] flex items-center justify-center rounded-lg text-ink-secondary hover:bg-elevated"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono-tabular text-sm font-bold text-ink">
                            {activeSet.addedWeightKg}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateSetField(exIdx, activeSetIdx, {
                                addedWeightKg: Math.min(
                                  200,
                                  Number((activeSet.addedWeightKg + 1).toFixed(1))
                                ),
                              })
                            }
                            aria-label={`Zvýšit zátěž série ${activeSetNumber}`}
                            className="min-h-[38px] min-w-[28px] flex items-center justify-center rounded-lg text-ink-secondary hover:bg-elevated"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Optional RIR tap cycle */}
                        {showRirColumn && (
                          <div className="col-span-2">
                            <button
                              type="button"
                              onClick={() =>
                                updateSetField(exIdx, activeSetIdx, {
                                  rir: ((activeSet.rir + 1) % 4) as RirValue,
                                })
                              }
                              aria-label={`RIR série ${activeSetNumber}`}
                              className="min-h-[42px] w-full rounded-xl bg-surface border border-line font-mono-tabular text-sm font-semibold text-accent"
                            >
                              {activeSet.rir}
                            </button>
                          </div>
                        )}

                        {/* Prominent Complete Set & Advance Button */}
                        <div className="col-span-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() => completeActiveSetSequential(exIdx)}
                            aria-label={
                              isEditingPastSet
                                ? `Uložit úpravu série ${activeSetNumber}`
                                : `Dokončit ${activeSetNumber}. sérii a přejít na další`
                            }
                            className={`min-h-[42px] min-w-[44px] w-full flex items-center justify-center rounded-xl shadow-sm transition-all active:scale-[0.95] ${
                              isEditingPastSet
                                ? 'bg-accent text-accent-fg'
                                : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                            }`}
                          >
                            <Check className="w-5 h-5 stroke-[2.8]" />
                          </button>
                        </div>
                      </div>

                      {/* Compact 1-line strip of already logged sets + Undo */}
                      {doneCount > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-tabular">
                            {completedSets.map(({ s, idx }, orderIdx) => {
                              const selectedForEdit = isEditingPastSet && editingIdx === idx;
                              return (
                                <button
                                  key={s.id}
                                  type="button"
                                  onClick={() => {
                                    triggerHaptic('tap', settings.hapticsEnabled);
                                    setEditingSetIdxByExercise((cur) => ({
                                      ...cur,
                                      [ex.id]: selectedForEdit ? null : idx,
                                    }));
                                  }}
                                  title="Klepnutím upravíš tuto sérii"
                                  className={`min-h-[32px] inline-flex items-center gap-1 rounded-lg px-2 py-1 transition-colors border ${
                                    selectedForEdit
                                      ? 'bg-accent-soft border-accent text-ink'
                                      : 'bg-emerald-50 dark:bg-[#17251E] border-emerald-500/35 text-emerald-800 dark:text-[#86EFAC] hover:border-emerald-500/70'
                                  }`}
                                >
                                  <span className="font-bold">{orderIdx + 1}.</span>
                                  <span>
                                    {s.reps}×
                                    {s.addedWeightKg > 0 ? ` +${s.addedWeightKg}kg` : ''}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isEditingPastSet ? (
                              <button
                                type="button"
                                onClick={() => deleteCompletedSet(exIdx, editingIdx!)}
                                className="min-h-[32px] inline-flex items-center gap-1 rounded-lg bg-red-50 dark:bg-[#2A1B1C] border border-red-500/40 px-2.5 text-[11px] font-medium text-red-700 dark:text-[#FCA5A5]"
                              >
                                <Trash2 className="w-3 h-3" />
                                Smazat {activeSetNumber}.
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => undoLastCompletedSet(exIdx)}
                                className="min-h-[32px] inline-flex items-center gap-1 rounded-lg bg-elevated px-2.5 text-[11px] font-medium text-ink-secondary hover:text-ink"
                              >
                                <Undo2 className="w-3 h-3" />
                                Zpět
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    /* CLASSIC ALL-SETS LIST MODE */
                    <div className="space-y-2">
                      <div className="grid grid-cols-12 items-center gap-1.5 px-1 text-[11px] text-ink-muted">
                        <div className={showRirColumn ? 'col-span-4' : 'col-span-5'}>Opakování</div>
                        <div className={showRirColumn ? 'col-span-4' : 'col-span-5'}>+ kg</div>
                        {showRirColumn && (
                          <div className="col-span-2 flex items-center justify-center">
                            <button
                              type="button"
                              onClick={() => setShowRirHelp((v) => !v)}
                              aria-label="Co znamená RIR"
                              className="inline-flex items-center gap-1 text-accent hover:underline py-1"
                            >
                              <span>RIR</span>
                              <Info className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                        <div className="col-span-2 text-right">Hotovo</div>
                      </div>

                      {showRirColumn && showRirHelp && exIdx === 0 && (
                        <div className="rounded-xl bg-inset border border-line px-3 py-2 text-[11px] text-ink-secondary">
                          <strong className="text-accent">RIR (rezerva opakování):</strong> kolik
                          čistých opakování bys na konci série ještě zvládl (0 = maximum, 2 = ideální
                          rezerva pro sílu i regeneraci).
                        </div>
                      )}

                      {ex.sets.map((s, sIdx) => (
                        <div
                          key={s.id}
                          className={`grid grid-cols-12 items-center gap-1.5 rounded-2xl p-1.5 border transition-colors ${
                            s.completed
                              ? 'bg-emerald-50 dark:bg-[#17251E] border-emerald-500/35'
                              : 'bg-inset border-line'
                          }`}
                        >
                          <div
                            className={`${
                              showRirColumn ? 'col-span-4' : 'col-span-5'
                            } flex items-center justify-between rounded-xl bg-surface border border-line px-1 py-0.5`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                updateSetField(exIdx, sIdx, { reps: Math.max(1, s.reps - 1) })
                              }
                              aria-label={`Snížit opakování série ${sIdx + 1}`}
                              className="min-h-[36px] min-w-[28px] flex items-center justify-center rounded-lg text-ink-secondary hover:bg-elevated"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-mono-tabular text-sm font-bold text-ink">
                              {s.reps}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateSetField(exIdx, sIdx, { reps: Math.min(100, s.reps + 1) })
                              }
                              aria-label={`Zvýšit opakování série ${sIdx + 1}`}
                              className="min-h-[36px] min-w-[28px] flex items-center justify-center rounded-lg text-ink-secondary hover:bg-elevated"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div
                            className={`${
                              showRirColumn ? 'col-span-4' : 'col-span-5'
                            } flex items-center justify-between rounded-xl bg-surface border border-line px-1 py-0.5`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                updateSetField(exIdx, sIdx, {
                                  addedWeightKg: Math.max(0, Number((s.addedWeightKg - 1).toFixed(1))),
                                })
                              }
                              aria-label={`Snížit zátěž série ${sIdx + 1}`}
                              className="min-h-[36px] min-w-[28px] flex items-center justify-center rounded-lg text-ink-secondary hover:bg-elevated"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-mono-tabular text-sm font-bold text-ink">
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
                              className="min-h-[36px] min-w-[28px] flex items-center justify-center rounded-lg text-ink-secondary hover:bg-elevated"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {showRirColumn && (
                            <div className="col-span-2">
                              <button
                                type="button"
                                onClick={() =>
                                  updateSetField(exIdx, sIdx, {
                                    rir: ((s.rir + 1) % 4) as RirValue,
                                  })
                                }
                                aria-label={`RIR série ${sIdx + 1}`}
                                className="min-h-[40px] w-full rounded-xl bg-surface border border-line font-mono-tabular text-sm font-semibold text-accent"
                              >
                                {s.rir}
                              </button>
                            </div>
                          )}

                          <div className="col-span-2 flex justify-end">
                            <button
                              type="button"
                              onClick={() => toggleSetCompleted(exIdx, sIdx)}
                              aria-label={`Označit sérii ${sIdx + 1} jako ${
                                s.completed ? 'nedokončenou' : 'dokončenou'
                              }`}
                              className={`min-h-[40px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
                                s.completed
                                  ? 'bg-emerald-500 text-slate-950'
                                  : 'bg-elevated text-ink-muted hover:text-ink'
                              }`}
                            >
                              <Check className="w-5 h-5 stroke-[2.6]" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* Live Muscle Impact Preview (compact toggle in simplified mode) */}
      <section className="rounded-3xl bg-surface/95 backdrop-blur-md border border-line-strong p-4 sm:p-5 space-y-3 shadow-sm dark:shadow-none">
        <button
          type="button"
          onClick={() => simplifiedMode && setShowMusclePreview((v) => !v)}
          className={`w-full flex items-center justify-between gap-2 text-left ${
            simplifiedMode ? 'cursor-pointer' : 'cursor-default'
          }`}
        >
          <div>
            <h3 className="text-sm sm:text-[15px] font-bold text-ink">
              Živý dopad na svalovou mapu
            </h3>
            {simplifiedMode && (
              <p className="text-[11px] text-ink-muted">
                {Object.keys(liveContrib.muscles).length > 0
                  ? `${Object.keys(liveContrib.muscles).length} zasažených partií${
                      sport === 'home' ? ` · ${completedSetsTotal} hotových sérií` : ''
                    }`
                  : sport === 'home'
                    ? 'Odklikni sérii pro náhled zátěže'
                    : 'Zvol délku a RPE pro výpočet'}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!simplifiedMode && sport === 'home' && (
              <span className="font-mono-tabular text-xs text-ink-muted">
                Dokončeno: {completedSetsTotal} sérií
              </span>
            )}
            {simplifiedMode &&
              (showMusclePreview ? (
                <ChevronUp className="w-4 h-4 text-ink-muted" />
              ) : (
                <ChevronDown className="w-4 h-4 text-ink-muted" />
              ))}
          </div>
        </button>

        {(!simplifiedMode || showMusclePreview) &&
          (Object.keys(liveContrib.muscles).length === 0 ? (
            <p className="text-xs text-ink-muted">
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
                    className="rounded-xl bg-inset border border-line px-3 py-2 text-xs"
                  >
                    <div className="font-medium text-ink truncate">
                      {MUSCLE_META[mId].name}
                    </div>
                    <div className="mt-0.5 font-mono-tabular text-accent font-semibold">
                      {val.weightedSets.toFixed(1)} v.s.{' '}
                      <span className="text-ink-muted font-normal">
                        ({val.directSets}př/{val.indirectSets}nepř)
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          ))}
      </section>

      {/* Post-Workout Evaluation: Duration, Tactile 10-Step RPE Slider, Feeling, Optional Note & Sport-Colored Save */}
      <section className="rounded-3xl bg-surface/95 backdrop-blur-md border border-line-strong p-4 sm:p-5 space-y-5 shadow-sm dark:shadow-none">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${activeSportTheme.iconBoxClass}`}>
              <Gauge className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink">
                Vyhodnocení tréninku
              </h2>
              <p className="text-xs text-ink-muted">
                Po docvičení nastav délku a náročnost
              </p>
            </div>
          </div>
          <span className={`font-mono-tabular text-base font-extrabold shrink-0 ${activeSportTheme.textAccentClass}`}>
            {previewWorkout.au} AU
          </span>
        </div>

        {/* Duration Control */}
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
        />

        {/* Tactile 10-Step Detent RPE Slider */}
        <div className="pt-4 border-t border-line">
          <RpeSliderControl
            value={rpe}
            onChange={setRpe}
            durationMin={durationMin}
            hapticsEnabled={settings.hapticsEnabled}
            soundEnabled={settings.soundEnabled}
          />
        </div>

        {/* Feeling + Collapsible Note */}
        <div className="pt-4 border-t border-line space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-[13px] font-semibold text-ink">
              Pocit po tréninku
            </span>
            <button
              type="button"
              onClick={() => setShowNoteInput((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-accent py-1"
            >
              <StickyNote className="w-3.5 h-3.5" />
              {showNoteInput || note.trim() ? 'Skrýt poznámku' : '+ Poznámka'}
            </button>
          </div>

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
                onClick={() => {
                  triggerHaptic('tap', settings.hapticsEnabled);
                  setFeeling(f.id);
                }}
                className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                  feeling === f.id
                    ? 'bg-accent text-accent-fg'
                    : 'bg-inset text-ink-secondary border border-line hover:border-line-strong'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {(showNoteInput || note.trim().length > 0) && (
            <textarea
              id="w-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Krátká poznámka k technice, pocitům v kloubech nebo podmínkám…"
              className="w-full rounded-xl bg-inset border border-line-strong p-3 text-sm text-ink placeholder:text-ink-muted"
            />
          )}
        </div>

        {showZeroSetsGuard && sport === 'home' && completedSetsTotal === 0 && (
          <div className="rounded-2xl bg-amber-50 dark:bg-[#251E14] border border-amber-500/45 p-3.5 space-y-2.5">
            <div className="flex items-start gap-2 text-xs text-amber-950 dark:text-[#FDE68A]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-[#FBBF24]" />
              <span>
                Nemáš odškrtnutou žádnou dokončenou sérii – trénink by se nepromítl do svalové mapy
                ani grafu progresu.
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCompleteAllAndSave}
                className="min-h-[44px] rounded-xl bg-emerald-500 px-3 text-xs font-bold text-slate-950"
              >
                {singleRowMode
                  ? 'Započítat 1. sérii u cviků a uložit'
                  : 'Označit všechny série jako hotové a uložit'}
              </button>
              <button
                type="button"
                onClick={() => commitSave()}
                className="min-h-[44px] rounded-xl bg-elevated px-3 text-xs font-medium text-ink-secondary"
              >
                Uložit i bez sérií
              </button>
            </div>
          </div>
        )}

        <button
          type="submit"
          className={`w-full min-h-[54px] rounded-2xl font-extrabold text-base active:scale-[0.99] transition-all shadow-lg ${activeSportTheme.primaryBtnClass}`}
        >
          {editingWorkout
            ? `Uložit změny · ${previewWorkout.au} AU`
            : `Uložit trénink · ${previewWorkout.au} AU`}
        </button>
      </section>

      {/* Floating Sticky Stopwatch Rest Timer Bar (unmistakable amber athletic console) */}
      {showFloatingTimer && (
        <div
          role="region"
          aria-label="Běžící časovač pauzy"
          className="fixed bottom-[calc(88px_+_max(28px,env(safe-area-inset-bottom)))] md:bottom-5 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-24px)] max-w-md overflow-hidden rounded-2xl bg-[#1F1306]/96 backdrop-blur-md border-2 border-amber-400 shadow-2xl shadow-amber-500/25"
        >
          {/* Top live progress bar */}
          <div className="h-1 w-full bg-amber-950">
            <div
              className="h-full bg-amber-400 transition-all duration-300"
              style={{ width: `${timerProgressPct}%` }}
            />
          </div>

          <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-slate-950 shadow-sm">
                <Timer className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-amber-300 leading-none">
                  {timerRunning ? 'Pauza běží' : 'Pozastaveno'}
                </div>
                <div className="mt-0.5 text-xl font-extrabold font-mono-tabular text-white leading-tight">
                  {formatTimer(timerSecondsLeft)}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => adjustRestTimer(30)}
                className="min-h-[40px] px-2.5 rounded-xl bg-amber-950/90 border border-amber-400/35 text-xs font-bold font-mono-tabular text-amber-100 hover:bg-amber-900"
              >
                +30 s
              </button>
              <button
                type="button"
                onClick={toggleTimerRunning}
                aria-label={timerRunning ? 'Pozastavit pauzu' : 'Pokračovat v pauze'}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-amber-400 text-slate-950 font-bold hover:bg-amber-300"
              >
                {timerRunning ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current" />
                )}
              </button>
              <button
                type="button"
                onClick={resetRestTimer}
                aria-label="Přeskočit pauzu"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-amber-950/90 border border-amber-400/30 text-amber-200 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
};

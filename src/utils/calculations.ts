import {
  DEFAULT_SETTINGS,
  DEFAULT_SPORT_COEFFICIENTS,
  EXERCISE_LIBRARY,
  JOINT_TENDON_META,
  MUSCLE_META,
  SYMPTOM_AREA_LABELS,
  createInitialEmptyState,
} from '../data/physiology';
import {
  AffectedAreaEntry,
  AppDataState,
  AppSettings,
  BodyPartSymptomArea,
  ClimbingGripType,
  DailySupplements,
  ExerciseSet,
  FeelingState,
  HomeExerciseLog,
  JointTendonId,
  JointTendonStats,
  MorningCheckIn,
  MorningStatus,
  MovementPattern,
  MuscleGroupId,
  MuscleStats,
  RecoverySummary,
  RirValue,
  SportType,
  StretchingRecommendation,
  StretchingTip,
  SupplementKey,
  SupportLevel,
  WeeklyAuTrend,
  WorkoutEntry,
} from '../types/training';

export const STORAGE_KEY = 'trenink_rovnovaha_v3';
export const CORRUPTED_BACKUP_KEY = 'trenink_rovnovaha_v3_corrupted_backup';
export const WORKOUT_DRAFT_KEY = 'trenink_rovnovaha_workout_draft_v1';
const LEGACY_KEYS = ['trenink_rovnovaha_v2', 'trenink_rovnovaha_v1', 'training_balance_data'];

export function getDateStrFromMs(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTodayDateStr(nowMs: number = Date.now()): string {
  return getDateStrFromMs(nowMs);
}

export function getYesterdayDateStr(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  d.setDate(d.getDate() - 1);
  return getDateStrFromMs(d.getTime());
}

export function formatCzDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${Number(parts[2])}.${Number(parts[1])}.${parts[0]}`;
}

export function formatCzShortDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${Number(parts[2])}.${Number(parts[1])}.`;
}

export function formatRelativeHours(hours: number | null): string {
  if (hours === null) return 'Zatím bez záznamu';
  if (hours < 1) return 'Před méně než hodinou';
  if (hours < 24) return `Před ${Math.round(hours)} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Před 1 dnem';
  if (days < 5) return `Před ${days} dny`;
  return `Před ${days} dny`;
}

export function getSportLabel(sport: SportType): string {
  switch (sport) {
    case 'climbing':
      return 'Lezení';
    case 'badminton':
      return 'Badminton';
    case 'home':
      return 'Domácí silový trénink';
    case 'cycling':
      return 'Kolo';
  }
}

export function getFeelingLabel(feeling: WorkoutEntry['feeling']): string {
  switch (feeling) {
    case 'fresh':
      return 'Svěží';
    case 'normal':
      return 'Normální';
    case 'exhausted':
      return 'Vyčerpaný';
  }
}

export function getSupportLevelLabel(level?: SupportLevel): string {
  switch (level) {
    case 'assisted':
      return 'S oporou';
    case 'light_support':
      return 'Lehká opora';
    case 'unassisted':
      return 'Bez opory';
    default:
      return 'Bez opory';
  }
}

export function getClimbingGripLabel(grip?: ClimbingGripType): string {
  switch (grip) {
    case 'crimps':
      return 'Lišty';
    case 'slopers':
      return 'Obliny';
    case 'jugs':
      return 'Madla';
    case 'mixed':
    default:
      return 'Mix';
  }
}

export function getEffectiveExerciseCoefficients(
  exerciseId: string,
  settings: AppSettings
): Partial<Record<MuscleGroupId, number>> {
  const def = EXERCISE_LIBRARY.find((e) => e.id === exerciseId);
  const base = def ? def.muscleCoefficients : {};
  const override = settings.customExerciseCoefficients?.[exerciseId] || {};
  return { ...base, ...override };
}

export function getEffectiveSportCoefficients(
  sport: SportType,
  settings: AppSettings
): Partial<Record<MuscleGroupId, number>> {
  const base = DEFAULT_SPORT_COEFFICIENTS[sport].muscleCoefficients;
  const override = settings.customSportCoefficients?.[sport] || {};
  return { ...base, ...override };
}

export interface WorkoutMuscleContribution {
  muscles: Partial<
    Record<
      MuscleGroupId,
      {
        directSets: number;
        indirectSets: number;
        weightedSets: number;
      }
    >
  >;
  tendons: Partial<Record<JointTendonId, number>>;
}

export function computeWorkoutContribution(
  workout: WorkoutEntry,
  settings: AppSettings
): WorkoutMuscleContribution {
  const muscles: WorkoutMuscleContribution['muscles'] = {};
  const tendons: WorkoutMuscleContribution['tendons'] = {};

  const addMuscle = (
    mId: MuscleGroupId,
    coeff: number,
    setsCount: number,
    loadFactor: number = 1
  ) => {
    if (coeff <= 0 || setsCount <= 0) return;
    if (!muscles[mId]) {
      muscles[mId] = { directSets: 0, indirectSets: 0, weightedSets: 0 };
    }
    const isDirect = coeff >= 0.85;
    if (isDirect) {
      muscles[mId]!.directSets += setsCount;
    } else {
      muscles[mId]!.indirectSets += setsCount;
    }
    muscles[mId]!.weightedSets += setsCount * coeff * loadFactor;
  };

  const addTendon = (tId: JointTendonId, stressAmount: number) => {
    if (stressAmount <= 0) return;
    tendons[tId] = (tendons[tId] || 0) + stressAmount;
  };

  if (workout.sport === 'home') {
    const exercises = workout.homeExercises || [];
    const bwKg = Math.max(50, settings.bodyWeightKg || 76);

    for (const ex of exercises) {
      const completedSets = ex.sets.filter((s) => s.completed);
      if (completedSets.length === 0) continue;

      const coeffs = getEffectiveExerciseCoefficients(ex.exerciseId, settings);
      const exDef = EXERCISE_LIBRARY.find((e) => e.id === ex.exerciseId);

      // Proximity to failure (Robinson et al., 2024): RIR 0-1 yields slightly higher stimulus & mechanical strain
      const avgRir =
        completedSets.reduce((acc, s) => acc + s.rir, 0) / completedSets.length;
      const rirMuscleFactor =
        avgRir <= 0.5 ? 1.06 : avgRir <= 1.4 ? 1.0 : avgRir <= 2.4 ? 0.93 : 0.85;
      const rirTendonMultiplier = avgRir <= 1 ? 1.12 : avgRir <= 2 ? 1.0 : 0.9;

      // External added load relative to body weight increases mechanical tension on tendons & slightly on muscles
      const avgAddedKg =
        completedSets.reduce((acc, s) => acc + Math.max(0, s.addedWeightKg || 0), 0) /
        completedSets.length;
      const addedMuscleFactor = 1 + Math.min(0.18, (avgAddedKg / bwKg) * 0.45);
      const addedTendonFactor = 1 + Math.min(0.35, (avgAddedKg / bwKg) * 0.85);

      const supportFactor =
        ex.supportLevel === 'assisted'
          ? 0.78
          : ex.supportLevel === 'light_support'
            ? 0.9
            : 1.0;

      for (const [mKey, coeff] of Object.entries(coeffs)) {
        if (typeof coeff === 'number') {
          addMuscle(
            mKey as MuscleGroupId,
            coeff,
            completedSets.length,
            supportFactor * rirMuscleFactor * addedMuscleFactor
          );
        }
      }

      if (exDef) {
        for (const [tKey, tVal] of Object.entries(exDef.tendonStress)) {
          if (typeof tVal === 'number') {
            addTendon(
              tKey as JointTendonId,
              tVal *
                completedSets.length *
                9.5 *
                rirTendonMultiplier *
                addedTendonFactor *
                supportFactor
            );
          }
        }
      }
    }
    return { muscles, tendons };
  }

  // Sport-specific non-home models
  const baseProfile = DEFAULT_SPORT_COEFFICIENTS[workout.sport];
  const coeffs = { ...getEffectiveSportCoefficients(workout.sport, settings) };
  const tendonMap = { ...baseProfile.tendonStress };

  const hours = Math.max(0.15, workout.durationMin / 60);
  // Intermittent sports include rest/belay/between-set pauses in longer sessions
  const effectiveHours =
    workout.sport === 'climbing'
      ? hours > 1.5
        ? 1.5 + (hours - 1.5) * 0.55
        : hours
      : workout.sport === 'badminton'
        ? hours > 1.5
          ? 1.5 + (hours - 1.5) * 0.6
          : hours
        : hours;

  const rpeFactor = 0.45 + (workout.rpe / 10) * 0.85; // RPE 5 -> 0.875, RPE 7 -> 1.045, RPE 10 -> 1.30
  let totalEquivalentSets = effectiveHours * baseProfile.baseSetsPer60Min * rpeFactor;
  let tendonVolumeFactor = 1.0;

  if (workout.sport === 'climbing' && workout.climbingDetails) {
    const cd = workout.climbingDetails;
    if (cd.wallAngle === 'overhang') {
      coeffs.lats = Math.min(1, (coeffs.lats || 0.9) * 1.15);
      coeffs.core = Math.min(1, (coeffs.core || 0.6) * 1.25);
      coeffs.hamstrings = Math.min(1, (coeffs.hamstrings || 0.35) * 1.35);
      coeffs.quads = (coeffs.quads || 0.35) * 0.7;
      tendonMap.shoulders = (tendonMap.shoulders || 0.55) * 1.15;
      tendonMap.elbows = (tendonMap.elbows || 0.65) * 1.1;
      tendonMap.knees = (tendonMap.knees || 0.25) * 1.2;
    } else if (cd.wallAngle === 'slab') {
      coeffs.quads = Math.min(1, (coeffs.quads || 0.35) * 1.45);
      coeffs.calves = Math.min(1, (coeffs.calves || 0.35) * 1.55);
      coeffs.glutes = Math.min(1, (coeffs.glutes || 0.35) * 1.25);
      coeffs.lats = (coeffs.lats || 0.9) * 0.65;
      coeffs.forearms = (coeffs.forearms || 1.0) * 0.82;
    }

    if (cd.style === 'boulder' || cd.intensity === 'power') {
      totalEquivalentSets *= 1.15;
      tendonVolumeFactor *= 1.12;
      coeffs.triceps = Math.min(1, (coeffs.triceps || 0.2) * 1.5);
      coeffs.chest = Math.min(1, (coeffs.chest || 0.15) * 1.6);
      coeffs.hamstrings = Math.min(1, (coeffs.hamstrings || 0.35) * 1.2);
      tendonMap.fingers = (tendonMap.fingers || 0.95) * 1.22;
      tendonMap.elbows = (tendonMap.elbows || 0.65) * 1.15;
      tendonMap.shoulders = (tendonMap.shoulders || 0.55) * 1.15;
      tendonMap.knees = (tendonMap.knees || 0.25) * 1.35;
    } else if (cd.style === 'lead' || cd.style === 'toprope') {
      // Rope climbing has slightly lower peak impulse per move than limit bouldering
      tendonMap.fingers = (tendonMap.fingers || 0.95) * 0.92;
    } else if (cd.style === 'hangboard') {
      totalEquivalentSets *= 0.75;
      coeffs.quads = 0;
      coeffs.calves = 0;
      coeffs.hamstrings = 0;
      coeffs.glutes = 0;
      coeffs.chest = 0;
      coeffs.triceps = 0;
      tendonMap.fingers = 1.45;
      tendonMap.elbows = 0.7;
      tendonMap.knees = 0;
    }

    if (cd.gripType === 'crimps') {
      totalEquivalentSets *= 1.06;
      tendonMap.fingers = (tendonMap.fingers || 0.95) * 1.28;
      tendonMap.elbows = (tendonMap.elbows || 0.65) * 1.12;
      coeffs.forearms = Math.min(1, (coeffs.forearms || 1.0) * 1.1);
    } else if (cd.gripType === 'slopers') {
      tendonMap.wrists = (tendonMap.wrists || 0.45) * 1.45;
      tendonMap.shoulders = (tendonMap.shoulders || 0.55) * 1.2;
      coeffs.chest = Math.min(1, (coeffs.chest || 0.15) * 1.35);
      tendonMap.fingers = (tendonMap.fingers || 0.95) * 0.82;
    } else if (cd.gripType === 'jugs') {
      tendonMap.fingers = (tendonMap.fingers || 0.95) * 0.68;
      tendonMap.elbows = (tendonMap.elbows || 0.65) * 0.85;
      coeffs.lats = Math.min(1, (coeffs.lats || 0.9) * 1.05);
    }
  } else if (workout.sport === 'badminton') {
    // High eccentric deceleration & split-step plyometric impact (Kuntze et al., 2010)
    tendonVolumeFactor = 1.65;
    const bd = workout.badmintonDetails;
    if (bd) {
      // Standard session is 6 sets (1.0x); smoothly scales across 4–8+ sets
      const setsBoost = bd.setsCount
        ? Math.min(1.25, Math.max(0.8, 1 + (bd.setsCount - 6) * 0.07))
        : 1;
      totalEquivalentSets *= setsBoost;
      tendonVolumeFactor *= setsBoost;

      if (bd.matchType === 'singles') {
        totalEquivalentSets *= 1.12;
        tendonMap.achilles = (tendonMap.achilles || 0.95) * 1.18;
        tendonMap.knees = (tendonMap.knees || 0.85) * 1.15;
      } else if (bd.matchType === 'doubles') {
        totalEquivalentSets *= 0.86;
        coeffs.quads = (coeffs.quads || 1.0) * 0.88;
        coeffs.forearms = Math.min(1, (coeffs.forearms || 0.5) * 1.18);
        tendonMap.achilles = (tendonMap.achilles || 0.95) * 0.82;
        tendonMap.knees = (tendonMap.knees || 0.85) * 0.82;
        tendonMap.wrists = (tendonMap.wrists || 0.45) * 1.22;
      } else if (bd.matchType === 'drills') {
        totalEquivalentSets *= 1.05;
        tendonMap.achilles = (tendonMap.achilles || 0.95) * 1.1;
        tendonMap.knees = (tendonMap.knees || 0.85) * 1.08;
        tendonMap.shoulders = (tendonMap.shoulders || 0.6) * 1.12;
      }
    }
  } else if (workout.sport === 'cycling') {
    // Concentric, non-impact pedaling has lower tendon impact per hour than plyometric court sports
    tendonVolumeFactor = 0.88;
    const cy = workout.cyclingDetails;
    if (cy) {
      const distanceFactor =
        cy.distanceKm > 0 ? Math.min(1.35, Math.max(0.75, cy.distanceKm / (hours * 24))) : 1;
      totalEquivalentSets *= distanceFactor;
      tendonVolumeFactor *= distanceFactor;

      if (cy.terrain === 'hills') {
        coeffs.glutes = Math.min(1, (coeffs.glutes || 0.7) * 1.3);
        coeffs.quads = Math.min(1, (coeffs.quads || 1.0) * 1.12);
        coeffs.calves = Math.min(1, (coeffs.calves || 0.5) * 1.2);
        coeffs.hamstrings = Math.min(1, (coeffs.hamstrings || 0.5) * 1.15);
        coeffs.lower_back = Math.min(1, (coeffs.lower_back || 0.3) * 1.2);
        tendonMap.knees = (tendonMap.knees || 0.55) * 1.35;
        tendonMap.achilles = (tendonMap.achilles || 0.25) * 1.15;
      }
      if (cy.intensity === 'intervals') {
        totalEquivalentSets *= 1.18;
        tendonVolumeFactor *= 1.15;
      } else if (cy.intensity === 'tempo') {
        totalEquivalentSets *= 1.08;
        tendonVolumeFactor *= 1.06;
      }
      if (hours >= 2) {
        tendonMap.wrists = (tendonMap.wrists || 0.18) * 1.35;
      }
    }
  }

  for (const [mKey, coeff] of Object.entries(coeffs)) {
    if (typeof coeff === 'number' && coeff > 0) {
      // Keep exact continuous equivalent sets for accurate weighted volume & subtle RPE/set differences
      addMuscle(mKey as MuscleGroupId, coeff, Math.max(0.5, totalEquivalentSets));
    }
  }

  for (const [tKey, tVal] of Object.entries(tendonMap)) {
    if (typeof tVal === 'number' && tVal > 0) {
      addTendon(
        tKey as JointTendonId,
        tVal * effectiveHours * rpeFactor * tendonVolumeFactor * 23
      );
    }
  }

  return { muscles, tendons };
}

/**
 * Physiological residual muscle fatigue decay (0–60 h).
 * Concentric cycling recovers faster than eccentric deceleration (badminton) or heavy resistance training
 * (Peake et al., 2017; Bartolomei et al., 2017; Lepers et al., 2000).
 */
export function computeMuscleRecencyWeight(hoursAgo: number, sport: SportType): number {
  if (hoursAgo <= 6) return 1.0;
  if (hoursAgo > 60) return 0;
  const halfLifeHours =
    sport === 'cycling' ? 18 : sport === 'climbing' ? 24 : 28;
  return Math.pow(0.5, (hoursAgo - 6) / halfLifeHours);
}

/**
 * Physiological tendon collagen turnover decay (0–72 h).
 * Net collagen degradation dominates 0–18 h, transitioning smoothly to net synthesis 24–36 h
 * and remodelling up to 72 h (Magnusson & Kjaer, 2019; Cook & Purdam, 2009).
 */
export function computeTendonRecencyWeight(hoursAgo: number): number {
  if (hoursAgo <= 12) return 1.0;
  if (hoursAgo >= 72) return 0;
  if (hoursAgo <= 24) {
    // 12h -> 1.00, 24h -> 0.84
    return 1.0 - ((hoursAgo - 12) / 12) * 0.16;
  }
  if (hoursAgo <= 48) {
    // 24h -> 0.84, 36h -> 0.62, 48h -> 0.40
    return 0.84 - ((hoursAgo - 24) / 24) * 0.44;
  }
  // 48h -> 0.40, 60h -> 0.20, 72h -> 0.00
  return 0.4 * (1 - (hoursAgo - 48) / 24);
}

export function getRollingWorkouts(
  workouts: WorkoutEntry[],
  windowDays: number,
  nowMs: number = Date.now()
): WorkoutEntry[] {
  const cutoff = nowMs - windowDays * 24 * 3600 * 1000;
  return workouts
    .filter((w) => w.timestamp >= cutoff && w.timestamp <= nowMs + 6 * 3600 * 1000)
    .sort((a, b) => b.timestamp - a.timestamp);
}

export function computeAllMuscleStats(
  state: AppDataState,
  periodDays: number = 7,
  nowMs: number = Date.now()
): Record<MuscleGroupId, MuscleStats> {
  const cutoff48h = nowMs - 48 * 3600 * 1000;
  const cutoff7d = nowMs - 7 * 24 * 3600 * 1000;
  const cutoffPeriod = nowMs - periodDays * 24 * 3600 * 1000;

  const latestCheckIn = getLatestCheckIn(state.checkIns);
  const recentCheckInCutoff = nowMs - 48 * 3600 * 1000;
  const activeCheckIn =
    latestCheckIn && latestCheckIn.timestamp >= recentCheckInCutoff ? latestCheckIn : null;

  const result = {} as Record<MuscleGroupId, MuscleStats>;

  const sortedWorkouts = [...state.workouts].sort((a, b) => b.timestamp - a.timestamp);

  for (const mId of Object.keys(MUSCLE_META) as MuscleGroupId[]) {
    const meta = MUSCLE_META[mId];
    let directSets7d = 0;
    let indirectSets7d = 0;
    let weightedVolume7d = 0;
    let directSets48h = 0;
    let indirectSets48h = 0;
    let weightedVolume48h = 0;
    let directSetsPeriod = 0;
    let indirectSetsPeriod = 0;
    let weightedVolumePeriod = 0;
    const sportBreakdown7d: Record<SportType, number> = {
      home: 0,
      climbing: 0,
      badminton: 0,
      cycling: 0,
    };
    const sportBreakdownPeriod: Record<SportType, number> = {
      home: 0,
      climbing: 0,
      badminton: 0,
      cycling: 0,
    };
    let lastLoadedTimestamp: number | null = null;
    const historyEvents: MuscleStats['historyEvents'] = [];

    for (const w of sortedWorkouts) {
      const contrib = computeWorkoutContribution(w, state.settings);
      const mContrib = contrib.muscles[mId];
      if (!mContrib || mContrib.weightedSets <= 0) continue;

      if (lastLoadedTimestamp === null || w.timestamp > lastLoadedTimestamp) {
        lastLoadedTimestamp = w.timestamp;
      }

      if (w.timestamp >= cutoff7d) {
        directSets7d += mContrib.directSets;
        indirectSets7d += mContrib.indirectSets;
        weightedVolume7d += mContrib.weightedSets;
        sportBreakdown7d[w.sport] += mContrib.weightedSets;
      }

      // Smooth physiological residual muscle fatigue decay across 0–60 h (eccentric vs concentric aware)
      const hoursAgo = Math.max(0, (nowMs - w.timestamp) / (3600 * 1000));
      const muscleDecay = computeMuscleRecencyWeight(hoursAgo, w.sport);
      if (muscleDecay > 0) {
        weightedVolume48h += mContrib.weightedSets * muscleDecay;
      }
      if (w.timestamp >= cutoff48h) {
        directSets48h += mContrib.directSets;
        indirectSets48h += mContrib.indirectSets;
      }

      if (w.timestamp >= cutoffPeriod) {
        directSetsPeriod += mContrib.directSets;
        indirectSetsPeriod += mContrib.indirectSets;
        weightedVolumePeriod += mContrib.weightedSets;
        sportBreakdownPeriod[w.sport] += mContrib.weightedSets;
      }

      historyEvents.push({
        workoutId: w.id,
        date: w.date,
        timestamp: w.timestamp,
        sport: w.sport,
        weightedSets: Number(mContrib.weightedSets.toFixed(1)),
        directSets: Math.round(mContrib.directSets),
        indirectSets: Math.round(mContrib.indirectSets),
        rpe: w.rpe,
      });
    }

    const hoursSinceLastLoad =
      lastLoadedTimestamp !== null ? (nowMs - lastLoadedTimestamp) / (3600 * 1000) : null;

    // Weekly-equivalent 4-tier volume zones aligned with Schoenfeld (2017) & Pelland (2024):
    // < 4 low/maintenance, 4-9.9 moderate stimulus, 10-15.9 optimal/high, >= 16 very high
    const periodWeeks = Math.max(1, periodDays / 7);
    const weeklyEquivalentVolume = weightedVolumePeriod / periodWeeks;
    let volumeZone: MuscleStats['volumeZone'] = 'low';
    if (weeklyEquivalentVolume >= 16) {
      volumeZone = 'high';
    } else if (weeklyEquivalentVolume >= 10) {
      volumeZone = 'elevated';
    } else if (weeklyEquivalentVolume >= 4) {
      volumeZone = 'moderate';
    }

    const relatedSymptoms: AffectedAreaEntry[] = activeCheckIn
      ? activeCheckIn.affectedAreas.filter((a) => meta.relatedAreas.includes(a.area))
      : [];

    const hasPainNearby = relatedSymptoms.some((s) => s.severity === 'pain');
    const hasSensitivityNearby = relatedSymptoms.some((s) => s.severity === 'sensitive');

    // 48h 4-tier fresh fatigue zone
    let fatigue48hZone: MuscleStats['fatigue48hZone'] = 'fresh';
    if (weightedVolume48h >= 8.0 || hasPainNearby) {
      fatigue48hZone = 'high';
    } else if (weightedVolume48h >= 4.5 || hasSensitivityNearby) {
      fatigue48hZone = 'moderate';
    } else if (weightedVolume48h >= 1.5) {
      fatigue48hZone = 'light';
    }

    let orientationRecoveryLabel = 'Bez významné nedávné zátěže';
    let recommendation = 'Partie je z hlediska poslední zátěže připravena na běžný trénink.';

    if (hasPainNearby) {
      orientationRecoveryLabel = 'Hlášena bolest v související oblasti';
      recommendation =
        'Ranní check-in eviduje bolest v blízké oblasti. Tuto partii dnes přímou zátěží nezatěžuj (pauza min. 48–72 h do odeznění).';
    } else if (fatigue48hZone === 'high') {
      orientationRecoveryLabel = 'Vysoká čerstvá zátěž (< 48 h)';
      recommendation =
        'Vysoká nedávná zátěž za posledních 48 hodin. Doporučujeme 48 h pauzu pro tuto partii (nebo jen velmi lehký kompenzační pohyb) a spánek 8+ h.';
    } else if (fatigue48hZone === 'moderate') {
      orientationRecoveryLabel = 'Výrazná zátěž v okně 48 h';
      recommendation =
        'Středně vysoká čerstvá zátěž. Orientačně počítej s 36–48 h pro běžnou obnovu před dalším těžkým tréninkem stejné partie.';
    } else if (fatigue48hZone === 'light') {
      orientationRecoveryLabel = 'Lehká nedávná zátěž (< 48 h)';
      recommendation =
        'Mírná nedávná zátěž za posledních 48 h – při dobrém pocitu a 12–24 h odstupu je partie připravena.';
    } else if (volumeZone === 'high') {
      orientationRecoveryLabel = 'Vysoký týdenní objem';
      recommendation =
        'Týdenní vážený objem je vysoký (≥ 16 v.s.). Zvaž udržovací objem v nejbližších 2–3 dnech, aby stihly adaptovat i úpony.';
    }

    result[mId] = {
      id: mId,
      name: meta.name,
      latinName: meta.latinName,
      side: meta.side,
      periodDays,
      directSets7d: Math.round(directSets7d),
      indirectSets7d: Math.round(indirectSets7d),
      weightedVolume7d: Number(weightedVolume7d.toFixed(1)),
      directSets48h: Math.round(directSets48h),
      indirectSets48h: Math.round(indirectSets48h),
      weightedVolume48h: Number(weightedVolume48h.toFixed(1)),
      directSetsPeriod: Math.round(directSetsPeriod),
      indirectSetsPeriod: Math.round(indirectSetsPeriod),
      weightedVolumePeriod: Number(weightedVolumePeriod.toFixed(1)),
      sportBreakdown7d: {
        home: Number(sportBreakdown7d.home.toFixed(1)),
        climbing: Number(sportBreakdown7d.climbing.toFixed(1)),
        badminton: Number(sportBreakdown7d.badminton.toFixed(1)),
        cycling: Number(sportBreakdown7d.cycling.toFixed(1)),
      },
      sportBreakdownPeriod: {
        home: Number(sportBreakdownPeriod.home.toFixed(1)),
        climbing: Number(sportBreakdownPeriod.climbing.toFixed(1)),
        badminton: Number(sportBreakdownPeriod.badminton.toFixed(1)),
        cycling: Number(sportBreakdownPeriod.cycling.toFixed(1)),
      },
      lastLoadedTimestamp,
      hoursSinceLastLoad,
      volumeZone,
      fatigue48hZone,
      relatedSymptoms,
      orientationRecoveryLabel,
      recommendation,
      historyEvents: historyEvents.slice(0, 12),
    };
  }

  return result;
}

export function getLatestCheckIn(checkIns: MorningCheckIn[]): MorningCheckIn | null {
  if (checkIns.length === 0) return null;
  return [...checkIns].sort((a, b) => b.timestamp - a.timestamp)[0];
}

export function getTodayCheckIn(
  checkIns: MorningCheckIn[],
  nowMs: number = Date.now()
): MorningCheckIn | null {
  const today = getTodayDateStr(nowMs);
  const matches = checkIns.filter((c) => c.date === today);
  if (matches.length === 0) return null;
  return [...matches].sort((a, b) => b.timestamp - a.timestamp)[0];
}

function matchesJointArea(area: BodyPartSymptomArea, jId: JointTendonId): boolean {
  return area === jId || (jId === 'fingers' && area === 'forearms_tendon');
}

function calendarDaysDiff(dateA: string, dateB: string): number {
  const a = new Date(`${dateA}T12:00:00`).getTime();
  const b = new Date(`${dateB}T12:00:00`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 999;
  return Math.round((a - b) / (24 * 3600 * 1000));
}

export function computeAllJointStats(
  state: AppDataState,
  nowMs: number = Date.now(),
  periodDays: number = 7
): Record<JointTendonId, JointTendonStats> {
  const cutoff7d = nowMs - 7 * 24 * 3600 * 1000;
  const cutoffPeriod = nowMs - periodDays * 24 * 3600 * 1000;
  const sortedWorkouts = [...state.workouts].sort((a, b) => b.timestamp - a.timestamp);
  const sortedCheckIns = [...state.checkIns].sort((a, b) => b.timestamp - a.timestamp);
  const todayStr = getTodayDateStr(nowMs);
  const yesterdayStr = getYesterdayDateStr(nowMs);
  const todayCheckIn = getTodayCheckIn(state.checkIns, nowMs);
  const latestCheckIn = getLatestCheckIn(state.checkIns);

  // Deduplicate check-ins by date (keeping newest per calendar day) for accurate day streaks
  const uniqueDayCheckIns: MorningCheckIn[] = [];
  const seenDates = new Set<string>();
  for (const ci of sortedCheckIns) {
    if (!seenDates.has(ci.date)) {
      seenDates.add(ci.date);
      uniqueDayCheckIns.push(ci);
    }
  }
  uniqueDayCheckIns.sort((a, b) => b.date.localeCompare(a.date));

  const result = {} as Record<JointTendonId, JointTendonStats>;

  for (const jId of Object.keys(JOINT_TENDON_META) as JointTendonId[]) {
    const meta = JOINT_TENDON_META[jId];
    let load48h = 0;
    let load7d = 0;
    let loadPeriod = 0;
    const historyEvents: JointTendonStats['historyEvents'] = [];

    for (const w of sortedWorkouts) {
      const contrib = computeWorkoutContribution(w, state.settings);
      const tLoad = contrib.tendons[jId] || 0;
      if (tLoad <= 0) continue;

      // Collagen degradation/synthesis curve across 0–72 h (Magnusson & Kjaer, 2019)
      const hoursAgo = Math.max(0, (nowMs - w.timestamp) / (3600 * 1000));
      const recencyWeight = computeTendonRecencyWeight(hoursAgo);
      if (recencyWeight > 0) {
        load48h += tLoad * recencyWeight;
      }
      if (w.timestamp >= cutoff7d) load7d += tLoad;
      if (w.timestamp >= cutoffPeriod) loadPeriod += tLoad;

      historyEvents.push({
        date: w.date,
        type: 'workout',
        label: `${getSportLabel(w.sport)} (${w.durationMin} min, RPE ${w.rpe})`,
      });
    }

    const pickWorstHit = (ci: MorningCheckIn): AffectedAreaEntry | undefined => {
      const hits = ci.affectedAreas.filter((a) => matchesJointArea(a.area, jId));
      if (hits.length === 0) return undefined;
      return hits.find((h) => h.severity === 'pain') ?? hits[0];
    };

    // Match check-ins
    let checkInStatus: JointTendonStats['checkInStatus'] = 'unknown';
    let checkInDate: string | null = null;

    // Only treat today's check-in as current OK; if missing today, DO NOT assume OK!
    const refCheckIn = todayCheckIn || latestCheckIn;
    if (todayCheckIn) {
      checkInDate = todayCheckIn.date;
      const hit = pickWorstHit(todayCheckIn);
      checkInStatus = hit ? hit.severity : 'ok';
    } else if (refCheckIn && nowMs - refCheckIn.timestamp < 48 * 3600 * 1000) {
      checkInDate = refCheckIn.date;
      const hit = pickWorstHit(refCheckIn);
      // If yesterday had pain/sensitivity, carry forward as reported; if yesterday was OK, still mark unknown for today
      checkInStatus = hit ? hit.severity : 'unknown';
    }

    // Truly consecutive calendar days reported from today/yesterday backwards
    let consecutiveDaysReported = 0;
    let prevDate: string | null = null;
    for (const ci of uniqueDayCheckIns) {
      const hit = pickWorstHit(ci);
      if (consecutiveDaysReported === 0) {
        if (!hit) break;
        // Only count an active streak if it includes today or yesterday
        if (ci.date !== todayStr && ci.date !== yesterdayStr) break;
        consecutiveDaysReported = 1;
        prevDate = ci.date;
      } else {
        if (!hit || !prevDate || calendarDaysDiff(prevDate, ci.date) !== 1) {
          break;
        }
        consecutiveDaysReported++;
        prevDate = ci.date;
      }
    }

    // Include all check-in incidents in history (matching both joint and related forearms_tendon)
    for (const ci of uniqueDayCheckIns) {
      const hit = pickWorstHit(ci);
      if (hit) {
        historyEvents.push({
          date: ci.date,
          type: 'checkin',
          label: `${hit.severity === 'pain' ? 'Bolest' : 'Citlivost'} (${
            hit.area === 'forearms_tendon' ? 'Předloktí – šlachy' : meta.name
          })`,
          severity: hit.severity,
        });
      }
    }

    historyEvents.sort((a, b) => b.date.localeCompare(a.date));

    const recentLoad48h = Math.min(100, Math.round(load48h));
    let loadZone48h: JointTendonStats['loadZone48h'] = 'rested';
    if (recentLoad48h >= 70) {
      loadZone48h = 'high';
    } else if (recentLoad48h >= 40) {
      loadZone48h = 'moderate';
    } else if (recentLoad48h >= 15) {
      loadZone48h = 'light';
    }

    const missingCheckInNote =
      checkInStatus === 'unknown'
        ? ' Dnešní ranní check-in zatím chybí.'
        : '';

    let recommendation =
      'Bez hlášených potíží a bez vysoké čerstvé zátěže. Šlachy se adaptují pomaleji než svaly – zvyšuj intenzitu postupně.';
    if (checkInStatus === 'pain') {
      recommendation =
        'Zaznamenána bolest. Zvol konzervativní postup: pauza min. 48–72 h pro tuto strukturu, bez ostrých nárazů a lišt až do odeznění bolesti.';
    } else if (checkInStatus === 'sensitive' && recentLoad48h >= 50) {
      recommendation =
        'Kombinace ranní citlivosti a vysoké 48h zátěže šlach. Doporučena pauza 48–72 h bez těžkého úchopu či odrazů a dostatek spánku.';
    } else if (checkInStatus === 'sensitive') {
      recommendation =
        'Zaznamenána citlivost. Sniž intenzitu úchopu / odrazů, zařaď 36–48 h lehčího režimu a sleduj reakci zítra ráno.';
    } else if (loadZone48h === 'high') {
      recommendation =
        `Vysoká kumulovaná zátěž šlach za 48 h (${recentLoad48h}/100). Doporučena pauza 48–72 h před další náročnou jednotkou (syntéza kolagenu ve šlachách probíhá 36–72 h).${missingCheckInNote}`;
    } else if (loadZone48h === 'moderate') {
      recommendation =
        `Výraznější zátěž šlach za 48 h (${recentLoad48h}/100). Nech této struktuře orientačně 24–48 h pauzu bez maximální zátěže.${missingCheckInNote}`;
    } else if (loadZone48h === 'light') {
      recommendation =
        `Mírná mechanická zátěž šlach (${recentLoad48h}/100). Běžná regenerace trvá 12–24 h.${missingCheckInNote}`;
    } else if (checkInStatus === 'unknown') {
      recommendation =
        'Dnešní ranní check-in není vyplněn (stav nelze předpokládat jako OK). Při jakékoli ztuhlosti postupuj opatrně.';
    }

    result[jId] = {
      id: jId,
      name: meta.name,
      subLabel: meta.subLabel,
      recentLoad48h,
      loadZone48h,
      load7d: Math.round(load7d),
      loadPeriod: Math.round(loadPeriod),
      checkInStatus,
      checkInDate,
      consecutiveDaysReported,
      recommendation,
      historyEvents: historyEvents.slice(0, 10),
    };
  }

  return result;
}

export function computeWeeklyAuTrend(
  workouts: WorkoutEntry[],
  nowMs: number = Date.now()
): WeeklyAuTrend {
  const workouts7d = getRollingWorkouts(workouts, 7, nowMs);
  const current7dAu = workouts7d.reduce((acc, w) => acc + w.au, 0);

  const dayMs = 24 * 3600 * 1000;
  const cutoff28d = nowMs - 28 * dayMs;
  const cutoff7d = nowMs - 7 * dayMs;
  const priorWorkouts = workouts.filter(
    (w) => w.timestamp >= cutoff28d && w.timestamp < cutoff7d
  );

  if (priorWorkouts.length === 0) {
    return {
      current7dAu,
      baselineWeeklyAu: null,
      deltaPct: null,
      isSpike: false,
    };
  }

  // Count how many prior weeks (1..3) are spanned by available data so new users get a fair baseline
  const oldestPriorMs = Math.min(...priorWorkouts.map((w) => w.timestamp));
  const priorDaysSpanned = Math.max(7, (cutoff7d - oldestPriorMs) / dayMs);
  const priorWeeks = Math.min(3, Math.max(1, Math.ceil(priorDaysSpanned / 7)));
  const priorTotalAu = priorWorkouts.reduce((acc, w) => acc + w.au, 0);
  const baselineWeeklyAu = Math.round(priorTotalAu / priorWeeks);

  if (baselineWeeklyAu <= 0) {
    return {
      current7dAu,
      baselineWeeklyAu: null,
      deltaPct: null,
      isSpike: false,
    };
  }

  const deltaPct = Math.round(((current7dAu - baselineWeeklyAu) / baselineWeeklyAu) * 100);
  return {
    current7dAu,
    baselineWeeklyAu,
    deltaPct,
    isSpike: deltaPct > 25 && current7dAu >= 800,
  };
}

export function computeRecoverySummary(
  state: AppDataState,
  nowMs: number = Date.now()
): RecoverySummary {
  const muscleStats = computeAllMuscleStats(state, 7, nowMs);
  const jointStats = computeAllJointStats(state, nowMs);
  const todayCheckIn = getTodayCheckIn(state.checkIns, nowMs);
  const latestCheckIn = getLatestCheckIn(state.checkIns);

  const workouts48h = getRollingWorkouts(state.workouts, 2, nowMs);
  const workouts7d = getRollingWorkouts(state.workouts, 7, nowMs);
  const weeklyAuTrend = computeWeeklyAuTrend(state.workouts, nowMs);

  // Hours since last climbing session (key metric for climbers' pulley recovery)
  const latestClimbing = [...state.workouts]
    .filter((w) => w.sport === 'climbing' && w.timestamp <= nowMs + 6 * 3600 * 1000)
    .sort((a, b) => b.timestamp - a.timestamp)[0];
  const hoursSinceLastClimbing = latestClimbing
    ? Math.max(0, Math.round((nowMs - latestClimbing.timestamp) / (3600 * 1000)))
    : null;
  const lastClimbingWasHeavy = Boolean(
    latestClimbing &&
      (latestClimbing.rpe >= 7 ||
        latestClimbing.climbingDetails?.style === 'boulder' ||
        latestClimbing.climbingDetails?.style === 'hangboard' ||
        latestClimbing.climbingDetails?.gripType === 'crimps')
  );

  const checkIns7d = state.checkIns.filter(
    (c) => c.timestamp >= nowMs - 7 * 24 * 3600 * 1000
  );
  const avgSleep7d =
    checkIns7d.length > 0
      ? Number(
          (
            checkIns7d.reduce((acc, c) => acc + c.sleepHours, 0) / checkIns7d.length
          ).toFixed(1)
        )
      : null;

  const baselineSleep = Math.max(4, Math.min(12, state.settings.defaultSleepHours || 7.5));
  const latestSleep = todayCheckIn?.sleepHours ?? latestCheckIn?.sleepHours ?? null;
  const latestFatigue = todayCheckIn?.fatigue ?? latestCheckIn?.fatigue ?? null;

  const anyPain =
    todayCheckIn?.status === 'pain' ||
    Object.values(jointStats).some((j) => j.checkInStatus === 'pain');
  const anySensitive =
    todayCheckIn?.status === 'sensitive' ||
    Object.values(jointStats).some((j) => j.checkInStatus === 'sensitive');

  // Grip & upper-body tendons assessment (forearms, fingers, wrists, elbows, shoulders)
  const forearmLoad48h = muscleStats.forearms.weightedVolume48h;
  const fingerTendon48h = jointStats.fingers.recentLoad48h;
  const elbowTendon48h = jointStats.elbows.recentLoad48h;
  const wristTendon48h = jointStats.wrists.recentLoad48h;
  const shoulderTendon48h = jointStats.shoulders.recentLoad48h;
  const maxUpperTendon48h = Math.max(
    fingerTendon48h,
    elbowTendon48h,
    wristTendon48h,
    shoulderTendon48h
  );

  const gripPainParts: string[] = [];
  if (jointStats.fingers.checkInStatus === 'pain') gripPainParts.push('prstů');
  if (jointStats.wrists.checkInStatus === 'pain') gripPainParts.push('zápěstí');
  if (jointStats.elbows.checkInStatus === 'pain') gripPainParts.push('loktů');
  if (jointStats.shoulders.checkInStatus === 'pain') gripPainParts.push('ramen');

  const gripSensitiveParts: string[] = [];
  if (jointStats.fingers.checkInStatus === 'sensitive') gripSensitiveParts.push('prsty');
  if (jointStats.wrists.checkInStatus === 'sensitive') gripSensitiveParts.push('zápěstí');
  if (jointStats.elbows.checkInStatus === 'sensitive') gripSensitiveParts.push('lokty');
  if (jointStats.shoulders.checkInStatus === 'sensitive') gripSensitiveParts.push('ramena');

  let gripLevel: 'low' | 'moderate' | 'high' = 'low';
  let gripLabel = 'Úchop odpočatý';
  let gripDetail = 'Předloktí, prsty, zápěstí, lokty ani ramena nemají za 48 h výraznou zátěž.';
  if (gripPainParts.length > 0) {
    gripLevel = 'high';
    gripLabel = `Bolest ${gripPainParts.join(' / ')}`;
    gripDetail = `Hlášena bolest (${gripPainParts.join(', ')}). Vynech vis na liště, malé chyty a těžké tahy.`;
  } else if (
    gripSensitiveParts.length > 0 ||
    forearmLoad48h >= 4.5 ||
    maxUpperTendon48h >= 30
  ) {
    gripLevel =
      forearmLoad48h >= 8.0 ||
      fingerTendon48h >= 70 ||
      maxUpperTendon48h >= 65 ||
      gripSensitiveParts.length > 0
        ? 'high'
        : 'moderate';
    gripLabel =
      gripSensitiveParts.length > 0
        ? `Citlivé ${gripSensitiveParts.join(' / ')}`
        : gripLevel === 'high'
          ? 'Vysoká zátěž úchopu a šlach'
          : 'Nedávná zátěž úchopu';
    gripDetail = `Předloktí 48 h: ${forearmLoad48h} v.s. · Prsty: ${fingerTendon48h}/100 · Lokty: ${elbowTendon48h}/100.`;
  }

  // Legs & rebounds assessment (achilles, knees, quads/calves/hamstrings)
  const legLoad48h =
    muscleStats.quads.weightedVolume48h +
    muscleStats.calves.weightedVolume48h +
    muscleStats.hamstrings.weightedVolume48h;
  const achillesLoad48h = jointStats.achilles.recentLoad48h;
  const kneesLoad48h = jointStats.knees.recentLoad48h;
  const achillesPain = jointStats.achilles.checkInStatus === 'pain';
  const kneesPain = jointStats.knees.checkInStatus === 'pain';
  const achillesSensitive = jointStats.achilles.checkInStatus === 'sensitive';
  const kneesSensitive = jointStats.knees.checkInStatus === 'sensitive';

  let legsLevel: 'low' | 'moderate' | 'high' = 'low';
  let legsLabel = 'Nohy připraveny';
  let legsDetail = 'Dolní končetiny, kolena a achilovky bez výrazné nedávné zátěže.';
  if (achillesPain || kneesPain) {
    legsLevel = 'high';
    legsLabel =
      achillesPain && kneesPain
        ? 'Bolest kolen a achilovek'
        : kneesPain
          ? 'Bolest kolen'
          : 'Bolest achilovek';
    legsDetail = `Hlášena bolest (${[kneesPain && 'kolena', achillesPain && 'achilovky'].filter(Boolean).join(', ')}). Šetři nohy, hluboké dřepy a odrazy.`;
  } else if (
    achillesSensitive ||
    kneesSensitive ||
    legLoad48h >= 8 ||
    achillesLoad48h >= 30 ||
    kneesLoad48h >= 35
  ) {
    legsLevel =
      legLoad48h >= 15 ||
      achillesLoad48h >= 65 ||
      kneesLoad48h >= 65 ||
      achillesSensitive ||
      kneesSensitive
        ? 'high'
        : 'moderate';
    legsLabel =
      achillesSensitive && kneesSensitive
        ? 'Citlivá kolena a achilovky'
        : kneesSensitive
          ? 'Citlivá kolena'
          : achillesSensitive
            ? 'Citlivé achilovky'
            : legsLevel === 'high'
              ? 'Vysoká zátěž nohou a šlach'
              : 'Nedávná zátěž nohou a odrazů';
    legsDetail = `Objem nohou 48 h: ${legLoad48h.toFixed(1)} v.s. · Achilovky: ${achillesLoad48h}/100 · Kolena: ${kneesLoad48h}/100.`;
  }

  // Evaluate personal sleep against configured baselineSleep (Settings) & physiology (Knowles et al. 2018; Watson 2017)
  const sleepRefHours = latestSleep ?? avgSleep7d;
  const deltaFromBaseline =
    sleepRefHours !== null ? Number((sleepRefHours - baselineSleep).toFixed(1)) : null;

  let sleepStatus: RecoverySummary['sleepAssessment']['status'] = 'unknown';
  if (sleepRefHours !== null) {
    const deficit = baselineSleep - sleepRefHours;
    if (sleepRefHours < 6.0 || deficit >= 1.5) {
      sleepStatus = 'severe_deficit';
    } else if (sleepRefHours < 7.0 || deficit >= 0.5) {
      sleepStatus = 'mild_deficit';
    } else {
      sleepStatus = 'optimal';
    }
  }

  // Neuromuscular & systemic fatigue (now dynamically incorporating personal sleep baseline!)
  const au48h = workouts48h.reduce((acc, w) => acc + w.au, 0);
  const au7d = workouts7d.reduce((acc, w) => acc + w.au, 0);
  const latestExhausted = workouts48h[0]?.feeling === 'exhausted';
  const lowSleep = sleepStatus === 'severe_deficit' || sleepStatus === 'mild_deficit';

  let sysLevel: 'low' | 'moderate' | 'high' = 'low';
  let sysLabel = 'Systémová únava nízká';
  let sysDetail = `Zátěž za 48 h: ${au48h} AU · 7 dní: ${au7d} AU.`;
  if (
    (latestFatigue !== null && latestFatigue >= 4) ||
    au48h >= 1300 ||
    (sleepStatus === 'severe_deficit' && au48h >= 500) ||
    (lowSleep && au48h >= 800)
  ) {
    sysLevel = 'high';
    sysLabel = 'Zvýšená celková únava';
    sysDetail = `AU za 48 h: ${au48h}${latestSleep !== null ? ` · Spánek: ${latestSleep} h (norma ${baselineSleep} h)` : ''}${latestFatigue ? ` · Ranní únava: ${latestFatigue}/5` : ''}.`;
  } else if (
    au48h >= 650 ||
    latestExhausted ||
    lowSleep ||
    (latestFatigue !== null && latestFatigue === 3)
  ) {
    sysLevel = 'moderate';
    sysLabel =
      sleepStatus === 'severe_deficit' ? 'Spánkový deficit · únava' : 'Střední celková únava';
    sysDetail = `AU za 48 h: ${au48h}${latestSleep !== null ? ` · Spánek: ${latestSleep} h (norma ${baselineSleep} h)` : ''}.`;
  }

  // Overall recommendation & conservative rules
  const recommendations: string[] = [];
  let overallLevel: RecoverySummary['overallLevel'] = 'ready';
  let headline = 'Připraveno na plný trénink';
  let summaryText =
    'Na základě dostupných tréninkových záznamů a check-inů není patrné akutní přetížení. Rozcvič se a poslouchej aktuální pocit.';

  if (anyPain) {
    overallLevel = 'conservative';
    headline = 'Při bolesti danou oblast nezatěžuj';
    const painfulNames = Object.values(jointStats)
      .filter((j) => j.checkInStatus === 'pain')
      .map((j) => j.name.toLowerCase());
    summaryText = `Ranní check-in eviduje bolest (${painfulNames.join(', ') || 'vybraná oblast'}). Doporučení je záměrně konzervativní.`;
    recommendations.push('Při bolesti danou oblast nezatěžuj – zvol alternativní pohyb bez provokace bolesti.');
  } else if (
    (sysLevel === 'high' && (gripLevel === 'high' || legsLevel === 'high')) ||
    (gripLevel === 'high' && legsLevel === 'high') ||
    maxUpperTendon48h >= 75 ||
    achillesLoad48h >= 75 ||
    kneesLoad48h >= 75
  ) {
    overallLevel = 'conservative';
    headline = 'Doporučena pauza a regenerace';
    summaryText =
      maxUpperTendon48h >= 75
        ? 'Vysoká kumulovaná zátěž úchopu a šlach vyžaduje čas na obnovu kolagenu (48–72 h). Zařaď den volna nebo jen lehké protažení.'
        : 'Souběh vysoké zátěže ve více oblastech nebo výrazné celkové únavy ukazuje na vhodnost dne volna.';
    recommendations.push('Dej si dnes lehkou procházku, mobilitu nebo plný odpočinek bez intenzivního tréninku.');
  } else if (anySensitive || gripLevel === 'high' || legsLevel === 'high' || sysLevel === 'high') {
    overallLevel = 'caution';
    if (gripLevel === 'high' && legsLevel !== 'high') {
      headline = 'Zohledni nedávnou zátěž úchopu a šlach';
      summaryText =
        'Předloktí nebo šlachy horní poloviny těla mají vysokou čerstvou zátěž či citlivost. Vhodnější je trénink nohou, střed těla nebo lehké kolo.';
    } else if (legsLevel === 'high' && gripLevel !== 'high') {
      headline = 'Šetři nohy, kolena a odrazy';
      summaryText =
        'Nohy nebo achilovky nesou výraznou čerstvou zátěž. Vynech tvrdý badminton či těžké výpady.';
    } else {
      headline = 'Omez objem a intenzitu (vyšší únava)';
      summaryText =
        'Kombinace čerstvé zátěže, spánku nebo subjektivní únavy ukazuje na vhodnost lehčího kompenzačního dne.';
    }
  } else if (gripLevel === 'moderate' || legsLevel === 'moderate' || sysLevel === 'moderate') {
    overallLevel = 'active';
    if (gripLevel === 'moderate' && legsLevel === 'low') {
      headline = 'Normální zátěž · nohy jsou volné';
      summaryText =
        'Úchop nese běžnou pracovní zátěž ze včerejška, bez bolesti či citlivosti. Ideální prostor pro nohy, kolo nebo technické lezení.';
    } else if (legsLevel === 'moderate' && gripLevel === 'low') {
      headline = 'Normální zátěž · úchop je čerstvý';
      summaryText =
        'Nohy mají za sebou běžnou zátěž, vršek těla a prsty jsou odpočaté. Na lezení nebo domácí tah/tlak jsi připraven.';
    } else {
      headline = 'Běžná tréninková zátěž';
      summaryText =
        'Tělo je v běžném pracovním rytmu bez známek přetížení. Důkladně se rozcvič a drž rozumnou rezervu (RIR 1–2).';
    }
  }

  // Sleep recommendation scaled by training load + user's personal baseline
  const roundHalf = (h: number) => Math.round(h * 2) / 2;
  const formatH = (h: number) => `${String(h).replace('.', ',')} h`;
  const highLoadDay =
    overallLevel === 'conservative' ||
    overallLevel === 'caution' ||
    au48h >= 800 ||
    maxUpperTendon48h >= 60 ||
    achillesLoad48h >= 60;
  const moderateLoadDay = overallLevel === 'active' || au48h >= 350;

  let recommendedMinHours = Math.max(7.0, baselineSleep);
  let recommendedMaxHours = Math.max(recommendedMinHours + 0.5, Math.min(9.5, baselineSleep + 0.5));
  if (highLoadDay) {
    recommendedMinHours = Math.min(9.0, Math.max(8.0, roundHalf(baselineSleep + 0.5)));
    recommendedMaxHours = Math.min(9.5, roundHalf(recommendedMinHours + 1.0));
  } else if (moderateLoadDay) {
    recommendedMinHours = Math.min(8.5, Math.max(7.5, roundHalf(baselineSleep)));
    recommendedMaxHours = Math.min(9.0, roundHalf(recommendedMinHours + 0.5));
  }
  const recommendedLabel = `${String(recommendedMinHours).replace('.', ',')}–${String(recommendedMaxHours).replace('.', ',')} h`;

  let sleepStatusLabel = 'Dnes nezadáno';
  let sleepDetail = `Tvá nastavená běžná délka spánku je ${formatH(baselineSleep)}. Pro dnešní úroveň zátěže cíluj ${recommendedLabel}.`;
  if (sleepStatus === 'severe_deficit') {
    const deltaText =
      deltaFromBaseline !== null && deltaFromBaseline < 0
        ? ` (${String(deltaFromBaseline).replace('.', ',')} h vs. norma ${formatH(baselineSleep)})`
        : '';
    sleepStatusLabel = `Výrazný deficit${deltaText}`;
    sleepDetail = `Spánek ${formatH(sleepRefHours!)}${deltaText} výrazně zaostává za tvou normou i doporučením (${recommendedLabel}). Studie potvrzují pokles síly a zpomalenou regeneraci – dnes uber intenzitu a spánek prodluž.`;
  } else if (sleepStatus === 'mild_deficit') {
    const deltaText =
      deltaFromBaseline !== null && deltaFromBaseline < 0
        ? ` (${String(deltaFromBaseline).replace('.', ',')} h vs. norma ${formatH(baselineSleep)})`
        : '';
    sleepStatusLabel = `Pod normou${deltaText}`;
    sleepDetail = `Spánek ${formatH(sleepRefHours!)}${deltaText} je mírně pod optimem. Pro plnou obnovu po zátěži dnes cíluj ${recommendedLabel}.`;
  } else if (sleepStatus === 'optimal') {
    const deltaText =
      deltaFromBaseline !== null && deltaFromBaseline >= 0.5
        ? ` (+${String(deltaFromBaseline).replace('.', ',')} h vs. norma)`
        : '';
    sleepStatusLabel = `Dostatečný${deltaText}`;
    sleepDetail = `Spánek ${formatH(sleepRefHours!)} odpovídá tvé normě (${formatH(baselineSleep)}). ${highLoadDay ? `Po vysoké zátěži ale dnes dopřej ${recommendedLabel}.` : `Cíl pro regeneraci: ${recommendedLabel}.`}`;
  } else if (baselineSleep < 7.0) {
    sleepDetail = `Tvá nastavená norma je ${formatH(baselineSleep)}, ale pro sportovní regeneraci a šlachy studie doporučují alespoň ${recommendedLabel}.`;
  }

  const sleepAssessment: RecoverySummary['sleepAssessment'] = {
    baselineHours: baselineSleep,
    recommendedMinHours,
    recommendedMaxHours,
    recommendedLabel,
    latestHours: latestSleep,
    avg7dHours: avgSleep7d,
    deltaFromBaseline,
    status: sleepStatus,
    statusLabel: sleepStatusLabel,
    detail: sleepDetail,
  };

  // Explicit recovery pause recommendation (hours until full readiness)
  const latestWorkout = workouts48h[0] ?? null;
  const hoursSinceLatestWorkout = latestWorkout
    ? Math.max(0, Math.round((nowMs - latestWorkout.timestamp) / (3600 * 1000)))
    : null;
  const maxMuscle48h = Math.max(...Object.values(muscleStats).map((m) => m.weightedVolume48h), 0);
  const maxAnyTendon48h = Math.max(maxUpperTendon48h, achillesLoad48h, kneesLoad48h);

  let targetPauseMaxHours = 0;
  let windowHoursLabel = 'Bez nutné pauzy';
  let pauseLabel = 'Připraveno k zátěži';
  let pauseDetail = 'Zátěž za posledních 48 h je nízká – není nutná pauza, stačí běžné rozcvičení.';

  if (anyPain) {
    targetPauseMaxHours = 72;
    windowHoursLabel = '48–72 h+';
    pauseLabel = 'Šetřit bolavou oblast';
    pauseDetail =
      'Do odeznění bolesti v ranním check-inu nezatěžuj postiženou oblast (orientačně min. 48–72 h lokálního klidu).';
  } else if (maxAnyTendon48h >= 70 || overallLevel === 'conservative') {
    targetPauseMaxHours = 60;
    windowHoursLabel = '48–72 h';
    pauseLabel = maxUpperTendon48h >= 70 ? 'Pauza pro šlachy a úchop' : 'Plný den regenerace';
    pauseDetail =
      'Šlachy a poutka potřebují po nakumulované zátěži 48–72 h na obnovu kolagenu (Magnusson & Kjaer, 2019). Lehký pohyb mimo přetížené partie je možný po 24 h.';
  } else if (
    overallLevel === 'caution' ||
    maxAnyTendon48h >= 40 ||
    maxMuscle48h >= 7.5 ||
    anySensitive
  ) {
    targetPauseMaxHours = 48;
    windowHoursLabel = '36–48 h';
    pauseLabel = 'Pauza zatížených partií';
    pauseDetail =
      'Mezi těžkými jednotkami stejné partie/šlach nech 36–48 h. Mezitím lze trénovat nezatížené svalové skupiny (např. nohy nebo mobilitu).';
  } else if (overallLevel === 'active' || maxAnyTendon48h >= 15 || maxMuscle48h >= 3.5) {
    targetPauseMaxHours = 30;
    windowHoursLabel = '24–36 h';
    pauseLabel = 'Krátká obnova před maximem';
    pauseDetail =
      'Pro lehkou či technickou jednotku není překážka; na další maximální silový/lezecký výkon stejné partie nech odstup 24–36 h.';
  }

  const remainingHours =
    targetPauseMaxHours > 0 && hoursSinceLatestWorkout !== null
      ? Math.max(0, targetPauseMaxHours - hoursSinceLatestWorkout)
      : null;

  if (remainingHours !== null && targetPauseMaxHours > 0 && hoursSinceLatestWorkout !== null) {
    if (remainingHours === 0) {
      pauseDetail = `${pauseDetail} (Od posledního zatížení už uplynulo ${hoursSinceLatestWorkout} h.)`;
    } else if (hoursSinceLatestWorkout >= 12) {
      pauseDetail = `${pauseDetail} (Od posledního tréninku uplynulo ${hoursSinceLatestWorkout} h, zbývá cca ${remainingHours} h.)`;
    }
  }

  const pauseRecommendation: RecoverySummary['pauseRecommendation'] = {
    windowHoursLabel,
    label: pauseLabel,
    detail: pauseDetail,
    remainingHours,
  };

  if (gripLevel !== 'low' && !anyPain) {
    recommendations.push('Zohledni nedávnou zátěž úchopu – omez těžké tahové cviky nebo malé lišty.');
  }
  if (legsLevel !== 'low' && !anyPain) {
    recommendations.push('Šetři nohy a odrazy (badmintonové výpady / skoky), dokud neodezní ztuhlost.');
  }
  if (sleepStatus === 'severe_deficit' || sleepStatus === 'mild_deficit') {
    recommendations.push(sleepDetail);
  } else {
    recommendations.push(
      `Spánek pro regeneraci: cíluj ${recommendedLabel} (tvoje norma v nastavení: ${formatH(baselineSleep)}).`
    );
  }
  if (targetPauseMaxHours > 0) {
    recommendations.push(`Doporučená pauza: ${windowHoursLabel} (${pauseLabel.toLowerCase()}).`);
  }
  if (!todayCheckIn) {
    recommendations.push(
      'Dnešní ranní check-in zatím chybí – aplikace nepředpokládá automaticky stav bez obtíží.'
    );
  }
  if (recommendations.length === 0) {
    recommendations.push('Vhodný den pro cílený trénink s plynulou kontrolou techniky.');
  }

  const stretching = computeStretchingRecommendation(workouts48h[0] ?? null, jointStats, nowMs);

  return {
    overallLevel,
    headline,
    summaryText,
    recommendations,
    hasTodayCheckIn: Boolean(todayCheckIn),
    latestCheckIn,
    hoursSinceLastClimbing,
    lastClimbingWasHeavy,
    weeklyAuTrend,
    stretching,
    pauseRecommendation,
    sleepAssessment,
    gripAndForearms: { level: gripLevel, label: gripLabel, detail: gripDetail },
    legsAndRebounds: { level: legsLevel, label: legsLabel, detail: legsDetail },
    neuromuscularAndSystemic: {
      level: sysLevel,
      label: sysLabel,
      detail: sysDetail,
      avgSleep7d,
      latestSleep,
      latestFatigue,
    },
    dimensions: {
      muscular: `Týdenní objem je rozložen přes ${workouts7d.length} jednotek (${Object.values(muscleStats).filter((m) => m.volumeZone === 'high').length} partií ve vysokém objemu).`,
      neuromuscular: `Zátěž za 48 h činí ${au48h} AU. ${sysLabel}.`,
      tendons: `Prsty 48h index: ${jointStats.fingers.recentLoad48h}/100 · Lokty: ${jointStats.elbows.recentLoad48h}/100 · Achilovky: ${jointStats.achilles.recentLoad48h}/100 (adaptace šlach je pomalejší než svalů).`,
      joints: todayCheckIn
        ? todayCheckIn.status === 'ok'
          ? 'Dnešní ranní check-in: klouby bez hlášených obtíží.'
          : `Dnešní ranní check-in hlásí: ${todayCheckIn.affectedAreas.map((a) => SYMPTOM_AREA_LABELS[a.area]).join(', ')}.`
        : 'Dnešní ranní check-in zatím nevyplněn (stav kloubů nelze považovat za automaticky OK).',
      subjective:
        latestFatigue !== null || latestSleep !== null
          ? `Poslední ranní únava: ${latestFatigue ?? '—'}/5 · Spánek: ${latestSleep ?? '—'} h (norma ${baselineSleep} h).`
          : `Zatím bez záznamu ranní únavy a spánku (norma v nastavení: ${baselineSleep} h).`,
    },
  };
}

export function computeStretchingRecommendation(
  latestWorkout48h: WorkoutEntry | null,
  jointStats: Record<JointTendonId, JointTendonStats>,
  nowMs: number = Date.now()
): StretchingRecommendation | null {
  if (!latestWorkout48h) return null;

  const hoursAgo = Math.max(0, Math.round((nowMs - latestWorkout48h.timestamp) / (3600 * 1000)));
  const sport = latestWorkout48h.sport;
  const sportLabel = getSportLabel(sport);

  const fingersAlert =
    jointStats.fingers.checkInStatus === 'pain' || jointStats.fingers.checkInStatus === 'sensitive';
  const elbowsAlert =
    jointStats.elbows.checkInStatus === 'pain' || jointStats.elbows.checkInStatus === 'sensitive';
  const achillesAlert =
    jointStats.achilles.checkInStatus === 'pain' || jointStats.achilles.checkInStatus === 'sensitive';
  const kneesAlert =
    jointStats.knees.checkInStatus === 'pain' || jointStats.knees.checkInStatus === 'sensitive';
  const shouldersAlert =
    jointStats.shoulders.checkInStatus === 'pain' || jointStats.shoulders.checkInStatus === 'sensitive';

  let suitable = true;
  let headline = `Vhodný strečink po aktivitě (${sportLabel})`;
  let safetyNote: string | undefined;
  let tips: StretchingTip[] = [];

  if (sport === 'climbing') {
    tips = [
      {
        target: 'Prsní svaly a přední ramena',
        exercise: 'Otevření hrudníku u rámu dveří (kompenzace uzavřeného postoje)',
        dosage: '2 × 30 s na stranu',
      },
      {
        target: 'Široký sval zádový a hrudní páteř',
        exercise: 'Protažení v kleku s rukou vpřed na podložce',
        dosage: '2 × 30 s',
      },
      {
        target: 'Předloktí a zápěstí',
        exercise: 'Jemné protažení flexorů (dlaň k zemi/stropu bez tahu do bolesti)',
        dosage: '2 × 20 s lehce',
      },
    ];
    if (fingersAlert || elbowsAlert) {
      safetyNote =
        'U citlivých prstů nebo loktů netlač do silného tahu šlach – předloktí protáhni jen velmi jemně nebo vynech.';
    }
  } else if (sport === 'badminton') {
    tips = [
      {
        target: 'Hýždě a zevní rotátory kyčlí',
        exercise: 'Protažení v sedu / pozice 90–90 po výpadech na síť',
        dosage: '2 × 30 s na nohu',
      },
      {
        target: 'Flexory kyčlí a kvadricepsy',
        exercise: 'Výpadový streč v kleku s podsazením pánve',
        dosage: '2 × 30 s na nohu',
      },
      {
        target: 'Rameno švihové paže',
        exercise: 'Jemné protažení zadního ramene křížem přes hrudník',
        dosage: '2 × 25 s',
      },
    ];
    if (achillesAlert) {
      safetyNote =
        'Achilovka je citlivá – vynech hluboký strečink lýtek přes hranu schodu, aby nedocházelo ke kompresi úponu.';
    } else if (shouldersAlert) {
      safetyNote = 'Rameno protahuj jen do lehkého tahu bez ostrého píchání.';
    }
  } else if (sport === 'cycling') {
    tips = [
      {
        target: 'Flexory kyčlí (iliopsoas) a kvadricepsy',
        exercise: 'Výpad v kleku na koleni s podsazenou pánví (proti skrčení na kole)',
        dosage: '2 × 35 s na nohu',
      },
      {
        target: 'Hrudní páteř a krční oblast',
        exercise: 'Rotace hrudníku v leže na boku („otevřená kniha“)',
        dosage: '6× pomalu na stranu',
      },
      {
        target: 'Hamstringy a lýtka',
        exercise: 'Jemný předklon s rovnými zády k vytažené špičce',
        dosage: '2 × 30 s na nohu',
      },
    ];
    if (kneesAlert) {
      safetyNote = 'Při citlivém koleni nepřetahuj patu silou až k hýždi.';
    }
  } else {
    // home strength training
    if (latestWorkout48h.durationMin < 15 && latestWorkout48h.rpe <= 4) {
      suitable = false;
      headline = 'Po lehké jednotce není nutný cílený strečink';
    } else {
      tips = [
        {
          target: 'Hrudník a přední ramena',
          exercise: 'Otevření hrudníku u rámu dveří (zejména po klicích)',
          dosage: '2 × 30 s',
        },
        {
          target: 'Kyčle a hýždě (po dřepech / RDL)',
          exercise: 'Výpadový streč v kleku + protažení hýždí 90/90',
          dosage: '2 × 30 s na nohu',
        },
        {
          target: 'Záda a dechové uvolnění',
          exercise: 'Dětská pozice s vytažením paží a klidným výdechem',
          dosage: '60 s',
        },
      ];
      if (kneesAlert || fingersAlert || shouldersAlert) {
        safetyNote =
          'Citlivou nebo bolestivou oblast jen lehce rozhýbej v bezbolestném rozsahu, netlač přes bolest.';
      }
    }
  }

  return {
    sport,
    sportLabel,
    hoursAgo,
    suitable,
    headline,
    safetyNote,
    tips,
  };
}

export interface LongitudinalTimelineEvent {
  date: string;
  workouts: WorkoutEntry[];
  checkIn?: MorningCheckIn;
  supplements?: Record<SupplementKey, boolean>;
}

export function buildLongitudinalTimeline(
  state: AppDataState,
  days: number = 30
): LongitudinalTimelineEvent[] {
  const cutoffMs = Date.now() - days * 24 * 3600 * 1000;
  const byDate: Record<string, LongitudinalTimelineEvent> = {};

  const ensureDate = (d: string) => {
    if (!byDate[d]) {
      byDate[d] = { date: d, workouts: [] };
    }
    return byDate[d];
  };

  for (const w of state.workouts) {
    if (w.timestamp >= cutoffMs) {
      ensureDate(w.date).workouts.push(w);
    }
  }
  for (const ci of state.checkIns) {
    if (ci.timestamp >= cutoffMs) {
      ensureDate(ci.date).checkIn = ci;
    }
  }
  for (const [dateStr, sup] of Object.entries(state.supplements)) {
    const ms = new Date(`${dateStr}T12:00:00`).getTime();
    if (ms >= cutoffMs) {
      ensureDate(dateStr).supplements = sup;
    }
  }

  return Object.values(byDate).sort((a, b) => b.date.localeCompare(a.date));
}

export interface PatternObservation {
  area: BodyPartSymptomArea;
  areaLabel: string;
  occurrences30d: number;
  precedingSports: string[];
  summary: string;
}

export function analyzeSymptomObservations(
  state: AppDataState
): PatternObservation[] {
  const cutoff30d = Date.now() - 30 * 24 * 3600 * 1000;
  const checkIns30d = state.checkIns
    .filter((c) => c.timestamp >= cutoff30d && c.affectedAreas.length > 0)
    .sort((a, b) => b.timestamp - a.timestamp);

  const grouped: Record<string, { count: number; sports: Set<string> }> = {};

  for (const ci of checkIns30d) {
    const windowStart = ci.timestamp - 36 * 3600 * 1000;
    const priorWorkouts = state.workouts.filter(
      (w) => w.timestamp >= windowStart && w.timestamp <= ci.timestamp
    );

    for (const a of ci.affectedAreas) {
      if (!grouped[a.area]) {
        grouped[a.area] = { count: 0, sports: new Set() };
      }
      grouped[a.area].count += 1;
      for (const pw of priorWorkouts) {
        grouped[a.area].sports.add(`${getSportLabel(pw.sport)} (RPE ${pw.rpe})`);
      }
    }
  }

  return (Object.entries(grouped) as [BodyPartSymptomArea, { count: number; sports: Set<string> }][]).map(
    ([area, info]) => {
      const sportsArr = Array.from(info.sports);
      return {
        area,
        areaLabel: SYMPTOM_AREA_LABELS[area],
        occurrences30d: info.count,
        precedingSports: sportsArr,
        summary:
          sportsArr.length > 0
            ? `Za posledních 30 dní hlášeno ${info.count}×; v předcházejících 36 h se vyskytlo: ${sportsArr.join(', ')}. (Pozor: časová souvislost neznamená prokázanou příčinu.)`
            : `Za posledních 30 dní hlášeno ${info.count}× bez zaznamenaného tréninku těsně předtím.`,
      };
    }
  );
}

export function generateAiExportSummary(state: AppDataState, periodDays: number): string {
  const now = Date.now();
  const workouts = getRollingWorkouts(state.workouts, periodDays, now);
  const muscleStats = computeAllMuscleStats(state, periodDays, now);
  const jointStats = computeAllJointStats(state, now);
  const recovery = computeRecoverySummary(state, now);
  const totalMin = workouts.reduce((a, w) => a + w.durationMin, 0);
  const totalAu = workouts.reduce((a, w) => a + w.au, 0);
  const avgRpe =
    workouts.length > 0
      ? (workouts.reduce((a, w) => a + w.rpe, 0) / workouts.length).toFixed(1)
      : '0';

  const recentCheckIns = [...state.checkIns]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 10);

  const supDays = Object.entries(state.supplements)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 7);

  const formatWorkoutDetail = (w: WorkoutEntry) => {
    const extras: string[] = [];
    if (w.climbingDetails) {
      extras.push(
        `styl: ${w.climbingDetails.style}, profil: ${w.climbingDetails.wallAngle}${w.climbingDetails.gripType ? `, úchop: ${getClimbingGripLabel(w.climbingDetails.gripType)}` : ''}, obtížnost: ${w.climbingDetails.grade}, cest: ${w.climbingDetails.routeCount}`
      );
    }
    if (w.badmintonDetails) {
      extras.push(`${w.badmintonDetails.matchType}, sety: ${w.badmintonDetails.setsCount}`);
    }
    if (w.cyclingDetails) {
      extras.push(
        `${w.cyclingDetails.distanceKm} km, terén: ${w.cyclingDetails.terrain}, intenzita: ${w.cyclingDetails.intensity}`
      );
    }
    if (w.homeExercises && w.homeExercises.length > 0) {
      const done = w.homeExercises
        .map((ex) => {
          const c = ex.sets.filter((s) => s.completed);
          if (c.length === 0) return null;
          const sup = ex.supportLevel ? ` [${getSupportLevelLabel(ex.supportLevel)}]` : '';
          return `${ex.name}${sup}: ${c.length} série`;
        })
        .filter(Boolean);
      if (done.length > 0) extras.push(done.join('; '));
    }
    return `- ${w.date} | ${getSportLabel(w.sport)} | ${w.durationMin} min | RPE ${w.rpe} | ${w.au} AU | pocit: ${getFeelingLabel(w.feeling)}${extras.length ? ` | detail: ${extras.join(' · ')}` : ''}${w.note ? ` | pozn.: ${w.note}` : ''}`;
  };

  const lines: string[] = [
    `# Přehled KineLoad (období: posledních ${periodDays} dní)`,
    `Datum exportu: ${getTodayDateStr()}`,
    `Tělesná hmotnost: ${state.settings.bodyWeightKg} kg`,
    '',
    '## Souhrn období',
    `- Počet jednotek: ${workouts.length}`,
    `- Celkový čas: ${(totalMin / 60).toFixed(1)} h (${totalMin} min)`,
    `- Kumulovaná zátěž (sRPE AU): ${totalAu} AU`,
    `- Průměrné RPE: ${avgRpe}`,
    '',
    '## Orientační regenerační kontext',
    `- Doporučení: ${recovery.headline}`,
    `- Doporučená pauza: ${recovery.pauseRecommendation.windowHoursLabel} (${recovery.pauseRecommendation.label})`,
    `- Dnešní ranní check-in vyplněn: ${recovery.hasTodayCheckIn ? 'Ano' : 'Ne'}`,
    `- Úchop a předloktí: ${recovery.gripAndForearms.label} (${recovery.gripAndForearms.detail})`,
    `- Nohy a odrazy: ${recovery.legsAndRebounds.label} (${recovery.legsAndRebounds.detail})`,
    `- Celková únava: ${recovery.neuromuscularAndSystemic.label}`,
    `- Spánek: norma ${recovery.sleepAssessment.baselineHours} h, cíl pro regeneraci ${recovery.sleepAssessment.recommendedLabel}, stav: ${recovery.sleepAssessment.statusLabel} (průměr 7d: ${recovery.neuromuscularAndSystemic.avgSleep7d ?? 'neuveden'} h)`,
    '',
    '## Svalový objem (7 dní / 48 hodin)',
    ...Object.values(muscleStats)
      .filter((m) => m.weightedVolume7d > 0 || m.weightedVolumePeriod > 0)
      .sort((a, b) => b.weightedVolume7d - a.weightedVolume7d)
      .map(
        (m) =>
          `- ${m.name}: 7d=${m.weightedVolume7d} v.s. (přímé: ${m.directSets7d}, nepřímé: ${m.indirectSets7d}), 48h=${m.weightedVolume48h} v.s., období(${periodDays}d)=${m.weightedVolumePeriod} v.s.`
      ),
    '',
    '## Klouby, šlachy a prsty',
    ...Object.values(jointStats).map(
      (j) =>
        `- ${j.name}: ranní stav = ${j.checkInStatus}, 48h zátěžový index = ${j.recentLoad48h}/100, dny v řadě = ${j.consecutiveDaysReported}`
    ),
    '',
    '## Poslední ranní check-iny (spánek, únava, citlivost/bolest)',
    ...(recentCheckIns.length > 0
      ? recentCheckIns.map((c) => {
          const areas =
            c.affectedAreas.length > 0
              ? c.affectedAreas
                  .map(
                    (a) =>
                      `${SYMPTOM_AREA_LABELS[a.area]} (${a.severity === 'pain' ? 'bolí' : 'citlivé'})`
                  )
                  .join(', ')
              : 'bez obtíží';
          return `- ${c.date} | stav: ${c.status} (${areas}) | únava: ${c.fatigue}/5 | spánek: ${c.sleepHours} h${c.note ? ` | pozn.: ${c.note}` : ''}`;
        })
      : ['- Zatím žádné ranní check-iny']),
    '',
    '## Poslední tréninky',
    ...(workouts.length > 0 ? workouts.slice(0, 20).map(formatWorkoutDetail) : ['- Žádné tréninky']),
    '',
    '## Suplementace (posledních 7 zapsaných dnů)',
    ...(supDays.length > 0
      ? supDays.map(
          ([d, s]) =>
            `- ${d}: Kreatin=${s.creatine ? 'ano' : 'ne'}, D3=${s.vitaminD3 ? 'ano' : 'ne'}, Hořčík=${s.magnesium ? 'ano' : 'ne'}, Omega-3=${s.omega3 ? 'ano' : 'ne'}`
        )
      : ['- Bez záznamů suplementace']),
  ];

  return lines.join('\n');
}

export function generateCompactAiPrompt(state: AppDataState, question?: string): string {
  const now = Date.now();
  const workouts7d = getRollingWorkouts(state.workouts, 7, now);
  const muscleStats = computeAllMuscleStats(state, 7, now);
  const jointStats = computeAllJointStats(state, now);
  const recovery = computeRecoverySummary(state, now);

  const totalMin7d = workouts7d.reduce((a, w) => a + w.durationMin, 0);
  const totalAu7d = workouts7d.reduce((a, w) => a + w.au, 0);
  const avgRpe7d =
    workouts7d.length > 0
      ? (workouts7d.reduce((a, w) => a + w.rpe, 0) / workouts7d.length).toFixed(1)
      : '—';

  const topMuscles = Object.values(muscleStats)
    .filter((m) => m.weightedVolume7d > 0)
    .sort((a, b) => b.weightedVolume7d - a.weightedVolume7d)
    .slice(0, 6)
    .map((m) => `${m.name}: ${m.weightedVolume7d} (48h:${m.weightedVolume48h})`)
    .join(', ');

  const jointsSummary = Object.values(jointStats)
    .filter((j) => j.recentLoad48h > 0 || j.checkInStatus !== 'unknown')
    .map((j) => `${j.name}:${j.checkInStatus}/${j.recentLoad48h}`)
    .join(', ');

  const recentWorkouts = [...state.workouts]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 5)
    .map((w) => `${w.date} ${getSportLabel(w.sport)} ${w.durationMin}m RPE${w.rpe}`)
    .join('; ');

  const q = question?.trim();
  const ask = q
    ? `Dotaz: ${q}`
    : 'Prosím zhodnoť mou aktuální zátěž, únavu/šlachy a navrhni dnešní trénink.';

  const lines = [
    ask,
    '',
    `Kontext (KineLoad, ${getTodayDateStr(now)}):`,
    `- Připravenost: ${recovery.headline} · Doporučená pauza: ${recovery.pauseRecommendation.windowHoursLabel}`,
    `- Úchop: ${recovery.gripAndForearms.label} | Nohy: ${recovery.legsAndRebounds.label} | Únava: ${recovery.neuromuscularAndSystemic.label}`,
    `- Spánek: ${recovery.sleepAssessment.statusLabel} (norma ${recovery.sleepAssessment.baselineHours} h, cíl ${recovery.sleepAssessment.recommendedLabel}) | Check-in dnes: ${recovery.hasTodayCheckIn ? 'ano' : 'ne'}`,
    `- Posledních 7 dní: ${workouts7d.length} tréninků, ${(totalMin7d / 60).toFixed(1)} h, ${totalAu7d} AU, RPE ${avgRpe7d}`,
    topMuscles ? `- Nejzatíženější svaly (7d): ${topMuscles}` : '',
    jointsSummary ? `- Klouby/šlachy (stav/48h): ${jointsSummary}` : '',
    recentWorkouts ? `- Poslední tréninky: ${recentWorkouts}` : '- Zatím žádné tréninky',
  ].filter(Boolean);

  return lines.join('\n').slice(0, 1450);
}

export interface LoadAppStateResult {
  state: AppDataState;
  recoveredFromCorruption: boolean;
}

export function loadAppStateWithMeta(): LoadAppStateResult {
  if (typeof window === 'undefined') {
    return { state: createInitialEmptyState(), recoveredFromCorruption: false };
  }

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { state: sanitizeAndMigrateState(parsed), recoveredFromCorruption: false };
    }
    // Check legacy keys for safe migration
    for (const key of LEGACY_KEYS) {
      const legacyRaw = window.localStorage.getItem(key);
      if (legacyRaw) {
        const parsed = JSON.parse(legacyRaw);
        const migrated = sanitizeAndMigrateState(parsed);
        saveAppState(migrated);
        return { state: migrated, recoveredFromCorruption: false };
      }
    }
  } catch {
    // Preserve raw corrupted string in a backup key instead of silently destroying it
    if (raw) {
      try {
        window.localStorage.setItem(CORRUPTED_BACKUP_KEY, raw);
      } catch {
        // Ignore secondary quota errors
      }
      return { state: createInitialEmptyState(), recoveredFromCorruption: true };
    }
  }
  return { state: createInitialEmptyState(), recoveredFromCorruption: false };
}

export function loadAppState(): AppDataState {
  return loadAppStateWithMeta().state;
}

export function saveAppState(state: AppDataState): { ok: boolean; error?: string } {
  if (typeof window === 'undefined') return { ok: true };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.code === 22);
    return {
      ok: false,
      error: isQuota
        ? 'Úložiště prohlížeče je plné – změny se nepodařilo uložit. Stáhni si zálohu JSON v Nastavení.'
        : 'Nepodařilo se uložit data do úložiště prohlížeče (např. omezený anonymní režim).',
    };
  }
}

export interface WorkoutDraftData {
  savedAt: number;
  sport: SportType;
  date: string;
  durationMin: number;
  rpe: number;
  feeling: FeelingState;
  note: string;
  climbingDetails: NonNullable<WorkoutEntry['climbingDetails']>;
  badmintonDetails: NonNullable<WorkoutEntry['badmintonDetails']>;
  cyclingDetails: NonNullable<WorkoutEntry['cyclingDetails']>;
  homeExercises: HomeExerciseLog[];
  timerEndAtMs: number | null;
  timerPausedSec: number;
}

export function loadWorkoutDraft(): WorkoutDraftData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(WORKOUT_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WorkoutDraftData>;
    if (!parsed || typeof parsed !== 'object' || !parsed.sport) return null;
    // Discard drafts older than 24 hours
    if (typeof parsed.savedAt === 'number' && Date.now() - parsed.savedAt > 24 * 3600 * 1000) {
      window.localStorage.removeItem(WORKOUT_DRAFT_KEY);
      return null;
    }
    return parsed as WorkoutDraftData;
  } catch {
    return null;
  }
}

export function saveWorkoutDraft(draft: WorkoutDraftData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WORKOUT_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Draft persistence is best-effort
  }
}

export function clearWorkoutDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(WORKOUT_DRAFT_KEY);
  } catch {
    // Ignore
  }
}

const VALID_SPORTS = new Set<SportType>(['home', 'climbing', 'badminton', 'cycling']);
const VALID_FEELINGS = new Set<FeelingState>(['fresh', 'normal', 'exhausted']);
const VALID_PATTERNS = new Set<MovementPattern>(['push', 'pull', 'legs', 'core', 'hang', 'grip']);
const VALID_SUPPORT_LEVELS = new Set<SupportLevel>(['assisted', 'light_support', 'unassisted']);
const VALID_MORNING_STATUS = new Set<MorningStatus>(['ok', 'sensitive', 'pain']);
const VALID_SYMPTOM_AREAS = new Set<BodyPartSymptomArea>([
  'fingers',
  'wrists',
  'elbows',
  'shoulders',
  'knees',
  'achilles',
  'forearms_tendon',
  'muscles_other',
]);

function sanitizeExerciseSet(rawSet: unknown, idx: number): ExerciseSet | null {
  if (!rawSet || typeof rawSet !== 'object') return null;
  const s = rawSet as Partial<ExerciseSet>;
  const rawRir = Number(s.rir);
  const rir: RirValue =
    rawRir === 0 || rawRir === 1 || rawRir === 2 || rawRir === 3 ? rawRir : 2;
  return {
    id: typeof s.id === 'string' && s.id ? s.id : `set-imp-${idx}-${Math.random().toString(36).slice(2, 5)}`,
    reps: Math.max(1, Math.min(200, Math.round(Number(s.reps) || 8))),
    addedWeightKg: Math.max(0, Math.min(300, Number(Number(s.addedWeightKg || 0).toFixed(1)))),
    rir,
    completed: Boolean(s.completed),
    ...(typeof s.completedAt === 'number' && Number.isFinite(s.completedAt)
      ? { completedAt: s.completedAt }
      : {}),
  };
}

function sanitizeHomeExercises(rawExercises: unknown): HomeExerciseLog[] | undefined {
  if (!Array.isArray(rawExercises)) return undefined;
  const clean: HomeExerciseLog[] = [];
  for (let i = 0; i < rawExercises.length; i++) {
    const item = rawExercises[i];
    if (!item || typeof item !== 'object') continue;
    const ex = item as Partial<HomeExerciseLog>;
    const pattern: MovementPattern =
      typeof ex.pattern === 'string' && VALID_PATTERNS.has(ex.pattern as MovementPattern)
        ? (ex.pattern as MovementPattern)
        : 'push';
    const sets = Array.isArray(ex.sets)
      ? ex.sets
          .map((s, sIdx) => sanitizeExerciseSet(s, sIdx))
          .filter((s): s is ExerciseSet => s !== null)
      : [];
    if (sets.length === 0) continue;
    clean.push({
      id: typeof ex.id === 'string' && ex.id ? ex.id : `ex-imp-${i}`,
      pattern,
      exerciseId: typeof ex.exerciseId === 'string' && ex.exerciseId ? ex.exerciseId : 'decline_couch_pushups',
      name: typeof ex.name === 'string' && ex.name ? ex.name : 'Cvik',
      ...(typeof ex.supportLevel === 'string' && VALID_SUPPORT_LEVELS.has(ex.supportLevel as SupportLevel)
        ? { supportLevel: ex.supportLevel as SupportLevel }
        : {}),
      sets,
    });
  }
  return clean;
}

export function sanitizeAndMigrateState(raw: unknown): AppDataState {
  const base = createInitialEmptyState();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<AppDataState>;

  const workouts: WorkoutEntry[] = Array.isArray(obj.workouts)
    ? obj.workouts
        .filter(
          (w): w is WorkoutEntry =>
            Boolean(w) &&
            typeof w === 'object' &&
            typeof (w as WorkoutEntry).sport === 'string' &&
            VALID_SPORTS.has((w as WorkoutEntry).sport)
        )
        .map((w) => {
          const duration = Number(w.durationMin) > 0 ? Math.min(600, Number(w.durationMin)) : 30;
          const rpe = Math.min(10, Math.max(1, Math.round(Number(w.rpe) || 5)));
          const date = typeof w.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(w.date)
            ? w.date
            : getTodayDateStr();
          const timestamp =
            typeof w.timestamp === 'number' && Number.isFinite(w.timestamp)
              ? w.timestamp
              : new Date(`${date}T17:00:00`).getTime();
          const feeling: FeelingState = VALID_FEELINGS.has(w.feeling) ? w.feeling : 'normal';
          const homeExercises = w.sport === 'home' ? sanitizeHomeExercises(w.homeExercises) : undefined;
          return {
            ...w,
            id: typeof w.id === 'string' && w.id ? w.id : `w-${Math.random().toString(36).slice(2, 9)}`,
            date,
            timestamp,
            durationMin: duration,
            rpe,
            au: Math.round(duration * rpe),
            feeling,
            note: typeof w.note === 'string' ? w.note : '',
            ...(homeExercises ? { homeExercises } : {}),
          };
        })
    : [];

  const checkIns: MorningCheckIn[] = Array.isArray(obj.checkIns)
    ? obj.checkIns
        .filter((c) => Boolean(c) && typeof c === 'object' && typeof (c as MorningCheckIn).date === 'string')
        .map((c, idx) => {
          const date = /^\d{4}-\d{2}-\d{2}$/.test(c.date) ? c.date : getTodayDateStr();
          const affectedAreas: AffectedAreaEntry[] = Array.isArray(c.affectedAreas)
            ? c.affectedAreas
                .filter(
                  (a): a is AffectedAreaEntry =>
                    Boolean(a) &&
                    typeof a === 'object' &&
                    VALID_SYMPTOM_AREAS.has(a.area) &&
                    (a.severity === 'sensitive' || a.severity === 'pain')
                )
                .map((a) => ({ area: a.area, severity: a.severity }))
            : [];
          const status: MorningStatus = VALID_MORNING_STATUS.has(c.status)
            ? c.status
            : affectedAreas.some((a) => a.severity === 'pain')
              ? 'pain'
              : affectedAreas.length > 0
                ? 'sensitive'
                : 'ok';
          const rawSleep = Number(c.sleepHours);
          const rawFatigue = Number(c.fatigue);
          return {
            id: typeof c.id === 'string' && c.id ? c.id : `ci-imp-${idx}`,
            date,
            timestamp:
              typeof c.timestamp === 'number' && Number.isFinite(c.timestamp)
                ? c.timestamp
                : new Date(`${date}T08:00:00`).getTime(),
            status,
            affectedAreas: status === 'ok' ? [] : affectedAreas,
            fatigue: Number.isFinite(rawFatigue) ? Math.min(5, Math.max(1, Math.round(rawFatigue))) : 2,
            sleepHours: Number.isFinite(rawSleep) ? Math.min(24, Math.max(0, Number(rawSleep.toFixed(1)))) : 7.5,
            ...(typeof c.note === 'string' && c.note.trim() ? { note: c.note.trim() } : {}),
          };
        })
    : [];

  const supplements: Record<string, DailySupplements> = {};
  if (obj.supplements && typeof obj.supplements === 'object' && !Array.isArray(obj.supplements)) {
    for (const [dateKey, val] of Object.entries(obj.supplements)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !val || typeof val !== 'object') continue;
      const entry = val as Partial<DailySupplements>;
      supplements[dateKey] = {
        creatine: Boolean(entry.creatine),
        vitaminD3: Boolean(entry.vitaminD3),
        magnesium: Boolean(entry.magnesium),
        omega3: Boolean(entry.omega3),
      };
    }
  }

  const rawSettings = (obj.settings && typeof obj.settings === 'object' ? obj.settings : {}) as Partial<AppSettings>;
  const settings: AppSettings = {
    ...DEFAULT_SETTINGS,
    ...rawSettings,
    bodyWeightKg:
      typeof rawSettings.bodyWeightKg === 'number' && Number.isFinite(rawSettings.bodyWeightKg)
        ? Math.max(30, Math.min(200, rawSettings.bodyWeightKg))
        : DEFAULT_SETTINGS.bodyWeightKg,
    defaultRestSec:
      typeof rawSettings.defaultRestSec === 'number' && Number.isFinite(rawSettings.defaultRestSec)
        ? Math.max(30, Math.min(600, rawSettings.defaultRestSec))
        : DEFAULT_SETTINGS.defaultRestSec,
    defaultSleepHours:
      typeof rawSettings.defaultSleepHours === 'number' && Number.isFinite(rawSettings.defaultSleepHours)
        ? Math.max(4, Math.min(12, rawSettings.defaultSleepHours))
        : DEFAULT_SETTINGS.defaultSleepHours,
    defaultMorningFatigue:
      typeof rawSettings.defaultMorningFatigue === 'number' && Number.isFinite(rawSettings.defaultMorningFatigue)
        ? Math.max(1, Math.min(5, Math.round(rawSettings.defaultMorningFatigue)))
        : DEFAULT_SETTINGS.defaultMorningFatigue,
    defaultSportDurations: {
      ...DEFAULT_SETTINGS.defaultSportDurations,
      ...(rawSettings.defaultSportDurations || {}),
    },
    defaultSportRpe: {
      ...DEFAULT_SETTINGS.defaultSportRpe,
      ...(rawSettings.defaultSportRpe || {}),
    },
    preferredVariants: {
      ...DEFAULT_SETTINGS.preferredVariants,
      ...(rawSettings.preferredVariants || {}),
    },
    customExerciseCoefficients: {
      ...(rawSettings.customExerciseCoefficients || {}),
    },
    customSportCoefficients: {
      ...DEFAULT_SETTINGS.customSportCoefficients,
      ...(rawSettings.customSportCoefficients || {}),
    },
    preferredAiProvider:
      rawSettings.preferredAiProvider === 'builtin_gemini' ||
      rawSettings.preferredAiProvider === 'gemini_web' ||
      rawSettings.preferredAiProvider === 'chatgpt' ||
      rawSettings.preferredAiProvider === 'claude' ||
      rawSettings.preferredAiProvider === 'perplexity' ||
      rawSettings.preferredAiProvider === 'copilot' ||
      rawSettings.preferredAiProvider === 'custom'
        ? rawSettings.preferredAiProvider
        : DEFAULT_SETTINGS.preferredAiProvider,
    aiConfigured: Boolean(rawSettings.aiConfigured),
    customAiName:
      typeof rawSettings.customAiName === 'string' && rawSettings.customAiName.trim().length > 0
        ? rawSettings.customAiName.trim().slice(0, 40)
        : DEFAULT_SETTINGS.customAiName,
    customAiUrl:
      typeof rawSettings.customAiUrl === 'string'
        ? rawSettings.customAiUrl.trim().slice(0, 300)
        : DEFAULT_SETTINGS.customAiUrl,
    enabledSports:
      Array.isArray(rawSettings.enabledSports) &&
      rawSettings.enabledSports.some(
        (s: unknown) => s === 'climbing' || s === 'badminton' || s === 'home' || s === 'cycling'
      )
        ? Array.from(
            new Set(
              rawSettings.enabledSports.filter(
                (s: unknown): s is SportType =>
                  s === 'climbing' || s === 'badminton' || s === 'home' || s === 'cycling'
              )
            )
          )
        : [...(DEFAULT_SETTINGS.enabledSports ?? ['climbing', 'badminton', 'home', 'cycling'])],
    showSupplements:
      typeof rawSettings.showSupplements === 'boolean'
        ? rawSettings.showSupplements
        : DEFAULT_SETTINGS.showSupplements,
    regularSupplements: Array.isArray(rawSettings.regularSupplements)
      ? Array.from(
          new Set(
            rawSettings.regularSupplements.filter(
              (k: unknown): k is SupplementKey =>
                k === 'creatine' || k === 'vitaminD3' || k === 'magnesium' || k === 'omega3'
            )
          )
        )
      : [...(DEFAULT_SETTINGS.regularSupplements ?? ['creatine', 'vitaminD3', 'magnesium', 'omega3'])],
    autoCheckRegularSupplements:
      typeof rawSettings.autoCheckRegularSupplements === 'boolean'
        ? rawSettings.autoCheckRegularSupplements
        : DEFAULT_SETTINGS.autoCheckRegularSupplements,
    onboardingCompleted:
      typeof rawSettings.onboardingCompleted === 'boolean'
        ? rawSettings.onboardingCompleted
        : DEFAULT_SETTINGS.onboardingCompleted,
    showMorningCheckIn:
      typeof rawSettings.showMorningCheckIn === 'boolean'
        ? rawSettings.showMorningCheckIn
        : DEFAULT_SETTINGS.showMorningCheckIn,
    showStretchingTips:
      typeof rawSettings.showStretchingTips === 'boolean'
        ? rawSettings.showStretchingTips
        : DEFAULT_SETTINGS.showStretchingTips,
    showOverviewWeeklyChart:
      typeof rawSettings.showOverviewWeeklyChart === 'boolean'
        ? rawSettings.showOverviewWeeklyChart
        : DEFAULT_SETTINGS.showOverviewWeeklyChart,
    simplifiedWorkoutEntry:
      typeof rawSettings.simplifiedWorkoutEntry === 'boolean'
        ? rawSettings.simplifiedWorkoutEntry
        : DEFAULT_SETTINGS.simplifiedWorkoutEntry,
    singleRowSetEntry:
      typeof rawSettings.singleRowSetEntry === 'boolean'
        ? rawSettings.singleRowSetEntry
        : DEFAULT_SETTINGS.singleRowSetEntry,
    showHandDetail:
      typeof rawSettings.showHandDetail === 'boolean'
        ? rawSettings.showHandDetail
        : DEFAULT_SETTINGS.showHandDetail,
    timerSound:
      rawSettings.timerSound === 'stopwatch' ||
      rawSettings.timerSound === 'gong' ||
      rawSettings.timerSound === 'signal' ||
      rawSettings.timerSound === 'chime'
        ? rawSettings.timerSound
        : DEFAULT_SETTINGS.timerSound,
    timerVibrateEnabled:
      typeof rawSettings.timerVibrateEnabled === 'boolean'
        ? rawSettings.timerVibrateEnabled
        : DEFAULT_SETTINGS.timerVibrateEnabled,
    themeMode:
      rawSettings.themeMode === 'light' || rawSettings.themeMode === 'dark'
        ? rawSettings.themeMode
        : DEFAULT_SETTINGS.themeMode,
    backgroundStyle:
      rawSettings.backgroundStyle === 'clean' || rawSettings.backgroundStyle === 'ambient'
        ? rawSettings.backgroundStyle
        : DEFAULT_SETTINGS.backgroundStyle,
    showExternalAiExports:
      typeof rawSettings.showExternalAiExports === 'boolean'
        ? rawSettings.showExternalAiExports
        : DEFAULT_SETTINGS.showExternalAiExports,
  };

  return {
    schemaVersion: 3,
    workouts,
    checkIns,
    supplements,
    settings,
  };
}

export interface DailyLoadBarItem {
  date: string;
  shortDay: string;
  au: number;
  minutes: number;
  dominantSport: SportType | null;
  sports: SportType[];
}

const CZ_DAYS = ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'];

export function getDailyLoadSeries(
  workouts: WorkoutEntry[],
  days: number = 7,
  nowMs: number = Date.now()
): DailyLoadBarItem[] {
  const result: DailyLoadBarItem[] = [];
  const now = new Date(nowMs);
  const byDate: Record<string, WorkoutEntry[]> = {};
  for (const w of workouts) {
    if (!byDate[w.date]) byDate[w.date] = [];
    byDate[w.date].push(w);
  }

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const dateStr = `${y}-${m}-${dd}`;
    const list = byDate[dateStr] || [];
    const au = list.reduce((acc, w) => acc + w.au, 0);
    const minutes = list.reduce((acc, w) => acc + w.durationMin, 0);
    let dominantSport: SportType | null = null;
    if (list.length > 0) {
      const top = [...list].sort((a, b) => b.au - a.au)[0];
      dominantSport = top.sport;
    }
    result.push({
      date: dateStr,
      shortDay: days <= 7 ? CZ_DAYS[d.getDay()] : `${Number(dd)}.${Number(m)}.`,
      au,
      minutes,
      dominantSport,
      sports: Array.from(new Set(list.map((w) => w.sport))),
    });
  }

  return result;
}

export interface WeeklyLoadSeriesPoint {
  weekStartDate: string;
  weekEndDate: string;
  label: string;
  au: number;
  minutes: number;
  workoutsCount: number;
  sports: SportType[];
}

export function getWeeklyLoadSeries(
  workouts: WorkoutEntry[],
  periodDays: number = 60,
  nowMs: number = Date.now()
): WeeklyLoadSeriesPoint[] {
  const weekCount = Math.max(4, Math.min(26, Math.round(periodDays / 7)));
  const today = new Date(nowMs);
  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const DAY_MS = 24 * 3600 * 1000;

  const fmtDate = (ms: number) => {
    const d = new Date(ms);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${dd}`;
  };

  const fmtShort = (ms: number) => {
    const d = new Date(ms);
    return `${d.getDate()}.${d.getMonth() + 1}.`;
  };

  const result: WeeklyLoadSeriesPoint[] = [];
  for (let w = weekCount - 1; w >= 0; w--) {
    const endMs = todayMidnight - w * 7 * DAY_MS;
    const startMs = endMs - 6 * DAY_MS;
    const startStr = fmtDate(startMs);
    const endStr = fmtDate(endMs);

    const inWeek = workouts.filter((item) => item.date >= startStr && item.date <= endStr);
    const au = inWeek.reduce((acc, item) => acc + item.au, 0);
    const minutes = inWeek.reduce((acc, item) => acc + item.durationMin, 0);

    result.push({
      weekStartDate: startStr,
      weekEndDate: endStr,
      label: w === 0 ? 'Teď' : fmtShort(endMs),
      au,
      minutes,
      workoutsCount: inWeek.length,
      sports: Array.from(new Set(inWeek.map((item) => item.sport))),
    });
  }

  return result;
}

export interface ExerciseProgressPoint {
  workoutId: string;
  date: string;
  timestamp: number;
  maxWeightKg: number;
  avgWeightKg: number;
  totalReps: number;
  bestSetReps: number;
  completedSets: number;
  avgRir: number;
  volumeKg: number;
  supportLevel?: SupportLevel;
}

export interface ExerciseProgressSeries {
  exerciseId: string;
  name: string;
  points: ExerciseProgressPoint[];
  hasWeight: boolean;
  hasSupportProgression: boolean;
  deltaWeightKg: number;
  deltaBestReps: number;
  deltaTotalReps: number;
  deltaVolumeKg: number;
  firstPoint: ExerciseProgressPoint | null;
  latestPoint: ExerciseProgressPoint | null;
}

export function computeHomeExerciseProgress(
  workouts: WorkoutEntry[],
  periodDays: number,
  nowMs: number = Date.now()
): ExerciseProgressSeries[] {
  const inPeriod = getRollingWorkouts(workouts, periodDays, nowMs)
    .filter((w) => w.sport === 'home' && w.homeExercises && w.homeExercises.length > 0)
    .sort((a, b) => a.timestamp - b.timestamp);

  const byExercise = new Map<
    string,
    { name: string; points: ExerciseProgressPoint[] }
  >();

  for (const w of inPeriod) {
    for (const ex of w.homeExercises || []) {
      const completed = ex.sets.filter((s) => s.completed);
      if (completed.length === 0) continue;

      const maxWeightKg = Math.max(...completed.map((s) => s.addedWeightKg));
      const avgWeightKg = Number(
        (
          completed.reduce((acc, s) => acc + s.addedWeightKg, 0) / completed.length
        ).toFixed(1)
      );
      const totalReps = completed.reduce((acc, s) => acc + s.reps, 0);
      const bestSetReps = Math.max(...completed.map((s) => s.reps));
      const avgRir = Number(
        (completed.reduce((acc, s) => acc + s.rir, 0) / completed.length).toFixed(1)
      );
      const volumeKg = Math.round(
        completed.reduce((acc, s) => acc + s.reps * s.addedWeightKg, 0)
      );

      if (!byExercise.has(ex.exerciseId)) {
        byExercise.set(ex.exerciseId, { name: ex.name, points: [] });
      }
      const bucket = byExercise.get(ex.exerciseId)!;
      bucket.name = ex.name;
      bucket.points.push({
        workoutId: w.id,
        date: w.date,
        timestamp: w.timestamp,
        maxWeightKg,
        avgWeightKg,
        totalReps,
        bestSetReps,
        completedSets: completed.length,
        avgRir,
        volumeKg,
        supportLevel: ex.supportLevel,
      });
    }
  }

  const series: ExerciseProgressSeries[] = [];
  for (const [exerciseId, info] of byExercise.entries()) {
    const { points, name } = info;
    const firstPoint = points[0] ?? null;
    const latestPoint = points[points.length - 1] ?? null;

    const deltaWeightKg =
      firstPoint && latestPoint
        ? Number((latestPoint.maxWeightKg - firstPoint.maxWeightKg).toFixed(1))
        : 0;
    const deltaBestReps =
      firstPoint && latestPoint ? latestPoint.bestSetReps - firstPoint.bestSetReps : 0;
    const deltaTotalReps =
      firstPoint && latestPoint ? latestPoint.totalReps - firstPoint.totalReps : 0;
    const deltaVolumeKg =
      firstPoint && latestPoint ? latestPoint.volumeKg - firstPoint.volumeKg : 0;

    series.push({
      exerciseId,
      name,
      points,
      hasWeight: points.some((p) => p.maxWeightKg > 0),
      hasSupportProgression: points.some((p) => Boolean(p.supportLevel)),
      deltaWeightKg,
      deltaBestReps,
      deltaTotalReps,
      deltaVolumeKg,
      firstPoint,
      latestPoint,
    });
  }

  return series.sort((a, b) => {
    if (b.points.length !== a.points.length) {
      return b.points.length - a.points.length;
    }
    return Number(b.hasWeight) - Number(a.hasWeight);
  });
}

export interface LatestHomeExerciseSnapshot {
  date: string;
  exerciseId: string;
  name: string;
  setsCount: number;
  maxWeightKg: number;
  typicalReps: number;
  supportLevel?: SupportLevel;
  sets: { reps: number; addedWeightKg: number; rir: 0 | 1 | 2 | 3 }[];
}

export function getLatestHomeExerciseSnapshot(
  workouts: WorkoutEntry[],
  exerciseId: string
): LatestHomeExerciseSnapshot | null {
  const sorted = [...workouts]
    .filter((w) => w.sport === 'home' && w.homeExercises && w.homeExercises.length > 0)
    .sort((a, b) => b.timestamp - a.timestamp);

  for (const w of sorted) {
    const match = w.homeExercises?.find((ex) => ex.exerciseId === exerciseId);
    if (!match) continue;
    const completed = match.sets.filter((s) => s.completed);
    const sourceSets = completed.length > 0 ? completed : match.sets;
    if (sourceSets.length === 0) continue;

    return {
      date: w.date,
      exerciseId: match.exerciseId,
      name: match.name,
      setsCount: sourceSets.length,
      maxWeightKg: Math.max(...sourceSets.map((s) => s.addedWeightKg)),
      typicalReps: sourceSets[0].reps,
      supportLevel: match.supportLevel,
      sets: sourceSets.map((s) => ({
        reps: s.reps,
        addedWeightKg: s.addedWeightKg,
        rir: s.rir,
      })),
    };
  }

  return null;
}

export function getLatestHomeWorkout(workouts: WorkoutEntry[]): WorkoutEntry | null {
  const sorted = [...workouts]
    .filter(
      (w) =>
        w.sport === 'home' &&
        w.homeExercises &&
        w.homeExercises.some((ex) => ex.sets.some((s) => s.completed))
    )
    .sort((a, b) => b.timestamp - a.timestamp);
  return sorted[0] ?? null;
}



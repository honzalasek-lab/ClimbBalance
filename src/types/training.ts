export type SportType = 'home' | 'climbing' | 'badminton' | 'cycling';

export type MuscleGroupId =
  | 'chest'
  | 'front_delts'
  | 'side_rear_delts'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'lats'
  | 'traps_upper_back'
  | 'lower_back'
  | 'core'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'calves';

export type JointTendonId =
  | 'fingers'
  | 'wrists'
  | 'elbows'
  | 'shoulders'
  | 'knees'
  | 'achilles';

export type BodyPartSymptomArea =
  | JointTendonId
  | 'forearms_tendon'
  | 'muscles_other';

export type FeelingState = 'fresh' | 'normal' | 'exhausted';
export type MorningStatus = 'ok' | 'sensitive' | 'pain';
export type RirValue = 0 | 1 | 2 | 3;
export type SupportLevel = 'assisted' | 'light_support' | 'unassisted';

export type MovementPattern = 'push' | 'pull' | 'legs' | 'core' | 'hang' | 'grip';

export type EvidenceTier = 'well_supported' | 'practical_model' | 'unverified_assumption';

export interface ExerciseSet {
  id: string;
  reps: number;
  addedWeightKg: number;
  rir: RirValue;
  completed: boolean;
  completedAt?: number;
}

export interface HomeExerciseLog {
  id: string;
  pattern: MovementPattern;
  exerciseId: string;
  name: string;
  supportLevel?: SupportLevel;
  sets: ExerciseSet[];
}

export type ClimbingGripType = 'crimps' | 'slopers' | 'jugs' | 'mixed';

export interface ClimbingDetails {
  style: 'boulder' | 'lead' | 'toprope' | 'hangboard';
  grade: string;
  routeCount: number;
  wallAngle: 'slab' | 'vertical' | 'overhang';
  intensity: 'tech' | 'endurance' | 'power';
  gripType?: ClimbingGripType;
}

export interface BadmintonDetails {
  matchType: 'singles' | 'doubles' | 'drills';
  setsCount: number;
}

export interface CyclingDetails {
  distanceKm: number;
  terrain: 'flat' | 'rolling' | 'hills';
  intensity: 'z2' | 'tempo' | 'intervals';
}

export interface WorkoutEntry {
  id: string;
  date: string; // YYYY-MM-DD
  timestamp: number; // ms epoch
  sport: SportType;
  durationMin: number;
  rpe: number; // 1-10
  feeling: FeelingState;
  note: string;
  au: number; // durationMin * rpe
  climbingDetails?: ClimbingDetails;
  badmintonDetails?: BadmintonDetails;
  cyclingDetails?: CyclingDetails;
  homeExercises?: HomeExerciseLog[];
}

export interface AffectedAreaEntry {
  area: BodyPartSymptomArea;
  severity: 'sensitive' | 'pain';
}

export interface MorningCheckIn {
  id: string;
  date: string; // YYYY-MM-DD
  timestamp: number;
  status: MorningStatus;
  affectedAreas: AffectedAreaEntry[];
  fatigue: number; // 1-5 (1 = nízká, 5 = vysoká)
  sleepHours: number;
  note?: string;
}

export type SupplementKey = 'creatine' | 'vitaminD3' | 'magnesium' | 'omega3';

export interface DailySupplements {
  creatine: boolean;
  vitaminD3: boolean;
  magnesium: boolean;
  omega3: boolean;
}

export interface ExerciseDefinition {
  id: string;
  pattern: MovementPattern;
  name: string;
  description: string;
  defaultReps: number;
  defaultSets: number;
  defaultAddedWeightKg: number;
  supportsAssistance?: boolean;
  defaultSupportLevel?: SupportLevel;
  muscleCoefficients: Partial<Record<MuscleGroupId, number>>;
  tendonStress: Partial<Record<JointTendonId, number>>;
  evidenceTier: EvidenceTier;
  evidenceNote: string;
}

export interface SportCoefficientProfile {
  id: SportType;
  name: string;
  description: string;
  baseSetsPer60Min: number;
  muscleCoefficients: Partial<Record<MuscleGroupId, number>>;
  tendonStress: Partial<Record<JointTendonId, number>>;
  evidenceTier: EvidenceTier;
}

export type AiProviderId =
  | 'builtin_gemini'
  | 'gemini_web'
  | 'chatgpt'
  | 'claude'
  | 'perplexity'
  | 'copilot'
  | 'custom';

export type ThemeMode = 'dark' | 'light';
export type BackgroundStyle = 'clean' | 'ambient';
export type RestTimerSound = 'stopwatch' | 'gong' | 'signal' | 'chime';

export interface AppSettings {
  bodyWeightKg: number;
  defaultRestSec: number;
  defaultSleepHours: number;
  defaultMorningFatigue: number;
  defaultSportDurations: Record<SportType, number>;
  defaultSportRpe: Record<SportType, number>;
  soundEnabled: boolean;
  timerSound?: RestTimerSound;
  timerVibrateEnabled?: boolean;
  hapticsEnabled: boolean;
  preferredVariants: Record<MovementPattern, string>;
  customExerciseCoefficients: Record<string, Partial<Record<MuscleGroupId, number>>>;
  customSportCoefficients: Record<SportType, Partial<Record<MuscleGroupId, number>>>;
  preferredAiProvider?: AiProviderId;
  aiConfigured?: boolean;
  customAiName?: string;
  customAiUrl?: string;
  // Appearance & dynamic sport-reactive atmosphere
  themeMode?: ThemeMode;
  backgroundStyle?: BackgroundStyle;
  // User-customizable UI modules & ergonomics
  enabledSports?: SportType[];
  showSupplements?: boolean;
  regularSupplements?: SupplementKey[];
  autoCheckRegularSupplements?: boolean;
  onboardingCompleted?: boolean;
  showMorningCheckIn?: boolean;
  showStretchingTips?: boolean;
  showOverviewWeeklyChart?: boolean;
  simplifiedWorkoutEntry?: boolean;
  singleRowSetEntry?: boolean;
  showHandDetail?: boolean;
  showExternalAiExports?: boolean;
}

export interface AppDataState {
  schemaVersion: number;
  workouts: WorkoutEntry[];
  checkIns: MorningCheckIn[];
  supplements: Record<string, DailySupplements>;
  settings: AppSettings;
}

export type AnatomyMapMode = 'volume_7d' | 'fatigue_48h' | 'joints' | 'all';

export interface MuscleStats {
  id: MuscleGroupId;
  name: string;
  latinName: string;
  side: 'front' | 'back' | 'both';
  periodDays: number;
  directSets7d: number;
  indirectSets7d: number;
  weightedVolume7d: number;
  directSets48h: number;
  indirectSets48h: number;
  weightedVolume48h: number;
  directSetsPeriod: number;
  indirectSetsPeriod: number;
  weightedVolumePeriod: number;
  sportBreakdown7d: Record<SportType, number>;
  sportBreakdownPeriod: Record<SportType, number>;
  lastLoadedTimestamp: number | null;
  hoursSinceLastLoad: number | null;
  volumeZone: 'low' | 'moderate' | 'elevated' | 'high';
  fatigue48hZone: 'fresh' | 'light' | 'moderate' | 'high';
  relatedSymptoms: AffectedAreaEntry[];
  orientationRecoveryLabel: string;
  recommendation: string;
  historyEvents: {
    workoutId: string;
    date: string;
    timestamp: number;
    sport: SportType;
    weightedSets: number;
    directSets: number;
    indirectSets: number;
    rpe: number;
  }[];
}

export interface JointTendonStats {
  id: JointTendonId;
  name: string;
  subLabel: string;
  recentLoad48h: number; // 0-100 orientation index (time-weighted 48h)
  loadZone48h: 'rested' | 'light' | 'moderate' | 'high';
  load7d: number;
  loadPeriod: number;
  checkInStatus: 'ok' | 'sensitive' | 'pain' | 'unknown';
  checkInDate: string | null;
  consecutiveDaysReported: number;
  recommendation: string;
  historyEvents: {
    date: string;
    type: 'workout' | 'checkin';
    label: string;
    severity?: 'ok' | 'sensitive' | 'pain';
  }[];
}

export interface StretchingTip {
  target: string;
  exercise: string;
  dosage: string;
}

export interface StretchingRecommendation {
  sport: SportType;
  sportLabel: string;
  hoursAgo: number;
  suitable: boolean;
  headline: string;
  safetyNote?: string;
  tips: StretchingTip[];
}

export interface WeeklyAuTrend {
  current7dAu: number;
  baselineWeeklyAu: number | null;
  deltaPct: number | null;
  isSpike: boolean;
}

export interface PauseRecommendation {
  windowHoursLabel: string;
  label: string;
  detail: string;
  remainingHours: number | null;
}

export interface SleepAssessment {
  baselineHours: number;
  recommendedMinHours: number;
  recommendedMaxHours: number;
  recommendedLabel: string;
  latestHours: number | null;
  avg7dHours: number | null;
  deltaFromBaseline: number | null;
  status: 'optimal' | 'mild_deficit' | 'severe_deficit' | 'unknown';
  statusLabel: string;
  detail: string;
}

export interface RecoverySummary {
  overallLevel: 'ready' | 'active' | 'caution' | 'conservative';
  headline: string;
  summaryText: string;
  recommendations: string[];
  hasTodayCheckIn: boolean;
  latestCheckIn: MorningCheckIn | null;
  hoursSinceLastClimbing: number | null;
  lastClimbingWasHeavy: boolean;
  weeklyAuTrend: WeeklyAuTrend;
  stretching: StretchingRecommendation | null;
  pauseRecommendation: PauseRecommendation;
  sleepAssessment: SleepAssessment;
  gripAndForearms: {
    level: 'low' | 'moderate' | 'high';
    label: string;
    detail: string;
  };
  legsAndRebounds: {
    level: 'low' | 'moderate' | 'high';
    label: string;
    detail: string;
  };
  neuromuscularAndSystemic: {
    level: 'low' | 'moderate' | 'high';
    label: string;
    detail: string;
    avgSleep7d: number | null;
    latestSleep: number | null;
    latestFatigue: number | null;
  };
  dimensions: {
    muscular: string;
    neuromuscular: string;
    tendons: string;
    joints: string;
    subjective: string;
  };
}

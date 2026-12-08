import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Flame,
  History,
  Info,
  Pencil,
  Pill,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  TrendingUp,
  Wind,
  Zap,
} from 'lucide-react';
import heroActiveDaylight from '../assets/images/hero_active_daylight_1796311704457.jpg';
import heroCautionAfternoon from '../assets/images/hero_caution_afternoon_1796311704142.jpg';
import heroConservativeEvening from '../assets/images/hero_conservative_evening_1796311704696.jpg';
import heroReadyMorning from '../assets/images/hero_ready_morning_1796311702770.jpg';
import sportBadmintonImg from '../assets/images/sport_badminton_1796244675307.jpg';
import sportClimbingImg from '../assets/images/sport_climbing_1796244673766.jpg';
import sportCyclingImg from '../assets/images/sport_cycling_1796244675214.jpg';
import sportHomeMatImg from '../assets/images/sport_home_mat_1796246279932.jpg';
import { SportVectorIcon } from './SportVectorIcon';
import {
  MobilityPhase,
  SPORT_MOBILITY_PROTOCOLS,
  getSportMobilitySafetyNote,
} from '../data/mobilityProtocols';
import { SPORT_VISUAL_THEMES } from '../data/sportThemes';
import { SUPPLEMENT_CATALOG, SYMPTOM_AREA_LABELS } from '../data/physiology';
import {
  AppSettings,
  DailySupplements,
  JointTendonId,
  JointTendonStats,
  MorningCheckIn,
  RecoverySummary,
  SportType,
  SupplementKey,
  WorkoutEntry,
} from '../types/training';
import {
  formatCzShortDate,
  formatRelativeHours,
  getDailyLoadSeries,
  getFeelingLabel,
  getRollingWorkouts,
  getSportLabel,
  getTodayDateStr,
} from '../utils/calculations';

interface OverviewTabProps {
  workouts: WorkoutEntry[];
  settings: AppSettings;
  todayCheckIn: MorningCheckIn | null;
  todaySupplements: DailySupplements;
  recovery: RecoverySummary;
  jointStats: Record<JointTendonId, JointTendonStats>;
  nowMs: number;
  onQuickLog: (sport: SportType, defaultMinutes: number) => void;
  onRepeatLastWorkout: (lastWorkout: WorkoutEntry) => void;
  onEditWorkout: (workout: WorkoutEntry) => void;
  onOpenMorningCheckIn: () => void;
  onQuickOkCheckIn: () => void;
  onOpenRecoveryModal: () => void;
  onOpenGeminiCoach: () => void;
  onOpenMobilityGuide: (sport: SportType, phase: MobilityPhase) => void;
  onToggleSupplement: (key: SupplementKey) => void;
  onNavigateToTab: (
    tab: 'overview' | 'workout' | 'progress' | 'settings',
    targetSectionId?: string
  ) => void;
  onLoadDemoWeek: () => void;
}

type OverviewChartType = 'daily_rhythm' | 'sport_share';

const SPORT_ORDER: SportType[] = ['climbing', 'badminton', 'home', 'cycling'];
const SPORT_COLORS: Record<SportType, string> = {
  climbing: '#F59E0B',
  badminton: '#34D399',
  home: '#A8C7FA',
  cycling: '#F472B6',
};

const LEVEL_SEGMENTS: Record<'low' | 'moderate' | 'high', number> = {
  low: 1,
  moderate: 2,
  high: 3,
};

const HERO_BY_STATUS: Record<
  RecoverySummary['overallLevel'],
  { image: string; objectPositionClass: string }
> = {
  ready: {
    image: heroReadyMorning,
    objectPositionClass: 'object-[72%_34%]',
  },
  active: {
    image: heroActiveDaylight,
    objectPositionClass: 'object-[74%_36%]',
  },
  caution: {
    image: heroCautionAfternoon,
    objectPositionClass: 'object-[68%_58%]',
  },
  conservative: {
    image: heroConservativeEvening,
    objectPositionClass: 'object-[72%_52%]',
  },
};

export const OverviewTab: React.FC<OverviewTabProps> = ({
  workouts,
  settings,
  todayCheckIn,
  todaySupplements,
  recovery,
  jointStats,
  nowMs,
  onQuickLog,
  onRepeatLastWorkout,
  onEditWorkout,
  onOpenMorningCheckIn,
  onQuickOkCheckIn,
  onOpenRecoveryModal,
  onOpenGeminiCoach,
  onOpenMobilityGuide,
  onToggleSupplement,
  onNavigateToTab,
  onLoadDemoWeek,
}) => {
  const [showHeroDetails, setShowHeroDetails] = useState(false);
  const [mobilitySportOverride, setMobilitySportOverride] = useState<SportType | null>(null);
  const [mobilityPhase, setMobilityPhase] = useState<MobilityPhase>('warmup');
  const [showCheckInInfo, setShowCheckInInfo] = useState(false);
  const [showSupplementsInfo, setShowSupplementsInfo] = useState(false);
  const [chartType, setChartType] = useState<OverviewChartType>('daily_rhythm');
  const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(null);
  const [failedHeroLevels, setFailedHeroLevels] = useState<
    Partial<Record<RecoverySummary['overallLevel'], boolean>>
  >({});
  const [failedQuickImages, setFailedQuickImages] = useState<Partial<Record<SportType, boolean>>>({});

  const enabledSports: SportType[] =
    settings.enabledSports && settings.enabledSports.length > 0
      ? settings.enabledSports
      : ['climbing', 'badminton', 'home', 'cycling'];
  const showMorningCheckIn = settings.showMorningCheckIn !== false;
  const showSupplements = settings.showSupplements !== false;
  const showStretchingTips = settings.showStretchingTips !== false;
  const showOverviewWeeklyChart = Boolean(settings.showOverviewWeeklyChart);

  const workouts7d = getRollingWorkouts(workouts, 7, nowMs);
  const totalMin7d = workouts7d.reduce((a, w) => a + w.durationMin, 0);
  const totalAu7d = workouts7d.reduce((a, w) => a + w.au, 0);
  const avgRpe7d =
    workouts7d.length > 0
      ? (workouts7d.reduce((a, w) => a + w.rpe, 0) / workouts7d.length).toFixed(1)
      : '—';

  const todayStr = getTodayDateStr(nowMs);

  const sortedWorkouts = useMemo(
    () => [...workouts].sort((a, b) => b.timestamp - a.timestamp),
    [workouts]
  );
  const lastWorkout = sortedWorkouts[0] ?? null;

  const dailySeries = useMemo(() => getDailyLoadSeries(workouts, 7, nowMs), [workouts, nowMs]);
  const maxDailyAu = Math.max(100, ...dailySeries.map((d) => d.au));

  const sportBreakdown7d = useMemo(() => {
    const map: Record<SportType, { au: number; min: number }> = {
      climbing: { au: 0, min: 0 },
      badminton: { au: 0, min: 0 },
      home: { au: 0, min: 0 },
      cycling: { au: 0, min: 0 },
    };
    for (const w of workouts7d) {
      map[w.sport].au += w.au;
      map[w.sport].min += w.durationMin;
    }
    return map;
  }, [workouts7d]);
  const maxSportAu = Math.max(
    1,
    ...SPORT_ORDER.map((sp) => sportBreakdown7d[sp].au)
  );

  const statusTone =
    recovery.overallLevel === 'conservative'
      ? 'bg-[#2B0D10] border-[#EF4444]/55'
      : recovery.overallLevel === 'caution'
        ? 'bg-[#271609] border-[#F97316]/50'
        : recovery.overallLevel === 'active'
          ? 'bg-[#182606] border-[#A3E635]/50'
          : 'bg-[#072312] border-[#16A34A]/55';

  const statusLabelColor =
    recovery.overallLevel === 'conservative'
      ? 'text-[#FCA5A5]'
      : recovery.overallLevel === 'caution'
        ? 'text-[#FDBA74]'
        : recovery.overallLevel === 'active'
          ? 'text-[#D9F99D]'
          : 'text-[#4ADE80]';

  const statusScrimGradient =
    recovery.overallLevel === 'conservative'
      ? 'from-[#26090C]/90 via-[#4A1217]/58 to-[#DC2626]/20'
      : recovery.overallLevel === 'caution'
        ? 'from-[#231206]/90 via-[#43200A]/58 to-[#EA580C]/20'
        : recovery.overallLevel === 'active'
          ? 'from-[#142005]/90 via-[#2A4209]/58 to-[#84CC16]/18'
          : 'from-[#051D0E]/90 via-[#0B3B1E]/58 to-[#15803D]/20';

  const statusBottomGradient =
    recovery.overallLevel === 'conservative'
      ? 'from-[#1F070A]/88 via-[#7F1D1D]/20 to-transparent'
      : recovery.overallLevel === 'caution'
        ? 'from-[#1C0E05]/88 via-[#7C2D12]/18 to-transparent'
        : recovery.overallLevel === 'active'
          ? 'from-[#111B04]/88 via-[#4D7C0F]/18 to-transparent'
          : 'from-[#04180B]/88 via-[#14532D]/20 to-transparent';

  const statusColorBlend =
    recovery.overallLevel === 'conservative'
      ? 'bg-[#EF4444]/22'
      : recovery.overallLevel === 'caution'
        ? 'bg-[#F97316]/20'
        : recovery.overallLevel === 'active'
          ? 'bg-[#A3E635]/20'
          : 'bg-[#16A34A]/22';

  const heroMedia = HERO_BY_STATUS[recovery.overallLevel];
  const heroImageFailed = Boolean(failedHeroLevels[recovery.overallLevel]);

  // Gauge arc computation (orientation readiness visual — NOT biological recovery %)
  const gaugeScore = useMemo(() => {
    let score = 92;
    const penalty = (lvl: 'low' | 'moderate' | 'high') =>
      lvl === 'high' ? 24 : lvl === 'moderate' ? 11 : 0;
    score -= penalty(recovery.gripAndForearms.level);
    score -= penalty(recovery.legsAndRebounds.level);
    score -= penalty(recovery.neuromuscularAndSystemic.level);
    if (recovery.overallLevel === 'conservative') score = Math.min(score, 30);
    return Math.max(18, Math.min(96, score));
  }, [recovery]);

  const gaugeColor =
    recovery.overallLevel === 'conservative'
      ? '#EF4444'
      : recovery.overallLevel === 'caution'
        ? '#F97316'
        : recovery.overallLevel === 'active'
          ? '#A3E635'
          : '#22C55E';

  const gaugeLabel =
    recovery.overallLevel === 'conservative'
      ? 'Pauza'
      : recovery.overallLevel === 'caution'
        ? 'Pozor'
        : recovery.overallLevel === 'active'
          ? 'Zátěž'
          : 'Dobré';

  // Arc math for 180° semicircular gauge
  const arcLen = 157; // pi * r (r=50)
  const arcFill = (gaugeScore / 100) * arcLen;

  const allQuickButtons: {
    sport: SportType;
    label: string;
    minutes: number;
    image: string;
    imageClassName: string;
    iconBoxClass: string;
  }[] = [
    {
      sport: 'climbing',
      label: 'Lezení',
      minutes: settings.defaultSportDurations?.climbing ?? 150,
      image: sportClimbingImg,
      imageClassName: 'object-cover object-center',
      iconBoxClass: 'bg-[#F59E0B]/15 border-[#F59E0B]/30 text-[#F59E0B]',
    },
    {
      sport: 'badminton',
      label: 'Badminton',
      minutes: settings.defaultSportDurations?.badminton ?? 60,
      image: sportBadmintonImg,
      imageClassName: 'object-cover object-center',
      iconBoxClass: 'bg-[#34D399]/15 border-[#34D399]/30 text-[#34D399]',
    },
    {
      sport: 'home',
      label: 'Domácí cvičení',
      minutes: settings.defaultSportDurations?.home ?? 35,
      image: sportHomeMatImg,
      imageClassName: 'object-cover object-center',
      iconBoxClass: 'bg-[#A8C7FA]/15 border-[#A8C7FA]/30 text-[#A8C7FA]',
    },
    {
      sport: 'cycling',
      label: 'Kolo',
      minutes: settings.defaultSportDurations?.cycling ?? 90,
      image: sportCyclingImg,
      imageClassName: 'object-cover object-[50%_35%]',
      iconBoxClass: 'bg-[#F472B6]/15 border-[#F472B6]/30 text-[#F472B6]',
    },
  ];
  const quickButtons = allQuickButtons.filter((btn) => enabledSports.includes(btn.sport));

  const visibleChartSports = SPORT_ORDER.filter(
    (sp) => enabledSports.includes(sp) || sportBreakdown7d[sp].au > 0
  );

  const renderPillarBars = (level: 'low' | 'moderate' | 'high') => {
    const activeCount = LEVEL_SEGMENTS[level];
    const activeColor =
      level === 'high' ? 'bg-[#EF4444]' : level === 'moderate' ? 'bg-[#F59E0B]' : 'bg-[#22C55E]';
    return (
      <div className="mt-2 grid grid-cols-3 gap-1" aria-hidden="true">
        {[1, 2, 3].map((idx) => (
          <span
            key={idx}
            className={`h-1.5 rounded-full transition-colors ${
              idx <= activeCount ? activeColor : 'bg-white/10'
            }`}
          />
        ))}
      </div>
    );
  };

  const activeDay =
    selectedDayIndex !== null
      ? dailySeries[selectedDayIndex]
      : dailySeries[dailySeries.length - 1];

  return (
    <div className="space-y-6">
      {/* Desktop 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Hero Recommendation Card (Top priority — Dark-scrimmed photographic card) */}
          <section className={`relative overflow-hidden rounded-3xl border shadow-md dark:shadow-none p-4 sm:p-5 transition-colors ${statusTone}`}>
            {!heroImageFailed && (
              <>
                <img
                  key={recovery.overallLevel}
                  src={heroMedia.image}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedHeroLevels((prev) => ({ ...prev, [recovery.overallLevel]: true }))
                  }
                  className={`pointer-events-none select-none absolute inset-0 h-full w-full object-cover opacity-70 sm:opacity-75 transition-opacity duration-300 ${heroMedia.objectPositionClass}`}
                />
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 mix-blend-color ${statusColorBlend}`}
                />
              </>
            )}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 bg-gradient-to-r ${statusScrimGradient}`}
            />
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 bg-gradient-to-t ${statusBottomGradient}`}
            />

            <div className="relative z-10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                {/* Visual Orientation Balance Gauge */}
                <div className="flex items-center gap-4 min-w-0">
                  <button
                    type="button"
                    onClick={onOpenRecoveryModal}
                    aria-label="Otevřít podrobnou regeneraci"
                    className="relative shrink-0 w-24 h-16 flex items-end justify-center group"
                  >
                    <svg viewBox="0 0 120 72" className="w-full h-full overflow-visible">
                      <path
                        d="M 10 62 A 50 50 0 0 1 110 62"
                        fill="none"
                        stroke="rgba(255,255,255,0.14)"
                        strokeWidth="10"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 10 62 A 50 50 0 0 1 110 62"
                        fill="none"
                        stroke={gaugeColor}
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={`${arcFill} ${arcLen}`}
                      />
                      <text
                        x="60"
                        y="54"
                        textAnchor="middle"
                        fill="#E6E9ED"
                        fontSize="13"
                        fontWeight="700"
                      >
                        {gaugeLabel}
                      </text>
                      <text
                        x="60"
                        y="68"
                        textAnchor="middle"
                        fill="#9BA3AF"
                        fontSize="8.5"
                        fontWeight="500"
                      >
                        Rovnováha
                      </text>
                    </svg>
                  </button>

                  <div className="space-y-1 min-w-0">
                    <div className={`text-xs font-semibold ${statusLabelColor}`}>
                      Aktuální doporučení · Orientační model
                    </div>
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#E6E9ED] text-balance">
                      {recovery.headline}
                    </h1>
                  {recovery.hoursSinceLastClimbing !== null && (
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular text-[#CBD5E1] pt-0.5">
                      <Clock className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                      <span>
                        Poslední {recovery.lastClimbingWasHeavy ? 'těžké ' : ''}lezení:{' '}
                        <strong className="text-[#E6E9ED]">
                          {formatRelativeHours(recovery.hoursSinceLastClimbing).toLowerCase()}
                        </strong>
                        {recovery.hoursSinceLastClimbing < 48 && recovery.lastClimbingWasHeavy
                          ? ' (okno obnovy prstů)'
                          : ''}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onOpenGeminiCoach}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-2xl bg-[#A8C7FA] px-3.5 py-2 text-xs font-semibold text-[#062E6F] hover:bg-[#BED6FB] transition-colors whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4" />
                  Konzultace s AI
                </button>
              </div>
            </div>

            {/* 3 compact visual pillar tiles with load bar indicators */}
            <div className="mt-4 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onOpenRecoveryModal}
                className="rounded-2xl bg-[#0E1113]/75 backdrop-blur-sm border border-white/[0.08] p-3 text-left hover:bg-[#0E1113]/90 transition-colors"
              >
                <div className="text-[11px] text-[#9BA3AF] truncate">Úchop &amp; prsty</div>
                <div
                  className={`mt-0.5 text-xs font-semibold truncate ${
                    recovery.gripAndForearms.level === 'high'
                      ? 'text-[#F87171]'
                      : recovery.gripAndForearms.level === 'moderate'
                        ? 'text-[#FBBF24]'
                        : 'text-[#4ADE80]'
                  }`}
                >
                  {recovery.gripAndForearms.label}
                </div>
                {renderPillarBars(recovery.gripAndForearms.level)}
              </button>

              <button
                type="button"
                onClick={onOpenRecoveryModal}
                className="rounded-2xl bg-[#0E1113]/75 backdrop-blur-sm border border-white/[0.08] p-3 text-left hover:bg-[#0E1113]/90 transition-colors"
              >
                <div className="text-[11px] text-[#9BA3AF] truncate">Nohy &amp; odrazy</div>
                <div
                  className={`mt-0.5 text-xs font-semibold truncate ${
                    recovery.legsAndRebounds.level === 'high'
                      ? 'text-[#F87171]'
                      : recovery.legsAndRebounds.level === 'moderate'
                        ? 'text-[#FBBF24]'
                        : 'text-[#4ADE80]'
                  }`}
                >
                  {recovery.legsAndRebounds.label}
                </div>
                {renderPillarBars(recovery.legsAndRebounds.level)}
              </button>

              <button
                type="button"
                onClick={onOpenRecoveryModal}
                className="rounded-2xl bg-[#0E1113]/75 backdrop-blur-sm border border-white/[0.08] p-3 text-left hover:bg-[#0E1113]/90 transition-colors"
              >
                <div className="text-[11px] text-[#9BA3AF] truncate">Celková únava</div>
                <div
                  className={`mt-0.5 text-xs font-semibold truncate ${
                    recovery.neuromuscularAndSystemic.level === 'high'
                      ? 'text-[#F87171]'
                      : recovery.neuromuscularAndSystemic.level === 'moderate'
                        ? 'text-[#FBBF24]'
                        : 'text-[#4ADE80]'
                  }`}
                >
                  {recovery.neuromuscularAndSystemic.label}
                </div>
                {renderPillarBars(recovery.neuromuscularAndSystemic.level)}
              </button>
            </div>

            {/* Pause & Personal Sleep Target Strip */}
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenRecoveryModal}
                className="rounded-2xl bg-[#0E1113]/75 backdrop-blur-sm border border-white/[0.08] px-3 py-2.5 text-left hover:bg-[#0E1113]/90 transition-colors min-w-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#9BA3AF]">Pauza na regeneraci</span>
                  <span
                    className={`font-mono-tabular text-xs font-bold shrink-0 ${
                      recovery.overallLevel === 'conservative'
                        ? 'text-[#F87171]'
                        : recovery.overallLevel === 'caution'
                          ? 'text-[#FDBA74]'
                          : recovery.overallLevel === 'active'
                            ? 'text-[#D9F99D]'
                            : 'text-[#4ADE80]'
                    }`}
                  >
                    {recovery.pauseRecommendation.windowHoursLabel}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-[#CBD5E1] truncate">
                  {recovery.pauseRecommendation.label}
                  {recovery.pauseRecommendation.remainingHours !== null &&
                  recovery.pauseRecommendation.remainingHours > 0
                    ? ` · zbývá cca ${recovery.pauseRecommendation.remainingHours} h`
                    : ''}
                </div>
              </button>

              <button
                type="button"
                onClick={onOpenRecoveryModal}
                className="rounded-2xl bg-[#0E1113]/75 backdrop-blur-sm border border-white/[0.08] px-3 py-2.5 text-left hover:bg-[#0E1113]/90 transition-colors min-w-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#9BA3AF]">Spánek pro regeneraci</span>
                  <span className="font-mono-tabular text-xs font-bold text-[#A8C7FA] shrink-0">
                    Cíl {recovery.sleepAssessment.recommendedLabel}
                  </span>
                </div>
                <div
                  className={`mt-0.5 text-[11px] truncate ${
                    recovery.sleepAssessment.status === 'severe_deficit'
                      ? 'text-[#F87171]'
                      : recovery.sleepAssessment.status === 'mild_deficit'
                        ? 'text-[#FBBF24]'
                        : recovery.sleepAssessment.status === 'optimal'
                          ? 'text-[#4ADE80]'
                          : 'text-[#CBD5E1]'
                  }`}
                >
                  {recovery.sleepAssessment.statusLabel} · norma{' '}
                  {String(recovery.sleepAssessment.baselineHours).replace('.', ',')} h
                </div>
              </button>
            </div>

            {/* Expandable explanation toggle (short at first glance!) */}
            <div className="mt-3 pt-2.5 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => setShowHeroDetails((v) => !v)}
                className="w-full min-h-[36px] flex items-center justify-between text-xs font-medium text-[#CBD5E1] hover:text-white"
              >
                <span>
                  {showHeroDetails ? 'Skrýt podrobné vysvětlení' : 'Zobrazit vysvětlení a tipy'}
                </span>
                {showHeroDetails ? (
                  <ChevronUp className="w-4 h-4 text-[#9BA3AF]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#9BA3AF]" />
                )}
              </button>

              {showHeroDetails && (
                <div className="mt-2 space-y-2 text-xs text-[#CBD5E1] leading-relaxed">
                  <p>{recovery.summaryText}</p>
                  <ul className="space-y-1 text-[#9BA3AF]">
                    {recovery.recommendations.map((rec, i) => (
                      <li key={i}>• {rec}</li>
                    ))}
                  </ul>
                </div>
              )}
              </div>
            </div>
          </section>

          {/* Quick Activity Log — Directly below Hero Recommendation */}
          <section className="rounded-3xl bg-surface/95 backdrop-blur-md border border-line-strong shadow-sm dark:shadow-none p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <Zap className="w-4 h-4" />
                </div>
                <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink truncate">
                  Rychlé zaznamenání
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateToTab('workout')}
                className="min-h-[38px] rounded-xl px-2.5 text-xs font-semibold text-accent hover:bg-accent-soft/60 whitespace-nowrap shrink-0 transition-colors"
              >
                Podrobný zápis
              </button>
            </div>

            <div
              className={`grid gap-2.5 ${
                quickButtons.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
              }`}
            >
              {quickButtons.map((btn) => {
                const imgFailed = Boolean(failedQuickImages[btn.sport]);
                const spTheme = SPORT_VISUAL_THEMES[btn.sport];
                return (
                  <button
                    key={btn.sport}
                    type="button"
                    onClick={() => onQuickLog(btn.sport, btn.minutes)}
                    className={`group relative overflow-hidden min-h-[68px] flex items-center gap-2.5 sm:gap-3 rounded-2xl bg-[#161B21] border-2 px-3 py-2 text-left hover:brightness-110 active:scale-[0.98] transition-all shadow-sm dark:shadow-none ${spTheme.quickBorderClass}`}
                  >
                    {!imgFailed && (
                      <img
                        src={btn.image}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedQuickImages((prev) => ({ ...prev, [btn.sport]: true }))
                        }
                        className={`pointer-events-none select-none absolute inset-0 h-full w-full opacity-45 group-hover:opacity-55 transition-all duration-200 group-hover:scale-[1.04] ${btn.imageClassName}`}
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#101418]/92 via-[#101418]/72 to-[#101418]/28"
                    />
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-0 bottom-0 h-[3px] opacity-85 ${spTheme.barBgClass}`}
                    />
                    <div
                      className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border bg-[#0E1113]/75 backdrop-blur-sm ${btn.iconBoxClass}`}
                    >
                      <SportVectorIcon sport={btn.sport} className="w-5 h-5" />
                    </div>
                    <div className="relative z-10 min-w-0 drop-shadow-sm">
                      <div className="text-sm font-bold text-[#F1F5F9] truncate">
                        {btn.label}
                      </div>
                      <div className="font-mono-tabular text-xs font-medium text-[#CBD5E1]">
                        {btn.minutes} min
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {lastWorkout && (
              <button
                type="button"
                onClick={() => onRepeatLastWorkout(lastWorkout)}
                className="w-full min-h-[44px] flex items-center justify-between gap-2 rounded-2xl bg-inset border border-line px-3.5 py-2 text-left hover:bg-elevated transition-colors"
              >
                <span className="inline-flex items-center gap-2.5 text-xs font-semibold text-ink truncate">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${SPORT_VISUAL_THEMES[lastWorkout.sport].iconBoxClass}`}
                  >
                    <SportVectorIcon sport={lastWorkout.sport} className="w-3.5 h-3.5" />
                  </span>
                  <RotateCcw className="w-3.5 h-3.5 text-accent shrink-0" />
                  <span className="truncate">
                    Zopakovat: {getSportLabel(lastWorkout.sport)} ({lastWorkout.durationMin} min)
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
              </button>
            )}
          </section>

          {/* Sport-Specific Warm-up & Stretching Card */}
          {showStretchingTips &&
            (() => {
              const defaultMobilitySport: SportType =
                (lastWorkout && enabledSports.includes(lastWorkout.sport)
                  ? lastWorkout.sport
                  : enabledSports[0]) ?? 'climbing';
              const activeMobilitySport: SportType =
                mobilitySportOverride && enabledSports.includes(mobilitySportOverride)
                  ? mobilitySportOverride
                  : defaultMobilitySport;
              const mobTheme = SPORT_VISUAL_THEMES[activeMobilitySport];
              const protocol = SPORT_MOBILITY_PROTOCOLS[activeMobilitySport];
              const items =
                mobilityPhase === 'warmup' ? protocol.warmupItems : protocol.stretchItems;
              const safetyNote = getSportMobilitySafetyNote(activeMobilitySport, jointStats);

              return (
                <section className="rounded-3xl bg-surface/95 backdrop-blur-md border border-line-strong shadow-sm dark:shadow-none p-4 sm:p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${mobTheme.iconBoxClass}`}
                      >
                        <SportVectorIcon sport={activeMobilitySport} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink truncate">
                          Rozcvička a strečink
                        </h2>
                        <p className="text-xs text-ink-muted truncate">
                          Doporučení přímo podle zvoleného sportu
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenMobilityGuide(activeMobilitySport, mobilityPhase)}
                      className={`min-h-[38px] shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-all active:scale-[0.97] whitespace-nowrap ${mobTheme.primaryBtnClass}`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      S časovačem
                    </button>
                  </div>

                  {/* Sport Selector Row (Color-coded) */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {enabledSports.map((sp) => {
                      const spT = SPORT_VISUAL_THEMES[sp];
                      const active = activeMobilitySport === sp;
                      return (
                        <button
                          key={sp}
                          type="button"
                          onClick={() => setMobilitySportOverride(sp)}
                          className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-bold transition-all whitespace-nowrap ${
                            active
                              ? spT.activeChipClass
                              : 'bg-inset border-line text-ink-secondary hover:border-line-strong'
                          }`}
                        >
                          <SportVectorIcon sport={sp} className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{getSportLabel(sp)}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Phase Switcher: Rozcvička před / Strečink po */}
                  <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-inset p-1 border border-line">
                    <button
                      type="button"
                      onClick={() => setMobilityPhase('warmup')}
                      className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-bold transition-all whitespace-nowrap ${
                        mobilityPhase === 'warmup'
                          ? 'bg-surface text-ink shadow-sm border border-line'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>Rozcvička před ({protocol.warmupDurationLabel})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMobilityPhase('stretch')}
                      className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-bold transition-all whitespace-nowrap ${
                        mobilityPhase === 'stretch'
                          ? 'bg-surface text-ink shadow-sm border border-line'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      <Wind className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>Strečink po ({protocol.stretchDurationLabel})</span>
                    </button>
                  </div>

                  {safetyNote && (
                    <div className="flex items-start gap-2 rounded-2xl bg-amber-50 dark:bg-[#271C0B] border border-amber-500/40 px-3 py-2 text-[11px] text-amber-950 dark:text-[#FDE68A] leading-relaxed">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <span>{safetyNote}</span>
                    </div>
                  )}

                  {/* Scannable Exercise List */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-inset border border-line px-3 py-2.5 space-y-0.5"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-bold text-ink truncate">{item.target}</span>
                          <span
                            className={`font-mono-tabular text-[11px] font-bold shrink-0 ${mobTheme.textAccentClass}`}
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
                </section>
              );
            })()}

          {/* (Quick Activity Log moved above Hero for immediate no-scroll access) */}

          {/* Empty state helper */}
          {workouts.length === 0 && (
            <section className="rounded-3xl bg-surface/95 backdrop-blur-md border border-dashed border-line-strong p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-ink">
                  Deník je zatím prázdný
                </h3>
                <p className="text-xs text-ink-muted">
                  Zapiš aktivitu výše nebo načti ukázkový týden.
                </p>
              </div>
              <button
                type="button"
                onClick={onLoadDemoWeek}
                className="min-h-[44px] shrink-0 inline-flex items-center justify-center gap-2 rounded-2xl bg-elevated px-4 py-2 text-xs font-semibold text-accent hover:bg-elevated-hover whitespace-nowrap transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                Načíst ukázkový týden
              </button>
            </section>
          )}
        </div>

        {/* Right Column (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Morning Check-in Card (optional via Settings + 1-tap OK button) */}
          {showMorningCheckIn && (
            <section className="rounded-3xl bg-surface/95 backdrop-blur-md border border-line-strong shadow-sm dark:shadow-none p-4 sm:p-5 space-y-3">
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-[#FBBF24]">
                    <Sun className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-0.5">
                      <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink truncate">
                        Ranní check-in
                      </h2>
                      <button
                        type="button"
                        onClick={() => setShowCheckInInfo((v) => !v)}
                        aria-label="Informace o ranním check-inu"
                        className="min-h-[36px] min-w-[36px] -my-2 flex items-center justify-center rounded-xl text-ink-muted hover:text-ink hover:bg-elevated/60"
                      >
                        <Info className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-ink-muted font-mono-tabular">{formatCzShortDate(todayStr)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {!todayCheckIn && (
                    <button
                      type="button"
                      onClick={onQuickOkCheckIn}
                      className="min-h-[40px] inline-flex items-center gap-1 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-[#22C55E] dark:text-[#052E16] dark:hover:bg-[#4ADE80] px-3 py-2 text-xs font-bold shadow-sm active:scale-[0.98] transition-all whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      Vše OK
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onOpenMorningCheckIn}
                    className={`min-h-[40px] rounded-2xl px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      todayCheckIn
                        ? 'bg-accent text-accent-fg hover:bg-accent-hover'
                        : 'bg-elevated text-ink hover:bg-elevated-hover'
                    }`}
                  >
                    {todayCheckIn ? 'Upravit' : 'Podrobně'}
                  </button>
                </div>
              </div>

              {showCheckInInfo && (
                <p className="rounded-xl bg-inset border border-line px-3 py-2 text-[11px] text-ink-muted leading-relaxed">
                  Tlačítko „Vše OK“ jedním klepnutím uloží běžný spánek ({String(settings.defaultSleepHours ?? 7.5).replace('.', ',')} h) bez obtíží. Podrobně umožňuje zadat citlivost šlach nebo jinou délku spánku.
                </p>
              )}

              {todayCheckIn ? (
                <div className="rounded-2xl bg-inset border border-line p-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-ink-muted">Klouby a tělo</span>
                    <span
                      className={`font-semibold ${
                        todayCheckIn.status === 'pain'
                          ? 'text-red-600 dark:text-[#F87171]'
                          : todayCheckIn.status === 'sensitive'
                            ? 'text-amber-600 dark:text-[#FBBF24]'
                            : 'text-emerald-700 dark:text-[#4ADE80]'
                      }`}
                    >
                      {todayCheckIn.status === 'ok'
                        ? 'Všechno v pořádku'
                        : todayCheckIn.status === 'sensitive'
                          ? 'Něco je citlivé'
                          : 'Něco bolí'}
                    </span>
                  </div>
                  {todayCheckIn.affectedAreas.length > 0 && (
                    <div className="text-ink-secondary">
                      {todayCheckIn.affectedAreas
                        .map(
                          (a) =>
                            `${SYMPTOM_AREA_LABELS[a.area]} (${a.severity === 'pain' ? 'bolí' : 'citlivé'})`
                        )
                        .join(', ')}
                    </div>
                  )}
                  <div className="flex items-center justify-between text-ink-muted pt-0.5 font-mono-tabular">
                    <span>Spánek: {todayCheckIn.sleepHours} h</span>
                    <span>Únava: {todayCheckIn.fatigue}/5</span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-ink-muted">
                  Nevyplněno · 1 klepnutí uloží běžný spánek ({String(settings.defaultSleepHours ?? 7.5).replace('.', ',')} h).
                </p>
              )}
            </section>
          )}

          {/* 7-Day Rolling Summary + Switchable 2-Mode Chart */}
          <section className="rounded-3xl bg-surface/95 backdrop-blur-md border border-line-strong shadow-sm dark:shadow-none p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-[#34D399]">
                  <Activity className="w-4 h-4" />
                </div>
                <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink truncate">
                  Posledních 7 dní
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateToTab('progress', 'anatomy-map-section')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent min-h-[36px] shrink-0"
              >
                Svalová mapa
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              <div className="rounded-2xl bg-inset border border-line p-2.5 text-center">
                <div className="text-[10px] text-ink-muted">Jednotky</div>
                <div className="mt-0.5 text-lg font-bold font-mono-tabular text-ink">
                  {workouts7d.length}
                </div>
              </div>
              <div className="rounded-2xl bg-inset border border-line p-2.5 text-center">
                <div className="text-[10px] text-ink-muted">Čas</div>
                <div className="mt-0.5 text-lg font-bold font-mono-tabular text-ink">
                  {(totalMin7d / 60).toFixed(1)}h
                </div>
              </div>
              <div className="rounded-2xl bg-inset border border-line p-2.5 text-center">
                <div className="text-[10px] text-ink-muted">Zátěž</div>
                <div className="mt-0.5 text-lg font-bold font-mono-tabular text-accent">
                  {totalAu7d}
                </div>
              </div>
              <div className="rounded-2xl bg-inset border border-line p-2.5 text-center">
                <div className="text-[10px] text-ink-muted">RPE</div>
                <div className="mt-0.5 text-lg font-bold font-mono-tabular text-ink">
                  {avgRpe7d}
                </div>
              </div>
            </div>

            {/* 4-week AU trend context */}
            {recovery.weeklyAuTrend.deltaPct !== null &&
              recovery.weeklyAuTrend.baselineWeeklyAu !== null && (
                <div
                  className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-[11px] ${
                    recovery.weeklyAuTrend.isSpike
                      ? 'bg-amber-50 border-amber-400/50 text-amber-900 dark:bg-[#251E14] dark:border-[#F59E0B]/35 dark:text-[#FDE68A]'
                      : 'bg-inset border-line text-ink-secondary'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <TrendingUp
                      className={`w-3.5 h-3.5 shrink-0 ${
                        recovery.weeklyAuTrend.isSpike
                          ? 'text-amber-600 dark:text-[#FBBF24]'
                          : 'text-accent'
                      }`}
                    />
                    <span>
                      {recovery.weeklyAuTrend.isSpike
                        ? 'Skok týdenní zátěže – hlídej šlachy'
                        : 'Oproti 4týd. průměru'}
                    </span>
                  </span>
                  <span className="font-mono-tabular font-semibold shrink-0">
                    {recovery.weeklyAuTrend.deltaPct > 0 ? '+' : ''}
                    {recovery.weeklyAuTrend.deltaPct} % ({recovery.weeklyAuTrend.baselineWeeklyAu} AU)
                  </span>
                </div>
              )}

            {/* Optional 2-Type Chart Switcher (off by default to avoid duplicating Progress tab) */}
            {showOverviewWeeklyChart && (
              <div className="rounded-2xl bg-inset border border-line p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface p-1 border border-line w-full">
                    <button
                      type="button"
                      onClick={() => setChartType('daily_rhythm')}
                      className={`min-h-[34px] rounded-lg px-2 text-xs font-medium transition-colors ${
                        chartType === 'daily_rhythm'
                          ? 'bg-accent text-accent-fg font-semibold'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      Denní rytmus
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartType('sport_share')}
                      className={`min-h-[34px] rounded-lg px-2 text-xs font-medium transition-colors ${
                        chartType === 'sport_share'
                          ? 'bg-accent text-accent-fg font-semibold'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      Podíl sportů
                    </button>
                  </div>
                </div>

                {chartType === 'daily_rhythm' ? (
                  <div className="space-y-2.5">
                    <div className="flex items-end justify-between gap-1.5 h-24 pt-2">
                      {dailySeries.map((day, idx) => {
                        const heightPct = day.au > 0 ? Math.max(12, Math.round((day.au / maxDailyAu) * 100)) : 4;
                        const barColor = day.dominantSport
                          ? SPORT_COLORS[day.dominantSport]
                          : 'rgba(148,163,184,0.28)';
                        const isSelected = activeDay?.date === day.date;
                        return (
                          <button
                            key={day.date}
                            type="button"
                            onClick={() => setSelectedDayIndex(idx)}
                            className="flex-1 h-full flex flex-col items-center justify-end gap-1 group focus:outline-none"
                          >
                            <div className="w-full flex-1 flex items-end justify-center">
                              <div
                                className={`w-full max-w-[26px] rounded-t-lg transition-all ${
                                  isSelected ? 'ring-2 ring-ink/75' : 'opacity-90 group-hover:opacity-100'
                                }`}
                                style={{
                                  height: `${heightPct}%`,
                                  backgroundColor: barColor,
                                }}
                              />
                            </div>
                            <span
                              className={`text-[10px] font-mono-tabular ${
                                isSelected ? 'text-ink font-semibold' : 'text-ink-muted'
                              }`}
                            >
                              {day.shortDay}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {activeDay && (
                      <div className="flex items-center justify-between text-[11px] text-ink-muted border-t border-line pt-2">
                        <span>{formatCzShortDate(activeDay.date)}</span>
                        <span className="font-mono-tabular font-semibold text-ink">
                          {activeDay.au > 0
                            ? `${activeDay.minutes} min · ${activeDay.au} AU`
                            : 'Den odpočinku'}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {visibleChartSports.map((sp) => {
                      const au = sportBreakdown7d[sp].au;
                      const min = sportBreakdown7d[sp].min;
                      const pct = au > 0 ? Math.max(6, Math.round((au / maxSportAu) * 100)) : 0;
                      const spTheme = SPORT_VISUAL_THEMES[sp];
                      return (
                        <div key={sp} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className={`font-semibold ${spTheme.textAccentClass}`}>
                              {getSportLabel(sp)}
                            </span>
                            <span className="font-mono-tabular text-ink-muted">
                              {(min / 60).toFixed(1)} h · {au} AU
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-surface overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${spTheme.barBgClass}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Bottom 2-column split: Daily Supplementation (optional) + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {showSupplements && (() => {
          const activeSupplementKeys = settings.regularSupplements ?? [
            'creatine',
            'vitaminD3',
            'magnesium',
            'omega3',
          ];
          const visibleSupplements = SUPPLEMENT_CATALOG.filter((sup) =>
            activeSupplementKeys.includes(sup.key)
          );
          return (
            <section className="lg:col-span-5 rounded-3xl bg-surface/95 backdrop-blur-md border border-line-strong shadow-sm dark:shadow-none p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-[#4ADE80]">
                    <Pill className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-0.5">
                      <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink truncate">
                        Suplementace
                      </h2>
                      <button
                        type="button"
                        onClick={() => setShowSupplementsInfo((v) => !v)}
                        aria-label="Informace o suplementaci"
                        className="min-h-[36px] min-w-[36px] -my-2 flex items-center justify-center rounded-xl text-ink-muted hover:text-ink hover:bg-elevated/60"
                      >
                        <Info className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-ink-muted font-mono-tabular truncate">
                      {formatCzShortDate(todayStr)}
                      {settings.autoCheckRegularSupplements && visibleSupplements.length > 0
                        ? ' · pravidelně předvyplněno'
                        : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateToTab('settings', 'regular-supplements-settings')}
                  className="text-xs font-semibold text-accent min-h-[36px] shrink-0"
                >
                  Upravit
                </button>
              </div>

              {showSupplementsInfo && (
                <p className="rounded-xl bg-inset border border-line px-3 py-2 text-[11px] text-ink-muted leading-relaxed">
                  Slouží k evidenci dlouhodobé pravidelnosti. Suplementy akutně nezkracují
                  odhadovanou dobu regenerace svalů ani šlach.
                </p>
              )}

              {visibleSupplements.length === 0 ? (
                <div className="rounded-2xl bg-inset border border-line p-4 text-center space-y-2">
                  <p className="text-xs text-ink-muted">
                    Nemáš vybrané žádné pravidelné doplňky.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigateToTab('settings', 'regular-supplements-settings')}
                    className="min-h-[36px] rounded-xl bg-accent-soft border border-accent/35 px-3 text-xs font-semibold text-accent"
                  >
                    Nastavit suplementaci
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {visibleSupplements.map((sup) => {
                    const checked = Boolean(todaySupplements[sup.key]);
                    return (
                      <button
                        key={sup.key}
                        type="button"
                        onClick={() => onToggleSupplement(sup.key)}
                        className={`w-full min-h-[50px] flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2 text-left transition-colors ${
                          checked
                            ? 'bg-emerald-50 border-emerald-500/45 dark:bg-[#17251E] dark:border-[#22C55E]/35'
                            : 'bg-inset border-line hover:bg-elevated/70'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-ink truncate">
                            {sup.name}
                          </div>
                          <div className="text-[11px] text-ink-muted truncate">{sup.dose}</div>
                        </div>
                        <div
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            checked
                              ? 'bg-emerald-600 border-emerald-600 text-white dark:bg-[#22C55E] dark:border-[#22C55E] dark:text-[#052E16]'
                              : 'border-line-strong bg-transparent'
                          }`}
                        >
                          {checked && <Check className="w-4 h-4 stroke-[2.5]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })()}

        {/* Recent Activities (Color-coded by sport) */}
        <section
          className={`${
            showSupplements ? 'lg:col-span-7' : 'lg:col-span-12'
          } rounded-3xl bg-surface/95 backdrop-blur-md border border-line-strong shadow-sm dark:shadow-none p-4 sm:p-5 space-y-3`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <History className="w-4 h-4" />
              </div>
              <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink truncate">
                Poslední aktivity
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateToTab('progress')}
              className="text-xs font-semibold text-accent min-h-[36px] shrink-0"
            >
              Celá historie
            </button>
          </div>

          {workouts.length === 0 ? (
            <div className="rounded-2xl bg-inset border border-line p-6 text-center text-xs text-ink-muted">
              <Activity className="w-6 h-6 mx-auto mb-2 opacity-60" />
              Zatím nebyly zaznamenány žádné tréninkové jednotky.
            </div>
          ) : (
            <div className="divide-y divide-line rounded-2xl bg-inset border border-line overflow-hidden">
              {sortedWorkouts.slice(0, 5).map((w) => {
                const spTheme = SPORT_VISUAL_THEMES[w.sport];
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onEditWorkout(w)}
                    className="w-full min-h-[60px] flex items-center justify-between gap-3 px-3.5 sm:px-4 py-3 text-left text-sm hover:bg-elevated/70 transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${spTheme.iconBoxClass}`}
                      >
                        <SportVectorIcon sport={w.sport} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className={`font-bold truncate ${spTheme.textAccentClass}`}>
                          {getSportLabel(w.sport)}
                        </div>
                        <div className="text-xs text-ink-muted truncate">
                          {formatCzShortDate(w.date)} · {w.durationMin} min · {getFeelingLabel(w.feeling)}
                          {w.note ? ` · ${w.note}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right font-mono-tabular">
                        <div className={`text-sm font-bold ${spTheme.textAccentClass}`}>{w.au} AU</div>
                        <div className="text-xs text-ink-muted">RPE {w.rpe}</div>
                      </div>
                      <Pencil className="w-3.5 h-3.5 text-ink-muted group-hover:text-accent transition-colors" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

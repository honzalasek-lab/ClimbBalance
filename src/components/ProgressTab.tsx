import React, { useMemo, useState } from 'react';
import {
  Activity,
  Bike,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  Dumbbell,
  Feather,
  Info,
  Mountain,
  Pencil,
  Repeat,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import climberHeroBanner from '../assets/images/climber_hero_banner_1796244277582.jpg';
import sportBadmintonImg from '../assets/images/sport_badminton_1796244675307.jpg';
import sportClimbingImg from '../assets/images/sport_climbing_1796244673766.jpg';
import sportCyclingImg from '../assets/images/sport_cycling_1796244675214.jpg';
import sportHomeWorkoutImg from '../assets/images/sport_home_mat_1796246279932.jpg';
import { AnatomyMap } from './AnatomyMap';
import { ExerciseProgressCard } from './ExerciseProgressCard';
import { SYMPTOM_AREA_LABELS } from '../data/physiology';
import {
  AnatomyMapMode,
  AppDataState,
  JointTendonId,
  JointTendonStats,
  MuscleGroupId,
  MuscleStats,
  SportType,
  WeeklyAuTrend,
  WorkoutEntry,
} from '../types/training';
import {
  analyzeSymptomObservations,
  buildLongitudinalTimeline,
  formatCzShortDate,
  generateAiExportSummary,
  getClimbingGripLabel,
  getDailyLoadSeries,
  getFeelingLabel,
  getRollingWorkouts,
  getSportLabel,
  getSupportLevelLabel,
  getWeeklyLoadSeries,
} from '../utils/calculations';

interface ProgressTabProps {
  state: AppDataState;
  periodDays: 7 | 30 | 60 | 90 | 365;
  onPeriodDaysChange: (days: 7 | 30 | 60 | 90 | 365) => void;
  muscleStats: Record<MuscleGroupId, MuscleStats>;
  jointStats: Record<JointTendonId, JointTendonStats>;
  weeklyAuTrend: WeeklyAuTrend;
  nowMs: number;
  onSelectMuscle: (id: MuscleGroupId) => void;
  onSelectJoint: (id: JointTendonId) => void;
  onEditWorkout: (workout: WorkoutEntry) => void;
  onDeleteWorkout: (workoutId: string) => void;
  onOpenGeminiCoach: () => void;
}

type PeriodDays = 7 | 30 | 60 | 90 | 365;
type ChartMetric = 'units' | 'hours' | 'au';
type ProgressChartKind = 'by_sport' | 'timeline_au' | 'trend_line';

const SPORT_ORDER: SportType[] = ['climbing', 'badminton', 'home', 'cycling'];
const SPORT_COLORS: Record<SportType, string> = {
  climbing: '#F59E0B',
  badminton: '#34D399',
  home: '#A8C7FA',
  cycling: '#F472B6',
};

const SPORT_THUMBNAILS: Record<
  SportType,
  { img: string; borderClass: string; icon: React.ReactNode }
> = {
  climbing: {
    img: sportClimbingImg,
    borderClass: 'border-[#F59E0B]/45',
    icon: <Mountain className="w-4 h-4 text-[#F59E0B]" />,
  },
  badminton: {
    img: sportBadmintonImg,
    borderClass: 'border-[#34D399]/45',
    icon: <Feather className="w-4 h-4 text-[#34D399]" />,
  },
  home: {
    img: sportHomeWorkoutImg,
    borderClass: 'border-[#A8C7FA]/45',
    icon: <Dumbbell className="w-4 h-4 text-[#A8C7FA]" />,
  },
  cycling: {
    img: sportCyclingImg,
    borderClass: 'border-[#F472B6]/45',
    icon: <Bike className="w-4 h-4 text-[#F472B6]" />,
  },
};

export const ProgressTab: React.FC<ProgressTabProps> = ({
  state,
  periodDays,
  onPeriodDaysChange,
  muscleStats,
  jointStats,
  weeklyAuTrend,
  nowMs,
  onSelectMuscle,
  onSelectJoint,
  onEditWorkout,
  onDeleteWorkout,
  onOpenGeminiCoach,
}) => {
  const [chartKind, setChartKind] = useState<ProgressChartKind>('by_sport');
  const [chartMetric, setChartMetric] = useState<ChartMetric>('au');
  const [mapMode, setMapMode] = useState<AnatomyMapMode>('volume_7d');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedAi, setCopiedAi] = useState(false);
  const [selectedTimelineIdx, setSelectedTimelineIdx] = useState<number | null>(null);
  const [selectedWeekIdx, setSelectedWeekIdx] = useState<number | null>(null);
  const [showPatternInfo, setShowPatternInfo] = useState(false);
  const [showTimelineList, setShowTimelineList] = useState(false);
  const [summaryBgFailed, setSummaryBgFailed] = useState(false);
  const [failedThumbSports, setFailedThumbSports] = useState<Partial<Record<SportType, boolean>>>({});

  const workoutsInPeriod = getRollingWorkouts(state.workouts, periodDays, nowMs);
  const totalMinutes = workoutsInPeriod.reduce((a, w) => a + w.durationMin, 0);
  const totalAu = workoutsInPeriod.reduce((a, w) => a + w.au, 0);
  const weeks = periodDays / 7;
  const weeklyRegularity = (workoutsInPeriod.length / weeks).toFixed(1);

  const sportMetrics: Record<SportType, { units: number; hours: number; au: number }> = {
    climbing: { units: 0, hours: 0, au: 0 },
    badminton: { units: 0, hours: 0, au: 0 },
    home: { units: 0, hours: 0, au: 0 },
    cycling: { units: 0, hours: 0, au: 0 },
  };

  for (const w of workoutsInPeriod) {
    sportMetrics[w.sport].units += 1;
    sportMetrics[w.sport].hours += w.durationMin / 60;
    sportMetrics[w.sport].au += w.au;
  }

  const maxChartVal = Math.max(
    1,
    ...SPORT_ORDER.map((sp) => sportMetrics[sp][chartMetric])
  );

  // Timeline bar chart series (7 days or 14 days for compact visual)
  const timelineDaysCount = periodDays === 7 ? 7 : 14;
  const dailySeries = useMemo(
    () => getDailyLoadSeries(state.workouts, timelineDaysCount, nowMs),
    [state.workouts, timelineDaysCount, nowMs]
  );
  const maxDailyAu = Math.max(100, ...dailySeries.map((d) => d.au));
  const activeTimelineDay =
    selectedTimelineIdx !== null
      ? dailySeries[selectedTimelineIdx]
      : dailySeries[dailySeries.length - 1];

  const weeklyLineWindowDays = periodDays >= 30 ? periodDays : 60;
  const weeklySeries = useMemo(
    () => getWeeklyLoadSeries(state.workouts, weeklyLineWindowDays, nowMs),
    [state.workouts, weeklyLineWindowDays, nowMs]
  );
  const activeWeekIdx =
    selectedWeekIdx !== null && weeklySeries[selectedWeekIdx]
      ? selectedWeekIdx
      : weeklySeries.length - 1;
  const activeWeekPoint = weeklySeries[activeWeekIdx] ?? weeklySeries[weeklySeries.length - 1];

  // Top 3 least loaded muscle groups over selected period
  const underloadedMuscles = useMemo(() => {
    return Object.values(muscleStats)
      .sort((a, b) => a.weightedVolumePeriod - b.weightedVolumePeriod)
      .slice(0, 3);
  }, [muscleStats]);

  // Supplement adherence in period
  const cutoffMs = nowMs - periodDays * 24 * 3600 * 1000;
  const supEntries = Object.entries(state.supplements).filter(([dateStr]) => {
    const ms = new Date(`${dateStr}T12:00:00`).getTime();
    return ms >= cutoffMs;
  });
  const supTotals = {
    creatine: supEntries.filter(([, s]) => s.creatine).length,
    vitaminD3: supEntries.filter(([, s]) => s.vitaminD3).length,
    magnesium: supEntries.filter(([, s]) => s.magnesium).length,
    omega3: supEntries.filter(([, s]) => s.omega3).length,
  };

  const symptomObservations = analyzeSymptomObservations(state);
  const timeline = buildLongitudinalTimeline(state, Math.min(periodDays, 30));

  const handleCopyAiExport = async () => {
    const summary = generateAiExportSummary(state, periodDays);
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedAi(true);
      window.setTimeout(() => setCopiedAi(false), 2500);
    } catch {
      handleDownloadAiExport();
    }
  };

  const handleDownloadAiExport = () => {
    const summary = generateAiExportSummary(state, periodDays);
    const blob = new Blob([summary], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kineload-ai-prehled-${periodDays}d.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Period Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid grid-cols-5 gap-1 rounded-2xl bg-[#171B1F] p-1 border border-white/[0.07] w-full sm:w-auto">
          {(
            [
              { days: 7, label: '7 dní' },
              { days: 30, label: '30 dní' },
              { days: 60, label: '60 dní' },
              { days: 90, label: '90 dní' },
              { days: 365, label: 'Rok' },
            ] as { days: PeriodDays; label: string }[]
          ).map((p) => (
            <button
              key={p.days}
              type="button"
              onClick={() => onPeriodDaysChange(p.days)}
              className={`min-h-[42px] rounded-xl px-2.5 sm:px-3.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                periodDays === p.days
                  ? 'bg-[#A8C7FA] text-[#062E6F] font-semibold'
                  : 'text-[#9BA3AF] hover:text-[#E6E9ED]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenGeminiCoach}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-2xl bg-[#A8C7FA] px-3.5 text-xs font-semibold text-[#062E6F] hover:bg-[#BED6FB] whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            Konzultace s AI
          </button>
          <button
            type="button"
            onClick={handleCopyAiExport}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-2xl bg-[#1E252D] border border-white/[0.08] px-3.5 text-xs font-semibold text-[#A8C7FA] hover:bg-[#27303A] whitespace-nowrap"
          >
            {copiedAi ? <Check className="w-4 h-4 text-[#4ADE80]" /> : <Copy className="w-4 h-4" />}
            {copiedAi ? 'Zkopírováno' : 'Export pro AI'}
          </button>
          <button
            type="button"
            onClick={handleDownloadAiExport}
            aria-label="Stáhnout AI přehled jako soubor"
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-2xl bg-[#1E252D] border border-white/[0.08] text-[#CBD5E1] hover:bg-[#27303A]"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Unified Atmospheric 4-Metric Summary Card */}
      <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#131820] p-4 sm:p-5">
        {!summaryBgFailed && (
          <img
            src={climberHeroBanner}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setSummaryBgFailed(true)}
            className="pointer-events-none select-none absolute inset-0 h-full w-full object-cover object-[75%_30%] opacity-30"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0E1113]/92 via-[#121924]/82 to-[#1E3A5F]/28"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1113]/90 via-transparent to-black/25"
        />

        <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="rounded-2xl bg-[#0E1113]/70 backdrop-blur-sm border border-white/[0.07] p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs text-[#9BA3AF]">
              <span>Počet jednotek</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#A8C7FA]/15 text-[#A8C7FA]">
                <Activity className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-[#E6E9ED]">
              {workoutsInPeriod.length}
            </div>
          </div>

          <div className="rounded-2xl bg-[#0E1113]/70 backdrop-blur-sm border border-white/[0.07] p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs text-[#9BA3AF]">
              <span>Odtrénovaný čas</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#34D399]/15 text-[#34D399]">
                <Clock className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-[#E6E9ED]">
              {(totalMinutes / 60).toFixed(1)} h
            </div>
          </div>

          <div className="rounded-2xl bg-[#0E1113]/70 backdrop-blur-sm border border-white/[0.07] p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs text-[#9BA3AF]">
              <span>Týdenní pravidelnost</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#F59E0B]/15 text-[#F59E0B]">
                <Repeat className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-[#E6E9ED]">
              {weeklyRegularity} / týd.
            </div>
          </div>

          <div className="rounded-2xl bg-[#0E1113]/70 backdrop-blur-sm border border-white/[0.07] p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs text-[#9BA3AF]">
              <span>Kumulovaná zátěž</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#A8C7FA]/15 text-[#A8C7FA]">
                <TrendingUp className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-[#A8C7FA]">
              {totalAu} AU
            </div>
            {periodDays === 7 && weeklyAuTrend.deltaPct !== null && (
              <div
                className={`mt-0.5 text-[11px] font-mono-tabular ${
                  weeklyAuTrend.isSpike ? 'text-[#FBBF24] font-semibold' : 'text-[#9BA3AF]'
                }`}
              >
                {weeklyAuTrend.deltaPct > 0 ? '+' : ''}
                {weeklyAuTrend.deltaPct} % vs 4týd. průměr
                {weeklyAuTrend.isSpike ? ' · skok!' : ''}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Home Strength Exercise Progression Chart */}
      <ExerciseProgressCard
        workouts={state.workouts}
        periodDays={periodDays}
      />

      {/* Main Split: Anatomy Map + Dual-Type Charts & Underloaded Muscles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Anatomy Map (7 cols) */}
        <section
          id="anatomy-map-section"
          className="lg:col-span-7 scroll-mt-16 md:scroll-mt-20 rounded-3xl bg-[#171B1F] border border-white/[0.07] p-4 sm:p-5 space-y-3"
        >
          <div>
            <h2 className="text-lg font-bold text-[#E6E9ED]">
              Anatomická analýza zátěže
            </h2>
            <p className="text-[11px] text-[#9BA3AF]">
              Jednotka „v.s.“ = vážené série (přímé série × 1,0 + nepřímé zapojení ze sportů)
            </p>
          </div>

          <AnatomyMap
            mode={mapMode}
            onModeChange={setMapMode}
            muscleStats={muscleStats}
            jointStats={jointStats}
            periodDays={periodDays}
            onSelectMuscle={onSelectMuscle}
            onSelectJoint={onSelectJoint}
          />

          {/* Period Balance: Least loaded muscles with subtle stimulus fill */}
          <div className="rounded-2xl bg-[#111518] border border-white/[0.06] p-3.5 space-y-2">
            <div className="text-xs font-semibold text-[#E6E9ED]">
              Nejméně zatížené partie{' '}
              {periodDays === 365 ? 'za poslední rok' : `za posledních ${periodDays} dní`}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {underloadedMuscles.map((m) => {
                const targetPeriodSets = Math.max(8, 10 * (periodDays / 7));
                const fillPct = Math.min(100, Math.round((m.weightedVolumePeriod / targetPeriodSets) * 100));
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectMuscle(m.id)}
                    className="relative overflow-hidden rounded-xl bg-[#171B1F] border border-white/[0.06] px-2.5 py-2.5 text-left hover:border-[#A8C7FA]/40 transition-colors"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 bg-[#5D8466]/15 transition-all"
                      style={{ width: `${fillPct}%` }}
                    />
                    <div className="relative z-10">
                      <div className="text-[11px] font-medium text-[#E6E9ED] truncate">{m.name}</div>
                      <div className="font-mono-tabular text-[11px] text-[#87AE8F] font-semibold">
                        {m.weightedVolumePeriod} v.s.
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right Column (5 cols): 2-Type Switchable Charts + Supplements */}
        <div className="lg:col-span-5 space-y-5">
          {/* Switchable Chart Card (3 Types: Podle sportů, Denní AU, Spojnicový trend) */}
          <section className="rounded-3xl bg-[#171B1F] border border-white/[0.07] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#111518] p-1 border border-white/[0.06] w-full">
                <button
                  type="button"
                  onClick={() => setChartKind('by_sport')}
                  className={`min-h-[36px] rounded-lg px-2 text-[11px] sm:text-xs font-medium transition-colors ${
                    chartKind === 'by_sport'
                      ? 'bg-[#A8C7FA] text-[#062E6F] font-semibold'
                      : 'text-[#9BA3AF] hover:text-[#E6E9ED]'
                  }`}
                >
                  Podle sportů
                </button>
                <button
                  type="button"
                  onClick={() => setChartKind('timeline_au')}
                  className={`min-h-[36px] rounded-lg px-2 text-[11px] sm:text-xs font-medium transition-colors ${
                    chartKind === 'timeline_au'
                      ? 'bg-[#A8C7FA] text-[#062E6F] font-semibold'
                      : 'text-[#9BA3AF] hover:text-[#E6E9ED]'
                  }`}
                >
                  Denní (AU)
                </button>
                <button
                  type="button"
                  onClick={() => setChartKind('trend_line')}
                  className={`min-h-[36px] rounded-lg px-2 text-[11px] sm:text-xs font-medium transition-colors ${
                    chartKind === 'trend_line'
                      ? 'bg-[#A8C7FA] text-[#062E6F] font-semibold'
                      : 'text-[#9BA3AF] hover:text-[#E6E9ED]'
                  }`}
                >
                  Trend (spojnice)
                </button>
              </div>
            </div>

            {chartKind === 'by_sport' ? (
              <div className="space-y-3.5">
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#111518] p-1 border border-white/[0.06]">
                  {(
                    [
                      { id: 'units', label: 'Jednotky' },
                      { id: 'hours', label: 'Hodiny' },
                      { id: 'au', label: 'AU' },
                    ] as { id: ChartMetric; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setChartMetric(m.id)}
                      className={`min-h-[34px] rounded-lg px-2 text-xs font-medium ${
                        chartMetric === m.id
                          ? 'bg-[#1E252D] text-[#A8C7FA] font-semibold'
                          : 'text-[#9BA3AF]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  {SPORT_ORDER.map((sp) => {
                    const raw = sportMetrics[sp][chartMetric];
                    const pct = Math.round((raw / maxChartVal) * 100);
                    const formatted =
                      chartMetric === 'hours' ? `${raw.toFixed(1)} h` : Math.round(raw);
                    return (
                      <div key={sp} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#E6E9ED]">{getSportLabel(sp)}</span>
                          <span className="font-mono-tabular text-[#CBD5E1]">{formatted}</span>
                        </div>
                        <div className="h-3 w-full rounded-full bg-[#111518] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.max(raw > 0 ? 4 : 0, pct)}%`,
                              backgroundColor: SPORT_COLORS[sp],
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : chartKind === 'timeline_au' ? (
              <div className="space-y-3">
                <div className="text-[11px] text-[#9BA3AF]">
                  Posledních {timelineDaysCount} dní · klepni na den pro detail
                </div>
                <div className="flex items-end justify-between gap-1 h-32 pt-2">
                  {dailySeries.map((day, idx) => {
                    const heightPct =
                      day.au > 0 ? Math.max(10, Math.round((day.au / maxDailyAu) * 100)) : 4;
                    const barColor = day.dominantSport
                      ? SPORT_COLORS[day.dominantSport]
                      : 'rgba(255,255,255,0.12)';
                    const isSelected = activeTimelineDay?.date === day.date;
                    return (
                      <button
                        key={day.date}
                        type="button"
                        onClick={() => setSelectedTimelineIdx(idx)}
                        className="flex-1 h-full flex flex-col items-center justify-end gap-1 focus:outline-none"
                      >
                        <div className="w-full flex-1 flex items-end justify-center">
                          <div
                            className={`w-full max-w-[20px] rounded-t-md transition-all ${
                              isSelected ? 'ring-2 ring-white/80' : 'opacity-90'
                            }`}
                            style={{
                              height: `${heightPct}%`,
                              backgroundColor: barColor,
                            }}
                          />
                        </div>
                        <span
                          className={`text-[9px] font-mono-tabular ${
                            isSelected ? 'text-[#E6E9ED] font-semibold' : 'text-[#9BA3AF]'
                          }`}
                        >
                          {timelineDaysCount <= 7 || idx % 2 === 0 ? day.shortDay : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {activeTimelineDay && (
                  <div className="flex items-center justify-between rounded-xl bg-[#111518] px-3 py-2 text-xs">
                    <span className="text-[#9BA3AF]">
                      {formatCzShortDate(activeTimelineDay.date)}
                    </span>
                    <span className="font-mono-tabular font-semibold text-[#E6E9ED]">
                      {activeTimelineDay.au > 0
                        ? `${activeTimelineDay.minutes} min · ${activeTimelineDay.au} AU`
                        : 'Odpočinek'}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              (() => {
                const maxWeekAu = Math.max(300, ...weeklySeries.map((w) => w.au));
                const avgWeekAu = Math.round(
                  weeklySeries.reduce((acc, w) => acc + w.au, 0) / Math.max(1, weeklySeries.length)
                );
                const svgW = 300;
                const svgH = 128;
                const padL = 32;
                const padR = 12;
                const padT = 14;
                const padB = 22;
                const plotW = svgW - padL - padR;
                const plotH = svgH - padT - padB;
                const pts = weeklySeries.map((w, idx) => {
                  const x =
                    weeklySeries.length === 1
                      ? padL + plotW / 2
                      : padL + (idx / (weeklySeries.length - 1)) * plotW;
                  const y = padT + plotH - (w.au / maxWeekAu) * plotH;
                  return { x, y, w };
                });
                const lineD = pts
                  .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
                  .join(' ');
                const areaD =
                  pts.length >= 2
                    ? `${lineD} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
                    : '';
                const avgY = padT + plotH - (avgWeekAu / maxWeekAu) * plotH;

                return (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[11px] text-[#9BA3AF]">
                      <span>Týdenní zátěž (posledních {weeklyLineWindowDays} dní)</span>
                      <span className="font-mono-tabular text-[#CBD5E1]">
                        Průměr {avgWeekAu} AU/týd.
                      </span>
                    </div>

                    <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-36 overflow-visible">
                      <defs>
                        <linearGradient id="weeklyAuGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.28" />
                          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>

                      {[0, Math.round(maxWeekAu / 2), maxWeekAu].map((tick, i) => {
                        const y = padT + plotH - (tick / maxWeekAu) * plotH;
                        return (
                          <g key={i}>
                            <line
                              x1={padL}
                              y1={y}
                              x2={svgW - padR}
                              y2={y}
                              stroke="rgba(255,255,255,0.06)"
                              strokeDasharray="3 3"
                            />
                            <text
                              x={padL - 5}
                              y={y + 3}
                              textAnchor="end"
                              fill="#9BA3AF"
                              fontSize="8.5"
                              className="font-mono-tabular"
                            >
                              {tick}
                            </text>
                          </g>
                        );
                      })}

                      {avgWeekAu > 0 && (
                        <line
                          x1={padL}
                          y1={avgY}
                          x2={svgW - padR}
                          y2={avgY}
                          stroke="#94A3B8"
                          strokeOpacity="0.4"
                          strokeDasharray="4 4"
                        />
                      )}

                      {areaD && <path d={areaD} fill="url(#weeklyAuGrad)" />}
                      {pts.length >= 2 && (
                        <path
                          d={lineD}
                          fill="none"
                          stroke="#38BDF8"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}

                      {pts.map((p, idx) => {
                        const isSel = activeWeekIdx === idx;
                        const showLabel =
                          idx === 0 ||
                          idx === pts.length - 1 ||
                          idx === Math.floor(pts.length / 2);
                        return (
                          <g
                            key={p.w.weekEndDate}
                            onClick={() => setSelectedWeekIdx(idx)}
                            className="cursor-pointer"
                          >
                            <circle cx={p.x} cy={p.y} r="12" fill="transparent" />
                            <circle
                              cx={p.x}
                              cy={p.y}
                              r={isSel ? 5 : 3.5}
                              fill="#38BDF8"
                              stroke={isSel ? '#E6E9ED' : '#111518'}
                              strokeWidth="1.5"
                            />
                            {showLabel && (
                              <text
                                x={p.x}
                                y={svgH - 4}
                                textAnchor="middle"
                                fill={isSel ? '#E6E9ED' : '#9BA3AF'}
                                fontSize="8.5"
                                className="font-mono-tabular"
                              >
                                {p.w.label}
                              </text>
                            )}
                          </g>
                        );
                      })}
                    </svg>

                    {activeWeekPoint && (
                      <div className="flex items-center justify-between gap-2 rounded-xl bg-[#111518] px-3 py-2 text-xs">
                        <span className="text-[#9BA3AF] font-mono-tabular">
                          {formatCzShortDate(activeWeekPoint.weekStartDate)} –{' '}
                          {formatCzShortDate(activeWeekPoint.weekEndDate)}
                        </span>
                        <span className="font-mono-tabular font-semibold text-[#E6E9ED]">
                          {activeWeekPoint.workoutsCount}× ·{' '}
                          {(activeWeekPoint.minutes / 60).toFixed(1)} h · {activeWeekPoint.au} AU
                        </span>
                      </div>
                    )}
                  </div>
                );
              })()
            )}
          </section>

          {/* Compact Supplement Strip */}
          <section className="rounded-3xl bg-[#171B1F] border border-white/[0.07] px-4 py-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#E6E9ED]">
                Suplementace v období
              </h2>
              <span className="text-[11px] font-mono-tabular text-[#9BA3AF]">
                {supEntries.length}/{periodDays} dnů
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {[
                { label: 'Kreatin', count: supTotals.creatine },
                { label: 'D3', count: supTotals.vitaminD3 },
                { label: 'Hořčík', count: supTotals.magnesium },
                { label: 'Omega-3', count: supTotals.omega3 },
              ].map((sup) => (
                <div
                  key={sup.label}
                  className="rounded-xl bg-[#111518] px-2.5 py-2 flex items-center justify-between gap-1.5"
                >
                  <span className="inline-flex items-center gap-1 text-[#CBD5E1] truncate">
                    <Check className="w-3 h-3 text-[#4ADE80] shrink-0" />
                    <span className="truncate">{sup.label}</span>
                  </span>
                  <span className="font-mono-tabular font-semibold text-[#E6E9ED] shrink-0">
                    {sup.count}×
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Longitudinal Joint/Tendon Observations & Collapsible Timeline */}
      <section className="rounded-3xl bg-[#171B1F] border border-white/[0.07] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-0.5">
            <h2 className="text-base font-semibold text-[#E6E9ED]">
              Vývoj obtíží a ranních check-inů
            </h2>
            <button
              type="button"
              onClick={() => setShowPatternInfo((v) => !v)}
              aria-label="Informace ke sledování vzorců"
              className="min-h-[44px] min-w-[44px] -my-2 flex items-center justify-center rounded-xl text-[#9BA3AF] hover:text-[#E6E9ED] hover:bg-white/[0.04]"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
          {timeline.length > 0 && (
            <button
              type="button"
              onClick={() => setShowTimelineList((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#A8C7FA] min-h-[36px]"
            >
              {showTimelineList ? 'Skrýt osu' : 'Denní osa'}
              {showTimelineList ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {showPatternInfo && (
          <p className="rounded-xl bg-[#111518] px-3 py-2 text-xs text-[#9BA3AF] leading-relaxed">
            Aplikace sleduje vzorce mezi zátěží a následnou ranní citlivostí. Časová souvislost
            sama o sobě neprokazuje příčinu bolesti.
          </p>
        )}

        {symptomObservations.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {symptomObservations.map((obs) => (
              <div
                key={obs.area}
                className="rounded-2xl bg-[#111518] border border-white/[0.06] p-3.5 space-y-1"
              >
                <div className="text-xs font-semibold text-[#FBBF24]">
                  {obs.areaLabel} ({obs.occurrences30d}× za 30 dní)
                </div>
                <p className="text-xs text-[#CBD5E1] leading-relaxed">{obs.summary}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#9BA3AF]">
            V posledních 30 dnech nebyly opakované kloubní obtíže.
          </p>
        )}

        {showTimelineList && timeline.length > 0 && (
          <div className="divide-y divide-white/[0.06] rounded-2xl bg-[#111518] border border-white/[0.05]">
            {timeline.slice(0, 10).map((dayItem) => (
              <div key={dayItem.date} className="px-4 py-3 text-xs space-y-1">
                <div className="flex items-center justify-between font-semibold text-[#E6E9ED]">
                  <span>{formatCzShortDate(dayItem.date)}</span>
                  {dayItem.checkIn ? (
                    <span
                      className={
                        dayItem.checkIn.status === 'pain'
                          ? 'text-[#F87171]'
                          : dayItem.checkIn.status === 'sensitive'
                            ? 'text-[#FBBF24]'
                            : 'text-[#4ADE80]'
                      }
                    >
                      Ráno:{' '}
                      {dayItem.checkIn.status === 'ok'
                        ? 'V pořádku'
                        : dayItem.checkIn.affectedAreas
                            .map(
                              (a) =>
                                `${SYMPTOM_AREA_LABELS[a.area]} (${
                                  a.severity === 'pain' ? 'bolí' : 'citlivé'
                                })`
                            )
                            .join(', ')}{' '}
                      · Spánek {dayItem.checkIn.sleepHours} h
                    </span>
                  ) : (
                    <span className="text-[#64748B]">Check-in nevyplněn</span>
                  )}
                </div>
                {dayItem.workouts.length > 0 && (
                  <div className="text-[#9BA3AF]">
                    Tréninky:{' '}
                    {dayItem.workouts
                      .map((w) => `${getSportLabel(w.sport)} ${w.durationMin} min (RPE ${w.rpe})`)
                      .join(' · ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Activity History (Edit & Delete) */}
      <section className="rounded-3xl bg-[#171B1F] border border-white/[0.07] p-4 sm:p-5 space-y-3">
        <h2 className="text-base font-semibold text-[#E6E9ED]">
          Historie aktivit ({workoutsInPeriod.length})
        </h2>

        {workoutsInPeriod.length === 0 ? (
          <p className="text-xs text-[#9BA3AF]">V tomto období nejsou žádné záznamy.</p>
        ) : (
          <div className="divide-y divide-white/[0.06] rounded-2xl bg-[#111518] border border-white/[0.05]">
            {workoutsInPeriod.map((w) => {
              const thumb = SPORT_THUMBNAILS[w.sport];
              const thumbFailed = Boolean(failedThumbSports[w.sport]);
              return (
              <div
                key={w.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border bg-[#171B1F] flex items-center justify-center ${thumb.borderClass}`}
                  >
                    {!thumbFailed ? (
                      <img
                        src={thumb.img}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedThumbSports((prev) => ({ ...prev, [w.sport]: true }))
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      thumb.icon
                    )}
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#E6E9ED]">
                      <span>{getSportLabel(w.sport)}</span>
                      <span className="text-xs font-normal font-mono-tabular text-[#9BA3AF]">
                        · {formatCzShortDate(w.date)}
                      </span>
                    </div>
                    <div className="text-xs text-[#9BA3AF]">
                      {w.durationMin} min · RPE {w.rpe} · {w.au} AU · {getFeelingLabel(w.feeling)}
                      {w.climbingDetails?.gripType && w.climbingDetails.gripType !== 'mixed'
                        ? ` · ${getClimbingGripLabel(w.climbingDetails.gripType)}`
                        : ''}
                      {w.homeExercises
                        ?.filter((ex) => ex.supportLevel)
                        .map((ex) => ` · ${ex.name.split(' (')[0]} (${getSupportLevelLabel(ex.supportLevel)})`)
                        .join('')}
                      {w.note ? ` · ${w.note}` : ''}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditWorkout(w)}
                    aria-label="Upravit aktivitu"
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#1E252D] px-3 text-xs font-medium text-[#E6E9ED] hover:bg-[#28313B]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Upravit
                  </button>

                  {confirmDeleteId === w.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteWorkout(w.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[40px] rounded-xl bg-[#EF4444] px-3 text-xs font-semibold text-white"
                      >
                        Smazat
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[40px] rounded-xl bg-[#222830] px-2.5 text-xs text-[#CBD5E1]"
                      >
                        Zrušit
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(w.id)}
                      aria-label="Smazat aktivitu"
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#1E252D] text-[#F87171] hover:bg-[#2A1B1C]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

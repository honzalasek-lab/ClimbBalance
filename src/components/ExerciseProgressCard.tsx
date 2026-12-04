import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import sportHomeWorkoutImg from '../assets/images/sport_home_mat_1796246279932.jpg';
import { WorkoutEntry } from '../types/training';
import {
  computeHomeExerciseProgress,
  formatCzShortDate,
  getSupportLevelLabel,
} from '../utils/calculations';

interface ExerciseProgressCardProps {
  workouts: WorkoutEntry[];
  periodDays: 7 | 30 | 60 | 90 | 365;
}

type HorizonDays = 30 | 60 | 90 | 365;
type ProgressMetricMode = 'weight' | 'reps' | 'volume';

export const ExerciseProgressCard: React.FC<ExerciseProgressCardProps> = ({
  workouts,
  periodDays,
}) => {
  // Default to 60 days (2 months) so 2x/week strength progression is immediately visible
  const [horizonDays, setHorizonDays] = useState<HorizonDays>(() =>
    periodDays >= 60 ? (periodDays as HorizonDays) : 60
  );

  // Sync up if user picks an explicit longer period (90d / 365d) at the top
  useEffect(() => {
    if (periodDays === 60 || periodDays === 90 || periodDays === 365) {
      setHorizonDays(periodDays);
    }
  }, [periodDays]);

  const seriesList = useMemo(
    () => computeHomeExerciseProgress(workouts, horizonDays),
    [workouts, horizonDays]
  );

  const [selectedId, setSelectedId] = useState<string>('');
  const [metricMode, setMetricMode] = useState<ProgressMetricMode>('weight');
  const [selectedPointIdx, setSelectedPointIdx] = useState<number | null>(null);
  const [bgFailed, setBgFailed] = useState(false);
  const prevExerciseIdRef = useRef<string | null>(null);

  const activeSeries = useMemo(() => {
    if (seriesList.length === 0) return null;
    return seriesList.find((s) => s.exerciseId === selectedId) ?? seriesList[0];
  }, [seriesList, selectedId]);

  useEffect(() => {
    if (!activeSeries) return;
    const exerciseChanged = prevExerciseIdRef.current !== activeSeries.exerciseId;
    if (exerciseChanged) {
      prevExerciseIdRef.current = activeSeries.exerciseId;
      setSelectedId(activeSeries.exerciseId);
      setMetricMode(activeSeries.hasWeight ? 'weight' : 'reps');
      setSelectedPointIdx(activeSeries.points.length - 1);
    } else {
      setSelectedPointIdx((prev) =>
        prev === null || prev >= activeSeries.points.length
          ? activeSeries.points.length - 1
          : prev
      );
    }
  }, [activeSeries]);

  const horizonLabel =
    horizonDays === 365
      ? 'za poslední rok'
      : horizonDays === 60
        ? 'za posledních 60 dní (2 měsíce)'
        : `za posledních ${horizonDays} dní`;

  const horizonOptions: { days: HorizonDays; label: string }[] = [
    { days: 30, label: '30 dní' },
    { days: 60, label: '2 měsíce' },
    { days: 90, label: '90 dní' },
    { days: 365, label: 'Rok' },
  ];

  if (!activeSeries) {
    return (
      <section className="relative overflow-hidden rounded-3xl bg-[#171B1F] border border-white/[0.07] p-4 sm:p-5 space-y-3">
        {!bgFailed && (
          <img
            src={sportHomeWorkoutImg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setBgFailed(true)}
            className="pointer-events-none select-none absolute inset-0 h-full w-full object-cover object-center opacity-20"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0E1113]/95 via-[#0E1113]/85 to-[#0E1113]/75"
        />
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#E6E9ED]">
                Progres silového tréninku
              </h2>
              <p className="text-xs text-[#9BA3AF]">Váhy, opakování a objem {horizonLabel}</p>
            </div>
            <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#111518] p-1 border border-white/[0.06]">
              {horizonOptions.map((opt) => (
                <button
                  key={opt.days}
                  type="button"
                  onClick={() => setHorizonDays(opt.days)}
                  className={`min-h-[34px] rounded-lg px-2.5 text-[11px] font-medium whitespace-nowrap ${
                    horizonDays === opt.days
                      ? 'bg-[#A8C7FA] text-[#062E6F] font-semibold'
                      : 'text-[#9BA3AF] hover:text-[#E6E9ED]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-2xl bg-[#111518]/85 backdrop-blur-sm border border-white/[0.06] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#9BA3AF]">
              V období {horizonLabel} nejsou dokončené série domácího silového tréninku.
            </p>
            {horizonDays < 365 && (
              <button
                type="button"
                onClick={() => setHorizonDays(horizonDays < 90 ? 90 : 365)}
                className="min-h-[38px] shrink-0 rounded-xl bg-[#1E252D] px-3 text-xs font-semibold text-[#A8C7FA] hover:bg-[#27303A]"
              >
                Zobrazit {horizonDays < 90 ? '90 dní' : 'celý rok'}
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  const points = activeSeries.points;
  const first = activeSeries.firstPoint!;
  const latest = activeSeries.latestPoint!;
  const hasComparison = points.length >= 2;

  const activePointIdx =
    selectedPointIdx !== null && points[selectedPointIdx]
      ? selectedPointIdx
      : points.length - 1;
  const activePoint = points[activePointIdx] ?? latest;

  // For bodyweight exercises (hasWeight === false), 3rd tab tracks Best Set Reps
  const thirdMetricLabel = activeSeries.hasWeight ? 'Objem (kg)' : 'Nej. série';

  const getValue = (p: (typeof points)[number]) => {
    if (metricMode === 'weight') return p.maxWeightKg;
    if (metricMode === 'reps') return p.totalReps;
    return activeSeries.hasWeight ? p.volumeKg : p.bestSetReps;
  };

  const values = points.map(getValue);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const minSpan = metricMode === 'weight' ? 2 : metricMode === 'volume' && activeSeries.hasWeight ? 20 : 4;
  const span = Math.max(minSpan, rawMax - rawMin);
  const yMin = Math.max(0, Math.floor(rawMin - span * 0.22));
  const yMax = Math.ceil(rawMax + span * 0.18);
  const ySpan = Math.max(1, yMax - yMin);

  const deltaVal =
    metricMode === 'weight'
      ? activeSeries.deltaWeightKg
      : metricMode === 'reps'
        ? activeSeries.deltaTotalReps
        : activeSeries.hasWeight
          ? activeSeries.deltaVolumeKg
          : activeSeries.deltaBestReps;

  const firstVal = getValue(first);
  const latestVal = getValue(latest);
  const pctChange =
    hasComparison && firstVal > 0 ? Math.round((deltaVal / firstVal) * 100) : null;

  const avgSessionsPerWeek = (() => {
    if (points.length < 2) return null;
    const daysSpan = Math.max(
      7,
      (latest.timestamp - first.timestamp) / (24 * 3600 * 1000)
    );
    return (points.length / (daysSpan / 7)).toFixed(1).replace('.', ',');
  })();

  const supportRank = (lvl?: string) =>
    lvl === 'unassisted' ? 3 : lvl === 'light_support' ? 2 : lvl === 'assisted' ? 1 : 0;

  const supportChanged =
    hasComparison &&
    first.supportLevel &&
    latest.supportLevel &&
    first.supportLevel !== latest.supportLevel;

  const supportImproved =
    Boolean(supportChanged) && supportRank(latest.supportLevel) > supportRank(first.supportLevel);
  const supportRegressed =
    Boolean(supportChanged) && supportRank(latest.supportLevel) < supportRank(first.supportLevel);

  const trendPositive = deltaVal > 0 || supportImproved;
  const trendNegative = !trendPositive && (deltaVal < 0 || supportRegressed);

  const strokeColor = trendPositive
    ? '#4ADE80'
    : trendNegative
      ? '#FBBF24'
      : '#38BDF8';

  const getSupportDotColor = (lvl?: string) => {
    if (lvl === 'unassisted') return '#4ADE80';
    if (lvl === 'light_support') return '#38BDF8';
    if (lvl === 'assisted') return '#FBBF24';
    return strokeColor;
  };

  // SVG coordinate space (larger height for crisp multi-month readability)
  const svgW = 360;
  const svgH = 172;
  const padL = 38;
  const padR = 16;
  const padT = 22;
  const padB = 28;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? padL + plotW / 2
        : padL + (idx / (points.length - 1)) * plotW;
    const val = getValue(p);
    const y = padT + plotH - ((val - yMin) / ySpan) * plotH;
    return { x, y, val, point: p };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length >= 2
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  // Simple least-squares linear trendline across points when >= 3 sessions
  const trendCoords = useMemo(() => {
    if (coords.length < 3) return null;
    const n = coords.length;
    const sumX = coords.reduce((acc, _, i) => acc + i, 0);
    const sumY = coords.reduce((acc, c) => acc + c.val, 0);
    const sumXY = coords.reduce((acc, c, i) => acc + i * c.val, 0);
    const sumXX = coords.reduce((acc, _, i) => acc + i * i, 0);
    const denom = n * sumXX - sumX * sumX;
    if (denom === 0) return null;
    const slope = (n * sumXY - sumX * sumY) / denom;
    const intercept = (sumY - slope * sumX) / n;
    const yStartVal = Math.max(yMin, Math.min(yMax, intercept));
    const yEndVal = Math.max(yMin, Math.min(yMax, intercept + slope * (n - 1)));
    return {
      x1: coords[0].x,
      y1: padT + plotH - ((yStartVal - yMin) / ySpan) * plotH,
      x2: coords[n - 1].x,
      y2: padT + plotH - ((yEndVal - yMin) / ySpan) * plotH,
    };
  }, [coords, padT, plotH, yMin, yMax, ySpan]);

  const baselineY =
    hasComparison ? padT + plotH - ((firstVal - yMin) / ySpan) * plotH : null;

  const yTicks = [yMin, Number(((yMin + yMax) / 2).toFixed(1)), yMax];

  const formatMetricVal = (v: number) => {
    if (metricMode === 'weight') return `${String(v).replace('.', ',')} kg`;
    if (metricMode === 'volume' && activeSeries.hasWeight) return `${v} kg`;
    return `${v}`;
  };

  // Evenly distributed X-axis date indices so multi-month charts stay clean
  const visibleDateIndices = new Set<number>();
  if (points.length <= 6) {
    points.forEach((_, idx) => visibleDateIndices.add(idx));
  } else {
    visibleDateIndices.add(0);
    visibleDateIndices.add(Math.round((points.length - 1) / 3));
    visibleDateIndices.add(Math.round(((points.length - 1) * 2) / 3));
    visibleDateIndices.add(points.length - 1);
  }

  const cardTone = trendPositive
    ? 'border-[#22C55E]/35 bg-[#0D1E16]'
    : trendNegative
      ? 'border-[#F59E0B]/35 bg-[#1F170D]'
      : 'border-white/[0.08] bg-[#14191F]';

  const cardOverlayTint = trendPositive
    ? 'from-[#0B1B13]/95 via-[#0F261A]/85 to-[#16A34A]/18'
    : trendNegative
      ? 'from-[#1B130B]/95 via-[#261A0E]/85 to-[#EA580C]/18'
      : 'from-[#0E1113]/95 via-[#131922]/88 to-[#3B82F6]/15';

  return (
    <section
      className={`relative overflow-hidden rounded-3xl border p-4 sm:p-5 transition-colors ${cardTone}`}
    >
      {!bgFailed && (
        <img
          src={sportHomeWorkoutImg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="pointer-events-none select-none absolute inset-0 h-full w-full object-cover object-[75%_40%] opacity-25"
        />
      )}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-gradient-to-r ${cardOverlayTint}`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1113]/90 via-transparent to-black/25"
      />

      <div className="relative z-10 space-y-3.5">
        {/* Header + Horizon Switch (always easy to inspect 2 months+) */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#E6E9ED]">
              Progres silového tréninku
            </h2>
            <p className="text-xs text-[#CBD5E1]/80">
              Vývoj zátěže a opakování {horizonLabel}
            </p>
          </div>

          <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#111518] p-1 border border-white/[0.06]">
            {horizonOptions.map((opt) => (
              <button
                key={opt.days}
                type="button"
                onClick={() => setHorizonDays(opt.days)}
                className={`min-h-[34px] rounded-lg px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  horizonDays === opt.days
                    ? 'bg-[#A8C7FA] text-[#062E6F] font-semibold'
                    : 'text-[#9BA3AF] hover:text-[#E6E9ED]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Exercise selector + 3-mode metric selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {seriesList.map((s) => {
              const active = s.exerciseId === activeSeries.exerciseId;
              const shortName = s.name.split(' (')[0];
              return (
                <button
                  key={s.exerciseId}
                  type="button"
                  onClick={() => setSelectedId(s.exerciseId)}
                  className={`min-h-[38px] shrink-0 rounded-xl px-3 text-xs font-medium transition-colors border ${
                    active
                      ? 'bg-[#A8C7FA]/20 border-[#A8C7FA] text-[#A8C7FA] font-semibold'
                      : 'bg-[#111518] border-white/[0.06] text-[#9BA3AF] hover:text-[#E6E9ED]'
                  }`}
                >
                  {shortName}{' '}
                  <span className="font-mono-tabular opacity-80">({s.points.length}×)</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#111518] p-1 border border-white/[0.06] shrink-0">
            <button
              type="button"
              onClick={() => setMetricMode('weight')}
              className={`min-h-[34px] rounded-lg px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                metricMode === 'weight'
                  ? 'bg-[#1E252D] text-[#A8C7FA] font-semibold'
                  : 'text-[#9BA3AF] hover:text-[#E6E9ED]'
              }`}
            >
              Váha (+ kg)
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('reps')}
              className={`min-h-[34px] rounded-lg px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                metricMode === 'reps'
                  ? 'bg-[#1E252D] text-[#A8C7FA] font-semibold'
                  : 'text-[#9BA3AF] hover:text-[#E6E9ED]'
              }`}
            >
              Opakování
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('volume')}
              className={`min-h-[34px] rounded-lg px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                metricMode === 'volume'
                  ? 'bg-[#1E252D] text-[#A8C7FA] font-semibold'
                  : 'text-[#9BA3AF] hover:text-[#E6E9ED]'
              }`}
            >
              {thirdMetricLabel}
            </button>
          </div>
        </div>

        {/* Delta Headline Card */}
        <div
          className={`rounded-2xl backdrop-blur-sm border p-3.5 flex flex-wrap items-center justify-between gap-3 ${
            trendPositive
              ? 'bg-[#0E1F16]/80 border-[#22C55E]/30'
              : trendNegative
                ? 'bg-[#21160B]/80 border-[#F59E0B]/30'
                : 'bg-[#111518]/85 border-white/[0.08]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                trendPositive
                  ? 'bg-[#22C55E]/20 text-[#4ADE80]'
                  : trendNegative
                    ? 'bg-[#F59E0B]/20 text-[#FBBF24]'
                    : 'bg-[#38BDF8]/20 text-[#38BDF8]'
              }`}
            >
              {trendPositive ? (
                <TrendingUp className="w-5 h-5" />
              ) : trendNegative ? (
                <TrendingDown className="w-5 h-5" />
              ) : (
                <Minus className="w-5 h-5" />
              )}
            </div>

            <div className="min-w-0">
              {!hasComparison ? (
                <>
                  <div className="text-sm sm:text-base font-bold text-[#E6E9ED]">
                    Zatím 1 trénink ({formatCzShortDate(latest.date)})
                  </div>
                  <div className="text-xs text-[#9BA3AF] font-mono-tabular">
                    {latest.maxWeightKg > 0
                      ? `Max +${String(latest.maxWeightKg).replace('.', ',')} kg · `
                      : ''}
                    {latest.totalReps} opak. ({latest.completedSets} série)
                    {latest.supportLevel ? ` · ${getSupportLevelLabel(latest.supportLevel)}` : ''}
                  </div>
                </>
              ) : (
                <>
                  <div className="text-base sm:text-lg font-bold text-[#E6E9ED]">
                    {metricMode === 'weight' ? (
                      deltaVal !== 0 ? (
                        <>
                          {deltaVal > 0 ? '+' : ''}
                          {String(deltaVal).replace('.', ',')} kg
                          {pctChange !== null ? ` (${pctChange > 0 ? '+' : ''}${pctChange} %)` : ''}
                        </>
                      ) : supportChanged ? (
                        `Posun opory: ${getSupportLevelLabel(first.supportLevel)} → ${getSupportLevelLabel(latest.supportLevel)}`
                      ) : (
                        'Zátěž stabilní'
                      )
                    ) : metricMode === 'reps' ? (
                      deltaVal !== 0 ? (
                        <>
                          {deltaVal > 0 ? '+' : ''}
                          {deltaVal} opak. celkem
                          {pctChange !== null ? ` (${pctChange > 0 ? '+' : ''}${pctChange} %)` : ''}
                        </>
                      ) : supportChanged ? (
                        `Posun opory: ${getSupportLevelLabel(first.supportLevel)} → ${getSupportLevelLabel(latest.supportLevel)}`
                      ) : (
                        'Opakování stabilní'
                      )
                    ) : deltaVal !== 0 ? (
                      <>
                        {deltaVal > 0 ? '+' : ''}
                        {deltaVal} {activeSeries.hasWeight ? 'kg objemu' : 'opak. v nej. sérii'}
                        {pctChange !== null ? ` (${pctChange > 0 ? '+' : ''}${pctChange} %)` : ''}
                      </>
                    ) : (
                      'Objem stabilní'
                    )}
                  </div>

                  <div className="text-xs text-[#9BA3AF] font-mono-tabular">
                    {formatCzShortDate(first.date)} → {formatCzShortDate(latest.date)} ·{' '}
                    {metricMode === 'weight'
                      ? `+${String(first.maxWeightKg).replace('.', ',')} → +${String(latest.maxWeightKg).replace('.', ',')} kg`
                      : metricMode === 'reps'
                        ? `${first.totalReps} → ${latest.totalReps} opak. (nej série ${first.bestSetReps} → ${latest.bestSetReps})`
                        : activeSeries.hasWeight
                          ? `${first.volumeKg} → ${latest.volumeKg} kg`
                          : `Nej série ${first.bestSetReps} → ${latest.bestSetReps} opak.`}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="text-right font-mono-tabular shrink-0">
            <div className="text-[10px] text-[#9BA3AF]">
              {points.length} {points.length === 1 ? 'trénink' : points.length < 5 ? 'tréninky' : 'tréninků'}
              {avgSessionsPerWeek ? ` · ${avgSessionsPerWeek}×/týd.` : ''}
            </div>
            <div className="text-xs font-semibold text-[#E6E9ED]">
              {activeSeries.hasWeight
                ? `Max +${String(Math.max(...points.map((p) => p.maxWeightKg))).replace('.', ',')} kg`
                : `Max ${Math.max(...points.map((p) => p.bestSetReps))} opak./série`}
            </div>
          </div>
        </div>

        {/* Interactive Multi-Month SVG Line Chart */}
        <div className="rounded-2xl bg-[#0E1113]/85 backdrop-blur-sm border border-white/[0.07] p-3 space-y-2.5">
          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-44 sm:h-48 overflow-visible">
            <defs>
              <linearGradient id="exProgressGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity="0.26" />
                <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Horizontal Y gridlines */}
            {yTicks.map((tick, i) => {
              const y = padT + plotH - ((tick - yMin) / ySpan) * plotH;
              return (
                <g key={i}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={svgW - padR}
                    y2={y}
                    stroke="rgba(255,255,255,0.07)"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padL - 6}
                    y={y + 3}
                    textAnchor="end"
                    fill="#9BA3AF"
                    fontSize="9"
                    className="font-mono-tabular"
                  >
                    {String(tick).replace('.', ',')}
                  </text>
                </g>
              );
            })}

            {/* Baseline reference line (1st session in window) */}
            {baselineY !== null && (
              <line
                x1={padL}
                y1={baselineY}
                x2={svgW - padR}
                y2={baselineY}
                stroke="rgba(148,163,184,0.32)"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
            )}

            {/* Area fill */}
            {areaPath && <path d={areaPath} fill="url(#exProgressGrad)" />}

            {/* Linear progression trendline (for >= 3 sessions) */}
            {trendCoords && (
              <line
                x1={trendCoords.x1}
                y1={trendCoords.y1}
                x2={trendCoords.x2}
                y2={trendCoords.y2}
                stroke={strokeColor}
                strokeOpacity="0.45"
                strokeWidth="1.5"
                strokeDasharray="5 4"
              />
            )}

            {/* Connecting Line */}
            {coords.length >= 2 && (
              <path
                d={linePath}
                fill="none"
                stroke={strokeColor}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Vertical crosshair on selected point */}
            {coords[activePointIdx] && (
              <line
                x1={coords[activePointIdx].x}
                y1={padT}
                x2={coords[activePointIdx].x}
                y2={padT + plotH}
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="1"
                strokeDasharray="2 3"
              />
            )}

            {/* Clickable Data Points */}
            {coords.map((c, idx) => {
              const isSelected = activePointIdx === idx;
              const pointColor = activeSeries.hasSupportProgression
                ? getSupportDotColor(c.point.supportLevel)
                : strokeColor;
              const baseDotR = points.length > 14 ? 3.4 : 4.4;
              const showValueLabel =
                isSelected || (points.length <= 7 && (idx === 0 || idx === points.length - 1 || idx === activePointIdx));
              const showDateLabel = visibleDateIndices.has(idx);

              return (
                <g
                  key={`${c.point.workoutId}-${idx}`}
                  onClick={() => setSelectedPointIdx(idx)}
                  className="cursor-pointer"
                >
                  {/* Generous tap target */}
                  <circle cx={c.x} cy={c.y} r="14" fill="transparent" />
                  {isSelected && (
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r="9"
                      fill={pointColor}
                      fillOpacity="0.24"
                    />
                  )}
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={isSelected ? 5.5 : baseDotR}
                    fill={pointColor}
                    stroke={isSelected ? '#E6E9ED' : '#111518'}
                    strokeWidth={isSelected ? '2' : '1.5'}
                  />
                  {showValueLabel && (
                    <text
                      x={Math.max(padL + 14, Math.min(svgW - padR - 14, c.x))}
                      y={Math.max(12, c.y - 10)}
                      textAnchor="middle"
                      fill={isSelected ? '#E6E9ED' : '#CBD5E1'}
                      fontSize="9.5"
                      fontWeight={isSelected ? '700' : '500'}
                      className="font-mono-tabular"
                    >
                      {formatMetricVal(c.val)}
                    </text>
                  )}
                  {showDateLabel && (
                    <text
                      x={Math.max(padL + 12, Math.min(svgW - padR - 12, c.x))}
                      y={svgH - 6}
                      textAnchor="middle"
                      fill={isSelected ? '#E6E9ED' : '#9BA3AF'}
                      fontSize="9"
                      className="font-mono-tabular"
                    >
                      {formatCzShortDate(c.point.date)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Chart legend (baseline + trend + optional support dots) */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9BA3AF]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {hasComparison && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 border-t border-dashed border-[#94A3B8]/60" aria-hidden="true" />
                  Start ({formatMetricVal(firstVal)})
                </span>
              )}
              {trendCoords && (
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-3.5 border-t border-dashed"
                    style={{ borderColor: strokeColor }}
                    aria-hidden="true"
                  />
                  Dlouhodobý trend
                </span>
              )}
              {activeSeries.hasSupportProgression && (
                <>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#FBBF24]" aria-hidden="true" />
                    Opora
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#38BDF8]" aria-hidden="true" />
                    Lehká
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#4ADE80]" aria-hidden="true" />
                    Volně
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Tapped session detail strip with prev/next steppers for dense 2-month series */}
          <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5 text-xs">
            <div className="min-w-0 space-y-0.5">
              <div className="font-semibold text-[#E6E9ED]">
                {formatCzShortDate(activePoint.date)}
                {activePoint.supportLevel
                  ? ` · ${getSupportLevelLabel(activePoint.supportLevel)}`
                  : ''}
              </div>
              <div className="font-mono-tabular text-[11px] sm:text-xs text-[#CBD5E1]">
                {activePoint.maxWeightKg > 0
                  ? `Max +${String(activePoint.maxWeightKg).replace('.', ',')} kg (prům. +${String(activePoint.avgWeightKg).replace('.', ',')} kg) · `
                  : ''}
                {activePoint.totalReps} opak. ({activePoint.completedSets} série, nej{' '}
                {activePoint.bestSetReps})
                {activePoint.volumeKg > 0 ? ` · Objem ${activePoint.volumeKg} kg` : ''} · RIR{' '}
                {String(activePoint.avgRir).replace('.', ',')}
              </div>
            </div>

            {points.length >= 2 && (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={activePointIdx <= 0}
                  onClick={() => setSelectedPointIdx(Math.max(0, activePointIdx - 1))}
                  aria-label="Předchozí trénink v grafu"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#171B1F] border border-white/[0.07] text-[#CBD5E1] disabled:opacity-35 hover:text-white"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={activePointIdx >= points.length - 1}
                  onClick={() =>
                    setSelectedPointIdx(Math.min(points.length - 1, activePointIdx + 1))
                  }
                  aria-label="Následující trénink v grafu"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#171B1F] border border-white/[0.07] text-[#CBD5E1] disabled:opacity-35 hover:text-white"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

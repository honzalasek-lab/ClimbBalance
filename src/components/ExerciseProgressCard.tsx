import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import sportHomeWorkoutImg from '../assets/images/sport_home_mat_1796246279932.jpg';
import { WorkoutEntry } from '../types/training';
import {
  computeHomeExerciseProgress,
  formatCzShortDate,
  getSupportLevelLabel,
} from '../utils/calculations';

interface ExerciseProgressCardProps {
  workouts: WorkoutEntry[];
  periodDays: 7 | 30 | 90 | 365;
  onSwitchPeriod: (days: 7 | 30 | 90 | 365) => void;
}

type ProgressMetricMode = 'weight' | 'reps';

export const ExerciseProgressCard: React.FC<ExerciseProgressCardProps> = ({
  workouts,
  periodDays,
  onSwitchPeriod,
}) => {
  const seriesList = useMemo(
    () => computeHomeExerciseProgress(workouts, periodDays),
    [workouts, periodDays]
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

  const periodLabel =
    periodDays === 365 ? 'za poslední rok' : `za posledních ${periodDays} dní`;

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
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#E6E9ED]">
                Progres v domácím cvičení
              </h2>
              <p className="text-xs text-[#9BA3AF]">Váhy, opakování a provedení {periodLabel}</p>
            </div>
          </div>
          <div className="rounded-2xl bg-[#111518]/85 backdrop-blur-sm border border-white/[0.06] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#9BA3AF]">
              V období {periodLabel} nejsou dokončené série domácího silového tréninku.
            </p>
            {periodDays < 90 && (
              <button
                type="button"
                onClick={() => onSwitchPeriod(periodDays < 30 ? 30 : 90)}
                className="min-h-[38px] shrink-0 rounded-xl bg-[#1E252D] px-3 text-xs font-semibold text-[#A8C7FA] hover:bg-[#27303A]"
              >
                Zobrazit {periodDays < 30 ? '30 dní' : '90 dní'}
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

  const getValue = (p: (typeof points)[number]) =>
    metricMode === 'weight' ? p.maxWeightKg : p.totalReps;

  const values = points.map(getValue);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const span = Math.max(metricMode === 'weight' ? 2 : 4, rawMax - rawMin);
  const yMin = Math.max(0, Math.floor(rawMin - span * 0.25));
  const yMax = Math.ceil(rawMax + span * 0.2);
  const ySpan = Math.max(1, yMax - yMin);

  const deltaVal = metricMode === 'weight' ? activeSeries.deltaWeightKg : activeSeries.deltaTotalReps;
  const pctChange =
    hasComparison && getValue(first) > 0
      ? Math.round((deltaVal / getValue(first)) * 100)
      : null;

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
      : '#A8C7FA';

  const getSupportDotColor = (lvl?: string) => {
    if (lvl === 'unassisted') return '#4ADE80';
    if (lvl === 'light_support') return '#A8C7FA';
    if (lvl === 'assisted') return '#FBBF24';
    return strokeColor;
  };

  // SVG coordinate space
  const svgW = 340;
  const svgH = 148;
  const padL = 34;
  const padR = 16;
  const padT = 22;
  const padB = 26;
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

  const yTicks = [yMin, Number(((yMin + yMax) / 2).toFixed(1)), yMax];

  const formatMetricVal = (v: number) =>
    metricMode === 'weight' ? `${String(v).replace('.', ',')} kg` : `${v}`;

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
    <section className={`relative overflow-hidden rounded-3xl border p-4 sm:p-5 transition-colors ${cardTone}`}>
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

      <div className="relative z-10 space-y-4">
      {/* Header + 2-mode metric switch */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#E6E9ED]">
            Progres v domácím cvičení
          </h2>
          <p className="text-xs text-[#CBD5E1]/80">Srovnání {periodLabel}</p>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#111518] p-1 border border-white/[0.06]">
          <button
            type="button"
            onClick={() => setMetricMode('weight')}
            className={`min-h-[34px] rounded-lg px-3 text-xs font-medium transition-colors ${
              metricMode === 'weight'
                ? 'bg-[#A8C7FA] text-[#062E6F] font-semibold'
                : 'text-[#9BA3AF] hover:text-[#E6E9ED]'
            }`}
          >
            Zátěž (+ kg)
          </button>
          <button
            type="button"
            onClick={() => setMetricMode('reps')}
            className={`min-h-[34px] rounded-lg px-3 text-xs font-medium transition-colors ${
              metricMode === 'reps'
                ? 'bg-[#A8C7FA] text-[#062E6F] font-semibold'
                : 'text-[#9BA3AF] hover:text-[#E6E9ED]'
            }`}
          >
            Opakování
          </button>
        </div>
      </div>

      {/* Exercise selector */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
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

      {/* Clear Delta Headline ("Aha, za období jsem se zlepšil o tolik a tolik") */}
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
                  : 'bg-[#A8C7FA]/20 text-[#A8C7FA]'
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
                    activeSeries.deltaWeightKg !== 0 ? (
                      <>
                        {activeSeries.deltaWeightKg > 0 ? '+' : ''}
                        {String(activeSeries.deltaWeightKg).replace('.', ',')} kg
                        {pctChange !== null ? ` (${pctChange > 0 ? '+' : ''}${pctChange} %)` : ''}
                      </>
                    ) : supportChanged ? (
                      `Posun opory: ${getSupportLevelLabel(first.supportLevel)} → ${getSupportLevelLabel(latest.supportLevel)}`
                    ) : (
                      'Zátěž stejná'
                    )
                  ) : activeSeries.deltaTotalReps !== 0 ? (
                    <>
                      {activeSeries.deltaTotalReps > 0 ? '+' : ''}
                      {activeSeries.deltaTotalReps} opak. celkem
                      {pctChange !== null ? ` (${pctChange > 0 ? '+' : ''}${pctChange} %)` : ''}
                    </>
                  ) : supportChanged ? (
                    `Posun opory: ${getSupportLevelLabel(first.supportLevel)} → ${getSupportLevelLabel(latest.supportLevel)}`
                  ) : (
                    'Stejný počet opakování'
                  )}
                </div>

                <div className="text-xs text-[#9BA3AF] font-mono-tabular">
                  {formatCzShortDate(first.date)} → {formatCzShortDate(latest.date)} ·{' '}
                  {metricMode === 'weight'
                    ? `+${String(first.maxWeightKg).replace('.', ',')} → +${String(latest.maxWeightKg).replace('.', ',')} kg`
                    : `${first.totalReps} → ${latest.totalReps} opak. (nej série ${first.bestSetReps} → ${latest.bestSetReps})`}
                  {supportChanged
                    ? ` · ${getSupportLevelLabel(first.supportLevel)} → ${getSupportLevelLabel(latest.supportLevel)}`
                    : ''}
                </div>
              </>
            )}
          </div>
        </div>

        {hasComparison && activeSeries.deltaVolumeKg > 0 && metricMode === 'weight' && (
          <div className="text-right font-mono-tabular shrink-0">
            <div className="text-[10px] text-[#9BA3AF]">Práce navíc</div>
            <div className="text-xs font-semibold text-[#4ADE80]">
              +{activeSeries.deltaVolumeKg} kg objemu
            </div>
          </div>
        )}
      </div>

      {/* Interactive SVG Line & Area Chart */}
      <div className="rounded-2xl bg-[#0E1113]/85 backdrop-blur-sm border border-white/[0.07] p-3 space-y-2">
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-40 overflow-visible">
          <defs>
            <linearGradient id="exProgressGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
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
                  stroke="rgba(255,255,255,0.08)"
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

          {/* Area fill */}
          {areaPath && <path d={areaPath} fill="url(#exProgressGrad)" />}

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

          {/* Clickable Data Points */}
          {coords.map((c, idx) => {
            const isSelected = activePointIdx === idx;
            const pointColor = activeSeries.hasSupportProgression
              ? getSupportDotColor(c.point.supportLevel)
              : strokeColor;
            return (
              <g
                key={`${c.point.workoutId}-${idx}`}
                onClick={() => setSelectedPointIdx(idx)}
                className="cursor-pointer"
              >
                {/* Invisible generous tap target */}
                <circle cx={c.x} cy={c.y} r="14" fill="transparent" />
                {isSelected && (
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r="8"
                    fill={pointColor}
                    fillOpacity="0.24"
                  />
                )}
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isSelected ? 5.5 : 4.5}
                  fill={pointColor}
                  stroke={isSelected ? '#E6E9ED' : '#111518'}
                  strokeWidth="2"
                />
                {(points.length <= 7 || isSelected || idx === 0 || idx === points.length - 1) && (
                  <text
                    x={c.x}
                    y={c.y - 9}
                    textAnchor="middle"
                    fill={isSelected ? '#E6E9ED' : '#CBD5E1'}
                    fontSize="9.5"
                    fontWeight={isSelected ? '700' : '500'}
                    className="font-mono-tabular"
                  >
                    {formatMetricVal(c.val)}
                  </text>
                )}
                {(points.length <= 7 || idx === 0 || idx === points.length - 1 || isSelected) && (
                  <text
                    x={c.x}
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

        {activeSeries.hasSupportProgression && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#9BA3AF] pt-0.5">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#FBBF24]" aria-hidden="true" />
              S oporou
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#A8C7FA]" aria-hidden="true" />
              Lehká opora
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#4ADE80]" aria-hidden="true" />
              Bez opory
            </span>
          </div>
        )}

        {/* Tapped session detail strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2 text-xs">
          <span className="font-medium text-[#E6E9ED]">
            {formatCzShortDate(activePoint.date)}
            {activePoint.supportLevel
              ? ` · ${getSupportLevelLabel(activePoint.supportLevel)}`
              : ''}
          </span>
          <span className="font-mono-tabular text-[#CBD5E1]">
            {activePoint.maxWeightKg > 0
              ? `Max +${String(activePoint.maxWeightKg).replace('.', ',')} kg · `
              : ''}
            {activePoint.totalReps} opak. ({activePoint.completedSets} série, nej{' '}
            {activePoint.bestSetReps}) · RIR {String(activePoint.avgRir).replace('.', ',')}
          </span>
        </div>
      </div>
      </div>
    </section>
  );
};

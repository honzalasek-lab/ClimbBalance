import React, { useEffect, useRef, useState } from 'react';
import { Info } from 'lucide-react';
import { triggerDetentFeedback, unlockAudio } from '../utils/hapticsAndAudio';

interface RpeSliderControlProps {
  value: number;
  onChange: (next: number) => void;
  durationMin?: number;
  label?: string;
  compact?: boolean;
  hapticsEnabled?: boolean;
  soundEnabled?: boolean;
}

function getRpeMeta(rpe: number): {
  label: string;
  barColor: string;
  textColor: string;
  ringColor: string;
} {
  if (rpe <= 3) {
    return {
      label: 'Lehké · regenerační',
      barColor: '#22C55E',
      textColor: 'text-emerald-700 dark:text-[#4ADE80]',
      ringColor: 'ring-emerald-500/35',
    };
  }
  if (rpe <= 6) {
    return {
      label: 'Střední · kontrolované',
      barColor: '#3B82F6',
      textColor: 'text-blue-700 dark:text-[#A8C7FA]',
      ringColor: 'ring-blue-500/35',
    };
  }
  if (rpe <= 8) {
    return {
      label: 'Náročné · silný stimul',
      barColor: '#F59E0B',
      textColor: 'text-amber-700 dark:text-[#FBBF24]',
      ringColor: 'ring-amber-500/35',
    };
  }
  return {
    label: rpe === 9 ? 'Velmi těžké · téměř max' : 'Maximum · na doraz',
    barColor: '#EF4444',
    textColor: 'text-red-600 dark:text-[#F87171]',
    ringColor: 'ring-red-500/35',
  };
}

export const RpeSliderControl: React.FC<RpeSliderControlProps> = ({
  value,
  onChange,
  durationMin,
  label = 'Náročnost (RPE)',
  compact = false,
  hapticsEnabled = true,
  soundEnabled = true,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const lastValueRef = useRef<number>(value);
  const [isDragging, setIsDragging] = useState(false);
  const [showRpeGuide, setShowRpeGuide] = useState(false);

  useEffect(() => {
    lastValueRef.current = value;
  }, [value]);

  const commitStep = (raw: number) => {
    const snapped = Math.max(1, Math.min(10, Math.round(raw)));
    if (snapped !== lastValueRef.current) {
      lastValueRef.current = snapped;
      triggerDetentFeedback(hapticsEnabled, soundEnabled);
      onChange(snapped);
    }
  };

  const updateFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    commitStep(1 + ratio * 9);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    unlockAudio();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore unsupported pointer capture
    }
    setIsDragging(true);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      unlockAudio();
      commitStep(value - 1);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      unlockAudio();
      commitStep(value + 1);
    }
  };

  const meta = getRpeMeta(value);
  const pct = ((value - 1) / 9) * 100;
  const computedAu = durationMin ? Math.round(durationMin * value) : null;

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2.5'}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 min-w-0">
          <span className="text-xs sm:text-[13px] font-semibold text-ink truncate">
            {label}
          </span>
          {!compact && (
            <button
              type="button"
              onClick={() => setShowRpeGuide((v) => !v)}
              aria-label="Co znamená škála RPE"
              className="min-h-[34px] min-w-[34px] -my-1.5 flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-elevated/60 shrink-0"
            >
              <Info className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-baseline gap-2 font-mono-tabular shrink-0">
          <span className={`text-[11px] sm:text-xs font-semibold ${meta.textColor}`}>
            {compact ? meta.label.split(' · ')[0] : meta.label}
          </span>
          <span className={`${compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'} font-bold text-ink`}>
            {value}
            <span className="text-xs font-medium text-ink-muted">/10</span>
          </span>
        </div>
      </div>

      {!compact && showRpeGuide && (
        <div className="rounded-xl bg-inset border border-line px-3 py-2 text-[11px] text-ink-secondary leading-relaxed">
          <span className="text-emerald-700 dark:text-[#4ADE80] font-semibold">1–3</span> lehké ·{' '}
          <span className="text-blue-700 dark:text-[#A8C7FA] font-semibold">4–6</span> střední ·{' '}
          <span className="text-amber-700 dark:text-[#FBBF24] font-semibold">7–8</span> náročné (rezerva 1–2 op.) ·{' '}
          <span className="text-red-600 dark:text-[#F87171] font-semibold">9–10</span> na doraz.
          {computedAu !== null && (
            <span className="text-ink-muted"> · Aktuální zátěž: {computedAu} AU.</span>
          )}
        </div>
      )}

      {/* Tactile 10-step Detent Slider Track */}
      <div
        className={`rounded-2xl bg-inset border border-line-strong ${
          compact ? 'px-3 pt-2 pb-1.5 space-y-1' : 'px-3.5 pt-3 pb-2.5 space-y-2'
        }`}
      >
        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-label={`${label} od 1 do 10`}
          aria-valuemin={1}
          aria-valuemax={10}
          aria-valuenow={value}
          aria-valuetext={`RPE ${value} z 10 – ${meta.label}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onKeyDown={handleKeyDown}
          className={`relative ${
            compact ? 'h-9' : 'h-11'
          } flex items-center touch-none select-none cursor-grab active:cursor-grabbing focus:outline-none`}
        >
          {/* Base rail */}
          <div className={`w-full ${compact ? 'h-2.5' : 'h-3'} rounded-full bg-elevated overflow-hidden relative`}>
            <div
              className="h-full rounded-full transition-[width,background-color] duration-100"
              style={{ width: `${pct}%`, backgroundColor: meta.barColor }}
            />
          </div>

          {/* 10 Crisp Detent Notches */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 flex items-center justify-between px-[1px]"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((stepNum) => {
              const reached = stepNum <= value;
              return (
                <span
                  key={stepNum}
                  className={`${compact ? 'h-1.5 w-1.5' : 'h-2 w-2'} rounded-full transition-colors ${
                    reached ? 'bg-white/80 dark:bg-[#0E1113]/75' : 'bg-ink-muted/40'
                  }`}
                />
              );
            })}
          </div>

          {/* Grabbable Tactile Thumb with Current Number */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 ${
              compact ? 'h-7 w-7 text-[11px]' : 'h-8 w-8 text-xs'
            } rounded-full border-2 border-surface shadow-lg flex items-center justify-center font-mono-tabular font-bold text-white transition-transform duration-100 ${
              isDragging ? `scale-115 ring-4 ${meta.ringColor}` : ''
            }`}
            style={{ left: `${pct}%`, backgroundColor: meta.barColor }}
          >
            {value}
          </div>
        </div>

        {/* Direct-tap 1–10 Scale Steps underneath */}
        <div className="grid grid-cols-10 gap-0.5">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((stepNum) => {
            const active = value === stepNum;
            return (
              <button
                key={stepNum}
                type="button"
                onClick={() => {
                  unlockAudio();
                  commitStep(stepNum);
                }}
                aria-label={`Nastavit RPE ${stepNum}`}
                className={`${
                  compact ? 'min-h-[28px] text-[11px]' : 'min-h-[34px] text-xs'
                } rounded-lg font-mono-tabular transition-colors ${
                  active
                    ? 'bg-accent text-accent-fg font-bold'
                    : 'text-ink-muted hover:text-ink hover:bg-elevated/60'
                }`}
              >
                {stepNum}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

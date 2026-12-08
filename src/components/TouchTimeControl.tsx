import React, { useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import {
  triggerDetentFeedback,
  triggerHaptic,
  unlockAudio,
} from '../utils/hapticsAndAudio';

interface TouchTimeControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  sliderStep?: number;
  unit: string;
  presets: number[];
  hapticsEnabled?: boolean;
  soundEnabled?: boolean;
  onChange: (next: number) => void;
  formatValue?: (val: number) => string;
  formatPreset?: (val: number) => string;
  subtitle?: string;
  compact?: boolean;
}

export const TouchTimeControl: React.FC<TouchTimeControlProps> = ({
  label,
  value,
  min,
  max,
  step,
  sliderStep = 0.5,
  unit,
  presets,
  hapticsEnabled = true,
  soundEnabled = true,
  onChange,
  formatValue,
  formatPreset,
  subtitle,
  compact = false,
}) => {
  const lastValueRef = useRef<number>(value);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    lastValueRef.current = value;
  }, [value]);

  const snapAndClamp = (val: number, activeStep: number) => {
    const clamped = Math.max(min, Math.min(max, val));
    const snapped = Math.round((clamped - min) / activeStep) * activeStep + min;
    const finalClamped = Math.max(min, Math.min(max, snapped));
    return Number(finalClamped.toFixed(1));
  };

  const handleStepChange = (nextRaw: number, activeStep: number) => {
    const next = snapAndClamp(nextRaw, activeStep);
    if (Math.abs(next - lastValueRef.current) >= 0.01) {
      lastValueRef.current = next;
      triggerDetentFeedback(hapticsEnabled, soundEnabled);
      onChange(next);
    }
  };

  const updateFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const raw = min + ratio * (max - min);
    handleStepChange(raw, sliderStep);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    unlockAudio();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported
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
      handleStepChange(value - sliderStep, sliderStep);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      handleStepChange(value + sliderStep, sliderStep);
    }
  };

  const displayText = formatValue
    ? formatValue(value)
    : `${String(value).replace('.', ',')} ${unit}`;

  const pct = max > min ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100)) : 0;

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2.5'}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs sm:text-sm font-semibold text-ink">{label}</span>
        <div className="flex items-center gap-2">
          {subtitle && (
            <span className="font-mono-tabular text-xs text-ink-muted">{subtitle}</span>
          )}
          <span className="font-mono-tabular text-sm sm:text-base font-bold text-accent">
            {displayText}
          </span>
        </div>
      </div>

      {/* Stepper + Pointer-Captured Touch Slider (0.5 step + cvak-cvak detent) */}
      <div
        className={`flex items-center gap-2.5 rounded-2xl bg-inset border border-line-strong ${
          compact ? 'px-2 py-1.5' : 'px-2.5 py-2'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            unlockAudio();
            handleStepChange(value - step, step);
          }}
          aria-label={`Snížit ${label}`}
          className={`${
            compact ? 'min-h-[38px] min-w-[38px]' : 'min-h-[42px] min-w-[42px]'
          } flex items-center justify-center rounded-xl bg-elevated text-ink hover:bg-elevated-hover active:scale-95 transition-transform`}
        >
          <Minus className="w-4 h-4" />
        </button>

        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onKeyDown={handleKeyDown}
          className={`relative flex-1 ${
            compact ? 'h-9' : 'h-11'
          } flex items-center touch-none select-none cursor-grab active:cursor-grabbing focus:outline-none`}
        >
          {/* Subtle notched rail */}
          <div className="w-full h-2.5 rounded-full bg-elevated overflow-hidden relative">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-75"
              style={{ width: `${pct}%` }}
            />
          </div>

          {/* Grabbable Thumb */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 ${
              compact ? 'h-5 w-5' : 'h-6 w-6'
            } rounded-full bg-accent border-2 border-surface shadow-lg transition-transform duration-75 ${
              isDragging ? 'scale-125 ring-4 ring-accent/30' : ''
            }`}
            style={{ left: `${pct}%` }}
          />
        </div>

        <button
          type="button"
          onClick={() => {
            unlockAudio();
            handleStepChange(value + step, step);
          }}
          aria-label={`Zvýšit ${label}`}
          className={`${
            compact ? 'min-h-[38px] min-w-[38px]' : 'min-h-[42px] min-w-[42px]'
          } flex items-center justify-center rounded-xl bg-elevated text-ink hover:bg-elevated-hover active:scale-95 transition-transform`}
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Quick 1-tap Presets */}
      <div className="flex flex-wrap gap-1.5">
        {presets.map((p) => {
          const active = Math.abs(value - p) < 0.01;
          return (
            <button
              key={p}
              type="button"
              onClick={() => {
                triggerHaptic('tap', hapticsEnabled);
                lastValueRef.current = p;
                onChange(p);
              }}
              className={`${
                compact ? 'min-h-[34px]' : 'min-h-[36px]'
              } flex-1 min-w-[46px] rounded-xl px-2 font-mono-tabular text-xs font-semibold transition-colors ${
                active
                  ? 'bg-accent text-accent-fg shadow-sm'
                  : 'bg-inset text-ink-secondary border border-line hover:text-ink hover:border-line-strong'
              }`}
            >
              {formatPreset ? formatPreset(p) : `${String(p).replace('.', ',')} ${unit}`}
            </button>
          );
        })}
      </div>
    </div>
  );
};



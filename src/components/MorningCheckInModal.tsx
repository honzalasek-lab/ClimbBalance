import React, { useState } from 'react';
import { X } from 'lucide-react';
import { SYMPTOM_AREA_LABELS } from '../data/physiology';
import {
  AffectedAreaEntry,
  BodyPartSymptomArea,
  MorningCheckIn,
  MorningStatus,
} from '../types/training';
import { getTodayDateStr } from '../utils/calculations';
import { TouchTimeControl } from './TouchTimeControl';

interface MorningCheckInModalProps {
  existingToday: MorningCheckIn | null;
  defaultSleepHours: number;
  defaultFatigue: number;
  hapticsEnabled?: boolean;
  soundEnabled?: boolean;
  onSave: (checkIn: MorningCheckIn) => void;
  onClose: () => void;
}

const ORDERED_AREAS: BodyPartSymptomArea[] = [
  'fingers',
  'forearms_tendon',
  'wrists',
  'elbows',
  'shoulders',
  'knees',
  'achilles',
  'muscles_other',
];

export const MorningCheckInModal: React.FC<MorningCheckInModalProps> = ({
  existingToday,
  defaultSleepHours,
  defaultFatigue,
  hapticsEnabled = true,
  soundEnabled = true,
  onSave,
  onClose,
}) => {
  const [status, setStatus] = useState<MorningStatus>(existingToday?.status ?? 'ok');
  const [affectedAreas, setAffectedAreas] = useState<AffectedAreaEntry[]>(
    existingToday?.affectedAreas ?? []
  );
  const [fatigue, setFatigue] = useState<number>(existingToday?.fatigue ?? defaultFatigue ?? 2);
  const [sleepHours, setSleepHours] = useState<number>(
    existingToday?.sleepHours ?? defaultSleepHours ?? 7.5
  );
  const [note, setNote] = useState<string>(existingToday?.note ?? '');
  const [areaValidationError, setAreaValidationError] = useState<boolean>(false);

  const handleStatusSelect = (next: MorningStatus) => {
    setStatus(next);
    setAreaValidationError(false);
    if (next === 'ok') {
      setAffectedAreas([]);
    }
  };

  const toggleArea = (area: BodyPartSymptomArea) => {
    setAreaValidationError(false);
    setAffectedAreas((prev) => {
      const exists = prev.find((a) => a.area === area);
      if (exists) {
        return prev.filter((a) => a.area !== area);
      }
      return [
        ...prev,
        { area, severity: status === 'pain' ? 'pain' : 'sensitive' },
      ];
    });
  };

  const toggleAreaSeverity = (area: BodyPartSymptomArea) => {
    setAffectedAreas((prev) =>
      prev.map((item) =>
        item.area === area
          ? { ...item, severity: item.severity === 'pain' ? 'sensitive' : 'pain' }
          : item
      )
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (status !== 'ok' && affectedAreas.length === 0) {
      setAreaValidationError(true);
      return;
    }

    const finalStatus: MorningStatus =
      affectedAreas.some((a) => a.severity === 'pain')
        ? 'pain'
        : affectedAreas.length > 0
          ? 'sensitive'
          : 'ok';

    const entry: MorningCheckIn = {
      id: existingToday?.id || `ci-${Date.now()}`,
      date: getTodayDateStr(),
      timestamp: Date.now(),
      status: finalStatus,
      affectedAreas: finalStatus === 'ok' ? [] : affectedAreas,
      fatigue,
      sleepHours: Number(sleepHours) || defaultSleepHours || 7.5,
      note: note.trim() || undefined,
    };

    onSave(entry);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm overscroll-contain"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[92dvh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl bg-surface border border-line-strong text-ink shadow-2xl"
      >
        <div className="px-5 pt-3 pb-3 border-b border-line shrink-0 space-y-2">
          <div className="mx-auto h-1.5 w-10 rounded-full bg-line-strong sm:hidden" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-ink-muted">Ranní kontrola · předvyplněno z Nastavení</p>
              <h3 className="text-lg sm:text-xl font-bold text-ink">Jak se dnes cítíš?</h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Zavřít"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-elevated text-ink hover:bg-elevated-hover transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4">
          {/* Step 1: Status */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleStatusSelect('ok')}
              className={`min-h-[46px] rounded-2xl px-2.5 py-2 text-xs sm:text-sm font-bold transition-colors ${
                status === 'ok'
                  ? 'bg-emerald-600 text-white dark:bg-[#22C55E] dark:text-[#052E16] shadow-sm'
                  : 'bg-inset text-ink-secondary border border-line'
              }`}
            >
              Vše OK
            </button>
            <button
              type="button"
              onClick={() => handleStatusSelect('sensitive')}
              className={`min-h-[46px] rounded-2xl px-2.5 py-2 text-xs sm:text-sm font-bold transition-colors ${
                status === 'sensitive'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'bg-inset text-ink-secondary border border-line'
              }`}
            >
              Citlivé
            </button>
            <button
              type="button"
              onClick={() => handleStatusSelect('pain')}
              className={`min-h-[46px] rounded-2xl px-2.5 py-2 text-xs sm:text-sm font-bold transition-colors ${
                status === 'pain'
                  ? 'bg-[#EF4444] text-white shadow-sm'
                  : 'bg-inset text-ink-secondary border border-line'
              }`}
            >
              Něco bolí
            </button>
          </div>

          {/* Conditional Multi-select areas */}
          {status !== 'ok' && (
            <div
              className={`space-y-2.5 rounded-2xl bg-inset border p-3.5 transition-colors ${
                areaValidationError ? 'border-[#EF4444]' : 'border-line'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>Vyber oblasti (možno více)</span>
                <span>Klepnutím přepneš Citl. / Bolí</span>
              </div>
              {areaValidationError && (
                <p className="text-xs font-medium text-red-600 dark:text-[#F87171]">
                  Vyber alespoň jednu oblast, která je citlivá nebo bolí (aby se promítla do mapy šlach).
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                {ORDERED_AREAS.map((area) => {
                  const selected = affectedAreas.find((a) => a.area === area);
                  return (
                    <div key={area} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => toggleArea(area)}
                        className={`min-h-[42px] flex-1 rounded-xl px-3 text-left text-xs font-medium transition-colors ${
                          selected
                            ? selected.severity === 'pain'
                              ? 'bg-red-500/15 border border-red-500 text-red-700 dark:text-[#FECACA]'
                              : 'bg-amber-500/15 border border-amber-500 text-amber-800 dark:text-[#FDE68A]'
                            : 'bg-surface border border-line text-ink-secondary'
                        }`}
                      >
                        {SYMPTOM_AREA_LABELS[area]}
                      </button>
                      {selected && (
                        <button
                          type="button"
                          onClick={() => toggleAreaSeverity(area)}
                          className={`min-h-[42px] px-2.5 rounded-xl text-[11px] font-semibold ${
                            selected.severity === 'pain'
                              ? 'bg-[#EF4444] text-white'
                              : 'bg-amber-500 text-slate-950'
                          }`}
                        >
                          {selected.severity === 'pain' ? 'Bolí' : 'Citl.'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Fatigue 1-5 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink font-semibold">Celková ranní únava</span>
              <span className="font-mono-tabular text-xs text-ink-muted">
                {fatigue} / 5 ({fatigue <= 2 ? 'nízká' : fatigue === 3 ? 'střední' : 'vysoká'})
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setFatigue(val)}
                  className={`min-h-[42px] rounded-xl font-mono-tabular text-sm font-semibold transition-colors ${
                    fatigue === val
                      ? 'bg-accent text-accent-fg shadow-sm'
                      : 'bg-inset text-ink-secondary border border-line'
                  }`}
                >
                  {val}
                </button>
              ))}
            </div>
          </div>

          {/* Keyboard-free Sleep Picker */}
          <TouchTimeControl
            label="Délka spánku"
            value={sleepHours}
            min={4}
            max={11}
            step={0.5}
            sliderStep={0.5}
            unit="h"
            presets={[6, 6.5, 7, 7.5, 8, 8.5]}
            hapticsEnabled={hapticsEnabled}
            soundEnabled={soundEnabled}
            onChange={setSleepHours}
            formatPreset={(v) => `${String(v).replace('.', ',')}h`}
          />

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Nepovinná ranní poznámka…"
            className="min-h-[42px] w-full rounded-xl bg-inset border border-line-strong px-3.5 text-sm text-ink placeholder:text-ink-muted"
          />
        </div>

        <div className="px-5 py-3 pb-[max(14px,env(safe-area-inset-bottom))] border-t border-line bg-surface shrink-0">
          <button
            type="submit"
            className="w-full min-h-[48px] rounded-2xl bg-accent text-accent-fg font-bold text-base hover:bg-accent-hover shadow-sm active:scale-[0.99] transition-all"
          >
            Uložit ranní check-in
          </button>
        </div>
      </form>
    </div>
  );
};

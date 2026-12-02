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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#171B1F] border border-white/[0.1] p-5 pb-7 text-[#E6E9ED] space-y-5"
      >
        <div className="mx-auto h-1.5 w-10 rounded-full bg-white/20 sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-[#9BA3AF]">Ranní kontrola · předvyplněno z Nastavení</p>
            <h3 className="text-xl font-bold">Jak se dnes cítíš?</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zavřít"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-[#222830] text-[#E6E9ED]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step 1: Status */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => handleStatusSelect('ok')}
            className={`min-h-[48px] rounded-2xl px-3 py-2.5 text-sm font-semibold transition-colors ${
              status === 'ok'
                ? 'bg-[#22C55E] text-[#052E16]'
                : 'bg-[#111518] text-[#CBD5E1] border border-white/[0.07]'
            }`}
          >
            Všechno v pořádku
          </button>
          <button
            type="button"
            onClick={() => handleStatusSelect('sensitive')}
            className={`min-h-[48px] rounded-2xl px-3 py-2.5 text-sm font-semibold transition-colors ${
              status === 'sensitive'
                ? 'bg-[#F59E0B] text-[#271500]'
                : 'bg-[#111518] text-[#CBD5E1] border border-white/[0.07]'
            }`}
          >
            Něco je citlivé
          </button>
          <button
            type="button"
            onClick={() => handleStatusSelect('pain')}
            className={`min-h-[48px] rounded-2xl px-3 py-2.5 text-sm font-semibold transition-colors ${
              status === 'pain'
                ? 'bg-[#EF4444] text-white'
                : 'bg-[#111518] text-[#CBD5E1] border border-white/[0.07]'
            }`}
          >
            Něco bolí
          </button>
        </div>

        {/* Conditional Multi-select areas */}
        {status !== 'ok' && (
          <div
            className={`space-y-2.5 rounded-2xl bg-[#111518] border p-3.5 transition-colors ${
              areaValidationError ? 'border-[#EF4444]' : 'border-white/[0.06]'
            }`}
          >
            <div className="flex items-center justify-between text-xs text-[#9BA3AF]">
              <span>Vyber oblasti (možno více)</span>
              <span>Klepnutím přepneš Citl. / Bolí</span>
            </div>
            {areaValidationError && (
              <p className="text-xs font-medium text-[#F87171]">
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
                      className={`min-h-[44px] flex-1 rounded-xl px-3 text-left text-xs font-medium transition-colors ${
                        selected
                          ? selected.severity === 'pain'
                            ? 'bg-[#EF4444]/20 border border-[#EF4444] text-[#FECACA]'
                            : 'bg-[#F59E0B]/20 border border-[#F59E0B] text-[#FDE68A]'
                          : 'bg-[#171B1F] border border-white/[0.06] text-[#CBD5E1]'
                      }`}
                    >
                      {SYMPTOM_AREA_LABELS[area]}
                    </button>
                    {selected && (
                      <button
                        type="button"
                        onClick={() => toggleAreaSeverity(area)}
                        className={`min-h-[44px] px-2.5 rounded-xl text-[11px] font-semibold ${
                          selected.severity === 'pain'
                            ? 'bg-[#EF4444] text-white'
                            : 'bg-[#F59E0B] text-[#271500]'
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
            <span className="text-[#CBD5E1] font-medium">Celková ranní únava</span>
            <span className="font-mono-tabular text-xs text-[#9BA3AF]">
              {fatigue} / 5 ({fatigue <= 2 ? 'nízká' : fatigue === 3 ? 'střední' : 'vysoká'})
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setFatigue(val)}
                className={`min-h-[44px] rounded-xl font-mono-tabular text-sm font-semibold transition-colors ${
                  fatigue === val
                    ? 'bg-[#A8C7FA] text-[#062E6F]'
                    : 'bg-[#111518] text-[#CBD5E1] border border-white/[0.06]'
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
          className="min-h-[44px] w-full rounded-xl bg-[#111518] border border-white/[0.08] px-3.5 text-sm text-[#E6E9ED] placeholder:text-[#64748B]"
        />

        <button
          type="submit"
          className="w-full min-h-[48px] rounded-2xl bg-[#A8C7FA] text-[#062E6F] font-semibold text-base hover:bg-[#BED6FB]"
        >
          Uložit ranní check-in
        </button>
      </form>
    </div>
  );
};

import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  GraduationCap,
  Info,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { AI_PROVIDER_OPTIONS, getSafeExternalUrl } from '../data/aiProviders';
import { PWAInstallButton } from './PWAInstallButton';
import {
  DEFAULT_SETTINGS,
  DEFAULT_SPORT_COEFFICIENTS,
  EXERCISE_LIBRARY,
  MOVEMENT_PATTERN_LABELS,
  MUSCLE_META,
  SUPPLEMENT_CATALOG,
} from '../data/physiology';
import {
  AiProviderId,
  AppDataState,
  AppSettings,
  MovementPattern,
  MuscleGroupId,
  SportType,
} from '../types/training';
import {
  getEffectiveExerciseCoefficients,
  getEffectiveSportCoefficients,
  getSportLabel,
  sanitizeAndMigrateState,
} from '../utils/calculations';
import { TouchTimeControl } from './TouchTimeControl';
import { triggerHaptic } from '../utils/hapticsAndAudio';

interface SettingsTabProps {
  state: AppDataState;
  onUpdateSettings: (next: AppSettings) => void;
  onImportState: (imported: AppDataState) => void;
  onOpenScienceModal: () => void;
  onLoadDemoWeek: () => void;
  onResetAllData: () => void;
  highlightAiSetup?: boolean;
  onDismissAiSetupHighlight?: () => void;
  onOpenAiConsultAfterSetup?: () => void;
}

const PATTERNS: MovementPattern[] = ['push', 'pull', 'legs', 'core', 'hang', 'grip'];
const SPORTS: SportType[] = ['climbing', 'badminton', 'home', 'cycling'];

export const SettingsTab: React.FC<SettingsTabProps> = ({
  state,
  onUpdateSettings,
  onImportState,
  onOpenScienceModal,
  onLoadDemoWeek,
  onResetAllData,
  highlightAiSetup = false,
  onDismissAiSetupHighlight,
  onOpenAiConsultAfterSetup,
}) => {
  const { settings } = state;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showCoefficients, setShowCoefficients] = useState(false);
  const [showSupplementDetails, setShowSupplementDetails] = useState(false);
  const [showSportDefaults, setShowSportDefaults] = useState(false);
  const [showSciencePresetInfo, setShowSciencePresetInfo] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDemo, setConfirmDemo] = useState(false);

  const hasExistingData = state.workouts.length > 0 || state.checkIns.length > 0;

  const notify = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(null), 3500);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trenink-rovnovaha-zaloha-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Záloha JSON byla exportována.');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const migrated = sanitizeAndMigrateState(parsed);
        onImportState(migrated);
        notify(
          `Import úspěšný (${migrated.workouts.length} tréninků, ${migrated.checkIns.length} check-inů).`
        );
      } catch {
        notify('Chyba: Soubor není platná JSON záloha aplikace.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const updateExerciseCoeff = (exId: string, mId: MuscleGroupId, value: number) => {
    const clamped = Math.max(0, Math.min(1, Number(value) || 0));
    onUpdateSettings({
      ...settings,
      customExerciseCoefficients: {
        ...settings.customExerciseCoefficients,
        [exId]: {
          ...getEffectiveExerciseCoefficients(exId, settings),
          [mId]: clamped,
        },
      },
    });
  };

  const updateSportCoeff = (sport: SportType, mId: MuscleGroupId, value: number) => {
    const clamped = Math.max(0, Math.min(1, Number(value) || 0));
    onUpdateSettings({
      ...settings,
      customSportCoefficients: {
        ...settings.customSportCoefficients,
        [sport]: {
          ...getEffectiveSportCoefficients(sport, settings),
          [mId]: clamped,
        },
      },
    });
  };

  const resetCoefficients = () => {
    onUpdateSettings({
      ...settings,
      customExerciseCoefficients: {},
      customSportCoefficients: { ...DEFAULT_SETTINGS.customSportCoefficients },
    });
    notify('Koeficienty obnoveny na výchozí hodnoty.');
  };

  const applyScienceIdealDefaults = () => {
    triggerHaptic('success', settings.hapticsEnabled);
    onUpdateSettings({
      ...settings,
      defaultSleepHours: 8,
      defaultMorningFatigue: 2,
      defaultRestSec: 150, // 2,5 min – optimum pro složené cviky (Schoenfeld / Grgic)
      defaultSportDurations: {
        home: 40,
        climbing: 120,
        badminton: 60,
        cycling: 75,
      },
      defaultSportRpe: {
        home: 7,
        climbing: 7,
        badminton: 7,
        cycling: 6,
      },
      customExerciseCoefficients: {},
      customSportCoefficients: { ...DEFAULT_SETTINGS.customSportCoefficients },
    });
    notify('Nastaveno na ideální hodnoty dle studií (spánek 8 h, pauza 2,5 min, RPE 6–7).');
  };

  return (
    <div className="space-y-5 pb-12">
      {statusMessage && (
        <div className="rounded-2xl bg-[#1A2433] border border-[#A8C7FA]/40 px-4 py-3 text-xs font-medium text-[#A8C7FA]">
          {statusMessage}
        </div>
      )}

      <PWAInstallButton variant="card" />

      {/* AI Assistant Configuration */}
      <section
        id="ai-provider-settings"
        className={`rounded-3xl border p-5 space-y-4 transition-all ${
          highlightAiSetup
            ? 'bg-[#172130] border-[#A8C7FA]/65 ring-2 ring-[#A8C7FA]/30'
            : 'bg-[#171B1F] border-white/[0.07]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#A8C7FA]/15 text-[#A8C7FA]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#E6E9ED]">
                Konzultace s AI – volba asistenta
              </h2>
              <p className="text-xs text-[#9BA3AF]">
                Vyber jednou, jakou AI chceš používat. Tlačítko „Konzultace s AI“ pak rovnou otevře
                jen tuto zvolenou AI.
              </p>
            </div>
          </div>
        </div>

        {highlightAiSetup && (
          <div className="rounded-2xl bg-[#0E1622] border border-[#A8C7FA]/35 px-3.5 py-2.5 text-xs text-[#CBD5E1]">
            Nejprve si vyber svého asistenta níže — nastavení se uloží a příště se na něj aplikace
            už nebude ptát.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {AI_PROVIDER_OPTIONS.map((provider) => {
            const active =
              Boolean(settings.aiConfigured) &&
              (settings.preferredAiProvider ?? 'builtin_gemini') === provider.id;
            return (
              <button
                key={provider.id}
                type="button"
                onClick={() => {
                  triggerHaptic('tap', settings.hapticsEnabled);
                  onUpdateSettings({
                    ...settings,
                    preferredAiProvider: provider.id as AiProviderId,
                    aiConfigured: true,
                  });
                }}
                className={`min-h-[64px] flex items-start justify-between gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                  active
                    ? 'bg-[#1D2B3E] border-[#A8C7FA] text-[#E6E9ED]'
                    : 'bg-[#111518] border-white/[0.06] text-[#CBD5E1] hover:border-white/[0.16]'
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-sm font-semibold text-[#E6E9ED]">{provider.label}</div>
                  <p className="text-[11px] text-[#9BA3AF] leading-snug">{provider.description}</p>
                </div>
                <div
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    active
                      ? 'bg-[#A8C7FA] border-[#A8C7FA] text-[#062E6F]'
                      : 'border-white/25'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                </div>
              </button>
            );
          })}
        </div>

        {settings.preferredAiProvider === 'custom' && (
          <div className="rounded-2xl bg-[#111518] border border-white/[0.08] p-3.5 space-y-2.5">
            <div className="text-xs font-medium text-[#CBD5E1]">Nastavení vlastní AI</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={settings.customAiName ?? ''}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    aiConfigured: true,
                    customAiName: e.target.value,
                  })
                }
                placeholder="Název (např. Le Chat, Grok)"
                className="min-h-[42px] rounded-xl bg-[#0E1113] border border-white/[0.08] px-3 text-xs text-[#E6E9ED] placeholder:text-[#64748B]"
              />
              <input
                type="url"
                value={settings.customAiUrl ?? ''}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    aiConfigured: true,
                    customAiUrl: e.target.value,
                  })
                }
                placeholder="https://chat.mistral.ai"
                className="min-h-[42px] rounded-xl bg-[#0E1113] border border-white/[0.08] px-3 text-xs text-[#E6E9ED] placeholder:text-[#64748B]"
              />
            </div>
            {settings.customAiUrl && !getSafeExternalUrl(settings.customAiUrl) && (
              <p className="text-[11px] text-[#FDBA74]">Zadej platnou webovou adresu (https://…).</p>
            )}
          </div>
        )}

        {(highlightAiSetup || settings.aiConfigured) && onOpenAiConsultAfterSetup && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {highlightAiSetup && onDismissAiSetupHighlight ? (
              <button
                type="button"
                onClick={onDismissAiSetupHighlight}
                className="min-h-[40px] rounded-xl px-3 text-xs text-[#9BA3AF] hover:text-[#E6E9ED]"
              >
                Zůstat v nastavení
              </button>
            ) : (
              <span className="text-[11px] text-[#9BA3AF]">
                {settings.aiConfigured
                  ? 'Nastavení uloženo — tlačítko Konzultace s AI ho rovnou použije.'
                  : ''}
              </span>
            )}
            <button
              type="button"
              disabled={
                !settings.aiConfigured ||
                (settings.preferredAiProvider === 'custom' &&
                  !getSafeExternalUrl(settings.customAiUrl))
              }
              onClick={onOpenAiConsultAfterSetup}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-2xl bg-[#A8C7FA] px-4 text-xs font-semibold text-[#062E6F] hover:bg-[#BED6FB] disabled:opacity-40 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              Otevřít konzultaci s AI
            </button>
          </div>
        )}
      </section>

      {/* Baseline Defaults (Sleep, Morning Fatigue, Body Weight, Timer) */}
      <section className="rounded-3xl bg-[#171B1F] border border-white/[0.07] p-5 space-y-5">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#E6E9ED]">
                Výchozí hodnoty a běžný spánek
              </h2>
              <p className="text-xs text-[#9BA3AF]">
                Podle tvé běžné délky spánku se hodnotí spánkový deficit i doporučení regenerace; hodnoty se také předvyplní při ranním check-inu.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowSciencePresetInfo((v) => !v)}
              aria-label="Co nastaví hodnoty dle studií"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#9BA3AF] hover:text-[#E6E9ED] hover:bg-white/[0.04] shrink-0"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={applyScienceIdealDefaults}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1E252D] border border-[#A8C7FA]/35 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#A8C7FA] hover:bg-[#27303A] active:scale-[0.99] transition-all"
          >
            <GraduationCap className="w-4 h-4 shrink-0" />
            Nastavit ideální hodnoty dle studií
          </button>

          {showSciencePresetInfo && (
            <div className="rounded-2xl bg-[#111518] border border-white/[0.06] p-3 text-[11px] text-[#CBD5E1] space-y-1 leading-relaxed">
              <div>• <strong className="text-[#E6E9ED]">Spánek 8 h</strong> (Knowles et al., 2018 – ochrana síly a nervosvalové obnovy)</div>
              <div>• <strong className="text-[#E6E9ED]">Pauza 2,5 min</strong> (optimální rozmezí 2–3 min pro vícekloubové cviky)</div>
              <div>• <strong className="text-[#E6E9ED]">Tréninky RPE 6–7</strong> (odpovídá rezervě RIR 1–3 dle Robinson et al., 2024; šetrnější k šlachám při lezení 120 min a kole 75 min)</div>
              <div className="text-[#9BA3AF]">Tvá tělesná hmotnost a preference zvuku/haptiky zůstanou zachovány.</div>
            </div>
          )}
        </div>

        <TouchTimeControl
          label="Tvoje běžná délka spánku (norma pro regeneraci)"
          value={settings.defaultSleepHours ?? 7.5}
          min={4}
          max={11}
          step={0.5}
          sliderStep={0.5}
          unit="h"
          presets={[6, 6.5, 7, 7.5, 8, 8.5]}
          hapticsEnabled={settings.hapticsEnabled}
          soundEnabled={settings.soundEnabled}
          onChange={(val) => onUpdateSettings({ ...settings, defaultSleepHours: val })}
          formatPreset={(v) => `${String(v).replace('.', ',')}h`}
        />

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <span className="font-medium text-[#CBD5E1]">Výchozí ranní únava</span>
            <span className="font-mono-tabular font-bold text-[#A8C7FA]">
              {settings.defaultMorningFatigue ?? 2} / 5
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => onUpdateSettings({ ...settings, defaultMorningFatigue: val })}
                className={`min-h-[40px] rounded-xl font-mono-tabular text-sm font-semibold transition-colors ${
                  (settings.defaultMorningFatigue ?? 2) === val
                    ? 'bg-[#A8C7FA] text-[#062E6F]'
                    : 'bg-[#111518] text-[#CBD5E1] border border-white/[0.06]'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>

        <TouchTimeControl
          label="Výchozí pauza mezi sériemi"
          value={Math.max(0.5, Math.min(5, Number(((settings.defaultRestSec || 120) / 60).toFixed(1))))}
          min={0.5}
          max={5}
          step={0.5}
          sliderStep={0.5}
          unit="min"
          presets={[1, 1.5, 2, 2.5, 3, 4]}
          hapticsEnabled={settings.hapticsEnabled}
          soundEnabled={settings.soundEnabled}
          onChange={(mins) =>
            onUpdateSettings({ ...settings, defaultRestSec: Math.round(mins * 60) })
          }
          formatValue={(m) => `${String(m).replace('.', ',')} min`}
          formatPreset={(m) => `${String(m).replace('.', ',')}m`}
        />

        <TouchTimeControl
          label="Tělesná hmotnost"
          value={settings.bodyWeightKg}
          min={45}
          max={130}
          step={0.5}
          sliderStep={0.5}
          unit="kg"
          presets={[65, 70, 75, 80, 85, 90]}
          hapticsEnabled={settings.hapticsEnabled}
          soundEnabled={settings.soundEnabled}
          onChange={(val) => onUpdateSettings({ ...settings, bodyWeightKg: val })}
          formatPreset={(k) => `${k}`}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ ...settings, hapticsEnabled: !settings.hapticsEnabled })
            }
            className={`min-h-[48px] flex items-center justify-between rounded-2xl border px-4 text-xs font-medium ${
              settings.hapticsEnabled
                ? 'bg-[#17251E] border-[#22C55E]/35 text-[#E6E9ED]'
                : 'bg-[#111518] border-white/[0.06] text-[#9BA3AF]'
            }`}
          >
            <span>Haptická odezva</span>
            <span className="font-semibold">
              {settings.hapticsEnabled ? 'Zapnuto' : 'Vypnuto'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
            }
            className={`min-h-[48px] flex items-center justify-between rounded-2xl border px-4 text-xs font-medium ${
              settings.soundEnabled
                ? 'bg-[#17251E] border-[#22C55E]/35 text-[#E6E9ED]'
                : 'bg-[#111518] border-white/[0.06] text-[#9BA3AF]'
            }`}
          >
            <span>Zvuk časovače</span>
            <span className="font-semibold">
              {settings.soundEnabled ? 'Zapnuto' : 'Vypnuto'}
            </span>
          </button>
        </div>
      </section>

      {/* Default Sport Durations & RPE (Collapsible) */}
      <section className="rounded-3xl bg-[#171B1F] border border-white/[0.07] p-5 space-y-3">
        <button
          type="button"
          onClick={() => setShowSportDefaults((v) => !v)}
          className="w-full flex items-center justify-between text-left"
        >
          <div>
            <h2 className="text-base font-semibold text-[#E6E9ED]">
              Výchozí délky a RPE pro sporty
            </h2>
            <p className="text-xs text-[#9BA3AF]">
              Předvyplní se v Rychlém i Podrobném zápisu
            </p>
          </div>
          {showSportDefaults ? (
            <ChevronUp className="w-5 h-5 text-[#9BA3AF]" />
          ) : (
            <ChevronDown className="w-5 h-5 text-[#9BA3AF]" />
          )}
        </button>

        {showSportDefaults && (
          <div className="pt-2 space-y-4">
            {SPORTS.map((sp) => (
              <div
                key={sp}
                className="rounded-2xl bg-[#111518] border border-white/[0.06] p-3.5 space-y-3"
              >
                <div className="text-sm font-semibold text-[#E6E9ED]">{getSportLabel(sp)}</div>
                <TouchTimeControl
                  label="Výchozí délka"
                  value={settings.defaultSportDurations?.[sp] ?? 60}
                  min={15}
                  max={240}
                  step={5}
                  sliderStep={5}
                  unit="min"
                  presets={[30, 45, 60, 90, 120, 150]}
                  hapticsEnabled={settings.hapticsEnabled}
                  soundEnabled={settings.soundEnabled}
                  onChange={(val) =>
                    onUpdateSettings({
                      ...settings,
                      defaultSportDurations: {
                        ...settings.defaultSportDurations,
                        [sp]: val,
                      },
                    })
                  }
                  formatPreset={(m) => `${m}m`}
                />
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-[#9BA3AF]">
                    <span>Výchozí RPE</span>
                    <span className="font-mono-tabular font-semibold text-[#A8C7FA]">
                      {settings.defaultSportRpe?.[sp] ?? 7} / 10
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {[5, 6, 7, 8, 9].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            ...settings,
                            defaultSportRpe: {
                              ...settings.defaultSportRpe,
                              [sp]: r,
                            },
                          })
                        }
                        className={`min-h-[36px] rounded-xl font-mono-tabular text-xs font-semibold ${
                          (settings.defaultSportRpe?.[sp] ?? 7) === r
                            ? 'bg-[#A8C7FA] text-[#062E6F]'
                            : 'bg-[#171B1F] text-[#CBD5E1]'
                        }`}
                      >
                        RPE {r}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Preferred Exercise Variants */}
      <section className="rounded-3xl bg-[#171B1F] border border-white/[0.07] p-5 space-y-3">
        <h2 className="text-base font-semibold text-[#E6E9ED]">
          Preferované varianty cviků (Domácí trénink)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PATTERNS.map((pat) => {
            const options = EXERCISE_LIBRARY.filter((ex) => ex.pattern === pat);
            return (
              <div key={pat}>
                <label className="block text-xs text-[#9BA3AF] mb-1">
                  {MOVEMENT_PATTERN_LABELS[pat]}
                </label>
                <select
                  value={settings.preferredVariants[pat]}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      preferredVariants: {
                        ...settings.preferredVariants,
                        [pat]: e.target.value,
                      },
                    })
                  }
                  className="min-h-[44px] w-full rounded-xl bg-[#111518] border border-white/[0.08] px-3 text-xs sm:text-sm text-[#E6E9ED]"
                >
                  {options.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.name}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>
      </section>

      {/* Collapsible Supplement Science Info */}
      <section className="rounded-3xl bg-[#171B1F] border border-white/[0.07] p-5 space-y-3">
        <button
          type="button"
          onClick={() => setShowSupplementDetails((v) => !v)}
          className="w-full flex items-center justify-between text-left"
        >
          <div>
            <h2 className="text-base font-semibold text-[#E6E9ED]">
              Suplementace – vědecké souhrny
            </h2>
            <p className="text-xs text-[#9BA3AF]">
              Evidence a hranice účinku (zobrazit po rozkliknutí)
            </p>
          </div>
          {showSupplementDetails ? (
            <ChevronUp className="w-5 h-5 text-[#9BA3AF]" />
          ) : (
            <ChevronDown className="w-5 h-5 text-[#9BA3AF]" />
          )}
        </button>

        {showSupplementDetails && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            {SUPPLEMENT_CATALOG.map((sup) => (
              <div
                key={sup.key}
                className="rounded-2xl bg-[#111518] border border-white/[0.05] p-3.5 space-y-1 text-xs"
              >
                <div className="font-semibold text-[#E6E9ED]">
                  {sup.name} · <span className="text-[#A8C7FA]">{sup.dose}</span>
                </div>
                <p className="text-[#CBD5E1] leading-relaxed">{sup.evidenceSummary}</p>
                <p className="text-[11px] text-[#9BA3AF]">{sup.disclaimer}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Transparent Editable Coefficients */}
      <section className="rounded-3xl bg-[#171B1F] border border-white/[0.07] p-5 space-y-3">
        <button
          type="button"
          onClick={() => setShowCoefficients((s) => !s)}
          className="w-full flex items-center justify-between text-left"
        >
          <div>
            <h2 className="text-base font-semibold text-[#E6E9ED]">
              Transparentní koeficienty svalové zátěže
            </h2>
            <p className="text-xs text-[#9BA3AF]">
              Úprava vah přímého (1.0) a nepřímého (&lt; 1.0) zapojení pro cviky a sporty
            </p>
          </div>
          {showCoefficients ? (
            <ChevronUp className="w-5 h-5 text-[#9BA3AF]" />
          ) : (
            <ChevronDown className="w-5 h-5 text-[#9BA3AF]" />
          )}
        </button>

        {showCoefficients && (
          <div className="pt-2 space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={resetCoefficients}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#222830] px-3 text-xs font-medium text-[#CBD5E1]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Obnovit výchozí koeficienty
              </button>
            </div>

            {(['climbing', 'badminton', 'cycling'] as SportType[]).map((sp) => {
              const coeffs = getEffectiveSportCoefficients(sp, settings);
              return (
                <div
                  key={sp}
                  className="rounded-2xl bg-[#111518] border border-white/[0.06] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#E6E9ED]">
                      {getSportLabel(sp)}
                    </span>
                    <span className="text-[11px] font-medium text-[#FBBF24]">
                      Praktický model ({DEFAULT_SPORT_COEFFICIENTS[sp].baseSetsPer60Min} ekv. s./h)
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(Object.entries(coeffs) as [MuscleGroupId, number][]).map(([mId, val]) => (
                      <label
                        key={mId}
                        className="flex items-center justify-between gap-2 rounded-xl bg-[#171B1F] px-2.5 py-1.5 text-xs"
                      >
                        <span className="text-[#CBD5E1] truncate">{MUSCLE_META[mId].name}</span>
                        <input
                          type="number"
                          min={0}
                          max={1}
                          step={0.05}
                          value={val}
                          onChange={(e) => updateSportCoeff(sp, mId, Number(e.target.value))}
                          className="w-14 rounded bg-[#111518] px-1.5 py-1 text-right font-mono-tabular text-[#E6E9ED]"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}

            {EXERCISE_LIBRARY.map((ex) => {
              const coeffs = getEffectiveExerciseCoefficients(ex.id, settings);
              return (
                <div
                  key={ex.id}
                  className="rounded-2xl bg-[#111518] border border-white/[0.06] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#E6E9ED]">{ex.name}</span>
                    <span className="text-[11px] text-[#FBBF24] shrink-0">Praktický model</span>
                  </div>
                  <p className="text-[11px] text-[#9BA3AF]">{ex.evidenceNote}</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(Object.entries(coeffs) as [MuscleGroupId, number][]).map(([mId, val]) => (
                      <label
                        key={mId}
                        className="flex items-center justify-between gap-2 rounded-xl bg-[#171B1F] px-2.5 py-1.5 text-xs"
                      >
                        <span className="text-[#CBD5E1] truncate">{MUSCLE_META[mId].name}</span>
                        <input
                          type="number"
                          min={0}
                          max={1}
                          step={0.05}
                          value={val}
                          onChange={(e) => updateExerciseCoeff(ex.id, mId, Number(e.target.value))}
                          className="w-14 rounded bg-[#111518] px-1.5 py-1 text-right font-mono-tabular text-[#E6E9ED]"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Scientific Methodology + Backup JSON */}
      <section className="rounded-3xl bg-[#171B1F] border border-white/[0.07] p-5 space-y-3">
        <h2 className="text-base font-semibold text-[#E6E9ED]">
          Vědecká metodika a záloha dat (JSON)
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={onOpenScienceModal}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1E252D] px-4 text-xs font-semibold text-[#A8C7FA] hover:bg-[#27303A]"
          >
            <BookOpen className="w-4 h-4" />
            Vědecká metodika &amp; omezení
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#A8C7FA] px-4 text-xs font-semibold text-[#062E6F] hover:bg-[#BED6FB]"
          >
            <Download className="w-4 h-4" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#222830] px-4 text-xs font-semibold text-[#E6E9ED] hover:bg-[#2B333E]"
          >
            <Upload className="w-4 h-4" />
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
          {confirmDemo ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onLoadDemoWeek();
                  setConfirmDemo(false);
                  notify('Ukázkový týden byl načten.');
                }}
                className="min-h-[42px] rounded-xl bg-[#F59E0B] px-3.5 text-xs font-semibold text-[#271500]"
              >
                Přepsat data ukázkovým týdnem
              </button>
              <button
                type="button"
                onClick={() => setConfirmDemo(false)}
                className="min-h-[42px] rounded-xl bg-[#222830] px-3 text-xs text-[#CBD5E1]"
              >
                Zrušit
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (hasExistingData) {
                  setConfirmDemo(true);
                } else {
                  onLoadDemoWeek();
                  notify('Ukázkový týden byl načten.');
                }
              }}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#111518] border border-white/[0.08] px-3.5 text-xs font-medium text-[#CBD5E1] hover:text-white"
            >
              <Sparkles className="w-4 h-4 text-[#A8C7FA]" />
              Načíst ukázkový týden
            </button>
          )}

          {confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                  notify('Všechna data byla vymazána.');
                }}
                className="min-h-[42px] rounded-xl bg-[#EF4444] px-3.5 text-xs font-semibold text-white"
              >
                Potvrdit smazání všeho
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[42px] rounded-xl bg-[#222830] px-3 text-xs text-[#CBD5E1]"
              >
                Zrušit
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[42px] rounded-xl px-3 text-xs font-medium text-[#F87171] hover:bg-[#2A1B1C]"
            >
              Vymazat všechna data
            </button>
          )}
        </div>
      </section>
    </div>
  );
};

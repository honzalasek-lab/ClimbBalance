import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Dumbbell,
  Gauge,
  GraduationCap,
  Info,
  Layers,
  Moon,
  Palette,
  Pill,
  Play,
  RotateCcw,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Timer,
  Upload,
  Vibrate,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AI_PROVIDER_OPTIONS, getSafeExternalUrl } from '../data/aiProviders';
import { SPORT_VISUAL_THEMES } from '../data/sportThemes';
import { PWAInstallButton } from './PWAInstallButton';
import { SportVectorIcon } from './SportVectorIcon';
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
  RestTimerSound,
  SportType,
  SupplementKey,
} from '../types/training';
import {
  getEffectiveExerciseCoefficients,
  getEffectiveSportCoefficients,
  getSportLabel,
  sanitizeAndMigrateState,
} from '../utils/calculations';
import { RpeSliderControl } from './RpeSliderControl';
import { TouchTimeControl } from './TouchTimeControl';
import {
  REST_TIMER_SOUND_OPTIONS,
  isVibrationSupported,
  playTimerChime,
  triggerHaptic,
  unlockAudio,
} from '../utils/hapticsAndAudio';

interface SettingsTabProps {
  state: AppDataState;
  onUpdateSettings: (next: AppSettings) => void;
  onImportState: (imported: AppDataState) => void;
  onOpenScienceModal: () => void;
  onOpenOnboardingWizard?: () => void;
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
  onOpenOnboardingWizard,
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
  const [showAiProviders, setShowAiProviders] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDemo, setConfirmDemo] = useState(false);

  const hasExistingData = state.workouts.length > 0 || state.checkIns.length > 0;
  const enabledSports: SportType[] =
    settings.enabledSports && settings.enabledSports.length > 0
      ? settings.enabledSports
      : SPORTS;
  const aiExpanded = highlightAiSetup || showAiProviders;
  const currentAiOption = AI_PROVIDER_OPTIONS.find(
    (p) => p.id === (settings.preferredAiProvider ?? 'builtin_gemini')
  );
  const activeAiLabel =
    settings.preferredAiProvider === 'custom' && settings.customAiName?.trim()
      ? settings.customAiName.trim()
      : currentAiOption?.label ?? 'Vestavěná AI v aplikaci';

  const toggleSport = (sport: SportType) => {
    const isEnabled = enabledSports.includes(sport);
    if (isEnabled && enabledSports.length <= 1) {
      notify('Alespoň jeden sport musí zůstat aktivní.');
      return;
    }
    triggerHaptic('tap', settings.hapticsEnabled);
    const nextSports = isEnabled
      ? enabledSports.filter((s) => s !== sport)
      : SPORTS.filter((s) => s === sport || enabledSports.includes(s));
    onUpdateSettings({
      ...settings,
      enabledSports: nextSports,
    });
  };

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
    a.download = `kineload-zaloha-${new Date().toISOString().slice(0, 10)}.json`;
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

  const themeMode = settings.themeMode ?? 'dark';
  const backgroundStyle = settings.backgroundStyle ?? 'ambient';

  return (
    <div className="space-y-5 pb-12">
      {statusMessage && (
        <div className="rounded-2xl bg-accent-soft border border-accent/40 px-4 py-3 text-xs font-semibold text-accent">
          {statusMessage}
        </div>
      )}

      <PWAInstallButton variant="card" />

      {onOpenOnboardingWizard && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface/95 backdrop-blur-md border border-line-strong px-4 py-3 shadow-sm dark:shadow-none">
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold text-ink">
              Úvodní průvodce instalací a nastavením
            </div>
            <div className="text-[11px] text-ink-muted">
              Rychlá instalace na plochu, výběr sportů a pravidelné suplementace
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenOnboardingWizard}
            className="min-h-[40px] shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-accent-soft border border-accent/35 px-3.5 text-xs font-bold text-accent hover:bg-accent hover:text-accent-fg transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Spustit průvodce
          </button>
        </div>
      )}

      {/* Appearance & Dynamic Sport Theme Card */}
      <section className="rounded-3xl bg-surface/95 backdrop-blur-md border border-line-strong shadow-sm dark:shadow-none p-4 sm:p-5 space-y-4">
        <div className="flex items-start gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <Palette className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink">
              Vzhled a styl aplikace
            </h2>
            <p className="text-xs text-ink-muted">
              Světlý / tmavý režim a dynamické pozadí podle zvolené aktivity
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {/* Theme Mode Toggle */}
          <div className="rounded-2xl bg-inset border border-line p-3.5 space-y-2.5">
            <div className="text-xs font-bold text-ink">Barevný režim</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap', settings.hapticsEnabled);
                  onUpdateSettings({ ...settings, themeMode: 'dark' });
                }}
                className={`min-h-[50px] flex items-center justify-center gap-2 rounded-xl border-2 px-3 text-xs font-bold transition-all ${
                  themeMode === 'dark'
                    ? 'bg-accent text-accent-fg border-accent shadow-sm'
                    : 'bg-surface border-line text-ink-secondary hover:border-line-strong'
                }`}
              >
                <Moon className="w-4 h-4 shrink-0" />
                <span>Tmavý</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap', settings.hapticsEnabled);
                  onUpdateSettings({ ...settings, themeMode: 'light' });
                }}
                className={`min-h-[50px] flex items-center justify-center gap-2 rounded-xl border-2 px-3 text-xs font-bold transition-all ${
                  themeMode === 'light'
                    ? 'bg-accent text-accent-fg border-accent shadow-sm'
                    : 'bg-surface border-line text-ink-secondary hover:border-line-strong'
                }`}
              >
                <Sun className="w-4 h-4 shrink-0" />
                <span>Světlý</span>
              </button>
            </div>
          </div>

          {/* Background Style Toggle */}
          <div className="rounded-2xl bg-inset border border-line p-3.5 space-y-2.5">
            <div className="text-xs font-bold text-ink">Pozadí aplikace</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap', settings.hapticsEnabled);
                  onUpdateSettings({ ...settings, backgroundStyle: 'clean' });
                }}
                className={`min-h-[50px] flex flex-col items-center justify-center rounded-xl border-2 px-2.5 py-1.5 text-center transition-all ${
                  backgroundStyle === 'clean'
                    ? 'bg-accent text-accent-fg border-accent shadow-sm'
                    : 'bg-surface border-line text-ink-secondary hover:border-line-strong'
                }`}
              >
                <span className="text-xs font-bold leading-tight">Čisté</span>
                <span
                  className={`text-[10px] leading-tight mt-0.5 ${
                    backgroundStyle === 'clean' ? 'opacity-85' : 'text-ink-muted'
                  }`}
                >
                  Bez pozadí
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap', settings.hapticsEnabled);
                  onUpdateSettings({ ...settings, backgroundStyle: 'ambient' });
                }}
                className={`min-h-[50px] flex flex-col items-center justify-center rounded-xl border-2 px-2.5 py-1.5 text-center transition-all ${
                  backgroundStyle === 'ambient'
                    ? 'bg-accent text-accent-fg border-accent shadow-sm'
                    : 'bg-surface border-line text-ink-secondary hover:border-line-strong'
                }`}
              >
                <span className="inline-flex items-center gap-1 text-xs font-bold leading-tight">
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  Podle sportu
                </span>
                <span
                  className={`text-[10px] leading-tight mt-0.5 ${
                    backgroundStyle === 'ambient' ? 'opacity-85' : 'text-ink-muted'
                  }`}
                >
                  Výrazný motiv aktivity
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* App Customization: Active Sports & Optional Modules */}
      <section className="rounded-3xl bg-surface/95 backdrop-blur-md border border-line-strong shadow-sm dark:shadow-none p-4 sm:p-5 space-y-4">
        <div className="flex items-start gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <SlidersHorizontal className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink">
              Přizpůsobení aplikace
            </h2>
            <p className="text-xs text-ink-muted">
              Zapni jen sporty a funkce, které používáš
            </p>
          </div>
        </div>

        {/* Active Sports (Color-coded) */}
        <div className="space-y-2">
          <div className="text-xs sm:text-[13px] font-semibold text-ink">Moje sporty</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SPORTS.map((sp) => {
              const active = enabledSports.includes(sp);
              const spTheme = SPORT_VISUAL_THEMES[sp];
              return (
                <button
                  key={sp}
                  type="button"
                  onClick={() => toggleSport(sp)}
                  className={`min-h-[48px] flex items-center justify-between gap-2 rounded-2xl border-2 px-3 text-xs font-bold transition-all ${
                    active
                      ? spTheme.activeChipClass
                      : 'bg-inset border-line text-ink-muted hover:text-ink'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${spTheme.iconBoxClass}`}
                    >
                      <SportVectorIcon sport={sp} className="w-3.5 h-3.5" />
                    </span>
                    <span className="truncate">{getSportLabel(sp)}</span>
                  </span>
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                      active
                        ? `${spTheme.barBgClass} border-transparent text-slate-950`
                        : 'border-line-strong'
                    }`}
                  >
                    {active && <Check className="w-3 h-3 stroke-[2.5]" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Modules & Ergonomics Toggles */}
        <div className="space-y-2 pt-2 border-t border-line">
          <div className="text-xs sm:text-[13px] font-semibold text-ink">
            Moduly a způsob zápisu
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(
              [
                {
                  key: 'singleRowSetEntry',
                  label: 'Jednořádkové série',
                  sub: '1. → 2. → 3. série na jednom řádku',
                  value: settings.singleRowSetEntry !== false,
                },
                {
                  key: 'simplifiedWorkoutEntry',
                  label: 'Zjednodušený zápis',
                  sub: 'Skryje RIR a pokročilé detaily lezení',
                  value: settings.simplifiedWorkoutEntry !== false,
                },
                {
                  key: 'showMorningCheckIn',
                  label: 'Ranní check-in',
                  sub: 'Karta ranní kontroly na Přehledu',
                  value: settings.showMorningCheckIn !== false,
                },
                {
                  key: 'showSupplements',
                  label: 'Suplementace',
                  sub: 'Kreatin, D3, hořčík, omega-3',
                  value: settings.showSupplements !== false,
                },
                {
                  key: 'showStretchingTips',
                  label: 'Tipy na stretching',
                  sub: 'Kompenzační cviky po tréninku',
                  value: settings.showStretchingTips !== false,
                },
                {
                  key: 'showOverviewWeeklyChart',
                  label: 'Týdenní graf na Přehledu',
                  sub: 'Zobrazit 7denní přehled i mimo Progres',
                  value: Boolean(settings.showOverviewWeeklyChart),
                },
                {
                  key: 'showHandDetail',
                  label: 'Detail ruky a poutek',
                  sub: 'Zvětšení prstů v mapě kloubů',
                  value: settings.showHandDetail !== false,
                },
                {
                  key: 'showExternalAiExports',
                  label: 'Export pro externí AI',
                  sub: 'Tlačítka Kopírovat / .md v Progresu',
                  value: Boolean(settings.showExternalAiExports),
                },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  triggerHaptic('tap', settings.hapticsEnabled);
                  onUpdateSettings({
                    ...settings,
                    [item.key]: !item.value,
                  });
                }}
                className={`min-h-[54px] flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                  item.value
                    ? 'bg-emerald-50 border-emerald-500/40 text-ink dark:bg-[#17251E] dark:border-[#22C55E]/35'
                    : 'bg-inset border-line text-ink-muted'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{item.label}</div>
                  <div className="text-[11px] text-ink-muted truncate">{item.sub}</div>
                </div>
                <span
                  className={`shrink-0 text-[11px] font-bold ${
                    item.value ? 'text-emerald-700 dark:text-[#4ADE80]' : 'text-ink-muted'
                  }`}
                >
                  {item.value ? 'Zap' : 'Vyp'}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* AI Assistant Configuration (Collapsible by default unless highlighted) */}
      <section
        id="ai-provider-settings"
        className={`rounded-3xl border p-4 sm:p-5 space-y-4 transition-all ${
          highlightAiSetup
            ? 'bg-accent-soft border-accent ring-2 ring-accent/30'
            : 'bg-surface/95 backdrop-blur-md border-line-strong shadow-sm dark:shadow-none'
        }`}
      >
        <button
          type="button"
          onClick={() => setShowAiProviders((v) => !v)}
          className="w-full flex items-center justify-between gap-3 text-left"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink">
                Konzultace s AI
              </h2>
              <p className="text-xs text-ink-muted truncate">
                Aktivní: <span className="text-ink-secondary font-medium">{activeAiLabel}</span>
              </p>
            </div>
          </div>
          {aiExpanded ? (
            <ChevronUp className="w-5 h-5 text-ink-muted shrink-0" />
          ) : (
            <ChevronDown className="w-5 h-5 text-ink-muted shrink-0" />
          )}
        </button>

        {aiExpanded && (
          <div className="space-y-4 pt-1">
            {highlightAiSetup && (
              <div className="rounded-2xl bg-inset border border-accent/40 px-3.5 py-2.5 text-xs text-ink-secondary">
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
                        ? 'bg-accent-soft border-accent text-ink'
                        : 'bg-inset border-line text-ink-secondary hover:border-line-strong'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-sm font-semibold text-ink">{provider.label}</div>
                      <p className="text-[11px] text-ink-muted leading-snug">{provider.description}</p>
                    </div>
                    <div
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        active
                          ? 'bg-accent border-accent text-accent-fg'
                          : 'border-line-strong'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </div>
                  </button>
                );
              })}
            </div>

            {settings.preferredAiProvider === 'custom' && (
              <div className="rounded-2xl bg-inset border border-line p-3.5 space-y-2.5">
                <div className="text-xs font-medium text-ink-secondary">Nastavení vlastní AI</div>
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
                    className="min-h-[42px] rounded-xl bg-surface border border-line-strong px-3 text-xs text-ink placeholder:text-ink-muted"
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
                    className="min-h-[42px] rounded-xl bg-surface border border-line-strong px-3 text-xs text-ink placeholder:text-ink-muted"
                  />
                </div>
                {settings.customAiUrl && !getSafeExternalUrl(settings.customAiUrl) && (
                  <p className="text-[11px] text-amber-600 dark:text-[#FDBA74]">Zadej platnou webovou adresu (https://…).</p>
                )}
              </div>
            )}

            {(highlightAiSetup || settings.aiConfigured) && onOpenAiConsultAfterSetup && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {highlightAiSetup && onDismissAiSetupHighlight ? (
                  <button
                    type="button"
                    onClick={onDismissAiSetupHighlight}
                    className="min-h-[40px] rounded-xl px-3 text-xs text-ink-muted hover:text-ink"
                  >
                    Zůstat v nastavení
                  </button>
                ) : (
                  <span className="text-[11px] text-ink-muted">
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
                  className="min-h-[42px] inline-flex items-center gap-2 rounded-2xl bg-accent px-4 text-xs font-semibold text-accent-fg hover:bg-accent-hover disabled:opacity-40 transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  Otevřít konzultaci s AI
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Baseline Defaults (Sleep, Morning Fatigue, Body Weight, Timer) */}
      <section className="rounded-3xl bg-surface/95 backdrop-blur-md border border-line-strong shadow-sm dark:shadow-none p-4 sm:p-5 space-y-5">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-[#A5B4FC]">
                <Moon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink">
                  Výchozí hodnoty a spánek
                </h2>
                <p className="text-xs text-ink-muted">
                  Norma spánku, pauzy a předvyplnění check-inu
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowSciencePresetInfo((v) => !v)}
              aria-label="Co nastaví hodnoty dle studií"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-ink-muted hover:text-ink hover:bg-elevated/60 shrink-0"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={applyScienceIdealDefaults}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl bg-accent-soft border border-accent/40 px-4 py-2.5 text-xs sm:text-sm font-semibold text-accent hover:brightness-95 dark:hover:brightness-110 active:scale-[0.99] transition-all"
          >
            <GraduationCap className="w-4 h-4 shrink-0" />
            Nastavit ideální hodnoty dle studií
          </button>

          {showSciencePresetInfo && (
            <div className="rounded-2xl bg-inset border border-line p-3 text-[11px] text-ink-secondary space-y-1 leading-relaxed">
              <div>• <strong className="text-ink">Spánek 8 h</strong> (Knowles et al., 2018 – ochrana síly a nervosvalové obnovy; podle tvé normy se hodnotí i spánkový deficit)</div>
              <div>• <strong className="text-ink">Pauza 2,5 min</strong> (optimální rozmezí 2–3 min pro vícekloubové cviky)</div>
              <div>• <strong className="text-ink">Tréninky RPE 6–7</strong> (odpovídá rezervě RIR 1–3 dle Robinson et al., 2024; šetrnější k šlachám při lezení 120 min a kole 75 min)</div>
              <div className="text-ink-muted">Tvá tělesná hmotnost a preference zvuku/haptiky zůstanou zachovány.</div>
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
          <div className="flex items-center justify-between text-xs sm:text-[13px]">
            <span className="font-semibold text-ink">Výchozí ranní únava</span>
            <span className="font-mono-tabular font-bold text-accent">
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
                    ? 'bg-accent text-accent-fg'
                    : 'bg-inset text-ink-secondary border border-line'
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

        {/* Rest Timer Alerts: Sound Choice + Vibration on Finish */}
        {(() => {
          const activeSound: RestTimerSound = settings.timerSound ?? 'stopwatch';
          const timerVibrate = settings.timerVibrateEnabled ?? true;
          return (
            <div className="rounded-2xl bg-inset border border-amber-500/35 p-3.5 sm:p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-600 dark:text-amber-400">
                    <Timer className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-[13px] font-bold text-ink">
                      Upozornění časovače po doběhnutí
                    </div>
                    <div className="text-[11px] text-ink-muted">
                      Vyber výraznější zvuk a zapni vibrace na konec pauzy
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    unlockAudio();
                    if (settings.soundEnabled) {
                      playTimerChime(true, activeSound);
                    }
                    if (timerVibrate) {
                      triggerHaptic('timer', true);
                    }
                    if (!settings.soundEnabled && !timerVibrate) {
                      playTimerChime(true, activeSound);
                    }
                  }}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 px-3 text-xs font-bold transition-all active:scale-[0.97] shadow-sm"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Vyzkoušet
                </button>
              </div>

              {/* Sound & Timer Vibration Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = !settings.soundEnabled;
                    onUpdateSettings({ ...settings, soundEnabled: next });
                    if (next) {
                      unlockAudio();
                      playTimerChime(true, activeSound);
                    }
                  }}
                  className={`min-h-[48px] flex items-center justify-between gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                    settings.soundEnabled
                      ? 'bg-emerald-50 border-emerald-500/45 text-ink dark:bg-[#17251E] dark:border-[#22C55E]/40'
                      : 'bg-surface border-line text-ink-muted'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    {settings.soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-emerald-600 dark:text-[#4ADE80] shrink-0" />
                    ) : (
                      <VolumeX className="w-4 h-4 shrink-0" />
                    )}
                    <span>Zvuk po doběhnutí</span>
                  </span>
                  <span
                    className={`font-bold ${
                      settings.soundEnabled ? 'text-emerald-700 dark:text-[#4ADE80]' : 'text-ink-muted'
                    }`}
                  >
                    {settings.soundEnabled ? 'Zapnuto' : 'Vypnuto'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const next = !timerVibrate;
                    onUpdateSettings({ ...settings, timerVibrateEnabled: next });
                    if (next) {
                      triggerHaptic('timer', true);
                    }
                  }}
                  className={`min-h-[48px] flex items-center justify-between gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                    timerVibrate
                      ? 'bg-emerald-50 border-emerald-500/45 text-ink dark:bg-[#17251E] dark:border-[#22C55E]/40'
                      : 'bg-surface border-line text-ink-muted'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Vibrate
                      className={`w-4 h-4 shrink-0 ${
                        timerVibrate ? 'text-emerald-600 dark:text-[#4ADE80]' : ''
                      }`}
                    />
                    <span>Vibrace po doběhnutí</span>
                  </span>
                  <span
                    className={`font-bold ${
                      timerVibrate ? 'text-emerald-700 dark:text-[#4ADE80]' : 'text-ink-muted'
                    }`}
                  >
                    {timerVibrate ? 'Zapnuto' : 'Vypnuto'}
                  </span>
                </button>
              </div>

              {/* Sound Profile Picker */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-ink-secondary">
                  Typ zvuku časovače (klepnutím vybereš a přehraješ)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {REST_TIMER_SOUND_OPTIONS.map((opt) => {
                    const selected = activeSound === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          unlockAudio();
                          playTimerChime(true, opt.id);
                          onUpdateSettings({
                            ...settings,
                            soundEnabled: true,
                            timerSound: opt.id,
                          });
                        }}
                        className={`min-h-[54px] flex items-center justify-between gap-2.5 rounded-xl border-2 px-3 py-2 text-left transition-all active:scale-[0.99] ${
                          selected
                            ? 'bg-amber-500/15 border-amber-500 text-ink dark:bg-amber-500/15 dark:border-amber-400'
                            : 'bg-surface border-line text-ink-secondary hover:border-line-strong'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-ink truncate">{opt.label}</div>
                          <div className="text-[11px] text-ink-muted truncate">{opt.description}</div>
                        </div>
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                            selected
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-elevated text-ink-muted'
                          }`}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    );
                  })}
                </div>
                {!isVibrationSupported() && (
                  <p className="text-[11px] text-ink-muted">
                    Poznámka: Vibrace v prohlížeči fungují na podporovaných telefonech (např. Android Chrome / PWA).
                  </p>
                )}
              </div>
            </div>
          );
        })()}

        {/* General Button / Slider Haptics */}
        <button
          type="button"
          onClick={() => {
            const next = !settings.hapticsEnabled;
            onUpdateSettings({ ...settings, hapticsEnabled: next });
            if (next) triggerHaptic('tap', true);
          }}
          className={`w-full min-h-[46px] flex items-center justify-between rounded-2xl border px-4 text-xs font-medium transition-colors ${
            settings.hapticsEnabled
              ? 'bg-emerald-50 border-emerald-500/40 text-ink dark:bg-[#17251E] dark:border-[#22C55E]/35'
              : 'bg-inset border-line text-ink-muted'
          }`}
        >
          <span>Haptická odezva tlačítek a posuvníků</span>
          <span
            className={`font-bold ${
              settings.hapticsEnabled ? 'text-emerald-700 dark:text-[#4ADE80]' : 'text-ink-muted'
            }`}
          >
            {settings.hapticsEnabled ? 'Zapnuto' : 'Vypnuto'}
          </span>
        </button>
      </section>

      {/* Default Sport Durations & RPE (Collapsible) */}
      <section className="rounded-3xl bg-surface/95 backdrop-blur-md border border-line-strong shadow-sm dark:shadow-none p-4 sm:p-5 space-y-3">
        <button
          type="button"
          onClick={() => setShowSportDefaults((v) => !v)}
          className="w-full flex items-center justify-between gap-3 text-left"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-[#F59E0B]">
              <Gauge className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink">
                Výchozí délky a RPE pro sporty
              </h2>
              <p className="text-xs text-ink-muted">
                Předvyplní se v Rychlém i Podrobném zápisu
              </p>
            </div>
          </div>
          {showSportDefaults ? (
            <ChevronUp className="w-5 h-5 text-ink-muted shrink-0" />
          ) : (
            <ChevronDown className="w-5 h-5 text-ink-muted shrink-0" />
          )}
        </button>

        {showSportDefaults && (
          <div className="pt-2 space-y-4">
            {enabledSports.map((sp) => {
              const spTheme = SPORT_VISUAL_THEMES[sp];
              return (
                <div
                  key={sp}
                  className="rounded-2xl bg-inset border border-line p-3.5 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${spTheme.iconBoxClass}`}
                    >
                      <SportVectorIcon sport={sp} className="w-4 h-4" />
                    </span>
                    <span className={`text-sm font-bold ${spTheme.textAccentClass}`}>
                      {getSportLabel(sp)}
                    </span>
                  </div>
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
                  <RpeSliderControl
                    compact
                    label="Výchozí RPE"
                    value={settings.defaultSportRpe?.[sp] ?? 7}
                    hapticsEnabled={settings.hapticsEnabled}
                    soundEnabled={settings.soundEnabled}
                    onChange={(r) =>
                      onUpdateSettings({
                        ...settings,
                        defaultSportRpe: {
                          ...settings.defaultSportRpe,
                          [sp]: r,
                        },
                      })
                    }
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Preferred Exercise Variants */}
      {enabledSports.includes('home') && (
        <section className="rounded-3xl bg-surface/95 backdrop-blur-md border border-line-strong shadow-sm dark:shadow-none p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Dumbbell className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink">
              Preferované varianty cviků
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PATTERNS.map((pat) => {
              const options = EXERCISE_LIBRARY.filter((ex) => ex.pattern === pat);
              return (
                <div key={pat} className="space-y-1.5">
                  <label className="block text-xs font-semibold text-ink">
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
                    className="min-h-[44px] w-full rounded-xl bg-inset border border-line-strong px-3 text-xs sm:text-sm font-medium text-ink"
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
      )}

      {/* Regular Supplementation Config + Collapsible Science Info */}
      <section
        id="regular-supplements-settings"
        className="rounded-3xl bg-surface/95 backdrop-blur-md border border-line-strong shadow-sm dark:shadow-none p-4 sm:p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-[#4ADE80]">
              <Pill className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink">
                Pravidelná suplementace
              </h2>
              <p className="text-xs text-ink-muted">
                Vyber doplňky, které bereš pravidelně — zobrazí se v Přehledu
              </p>
            </div>
          </div>
        </div>

        {(() => {
          const activeSupps: SupplementKey[] = settings.regularSupplements ?? [
            'creatine',
            'vitaminD3',
            'magnesium',
            'omega3',
          ];
          const toggleRegularSupplement = (key: SupplementKey) => {
            triggerHaptic('tap', settings.hapticsEnabled);
            const next = activeSupps.includes(key)
              ? activeSupps.filter((k) => k !== key)
              : [...activeSupps, key];
            onUpdateSettings({
              ...settings,
              regularSupplements: next,
              showSupplements: next.length > 0 ? true : settings.showSupplements,
            });
          };
          return (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SUPPLEMENT_CATALOG.map((sup) => {
                  const active = activeSupps.includes(sup.key);
                  return (
                    <button
                      key={sup.key}
                      type="button"
                      onClick={() => toggleRegularSupplement(sup.key)}
                      className={`min-h-[54px] flex items-center justify-between gap-2.5 rounded-2xl border-2 px-3.5 py-2 text-left transition-all ${
                        active
                          ? 'bg-emerald-50 border-emerald-500/50 dark:bg-[#17251E] dark:border-[#22C55E]/45'
                          : 'bg-inset border-line hover:border-line-strong'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-ink truncate">
                          {sup.name}
                        </div>
                        <div className="text-[11px] text-ink-muted truncate">
                          {sup.dose} · {sup.timing}
                        </div>
                      </div>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          active
                            ? 'bg-emerald-600 border-emerald-600 text-white dark:bg-[#22C55E] dark:border-[#22C55E] dark:text-[#052E16]'
                            : 'border-line-strong'
                        }`}
                      >
                        {active && <Check className="w-3 h-3 stroke-[2.5]" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {activeSupps.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap', settings.hapticsEnabled);
                    onUpdateSettings({
                      ...settings,
                      autoCheckRegularSupplements: !settings.autoCheckRegularSupplements,
                    });
                  }}
                  className={`w-full rounded-2xl border p-3.5 flex items-center justify-between gap-3 text-left transition-colors ${
                    settings.autoCheckRegularSupplements
                      ? 'bg-accent-soft border-accent/45'
                      : 'bg-inset border-line'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-ink">
                      Automaticky předvyplňovat každý den
                    </div>
                    <div className="text-[11px] text-ink-muted mt-0.5">
                      Zvolené pravidelné doplňky budou každý den automaticky odškrtnuté (můžeš je jedním klepnutím zrušit, pokud vynecháš).
                    </div>
                  </div>
                  <span
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      settings.autoCheckRegularSupplements ? 'bg-accent' : 'bg-line-strong'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                        settings.autoCheckRegularSupplements ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </span>
                </button>
              )}

              <div className="pt-1 border-t border-line">
                <button
                  type="button"
                  onClick={() => setShowSupplementDetails((v) => !v)}
                  className="w-full min-h-[38px] flex items-center justify-between gap-2 text-xs font-semibold text-ink-secondary hover:text-ink"
                >
                  <span>Vědecké souhrny a dávkování</span>
                  {showSupplementDetails ? (
                    <ChevronUp className="w-4 h-4 text-ink-muted shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" />
                  )}
                </button>

                {showSupplementDetails && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                    {SUPPLEMENT_CATALOG.map((sup) => (
                      <div
                        key={sup.key}
                        className="rounded-2xl bg-inset border border-line p-3.5 space-y-1 text-xs"
                      >
                        <div className="font-semibold text-ink">
                          {sup.name} · <span className="text-accent">{sup.dose}</span>
                        </div>
                        <p className="text-ink-secondary leading-relaxed">{sup.evidenceSummary}</p>
                        <p className="text-[11px] text-ink-muted">{sup.disclaimer}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </section>

      {/* Transparent Editable Coefficients */}
      <section className="rounded-3xl bg-surface/95 backdrop-blur-md border border-line-strong shadow-sm dark:shadow-none p-4 sm:p-5 space-y-3">
        <button
          type="button"
          onClick={() => setShowCoefficients((s) => !s)}
          className="w-full flex items-center justify-between gap-3 text-left"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-[#34D399]">
              <Scale className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink">
                Koeficienty svalové zátěže
              </h2>
              <p className="text-xs text-ink-muted">
                Váhy přímého (1.0) a nepřímého zapojení
              </p>
            </div>
          </div>
          {showCoefficients ? (
            <ChevronUp className="w-5 h-5 text-ink-muted shrink-0" />
          ) : (
            <ChevronDown className="w-5 h-5 text-ink-muted shrink-0" />
          )}
        </button>

        {showCoefficients && (
          <div className="pt-2 space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={resetCoefficients}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-elevated px-3 text-xs font-medium text-ink-secondary hover:bg-elevated-hover"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Obnovit výchozí koeficienty
              </button>
            </div>

            {(['climbing', 'badminton', 'cycling'] as SportType[]).map((sp) => {
              const coeffs = getEffectiveSportCoefficients(sp, settings);
              const spTheme = SPORT_VISUAL_THEMES[sp];
              return (
                <div
                  key={sp}
                  className="rounded-2xl bg-inset border border-line p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-sm font-bold ${spTheme.textAccentClass}`}>
                      {getSportLabel(sp)}
                    </span>
                    <span className="text-[11px] font-medium text-amber-700 dark:text-[#FBBF24]">
                      Praktický model ({DEFAULT_SPORT_COEFFICIENTS[sp].baseSetsPer60Min} ekv. s./h)
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(Object.entries(coeffs) as [MuscleGroupId, number][]).map(([mId, val]) => (
                      <label
                        key={mId}
                        className="flex items-center justify-between gap-2 rounded-xl bg-surface border border-line px-2.5 py-1.5 text-xs"
                      >
                        <span className="text-ink-secondary truncate">{MUSCLE_META[mId].name}</span>
                        <input
                          type="number"
                          min={0}
                          max={1}
                          step={0.05}
                          value={val}
                          onChange={(e) => updateSportCoeff(sp, mId, Number(e.target.value))}
                          className="w-14 rounded bg-inset border border-line px-1.5 py-1 text-right font-mono-tabular text-ink"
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
                  className="rounded-2xl bg-inset border border-line p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ink">{ex.name}</span>
                    <span className="text-[11px] text-amber-700 dark:text-[#FBBF24] shrink-0">Praktický model</span>
                  </div>
                  <p className="text-[11px] text-ink-muted">{ex.evidenceNote}</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(Object.entries(coeffs) as [MuscleGroupId, number][]).map(([mId, val]) => (
                      <label
                        key={mId}
                        className="flex items-center justify-between gap-2 rounded-xl bg-surface border border-line px-2.5 py-1.5 text-xs"
                      >
                        <span className="text-ink-secondary truncate">{MUSCLE_META[mId].name}</span>
                        <input
                          type="number"
                          min={0}
                          max={1}
                          step={0.05}
                          value={val}
                          onChange={(e) => updateExerciseCoeff(ex.id, mId, Number(e.target.value))}
                          className="w-14 rounded bg-inset border border-line px-1.5 py-1 text-right font-mono-tabular text-ink"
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
      <section className="rounded-3xl bg-surface/95 backdrop-blur-md border border-line-strong shadow-sm dark:shadow-none p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <BookOpen className="w-4 h-4" />
          </div>
          <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-ink">
            Metodika a záloha dat (JSON)
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={onOpenScienceModal}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-elevated px-4 text-xs font-semibold text-accent hover:bg-elevated-hover transition-colors"
          >
            <BookOpen className="w-4 h-4" />
            Vědecká metodika &amp; omezení
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-4 text-xs font-semibold text-accent-fg hover:bg-accent-hover transition-colors"
          >
            <Download className="w-4 h-4" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-elevated px-4 text-xs font-semibold text-ink hover:bg-elevated-hover transition-colors"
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

        <div className="pt-2 border-t border-line flex flex-wrap items-center justify-between gap-2">
          {confirmDemo ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onLoadDemoWeek();
                  setConfirmDemo(false);
                  notify('Ukázkový týden byl načten.');
                }}
                className="min-h-[42px] rounded-xl bg-amber-500 px-3.5 text-xs font-semibold text-slate-950"
              >
                Přepsat data ukázkovým týdnem
              </button>
              <button
                type="button"
                onClick={() => setConfirmDemo(false)}
                className="min-h-[42px] rounded-xl bg-elevated px-3 text-xs text-ink-secondary"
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
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-inset border border-line-strong px-3.5 text-xs font-medium text-ink-secondary hover:text-ink transition-colors"
            >
              <Sparkles className="w-4 h-4 text-accent" />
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
                className="min-h-[42px] rounded-xl bg-elevated px-3 text-xs text-ink-secondary"
              >
                Zrušit
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[42px] rounded-xl px-3 text-xs font-medium text-red-600 dark:text-[#F87171] hover:bg-red-500/10 transition-colors"
            >
              Vymazat všechna data
            </button>
          )}
        </div>
      </section>
    </div>
  );
};

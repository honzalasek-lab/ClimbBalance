import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  Moon,
  Pill,
  Share,
  ShieldCheck,
  Smartphone,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import { SUPPLEMENT_CATALOG } from '../data/physiology';
import { SPORT_VISUAL_THEMES } from '../data/sportThemes';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { AppSettings, SportType, SupplementKey } from '../types/training';
import { getSportLabel } from '../utils/calculations';
import { triggerHaptic } from '../utils/hapticsAndAudio';
import { SportVectorIcon } from './SportVectorIcon';

interface OnboardingWizardModalProps {
  settings: AppSettings;
  onComplete: (nextSettings: AppSettings) => void;
  onSkip: () => void;
}

const ALL_SPORTS: SportType[] = ['climbing', 'badminton', 'home', 'cycling'];
const SLEEP_PRESETS = [6.5, 7, 7.5, 8, 8.5];

export const OnboardingWizardModal: React.FC<OnboardingWizardModalProps> = ({
  settings,
  onComplete,
  onSkip,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [installSuccess, setInstallSuccess] = useState(false);

  const [selectedSports, setSelectedSports] = useState<SportType[]>(
    settings.enabledSports && settings.enabledSports.length > 0
      ? settings.enabledSports
      : ALL_SPORTS
  );
  const [sleepHours, setSleepHours] = useState<number>(settings.defaultSleepHours || 7.5);
  const [selectedSupplements, setSelectedSupplements] = useState<SupplementKey[]>(
    settings.regularSupplements ?? ['creatine', 'vitaminD3', 'magnesium', 'omega3']
  );
  const [autoCheckSupplements, setAutoCheckSupplements] = useState<boolean>(
    settings.autoCheckRegularSupplements ?? true
  );

  const handleInstallClick = async () => {
    triggerHaptic('tap', settings.hapticsEnabled);
    const accepted = await install();
    if (accepted) {
      triggerHaptic('success', settings.hapticsEnabled);
      setInstallSuccess(true);
    }
  };

  const toggleSport = (sp: SportType) => {
    triggerHaptic('tap', settings.hapticsEnabled);
    setSelectedSports((prev) => {
      if (prev.includes(sp)) {
        if (prev.length <= 1) return prev;
        return prev.filter((s) => s !== sp);
      }
      return ALL_SPORTS.filter((s) => s === sp || prev.includes(s));
    });
  };

  const toggleSupplement = (key: SupplementKey) => {
    triggerHaptic('tap', settings.hapticsEnabled);
    setSelectedSupplements((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleFinish = () => {
    triggerHaptic('success', settings.hapticsEnabled);
    const hasSupplements = selectedSupplements.length > 0;
    onComplete({
      ...settings,
      enabledSports: selectedSports,
      defaultSleepHours: sleepHours,
      regularSupplements: selectedSupplements,
      showSupplements: hasSupplements,
      autoCheckRegularSupplements: hasSupplements ? autoCheckSupplements : false,
      onboardingCompleted: true,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4 overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="w-full max-w-lg max-h-[94dvh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl bg-surface border border-line-strong text-ink shadow-2xl">
        {/* Header with step indicator */}
        <div className="px-5 pt-4 pb-3 border-b border-line shrink-0 space-y-3">
          <div className="mx-auto h-1 w-10 rounded-full bg-line-strong sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="./pwa-192x192.png"
                alt="KineLoad"
                className="h-10 w-10 rounded-full border border-line bg-white object-cover shadow-xs shrink-0"
              />
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-accent">
                  Úvodní nastavení · {step + 1} / 3
                </div>
                <h2
                  id="onboarding-title"
                  className="text-base sm:text-lg font-bold tracking-tight text-ink truncate"
                >
                  {step === 0
                    ? 'Instalace aplikace KineLoad'
                    : step === 1
                      ? 'Tvoje sporty a spánek'
                      : 'Pravidelná suplementace'}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onSkip}
              aria-label="Přeskočit úvodní nastavení"
              className="min-h-[38px] inline-flex items-center gap-1 rounded-xl bg-inset border border-line px-2.5 text-xs font-semibold text-ink-muted hover:text-ink hover:bg-elevated transition-colors shrink-0"
            >
              <span>Přeskočit</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Step progress bar */}
          <div className="grid grid-cols-3 gap-1.5">
            {[0, 1, 2].map((idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Krok ${idx + 1}`}
                onClick={() => setStep(idx as 0 | 1 | 2)}
                className={`h-1.5 rounded-full transition-all ${
                  idx <= step ? 'bg-accent' : 'bg-inset border border-line'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 space-y-4">
          {step === 0 && (
            <div className="space-y-4">
              <p className="text-sm text-ink-secondary leading-relaxed">
                Přidej si KineLoad přímo na plochu telefonu — poběží jako samostatná aplikace bez lišty prohlížeče a funguje i offline.
              </p>

              {/* 3 compact benefits */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-2xl bg-inset border border-line p-3 text-center space-y-1.5">
                  <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div className="text-[11px] font-bold text-ink leading-tight">
                    Celá obrazovka
                  </div>
                </div>
                <div className="rounded-2xl bg-inset border border-line p-3 text-center space-y-1.5">
                  <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    <WifiOff className="w-4 h-4" />
                  </div>
                  <div className="text-[11px] font-bold text-ink leading-tight">
                    Funguje offline
                  </div>
                </div>
                <div className="rounded-2xl bg-inset border border-line p-3 text-center space-y-1.5">
                  <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="text-[11px] font-bold text-ink leading-tight">
                    Data jen v mobilu
                  </div>
                </div>
              </div>

              {/* Dynamic PWA Install Action */}
              {isInstalled || installSuccess ? (
                <div className="rounded-2xl bg-emerald-500/12 border-2 border-emerald-500/40 p-4 flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                      Aplikace je nainstalována
                    </div>
                    <div className="text-xs text-ink-secondary">
                      Můžeš pokračovat na rychlé nastavení sportů a suplementace.
                    </div>
                  </div>
                </div>
              ) : isInstallable ? (
                <div className="rounded-2xl bg-accent-soft border-2 border-accent/45 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-accent">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>Připraveno k instalaci jedním klepnutím</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-3 text-sm font-bold text-accent-fg hover:bg-accent-hover active:scale-[0.99] transition-all shadow-sm"
                  >
                    <Download className="w-4 h-4" />
                    Nainstalovat KineLoad na plochu
                  </button>
                </div>
              ) : isIOS ? (
                <div className="rounded-2xl bg-inset border border-line-strong p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-ink">
                    <Share className="w-4 h-4 text-accent shrink-0" />
                    <span>Jak nainstalovat na iPhone / iPad (Safari)</span>
                  </div>
                  <ol className="space-y-1.5 text-xs text-ink-secondary list-decimal list-inside leading-relaxed">
                    <li>
                      Klepni na ikonu <strong className="text-ink">Sdílet</strong> ve spodní liště Safari.
                    </li>
                    <li>
                      Sjeď níže a zvol <strong className="text-accent">Přidat na plochu</strong>.
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="rounded-2xl bg-inset border border-line-strong p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-ink">
                    <Download className="w-4 h-4 text-accent shrink-0" />
                    <span>Jak přidat na plochu telefonu / počítače</span>
                  </div>
                  <ol className="space-y-1.5 text-xs text-ink-secondary list-decimal list-inside leading-relaxed">
                    <li>
                      V Chrome / Edge otevři menu <strong className="text-ink">⋮</strong> (nebo ikonu instalace v adresním řádku).
                    </li>
                    <li>
                      Zvol <strong className="text-accent">Nainstalovat aplikaci</strong> nebo{' '}
                      <strong className="text-ink">Přidat na plochu</strong>.
                    </li>
                  </ol>
                </div>
              )}

              <p className="text-[11px] text-ink-muted text-center">
                Instalaci najdeš i později kdykoli v záložce Nastavení.
              </p>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="text-xs font-bold text-ink">Které sporty děláš?</div>
                <p className="text-xs text-ink-muted">
                  Zobrazí se jen vybrané sporty. Kdykoli je můžeš zapnout nebo vypnout v Nastavení.
                </p>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  {ALL_SPORTS.map((sp) => {
                    const active = selectedSports.includes(sp);
                    const spTheme = SPORT_VISUAL_THEMES[sp];
                    return (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => toggleSport(sp)}
                        className={`min-h-[58px] flex items-center justify-between gap-2 rounded-2xl border-2 px-3 py-2.5 text-left transition-all ${
                          active
                            ? spTheme.activeChipClass
                            : 'bg-inset border-line text-ink-muted hover:text-ink'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${spTheme.iconBoxClass}`}
                          >
                            <SportVectorIcon sport={sp} className="w-4 h-4" />
                          </span>
                          <span className="text-xs font-bold leading-tight">
                            {getSportLabel(sp)}
                          </span>
                        </div>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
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

              <div className="rounded-2xl bg-inset border border-line p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Moon className="w-4 h-4 text-accent shrink-0" />
                    <span className="text-xs font-bold text-ink">Tvá běžná délka spánku</span>
                  </div>
                  <span className="font-mono-tabular text-xs font-bold text-accent">
                    {String(sleepHours).replace('.', ',')} h
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {SLEEP_PRESETS.map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => {
                        triggerHaptic('tap', settings.hapticsEnabled);
                        setSleepHours(h);
                      }}
                      className={`min-h-[42px] rounded-xl font-mono-tabular text-xs font-bold transition-colors ${
                        sleepHours === h
                          ? 'bg-accent text-accent-fg shadow-sm'
                          : 'bg-surface border border-line text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {String(h).replace('.', ',')} h
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-ink-muted">
                  Používá se k vyhodnocení spánkového deficitu a doporučené regenerace.
                </p>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Zaškrtni doplňky, které bereš pravidelně. Ostatní tě nebudou rušit — kdykoli to upravíš v Nastavení.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap', settings.hapticsEnabled);
                    setSelectedSupplements([]);
                  }}
                  className="shrink-0 rounded-xl bg-inset border border-line px-2.5 py-1.5 text-[11px] font-semibold text-ink-muted hover:text-ink transition-colors"
                >
                  Neberu žádné
                </button>
              </div>

              <div className="space-y-2">
                {SUPPLEMENT_CATALOG.map((sup) => {
                  const active = selectedSupplements.includes(sup.key);
                  return (
                    <button
                      key={sup.key}
                      type="button"
                      onClick={() => toggleSupplement(sup.key)}
                      className={`w-full min-h-[56px] flex items-center justify-between gap-3 rounded-2xl border-2 px-3.5 py-2.5 text-left transition-all ${
                        active
                          ? 'bg-emerald-50 border-emerald-500/50 dark:bg-[#17251E] dark:border-[#22C55E]/45'
                          : 'bg-inset border-line hover:border-line-strong'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            active
                              ? 'bg-emerald-500/20 text-emerald-700 dark:text-[#4ADE80]'
                              : 'bg-surface text-ink-muted'
                          }`}
                        >
                          <Pill className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-ink truncate">{sup.name}</div>
                          <div className="text-[11px] text-ink-muted truncate">
                            {sup.dose} · {sup.timing}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          active
                            ? 'bg-emerald-600 border-emerald-600 text-white dark:bg-[#22C55E] dark:border-[#22C55E] dark:text-[#052E16]'
                            : 'border-line-strong bg-transparent'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedSupplements.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap', settings.hapticsEnabled);
                    setAutoCheckSupplements((v) => !v);
                  }}
                  className={`w-full rounded-2xl border p-3.5 flex items-center justify-between gap-3 text-left transition-colors ${
                    autoCheckSupplements
                      ? 'bg-accent-soft border-accent/45'
                      : 'bg-inset border-line'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-ink">
                      Předvyplňovat pravidelné doplňky automaticky
                    </div>
                    <div className="text-[11px] text-ink-muted mt-0.5 leading-snug">
                      Když je bereš denně, nemusíš je každý den odklikávat — jen odškrtneš, pokud vynecháš.
                    </div>
                  </div>
                  <span
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      autoCheckSupplements ? 'bg-accent' : 'bg-line-strong'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                        autoCheckSupplements ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-5 py-3.5 border-t border-line bg-surface shrink-0 flex items-center gap-2.5">
          {step > 0 && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap', settings.hapticsEnabled);
                setStep((s) => (s === 2 ? 1 : 0));
              }}
              className="min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-2xl bg-inset border border-line-strong px-4 text-xs sm:text-sm font-semibold text-ink hover:bg-elevated transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Zpět
            </button>
          )}

          {step < 2 ? (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap', settings.hapticsEnabled);
                setStep((s) => (s === 0 ? 1 : 2));
              }}
              className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-4 text-sm font-bold text-accent-fg hover:bg-accent-hover active:scale-[0.99] transition-all"
            >
              <span>{step === 0 ? 'Pokračovat k nastavení' : 'Další: Suplementace'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 dark:bg-[#22C55E] px-4 text-sm font-bold text-white dark:text-[#052E16] hover:opacity-95 active:scale-[0.99] transition-all"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>Uložit a spustit KineLoad</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

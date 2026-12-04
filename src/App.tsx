import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, BarChart3, Dumbbell, Home, Settings, ShieldCheck, X } from 'lucide-react';
import { GeminiCoachModal } from './components/GeminiCoachModal';
import { MorningCheckInModal } from './components/MorningCheckInModal';
import { MuscleDetailSheet } from './components/MuscleDetailSheet';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OverviewTab } from './components/OverviewTab';
import { ProgressTab } from './components/ProgressTab';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QuickLogModal } from './components/QuickLogModal';
import { RecoveryModal } from './components/RecoveryModal';
import { ScienceModal } from './components/ScienceModal';
import { SettingsTab } from './components/SettingsTab';
import { WorkoutTab } from './components/WorkoutTab';
import { createDemoWeekState, createInitialEmptyState } from './data/physiology';
import {
  AppDataState,
  AppSettings,
  DailySupplements,
  JointTendonId,
  MorningCheckIn,
  MuscleGroupId,
  SportType,
  SupplementKey,
  WorkoutEntry,
} from './types/training';
import {
  clearWorkoutDraft,
  computeAllJointStats,
  computeAllMuscleStats,
  computeRecoverySummary,
  getTodayCheckIn,
  getTodayDateStr,
  loadAppStateWithMeta,
  saveAppState,
} from './utils/calculations';
import { triggerHaptic } from './utils/hapticsAndAudio';

type MainTab = 'overview' | 'workout' | 'progress' | 'settings';

export default function App() {
  const initialLoadRef = useRef<ReturnType<typeof loadAppStateWithMeta> | null>(null);
  if (!initialLoadRef.current) {
    initialLoadRef.current = loadAppStateWithMeta();
  }
  const [state, setState] = useState<AppDataState>(() => initialLoadRef.current!.state);
  const [storageWarning, setStorageWarning] = useState<string | null>(() =>
    initialLoadRef.current!.recoveredFromCorruption
      ? 'Původní lokální data byla poškozena a byla zazálohována. Zkus obnovit zálohu JSON v Nastavení.'
      : null
  );
  const skipNextSaveRef = useRef<boolean>(initialLoadRef.current!.recoveredFromCorruption);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [activeTab, setActiveTab] = useState<MainTab>('overview');
  const [progressPeriodDays, setProgressPeriodDays] = useState<7 | 30 | 60 | 90 | 365>(7);
  const [editingWorkout, setEditingWorkout] = useState<WorkoutEntry | null>(null);
  const [repeatingWorkout, setRepeatingWorkout] = useState<WorkoutEntry | null>(null);

  // Modals
  const [quickLogTarget, setQuickLogTarget] = useState<{
    sport: SportType;
    minutes: number;
  } | null>(null);
  const [morningCheckInOpen, setMorningCheckInOpen] = useState(false);
  const [recoveryModalOpen, setRecoveryModalOpen] = useState(false);
  const [scienceModalOpen, setScienceModalOpen] = useState(false);
  const [geminiCoachOpen, setGeminiCoachOpen] = useState(false);
  const [highlightAiSetup, setHighlightAiSetup] = useState(false);
  const [selectedMuscleId, setSelectedMuscleId] = useState<MuscleGroupId | null>(null);
  const [selectedJointId, setSelectedJointId] = useState<JointTendonId | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Refresh clock across midnight / returning from background
  useEffect(() => {
    const refreshNow = () => setNowMs(Date.now());
    const interval = window.setInterval(refreshNow, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') refreshNow();
    };
    window.addEventListener('focus', refreshNow);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshNow);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Global Escape key handler for closing the topmost open modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (selectedMuscleId || selectedJointId) {
        setSelectedMuscleId(null);
        setSelectedJointId(null);
      } else if (quickLogTarget) {
        setQuickLogTarget(null);
      } else if (morningCheckInOpen) {
        setMorningCheckInOpen(false);
      } else if (geminiCoachOpen) {
        setGeminiCoachOpen(false);
      } else if (scienceModalOpen) {
        setScienceModalOpen(false);
      } else if (recoveryModalOpen) {
        setRecoveryModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    selectedMuscleId,
    selectedJointId,
    quickLogTarget,
    morningCheckInOpen,
    geminiCoachOpen,
    scienceModalOpen,
    recoveryModalOpen,
  ]);

  useEffect(() => {
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    const res = saveAppState(state);
    if (!res.ok && res.error) {
      setStorageWarning(res.error);
    }
  }, [state]);

  const showToast = (text: string) => {
    setToastText(text);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastText(null), 2600);
  };

  // Unified derived calculations from single source of truth
  const activePeriodDays = activeTab === 'progress' ? progressPeriodDays : 7;
  const muscleStats = useMemo(
    () => computeAllMuscleStats(state, activePeriodDays, nowMs),
    [state, activePeriodDays, nowMs]
  );
  const jointStats = useMemo(
    () => computeAllJointStats(state, nowMs, activePeriodDays),
    [state, activePeriodDays, nowMs]
  );
  const recovery = useMemo(() => computeRecoverySummary(state, nowMs), [state, nowMs]);
  const todayCheckIn = useMemo(
    () => getTodayCheckIn(state.checkIns, nowMs),
    [state.checkIns, nowMs]
  );

  const todayStr = getTodayDateStr(nowMs);
  const todaySupplements: DailySupplements = state.supplements[todayStr] ?? {
    creatine: false,
    vitaminD3: false,
    magnesium: false,
    omega3: false,
  };

  const switchTab = (tab: MainTab, targetSectionId?: string) => {
    triggerHaptic('tap', state.settings.hapticsEnabled);
    if (tab !== 'workout') {
      setEditingWorkout(null);
      setRepeatingWorkout(null);
    }
    if (tab !== 'settings') {
      setHighlightAiSetup(false);
    }
    if (tab === 'progress' && targetSectionId === 'anatomy-map-section') {
      setProgressPeriodDays(7);
    }
    setActiveTab(tab);
    if (targetSectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(targetSectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 90);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openAiSettingsInTab = () => {
    triggerHaptic('tap', state.settings.hapticsEnabled);
    setGeminiCoachOpen(false);
    setHighlightAiSetup(true);
    setActiveTab('settings');
    window.setTimeout(() => {
      document
        .getElementById('ai-provider-settings')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleOpenAiConsult = () => {
    triggerHaptic('tap', state.settings.hapticsEnabled);
    setGeminiCoachOpen(true);
  };

  const handleSaveQuickLog = (entry: WorkoutEntry) => {
    triggerHaptic('success', state.settings.hapticsEnabled);
    setState((prev) => ({
      ...prev,
      workouts: [entry, ...prev.workouts],
    }));
    setQuickLogTarget(null);
    showToast('Aktivita uložena · svalová mapa aktualizována');
  };

  const handleSaveWorkout = (entry: WorkoutEntry, isEdit: boolean) => {
    triggerHaptic('success', state.settings.hapticsEnabled);
    setState((prev) => ({
      ...prev,
      workouts: isEdit
        ? prev.workouts.map((w) => (w.id === entry.id ? entry : w))
        : [entry, ...prev.workouts],
    }));
    setEditingWorkout(null);
    setRepeatingWorkout(null);
    setActiveTab('progress');
    showToast(isEdit ? 'Záznam upraven' : 'Trénink uložen');
  };

  const handleDeleteWorkout = (workoutId: string) => {
    triggerHaptic('warning', state.settings.hapticsEnabled);
    setState((prev) => ({
      ...prev,
      workouts: prev.workouts.filter((w) => w.id !== workoutId),
    }));
    showToast('Záznam smazán · statistiky přepočítány');
  };

  const handleEditWorkout = (workout: WorkoutEntry) => {
    triggerHaptic('tap', state.settings.hapticsEnabled);
    setRepeatingWorkout(null);
    setEditingWorkout(workout);
    setActiveTab('workout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRepeatLastWorkout = (lastWorkout: WorkoutEntry) => {
    triggerHaptic('tap', state.settings.hapticsEnabled);
    setEditingWorkout(null);
    setRepeatingWorkout(lastWorkout);
    setActiveTab('workout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveMorningCheckIn = (checkIn: MorningCheckIn) => {
    triggerHaptic('success', state.settings.hapticsEnabled);
    setState((prev) => {
      const filtered = prev.checkIns.filter((c) => c.date !== checkIn.date);
      return {
        ...prev,
        checkIns: [checkIn, ...filtered],
      };
    });
    setMorningCheckInOpen(false);
    showToast('Ranní check-in uložen');
  };

  const handleToggleSupplement = (key: SupplementKey) => {
    triggerHaptic('tap', state.settings.hapticsEnabled);
    setState((prev) => {
      const current = prev.supplements[todayStr] ?? {
        creatine: false,
        vitaminD3: false,
        magnesium: false,
        omega3: false,
      };
      return {
        ...prev,
        supplements: {
          ...prev.supplements,
          [todayStr]: {
            ...current,
            [key]: !current[key],
          },
        },
      };
    });
  };

  const handleUpdateSettings = (nextSettings: AppSettings) => {
    setState((prev) => ({ ...prev, settings: nextSettings }));
  };

  const handleLoadDemoWeek = () => {
    triggerHaptic('success', state.settings.hapticsEnabled);
    clearWorkoutDraft();
    setState(createDemoWeekState());
    setStorageWarning(null);
    showToast('Ukázkový týden načten');
  };

  const handleResetAllData = () => {
    triggerHaptic('warning', state.settings.hapticsEnabled);
    clearWorkoutDraft();
    setState(createInitialEmptyState());
    setStorageWarning(null);
    showToast('Deník vyčištěn');
  };

  const navItems: { id: MainTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Přehled', icon: <Home className="w-[22px] h-[22px]" /> },
    { id: 'workout', label: 'Trénink', icon: <Dumbbell className="w-[22px] h-[22px]" /> },
    { id: 'progress', label: 'Progres', icon: <BarChart3 className="w-[22px] h-[22px]" /> },
    { id: 'settings', label: 'Nastavení', icon: <Settings className="w-[22px] h-[22px]" /> },
  ];

  const recentWorkouts = useMemo(
    () => [...state.workouts].sort((a, b) => b.timestamp - a.timestamp),
    [state.workouts]
  );

  return (
    <div className="min-h-screen bg-[#0E1113] text-[#E6E9ED] flex flex-col">
      {/* Top Bar: Compact 52px on mobile, clean 3-zone contract on desktop */}
      <header className="sticky top-0 z-30 h-[52px] md:h-16 bg-[#0E1113]/90 backdrop-blur-md border-b border-white/[0.06]">
        <div className="mx-auto max-w-7xl h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand title */}
          <button
            type="button"
            onClick={() => switchTab('overview')}
            className="inline-flex items-center gap-2.5 text-base sm:text-lg font-bold tracking-tight text-[#E6E9ED] whitespace-nowrap shrink-0 text-left"
          >
            <img
              src="./pwa-192x192.png"
              alt=""
              aria-hidden="true"
              className="h-7 w-7 rounded-lg object-cover border border-[#38BDF8]/35 shrink-0"
            />
            <span>KineLoad</span>
          </button>

          {/* Zone 2: Desktop nav links (single-line) */}
          <nav
            aria-label="Hlavní navigace"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`py-1.5 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  activeTab === item.id
                    ? 'border-[#A8C7FA] text-[#E6E9ED]'
                    : 'border-transparent text-[#9BA3AF] hover:text-[#E6E9ED]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single contextual primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap', state.settings.hapticsEnabled);
                setRecoveryModalOpen(true);
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#1E252D] px-3 py-1.5 text-xs font-semibold text-[#A8C7FA] hover:bg-[#27303A] transition-colors whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="w-4 h-4" />
              Regenerace
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 pt-4 sm:pt-6 pb-36 md:pb-10">
        <PWAInstallButton variant="banner" />

        {storageWarning && (
          <div
            role="alert"
            className="mb-4 flex items-start justify-between gap-3 rounded-2xl bg-[#2A1B1C] border border-[#EF4444]/40 px-4 py-3 text-xs text-[#FECACA]"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" />
              <span>{storageWarning}</span>
            </div>
            <button
              type="button"
              onClick={() => setStorageWarning(null)}
              aria-label="Zavřít upozornění"
              className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg hover:bg-white/10 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {activeTab === 'overview' && (
          <OverviewTab
            workouts={state.workouts}
            settings={state.settings}
            todayCheckIn={todayCheckIn}
            todaySupplements={todaySupplements}
            recovery={recovery}
            nowMs={nowMs}
            onQuickLog={(sport, minutes) => {
              triggerHaptic('tap', state.settings.hapticsEnabled);
              setQuickLogTarget({ sport, minutes });
            }}
            onRepeatLastWorkout={handleRepeatLastWorkout}
            onEditWorkout={handleEditWorkout}
            onOpenMorningCheckIn={() => {
              triggerHaptic('tap', state.settings.hapticsEnabled);
              setMorningCheckInOpen(true);
            }}
            onOpenRecoveryModal={() => {
              triggerHaptic('tap', state.settings.hapticsEnabled);
              setRecoveryModalOpen(true);
            }}
            onOpenGeminiCoach={handleOpenAiConsult}
            onToggleSupplement={handleToggleSupplement}
            onNavigateToTab={switchTab}
            onLoadDemoWeek={handleLoadDemoWeek}
          />
        )}

        {activeTab === 'workout' && (
          <WorkoutTab
            settings={state.settings}
            workouts={state.workouts}
            editingWorkout={editingWorkout}
            repeatingWorkout={repeatingWorkout}
            onCancelEdit={() => {
              const wasRepeating = Boolean(repeatingWorkout);
              setEditingWorkout(null);
              setRepeatingWorkout(null);
              switchTab(wasRepeating ? 'overview' : 'progress');
            }}
            onSaveWorkout={handleSaveWorkout}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressTab
            state={state}
            periodDays={progressPeriodDays}
            onPeriodDaysChange={setProgressPeriodDays}
            muscleStats={muscleStats}
            jointStats={jointStats}
            weeklyAuTrend={recovery.weeklyAuTrend}
            nowMs={nowMs}
            onSelectMuscle={(id) => {
              triggerHaptic('tap', state.settings.hapticsEnabled);
              setSelectedJointId(null);
              setSelectedMuscleId(id);
            }}
            onSelectJoint={(id) => {
              triggerHaptic('tap', state.settings.hapticsEnabled);
              setSelectedMuscleId(null);
              setSelectedJointId(id);
            }}
            onEditWorkout={handleEditWorkout}
            onDeleteWorkout={handleDeleteWorkout}
            onOpenGeminiCoach={handleOpenAiConsult}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab
            state={state}
            onUpdateSettings={handleUpdateSettings}
            onImportState={(imported) => {
              setState(imported);
              triggerHaptic('success', imported.settings.hapticsEnabled);
            }}
            onOpenScienceModal={() => setScienceModalOpen(true)}
            onLoadDemoWeek={handleLoadDemoWeek}
            onResetAllData={handleResetAllData}
            highlightAiSetup={highlightAiSetup}
            onDismissAiSetupHighlight={() => setHighlightAiSetup(false)}
            onOpenAiConsultAfterSetup={() => {
              setHighlightAiSetup(false);
              setGeminiCoachOpen(true);
            }}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (lifted ~5mm above gesture / Circle to Search bar) */}
      <nav
        aria-label="Mobilní navigace"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#14181C]/95 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-4 items-center gap-1.5 px-2.5 pt-2.5 pb-[max(28px,env(safe-area-inset-bottom))]"
      >
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => switchTab(item.id)}
              className={`min-h-[56px] w-full flex flex-col items-center justify-center gap-1 rounded-xl border px-1.5 py-1.5 transition-all active:scale-[0.97] ${
                active
                  ? 'bg-[#A8C7FA]/16 border-[#A8C7FA]/55 text-[#A8C7FA]'
                  : 'bg-[#1B2026]/80 border-white/[0.1] text-[#9BA3AF] hover:border-white/[0.18] hover:text-[#E6E9ED]'
              }`}
            >
              {item.icon}
              <span
                className={`text-[11px] leading-none tracking-tight ${
                  active ? 'text-[#E6E9ED] font-semibold' : 'font-medium text-[#9BA3AF]'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <OfflineIndicator />

      {/* Toast Notification */}
      {toastText && (
        <div
          role="status"
          className="fixed bottom-[calc(92px_+_max(28px,env(safe-area-inset-bottom)))] md:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-2xl bg-[#222830] border border-white/[0.12] px-4 py-2.5 text-xs font-medium text-[#E6E9ED] shadow-xl whitespace-nowrap"
        >
          {toastText}
        </div>
      )}

      {/* Modals */}
      {quickLogTarget && (
        <QuickLogModal
          initialSport={quickLogTarget.sport}
          initialDurationMin={quickLogTarget.minutes}
          settings={state.settings}
          workouts={state.workouts}
          onSave={handleSaveQuickLog}
          onClose={() => setQuickLogTarget(null)}
        />
      )}

      {morningCheckInOpen && (
        <MorningCheckInModal
          existingToday={todayCheckIn}
          defaultSleepHours={state.settings.defaultSleepHours}
          defaultFatigue={state.settings.defaultMorningFatigue}
          hapticsEnabled={state.settings.hapticsEnabled}
          soundEnabled={state.settings.soundEnabled}
          onSave={handleSaveMorningCheckIn}
          onClose={() => setMorningCheckInOpen(false)}
        />
      )}

      <RecoveryModal
        isOpen={recoveryModalOpen}
        onClose={() => setRecoveryModalOpen(false)}
        recovery={recovery}
        muscleStats={muscleStats}
        jointStats={jointStats}
        recentWorkouts={recentWorkouts}
        onSelectMuscle={(id) => {
          triggerHaptic('tap', state.settings.hapticsEnabled);
          setSelectedJointId(null);
          setSelectedMuscleId(id);
        }}
        onSelectJoint={(id) => {
          triggerHaptic('tap', state.settings.hapticsEnabled);
          setSelectedMuscleId(null);
          setSelectedJointId(id);
        }}
      />

      <MuscleDetailSheet
        muscle={selectedMuscleId ? muscleStats[selectedMuscleId] : null}
        joint={selectedJointId ? jointStats[selectedJointId] : null}
        onClose={() => {
          setSelectedMuscleId(null);
          setSelectedJointId(null);
        }}
      />

      <ScienceModal isOpen={scienceModalOpen} onClose={() => setScienceModalOpen(false)} />

      <GeminiCoachModal
        isOpen={geminiCoachOpen}
        onClose={() => setGeminiCoachOpen(false)}
        state={state}
        onOpenAiSettings={openAiSettingsInTab}
        onSwitchToBuiltin={() => {
          triggerHaptic('tap', state.settings.hapticsEnabled);
          setState((prev) => ({
            ...prev,
            settings: {
              ...prev.settings,
              preferredAiProvider: 'builtin_gemini',
              aiConfigured: true,
            },
          }));
        }}
      />
    </div>
  );
}

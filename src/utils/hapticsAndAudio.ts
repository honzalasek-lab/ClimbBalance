import { RestTimerSound } from '../types/training';

let lastDetentTime = 0;
let audioCtx: AudioContext | null = null;

export interface RestTimerSoundOption {
  id: RestTimerSound;
  label: string;
  description: string;
}

export const REST_TIMER_SOUND_OPTIONS: RestTimerSoundOption[] = [
  {
    id: 'stopwatch',
    label: 'Sportovní stopky',
    description: 'Výrazné trojité pípnutí (nejlépe slyšet)',
  },
  {
    id: 'gong',
    label: 'Tréninkový gong',
    description: 'Hlasitý zvonkový úder jako v tělocvičně',
  },
  {
    id: 'signal',
    label: 'Dvojitý signál',
    description: 'Zřetelný dvoutónový alarm pauzy',
  },
  {
    id: 'chime',
    label: 'Jemný zvonkový tón',
    description: 'Klasický čistý akord (klidnější)',
  },
];

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudio(): void {
  try {
    getAudioContext();
  } catch {
    // Ignore audio context errors
  }
}

export function isVibrationSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function triggerHaptic(
  type: 'tap' | 'detent' | 'success' | 'timer' | 'warning',
  enabled: boolean = true
): void {
  if (!enabled || !isVibrationSupported()) {
    return;
  }
  try {
    switch (type) {
      case 'detent': {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (now - lastDetentTime < 35) return;
        lastDetentTime = now;
        navigator.vibrate(12);
        break;
      }
      case 'tap':
        navigator.vibrate(12);
        break;
      case 'success':
        navigator.vibrate([14, 30, 18]);
        break;
      case 'timer':
        // Strong, unmistakable 3-pulse finish pattern for rest timer completion
        navigator.vibrate([240, 100, 240, 100, 380]);
        break;
      case 'warning':
        navigator.vibrate([25, 40, 25]);
        break;
    }
  } catch {
    // Ignore vibration permission or browser unsupported errors
  }
}

export function playDetentClick(enabled: boolean = true): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1150, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.009);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.01);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.012);
  } catch {
    // Ignore blocked audio
  }
}

export function triggerDetentFeedback(
  hapticsEnabled: boolean = true,
  soundEnabled: boolean = true
): void {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (now - lastDetentTime < 35) return;
  lastDetentTime = now;

  if (hapticsEnabled && isVibrationSupported()) {
    try {
      navigator.vibrate(12);
    } catch {
      // Ignore vibration permission or browser unsupported errors
    }
  }

  if (soundEnabled) {
    playDetentClick(true);
  }
}

function createMasterOutput(ctx: AudioContext): AudioNode {
  try {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-10, ctx.currentTime);
    comp.knee.setValueAtTime(12, ctx.currentTime);
    comp.ratio.setValueAtTime(6, ctx.currentTime);
    comp.attack.setValueAtTime(0.003, ctx.currentTime);
    comp.release.setValueAtTime(0.15, ctx.currentTime);
    comp.connect(ctx.destination);
    return comp;
  } catch {
    return ctx.destination;
  }
}

export function playTimerChime(
  enabled: boolean = true,
  sound: RestTimerSound = 'stopwatch'
): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const out = createMasterOutput(ctx);

    const scheduleTone = (
      freq: number,
      startOffset: number,
      duration: number,
      volume: number,
      wave: OscillatorType = 'triangle',
      endFreq?: number
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + startOffset + duration);
      }
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.linearRampToValueAtTime(volume, now + startOffset + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.03);
    };

    if (sound === 'stopwatch') {
      // Crisp, punchy athletic stopwatch triple-beep (high intelligibility on phone speakers)
      const pulses = [
        { offset: 0, freq: 1396.91, dur: 0.14 }, // F6
        { offset: 0.2, freq: 1396.91, dur: 0.14 }, // F6
        { offset: 0.4, freq: 1864.66, dur: 0.36 }, // Bb6 (final long accent)
      ];
      for (const p of pulses) {
        scheduleTone(p.freq, p.offset, p.dur, 0.52, 'square');
        scheduleTone(p.freq * 0.5, p.offset, p.dur, 0.38, 'triangle');
      }
      return;
    }

    if (sound === 'gong') {
      // Resonant gym boxing bell / gong strike (rich metallic harmonics)
      const partials = [
        { freq: 587.33, vol: 0.58, dur: 1.05, wave: 'triangle' as OscillatorType },
        { freq: 1174.66, vol: 0.38, dur: 0.85, wave: 'sine' as OscillatorType },
        { freq: 1765.0, vol: 0.28, dur: 0.65, wave: 'sine' as OscillatorType },
        { freq: 2349.32, vol: 0.22, dur: 0.45, wave: 'triangle' as OscillatorType },
        { freq: 3110.0, vol: 0.16, dur: 0.22, wave: 'square' as OscillatorType },
      ];
      for (const part of partials) {
        scheduleTone(part.freq, 0, part.dur, part.vol, part.wave);
      }
      // Subtle metallic second ring
      scheduleTone(1174.66, 0.22, 0.65, 0.22, 'sine');
      return;
    }

    if (sound === 'signal') {
      // Loud double ascending horn / interval signal
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2800, now);
      filter.connect(out);

      const scheduleFiltered = (freq: number, offset: number, dur: number, vol: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.linearRampToValueAtTime(vol, now + offset + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
        osc.connect(gain);
        gain.connect(filter);
        osc.start(now + offset);
        osc.stop(now + offset + dur + 0.03);
      };

      scheduleFiltered(880, 0, 0.17, 0.45); // A5
      scheduleFiltered(1174.66, 0.16, 0.24, 0.52); // D6
      scheduleFiltered(880, 0.48, 0.17, 0.45); // A5
      scheduleFiltered(1174.66, 0.64, 0.34, 0.56); // D6
      return;
    }

    // 'chime' — clearer, brighter version of the gentle chord chime
    scheduleTone(587.33, 0, 0.24, 0.42, 'triangle'); // D5
    scheduleTone(880.0, 0.16, 0.36, 0.46, 'triangle'); // A5
    scheduleTone(1174.66, 0.32, 0.48, 0.42, 'sine'); // D6
  } catch {
    // Audio playback blocked or unavailable
  }
}

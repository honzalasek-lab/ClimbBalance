let lastDetentTime = 0;
let audioCtx: AudioContext | null = null;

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

export function triggerHaptic(
  type: 'tap' | 'detent' | 'success' | 'timer' | 'warning',
  enabled: boolean = true
): void {
  if (!enabled || typeof navigator === 'undefined' || !('vibrate' in navigator)) {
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
        navigator.vibrate([80, 60, 80, 60, 140]);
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

  if (hapticsEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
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

export function playTimerChime(enabled: boolean = true): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const playTone = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.18, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    // Clean Pixel-like double chime
    playTone(587.33, 0, 0.18); // D5
    playTone(880.0, 0.16, 0.32); // A5
  } catch {
    // Audio playback blocked or unavailable
  }
}

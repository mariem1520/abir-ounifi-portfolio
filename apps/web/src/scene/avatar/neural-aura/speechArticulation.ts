/**
 * Isolated zero-allocation runtime articulation state & timeline solver for P4 — NEURAL AURA.
 *
 * Smoothly blends:
 *  - Mode 1 (`word-viseme-fft`): Backend `edge-tts` WordBoundary-derived 5-channel viseme cues
 *    locked to the hardware `AudioContext` clock and modulated by real Web Audio RMS & high-band FFT.
 *  - Mode 2 (`spectral-fft`): Pure Web Audio API 3-band spectral FFT (low/mid/high + RMS) when
 *    word-boundary timing is unavailable (e.g., offline `windows_sapi` WAV or commercial TTS).
 *  - Mode 3 (`mic-fft`): Live microphone RMS & spectral energy strictly for LISTENING convergence.
 *  - Mode 4 (`fallback-cadence`): Explicitly non-FFT fallback when browser SpeechSynthesis runs.
 *
 * Updating mutable numeric fields directly avoids React re-renders during 60fps audio playback.
 */

export interface VisemeKeyframe {
  t: number; // elapsed milliseconds in audio buffer
  o: number; // open (AA / AH)
  r: number; // round (OO / OH / U)
  w: number; // wide (EE / AE / I)
  c: number; // closed (M / B / P)
  f: number; // fricative (S / SH / F / V / T)
}

export type ArticulationDriveMode =
  | 'none'
  | 'word-viseme-fft'
  | 'spectral-fft'
  | 'mic-fft'
  | 'fallback-cadence';

export interface NeuralSpeechState {
  mode: ArticulationDriveMode;
  active: boolean;
  rms: number;
  lowBand: number;
  midBand: number;
  highBand: number;
  // Target 5-channel articulation shapes (interpolated smoothly inside R3F useFrame)
  targetOpen: number;
  targetRound: number;
  targetWide: number;
  targetClosed: number;
  targetFricative: number;
}

export const neuralSpeechState: NeuralSpeechState = {
  mode: 'none',
  active: false,
  rms: 0,
  lowBand: 0,
  midBand: 0,
  highBand: 0,
  targetOpen: 0,
  targetRound: 0,
  targetWide: 0,
  targetClosed: 0,
  targetFricative: 0,
};

let activeTimeline: VisemeKeyframe[] = [];

export function resetNeuralSpeechState(): void {
  activeTimeline = [];
  neuralSpeechState.mode = 'none';
  neuralSpeechState.active = false;
  neuralSpeechState.rms = 0;
  neuralSpeechState.lowBand = 0;
  neuralSpeechState.midBand = 0;
  neuralSpeechState.highBand = 0;
  neuralSpeechState.targetOpen = 0;
  neuralSpeechState.targetRound = 0;
  neuralSpeechState.targetWide = 0;
  neuralSpeechState.targetClosed = 0;
  neuralSpeechState.targetFricative = 0;
}

export function loadSpeechVisemeTimeline(
  visemes: VisemeKeyframe[],
  mode: ArticulationDriveMode,
): void {
  activeTimeline = visemes;
  neuralSpeechState.mode = mode;
  neuralSpeechState.active = true;
}

function sampleVisemeTimeline(elapsedMs: number): {
  open: number;
  round: number;
  wide: number;
  closed: number;
  fricative: number;
} {
  const n = activeTimeline.length;
  if (n === 0) return { open: 0, round: 0, wide: 0, closed: 0, fricative: 0 };
  if (elapsedMs <= activeTimeline[0].t) {
    const k = activeTimeline[0];
    return { open: k.o, round: k.r, wide: k.w, closed: k.c, fricative: k.f };
  }
  if (elapsedMs >= activeTimeline[n - 1].t) {
    const k = activeTimeline[n - 1];
    return { open: k.o, round: k.r, wide: k.w, closed: k.c, fricative: k.f };
  }

  // Binary search enclosing keyframes
  let lo = 0;
  let hi = n - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (activeTimeline[mid].t <= elapsedMs) lo = mid;
    else hi = mid;
  }

  const a = activeTimeline[lo];
  const b = activeTimeline[hi];
  const span = Math.max(1, b.t - a.t);
  const rawT = Math.min(1, Math.max(0, (elapsedMs - a.t) / span));
  // Hermite smoothstep for natural co-articulated lip motion (no linear robotic snaps)
  const s = rawT * rawT * (3 - 2 * rawT);

  return {
    open: a.o + (b.o - a.o) * s,
    round: a.r + (b.r - a.r) * s,
    wide: a.w + (b.w - a.w) * s,
    closed: a.c + (b.c - a.c) * s,
    fricative: a.f + (b.f - a.f) * s,
  };
}

/**
 * Called every animation frame from the Web Audio `AnalyserNode` during real TTS playback.
 * Fuses real hardware playback clock + WordBoundary viseme shapes (when available) with
 * true 3-band Web Audio spectral energy (low/mid/high + RMS).
 */
export function updateNeuralSpeechFromAudio(sample: {
  elapsedMs: number;
  rms: number;
  lowBand: number;
  midBand: number;
  highBand: number;
}): void {
  const { elapsedMs, rms, lowBand, midBand, highBand } = sample;
  neuralSpeechState.rms = rms;
  neuralSpeechState.lowBand = lowBand;
  neuralSpeechState.midBand = midBand;
  neuralSpeechState.highBand = highBand;
  neuralSpeechState.active = true;

  // Spectral vocal presence gate: keeps lips calmly poised during true acoustic silence
  const voiceGate = Math.min(1, Math.max(0, rms * 1.35 + (lowBand + midBand + highBand) * 0.25));

  if (neuralSpeechState.mode === 'word-viseme-fft' && activeTimeline.length > 0) {
    const v = sampleVisemeTimeline(elapsedMs);
    const ampScale = 0.22 + 0.78 * voiceGate;
    // Allow bilabial closures to express crisply right before vowel release even at lower RMS
    const closeScale = Math.min(1, 0.35 + 0.65 * Math.max(voiceGate, v.closed * 0.7));
    neuralSpeechState.targetOpen = Math.min(1, v.open * ampScale + lowBand * 0.14 * (1 - v.closed));
    neuralSpeechState.targetRound = Math.min(1, v.round * ampScale);
    neuralSpeechState.targetWide = Math.min(1, v.wide * ampScale + midBand * 0.10 * (1 - v.round));
    neuralSpeechState.targetClosed = Math.min(1, v.closed * closeScale);
    neuralSpeechState.targetFricative = Math.min(1, v.fricative * (0.45 + 0.55 * voiceGate) + highBand * 0.32);
    return;
  }

  // Mode 2: Pure 3-Band Web Audio Spectral FFT fallback (zero fake timers — 100% real frequency data!)
  neuralSpeechState.mode = 'spectral-fft';
  const silenceClose = rms < 0.04 ? 0.28 : 0;
  neuralSpeechState.targetOpen = Math.min(1, lowBand * 0.85 + rms * 0.35);
  neuralSpeechState.targetRound = Math.min(1, Math.max(0, lowBand * 0.75 - highBand * 0.45) * 0.72);
  neuralSpeechState.targetWide = Math.min(1, Math.max(0, midBand * 0.90 - lowBand * 0.28) * 0.78);
  neuralSpeechState.targetClosed = Math.min(1, silenceClose);
  neuralSpeechState.targetFricative = Math.min(1, highBand * 0.95);
}

/** Called every animation frame during real microphone LISTENING capture. */
export function updateNeuralMicFromAudio(sample: {
  rms: number;
  lowBand: number;
  midBand: number;
  highBand: number;
}): void {
  neuralSpeechState.mode = 'mic-fft';
  neuralSpeechState.active = true;
  neuralSpeechState.rms = sample.rms;
  neuralSpeechState.lowBand = sample.lowBand;
  neuralSpeechState.midBand = sample.midBand;
  neuralSpeechState.highBand = sample.highBand;
  // Keep entity's own lips gently closed/poised while listening to the user
  neuralSpeechState.targetOpen = 0;
  neuralSpeechState.targetRound = 0;
  neuralSpeechState.targetWide = 0;
  neuralSpeechState.targetClosed = 0;
  neuralSpeechState.targetFricative = 0;
}

/**
 * Isolated real-time Speech Articulation & Multi-Band Audio Telemetry Channel for P4 Neural Aura.
 *
 * Uses a zero-React-re-render mutable channel updated at 60fps from Web Audio API `AnalyserNode`
 * and consumed directly inside Three.js `useFrame` for smooth desktop & mobile frame rates.
 *
 * Strictly distinguishes:
 *  - `viseme-fft`: Real timed TTS WordBoundary visemes gated & modulated by live Web Audio RMS + 3-band FFT.
 *  - `audio-fft`: Real 3-band Web Audio spectral energy fallback (no timed phoneme/viseme metadata).
 *  - `fallback-cadence`: Non-FFT browser SpeechSynthesis or manual visual lab preview (never labeled phoneme/FFT sync).
 *  - `idle`: Rest position — all 4 articulation weights return smoothly to 0.
 */

export type VisemeCode = 'AA' | 'OO' | 'EE' | 'MBP' | 'FV' | 'REST';

export interface TimedViseme {
  /** Start time in milliseconds from audio buffer start */
  t: number;
  /** Duration in milliseconds */
  d: number;
  /** Viseme articulation shape code */
  v: VisemeCode;
}

export type ArticulationDriveMode = 'idle' | 'viseme-fft' | 'audio-fft' | 'fallback-cadence';

export interface LiveAudioFrame {
  rms: number;
  low: number;
  mid: number;
  high: number;
  elapsedMs: number;
}

export interface VisemeWeights {
  open: number;
  round: number;
  spread: number;
  closed: number;
  energy: number;
  highBand: number;
}

class SpeechSyncChannel {
  public mode: ArticulationDriveMode = 'idle';
  public visemes: TimedViseme[] = [];
  public audio: LiveAudioFrame = { rms: 0, low: 0, mid: 0, high: 0, elapsedMs: 0 };
  public micRms = 0;

  public startLiveSpeech(timingMode: 'word-viseme' | 'none', visemes: TimedViseme[]): void {
    this.visemes = timingMode === 'word-viseme' && visemes.length > 0 ? visemes : [];
    this.mode = this.visemes.length > 0 ? 'viseme-fft' : 'audio-fft';
    this.audio = { rms: 0, low: 0, mid: 0, high: 0, elapsedMs: 0 };
  }

  public startFallbackSpeech(): void {
    this.visemes = [];
    this.mode = 'fallback-cadence';
    this.audio = { rms: 0, low: 0, mid: 0, high: 0, elapsedMs: 0 };
  }

  public pushLiveAudioFrame(frame: LiveAudioFrame): void {
    this.audio = frame;
  }

  public pushMicRms(rms: number): void {
    this.micRms = rms;
  }

  public reset(): void {
    this.mode = 'idle';
    this.visemes = [];
    this.audio = { rms: 0, low: 0, mid: 0, high: 0, elapsedMs: 0 };
  }
}

export const speechSyncChannel = new SpeechSyncChannel();

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function findActiveViseme(visemes: TimedViseme[], elapsedMs: number): { code: VisemeCode; env: number } {
  for (let i = 0; i < visemes.length; i++) {
    const item = visemes[i];
    if (elapsedMs >= item.t && elapsedMs < item.t + item.d) {
      const progress = (elapsedMs - item.t) / Math.max(1, item.d);
      // Smooth bell-shaped articulation envelope inside each phoneme/viseme window
      const env = Math.sin(Math.min(1, Math.max(0, progress)) * Math.PI);
      return { code: item.v, env: 0.35 + env * 0.65 };
    }
  }
  return { code: 'REST', env: 0 };
}

/**
 * Evaluates target organic 4-channel viseme weights for the current animation frame.
 * Never produces mechanical oscillations; gates real audio pauses cleanly back toward rest.
 */
export function evaluateSpeechArticulationTargets(
  speakBlend: number,
  listenBlend: number,
  elapsedSec: number,
): VisemeWeights {
  // Active microphone listening: mouth stays poised/closed while filaments & listening rings pulse to real mic RMS
  if (listenBlend > 0.05) {
    return {
      open: 0,
      round: 0,
      spread: 0,
      closed: 0,
      energy: clamp01(speechSyncChannel.micRms),
      highBand: 0,
    };
  }

  if (speakBlend <= 0.01) {
    return { open: 0, round: 0, spread: 0, closed: 0, energy: 0, highBand: 0 };
  }

  const { mode, audio, visemes } = speechSyncChannel;

  // MODE 1: Real timed TTS WordBoundary visemes gated & modulated by live Web Audio FFT!
  if (mode === 'viseme-fft' && visemes.length > 0) {
    const { rms, low, mid, high, elapsedMs } = audio;
    const { code, env } = findActiveViseme(visemes, elapsedMs);
    // Gate smoothly on real audio energy so silent pauses always close naturally
    const voiceGate = clamp01(rms * 1.35 + low * 0.45);
    const amp = clamp01(0.18 + voiceGate * 0.88) * env;

    let open = 0;
    let round = 0;
    let spread = 0;
    let closed = 0;

    switch (code) {
      case 'AA':
        open = clamp01(amp * (0.76 + low * 0.35));
        spread = clamp01(amp * 0.14);
        break;
      case 'OO':
        round = clamp01(amp * (0.82 + mid * 0.28));
        open = clamp01(amp * 0.24);
        break;
      case 'EE':
        spread = clamp01(amp * (0.78 + mid * 0.25));
        open = clamp01(amp * 0.28);
        break;
      case 'MBP':
        closed = clamp01(0.65 + env * 0.35);
        break;
      case 'FV':
        closed = clamp01(0.32 + high * 0.42);
        spread = clamp01(amp * (0.34 + high * 0.32));
        open = clamp01(amp * 0.12);
        break;
      case 'REST':
      default:
        closed = rms < 0.04 ? 0.15 : 0;
        break;
    }

    // Silence clamp: if audio RMS drops near zero between words, gently relax mouth closed
    if (rms < 0.03) {
      open *= 0.2;
      round *= 0.2;
      spread *= 0.2;
    }

    return {
      open: clamp01(open * 0.74),
      round: clamp01(round * 0.76),
      spread: clamp01(spread * 0.74),
      closed: clamp01(closed * 0.72),
      energy: clamp01(rms * 1.15),
      highBand: clamp01(high),
    };
  }

  // MODE 2: Real 3-Band Web Audio Spectral Fallback (real audio bytes, no timed viseme markers)
  if (mode === 'audio-fft') {
    const { rms, low, mid, high } = audio;
    const gate = rms > 0.035 ? 1.0 : rms / 0.035;
    const open = clamp01((low * 0.92 + rms * 0.35) * gate * 0.85);
    const round = clamp01(Math.max(0, mid - high * 0.45) * 0.95 * gate * 0.78);
    const spread = clamp01((mid * 0.52 + high * 0.55) * gate * 0.72);
    const closed = rms < 0.045 ? 0.28 : clamp01(high * 0.45 * (1 - low));

    return {
      open,
      round,
      spread,
      closed,
      energy: clamp01(rms * 1.15),
      highBand: clamp01(high),
    };
  }

  // MODE 3: Non-FFT browser SpeechSynthesis fallback OR manual Visual Lab diagnostic preview
  // Uses multi-shape non-periodic phase blends (never a rigid up/down sin wave) and never claims FFT/phoneme sync
  const p = elapsedSec;
  const syllableGate = clamp01(0.5 + 0.5 * Math.sin(p * 3.1) * Math.cos(p * 1.37));
  const open = clamp01(Math.max(0, Math.sin(p * 5.2 + 0.4)) * syllableGate * 0.58);
  const round = clamp01(Math.max(0, Math.sin(p * 3.7 + 2.1)) * syllableGate * 0.52);
  const spread = clamp01(Math.max(0, Math.cos(p * 4.3 + 1.2)) * syllableGate * 0.48);
  const closed = clamp01((1 - syllableGate) * 0.55);

  return {
    open,
    round,
    spread,
    closed,
    energy: clamp01(0.28 + syllableGate * 0.45),
    highBand: clamp01(spread * 0.6),
  };
}

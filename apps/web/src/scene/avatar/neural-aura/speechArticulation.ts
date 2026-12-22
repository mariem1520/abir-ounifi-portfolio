/**
 * Isolated real-time Speech Articulation & Multi-Band Audio Telemetry Channel for P4 Neural Aura.
 *
 * Uses a zero-React-re-render mutable channel updated at 60fps from Web Audio API `AnalyserNode`
 * and consumed directly inside Three.js `useFrame` & HD Canvas 2D `requestAnimationFrame`.
 *
 * Milestone C8 Upgrade:
 * - Coordinated 6-channel presenter lip & jaw articulation (`jaw`, `open`, `round`, `spread`,
 *   `fricative`, `closed`, plus restrained `teethHint` for `EE`/`FV`/`AA`).
 * - Smooth lookahead coarticulation blending across adjacent timed `WordBoundary` visemes
 *   with natural word-stress scaling (`s`) and relaxed silence closure between clauses/sentences.
 * - Strictly distinguishes honest telemetry modes:
 *   - `viseme-fft`: Real timed TTS WordBoundary visemes gated & modulated by live Web Audio FFT.
 *   - `audio-fft`: Real 3-band Web Audio spectral energy fallback (no timed phoneme/viseme markers).
 *   - `fallback-cadence`: Non-FFT browser SpeechSynthesis or Visual Lab preview (never labeled FFT).
 *   - `idle`: Calm neutral resting pose — all jaw/lip weights smoothly at 0.
 */

export type VisemeCode = 'AA' | 'EH' | 'OO' | 'EE' | 'MBP' | 'FV' | 'REST';

export interface TimedViseme {
  /** Start time in milliseconds from audio buffer start */
  t: number;
  /** Duration in milliseconds */
  d: number;
  /** Viseme articulation shape code */
  v: VisemeCode;
  /** Optional natural word-stress weighting (0..1) */
  s?: number;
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
  /** Coordinated anatomical lower-jaw & chin hinge opening (0..1) */
  jaw: number;
  /** Wide open vowel aperture (AA) */
  open: number;
  /** Rounded vowel protrusion (OO) */
  round: number;
  /** Spread vowel widening (EE) */
  spread: number;
  /** Labiodental / sibilant crisp narrow aperture (FV) */
  fricative: number;
  /** Closed bilabial lip seal (MBP) */
  closed: number;
  /** Restrained upper-dental arc whisper visible inside open EE/FV/AA (0..1) */
  teethHint: number;
  /** Live vocal / mic RMS energy (0..1) */
  energy: number;
  /** High-frequency sibilant band (0..1) */
  highBand: number;
}

const ZERO_WEIGHTS: VisemeWeights = {
  jaw: 0,
  open: 0,
  round: 0,
  spread: 0,
  fricative: 0,
  closed: 0,
  teethHint: 0,
  energy: 0,
  highBand: 0,
};

class SpeechSyncChannel {
  public mode: ArticulationDriveMode = 'idle';
  public visemes: TimedViseme[] = [];
  public audio: LiveAudioFrame = { rms: 0, low: 0, mid: 0, high: 0, elapsedMs: 0 };
  public micRms = 0;
  public activeViseme: VisemeCode = 'REST';

  public startLiveSpeech(timingMode: 'word-viseme' | 'none', visemes: TimedViseme[]): void {
    this.visemes = timingMode === 'word-viseme' && visemes.length > 0 ? visemes : [];
    this.mode = this.visemes.length > 0 ? 'viseme-fft' : 'audio-fft';
    this.audio = { rms: 0, low: 0, mid: 0, high: 0, elapsedMs: 0 };
    this.activeViseme = 'REST';
  }

  public startFallbackSpeech(): void {
    this.visemes = [];
    this.mode = 'fallback-cadence';
    this.audio = { rms: 0, low: 0, mid: 0, high: 0, elapsedMs: 0 };
    this.activeViseme = 'REST';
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
    this.activeViseme = 'REST';
  }
}

export const speechSyncChannel = new SpeechSyncChannel();

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

interface ShapePose {
  jaw: number;
  open: number;
  round: number;
  spread: number;
  fricative: number;
  closed: number;
  teethHint: number;
}

function shapeForCode(
  code: VisemeCode,
  amp: number,
  low: number,
  mid: number,
  high: number,
): ShapePose {
  switch (code) {
    case 'AA':
      return {
        jaw: clamp01(amp * (0.56 + low * 0.22)),
        open: clamp01(amp * (0.64 + low * 0.20)),
        round: 0,
        spread: clamp01(amp * 0.10),
        fricative: 0,
        closed: 0,
        teethHint: clamp01(amp * 0.50),
      };
    case 'EH':
      return {
        jaw: clamp01(amp * (0.36 + low * 0.16)),
        open: clamp01(amp * 0.34),
        round: 0,
        spread: clamp01(amp * 0.28),
        fricative: 0,
        closed: 0,
        teethHint: clamp01(amp * 0.45),
      };
    case 'OO':
      return {
        jaw: clamp01(amp * (0.30 + mid * 0.14)),
        open: clamp01(amp * 0.14),
        round: clamp01(amp * (0.80 + mid * 0.20)),
        spread: 0,
        fricative: 0,
        closed: 0,
        teethHint: clamp01(amp * 0.14),
      };
    case 'EE':
      return {
        jaw: clamp01(amp * (0.28 + mid * 0.14)),
        open: clamp01(amp * 0.18),
        round: 0,
        spread: clamp01(amp * (0.84 + mid * 0.18)),
        fricative: 0,
        closed: 0,
        teethHint: clamp01(amp * 0.85),
      };
    case 'FV':
      return {
        jaw: clamp01(amp * 0.14),
        open: clamp01(amp * 0.08),
        round: 0,
        spread: clamp01(amp * (0.28 + high * 0.22)),
        fricative: clamp01(amp * (0.76 + high * 0.26)),
        closed: clamp01(0.24 + high * 0.20),
        teethHint: clamp01(amp * (0.72 + high * 0.22)),
      };
    case 'MBP':
      return {
        jaw: 0,
        open: 0,
        round: 0,
        spread: 0,
        fricative: 0,
        closed: clamp01(0.68 + amp * 0.30),
        teethHint: 0,
      };
    case 'REST':
    default:
      return {
        jaw: 0,
        open: 0,
        round: 0,
        spread: 0,
        fricative: 0,
        closed: 0.10,
        teethHint: 0,
      };
  }
}

function blendPose(a: ShapePose, b: ShapePose, t: number): ShapePose {
  const k = t * t * (3 - 2 * t);
  const inv = 1 - k;
  return {
    jaw: a.jaw * inv + b.jaw * k,
    open: a.open * inv + b.open * k,
    round: a.round * inv + b.round * k,
    spread: a.spread * inv + b.spread * k,
    fricative: a.fricative * inv + b.fricative * k,
    closed: a.closed * inv + b.closed * k,
    teethHint: a.teethHint * inv + b.teethHint * k,
  };
}

function sampleVisemeWithCoarticulation(
  visemes: TimedViseme[],
  elapsedMs: number,
  low: number,
  mid: number,
  high: number,
  voiceGate: number,
): ShapePose {
  for (let i = 0; i < visemes.length; i++) {
    const item = visemes[i];
    if (elapsedMs >= item.t && elapsedMs < item.t + item.d) {
      speechSyncChannel.activeViseme = item.v;
      const progress = clamp01((elapsedMs - item.t) / Math.max(1, item.d));
      // Natural smooth syllable arc (rise cleanly, sustain, gentle release — never blocky square step!)
      const env = 0.42 + 0.58 * Math.sin(progress * Math.PI);
      const stress = item.s ?? 0.85;
      const amp = clamp01((0.20 + voiceGate * 0.86) * env * stress);
      const curPose = shapeForCode(item.v, amp, low, mid, high);

      // Smooth coarticulation crossfade into the upcoming viseme across the final 28% of this segment
      const next = visemes[i + 1];
      if (next && progress > 0.72 && next.t - (item.t + item.d) < 40) {
        const blendT = (progress - 0.72) / 0.28;
        const nextStress = next.s ?? 0.85;
        const nextAmp = clamp01((0.20 + voiceGate * 0.86) * 0.65 * nextStress);
        const nextPose = shapeForCode(next.v, nextAmp, low, mid, high);
        return blendPose(curPose, nextPose, blendT);
      }
      return curPose;
    }
  }
  return { jaw: 0, open: 0, round: 0, spread: 0, fricative: 0, closed: 0.08, teethHint: 0 };
}

/**
 * Evaluates coordinated 6-channel organic lip & jaw presenter weights for the current frame.
 * Guarantees calm closed resting mouth in IDLE, LISTENING, THINKING, ERROR, and inter-sentence pauses.
 */
export function evaluateSpeechArticulationTargets(
  speakBlend: number,
  listenBlend: number,
  elapsedSec: number,
): VisemeWeights {
  if (listenBlend > 0.05) {
    return {
      ...ZERO_WEIGHTS,
      energy: clamp01(speechSyncChannel.micRms),
    };
  }

  if (speakBlend <= 0.01) {
    return ZERO_WEIGHTS;
  }

  const { mode, audio, visemes } = speechSyncChannel;

  // MODE 1: Real timed TTS WordBoundary visemes gated & modulated by live Web Audio FFT!
  if (mode === 'viseme-fft' && visemes.length > 0) {
    const { rms, low, mid, high, elapsedMs } = audio;
    const voiceGate = clamp01(rms * 1.38 + low * 0.42);
    const pose = sampleVisemeWithCoarticulation(visemes, elapsedMs, low, mid, high, voiceGate);

    // Silence gate: whenever live audio pauses between clauses/sentences, relax smoothly closed!
    const silenceScale = rms < 0.028 ? clamp01(rms / 0.028) * 0.25 : 1.0;

    return {
      jaw: clamp01(pose.jaw * silenceScale * 0.82),
      open: clamp01(pose.open * silenceScale * 0.76),
      round: clamp01(pose.round * silenceScale * 0.80),
      spread: clamp01(pose.spread * silenceScale * 0.78),
      fricative: clamp01(pose.fricative * silenceScale * 0.78),
      closed: clamp01(rms < 0.028 ? Math.max(0.14, pose.closed) : pose.closed * 0.78),
      teethHint: clamp01(pose.teethHint * silenceScale * 0.85),
      energy: clamp01(rms * 1.15),
      highBand: clamp01(high),
    };
  }

  // MODE 2: Real 3-Band Web Audio Spectral Fallback (real audio bytes, no timed viseme markers)
  if (mode === 'audio-fft') {
    const { rms, low, mid, high } = audio;
    const gate = rms > 0.032 ? 1.0 : rms / 0.032;
    const jaw = clamp01((low * 0.80 + rms * 0.35) * gate * 0.78);
    const open = clamp01((low * 0.88 + rms * 0.30) * gate * 0.72);
    const round = clamp01(Math.max(0, mid - high * 0.42) * 0.92 * gate * 0.76);
    const spread = clamp01((mid * 0.48 + high * 0.56) * gate * 0.70);
    const fricative = clamp01(high * 0.82 * (1 - low * 0.65) * gate * 0.72);
    const closed = rms < 0.04 ? 0.22 : clamp01(high * 0.35 * (1 - low));
    const teethHint = clamp01((spread * 0.7 + fricative * 0.8 + open * 0.35) * gate);

    return {
      jaw,
      open,
      round,
      spread,
      fricative,
      closed,
      teethHint,
      energy: clamp01(rms * 1.15),
      highBand: clamp01(high),
    };
  }

  // MODE 3: Non-FFT browser SpeechSynthesis fallback OR manual Visual Lab diagnostic preview
  const p = elapsedSec;
  const phrasePause = clamp01(0.55 + 0.55 * Math.sin(p * 1.15) * Math.cos(p * 0.53));
  const syllableGate = clamp01((0.5 + 0.5 * Math.sin(p * 3.4) * Math.cos(p * 1.48)) * phrasePause);
  const jaw = clamp01(Math.max(0, Math.sin(p * 4.8 + 0.3)) * syllableGate * 0.54);
  const open = clamp01(Math.max(0, Math.sin(p * 5.2 + 0.4)) * syllableGate * 0.50);
  const round = clamp01(Math.max(0, Math.sin(p * 3.7 + 2.1)) * syllableGate * 0.46);
  const spread = clamp01(Math.max(0, Math.cos(p * 4.3 + 1.2)) * syllableGate * 0.44);
  const fricative = clamp01(Math.max(0, Math.sin(p * 6.1 + 1.8)) * syllableGate * 0.34);
  const closed = clamp01((1 - syllableGate) * 0.48);

  return {
    jaw,
    open,
    round,
    spread,
    fricative,
    closed,
    teethHint: clamp01((spread * 0.65 + open * 0.35) * syllableGate),
    energy: clamp01(0.24 + syllableGate * 0.44),
    highBand: clamp01(spread * 0.55),
  };
}

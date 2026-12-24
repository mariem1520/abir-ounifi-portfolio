/**
 * Isolated real-time Speech Articulation & Multi-Band Audio Telemetry Channel for P4 Neural Aura.
 *
 * Uses a zero-React-re-render mutable channel updated at 60fps from Web Audio API `AnalyserNode`
 * and consumed directly inside Three.js `useFrame` and HD Canvas 2D `requestAnimationFrame`.
 *
 * Calibrated specifically for original P4 Neural Aura's CC0 anatomical speech morphs
 * (`abir-p4-speech-morphs-cc0.json`) so mouth and lower-jaw movement stays natural,
 * proportional, and poised — never exaggerated or deformed.
 *
 * Strictly distinguishes:
 *  - `viseme-fft`: Real timed TTS WordBoundary visemes gated & modulated by live Web Audio RMS + 3-band FFT.
 *  - `audio-fft`: Real 3-band Web Audio spectral energy fallback (no timed phoneme/viseme metadata).
 *  - `fallback-cadence`: Non-FFT browser SpeechSynthesis or manual visual lab preview (never labeled FFT).
 *  - `idle`: Calm neutral rest position — all articulation weights settle cleanly to 0.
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
  /** Proportional open-vowel + coordinated lower-jaw weight for P4 `aMorphOpen` (0..1) */
  open: number;
  /** Proportional rounded-vowel lip pursing weight for P4 `aMorphRound` (0..1) */
  round: number;
  /** Proportional wide/spread vowel weight for P4 `aMorphSpread` (0..1) */
  spread: number;
  /** Clean bilabial lip closure weight for P4 `aMorphClose` (0..1) */
  closed: number;
  /** Derived coordinated lower-jaw opening ratio for subtle poise & telemetry (0..1) */
  jaw: number;
  /** Live vocal / mic RMS energy (0..1) */
  energy: number;
  /** High-frequency sibilant band (0..1) */
  highBand: number;
}

const ZERO_WEIGHTS: VisemeWeights = {
  open: 0,
  round: 0,
  spread: 0,
  closed: 0,
  jaw: 0,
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
  open: number;
  round: number;
  spread: number;
  closed: number;
}

/**
 * Calibrated directly against `abir-p4-speech-morphs-cc0.json` displacement bounds:
 *  - `aMorphOpen`:  jaw & lower lip drop -0.348 at 1.0 -> conversational AA peaks ~0.38–0.44 (~0.13–0.15 units)
 *  - `aMorphRound`: rounded aperture -0.168/+0.064 at 1.0 -> conversational OO peaks ~0.46–0.54 (never stacks open!)
 *  - `aMorphSpread`: wide lip contour -0.075/+0.055 at 1.0 -> crisp EE/FV spread ~0.42–0.64
 *  - `aMorphClose`: bilabial lip seal -0.071/+0.041 at 1.0 -> clean MBP seal ~0.42–0.60
 */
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
        open: clamp01(amp * (0.44 + low * 0.14)),
        round: 0,
        spread: clamp01(amp * 0.08),
        closed: 0,
      };
    case 'EH':
      return {
        open: clamp01(amp * (0.27 + low * 0.10)),
        round: 0,
        spread: clamp01(amp * 0.26),
        closed: 0,
      };
    case 'OO':
      return {
        open: 0,
        round: clamp01(amp * (0.52 + mid * 0.14)),
        spread: 0,
        closed: 0,
      };
    case 'EE':
      return {
        open: clamp01(amp * 0.14),
        round: 0,
        spread: clamp01(amp * (0.62 + mid * 0.16)),
        closed: 0,
      };
    case 'FV':
      return {
        open: clamp01(amp * 0.08),
        round: 0,
        spread: clamp01(amp * (0.42 + high * 0.20)),
        closed: clamp01(0.24 + high * 0.22),
      };
    case 'MBP':
      return {
        open: 0,
        round: 0,
        spread: 0,
        closed: clamp01(0.42 + amp * 0.26),
      };
    case 'REST':
    default:
      return { open: 0, round: 0, spread: 0, closed: 0.10 };
  }
}

function blendPose(a: ShapePose, b: ShapePose, t: number): ShapePose {
  const k = clamp01(t);
  return {
    open: a.open + (b.open - a.open) * k,
    round: a.round + (b.round - a.round) * k,
    spread: a.spread + (b.spread - a.spread) * k,
    closed: a.closed + (b.closed - a.closed) * k,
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
      // Smooth bell-shaped syllable envelope for continuous natural articulation
      const env = 0.42 + 0.58 * Math.sin(progress * Math.PI);
      const stress = item.s ?? 0.85;
      const amp = clamp01((0.22 + voiceGate * 0.84) * env * stress);
      const curPose = shapeForCode(item.v, amp, low, mid, high);

      // Lookahead coarticulation crossfade across the final 28% into the next adjacent viseme
      const next = visemes[i + 1];
      if (next && progress > 0.72 && next.t - (item.t + item.d) < 40) {
        const blendT = (progress - 0.72) / 0.28;
        const nextStress = next.s ?? 0.85;
        const nextAmp = clamp01((0.22 + voiceGate * 0.84) * 0.64 * nextStress);
        const nextPose = shapeForCode(next.v, nextAmp, low, mid, high);
        return blendPose(curPose, nextPose, blendT);
      }
      return curPose;
    }
  }
  speechSyncChannel.activeViseme = 'REST';
  return { open: 0, round: 0, spread: 0, closed: 0.08 };
}

/**
 * Evaluates natural, proportional 4-channel viseme weights + derived jaw ratio for the current frame.
 * Guarantees a calm closed resting mouth in IDLE, LISTENING, THINKING, ERROR, and inter-sentence pauses.
 */
export function evaluateSpeechArticulationTargets(
  speakBlend: number,
  listenBlend: number,
  elapsedSec: number,
): VisemeWeights {
  // Active microphone listening: mouth stays poised/closed while filaments & rings respond to real mic RMS
  if (listenBlend > 0.05) {
    speechSyncChannel.activeViseme = 'REST';
    return {
      ...ZERO_WEIGHTS,
      energy: clamp01(speechSyncChannel.micRms),
    };
  }

  if (speakBlend <= 0.01) {
    speechSyncChannel.activeViseme = 'REST';
    return ZERO_WEIGHTS;
  }

  const { mode, audio, visemes } = speechSyncChannel;

  // MODE 1: Real timed TTS WordBoundary visemes gated & modulated by live Web Audio FFT!
  if (mode === 'viseme-fft' && visemes.length > 0) {
    const { rms, low, mid, high, elapsedMs } = audio;
    const voiceGate = clamp01(rms * 1.38 + low * 0.42);
    const pose = sampleVisemeWithCoarticulation(visemes, elapsedMs, low, mid, high, voiceGate);

    // Silence clamp: whenever live audio pauses between clauses/sentences, relax mouth smoothly closed
    const silenceScale = rms < 0.028 ? clamp01(rms / 0.028) * 0.22 : 1.0;

    const open = clamp01(pose.open * silenceScale);
    const round = clamp01(pose.round * silenceScale);
    const spread = clamp01(pose.spread * silenceScale);
    const closed = clamp01(rms < 0.028 ? Math.max(0.12, pose.closed) : pose.closed);

    return {
      open,
      round,
      spread,
      closed,
      jaw: clamp01(open * 1.15 + round * 0.45),
      energy: clamp01(rms * 1.15),
      highBand: clamp01(high),
    };
  }

  // MODE 2: Real 3-Band Web Audio Spectral Fallback (real audio bytes, no timed viseme markers)
  if (mode === 'audio-fft') {
    const { rms, low, mid, high } = audio;
    const gate = rms > 0.032 ? 1.0 : rms / 0.032;
    const open = clamp01((low * 0.46 + rms * 0.18) * gate);
    const round = clamp01(Math.max(0, mid - high * 0.45) * 0.48 * gate);
    const spread = clamp01((mid * 0.38 + high * 0.44) * gate);
    const closed = rms < 0.04 ? 0.22 : clamp01(high * 0.34 * (1 - low));

    speechSyncChannel.activeViseme =
      rms < 0.035 ? 'REST' : open > 0.24 ? 'AA' : round > 0.22 ? 'OO' : spread > 0.24 ? 'EE' : 'EH';

    return {
      open,
      round,
      spread,
      closed,
      jaw: clamp01(open * 1.15 + round * 0.45),
      energy: clamp01(rms * 1.15),
      highBand: clamp01(high),
    };
  }

  // MODE 3: Non-FFT browser SpeechSynthesis fallback OR manual Visual Lab diagnostic preview
  const p = elapsedSec;
  const phrasePause = clamp01(0.55 + 0.55 * Math.sin(p * 1.15) * Math.cos(p * 0.53));
  const syllableGate = clamp01((0.5 + 0.5 * Math.sin(p * 3.4) * Math.cos(p * 1.48)) * phrasePause);
  const open = clamp01(Math.max(0, Math.sin(p * 5.0 + 0.4)) * syllableGate * 0.34);
  const round = clamp01(Math.max(0, Math.sin(p * 3.6 + 2.1)) * syllableGate * 0.36 * (1 - open));
  const spread = clamp01(Math.max(0, Math.cos(p * 4.2 + 1.2)) * syllableGate * 0.42);
  const closed = clamp01((1 - syllableGate) * 0.42);

  speechSyncChannel.activeViseme = syllableGate < 0.12 ? 'REST' : open > 0.18 ? 'AA' : round > 0.18 ? 'OO' : 'EH';

  return {
    open,
    round,
    spread,
    closed,
    jaw: clamp01(open * 1.15 + round * 0.45),
    energy: clamp01(0.24 + syllableGate * 0.44),
    highBand: clamp01(spread * 0.55),
  };
}

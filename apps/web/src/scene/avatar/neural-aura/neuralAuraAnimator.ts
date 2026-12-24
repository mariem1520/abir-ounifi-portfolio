import type { AssistantHudState } from '../../../store/useExperienceStore';
import {
  evaluateSpeechArticulationTargets,
  speechSyncChannel,
  type ArticulationDriveMode,
  type VisemeCode,
} from './speechArticulation';

export interface NeuralAuraStepInput {
  dt: number;
  elapsed: number;
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
  assistantState: AssistantHudState;
  pointerX: number;
  pointerY: number;
  reducedMotion: boolean;
  mobilePanelOpen: boolean;
}

export interface NeuralAuraFrameState {
  timeVal: number;
  /** Smooth state blend weights (0..1) */
  listen: number;
  think: number;
  speak: number;
  activeSpeak: number;
  error: number;
  /** Continuous physical orientation ratio (0 = idle side profile, 1 = presenter front view) */
  frontBlend: number;
  speakFocus: number;
  /** Stable framing transform */
  isSplitLayout: boolean;
  rootX: number;
  rootY: number;
  scale: number;
  /** Coordinated pivot rotation (radians) */
  yaw: number;
  pitch: number;
  roll: number;
  restYaw: number;
  frontYaw: number;
  presenterYaw: number;
  /** Synchronized 7-viseme lip & jaw articulation */
  viseme: VisemeCode;
  mouthSyncMode: ArticulationDriveMode;
  visemeOpen: number;
  visemeRound: number;
  visemeSpread: number;
  visemeClose: number;
  jawOpen: number;
  visualEnergy: number;
  highBand: number;
  phraseEnergy: number;
  /** Ocular blinking & extremely subtle gaze */
  blinkAmount: number;
  blinkScale: number;
  eyeGazeX: number;
  eyeGazeY: number;
  /** Calm ambient filament & rear halo coordination */
  filamentEnergy: number;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function damp(cur: number, dst: number, rate: number, dt: number): number {
  return cur + (dst - cur) * (1 - Math.exp(-dt * rate));
}

const CAM_Z = 5.1;

/**
 * Single Coordinated Presenter Animation System for P4 Neural Aura.
 *
 * Unifies orientation, framing, 7-viseme lip & jaw articulation, irregular blinking,
 * subtle ocular gaze, calm conversational head nods, neural filament energy, and
 * ambient halo state inside ONE delta-time-based controller shared identically by:
 *   - WebGL 2 (`PrototypeNeuralAura.tsx` + `NeuralAuraStateField.tsx`)
 *   - HD Canvas 2D fallback (`NeuralAuraCanvas2DFallback.tsx`)
 *
 * Guarantees visual and behavioral parity across Google Chrome, Antigravity, WebGL 2,
 * and Canvas 2D, and guarantees immediate clean cancellation on Stop/Interruption.
 */
class NeuralAuraAnimator {
  private initialized = false;
  private listen = 0;
  private think = 0;
  private speak = 0;
  private error = 0;

  private speakHold = 0;
  private speakFocus = 0;
  private phraseEnergy = 0;
  private prevPhraseEnergy = 0;
  private nodImpulse = 0;
  private nodPitch = 0;
  private motionPhase = 0;

  private curRootX = 0;
  private curRootY = 0.22;
  private curScale = 0.95;
  private curYaw = 1.06;
  private curPitch = 0;
  private curRoll = 0;

  private visOpen = 0;
  private visRound = 0;
  private visSpread = 0;
  private visClose = 0;
  private visJaw = 0;
  private visEnergy = 0;
  private visHigh = 0;

  private blinkTimer = 2.9;
  private blinkProg = 0;
  private doubleBlinkPending = false;
  private gazeTimer = 2.4;
  private gazeTargetX = 0;
  private gazeTargetY = 0;
  private eyeGazeX = 0;
  private eyeGazeY = 0;

  private latest: NeuralAuraFrameState = {
    timeVal: 0,
    listen: 0,
    think: 0,
    speak: 0,
    activeSpeak: 0,
    error: 0,
    frontBlend: 0,
    speakFocus: 0,
    isSplitLayout: true,
    rootX: 0,
    rootY: 0.22,
    scale: 0.95,
    yaw: 1.06,
    pitch: 0,
    roll: 0,
    restYaw: 1.06,
    frontYaw: 0.29,
    presenterYaw: 0.45,
    viseme: 'REST',
    mouthSyncMode: 'idle',
    visemeOpen: 0,
    visemeRound: 0,
    visemeSpread: 0,
    visemeClose: 0,
    jawOpen: 0,
    visualEnergy: 0,
    highBand: 0,
    phraseEnergy: 0,
    blinkAmount: 0,
    blinkScale: 1,
    eyeGazeX: 0,
    eyeGazeY: 0,
    filamentEnergy: 0,
  };

  /**
   * Immediately cancels any lingering speaking hold or articulation drive on Stop/Interrupt
   * so mouth relaxes cleanly to closed and orientation begins returning smoothly to IDLE.
   */
  public notifySpeechInterrupted(): void {
    this.speakHold = 0;
    this.nodImpulse = 0;
    this.prevPhraseEnergy = 0;
  }

  public getLatestFrame(): NeuralAuraFrameState {
    return this.latest;
  }

  public step(input: NeuralAuraStepInput): NeuralAuraFrameState {
    const dt = Math.min(Math.max(input.dt, 0.001), 0.05);
    const t = input.elapsed;
    const {
      width,
      viewportWidth,
      viewportHeight,
      assistantState,
      pointerX,
      pointerY,
      reducedMotion,
      mobilePanelOpen,
    } = input;

    // 1. Coordinated State Transitions
    this.listen = damp(this.listen, assistantState === 'listening' ? 1 : 0, 4.2, dt);
    this.think = damp(this.think, assistantState === 'thinking' ? 1 : 0, 3.6, dt);
    this.speak = damp(this.speak, assistantState === 'speaking' ? 1 : 0, 5.4, dt);
    this.error = damp(this.error, assistantState === 'error' ? 1 : 0, 4.4, dt);

    // Hold presenter orientation gracefully across brief inter-sentence pauses (~0.75s)
    // so P4 never resets orientation mid-answer; clear immediately on error or interruption
    if (assistantState === 'speaking') {
      this.speakHold = 0.75;
    } else if (assistantState === 'error' || assistantState === 'listening') {
      this.speakHold = 0;
    } else if (this.speakHold > 0) {
      this.speakHold = Math.max(0, this.speakHold - dt);
    }

    const speakingEngaged =
      (assistantState === 'speaking' || this.speakHold > 0) && assistantState !== 'error';
    this.speakFocus = damp(
      this.speakFocus,
      speakingEngaged ? 1 : 0,
      speakingEngaged ? 1.95 : 1.45,
      dt,
    );

    // 2. Synchronized 7-Viseme Lip & Jaw Articulation (gated strictly on live speech)
    const activeSpeak = this.error > 0.2 ? 0 : this.speak;
    const targetVis = evaluateSpeechArticulationTargets(activeSpeak, this.listen, t);
    const visLerp = (cur: number, dst: number) =>
      damp(cur, dst, dst > cur ? 16.5 : 11.2, dt);
    const motionScale = reducedMotion ? 0.35 : 1.0;

    this.visOpen = visLerp(this.visOpen, targetVis.open * motionScale);
    this.visRound = visLerp(this.visRound, targetVis.round * motionScale);
    this.visSpread = visLerp(this.visSpread, targetVis.spread * motionScale);
    this.visClose = visLerp(this.visClose, targetVis.closed * motionScale);
    this.visJaw = visLerp(this.visJaw, targetVis.jaw * motionScale);
    this.visEnergy = visLerp(this.visEnergy, targetVis.energy);
    this.visHigh = visLerp(this.visHigh, targetVis.highBand);

    // Phrase-level vocal envelope for subtle natural nods (no repetitive oscillation)
    const instDrive =
      activeSpeak *
      Math.min(1, this.visEnergy * 0.92 + (this.visOpen + this.visRound + this.visSpread) * 0.42);
    this.phraseEnergy = damp(
      this.phraseEnergy,
      instDrive,
      instDrive > this.phraseEnergy ? 6.5 : 2.8,
      dt,
    );

    // Subtle organic phrase-onset nod when a stressed clause begins after a breath/dip
    const energyDelta = this.phraseEnergy - this.prevPhraseEnergy;
    this.prevPhraseEnergy = this.phraseEnergy;
    if (!reducedMotion && activeSpeak > 0.45 && energyDelta > 0.032 && this.nodImpulse < 0.15) {
      this.nodImpulse = Math.min(1.0, this.nodImpulse + 0.65);
    }
    this.nodImpulse = Math.max(0, this.nodImpulse - dt * 1.65);
    const targetNod = reducedMotion ? 0 : Math.sin(this.nodImpulse * Math.PI) * 0.028 * activeSpeak;
    this.nodPitch = damp(this.nodPitch, targetNod, 6.2, dt);

    if (!reducedMotion) {
      this.motionPhase += dt * (0.85 + activeSpeak * (0.45 + this.phraseEnergy * 0.75) + this.think * 0.38);
    }

    // 3. Stable Dedicated Framing — Agent NEVER cropped or obscured when chat opens
    //    Split-screen active on Desktop (>=1024px) AND Tablet/Side-pane (768px..1023px)!
    const isSplitLayout = width >= 768;
    const isLargeDesktop = width >= 1024;

    let targetX: number;
    let targetY: number;
    let baseScale: number;

    if (isSplitLayout) {
      // Exact optical center of dedicated left visual stage (41.5% desktop / 41% tablet)
      targetX = -viewportWidth * (isLargeDesktop ? 0.292 : 0.294);
      targetY = 0.21;
      baseScale = isLargeDesktop
        ? Math.min(viewportHeight * 0.282, viewportWidth * 0.162)
        : Math.min(viewportHeight * 0.235, viewportWidth * 0.158);
    } else if (mobilePanelOpen) {
      // Mobile with chat sheet docked in lower half -> frame agent cleanly in unobstructed upper 44%
      targetX = 0.0;
      targetY = viewportHeight * 0.245;
      baseScale = Math.min(viewportHeight * 0.168, viewportWidth * 0.315);
    } else {
      // Mobile full portrait stage
      targetX = 0.0;
      targetY = 0.28;
      baseScale = Math.min(viewportHeight * 0.252, viewportWidth * 0.372);
    }

    // Gentle weightless breathing — ZERO zoom jump when speaking starts!
    const floatY = reducedMotion
      ? 0
      : Math.sin(t * 0.96) * 0.024 * (1 - this.speakFocus * 0.45);

    if (!this.initialized) {
      this.curRootX = targetX;
      this.curRootY = targetY;
      this.curScale = baseScale;
      this.curYaw = isSplitLayout ? 1.06 : 0.78;
      this.initialized = true;
    } else {
      this.curRootX = damp(this.curRootX, targetX, 4.8, dt);
      this.curRootY = damp(this.curRootY, targetY + floatY, 4.8, dt);
      this.curScale = damp(this.curScale, baseScale, 4.6, dt);
    }

    // 4. Continuous Single-Agent Presenter Orientation (IDLE -> LISTEN/THINK -> SPEAKING -> IDLE)
    const restYaw = isSplitLayout ? 1.06 : 0.78;
    const frontYaw = Math.atan2(-targetX, CAM_Z);
    // Subtle ~9-10° sculptural presenter angle: direct warm eye contact while keeping
    // the exact feminine nose/cheekbone/filament silhouette continuous with the side profile
    const presenterYaw = frontYaw + (isSplitLayout ? 0.17 : 0.10);

    const listenYaw = lerp(restYaw, presenterYaw, 0.48);
    const thinkYaw = lerp(restYaw, presenterYaw, 0.34);

    let baseYaw = restYaw;
    baseYaw = lerp(baseYaw, listenYaw, this.listen);
    baseYaw = lerp(baseYaw, thinkYaw, this.think * (1 - this.speakFocus));
    baseYaw = lerp(baseYaw, presenterYaw, this.speakFocus);

    const idleYawSway = reducedMotion ? 0 : Math.sin(t * 0.38) * 0.036 * (1 - this.speakFocus * 0.85);
    const idlePitchSway = reducedMotion ? 0 : Math.cos(t * 0.32) * 0.011 * (1 - this.speakFocus * 0.75);

    // Calm, restrained presenter micro-motion driven by real vocal energy (never oscillating)
    const speakAmp = reducedMotion ? 0 : activeSpeak * (0.18 + this.phraseEnergy * 0.65);
    const speakYawMicro =
      speakAmp * (Math.sin(this.motionPhase * 0.78) * 0.013 + Math.sin(this.motionPhase * 1.42 + 0.9) * 0.005);
    const speakPitchMicro =
      speakAmp * (Math.sin(this.motionPhase * 1.08) * 0.010) + this.nodPitch;
    const speakRollMicro =
      speakAmp * (Math.cos(this.motionPhase * 0.68 + 0.5) * 0.009);

    const pointerYawW = lerp(0.20, 0.045, this.speakFocus);
    const pointerPitchW = lerp(0.11, 0.035, this.speakFocus);
    const frontPitch = (isSplitLayout ? 0.022 : 0.015) * this.speakFocus;

    const targetYaw =
      baseYaw + (reducedMotion ? 0 : pointerX * pointerYawW + idleYawSway) + speakYawMicro;
    const targetPitch =
      frontPitch +
      (reducedMotion ? 0 : -pointerY * pointerPitchW + idlePitchSway) +
      this.listen * 0.028 -
      this.think * 0.014 +
      speakPitchMicro;
    const targetRoll =
      (reducedMotion ? 0 : this.think * 0.022 - this.listen * 0.010) + speakRollMicro;

    // Smooth controlled rotation (never abrupt snapping!)
    const yawRate = speakingEngaged ? 2.05 : 1.55;
    const pitchRate = speakingEngaged ? 2.6 : 2.2;
    this.curYaw = damp(this.curYaw, targetYaw, yawRate, dt);
    this.curPitch = damp(this.curPitch, targetPitch, pitchRate, dt);
    this.curRoll = damp(this.curRoll, targetRoll, 2.2, dt);

    // Physical rotation ratio (0 at idle side profile -> 1 at presenter orientation)
    const yawSpan = Math.max(0.18, restYaw - presenterYaw);
    const frontBlend = clamp01((restYaw - this.curYaw) / yawSpan);

    // 5. Natural Spontaneous Irregular Blinking + Extremely Subtle Eye Gaze
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blinkProg = 1.0;
      if (this.doubleBlinkPending) {
        this.doubleBlinkPending = false;
        this.blinkTimer = 3.2 + (Math.sin(t * 13.7 + 1.4) * 0.5 + 0.5) * 3.0;
      } else {
        const triggerDouble = Math.sin(t * 19.3) * 0.5 + 0.5 > 0.84;
        if (triggerDouble) {
          this.doubleBlinkPending = true;
          this.blinkTimer = 0.22;
        } else {
          this.blinkTimer = 2.8 + (Math.sin(t * 10.9) * 0.5 + 0.5) * 3.4;
        }
      }
    }
    if (this.blinkProg > 0) {
      this.blinkProg = Math.max(0, this.blinkProg - dt * 5.8);
    }
    const blinkAmount = reducedMotion ? 0 : Math.pow(Math.sin(this.blinkProg * Math.PI), 1.35);
    const blinkScale = Math.max(0.08, 1.0 - blinkAmount * 0.92);

    // Extremely subtle ocular gaze: calm steady forward focus when speaking, tiny organic micro-drift
    this.gazeTimer -= dt;
    if (this.gazeTimer <= 0) {
      this.gazeTimer = 2.2 + (Math.sin(t * 7.3) * 0.5 + 0.5) * 2.8;
      if (speakingEngaged) {
        // Stable viewer focus with micro-naturalness (±0.004 units)
        this.gazeTargetX = Math.sin(t * 5.1) * 0.004;
        this.gazeTargetY = Math.cos(t * 3.9) * 0.003;
      } else if (this.think > 0.35) {
        this.gazeTargetX = 0.005;
        this.gazeTargetY = 0.004;
      } else {
        this.gazeTargetX = Math.sin(t * 4.3) * 0.005;
        this.gazeTargetY = Math.cos(t * 2.7) * 0.003;
      }
    }
    const ptrGazeScale = speakingEngaged ? 0.0025 : 0.006;
    const desiredGazeX = reducedMotion
      ? 0
      : Math.max(-0.009, Math.min(0.009, this.gazeTargetX + pointerX * ptrGazeScale));
    const desiredGazeY = reducedMotion
      ? 0
      : Math.max(-0.006, Math.min(0.006, this.gazeTargetY + pointerY * ptrGazeScale * 0.7));
    this.eyeGazeX = damp(this.eyeGazeX, desiredGazeX, 4.5, dt);
    this.eyeGazeY = damp(this.eyeGazeY, desiredGazeY, 4.5, dt);

    // 6. Coordinated Calm Filament Energy (restrained so strands complement face, never compete)
    const filamentEnergy = clamp01(this.visEnergy * 0.55 + this.phraseEnergy * 0.45);

    this.latest = {
      timeVal: reducedMotion ? t * 0.15 : t,
      listen: this.listen,
      think: this.think,
      speak: this.speak,
      activeSpeak,
      error: this.error,
      frontBlend,
      speakFocus: this.speakFocus,
      isSplitLayout,
      rootX: this.curRootX,
      rootY: this.curRootY,
      scale: this.curScale,
      yaw: this.curYaw,
      pitch: this.curPitch,
      roll: this.curRoll,
      restYaw,
      frontYaw,
      presenterYaw,
      viseme: speechSyncChannel.activeViseme,
      mouthSyncMode: speechSyncChannel.mode,
      visemeOpen: this.visOpen,
      visemeRound: this.visRound,
      visemeSpread: this.visSpread,
      visemeClose: this.visClose,
      jawOpen: this.visJaw,
      visualEnergy: this.visEnergy,
      highBand: this.visHigh,
      phraseEnergy: this.phraseEnergy,
      blinkAmount,
      blinkScale,
      eyeGazeX: this.eyeGazeX,
      eyeGazeY: this.eyeGazeY,
      filamentEnergy,
    };

    return this.latest;
  }
}

export const neuralAuraAnimator = new NeuralAuraAnimator();

import type { AssistantHudState, AvatarViewPreset } from '../../../store/useExperienceStore';
import type { FacialRigSpline } from './useNeuralAuraData';
import type { VisemeWeights } from './speechArticulation';

export interface FacialRigLiveWeights {
  jaw: number;
  aa: number;
  oo: number;
  ee: number;
  fv: number;
  mbp: number;
  blink: number;
  brow: number;
}

/**
 * Evaluates a shared C8 CC0 anatomical facial spline at the current live rig weights
 * into a flat `Float32Array` buffer (`length >= points.length * 3`) with zero allocations.
 * Used identically by both Three.js WebGL 2 and the HD Canvas 2D renderer.
 */
export function evaluateSplineInto(
  spline: FacialRigSpline,
  w: FacialRigLiveWeights,
  out: Float32Array,
): number {
  const pts = spline.points;
  const n = pts.length;
  const jaw = spline.jaw;
  const aa = spline.aa;
  const oo = spline.oo;
  const ee = spline.ee;
  const fv = spline.fv;
  const mbp = spline.mbp;
  const blink = spline.blink;
  const brow = spline.brow;

  for (let i = 0; i < n; i++) {
    let x = pts[i][0];
    let y = pts[i][1];
    let z = pts[i][2];

    if (jaw && w.jaw > 0.0005) {
      x += jaw[i][0] * w.jaw;
      y += jaw[i][1] * w.jaw;
      z += jaw[i][2] * w.jaw;
    }
    if (aa && w.aa > 0.0005) {
      x += aa[i][0] * w.aa;
      y += aa[i][1] * w.aa;
      z += aa[i][2] * w.aa;
    }
    if (oo && w.oo > 0.0005) {
      x += oo[i][0] * w.oo;
      y += oo[i][1] * w.oo;
      z += oo[i][2] * w.oo;
    }
    if (ee && w.ee > 0.0005) {
      x += ee[i][0] * w.ee;
      y += ee[i][1] * w.ee;
      z += ee[i][2] * w.ee;
    }
    if (fv && w.fv > 0.0005) {
      x += fv[i][0] * w.fv;
      y += fv[i][1] * w.fv;
      z += fv[i][2] * w.fv;
    }
    if (mbp && w.mbp > 0.0005) {
      x += mbp[i][0] * w.mbp;
      y += mbp[i][1] * w.mbp;
      z += mbp[i][2] * w.mbp;
    }
    if (blink && w.blink > 0.0005) {
      x += blink[i][0] * w.blink;
      y += blink[i][1] * w.blink;
      z += blink[i][2] * w.blink;
    }
    if (brow && Math.abs(w.brow) > 0.0005) {
      x += brow[i][0] * w.brow;
      y += brow[i][1] * w.brow;
      z += brow[i][2] * w.brow;
    }

    const o = i * 3;
    out[o] = x;
    out[o + 1] = y;
    out[o + 2] = z;
  }
  return n;
}

export interface BlinkControllerState {
  timer: number;
  phase: number; // 0 = open, >0..1 = active blink cycle
  pendingDouble: boolean;
}

/**
 * Natural irregular blinking controller (2.6–6.2 s spacing, occasional subtle double-blink,
 * fast natural close & smooth open). Never loops mechanically.
 */
export function stepNaturalBlink(
  st: BlinkControllerState,
  dt: number,
  elapsed: number,
  reducedMotion: boolean,
): number {
  if (reducedMotion) return 0;

  if (st.phase > 0) {
    // Full blink duration ~0.23s: quick close (0..0.38), brief lid contact (0.38..0.52), smooth open (0.52..1.0)
    st.phase += dt / 0.23;
    if (st.phase >= 1) {
      st.phase = 0;
      if (st.pendingDouble) {
        st.pendingDouble = false;
        st.timer = 0.16;
      } else {
        const pseudo = Math.abs(Math.sin(elapsed * 12.9898 + 4.1414) * 43758.5453) % 1;
        st.timer = 2.6 + pseudo * 3.6;
        st.pendingDouble = pseudo > 0.84;
      }
      return 0;
    }
    const p = st.phase;
    if (p < 0.38) {
      const k = p / 0.38;
      return k * k;
    }
    if (p < 0.52) return 1.0;
    const k = (p - 0.52) / 0.48;
    return 1 - k * (2 - k);
  }

  st.timer -= dt;
  if (st.timer <= 0) {
    st.phase = 0.001;
  }
  return 0;
}

export interface PresenterPoseInput {
  assistantState: AssistantHudState;
  avatarViewPreset: AvatarViewPreset;
  isDesktop: boolean;
  targetX: number;
  camZ: number;
  pointerX: number;
  pointerY: number;
  reducedMotion: boolean;
  elapsed: number;
  motionPhase: number;
  listen: number;
  think: number;
  speak: number;
  error: number;
  speakFocus: number;
  phraseEnergy: number;
}

export interface PresenterPoseTargets {
  restYaw: number;
  frontYaw: number;
  targetYaw: number;
  targetPitch: number;
  targetRoll: number;
  gazeX: number;
  gazeY: number;
  browLift: number;
}

/**
 * Shared professional presenter orientation, eye gaze, and brow-expression targets
 * used identically by both WebGL 2 and HD Canvas 2D renderers.
 *
 * - Default (`presenter`): Poised, inviting gentle front-three-quarter angle at IDLE
 *   (`0.52 rad` desktop / `0.24 rad` mobile) so BOTH eyes, nose, and lips are unmistakably
 *   recognizable immediately, smoothly settling into steady direct front-facing eye contact
 *   (`frontYaw`) throughout SPEAKING and LISTENING (zero dramatic spins or exaggerated swings!).
 * - `front` / `three-quarter`: Optional Visual Lab inspection presets inside the `(i)` popover.
 */
export function computePresenterPoseTargets(inp: PresenterPoseInput): PresenterPoseTargets {
  const frontYaw = Math.atan2(-inp.targetX, inp.camZ);
  const restYaw =
    inp.avatarViewPreset === 'front'
      ? frontYaw
      : inp.avatarViewPreset === 'three-quarter'
        ? inp.isDesktop
          ? 0.96
          : 0.72
        : inp.isDesktop
          ? 0.52
          : 0.24;

  const listenYaw = frontYaw + (restYaw - frontYaw) * 0.16;
  const thinkYaw = restYaw + 0.08;

  let baseYaw = restYaw;
  if (inp.avatarViewPreset === 'presenter') {
    baseYaw = baseYaw + (listenYaw - baseYaw) * inp.listen;
    baseYaw = baseYaw + (thinkYaw - baseYaw) * (inp.think * (1 - inp.speakFocus));
    baseYaw = baseYaw + (frontYaw - baseYaw) * inp.speakFocus;
  } else if (inp.avatarViewPreset === 'front') {
    baseYaw = frontYaw;
  }

  // Calm, dignified breathing & minimal conversational micro-motion (never exaggerated!)
  const idleY = inp.reducedMotion ? 0 : Math.sin(inp.elapsed * 0.42) * 0.028 * (1 - inp.speakFocus * 0.7);
  const idleX = inp.reducedMotion ? 0 : Math.cos(inp.elapsed * 0.34) * 0.012 * (1 - inp.speakFocus * 0.55);

  const speakAmp = inp.reducedMotion ? 0 : inp.speak * (0.24 + inp.phraseEnergy * 0.76);
  const speakYawMicro = speakAmp * Math.sin(inp.motionPhase * 0.95) * 0.018;
  const speakPitchMicro =
    speakAmp * (Math.sin(inp.motionPhase * 1.45) * 0.018 + (inp.phraseEnergy - 0.34) * 0.028);
  const speakRollMicro = speakAmp * Math.cos(inp.motionPhase * 0.78 + 0.4) * 0.014;

  // Soften pointer tracking during SPEAKING & LISTENING so eye contact stays steady on the visitor
  const pYawW = 0.16 + (0.06 - 0.16) * Math.max(inp.speakFocus, inp.listen);
  const pPitchW = 0.10 + (0.045 - 0.10) * Math.max(inp.speakFocus, inp.listen);
  const frontPitch = (inp.isDesktop ? 0.025 : 0.015) * Math.max(inp.speakFocus, inp.listen);

  const targetYaw =
    baseYaw + (inp.reducedMotion ? 0 : inp.pointerX * pYawW + idleY) + speakYawMicro;
  const targetPitch =
    frontPitch +
    (inp.reducedMotion ? 0 : -inp.pointerY * pPitchW + idleX) +
    inp.listen * 0.028 -
    inp.think * 0.018 +
    speakPitchMicro;
  const targetRoll =
    (inp.reducedMotion ? 0 : inp.think * 0.026 - inp.listen * 0.012) + speakRollMicro;

  // Subtle believable eye gaze (steady forward focus on visitor when SPEAKING/LISTENING)
  let gazeX = inp.reducedMotion ? 0 : inp.pointerX * 0.014;
  let gazeY = inp.reducedMotion ? 0 : inp.pointerY * 0.008;
  if (inp.speakFocus > 0.3 || inp.listen > 0.3) {
    const focus = Math.max(inp.speakFocus, inp.listen);
    const microSaccade = inp.reducedMotion ? 0 : Math.sin(inp.elapsed * 0.75) * 0.003;
    gazeX = gazeX * (1 - focus * 0.78) + microSaccade;
    gazeY = gazeY * (1 - focus * 0.78);
  } else if (inp.think > 0.25 && !inp.reducedMotion) {
    gazeX += inp.think * (0.014 * Math.sin(inp.elapsed * 0.55));
    gazeY += inp.think * 0.010;
  }
  if (inp.error > 0.3) {
    gazeX *= 1 - inp.error;
    gazeY *= 1 - inp.error;
  }

  // Subtle restrained brow elevation (attentive listening & gentle speech emphasis; neutral on idle/error)
  const browLift =
    inp.error > 0.3
      ? 0
      : Math.min(0.65, inp.listen * 0.30 + inp.speak * (0.10 + inp.phraseEnergy * 0.24) + inp.think * 0.12);

  return {
    restYaw,
    frontYaw,
    targetYaw,
    targetPitch,
    targetRoll,
    gazeX,
    gazeY,
    browLift,
  };
}

/** Converts live `VisemeWeights` + `speak` blend cleanly into facial rig weights (strictly 0 on ERROR/IDLE). */
export function buildLiveFacialWeights(
  vis: VisemeWeights,
  speakBlend: number,
  errorBlend: number,
  blink: number,
  browLift: number,
): FacialRigLiveWeights {
  // Never leave mouth frozen open in ERROR or IDLE
  const speechGate = errorBlend > 0.25 ? 0 : speakBlend;
  return {
    jaw: vis.jaw * speechGate,
    aa: vis.open * speechGate,
    oo: vis.round * speechGate,
    ee: vis.spread * speechGate,
    fv: vis.fricative * speechGate,
    mbp: vis.closed * speechGate,
    blink,
    brow: browLift,
  };
}

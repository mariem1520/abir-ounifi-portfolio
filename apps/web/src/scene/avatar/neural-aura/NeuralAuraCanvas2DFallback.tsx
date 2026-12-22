import { useEffect, useRef } from 'react';
import { useExperienceStore } from '../../../store/useExperienceStore';
import { evaluateSpeechArticulationTargets, speechSyncChannel } from './speechArticulation';
import {
  buildLiveFacialWeights,
  computePresenterPoseTargets,
  evaluateSplineInto,
  stepNaturalBlink,
  type BlinkControllerState,
} from './facialRigEval';
import {
  useNeuralAuraData,
  useNeuralAuraFacialRig,
  useNeuralAuraSpeechMorphs,
  type FacialRigSpline,
} from './useNeuralAuraData';

function unpackSparseMorph(sparse: number[] | undefined, vertexCount: number): Float32Array {
  const out = new Float32Array(vertexCount * 3);
  if (!sparse || sparse.length < 4) return out;
  for (let i = 0; i < sparse.length; i += 4) {
    const idx = sparse[i];
    if (idx >= 0 && idx < vertexCount) {
      out[idx * 3] = sparse[i + 1];
      out[idx * 3 + 1] = sparse[i + 2];
      out[idx * 3 + 2] = sparse[i + 3];
    }
  }
  return out;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Pre-bakes a soft radial optical glow stamp for crisp, ultra-fast additive Canvas 2D rendering. */
function makeGlowStamp(
  size: number,
  stops: [number, string][],
  starCross = false,
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return c;
  const half = size / 2;
  const grad = g.createRadialGradient(half, half, 0, half, half, half);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  if (starCross) {
    g.globalCompositeOperation = 'lighter';
    const hGrad = g.createLinearGradient(0, half, size, half);
    hGrad.addColorStop(0, 'rgba(255,255,255,0)');
    hGrad.addColorStop(0.45, 'rgba(180,248,255,0.45)');
    hGrad.addColorStop(0.5, 'rgba(255,255,255,0.85)');
    hGrad.addColorStop(0.55, 'rgba(180,248,255,0.45)');
    hGrad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hGrad;
    g.fillRect(0, half - 0.75, size, 1.5);

    const vGrad = g.createLinearGradient(half, 0, half, size);
    vGrad.addColorStop(0, 'rgba(255,255,255,0)');
    vGrad.addColorStop(0.45, 'rgba(180,248,255,0.45)');
    vGrad.addColorStop(0.5, 'rgba(255,255,255,0.85)');
    vGrad.addColorStop(0.55, 'rgba(180,248,255,0.45)');
    vGrad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = vGrad;
    g.fillRect(half - 0.75, 0, 1.5, size);
  }
  return c;
}

/** Pre-bakes a soft optical lens-bokeh disc matching `P4_BOKEH_FRAG`. */
function makeBokehStamp(size: number, rgb: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return c;
  const half = size / 2;
  const grad = g.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, `rgba(${rgb}, 0.55)`);
  grad.addColorStop(0.32, `rgba(${rgb}, 0.28)`);
  grad.addColorStop(0.62, `rgba(${rgb}, 0.34)`);
  grad.addColorStop(0.76, `rgba(${rgb}, 0.16)`);
  grad.addColorStop(1.0, `rgba(${rgb}, 0.0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

interface CubicStrand {
  pts: [number, number, number][];
  strandF: number;
  isAmber: boolean;
}

/**
 * High-Definition Visual-Twin HTML5 Canvas 2D Engine for P4 — NEURAL AURA.
 *
 * Designed to match the WebGL 2 `PrototypeNeuralAura` + `StarfieldNebula` + `NeuralAuraStateField`
 * shaders layer-for-layer using true additive blending (`globalCompositeOperation = 'lighter'`),
 * identical Three.js `PerspectiveCamera(38, aspect)` framing, full-density depth/rim/salience
 * facial wireframe + bloom pass, dual-tone cyan/amber synaptic chords, 44 organic cubic-bezier
 * flowing posterior filaments, pre-baked glowing particle/star-hub/bokeh stamps, ocular starlight
 * blinking, CC0 4-viseme speech articulation + lip filigree, and smooth front-facing camera turn.
 *
 * Automatically activates whenever Google Chrome has WebGL 2 disabled, blocked, or context-lost.
 */
export function NeuralAuraCanvas2DFallback() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const data = useNeuralAuraData();
  const speechMorphs = useNeuralAuraSpeechMorphs();
  const facialRig = useNeuralAuraFacialRig();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    // 1. Pre-baked optical sprite stamps (computed once -> ultra-fast 60fps `drawImage`)
    const stamps = {
      cyan: makeGlowStamp(32, [
        [0, 'rgba(235,253,255,0.95)'],
        [0.24, 'rgba(20,230,255,0.75)'],
        [0.58, 'rgba(14,120,245,0.24)'],
        [1, 'rgba(0,0,0,0)'],
      ]),
      blue: makeGlowStamp(28, [
        [0, 'rgba(210,235,255,0.9)'],
        [0.3, 'rgba(60,145,255,0.68)'],
        [0.65, 'rgba(30,75,210,0.2)'],
        [1, 'rgba(0,0,0,0)'],
      ]),
      violet: makeGlowStamp(28, [
        [0, 'rgba(242,228,255,0.9)'],
        [0.32, 'rgba(158,102,255,0.65)'],
        [0.68, 'rgba(100,52,210,0.2)'],
        [1, 'rgba(0,0,0,0)'],
      ]),
      rose: makeGlowStamp(28, [
        [0, 'rgba(255,235,248,0.92)'],
        [0.32, 'rgba(246,112,188,0.68)'],
        [0.68, 'rgba(180,60,140,0.2)'],
        [1, 'rgba(0,0,0,0)'],
      ]),
      amber: makeGlowStamp(32, [
        [0, 'rgba(255,250,224,0.95)'],
        [0.28, 'rgba(255,184,61,0.78)'],
        [0.62, 'rgba(220,120,25,0.22)'],
        [1, 'rgba(0,0,0,0)'],
      ]),
      coral: makeGlowStamp(32, [
        [0, 'rgba(255,232,235,0.92)'],
        [0.3, 'rgba(252,115,122,0.72)'],
        [0.65, 'rgba(200,55,70,0.22)'],
        [1, 'rgba(0,0,0,0)'],
      ]),
      hubCyan: makeGlowStamp(
        40,
        [
          [0, 'rgba(255,255,255,1)'],
          [0.18, 'rgba(110,242,255,0.88)'],
          [0.48, 'rgba(18,175,255,0.34)'],
          [1, 'rgba(0,0,0,0)'],
        ],
        true,
      ),
      hubAmber: makeGlowStamp(
        40,
        [
          [0, 'rgba(255,252,235,1)'],
          [0.2, 'rgba(255,196,82,0.86)'],
          [0.52, 'rgba(235,135,30,0.30)'],
          [1, 'rgba(0,0,0,0)'],
        ],
        true,
      ),
      bokehCyan: makeBokehStamp(64, '20, 198, 255'),
      bokehAmber: makeBokehStamp(64, '255, 168, 56'),
      bokehCoral: makeBokehStamp(64, '250, 112, 118'),
      cortexGlow: makeGlowStamp(128, [
        [0, 'rgba(255,240,200,0.85)'],
        [0.25, 'rgba(251,191,36,0.42)'],
        [0.56, 'rgba(56,189,248,0.14)'],
        [1, 'rgba(0,0,0,0)'],
      ]),
    };

    // Deterministic PRNG matching PrototypeNeuralAura & StarfieldNebula
    const makeRand = (seedInit: number) => {
      let s = seedInit;
      return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
      };
    };

    // 2. Background Cosmic Stars (matching StarfieldNebula 4-color palette)
    const randStar = makeRand(88421);
    const stars: { x: number; y: number; r: number; ph: number; kind: number }[] = [];
    for (let i = 0; i < 280; i++) {
      const bright = randStar() > 0.86;
      const pick = randStar();
      stars.push({
        x: randStar(),
        y: randStar(),
        r: bright ? 2.4 + randStar() * 2.2 : 1.0 + randStar() * 1.4,
        ph: randStar() * 10.0,
        kind: pick < 0.56 ? 0 : pick < 0.78 ? 1 : pick < 0.92 ? 2 : 3,
      });
    }

    // 3. Unpack P4 Surface, Chords, Cloud & CC0 Viseme Morphs
    const positions = data?.surface.positions ?? [];
    const edges = data?.surface.edges ?? [];
    const salience = data?.surface.salience ?? [];
    const dissolve = data?.surface.dissolve ?? [];
    const cortex = data?.surface.cortex ?? [];
    const mouthWeight = data?.surface.mouthWeight ?? [];
    const vCount = Math.floor(positions.length / 3);

    const randP4 = makeRand(44771);
    const vSeeds = new Float32Array(vCount);
    for (let i = 0; i < vCount; i++) vSeeds[i] = randP4();

    const surfOpen = unpackSparseMorph(speechMorphs?.surfaceSparse.open, vCount);
    const surfRound = unpackSparseMorph(speechMorphs?.surfaceSparse.round, vCount);
    const surfSpread = unpackSparseMorph(speechMorphs?.surfaceSparse.spread, vCount);
    const surfClose = unpackSparseMorph(speechMorphs?.surfaceSparse.closed, vCount);
    const lipEdges = speechMorphs?.lipEdges ?? [];

    const cloudPos = data?.cloud.positions ?? [];
    const cloudDrift = data?.cloud.drift ?? [];
    const cloudDissolve = data?.cloud.dissolve ?? [];
    const cloudCortex = data?.cloud.cortex ?? [];
    const cloudRole = data?.cloud.role ?? [];
    const cloudMouth = data?.cloud.mouthWeight ?? [];
    const cloudCount = Math.floor(cloudPos.length / 3);
    const cloudSeeds = new Float32Array(cloudCount);
    for (let i = 0; i < cloudCount; i++) cloudSeeds[i] = randP4();

    const cloudOpen = unpackSparseMorph(speechMorphs?.cloudSparse.open, cloudCount);
    const cloudRound = unpackSparseMorph(speechMorphs?.cloudSparse.round, cloudCount);
    const cloudSpread = unpackSparseMorph(speechMorphs?.cloudSparse.spread, cloudCount);
    const cloudClose = unpackSparseMorph(speechMorphs?.cloudSparse.closed, cloudCount);

    // 4. Generate exact 44 Organic Flowing Cubic-Bezier Posterior Filaments (matching PrototypeNeuralAura!)
    const strandCount = 44;
    const segsPerStrand = 14;
    const strands: CubicStrand[] = [];
    for (let st = 0; st < strandCount; st++) {
      const f = st / (strandCount - 1);
      const y0 = -1.36 + f * 2.24;
      const z0 = -0.32 - randP4() * 0.48;
      const x0 = (randP4() - 0.5) * 0.86;
      const len = 1.45 + randP4() * 1.9;
      const isAmber = f > 0.38 && f < 0.9 && randP4() < 0.32;
      const arcLift = (f - 0.45) * 0.42;

      const p0: [number, number, number] = [x0, y0, z0];
      const p1: [number, number, number] = [
        x0 + (randP4() - 0.5) * 0.48,
        y0 + arcLift * 0.35 + (randP4() - 0.42) * 0.36,
        z0 - len * 0.32,
      ];
      const p2: [number, number, number] = [
        x0 + (randP4() - 0.5) * 0.84,
        y0 + arcLift * 0.72 + (randP4() - 0.4) * 0.64,
        z0 - len * 0.68,
      ];
      const p3: [number, number, number] = [
        x0 + (randP4() - 0.5) * 1.12,
        y0 + arcLift + (randP4() - 0.38) * 0.88,
        z0 - len * 1.08,
      ];

      const pts: [number, number, number][] = [];
      for (let k = 0; k <= segsPerStrand; k++) {
        const u = k / segsPerStrand;
        const inv = 1 - u;
        const b0 = inv * inv * inv;
        const b1 = 3 * inv * inv * u;
        const b2 = 3 * inv * u * u;
        const b3 = u * u * u;
        pts.push([
          b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0],
          b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1],
          b0 * p0[2] + b1 * p1[2] + b2 * p2[2] + b3 * p3[2],
        ]);
      }
      strands.push({ pts, strandF: f, isAmber });
    }

    // 5. Peripheral Neural Web & 74 Depth-of-Field Bokeh Orbs (matching PrototypeNeuralAura!)
    const periNodes: [number, number, number][] = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + randP4() * 0.35;
      const rad = 1.48 + randP4() * 1.35;
      periNodes.push([Math.cos(a) * rad, -1.45 + randP4() * 2.85, -1.35 - randP4() * 1.15]);
    }
    const periPairs: [number, number, boolean][] = [];
    for (let i = 0; i < periNodes.length; i++) {
      for (let j = i + 1; j < periNodes.length; j++) {
        const dx = periNodes[i][0] - periNodes[j][0];
        const dy = periNodes[i][1] - periNodes[j][1];
        const dz = periNodes[i][2] - periNodes[j][2];
        const d = Math.hypot(dx, dy, dz);
        if (d > 0.75 && d < 1.55 && periPairs.length < 22) {
          periPairs.push([i, j, (i + j) % 5 === 0]);
        }
      }
    }

    const bokehOrbs: { x: number; y: number; z: number; size: number; phase: number; amber: boolean }[] = [];
    for (let i = 0; i < 74; i++) {
      const angle = randP4() * Math.PI * 2;
      const rad = 0.85 + randP4() * 1.98;
      bokehOrbs.push({
        x: Math.cos(angle) * rad * 1.05,
        y: -1.65 + randP4() * 3.15,
        z: -1.85 + randP4() * 3.15,
        size: randP4() > 0.82 ? 0.64 + randP4() * 0.44 : 0.24 + randP4() * 0.32,
        phase: randP4() * 12.0,
        amber: randP4() < 0.34,
      });
    }

    // Extra glowing amber spatial rays matching Layer 3B
    const randRay = makeRand(77213);
    const spatialRays: { p0: [number, number, number]; p1: [number, number, number]; phase: number }[] = [];
    for (let i = 0; i < 14; i++) {
      const startY = -0.35 + (i / 13) * 1.15;
      const startZ = -0.25 + randRay() * 0.78;
      const startX = (randRay() - 0.5) * 0.48;
      const forward = i % 3 === 0 ? 1 : -1;
      const len = 1.45 + randRay() * 1.35;
      spatialRays.push({
        p0: [startX, startY, startZ],
        p1: [startX + (randRay() - 0.5) * 0.9, startY + (randRay() - 0.42) * 0.85, startZ + forward * len],
        phase: randRay(),
      });
    }

    // Reusable per-frame projection buffers (zero GC churn at 60fps!)
    const projX = new Float32Array(vCount);
    const projY = new Float32Array(vCount);
    const projZ = new Float32Array(vCount);
    const vRimArr = new Float32Array(vCount);
    const vPulseArr = new Float32Array(vCount);

    // Smooth animation state identical to PrototypeNeuralAura
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let listenBlend = 0;
    let thinkBlend = 0;
    let speakBlend = 0;
    let errorBlend = 0;
    let speakHold = 0;
    let speakFocus = 0;
    let phraseEnergy = 0;
    let motionPhase = 0;
    let curYaw = window.innerWidth >= 1024 ? 0.52 : 0.24;
    let curPitch = 0;
    let curRoll = 0;
    let curRootX = 0;
    let curRootY = 0.24;
    let curScale = 0.95;
    let smoothJaw = 0;
    let smoothOpen = 0;
    let smoothRound = 0;
    let smoothSpread = 0;
    let smoothFric = 0;
    let smoothClose = 0;
    let smoothTeeth = 0;
    let smoothEnergy = 0;
    let gazeX = 0;
    let gazeY = 0;
    let browLift = 0;
    const blinkCtrl: BlinkControllerState = { timer: 2.8, phase: 0, pendingDouble: false };
    const splineTmp = new Float32Array(24 * 3);
    const upperInTmp = new Float32Array(20 * 3);
    const lowerInTmp = new Float32Array(20 * 3);
    const upperOutTmp = new Float32Array(20 * 3);
    const lowerOutTmp = new Float32Array(20 * 3);
    const lidUpperTmp = new Float32Array(20 * 3);
    const lidLowerTmp = new Float32Array(20 * 3);
    let tabVisible = document.visibilityState !== 'hidden';

    // Pre-baked offscreen nebula canvas (regenerated only on resize/breakpoint change -> ~2x FPS!)
    const nebulaCanvas = document.createElement('canvas');
    let nebulaIsDesktop: boolean | null = null;
    const rebuildNebulaBackdrop = (desktop: boolean) => {
      nebulaIsDesktop = desktop;
      const nw = 320;
      const nh = desktop ? 200 : 480;
      nebulaCanvas.width = nw;
      nebulaCanvas.height = nh;
      const ng = nebulaCanvas.getContext('2d');
      if (!ng) return;

      ng.fillStyle = '#03050c';
      ng.fillRect(0, 0, nw, nh);
      ng.globalCompositeOperation = 'lighter';

      const hx = (desktop ? 0.21 : 0.5) * nw;
      const hy = (desktop ? 0.49 : 0.48) * nh;
      const rad = Math.min(nw, nh) * (desktop ? 0.62 : 0.78);

      // Deep Indigo core halo (matching StarfieldNebula colIndigo)
      const g1 = ng.createRadialGradient(hx, hy, 0, hx, hy, rad * 1.05);
      g1.addColorStop(0, 'rgba(34, 24, 102, 0.72)');
      g1.addColorStop(0.52, 'rgba(26, 20, 82, 0.34)');
      g1.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ng.fillStyle = g1;
      ng.fillRect(0, 0, nw, nh);

      // Rich Lower-Right Violet Haze (matching StarfieldNebula colViolet)
      const g2 = ng.createRadialGradient(hx + rad * 0.14, hy + rad * 0.28, 0, hx + rad * 0.14, hy + rad * 0.28, rad * 0.96);
      g2.addColorStop(0, 'rgba(92, 34, 152, 0.62)');
      g2.addColorStop(0.5, 'rgba(66, 24, 122, 0.26)');
      g2.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ng.fillStyle = g2;
      ng.fillRect(0, 0, nw, nh);

      // Subtle Upper-Left Violet Cloud
      const g3 = ng.createRadialGradient(hx - rad * 0.22, hy - rad * 0.16, 0, hx - rad * 0.22, hy - rad * 0.16, rad * 0.68);
      g3.addColorStop(0, 'rgba(78, 30, 134, 0.30)');
      g3.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ng.fillStyle = g3;
      ng.fillRect(0, 0, nw, nh);

      // Luminous Cyan Core behind face
      const g4 = ng.createRadialGradient(hx, hy, 0, hx, hy, rad * 0.62);
      g4.addColorStop(0, 'rgba(6, 92, 146, 0.36)');
      g4.addColorStop(0.55, 'rgba(5, 48, 98, 0.12)');
      g4.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ng.fillStyle = g4;
      ng.fillRect(0, 0, nw, nh);

      // Far-right edge nebula whisper
      const g5 = ng.createRadialGradient(nw * 0.97, nh * 0.88, 0, nw * 0.97, nh * 0.88, rad * 0.68);
      g5.addColorStop(0, 'rgba(76, 30, 130, 0.26)');
      g5.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ng.fillStyle = g5;
      ng.fillRect(0, 0, nw, nh);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      const bw = Math.round(w * dpr);
      const bh = Math.round(h * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onVisibility = () => {
      tabVisible = document.visibilityState !== 'hidden';
      lastTime = performance.now();
    };

    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);

    const FOV_TAN = Math.tan((38 * Math.PI) / 360); // Exact Three.js camera fov=38
    const CAM_Z = 5.1;
    const CAM_Y = 0.05;

    const cyanChords = data?.cyanChords ?? [];
    const amberChords = data?.amberChords ?? [];

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (!tabVisible) return;

      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.05);
      lastTime = now;
      elapsed += dt;

      const { assistantState, avatarViewPreset, pointer, reducedMotion, qualityTier } =
        useExperienceStore.getState();
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      const isDesktop = w >= 1024;
      const t = reducedMotion ? elapsed * 0.15 : elapsed;

      const damp = (cur: number, dst: number, rate: number) =>
        cur + (dst - cur) * (1 - Math.exp(-dt * rate));

      listenBlend = damp(listenBlend, assistantState === 'listening' ? 1 : 0, 4.6);
      thinkBlend = damp(thinkBlend, assistantState === 'thinking' ? 1 : 0, 4.0);
      speakBlend = damp(speakBlend, assistantState === 'speaking' ? 1 : 0, 6.2);
      errorBlend = damp(errorBlend, assistantState === 'error' ? 1 : 0, 4.5);

      if (assistantState === 'speaking') {
        speakHold = 0.55;
      } else if (speakHold > 0) {
        speakHold = Math.max(0, speakHold - dt);
      }
      const speakingEngaged = assistantState === 'speaking' || speakHold > 0;
      speakFocus = damp(speakFocus, speakingEngaged ? 1 : 0, speakingEngaged ? 2.5 : 1.5);

      const targetVis = evaluateSpeechArticulationTargets(
        errorBlend > 0.25 ? 0 : speakBlend,
        listenBlend,
        elapsed,
      );
      const smoothVis = (cur: number, dst: number, fast = 16.0, rel = 10.5) =>
        damp(cur, dst, dst > cur ? fast : rel);
      const mScale = reducedMotion ? 0.35 : 1.0;
      smoothJaw = smoothVis(smoothJaw, targetVis.jaw * mScale, 14.5, 9.5);
      smoothOpen = smoothVis(smoothOpen, targetVis.open * mScale, 16.5, 11.0);
      smoothRound = smoothVis(smoothRound, targetVis.round * mScale, 15.5, 10.5);
      smoothSpread = smoothVis(smoothSpread, targetVis.spread * mScale, 16.5, 11.0);
      smoothFric = smoothVis(smoothFric, targetVis.fricative * mScale, 18.0, 12.0);
      smoothClose = smoothVis(smoothClose, targetVis.closed * mScale, 18.0, 11.5);
      smoothTeeth = smoothVis(smoothTeeth, targetVis.teethHint * mScale, 14.0, 10.0);
      smoothEnergy = smoothVis(smoothEnergy, targetVis.energy, 15.0, 10.0);

      const instDrive =
        speakBlend * Math.min(1, smoothEnergy * 0.92 + (smoothJaw + smoothOpen + smoothRound + smoothSpread) * 0.28);
      phraseEnergy = damp(phraseEnergy, instDrive, instDrive > phraseEnergy ? 7.0 : 3.0);
      if (!reducedMotion) {
        motionPhase += dt * (1.0 + speakBlend * (0.65 + phraseEnergy * 1.25) + thinkBlend * 0.45);
      }

      // Exact Three.js PerspectiveCamera(38, w/h) viewport dimensions at z=0
      const viewportH = 2 * CAM_Z * FOV_TAN;
      const viewportW = viewportH * (w / h);
      const focalPx = h / (2 * FOV_TAN);

      const targetX = isDesktop ? -viewportW * 0.272 : 0.02;
      const targetY = isDesktop ? 0.24 : 0.30;
      const baseScale = isDesktop
        ? Math.min(viewportH * 0.288, viewportW * 0.168)
        : Math.min(viewportH * 0.256, viewportW * 0.378);

      const floatY = reducedMotion
        ? 0
        : Math.sin(elapsed * 0.98) * 0.024 +
          speakFocus * (0.015 + Math.sin(motionPhase * 1.2) * 0.01 * phraseEnergy);
      const speakScaleLift = reducedMotion ? 1 : 1 + speakFocus * (0.008 + phraseEnergy * 0.01);

      if (elapsed < 0.08) {
        curRootX = targetX;
        curRootY = targetY;
        curScale = baseScale;
      } else {
        curRootX = damp(curRootX, targetX, 4.8);
        curRootY = damp(curRootY, targetY + floatY, 4.8);
        curScale = damp(curScale, baseScale * speakScaleLift, 4.5);
      }

      // Shared professional presenter orientation, gaze & natural blink (identical to WebGL 2!)
      const pose = computePresenterPoseTargets({
        assistantState,
        avatarViewPreset,
        isDesktop,
        targetX,
        camZ: CAM_Z,
        pointerX: pointer.x,
        pointerY: pointer.y,
        reducedMotion,
        elapsed,
        motionPhase,
        listen: listenBlend,
        think: thinkBlend,
        speak: speakBlend,
        error: errorBlend,
        speakFocus,
        phraseEnergy,
      });

      const blinkVal = stepNaturalBlink(blinkCtrl, dt, elapsed, reducedMotion);
      gazeX = damp(gazeX, pose.gazeX, 6.5);
      gazeY = damp(gazeY, pose.gazeY, 6.5);
      browLift = damp(browLift, pose.browLift, 4.8);

      curYaw = damp(curYaw, pose.targetYaw, speakingEngaged ? 2.6 : 2.0);
      curPitch = damp(curPitch, pose.targetPitch, speakingEngaged ? 3.2 : 2.6);
      curRoll = damp(curRoll, pose.targetRoll, 2.6);

      const liveRigWeights = buildLiveFacialWeights(
        {
          jaw: smoothJaw,
          open: smoothOpen,
          round: smoothRound,
          spread: smoothSpread,
          fricative: smoothFric,
          closed: smoothClose,
          teethHint: smoothTeeth,
          energy: smoothEnergy,
          highBand: targetVis.highBand,
        },
        speakBlend,
        errorBlend,
        blinkVal,
        browLift,
      );

      // Expose identical motion telemetry for automated QA
      (window as unknown as Record<string, unknown>).__p4Motion = {
        state: assistantState,
        viewPreset: avatarViewPreset,
        yaw: Number(curYaw.toFixed(3)),
        yawDeg: Number(((curYaw * 180) / Math.PI).toFixed(1)),
        pitch: Number(curPitch.toFixed(3)),
        roll: Number(curRoll.toFixed(3)),
        restYaw: Number(pose.restYaw.toFixed(3)),
        frontYaw: Number(pose.frontYaw.toFixed(3)),
        speakFocus: Number(speakFocus.toFixed(3)),
        phraseEnergy: Number(phraseEnergy.toFixed(3)),
        jawOpen: Number(smoothJaw.toFixed(3)),
        viseme: assistantState === 'speaking' ? speechSyncChannel.activeViseme : 'REST',
        mouthSyncMode: useExperienceStore.getState().ttsSyncMode,
        visemeOpen: Number(smoothOpen.toFixed(3)),
        visemeRound: Number(smoothRound.toFixed(3)),
        visemeSpread: Number(smoothSpread.toFixed(3)),
        blink: Number(blinkVal.toFixed(3)),
        renderer: 'canvas2d-fallback',
      };

      // =========================================================================
      // LAYER 0: Pre-Baked Obsidian + Indigo/Violet/Cyan Cosmic Nebula (60fps!)
      // =========================================================================
      if (nebulaIsDesktop !== isDesktop) {
        rebuildNebulaBackdrop(isDesktop);
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.drawImage(nebulaCanvas, 0, 0, w, h);

      ctx.globalCompositeOperation = 'lighter';
      if (speakBlend > 0.04 || errorBlend > 0.04) {
        const headCx = (isDesktop ? 0.21 : 0.5) * w;
        const headCy = (isDesktop ? 0.48 : 0.47) * h;
        const nebRad = Math.min(w, h) * (isDesktop ? 0.44 : 0.56);
        const gPulse = ctx.createRadialGradient(headCx, headCy, 0, headCx, headCy, nebRad);
        if (errorBlend > 0.45) {
          gPulse.addColorStop(0, `rgba(210, 60, 82, ${clamp01(0.24 * errorBlend)})`);
        } else {
          gPulse.addColorStop(0, `rgba(8, 120, 178, ${clamp01(speakBlend * (0.14 + smoothEnergy * 0.16))})`);
        }
        gPulse.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = gPulse;
        ctx.fillRect(0, 0, w, h);
      }

      // =========================================================================
      // LAYER 0B: Multi-Tinted Twinkling Starfield with Cursor Parallax
      // =========================================================================
      const starLimit = qualityTier === 'high' ? 280 : qualityTier === 'medium' ? 180 : 110;
      const starPx = reducedMotion ? 0 : -pointer.x * 22;
      const starPy = reducedMotion ? 0 : pointer.y * 16;
      const starStamps = [stamps.cyan, stamps.blue, stamps.violet, stamps.hubCyan];
      for (let i = 0; i < starLimit; i++) {
        const st = stars[i];
        const tw = reducedMotion ? 0.65 : 0.48 + 0.52 * Math.sin(t * (0.75 + (st.ph % 1) * 1.1) + st.ph * 6.28);
        const sx = st.x * w + starPx;
        const sy = st.y * h + starPy;
        const sz = st.r * (0.9 + tw * 0.35) * 2.4;
        ctx.globalAlpha = tw * 0.72;
        ctx.drawImage(starStamps[st.kind], sx - sz * 0.5, sy - sz * 0.5, sz, sz);
      }

      // World-space -> Screen-space perspective projection helpers
      const cosY = Math.cos(curYaw);
      const sinY = Math.sin(curYaw);
      const cosX = Math.cos(curPitch);
      const sinX = Math.sin(curPitch);
      const cosZ = Math.cos(curRoll);
      const sinZ = Math.sin(curRoll);

      // Project un-rotated root-group coordinates (bokeh, peripheral web, aura rings)
      const projectRoot = (lx: number, ly: number, lz: number): [number, number, number] => {
        const wx = curRootX + lx * curScale;
        const wy = curRootY + ly * curScale;
        const wz = lz * curScale;
        const depth = Math.max(0.6, CAM_Z - wz);
        const persp = focalPx / depth;
        return [w * 0.5 + wx * persp, h * 0.5 - (wy - CAM_Y) * persp, wz];
      };

      // Project pivot-rotated head coordinates (Three.js XYZ Euler: Z -> Y -> X approximation matching pivotRef)
      const projectHead = (lx: number, ly: number, lz: number): [number, number, number, number] => {
        // Apply roll (Z), then pitch (X), then yaw (Y) cleanly
        const x1 = lx * cosZ - ly * sinZ;
        const y1 = lx * sinZ + ly * cosZ;
        const z1 = lz;

        const y2 = y1 * cosX - z1 * sinX;
        const z2 = y1 * sinX + z1 * cosX;
        const x2 = x1;

        const rx = x2 * cosY + z2 * sinY;
        const rz = -x2 * sinY + z2 * cosY;
        const ry = y2;

        const wx = curRootX + rx * curScale;
        const wy = curRootY + ry * curScale;
        const wz = rz * curScale;
        const depth = Math.max(0.6, CAM_Z - wz);
        const persp = focalPx / depth;
        return [w * 0.5 + wx * persp, h * 0.5 - (wy - CAM_Y) * persp, rz, persp];
      };

      // =========================================================================
      // LAYER 1: Peripheral Deep-Space Neural Web & 74 Optical Bokeh Orbs
      // =========================================================================
      const webPx = reducedMotion ? 0 : -pointer.x * 0.24;
      const webPy = reducedMotion ? 0 : -pointer.y * 0.15;
      const webRot = reducedMotion ? 0 : Math.sin(t * 0.12) * 0.12;
      const wCos = Math.cos(webRot);
      const wSin = Math.sin(webRot);

      ctx.globalAlpha = 0.14 + thinkBlend * 0.14 + listenBlend * 0.08 + speakBlend * smoothEnergy * 0.08;
      ctx.lineWidth = 0.85;
      for (const [a, b, isAmb] of periPairs) {
        const na = periNodes[a];
        const nb = periNodes[b];
        const ax = na[0] * wCos + na[2] * wSin + webPx;
        const az = -na[0] * wSin + na[2] * wCos;
        const bx = nb[0] * wCos + nb[2] * wSin + webPx;
        const bz = -nb[0] * wSin + nb[2] * wCos;
        const [sax, say] = projectRoot(ax, na[1] + webPy, az);
        const [sbx, sby] = projectRoot(bx, nb[1] + webPy, bz);
        ctx.strokeStyle = isAmb ? 'rgba(251, 191, 36, 0.55)' : 'rgba(34, 211, 238, 0.55)';
        ctx.beginPath();
        ctx.moveTo(sax, say);
        ctx.lineTo(sbx, sby);
        ctx.stroke();
      }

      const bokehCount = qualityTier === 'high' ? 74 : qualityTier === 'medium' ? 48 : 26;
      const bPx = reducedMotion ? 0 : -pointer.x * 0.18;
      const bPy = reducedMotion ? 0 : -pointer.y * 0.12;
      for (let i = 0; i < bokehCount; i++) {
        const b = bokehOrbs[i];
        const driftT = t * 0.22 + b.phase;
        const bx = (b.x + Math.sin(driftT) * 0.1) * (1 - listenBlend * 0.1) + bPx;
        const by = (b.y + Math.cos(driftT * 0.85) * 0.09) * (1 - listenBlend * 0.1) + bPy;
        const [sx, sy, wz] = projectRoot(bx, by, b.z);
        const shimmer = 0.55 + 0.45 * Math.sin(t * (0.65 + (b.phase % 1) * 0.9) + b.phase * 6.28);
        const depthAtten = smoothstep(0.6, 5.8, CAM_Z - wz);
        const alpha = shimmer * (0.26 + thinkBlend * 0.12 + speakBlend * 0.10) * depthAtten;
        const sz = b.size * (145 / Math.max(CAM_Z - wz, 1.6)) * 0.95;
        ctx.globalAlpha = clamp01(alpha);
        const stamp =
          errorBlend > 0.5
            ? stamps.bokehCoral
            : b.amber && listenBlend < 0.5
              ? stamps.bokehAmber
              : stamps.bokehCyan;
        ctx.drawImage(stamp, sx - sz * 0.5, sy - sz * 0.5, sz, sz);
      }

      // =========================================================================
      // LAYER 2: 3D Tilted Undulating Acoustic Aura Rings + Cognitive Cortex Glow
      //          (Exact 3D rotation & wave displacement from NeuralAuraStateField!)
      // =========================================================================
      const ringRadii = [1.34, 1.62, 1.92];
      const auraPxScale = (curScale * focalPx) / CAM_Z;
      const ringSegs = 56;

      for (let idx = 0; idx < 3; idx++) {
        const idleBase = idx === 0 ? 0.05 : 0.015;
        const activeBoost =
          listenBlend * (0.40 - idx * 0.08) +
          thinkBlend * (0.38 - idx * 0.06) +
          speakBlend * (0.44 - idx * 0.09) +
          errorBlend * (0.38 - idx * 0.08);
        const op = Math.min(0.54, idleBase + activeBoost);
        if (op < 0.02) continue;

        const spin = reducedMotion ? 0 : 0.10 + thinkBlend * 0.44 + listenBlend * 0.16;
        const rxA = 0.28 + idx * 0.36 + Math.sin(t * 0.34 + idx) * (0.12 + thinkBlend * 0.24);
        const ryA = -0.24 + idx * 0.40 + t * spin * (idx % 2 === 0 ? 1 : -1);
        const crX = Math.cos(rxA);
        const srX = Math.sin(rxA);
        const crY = Math.cos(ryA);
        const srY = Math.sin(ryA);
        const pull = listenBlend * (0.24 + smoothEnergy * 0.14 + 0.08 * Math.sin(t * 3.1 - idx * 1.2));
        const speakDisp = speakBlend * (0.04 + smoothEnergy * 0.075) * (1 - idx * 0.16);
        const baseR = ringRadii[idx];

        ctx.globalAlpha = op;
        ctx.lineWidth = idx === 0 ? 1.05 : 0.8;
        ctx.strokeStyle =
          errorBlend > 0.5
            ? 'rgba(250, 112, 118, 0.82)'
            : thinkBlend > 0.45 && idx === 1
              ? 'rgba(255, 184, 61, 0.72)'
              : speakBlend > 0.35 && idx === 0
                ? 'rgba(130, 224, 255, 0.78)'
                : 'rgba(34, 198, 255, 0.68)';
        ctx.beginPath();
        for (let k = 0; k <= ringSegs; k++) {
          const a = (k / ringSegs) * Math.PI * 2;
          const wave =
            Math.sin(a * 6 + t * 7.2 + idx * 1.6) * 0.55 +
            Math.cos(a * 11 - t * 9.4) * 0.30 +
            Math.sin(a * 3 + t * 4.2) * 0.15;
          const rMod = (1 - pull) * (1 + wave * speakDisp) * (1 + Math.sin(a * 8 + t * 3.8 + idx * 2) * thinkBlend * 0.035);
          const px0 = Math.cos(a) * baseR * rMod;
          const py0 = Math.sin(a) * baseR * 1.05 * rMod;
          const pz0 = Math.sin(a * 5 - t * 5 + idx) * speakBlend * 0.055;

          const ry1 = py0 * crX - pz0 * srX;
          const rz1 = py0 * srX + pz0 * crX;
          const rx2 = px0 * crY + rz1 * srY;
          const rz2 = -px0 * srY + rz1 * crY;

          const [sx, sy] = projectRoot(rx2, ry1 - 0.16, rz2);
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }

      // Cognitive Cortex Halo tucked inside upper cranium (radiant golden-amber in THINKING!)
      const [cGx, cGy] = projectRoot(0.08, 0.28, -0.05);
      const cPulse = reducedMotion ? 1 : 0.9 + 0.1 * Math.sin(t * (1.8 + thinkBlend * 3.8));
      const cOp = Math.max(0.06, (0.18 + thinkBlend * 0.34 + speakBlend * 0.10 - listenBlend * 0.08) * cPulse);
      const cSz = (0.78 + thinkBlend * 0.34) * auraPxScale * cPulse;
      ctx.globalAlpha = clamp01(cOp);
      ctx.drawImage(errorBlend > 0.5 ? stamps.bokehCoral : stamps.cortexGlow, cGx - cSz * 0.5, cGy - cSz * 0.5, cSz, cSz);

      if (vCount === 0) return;

      // =========================================================================
      // LAYER 3: 44 Organic Flowing Cubic-Bezier Posterior Filaments (Exact P4_STREAM_VERT!)
      // =========================================================================
      const streamSpeed = 0.95 + thinkBlend * 1.35 + speakBlend * (0.95 + smoothEnergy * 1.95);
      const streamAmp = 0.12 + speakBlend * (0.055 + smoothEnergy * 0.135);
      const photonSpeed = 2.3 + thinkBlend * 3.8 + speakBlend * (2.1 + smoothEnergy * 3.8);

      for (let st = 0; st < strands.length; st++) {
        const strand = strands[st];
        const isAmber = strand.isAmber && listenBlend < 0.55;
        const f = strand.strandF;
        const pts = strand.pts;

        // First sample head-transformed points along this bezier curve
        const sxArr: number[] = [];
        const syArr: number[] = [];
        for (let k = 0; k <= segsPerStrand; k++) {
          const along = k / segsPerStrand;
          const tail = Math.pow(Math.max(along, 0.0001), 1.65);
          const swayY =
            (Math.sin(t * streamSpeed - along * 5.2 + f * 6.2831) * 0.72 +
              Math.sin(t * streamSpeed * 1.65 - along * 9.5 + f * 13.4) * 0.28) *
            streamAmp *
            tail;
          const swayZ =
            (Math.cos(t * streamSpeed * 0.76 - along * 4.4 + f * 8.4) * 0.75 +
              Math.cos(t * streamSpeed * 1.35 - along * 8.1 + f * 4.9) * 0.25) *
            (0.095 + speakBlend * smoothEnergy * 0.055) *
            tail;

          const base = pts[k];
          const px = base[0] + swayZ * 0.68;
          const py = base[1] + swayY;
          const pz = base[2] + listenBlend * (0.36 + smoothEnergy * 0.24) * tail;
          const [sx, sy] = projectHead(px, py, pz);
          sxArr.push(sx);
          syArr.push(sy);
        }

        const pulse = Math.pow(
          Math.max(smoothstep(0.38, 1.0, Math.sin(4.5 - t * photonSpeed + f * 16.0)), 0.0001),
          1.35,
        );
        const alphaBase = (0.44 + pulse * 0.52) * (1 + thinkBlend * 0.24 + speakBlend * (0.14 + smoothEnergy * 0.30));

        const grad = ctx.createLinearGradient(sxArr[0], syArr[0], sxArr[segsPerStrand], syArr[segsPerStrand]);
        if (errorBlend > 0.5) {
          grad.addColorStop(0, `rgba(250, 112, 118, ${clamp01(alphaBase * 0.92)})`);
          grad.addColorStop(0.55, `rgba(244, 63, 94, ${clamp01(alphaBase * 0.56)})`);
          grad.addColorStop(1, 'rgba(244, 63, 94, 0)');
        } else if (isAmber) {
          grad.addColorStop(0, `rgba(255, 234, 175, ${clamp01(alphaBase * 0.90)})`);
          grad.addColorStop(0.45, `rgba(255, 180, 62, ${clamp01(alphaBase * 0.66)})`);
          grad.addColorStop(1, 'rgba(255, 150, 40, 0)');
        } else {
          grad.addColorStop(0, `rgba(118, 246, 255, ${clamp01(alphaBase * 0.96)})`);
          grad.addColorStop(0.38, `rgba(22, 174, 255, ${clamp01(alphaBase * 0.78)})`);
          grad.addColorStop(0.74, `rgba(128, 80, 245, ${clamp01(alphaBase * 0.42)})`);
          grad.addColorStop(1, 'rgba(128, 80, 245, 0)');
        }

        ctx.globalAlpha = 1;
        ctx.strokeStyle = grad;
        ctx.lineWidth = isAmber ? 1.05 : 1.15;
        ctx.beginPath();
        ctx.moveTo(sxArr[0], syArr[0]);
        for (let k = 1; k <= segsPerStrand; k++) {
          ctx.lineTo(sxArr[k], syArr[k]);
        }
        ctx.stroke();
      }

      // =========================================================================
      // LAYER 4: Project ALL Surface Vertices with Breathing + CC0 Viseme Morphs
      // =========================================================================
      const listenTighten = listenBlend * (0.022 + smoothEnergy * 0.018);
      const thinkTime = t * (1.7 + thinkBlend * 3.8 + speakBlend * smoothEnergy * 1.4);
      const vocalTime = t * (3.2 + smoothEnergy * 4.4);
      const hasMorphs = speakBlend > 0.004;

      for (let i = 0; i < vCount; i++) {
        let px = positions[i * 3];
        let py = positions[i * 3 + 1];
        let pz = positions[i * 3 + 2];

        const breathe = Math.sin(t * 1.1 + py * 1.9) * 0.0055;
        const invLen = 1 / Math.max(0.01, Math.hypot(px, py * 0.45, pz + 0.001));
        px += px * invLen * breathe;
        py += py * 0.45 * invLen * breathe;
        pz += (pz + 0.001) * invLen * breathe;

        const dVal = dissolve[i] ?? 0;
        const rearDrift = dVal * (1 - listenBlend * 0.72) * 0.022;
        if (rearDrift > 0.0005) {
          pz -= Math.sin(t * 0.9 + vSeeds[i] * 12.566) * rearDrift;
          py += Math.cos(t * 0.7 + vSeeds[i] * 9.42) * rearDrift * 0.55;
        }

        if (listenTighten > 0.0005) {
          const s = 1 - listenTighten;
          px *= s;
          py *= s;
          pz *= s;
        }

        if (hasMorphs) {
          const idx3 = i * 3;
          px +=
            (surfOpen[idx3] * smoothOpen +
              surfRound[idx3] * smoothRound +
              surfSpread[idx3] * smoothSpread +
              surfClose[idx3] * smoothClose) *
            speakBlend;
          py +=
            (surfOpen[idx3 + 1] * smoothOpen +
              surfRound[idx3 + 1] * smoothRound +
              surfSpread[idx3 + 1] * smoothSpread +
              surfClose[idx3 + 1] * smoothClose) *
            speakBlend;
          pz +=
            (surfOpen[idx3 + 2] * smoothOpen +
              surfRound[idx3 + 2] * smoothRound +
              surfSpread[idx3 + 2] * smoothSpread +
              surfClose[idx3 + 2] * smoothClose) *
            speakBlend;
        }

        const [sx, sy, rz] = projectHead(px, py, pz);
        projX[i] = sx;
        projY[i] = sy;
        projZ[i] = rz;

        // Approximate Fresnel silhouette rim (bright ice-cyan along profile nose/brow/lips/chin!)
        const approxNZ = rz / Math.max(0.25, Math.hypot(px, py * 0.52, pz + 0.1));
        vRimArr[i] = Math.pow(Math.max(1 - Math.abs(approxNZ), 0.001), 1.45);

        const wUp = smoothstep(0.66, 1.0, Math.sin(py * 5.0 - thinkTime + pz * 2.8));
        const dMouth = Math.hypot(px, py + 0.56);
        const wVoc = smoothstep(0.58, 1.0, Math.sin(dMouth * 7.2 - vocalTime));
        vPulseArr[i] = Math.max(
          wUp * (0.3 + thinkBlend * 0.95),
          wVoc * (0.18 + speakBlend * (0.42 + smoothEnergy * 0.88) + listenBlend * 0.5),
        );
      }

      // =========================================================================
      // LAYER 4A: 6-Pass Additive Bloom Surface Wireframe (Exact P4_SURFACE_EDGE_FRAG!)
      //           Uses object-space `front` (localZ) & `dissolve` so ears & rear skull
      //           dissolve softly into sapphire-violet while facial profile gleams cyan-white!
      // =========================================================================
      const edgeCount = edges.length;
      const drawEdgePass = (
        strokeStyle: string,
        lineWidth: number,
        filterFn: (
          a: number,
          b: number,
          localFront: number,
          diss: number,
          sal: number,
          rim: number,
          ctxW: number,
        ) => boolean,
      ) => {
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = lineWidth;
        ctx.beginPath();
        for (let i = 0; i < edgeCount - 1; i += 2) {
          const a = edges[i];
          const b = edges[i + 1];
          const midY = (positions[a * 3 + 1] + positions[b * 3 + 1]) * 0.5;
          if (midY < -1.78) continue;
          const localZ = (positions[a * 3 + 2] + positions[b * 3 + 2]) * 0.5;
          const localFront = smoothstep(-0.78, 0.78, localZ);
          const diss = ((dissolve[a] ?? 0) + (dissolve[b] ?? 0)) * 0.5;
          const sal = ((salience[a] ?? 0) + (salience[b] ?? 0)) * 0.5;
          const rim = (vRimArr[a] + vRimArr[b]) * 0.5;
          const ctxW = ((cortex[a] ?? 0) + (cortex[b] ?? 0)) * 0.5;
          if (!filterFn(a, b, localFront, diss, sal, rim, ctxW)) continue;
          ctx.moveTo(projX[a], projY[a]);
          ctx.lineTo(projX[b], projY[b]);
        }
        ctx.stroke();
      };

      const stateBoost = 1 + listenBlend * 0.18 + thinkBlend * 0.20 + speakBlend * (0.12 + smoothEnergy * 0.22);
      ctx.globalAlpha = 1;

      if (errorBlend > 0.5) {
        drawEdgePass(`rgba(220, 68, 86, ${clamp01(0.22 * stateBoost)})`, 0.75, (_a, _b, lf) => lf <= 0.45);
        drawEdgePass(`rgba(251, 113, 133, ${clamp01(0.48 * stateBoost)})`, 0.95, (_a, _b, lf) => lf > 0.45);
      } else {
        // Pass 1: Rear Cranium, Ears & Collarbone Dissolving Sapphire-Violet Web
        drawEdgePass(
          `rgba(56, 76, 224, ${clamp01(0.18 * stateBoost)})`,
          0.75,
          (_a, _b, lf, diss) => lf < 0.46 || diss > 0.55,
        );
        // Pass 2: Mid-Head Electric Sapphire-Blue Lattice (temples, cheeks, ears)
        drawEdgePass(
          `rgba(16, 138, 248, ${clamp01(0.30 * stateBoost)})`,
          0.85,
          (_a, _b, lf, diss) => lf >= 0.42 && lf < 0.74 && diss <= 0.62,
        );
        // Pass 3: Soft Additive Electric-Cyan Glow Halo along front facial features ONLY
        drawEdgePass(
          `rgba(0, 212, 255, ${clamp01(0.13 * stateBoost)})`,
          2.3,
          (_a, _b, lf, diss, sal, rim) =>
            lf > 0.68 && diss < 0.45 && (lf > 0.80 || sal > 0.52 || rim > 0.58),
        );
        // Pass 4: Crisp Foreground Electric-Cyan Facial Topology (eyes, nose, cheekbones, lips, chin)
        drawEdgePass(
          `rgba(10, 226, 255, ${clamp01(0.46 * stateBoost)})`,
          0.9,
          (_a, _b, lf, diss, sal) => lf > 0.64 && diss < 0.50 && (lf > 0.74 || sal > 0.42),
        );
        // Pass 5: Crystalline Ice-White Profile Rim Highlight (strictly front facial contour, never ears!)
        drawEdgePass(
          `rgba(218, 250, 255, ${clamp01(0.56 * stateBoost)})`,
          0.98,
          (a, b, lf, diss, sal, rim) =>
            lf > 0.74 &&
            diss < 0.36 &&
            ((rim > 0.55 && lf > 0.80) || (sal > 0.72 && lf > 0.82) || (vPulseArr[a] + vPulseArr[b]) * 0.5 > 0.68),
        );
        // Pass 6: Restrained Golden-Amber Cognitive Cortex Pulses & Subtle Rose Vocal Shimmer
        drawEdgePass(
          `rgba(255, 188, 72, ${clamp01((0.34 + thinkBlend * 0.40) * (1 - listenBlend * 0.65))})`,
          0.98,
          (a, b, _lf, _diss, _sal, _rim, ctxW) => ctxW > 0.48 && (vPulseArr[a] + vPulseArr[b]) * 0.5 > 0.46,
        );
        if (speakBlend > 0.08) {
          drawEdgePass(
            `rgba(246, 124, 186, ${clamp01(speakBlend * (0.18 + smoothEnergy * 0.24))})`,
            1.0,
            (a, b, lf) => lf > 0.65 && ((mouthWeight[a] ?? 0) + (mouthWeight[b] ?? 0)) * 0.5 > 0.45,
          );
        }
      }

      // =========================================================================
      // LAYER 4B: Delicate Neural Lip-Contour Filigree (active during SPEAKING!)
      // =========================================================================
      if (lipEdges.length > 0 && speakBlend > 0.05) {
        const lipAlpha = clamp01(0.03 + speakBlend * (0.14 + smoothEnergy * 0.24));
        ctx.strokeStyle =
          errorBlend > 0.5
            ? `rgba(250, 112, 118, ${lipAlpha})`
            : `rgba(186, 248, 255, ${lipAlpha})`;
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        for (let i = 0; i < lipEdges.length - 1; i += 2) {
          const a = lipEdges[i];
          const b = lipEdges[i + 1];
          ctx.moveTo(projX[a], projY[a]);
          ctx.lineTo(projX[b], projY[b]);
        }
        ctx.stroke();
      }

      // =========================================================================
      // LAYER 4C: Dual-Tone Internal Synaptic Chords (Cyan + Golden Amber + Spatial Rays!)
      // =========================================================================
      const drawChords = (pairs: number[], isAmber: boolean) => {
        const segCount = Math.floor(pairs.length / 2);
        ctx.lineWidth = isAmber ? 0.95 : 0.85;
        ctx.strokeStyle =
          errorBlend > 0.5
            ? 'rgba(250, 112, 118, 0.22)'
            : isAmber
              ? `rgba(255, 188, 72, ${clamp01(0.24 + thinkBlend * 0.30 + speakBlend * smoothEnergy * 0.14)})`
              : `rgba(20, 214, 255, ${clamp01(0.20 + listenBlend * 0.16 + speakBlend * smoothEnergy * 0.14)})`;
        ctx.beginPath();
        for (let i = 0; i < segCount; i++) {
          const u = pairs[i * 2];
          const v = pairs[i * 2 + 1];
          ctx.moveTo(projX[u], projY[u]);
          ctx.lineTo(projX[v], projY[v]);
        }
        ctx.stroke();
      };
      if (cyanChords.length > 0) drawChords(cyanChords, false);
      if (amberChords.length > 0) drawChords(amberChords, true);

      // 14 subtle outer spatial synaptic rays
      ctx.lineWidth = 0.8;
      for (const ray of spatialRays) {
        const pulse = Math.pow(Math.max(smoothstep(0.45, 1.0, Math.sin(3.5 - t * 2.6 + ray.phase * 18.85)), 0.001), 1.5);
        const [x0, y0] = projectHead(ray.p0[0], ray.p0[1], ray.p0[2]);
        const [x1, y1] = projectHead(ray.p1[0], ray.p1[1], ray.p1[2]);
        const rg = ctx.createLinearGradient(x0, y0, x1, y1);
        const op = clamp01((0.12 + pulse * 0.36) * (0.7 + thinkBlend * 0.5));
        rg.addColorStop(0, `rgba(255, 198, 92, ${op})`);
        rg.addColorStop(0.6, `rgba(56, 189, 248, ${op * 0.45})`);
        rg.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.strokeStyle = rg;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }

      // =========================================================================
      // LAYER 5: Dissolving & Reforming Cosmic Cloud + Glowing Star-Cross Hubs
      // =========================================================================
      const cloudRatio = qualityTier === 'high' ? 0.78 : qualityTier === 'medium' ? 0.56 : 0.36;
      const cloudLimit = Math.floor(cloudCount * cloudRatio);
      const cycleSpeed = 0.22 + thinkBlend * 0.24 + speakBlend * (0.12 + smoothEnergy * 0.22);

      for (let i = 0; i < cloudLimit; i++) {
        const seed = cloudSeeds[i];
        const diss = cloudDissolve[i] ?? 0;
        const role = cloudRole[i] ?? 0;
        const ctxW = cloudCortex[i] ?? 0;
        const mW = cloudMouth[i] ?? 0;
        const idx3 = i * 3;

        let px = cloudPos[idx3];
        let py = cloudPos[idx3 + 1];
        let pz = cloudPos[idx3 + 2];

        const phase = (seed + t * cycleSpeed) % 1;
        const travel = Math.pow(Math.max(phase, 0.0001), 1.35) * diss * (1 - listenBlend * 0.76);
        const reach = 0.72 + seed * 0.85;
        if (travel > 0.001) {
          px += cloudDrift[idx3] * travel * reach;
          py += cloudDrift[idx3 + 1] * travel * reach;
          pz += cloudDrift[idx3 + 2] * travel * reach;
        }

        if (hasMorphs && mW > 0.02) {
          const sOpen = Math.min(1, smoothJaw * 0.68 + smoothOpen * 0.42);
          px +=
            (cloudOpen[idx3] * sOpen +
              cloudRound[idx3] * smoothRound +
              cloudSpread[idx3] * smoothSpread +
              cloudClose[idx3] * smoothClose) *
            speakBlend;
          py +=
            (cloudOpen[idx3 + 1] * sOpen +
              cloudRound[idx3 + 1] * smoothRound +
              cloudSpread[idx3 + 1] * smoothSpread +
              cloudClose[idx3 + 1] * smoothClose) *
            speakBlend;
          pz +=
            (cloudOpen[idx3 + 2] * sOpen +
              cloudRound[idx3 + 2] * smoothRound +
              cloudSpread[idx3 + 2] * smoothSpread +
              cloudClose[idx3 + 2] * smoothClose) *
            speakBlend;
        }

        if (py < -1.8) continue;
        // Keep central eye/mouth zone clear so C8 anatomical landmarks read sharply
        if (pz > 0.55 && Math.abs(px) < 0.44 && ((py > -0.10 && py < 0.08) || (py > -0.66 && py < -0.46))) {
          continue;
        }
        const [sx, sy, rz] = projectHead(px, py, pz);
        if (rz < -0.78 && diss < 0.35) continue;

        const arcAlpha = 1 - smoothstep(0.68, 1.0, phase) * diss * (1 - listenBlend * 0.7);
        const reformIn = 1 + (smoothstep(0, 0.12, phase) - 1) * diss;
        const tw = 0.52 + 0.48 * Math.sin(t * (1.5 + seed * 2.4) + seed * 24);
        const speakSpark = mW * speakBlend * smoothEnergy * 0.72;
        const alpha = clamp01((0.28 + (tw * 0.50 + speakSpark) * 0.40) * arcAlpha * reformIn * smoothstep(-1.82, -1.25, py));
        if (alpha < 0.05) continue;

        const isHub = role > 0.86;
        const sizePx = (isHub ? 9.5 : 3.8 + ctxW * 1.8) * (0.85 + tw * 0.26);

        let stamp = stamps.cyan;
        if (errorBlend > 0.5) {
          stamp = stamps.coral;
        } else if (role > 0.86) {
          stamp = isHub && listenBlend < 0.5 ? stamps.hubAmber : stamps.amber;
        } else if (role > 0.72) {
          stamp = role > 0.80 ? stamps.rose : stamps.violet;
        } else if (isHub) {
          stamp = stamps.hubCyan;
        } else if (role < 0.35) {
          stamp = stamps.blue;
        }

        ctx.globalAlpha = alpha;
        ctx.drawImage(stamp, sx - sizePx * 0.5, sy - sizePx * 0.5, sizePx, sizePx);
      }

      // =========================================================================
      // LAYER 6 (C8): Coherent Anatomical Digital Face — Dark Core Occlusion,
      //               Stylized Neural Eyes w/ Real Eyelid Blinking, Sculpted Nose,
      //               Expressive Lips, Dark Mouth Cavity, Teeth Whisper & Jawline
      //               (Uses identical `abir-p4-facial-rig-c8-cc0.json` as WebGL 2!)
      // =========================================================================
      if (facialRig) {
        const sp = facialRig.splines;
        ctx.globalCompositeOperation = 'source-over';

        // 6A. Soft dark-glass facial core veil tucked cleanly inside the head silhouette at all yaw angles
        const [fCx, fCy] = projectHead(0, -0.22, 0.22);
        const yawShrink = Math.min(0.14, Math.abs(curYaw) * 0.14);
        const faceRx = auraPxScale * (0.45 - yawShrink);
        const faceRy = auraPxScale * 0.64;
        const coreGrad = ctx.createRadialGradient(fCx, fCy, faceRx * 0.12, fCx, fCy, faceRy);
        coreGrad.addColorStop(0.0, 'rgba(6, 18, 42, 0.62)');
        coreGrad.addColorStop(0.60, 'rgba(5, 14, 34, 0.28)');
        coreGrad.addColorStop(1.0, 'rgba(3, 5, 12, 0.0)');
        ctx.globalAlpha = 1;
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.ellipse(fCx, fCy, faceRx, faceRy, 0, 0, Math.PI * 2);
        ctx.fill();

        const strokeSpline = (
          spline: FacialRigSpline,
          color: string,
          lineWidth: number,
          alpha = 1.0,
          glowPass = false,
        ) => {
          const n = evaluateSplineInto(spline, liveRigWeights, splineTmp);
          ctx.beginPath();
          for (let i = 0; i < n; i++) {
            const [sx, sy] = projectHead(splineTmp[i * 3], splineTmp[i * 3 + 1], splineTmp[i * 3 + 2]);
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          if (glowPass) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = alpha * 0.28;
            ctx.strokeStyle = color;
            ctx.lineWidth = lineWidth * 2.5;
            ctx.stroke();
            ctx.restore();
          }
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = color;
          ctx.lineWidth = lineWidth;
          ctx.stroke();
        };

        // 6B. Stylized Holographic Neural Eyes clipped precisely to live blinking eyelids!
        const drawHoloEye = (
          eyeSpec: { center: [number, number, number]; irisZ: number; irisRadius: number; pupilRadius: number },
          upperLid: FacialRigSpline,
          lowerLid: FacialRigSpline,
        ) => {
          const nU = evaluateSplineInto(upperLid, liveRigWeights, lidUpperTmp);
          const nL = evaluateSplineInto(lowerLid, liveRigWeights, lidLowerTmp);
          const [ecX, ecY, ecZ, ecPersp] = projectHead(
            eyeSpec.center[0] + gazeX,
            eyeSpec.center[1] + gazeY + 0.005,
            eyeSpec.irisZ + 0.004,
          );
          if (ecZ < -0.15) return;

          ctx.save();
          ctx.beginPath();
          let minEy = Infinity;
          let maxEy = -Infinity;
          for (let i = 0; i < nU; i++) {
            // Subtle calm relaxed upper-lid drape gently kissing top ~20% of iris (matches WebGL 2 shader!)
            const frac = nU > 1 ? i / (nU - 1) : 0.5;
            const drape = Math.sin(frac * Math.PI) * 0.011 * (1 - liveRigWeights.blink);
            const [sx, sy] = projectHead(
              lidUpperTmp[i * 3],
              lidUpperTmp[i * 3 + 1] - drape,
              lidUpperTmp[i * 3 + 2],
            );
            if (sy < minEy) minEy = sy;
            if (sy > maxEy) maxEy = sy;
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          for (let i = nL - 1; i >= 0; i--) {
            const [sx, sy] = projectHead(lidLowerTmp[i * 3], lidLowerTmp[i * 3 + 1], lidLowerTmp[i * 3 + 2]);
            if (sy > maxEy) maxEy = sy;
            ctx.lineTo(sx, sy);
          }
          ctx.closePath();

          // Soft deep midnight-indigo recessed orbital sclera + clip iris strictly inside articulating eyelid!
          ctx.globalAlpha = 0.78;
          ctx.fillStyle = '#051026';
          ctx.fill();
          ctx.clip();

          const irisPx = Math.max(4.5, eyeSpec.irisRadius * curScale * ecPersp * 1.18);
          const pupilPx = Math.max(2, eyeSpec.pupilRadius * curScale * ecPersp * 1.02);

          // Refined translucent sapphire-to-cyan iris body
          const irisGrad = ctx.createRadialGradient(ecX, ecY, pupilPx * 0.85, ecX, ecY, irisPx);
          if (errorBlend > 0.4) {
            irisGrad.addColorStop(0, 'rgba(244, 114, 146, 0.70)');
            irisGrad.addColorStop(0.75, 'rgba(170, 58, 82, 0.52)');
            irisGrad.addColorStop(1, 'rgba(72, 22, 38, 0.16)');
          } else if (thinkBlend > 0.4) {
            irisGrad.addColorStop(0, 'rgba(165, 224, 255, 0.78)');
            irisGrad.addColorStop(0.65, 'rgba(116, 92, 240, 0.58)');
            irisGrad.addColorStop(1, 'rgba(14, 150, 225, 0.22)');
          } else {
            irisGrad.addColorStop(0, 'rgba(150, 238, 255, 0.78)');
            irisGrad.addColorStop(0.55, 'rgba(18, 195, 248, 0.56)');
            irisGrad.addColorStop(0.9, 'rgba(12, 112, 224, 0.72)');
            irisGrad.addColorStop(1, 'rgba(5, 42, 110, 0.22)');
          }
          ctx.globalAlpha = 0.94;
          ctx.fillStyle = irisGrad;
          ctx.beginPath();
          ctx.arc(ecX, ecY, irisPx, 0, Math.PI * 2);
          ctx.fill();

          // 16 delicate radial neural iris filaments
          ctx.strokeStyle = errorBlend > 0.4 ? 'rgba(253, 164, 175, 0.38)' : 'rgba(148, 238, 255, 0.36)';
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * Math.PI * 2;
            ctx.moveTo(ecX + Math.cos(a) * pupilPx * 1.15, ecY + Math.sin(a) * pupilPx * 1.15);
            ctx.lineTo(ecX + Math.cos(a) * irisPx * 0.94, ecY + Math.sin(a) * irisPx * 0.94);
          }
          ctx.stroke();

          // Soft limbal iris contour ring
          ctx.strokeStyle = errorBlend > 0.4 ? 'rgba(253, 164, 175, 0.65)' : 'rgba(98, 224, 255, 0.62)';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.arc(ecX, ecY, irisPx * 0.95, 0, Math.PI * 2);
          ctx.stroke();

          // Crisp deep-obsidian central pupil
          ctx.fillStyle = '#02050d';
          ctx.beginPath();
          ctx.arc(ecX, ecY, pupilPx, 0, Math.PI * 2);
          ctx.fill();

          // Dual pinpoint corneal catchlights (upper-left primary + subtle lower-right reflection)
          ctx.fillStyle = 'rgba(218, 250, 255, 0.84)';
          ctx.beginPath();
          ctx.arc(ecX - irisPx * 0.27, ecY - irisPx * 0.26, Math.max(1.1, irisPx * 0.13), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(180, 240, 255, 0.36)';
          ctx.beginPath();
          ctx.arc(ecX + irisPx * 0.24, ecY + irisPx * 0.22, Math.max(0.7, irisPx * 0.07), 0, Math.PI * 2);
          ctx.fill();

          // Soft upper-eyelid shadow casting realistic orbital depth
          if (maxEy > minEy) {
            const lidSh = ctx.createLinearGradient(ecX, minEy, ecX, minEy + (maxEy - minEy) * 0.45);
            lidSh.addColorStop(0, 'rgba(2, 6, 16, 0.62)');
            lidSh.addColorStop(1, 'rgba(2, 6, 16, 0.0)');
            ctx.fillStyle = lidSh;
            ctx.fillRect(ecX - irisPx * 2.2, minEy - 2, irisPx * 4.4, (maxEy - minEy) * 0.55);
          }

          ctx.restore();
        };

        drawHoloEye(facialRig.meta.eyes.left, sp.leftUpperLid, sp.leftLowerLid);
        drawHoloEye(facialRig.meta.eyes.right, sp.rightUpperLid, sp.rightLowerLid);

        // Eyelids, Creases & Brows (harmonized luminous cyan-sapphire — zero chalk outline look!)
        const eyeRimCol = errorBlend > 0.4 ? '#fda4af' : '#6be9ff';
        const eyeSubCol = errorBlend > 0.4 ? '#d66e82' : '#2cb8f2';
        strokeSpline(sp.leftUpperLid, eyeRimCol, 1.25, 0.78, true);
        strokeSpline(sp.leftLowerLid, eyeSubCol, 0.85, 0.44, false);
        strokeSpline(sp.leftCrease, '#1b8fd6', 0.65, 0.22, false);
        strokeSpline(sp.leftBrow, '#4cc6ff', 1.05, 0.48, false);
        strokeSpline(sp.rightUpperLid, eyeRimCol, 1.25, 0.78, true);
        strokeSpline(sp.rightLowerLid, eyeSubCol, 0.85, 0.44, false);
        strokeSpline(sp.rightCrease, '#1b8fd6', 0.65, 0.22, false);
        strokeSpline(sp.rightBrow, '#4cc6ff', 1.05, 0.48, false);

        // 6C. Sculpted Anatomical Nose (Soft Luminous Bridge, Sidewalls, Tip Arc, Nostrils, Philtrum)
        strokeSpline(sp.noseBridge, '#64e2ff', 0.95, 0.46, false);
        strokeSpline(sp.leftNoseWall, '#28adef', 0.75, 0.36, false);
        strokeSpline(sp.rightNoseWall, '#28adef', 0.75, 0.36, false);
        strokeSpline(sp.noseTipArc, '#6eeaff', 1.05, 0.62, true);
        strokeSpline(sp.leftNostril, '#1a85c4', 0.85, 0.46, false);
        strokeSpline(sp.rightNostril, '#1a85c4', 0.85, 0.46, false);
        strokeSpline(sp.leftPhiltrum, '#2498dd', 0.65, 0.22, false);
        strokeSpline(sp.rightPhiltrum, '#2498dd', 0.65, 0.22, false);

        // 6D. Expressive Mouth: Dark Recessed Cavity + Curved Soft Upper Dental Whisper + Sculpted Lips
        const nUIn = evaluateSplineInto(sp.upperLipInner, liveRigWeights, upperInTmp);
        const nLIn = evaluateSplineInto(sp.lowerLipInner, liveRigWeights, lowerInTmp);
        const nUOut = evaluateSplineInto(sp.upperLipOuter, liveRigWeights, upperOutTmp);
        const nLOut = evaluateSplineInto(sp.lowerLipOuter, liveRigWeights, lowerOutTmp);

        const archLift = (liveRigWeights.jaw * 0.7 + liveRigWeights.aa * 0.4 + liveRigWeights.ee * 0.35) * 0.011;
        if (archLift > 0.0005) {
          for (let i = 0; i < nUIn; i++) {
            const frac = nUIn > 1 ? i / (nUIn - 1) : 0.5;
            upperInTmp[i * 3 + 1] += Math.sin(frac * Math.PI) * archLift;
          }
        }

        const midI = Math.floor(nUIn / 2) * 3;
        const liveGap = Math.max(0, upperInTmp[midI + 1] - lowerInTmp[midI + 1]);

        if (liveGap > 0.011) {
          ctx.save();
          ctx.beginPath();
          for (let i = 0; i < nUIn; i++) {
            const [sx, sy] = projectHead(upperInTmp[i * 3], upperInTmp[i * 3 + 1], upperInTmp[i * 3 + 2] - 0.01);
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          for (let i = nLIn - 1; i >= 0; i--) {
            const [sx, sy] = projectHead(lowerInTmp[i * 3], lowerInTmp[i * 3 + 1], lowerInTmp[i * 3 + 2] - 0.01);
            ctx.lineTo(sx, sy);
          }
          ctx.closePath();

          ctx.globalAlpha = Math.min(0.96, liveGap * 15);
          ctx.fillStyle = '#02050d';
          ctx.fill();

          // Clipped softly curved frosted upper dental arc whisper inside live open mouth
          const teethOp =
            errorBlend > 0.25 || liveGap <= 0.024
              ? 0
              : Math.min(0.22, (liveGap - 0.024) * 4.4 * Math.max(0.35, smoothTeeth));
          if (teethOp > 0.015) {
            ctx.clip();
            const tArch = facialRig.meta.upperTeethArch;
            const [tcX, tcY] = projectHead(0, tArch.y - 0.024, tArch.z + 0.048);
            const [txR] = projectHead(tArch.halfWidth, tArch.y - 0.024, tArch.z + 0.048);
            const rx = Math.max(6, Math.abs(txR - tcX));
            const ry = Math.max(2.5, rx * 0.26);
            const tg = ctx.createRadialGradient(tcX, tcY, rx * 0.1, tcX, tcY, rx);
            tg.addColorStop(0, `rgba(196, 244, 255, ${teethOp})`);
            tg.addColorStop(0.75, `rgba(115, 218, 250, ${teethOp * 0.65})`);
            tg.addColorStop(1, 'rgba(115, 218, 250, 0)');
            ctx.globalAlpha = 1;
            ctx.fillStyle = tg;
            ctx.beginPath();
            ctx.ellipse(tcX, tcY, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Sculpted translucent upper (sapphire-violet) & lower (luminous cyan-blue) lip volume bands
        const fillLipBand = (
          bufA: Float32Array,
          nA: number,
          bufB: Float32Array,
          nB: number,
          fillCol: string,
          alpha: number,
        ) => {
          ctx.beginPath();
          for (let i = 0; i < nA; i++) {
            const [sx, sy] = projectHead(bufA[i * 3], bufA[i * 3 + 1], bufA[i * 3 + 2]);
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          for (let i = nB - 1; i >= 0; i--) {
            const [sx, sy] = projectHead(bufB[i * 3], bufB[i * 3 + 1], bufB[i * 3 + 2]);
            ctx.lineTo(sx, sy);
          }
          ctx.closePath();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = fillCol;
          ctx.fill();
        };
        fillLipBand(
          upperOutTmp,
          nUOut,
          upperInTmp,
          nUIn,
          errorBlend > 0.4 ? '#4c1d32' : '#192c68',
          0.32,
        );
        fillLipBand(
          lowerInTmp,
          nLIn,
          lowerOutTmp,
          nLOut,
          errorBlend > 0.4 ? '#61253d' : speakBlend > 0.2 ? '#226ca8' : '#1a5a94',
          0.30,
        );

        // Silky cyan-ice lip contours harmonized with wireframe
        const lipOuterCol = errorBlend > 0.4 ? '#fda4af' : speakBlend > 0.2 ? '#92f0ff' : '#78ebff';
        const lipInnerCol = errorBlend > 0.4 ? '#d66e82' : '#38c4f2';
        strokeSpline(sp.upperLipOuter, lipOuterCol, 1.15, 0.74, true);
        strokeSpline(sp.upperLipInner, lipInnerCol, 0.85, 0.52, false);
        strokeSpline(sp.lowerLipInner, lipInnerCol, 0.85, 0.52, false);
        strokeSpline(sp.lowerLipOuter, lipOuterCol, 1.1, 0.70, true);

        // 6E. Subtle Cheekbones, Coherent Jawline & Chin Contour (deforms with jawOpen!)
        strokeSpline(sp.leftCheek, '#208dd6', 0.70, 0.22, false);
        strokeSpline(sp.rightCheek, '#208dd6', 0.70, 0.22, false);
        strokeSpline(sp.jawline, '#2db2ec', 0.95, 0.38, false);
        strokeSpline(sp.chinArc, '#4ccdff', 0.85, 0.38, false);
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [data, speechMorphs, facialRig]);

  return (
    <canvas
      ref={canvasRef}
      data-renderer="canvas2d-fallback"
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  );
}

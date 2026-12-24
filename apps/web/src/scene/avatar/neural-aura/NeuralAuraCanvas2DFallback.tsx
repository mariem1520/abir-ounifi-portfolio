import { useEffect, useRef } from 'react';
import { useExperienceStore } from '../../../store/useExperienceStore';
import { neuralAuraAnimator } from './neuralAuraAnimator';
import { useNeuralAuraData, useNeuralAuraSpeechMorphs } from './useNeuralAuraData';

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

    // Loop timing state (all orientation, framing, visemes & blinking driven by unified neuralAuraAnimator!)
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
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
    const eyeLeft = data?.meta.eyeLeft ?? [-0.21, 0.09, 0.62];
    const eyeRight = data?.meta.eyeRight ?? [0.21, 0.09, 0.62];

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (!tabVisible) return;

      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.05);
      lastTime = now;
      elapsed += dt;

      const { assistantState, pointer, reducedMotion, qualityTier, mobilePanelOpen } =
        useExperienceStore.getState();
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);

      // Exact Three.js PerspectiveCamera(38, w/h) viewport dimensions at z=0
      const viewportH = 2 * CAM_Z * FOV_TAN;
      const viewportW = viewportH * (w / h);
      const focalPx = h / (2 * FOV_TAN);

      // Single coordinated presenter animation step (100% identical math to WebGL 2!)
      const f = neuralAuraAnimator.step({
        dt,
        elapsed,
        width: w,
        height: h,
        viewportWidth: viewportW,
        viewportHeight: viewportH,
        assistantState,
        pointerX: pointer.x,
        pointerY: pointer.y,
        reducedMotion,
        mobilePanelOpen,
      });

      const isDesktop = f.isSplitLayout;
      const t = f.timeVal;
      const listenBlend = f.listen;
      const thinkBlend = f.think;
      const speakBlend = f.speak;
      const activeSpeak = f.activeSpeak;
      const errorBlend = f.error;
      const frontBlend = f.frontBlend;
      const smoothOpen = f.visemeOpen;
      const smoothRound = f.visemeRound;
      const smoothSpread = f.visemeSpread;
      const smoothClose = f.visemeClose;
      const smoothEnergy = f.visualEnergy;
      const filamentEnergy = f.filamentEnergy;
      const blinkAmount = f.blinkAmount;
      const blinkScale = f.blinkScale;
      const curRootX = f.rootX;
      const curRootY = f.rootY;
      const curScale = f.scale;
      const curYaw = f.yaw;
      const curPitch = f.pitch;
      const curRoll = f.roll;

      // Expose identical coordinated motion & articulation telemetry for automated QA
      (window as unknown as Record<string, unknown>).__p4Motion = {
        state: assistantState,
        yaw: Number(curYaw.toFixed(3)),
        yawDeg: Number(((curYaw * 180) / Math.PI).toFixed(2)),
        pitch: Number(curPitch.toFixed(3)),
        roll: Number(curRoll.toFixed(3)),
        restYaw: Number(f.restYaw.toFixed(3)),
        frontYaw: Number(f.frontYaw.toFixed(3)),
        presenterYaw: Number(f.presenterYaw.toFixed(3)),
        frontBlend: Number(frontBlend.toFixed(3)),
        speakFocus: Number(f.speakFocus.toFixed(3)),
        rootX: Number(curRootX.toFixed(3)),
        rootY: Number(curRootY.toFixed(3)),
        scale: Number(curScale.toFixed(3)),
        phraseEnergy: Number(f.phraseEnergy.toFixed(3)),
        viseme: f.viseme,
        mouthSyncMode: f.mouthSyncMode,
        visemeOpen: Number(smoothOpen.toFixed(3)),
        visemeRound: Number(smoothRound.toFixed(3)),
        visemeSpread: Number(smoothSpread.toFixed(3)),
        jawOpen: Number(f.jawOpen.toFixed(3)),
        blink: Number(blinkAmount.toFixed(3)),
        eyeGazeX: Number(f.eyeGazeX.toFixed(4)),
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
      // LAYER 2: Restrained Rear-Plane Ambient Halo + Cognitive Cortex Glow
      //          (Matches NeuralAuraStateField: strictly behind cranium, zero crossing loops!)
      // =========================================================================
      const ringRadii = [1.22, 1.44, 1.66];
      const auraPxScale = (curScale * focalPx) / CAM_Z;
      const ringSegs = 56;

      for (let idx = 0; idx < 3; idx++) {
        const idleBase = idx === 0 ? 0.032 : 0.012;
        const activeBoost =
          listenBlend * (0.16 - idx * 0.04) +
          thinkBlend * (0.13 - idx * 0.03) +
          activeSpeak * (0.085 - idx * 0.025) +
          errorBlend * (0.14 - idx * 0.03);
        const op = Math.min(0.22, idleBase + activeBoost);
        if (op < 0.018) continue;

        const rxA = reducedMotion ? 0 : Math.sin(t * 0.24 + idx) * 0.05;
        const ryA = reducedMotion ? 0 : Math.cos(t * 0.20 + idx * 1.3) * 0.06;
        const crX = Math.cos(rxA);
        const srX = Math.sin(rxA);
        const crY = Math.cos(ryA);
        const srY = Math.sin(ryA);
        const pull = listenBlend * (0.14 + filamentEnergy * 0.08 + 0.04 * Math.sin(t * 2.6 - idx * 1.1));
        const speakDisp = activeSpeak * (0.014 + filamentEnergy * 0.024) * (1 - idx * 0.18);
        const baseR = ringRadii[idx];
        const rearZ = -0.68 - idx * 0.14;

        ctx.globalAlpha = op;
        ctx.lineWidth = idx === 0 ? 0.95 : 0.75;
        ctx.strokeStyle =
          errorBlend > 0.5
            ? 'rgba(250, 112, 118, 0.72)'
            : thinkBlend > 0.45 && idx === 1
              ? 'rgba(255, 184, 61, 0.62)'
              : activeSpeak > 0.35 && idx === 0
                ? 'rgba(130, 224, 255, 0.65)'
                : 'rgba(34, 198, 255, 0.58)';
        ctx.beginPath();
        for (let k = 0; k <= ringSegs; k++) {
          const a = (k / ringSegs) * Math.PI * 2;
          const wave =
            Math.sin(a * 5 + t * 4.2 + idx * 1.4) * 0.55 +
            Math.cos(a * 8 - t * 5.6) * 0.30 +
            Math.sin(a * 3 + t * 2.8) * 0.15;
          const rMod = (1 - pull) * (1 + wave * speakDisp) * (1 + Math.sin(a * 6 + t * 2.4 + idx * 1.8) * thinkBlend * 0.018);
          const px0 = Math.cos(a) * baseR * rMod;
          const py0 = Math.sin(a) * baseR * 1.04 * rMod;
          const pz0 = rearZ;

          const ry1 = py0 * crX - pz0 * srX;
          const rz1 = py0 * srX + pz0 * crX;
          const rx2 = px0 * crY + rz1 * srY;
          const rz2 = -px0 * srY + rz1 * crY;

          const [sx, sy] = projectRoot(rx2, ry1 - 0.14, rz2);
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }

      // Cognitive Cortex Halo tucked inside upper cranium (radiant golden-amber in THINKING!)
      const [cGx, cGy] = projectRoot(0.06, 0.28, -0.25);
      const cPulse = reducedMotion ? 1 : 0.92 + 0.08 * Math.sin(t * (1.6 + thinkBlend * 3.0));
      const cOp = Math.max(0.04, (0.14 + thinkBlend * 0.26 + activeSpeak * 0.04 - listenBlend * 0.06) * cPulse);
      const cSz = (0.72 + thinkBlend * 0.28) * auraPxScale * cPulse;
      ctx.globalAlpha = clamp01(cOp);
      ctx.drawImage(errorBlend > 0.5 ? stamps.bokehCoral : stamps.cortexGlow, cGx - cSz * 0.5, cGy - cSz * 0.5, cSz, cSz);

      if (vCount === 0) return;

      // =========================================================================
      // LAYER 3: 44 Calm Organic Posterior Neural Filaments (Exact P4_STREAM_VERT!)
      // =========================================================================
      const streamSpeed = 0.86 + thinkBlend * 0.65 + activeSpeak * (0.34 + filamentEnergy * 0.55);
      const streamAmp = 0.072 + activeSpeak * (0.016 + filamentEnergy * 0.036);
      const photonSpeed = 2.0 + thinkBlend * 2.6 + activeSpeak * (1.1 + filamentEnergy * 1.8);
      const streamFrontCalm = 1 - frontBlend * 0.17;

      for (let st = 0; st < strands.length; st++) {
        const strand = strands[st];
        const isAmber = strand.isAmber && listenBlend < 0.55;
        const sf = strand.strandF;
        const pts = strand.pts;

        // First sample head-transformed points along this bezier curve
        const sxArr: number[] = [];
        const syArr: number[] = [];
        for (let k = 0; k <= segsPerStrand; k++) {
          const along = k / segsPerStrand;
          const tail = Math.pow(Math.max(along, 0.0001), 1.65);
          const swayY =
            (Math.sin(t * streamSpeed - along * 4.8 + sf * 6.2831) * 0.74 +
              Math.sin(t * streamSpeed * 1.55 - along * 8.6 + sf * 13.4) * 0.26) *
            streamAmp *
            tail;
          const swayZ =
            (Math.cos(t * streamSpeed * 0.72 - along * 4.2 + sf * 8.4) * 0.76 +
              Math.cos(t * streamSpeed * 1.25 - along * 7.6 + sf * 4.9) * 0.24) *
            (0.055 + activeSpeak * filamentEnergy * 0.022) *
            tail;

          const base = pts[k];
          const px = base[0] + swayZ * 0.58;
          const py = base[1] + swayY;
          const pz = Math.min(base[2] + listenBlend * (0.16 + filamentEnergy * 0.10) * tail, -0.18);
          const [sx, sy] = projectHead(px, py, pz);
          sxArr.push(sx);
          syArr.push(sy);
        }

        const pulse = Math.pow(
          Math.max(smoothstep(0.42, 1.0, Math.sin(4.5 - t * photonSpeed + sf * 16.0)), 0.0001),
          1.4,
        );
        const alphaBase =
          (0.42 + pulse * 0.48) *
          (1 + thinkBlend * 0.18 + activeSpeak * (0.05 + filamentEnergy * 0.16)) *
          streamFrontCalm;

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
      const thinkTime = t * (1.7 + thinkBlend * 3.8 + activeSpeak * smoothEnergy * 1.4);
      const vocalTime = t * (3.2 + smoothEnergy * 4.4);
      const hasMorphs = activeSpeak > 0.004;

      for (let i = 0; i < vCount; i++) {
        const restX = positions[i * 3];
        const restY = positions[i * 3 + 1];
        const restZ = positions[i * 3 + 2];
        let px = restX;
        let py = restY;
        let pz = restZ;

        // Matching natural upper-eyelid blink dip on existing wireframe vertices
        if (blinkAmount > 0.01 && restZ > 0.56 && restY > -0.022 && restY < 0.075) {
          const dEyeL = Math.hypot((restX + 0.2745) / 0.155, (restY + 0.0164) / 0.088);
          const dEyeR = Math.hypot((restX - 0.2720) / 0.155, (restY + 0.0168) / 0.088);
          const eyeDist = Math.min(dEyeL, dEyeR);
          if (eyeDist < 0.95) {
            const eyeUpper =
              smoothstep(0.95, 0.30, eyeDist) *
              smoothstep(-0.022, 0.055, restY) *
              smoothstep(0.56, 0.67, restZ);
            py -= eyeUpper * blinkAmount * 0.036;
          }
        }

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
          const dx =
            surfOpen[idx3] * smoothOpen +
            surfRound[idx3] * smoothRound +
            surfSpread[idx3] * smoothSpread +
            surfClose[idx3] * smoothClose;
          let dy =
            surfOpen[idx3 + 1] * smoothOpen +
            surfRound[idx3 + 1] * smoothRound +
            surfSpread[idx3 + 1] * smoothSpread +
            surfClose[idx3 + 1] * smoothClose;
          if (dy > 0) dy *= 0.54;
          const dz =
            surfOpen[idx3 + 2] * smoothOpen +
            surfRound[idx3 + 2] * smoothRound +
            surfSpread[idx3 + 2] * smoothSpread +
            surfClose[idx3 + 2] * smoothClose;
          px += dx * activeSpeak;
          py += dy * activeSpeak;
          pz += dz * activeSpeak;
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

      // Steady single-agent luminance (no whole-head brightness surge when SPEAKING starts!)
      const stateBoost = 1 + listenBlend * 0.12 + thinkBlend * 0.14 + activeSpeak * 0.04;
      const rearStackKeep = 1 - frontBlend * 0.62;
      ctx.globalAlpha = 1;

      if (errorBlend > 0.5) {
        drawEdgePass(`rgba(220, 68, 86, ${clamp01(0.22 * stateBoost * rearStackKeep)})`, 0.75, (_a, _b, lf) => lf <= 0.45);
        drawEdgePass(`rgba(251, 113, 133, ${clamp01(0.48 * stateBoost)})`, 0.95, (_a, _b, lf) => lf > 0.45);
      } else {
        // Pass 1: Rear Cranium, Ears & Collarbone Dissolving Sapphire-Violet Web (fades smoothly behind frontal face!)
        drawEdgePass(
          `rgba(56, 76, 224, ${clamp01(0.18 * stateBoost * rearStackKeep)})`,
          0.75,
          (_a, _b, lf, diss) => lf < 0.46 || diss > 0.55,
        );
        // Pass 2: Mid-Head Electric Sapphire-Blue Lattice (temples, cheeks, ears)
        drawEdgePass(
          `rgba(16, 138, 248, ${clamp01(0.28 * stateBoost * (1 - frontBlend * 0.18))})`,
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
        // Subtle clarity accent strictly on existing eye-orbit & nasal-bridge edges (zero added geometry!)
        drawEdgePass(
          `rgba(182, 244, 255, ${clamp01(0.16 * stateBoost * (1 - blinkAmount * 0.42))})`,
          0.9,
          (a, b) => {
            const mx = (positions[a * 3] + positions[b * 3]) * 0.5;
            const my = (positions[a * 3 + 1] + positions[b * 3 + 1]) * 0.5;
            const mz = (positions[a * 3 + 2] + positions[b * 3 + 2]) * 0.5;
            const isEye =
              mz > 0.57 &&
              Math.min(
                Math.hypot((mx + 0.2745) / 0.155, (my + 0.0164) / 0.088),
                Math.hypot((mx - 0.2720) / 0.155, (my + 0.0168) / 0.088),
              ) < 0.92;
            const isNose = mz > 0.74 && Math.abs(mx) < 0.125 && my >= -0.42 && my <= 0.03;
            return isEye || isNose;
          },
        );
        if (activeSpeak > 0.08) {
          drawEdgePass(
            `rgba(246, 124, 186, ${clamp01(activeSpeak * (0.14 + smoothEnergy * 0.20))})`,
            1.0,
            (a, b, lf) => lf > 0.65 && ((mouthWeight[a] ?? 0) + (mouthWeight[b] ?? 0)) * 0.5 > 0.45,
          );
        }
      }

      // =========================================================================
      // LAYER 4B: Delicate Neural Lip-Contour Filigree (soft at rest, balanced during SPEAKING!)
      // =========================================================================
      if (lipEdges.length > 0) {
        const artic = clamp01(smoothOpen + smoothRound + smoothSpread + smoothClose * 0.5);
        const lipAlpha = clamp01(0.11 + activeSpeak * (0.06 + smoothEnergy * 0.12 + artic * 0.14));
        ctx.strokeStyle =
          errorBlend > 0.5
            ? `rgba(250, 112, 118, ${clamp01(0.22)})`
            : `rgba(164, 242, 255, ${lipAlpha})`;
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
      const chordFrontCalm = 1 - frontBlend * 0.36;
      const drawChords = (pairs: number[], isAmber: boolean) => {
        const segCount = Math.floor(pairs.length / 2);
        ctx.lineWidth = isAmber ? 0.95 : 0.85;
        ctx.strokeStyle =
          errorBlend > 0.5
            ? 'rgba(250, 112, 118, 0.22)'
            : isAmber
              ? `rgba(255, 188, 72, ${clamp01((0.22 + thinkBlend * 0.24 + activeSpeak * smoothEnergy * 0.08) * chordFrontCalm)})`
              : `rgba(20, 214, 255, ${clamp01((0.18 + listenBlend * 0.14 + activeSpeak * smoothEnergy * 0.08) * chordFrontCalm)})`;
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
      const cloudRatio = qualityTier === 'high' ? 1.0 : qualityTier === 'medium' ? 0.72 : 0.45;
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
          const dx =
            cloudOpen[idx3] * smoothOpen +
            cloudRound[idx3] * smoothRound +
            cloudSpread[idx3] * smoothSpread +
            cloudClose[idx3] * smoothClose;
          let dy =
            cloudOpen[idx3 + 1] * smoothOpen +
            cloudRound[idx3 + 1] * smoothRound +
            cloudSpread[idx3 + 1] * smoothSpread +
            cloudClose[idx3 + 1] * smoothClose;
          if (dy > 0) dy *= 0.54;
          const dz =
            cloudOpen[idx3 + 2] * smoothOpen +
            cloudRound[idx3 + 2] * smoothRound +
            cloudSpread[idx3 + 2] * smoothSpread +
            cloudClose[idx3 + 2] * smoothClose;
          px += dx * activeSpeak;
          py += dy * activeSpeak;
          pz += dz * activeSpeak;
        }

        if (py < -1.8) continue;
        const [sx, sy, rz] = projectHead(px, py, pz);
        if (rz < -0.78 && diss < 0.35) continue;

        const arcAlpha = 1 - smoothstep(0.68, 1.0, phase) * diss * (1 - listenBlend * 0.7);
        const reformIn = 1 + (smoothstep(0, 0.12, phase) - 1) * diss;
        const tw = 0.52 + 0.48 * Math.sin(t * (1.5 + seed * 2.4) + seed * 24);
        const speakSpark = mW * speakBlend * smoothEnergy * 0.85;
        const alpha = clamp01((0.32 + (tw * 0.55 + speakSpark) * 0.44) * arcAlpha * reformIn * smoothstep(-1.82, -1.25, py));
        if (alpha < 0.05) continue;

        const isHub = role > 0.86;
        const sizePx = (isHub ? 10.5 : 4.2 + ctxW * 1.9) * (0.85 + tw * 0.28);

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
      // LAYER 6: Delicate Ocular Starlight Whisper with Natural Irregular Blink
      // =========================================================================
      const eyeOp = clamp01(
        (0.66 + listenBlend * 0.20 + thinkBlend * 0.18 + activeSpeak * smoothEnergy * 0.12) *
          (1 - blinkAmount * 0.55),
      );
      const eyeStamp = errorBlend > 0.5 ? stamps.coral : thinkBlend > 0.5 ? stamps.hubAmber : stamps.hubCyan;

      for (const eye of [eyeLeft, eyeRight]) {
        const [ex, ey, ez] = projectHead(eye[0] + f.eyeGazeX, eye[1] + f.eyeGazeY, eye[2] + 0.01);
        if (ez < -0.1) continue;
        const ew = Math.max(7, auraPxScale * 0.048);
        const eh = ew * blinkScale;
        ctx.globalAlpha = eyeOp * 0.85;
        ctx.drawImage(eyeStamp, ex - ew * 0.5, ey - eh * 0.5, ew, eh);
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
  }, [data, speechMorphs]);

  return (
    <canvas
      ref={canvasRef}
      data-renderer="canvas2d-fallback"
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  );
}

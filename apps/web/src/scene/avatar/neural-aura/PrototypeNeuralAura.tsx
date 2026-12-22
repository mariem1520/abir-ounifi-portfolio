import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore } from '../../../store/useExperienceStore';
import {
  useNeuralAuraLineArt,
  type FacialRigSpline,
  type NeuralAuraLineArtData,
} from './useNeuralAuraData';
import { evaluateSpeechArticulationTargets, speechSyncChannel } from './speechArticulation';
import {
  buildLiveFacialWeights,
  computePresenterPoseTargets,
  evaluateSplineInto,
  stepNaturalBlink,
  type BlinkControllerState,
} from './facialRigEval';
import { NeuralAuraStateField } from './NeuralAuraStateField';
import {
  LINEART_IRIS_FRAG,
  LINEART_IRIS_VERT,
  LINEART_NODE_FRAG,
  LINEART_NODE_VERT,
  LINEART_RIBBON_FRAG,
  LINEART_RIBBON_VERT,
} from './lineArtShaders';

interface CurveSlot {
  kind: 'spline' | 'static' | 'filament';
  spline?: FacialRigSpline;
  basePts: [number, number, number][];
  startPt: number;
  count: number;
  seed: number;
  isUpperLipInner?: boolean;
  isDynamic: boolean;
}

interface CurveStyle {
  halfWidth: number;
  opacity: number;
  coreRatio: number;
  midBoost: number;
  haloBoost: number;
  minEnd: number;
  pulseSpeed: number;
  pulseSeed: number;
  /** 0 = contour, 1 = hero structure/eye/nose/rim, 2 = lips, 3 = neural filament */
  role: number;
}

function buildLineArtScene(data: NeuralAuraLineArtData) {
  const slots: CurveSlot[] = [];
  const styles: CurveStyle[] = [];

  const registerCurve = (
    slot: Omit<CurveSlot, 'startPt' | 'count'>,
    style: CurveStyle,
    runningOffset: { pt: number },
  ) => {
    const count = slot.basePts.length;
    if (count < 2) return;
    slots.push({ ...slot, startPt: runningOffset.pt, count });
    styles.push(style);
    runningOffset.pt += count;
  };

  const offset = { pt: 0 };

  // 1. 18 Delicate Flowing Neural Filaments (with subtle traveling photon impulses!)
  data.filaments.forEach((fl) => {
    registerCurve(
      {
        kind: 'filament',
        basePts: fl.points,
        seed: fl.seed,
        isDynamic: true,
      },
      {
        halfWidth: 2.35,
        opacity: 0.30,
        coreRatio: 0.24,
        midBoost: 0.22,
        haloBoost: 0.11,
        minEnd: 0.0,
        pulseSpeed: fl.pulse ? 0.32 : 0.0,
        pulseSeed: fl.seed,
        role: 3,
      },
      offset,
    );
  });

  // 2. 80 Silky Sculptural Topographic Contours (slightly enhanced forehead & cheekbone definition!)
  data.contours.forEach((c, idx) => {
    const isAccent = idx % 5 === 0;
    const regionBoost = c.region === 'forehead' ? 0.075 : c.region === 'cheek' ? 0.065 : 0.02;
    const baseAlpha = 0.22 + Math.sin(c.level * Math.PI) * 0.16 + regionBoost + (isAccent ? 0.07 : 0);
    const hasMorph = Boolean(c.jaw || c.aa || c.oo || c.ee || c.fv || c.mbp || c.blink || c.brow);
    registerCurve(
      {
        kind: 'spline',
        spline: c,
        basePts: c.points,
        seed: (idx * 0.17) % 1,
        isDynamic: hasMorph,
      },
      {
        halfWidth: isAccent ? 2.65 : 1.95,
        opacity: Math.min(0.54, baseAlpha),
        coreRatio: isAccent ? 0.25 : 0.28,
        midBoost: isAccent ? 0.24 : 0.18,
        haloBoost: isAccent ? 0.11 : 0.08,
        minEnd: 0.0,
        pulseSpeed: idx % 9 === 0 ? 0.24 : 0.0,
        pulseSeed: (idx * 0.19) % 1,
        role: 0,
      },
      offset,
    );
  });

  // 3. Minimal Graceful Asymmetric Crown Hairline Strands & Neck Silhouette
  data.crownStrands.forEach((cs) => {
    const prim = cs.weight > 0.8;
    registerCurve(
      { kind: 'static', basePts: cs.points, seed: cs.weight, isDynamic: false },
      {
        halfWidth: prim ? 5.2 : 2.8,
        opacity: prim ? 0.72 : 0.40,
        coreRatio: prim ? 0.22 : 0.26,
        midBoost: prim ? 0.34 : 0.22,
        haloBoost: prim ? 0.18 : 0.11,
        minEnd: 0.0,
        pulseSpeed: prim ? 0.16 : 0.0,
        pulseSeed: cs.weight,
        role: 1,
      },
      offset,
    );
  });

  data.neckCurves.forEach((nc) => {
    const prim = nc.weight >= 0.9;
    const mid = nc.weight >= 0.5 && !prim;
    registerCurve(
      { kind: 'static', basePts: nc.points, seed: nc.weight, isDynamic: false },
      {
        halfWidth: prim ? 5.8 : mid ? 4.0 : 2.4,
        opacity: prim ? 0.78 : mid ? 0.52 : 0.28,
        coreRatio: 0.22,
        midBoost: prim ? 0.36 : 0.24,
        haloBoost: prim ? 0.20 : 0.12,
        minEnd: 0.0,
        pulseSpeed: 0.0,
        pulseSeed: 0.0,
        role: 1,
      },
      offset,
    );
  });

  // 4. Sculpted Luminous Hero Facial Contours (Jawline Rim, Eyes, Brows, Minimal Nose, Pure Line Lips)
  const h = data.hero;
  const heroDefs: [keyof NeuralAuraLineArtData['hero'], CurveStyle, boolean?][] = [
    ['faceRim', { halfWidth: 7.4, opacity: 0.88, coreRatio: 0.20, midBoost: 0.44, haloBoost: 0.24, minEnd: 0.0, pulseSpeed: 0, pulseSeed: 0, role: 1 }],
    ['innerRim', { halfWidth: 2.9, opacity: 0.34, coreRatio: 0.26, midBoost: 0.20, haloBoost: 0.10, minEnd: 0.0, pulseSpeed: 0, pulseSeed: 0, role: 1 }],

    // Eyes & Brows (refined restrained glow — avoids excessive brightness!)
    ['leftUpperLid', { halfWidth: 5.8, opacity: 0.88, coreRatio: 0.23, midBoost: 0.44, haloBoost: 0.22, minEnd: 0.12, pulseSpeed: 0, pulseSeed: 0, role: 1 }],
    ['rightUpperLid', { halfWidth: 5.8, opacity: 0.88, coreRatio: 0.23, midBoost: 0.44, haloBoost: 0.22, minEnd: 0.12, pulseSpeed: 0, pulseSeed: 0, role: 1 }],
    ['leftLowerLid', { halfWidth: 3.3, opacity: 0.62, coreRatio: 0.26, midBoost: 0.28, haloBoost: 0.14, minEnd: 0.10, pulseSpeed: 0, pulseSeed: 0, role: 1 }],
    ['rightLowerLid', { halfWidth: 3.3, opacity: 0.62, coreRatio: 0.26, midBoost: 0.28, haloBoost: 0.14, minEnd: 0.10, pulseSpeed: 0, pulseSeed: 0, role: 1 }],
    ['leftCrease', { halfWidth: 2.2, opacity: 0.32, coreRatio: 0.28, midBoost: 0.18, haloBoost: 0.09, minEnd: 0.0, pulseSpeed: 0, pulseSeed: 0, role: 1 }],
    ['rightCrease', { halfWidth: 2.2, opacity: 0.32, coreRatio: 0.28, midBoost: 0.18, haloBoost: 0.09, minEnd: 0.0, pulseSpeed: 0, pulseSeed: 0, role: 1 }],
    ['leftBrowMain', { halfWidth: 4.8, opacity: 0.78, coreRatio: 0.24, midBoost: 0.36, haloBoost: 0.19, minEnd: 0.0, pulseSpeed: 0, pulseSeed: 0, role: 1 }],
    ['rightBrowMain', { halfWidth: 4.8, opacity: 0.78, coreRatio: 0.24, midBoost: 0.36, haloBoost: 0.19, minEnd: 0.0, pulseSpeed: 0, pulseSeed: 0, role: 1 }],
    ['leftBrowTop', { halfWidth: 2.5, opacity: 0.38, coreRatio: 0.26, midBoost: 0.20, haloBoost: 0.10, minEnd: 0.0, pulseSpeed: 0, pulseSeed: 0, role: 1 }],
    ['rightBrowTop', { halfWidth: 2.5, opacity: 0.38, coreRatio: 0.26, midBoost: 0.20, haloBoost: 0.10, minEnd: 0.0, pulseSpeed: 0, pulseSeed: 0, role: 1 }],
    ['leftBrowLow', { halfWidth: 2.3, opacity: 0.34, coreRatio: 0.26, midBoost: 0.18, haloBoost: 0.09, minEnd: 0.0, pulseSpeed: 0, pulseSeed: 0, role: 1 }],
    ['rightBrowLow', { halfWidth: 2.3, opacity: 0.34, coreRatio: 0.26, midBoost: 0.18, haloBoost: 0.09, minEnd: 0.0, pulseSpeed: 0, pulseSeed: 0, role: 1 }],

    // Minimal Flowing Nose
    ['leftNoseWall', { halfWidth: 2.4, opacity: 0.36, coreRatio: 0.28, midBoost: 0.18, haloBoost: 0.09, minEnd: 0.0, pulseSpeed: 0, pulseSeed: 0, role: 1 }],
    ['rightNoseWall', { halfWidth: 2.4, opacity: 0.36, coreRatio: 0.28, midBoost: 0.18, haloBoost: 0.09, minEnd: 0.0, pulseSpeed: 0, pulseSeed: 0, role: 1 }],
    ['noseTip', { halfWidth: 5.2, opacity: 0.84, coreRatio: 0.24, midBoost: 0.38, haloBoost: 0.20, minEnd: 0.06, pulseSpeed: 0, pulseSeed: 0, role: 1 }],
    ['leftNostril', { halfWidth: 3.1, opacity: 0.54, coreRatio: 0.26, midBoost: 0.26, haloBoost: 0.13, minEnd: 0.0, pulseSpeed: 0, pulseSeed: 0, role: 1 }],
    ['rightNostril', { halfWidth: 3.1, opacity: 0.54, coreRatio: 0.26, midBoost: 0.26, haloBoost: 0.13, minEnd: 0.0, pulseSpeed: 0, pulseSeed: 0, role: 1 }],

    // Pure Line-Art Lips (ZERO solid fill, ZERO teeth, ZERO mouth cavity!)
    ['upperLipOuter', { halfWidth: 5.6, opacity: 0.90, coreRatio: 0.22, midBoost: 0.42, haloBoost: 0.22, minEnd: 0.10, pulseSpeed: 0, pulseSeed: 0, role: 2 }],
    ['upperLipMid', { halfWidth: 2.2, opacity: 0.34, coreRatio: 0.28, midBoost: 0.16, haloBoost: 0.08, minEnd: 0.0, pulseSpeed: 0, pulseSeed: 0, role: 2 }],
    ['upperLipInner', { halfWidth: 3.5, opacity: 0.74, coreRatio: 0.25, midBoost: 0.30, haloBoost: 0.14, minEnd: 0.08, pulseSpeed: 0, pulseSeed: 0, role: 2 }, true],
    ['lowerLipInner', { halfWidth: 3.5, opacity: 0.74, coreRatio: 0.25, midBoost: 0.30, haloBoost: 0.14, minEnd: 0.08, pulseSpeed: 0, pulseSeed: 0, role: 2 }],
    ['lowerLipMid', { halfWidth: 2.3, opacity: 0.36, coreRatio: 0.28, midBoost: 0.16, haloBoost: 0.08, minEnd: 0.0, pulseSpeed: 0, pulseSeed: 0, role: 2 }],
    ['lowerLipOuter', { halfWidth: 5.2, opacity: 0.86, coreRatio: 0.23, midBoost: 0.38, haloBoost: 0.20, minEnd: 0.10, pulseSpeed: 0, pulseSeed: 0, role: 2 }],
  ];

  heroDefs.forEach(([key, style, isUpperLipInner]) => {
    const sp = h[key];
    const hasMorph = Boolean(sp.jaw || sp.aa || sp.oo || sp.ee || sp.fv || sp.mbp || sp.blink || sp.brow);
    registerCurve(
      {
        kind: 'spline',
        spline: sp,
        basePts: sp.points,
        seed: 0,
        isUpperLipInner: Boolean(isUpperLipInner),
        isDynamic: hasMorph || Boolean(isUpperLipInner),
      },
      style,
      offset,
    );
  });

  // 5. Delicate Sweeping Upper Eyelashes (deform smoothly with live blink!)
  const addLashes = (lashes: FacialRigSpline[]) => {
    lashes.forEach((ls, li) => {
      const outerW = 0.52 + (li / Math.max(1, lashes.length - 1)) * 0.48;
      registerCurve(
        { kind: 'spline', spline: ls, basePts: ls.points, seed: li * 0.1, isDynamic: true },
        {
          halfWidth: 2.9 * outerW,
          opacity: 0.70 * outerW,
          coreRatio: 0.25,
          midBoost: 0.32,
          haloBoost: 0.18,
          minEnd: 0.0,
          pulseSpeed: 0,
          pulseSeed: 0,
          role: 1,
        },
        offset,
      );
    });
  };
  addLashes(data.leftLashes);
  addLashes(data.rightLashes);

  // Allocate single unified GPU ribbon mesh buffers (2 vertices per polyline point!)
  const totalPts = offset.pt;
  const totalVerts = totalPts * 2;
  const posArr = new Float32Array(totalVerts * 3);
  const prevArr = new Float32Array(totalVerts * 3);
  const nextArr = new Float32Array(totalVerts * 3);
  const sideArr = new Float32Array(totalVerts);
  const alongArr = new Float32Array(totalVerts);
  const widthArr = new Float32Array(totalVerts);
  const opacityArr = new Float32Array(totalVerts);
  const coreArr = new Float32Array(totalVerts);
  const midArr = new Float32Array(totalVerts);
  const haloArr = new Float32Array(totalVerts);
  const minEndArr = new Float32Array(totalVerts);
  const pSpeedArr = new Float32Array(totalVerts);
  const pSeedArr = new Float32Array(totalVerts);
  const roleArr = new Float32Array(totalVerts);
  const indices: number[] = [];

  for (let s = 0; s < slots.length; s++) {
    const slot = slots[s];
    const st = styles[s];
    const n = slot.count;
    for (let i = 0; i < n; i++) {
      const pIdx = slot.startPt + i;
      const v0 = pIdx * 2;
      const v1 = v0 + 1;
      const frac = n > 1 ? i / (n - 1) : 0.5;
      const curr = slot.basePts[i];
      const prev = slot.basePts[Math.max(0, i - 1)];
      const next = slot.basePts[Math.min(n - 1, i + 1)];

      for (const v of [v0, v1]) {
        posArr[v * 3] = curr[0];
        posArr[v * 3 + 1] = curr[1];
        posArr[v * 3 + 2] = curr[2];
        prevArr[v * 3] = prev[0];
        prevArr[v * 3 + 1] = prev[1];
        prevArr[v * 3 + 2] = prev[2];
        nextArr[v * 3] = next[0];
        nextArr[v * 3 + 1] = next[1];
        nextArr[v * 3 + 2] = next[2];
        alongArr[v] = frac;
        widthArr[v] = st.halfWidth;
        opacityArr[v] = st.opacity;
        coreArr[v] = st.coreRatio;
        midArr[v] = st.midBoost;
        haloArr[v] = st.haloBoost;
        minEndArr[v] = st.minEnd;
        pSpeedArr[v] = st.pulseSpeed;
        pSeedArr[v] = st.pulseSeed;
        roleArr[v] = st.role;
      }
      sideArr[v0] = -1;
      sideArr[v1] = 1;

      if (i < n - 1) {
        const n0 = (pIdx + 1) * 2;
        const n1 = n0 + 1;
        indices.push(v0, v1, n0, n0, v1, n1);
      }
    }
  }

  const ribbonGeo = new THREE.BufferGeometry();
  ribbonGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  ribbonGeo.setAttribute('aPrev', new THREE.BufferAttribute(prevArr, 3));
  ribbonGeo.setAttribute('aNext', new THREE.BufferAttribute(nextArr, 3));
  ribbonGeo.setAttribute('aSide', new THREE.BufferAttribute(sideArr, 1));
  ribbonGeo.setAttribute('aAlong', new THREE.BufferAttribute(alongArr, 1));
  ribbonGeo.setAttribute('aHalfWidth', new THREE.BufferAttribute(widthArr, 1));
  ribbonGeo.setAttribute('aOpacity', new THREE.BufferAttribute(opacityArr, 1));
  ribbonGeo.setAttribute('aCoreRatio', new THREE.BufferAttribute(coreArr, 1));
  ribbonGeo.setAttribute('aMidBoost', new THREE.BufferAttribute(midArr, 1));
  ribbonGeo.setAttribute('aHaloBoost', new THREE.BufferAttribute(haloArr, 1));
  ribbonGeo.setAttribute('aMinEnd', new THREE.BufferAttribute(minEndArr, 1));
  ribbonGeo.setAttribute('aPulseSpeed', new THREE.BufferAttribute(pSpeedArr, 1));
  ribbonGeo.setAttribute('aPulseSeed', new THREE.BufferAttribute(pSeedArr, 1));
  ribbonGeo.setAttribute('aRole', new THREE.BufferAttribute(roleArr, 1));
  ribbonGeo.setIndex(indices);
  ribbonGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 3.2);

  const ribbonMat = new THREE.ShaderMaterial({
    vertexShader: LINEART_RIBBON_VERT,
    fragmentShader: LINEART_RIBBON_FRAG,
    uniforms: {
      uResolution: { value: new THREE.Vector2(1440, 900) },
      uPixelRatio: { value: 1 },
      uTime: { value: 0 },
      uListen: { value: 0 },
      uThink: { value: 0 },
      uSpeak: { value: 0 },
      uError: { value: 0 },
      uEnergy: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  // Pure Line-Art Hollow Iris & Pupil Planes (ZERO solid eyeball or opaque sclera!)
  const eyeGeo = new THREE.PlaneGeometry(0.245, 0.148);
  const makeEyeMat = () =>
    new THREE.ShaderMaterial({
      vertexShader: LINEART_IRIS_VERT,
      fragmentShader: LINEART_IRIS_FRAG,
      uniforms: {
        uBlink: { value: 0 },
        uListen: { value: 0 },
        uThink: { value: 0 },
        uSpeak: { value: 0 },
        uError: { value: 0 },
        uGaze: { value: new THREE.Vector2(0, 0) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  const leftEyeMat = makeEyeMat();
  const rightEyeMat = makeEyeMat();

  // Sparse Jewel-Like Synaptic Star-Nodes
  const nodeCount = data.nodes.length;
  const nodePos = new Float32Array(nodeCount * 3);
  const nodeSize = new Float32Array(nodeCount);
  const nodeSeed = new Float32Array(nodeCount);
  const nodeWarm = new Float32Array(nodeCount);
  for (let i = 0; i < nodeCount; i++) {
    const nd = data.nodes[i];
    nodePos[i * 3] = nd.p[0];
    nodePos[i * 3 + 1] = nd.p[1];
    nodePos[i * 3 + 2] = nd.p[2];
    nodeSize[i] = 0.26 + nd.r * 0.22;
    nodeSeed[i] = nd.seed;
    nodeWarm[i] = nd.warm ? 1.0 : 0.0;
  }
  const nodeGeo = new THREE.BufferGeometry();
  nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePos, 3));
  nodeGeo.setAttribute('aSize', new THREE.BufferAttribute(nodeSize, 1));
  nodeGeo.setAttribute('aSeed', new THREE.BufferAttribute(nodeSeed, 1));
  nodeGeo.setAttribute('aWarm', new THREE.BufferAttribute(nodeWarm, 1));

  const nodeMat = new THREE.ShaderMaterial({
    vertexShader: LINEART_NODE_VERT,
    fragmentShader: LINEART_NODE_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uListen: { value: 0 },
      uThink: { value: 0 },
      uSpeak: { value: 0 },
      uError: { value: 0 },
      uEnergy: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  // Dynamically sized zero-allocation scratch buffer covering longest contour polyline cleanly
  const maxSlotPts = slots.reduce((m, s) => (s.count > m ? s.count : m), 64);
  const tmpBuf = new Float32Array(Math.max(256, maxSlotPts) * 3);

  return {
    slots,
    ribbonGeo,
    ribbonMat,
    posArr,
    prevArr,
    nextArr,
    eyeGeo,
    leftEyeMat,
    rightEyeMat,
    nodeGeo,
    nodeMat,
    tmpBuf,
  };
}

/**
 * PROTOTYPE P4 — PURE LINE-ART NEURAL AURA (Milestone C8 Approved Production — WebGL 2).
 *
 * Constructed exclusively from silky luminous holographic contour curves, delicate line-art
 * eyes & lashes, hollow iris rings, minimal nose lines, pure line-art speaking lips, graceful
 * asymmetric crown & neck curves, and restrained flowing neural filaments + sparse star-nodes.
 * Zero polygon triangles, zero solid skin surfaces, zero solid eyeballs, zero solid lips or teeth.
 */
export function PrototypeNeuralAura() {
  const { viewport, size } = useThree();
  const data = useNeuralAuraLineArt();

  const rootRef = useRef<THREE.Group>(null);
  const pivotRef = useRef<THREE.Group>(null);

  const blends = useRef({ listen: 0, think: 0, speak: 0, error: 0 });
  const speakHoldRef = useRef(0);
  const speakFocusRef = useRef(0);
  const phraseEnergyRef = useRef(0);
  const motionPhaseRef = useRef(0);
  const blinkCtrlRef = useRef<BlinkControllerState>({ timer: 2.2, phase: 0, pendingDouble: false });
  const gazeSmoothRef = useRef({ x: 0, y: 0, brow: 0 });

  const visemeSmooth = useRef({
    jaw: 0,
    open: 0,
    round: 0,
    spread: 0,
    fricative: 0,
    closed: 0,
    teethHint: 0,
    energy: 0,
    highBand: 0,
  });

  const built = useMemo(() => (data ? buildLineArtScene(data) : null), [data]);

  useEffect(() => {
    return () => {
      if (!built) return;
      built.ribbonGeo.dispose();
      built.ribbonMat.dispose();
      built.eyeGeo.dispose();
      built.leftEyeMat.dispose();
      built.rightEyeMat.dispose();
      built.nodeGeo.dispose();
      built.nodeMat.dispose();
    };
  }, [built]);

  useFrame(({ clock, gl }, delta) => {
    if (!built || !data) return;
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const { pointer, assistantState, avatarViewPreset, reducedMotion, ttsSyncMode } =
      useExperienceStore.getState();

    const damp = (cur: number, dst: number, rate: number) =>
      cur + (dst - cur) * (1 - Math.exp(-dt * rate));

    blends.current.listen = damp(blends.current.listen, assistantState === 'listening' ? 1 : 0, 4.6);
    blends.current.think = damp(blends.current.think, assistantState === 'thinking' ? 1 : 0, 4.0);
    blends.current.speak = damp(blends.current.speak, assistantState === 'speaking' ? 1 : 0, 6.2);
    blends.current.error = damp(blends.current.error, assistantState === 'error' ? 1 : 0, 4.5);

    const { listen, think, speak, error } = blends.current;

    // Sustained presenter pause-hold (~0.55s) keeps orientation smoothly front-facing across sentence breaks
    if (assistantState === 'speaking') {
      speakHoldRef.current = 0.55;
    } else if (speakHoldRef.current > 0) {
      speakHoldRef.current = Math.max(0, speakHoldRef.current - dt);
    }
    const speakingEngaged = assistantState === 'speaking' || speakHoldRef.current > 0;
    speakFocusRef.current = damp(
      speakFocusRef.current,
      speakingEngaged ? 1 : 0,
      speakingEngaged ? 2.5 : 1.5,
    );
    const speakFocus = speakFocusRef.current;

    // Evaluate real timed TTS visemes + Web Audio FFT articulation targets
    const targetVis = evaluateSpeechArticulationTargets(
      error > 0.25 ? 0 : speak,
      listen,
      t,
    );
    const v = visemeSmooth.current;
    const smoothLerp = (cur: number, dst: number, fast = 16.0, release = 10.5) =>
      damp(cur, dst, dst > cur ? fast : release);

    const motionScale = reducedMotion ? 0.35 : 1.0;
    v.jaw = smoothLerp(v.jaw, targetVis.jaw * motionScale, 14.5, 9.5);
    v.open = smoothLerp(v.open, targetVis.open * motionScale, 16.0, 11.0);
    v.round = smoothLerp(v.round, targetVis.round * motionScale, 15.5, 10.5);
    v.spread = smoothLerp(v.spread, targetVis.spread * motionScale, 16.5, 11.0);
    v.fricative = smoothLerp(v.fricative, targetVis.fricative * motionScale, 18.0, 12.0);
    v.closed = smoothLerp(v.closed, targetVis.closed * motionScale, 18.0, 11.5);
    v.teethHint = 0; // Pure line-art: strictly zero teeth rendering!
    v.energy = smoothLerp(v.energy, targetVis.energy, 15.0, 10.0);
    v.highBand = smoothLerp(v.highBand, targetVis.highBand, 16.0, 11.0);

    const instSpeechDrive =
      speak * Math.min(1, v.energy * 0.92 + (v.jaw + v.open + v.round + v.spread) * 0.28);
    phraseEnergyRef.current = damp(
      phraseEnergyRef.current,
      instSpeechDrive,
      instSpeechDrive > phraseEnergyRef.current ? 7.0 : 3.0,
    );
    const phraseEnergy = phraseEnergyRef.current;
    if (!reducedMotion) {
      motionPhaseRef.current += dt * (1.0 + speak * (0.62 + phraseEnergy * 1.18) + think * 0.45);
    }
    const mPhase = motionPhaseRef.current;

    // 1. Heroic balanced split-screen framing & calm floating breathing
    const isDesktop = size.width >= 1024;
    const targetX = isDesktop ? -viewport.width * 0.272 : 0.0;
    const targetY = isDesktop ? 0.24 : 0.30;
    if (rootRef.current) {
      const baseScale = isDesktop
        ? Math.min(viewport.height * 0.278, viewport.width * 0.162)
        : Math.min(viewport.height * 0.248, viewport.width * 0.368);

      const floatY = reducedMotion
        ? 0
        : Math.sin(t * 0.92) * 0.020 + speakFocus * (0.012 + Math.sin(mPhase * 1.15) * 0.008 * phraseEnergy);
      const speakScaleLift = reducedMotion ? 1 : 1 + speakFocus * (0.006 + phraseEnergy * 0.008);
      rootRef.current.position.x = damp(rootRef.current.position.x, targetX, 4.8);
      rootRef.current.position.y = damp(rootRef.current.position.y, targetY + floatY, 4.8);
      rootRef.current.scale.setScalar(damp(rootRef.current.scale.x, baseScale * speakScaleLift, 4.5));
    }

    // 2. Shared Presenter Pose, Front-Facing Speaking Turn, Gaze & Natural Irregular Blinking
    const pose = computePresenterPoseTargets({
      assistantState,
      avatarViewPreset,
      isDesktop,
      targetX,
      camZ: 5.1,
      pointerX: pointer.x,
      pointerY: pointer.y,
      reducedMotion,
      elapsed: t,
      motionPhase: mPhase,
      listen,
      think,
      speak,
      error,
      speakFocus,
      phraseEnergy,
    });

    const blinkVal = stepNaturalBlink(blinkCtrlRef.current, dt, t, reducedMotion);
    gazeSmoothRef.current.x = damp(gazeSmoothRef.current.x, pose.gazeX, 6.5);
    gazeSmoothRef.current.y = damp(gazeSmoothRef.current.y, pose.gazeY, 6.5);
    gazeSmoothRef.current.brow = damp(gazeSmoothRef.current.brow, pose.browLift, 4.8);

    if (pivotRef.current) {
      const yawRate = speakingEngaged ? 2.6 : 2.0;
      const pitchRate = speakingEngaged ? 3.2 : 2.6;
      pivotRef.current.rotation.y = damp(pivotRef.current.rotation.y, pose.targetYaw, yawRate);
      pivotRef.current.rotation.x = damp(pivotRef.current.rotation.x, pose.targetPitch, pitchRate);
      pivotRef.current.rotation.z = damp(pivotRef.current.rotation.z, pose.targetRoll, 2.6);

      if (typeof window !== 'undefined') {
        const yawNow = pivotRef.current.rotation.y;
        (window as unknown as Record<string, unknown>).__p4Motion = {
          state: assistantState,
          viewPreset: avatarViewPreset,
          yaw: Number(yawNow.toFixed(3)),
          yawDeg: Number(((yawNow * 180) / Math.PI).toFixed(1)),
          pitch: Number(pivotRef.current.rotation.x.toFixed(3)),
          roll: Number(pivotRef.current.rotation.z.toFixed(3)),
          restYaw: Number(pose.restYaw.toFixed(3)),
          frontYaw: Number(pose.frontYaw.toFixed(3)),
          speakFocus: Number(speakFocus.toFixed(3)),
          phraseEnergy: Number(phraseEnergy.toFixed(3)),
          jawOpen: Number(v.jaw.toFixed(3)),
          viseme: assistantState === 'speaking' ? speechSyncChannel.activeViseme : 'REST',
          mouthSyncMode: ttsSyncMode,
          visemeOpen: Number(v.open.toFixed(3)),
          visemeRound: Number(v.round.toFixed(3)),
          visemeSpread: Number(v.spread.toFixed(3)),
          blink: Number(blinkVal.toFixed(3)),
          renderer: 'webgl2',
        };
      }
    }

    // 3. Deform dynamic line-art splines & flowing neural filaments cleanly in real-time!
    const liveWeights = buildLiveFacialWeights(v, speak, error, blinkVal, gazeSmoothRef.current.brow);
    const { slots, posArr, prevArr, nextArr, tmpBuf } = built;
    const archLift = (liveWeights.jaw * 0.62 + liveWeights.aa * 0.34 + liveWeights.ee * 0.20) * 0.011;
    const timeVal = reducedMotion ? t * 0.15 : t;
    const activeSpeak = error > 0.25 ? 0 : speak;

    for (let s = 0; s < slots.length; s++) {
      const slot = slots[s];
      if (!slot.isDynamic) continue;
      const n = slot.count;

      if (slot.kind === 'spline' && slot.spline) {
        evaluateSplineInto(slot.spline, liveWeights, tmpBuf);
        if (slot.isUpperLipInner && archLift > 0.0005) {
          for (let i = 0; i < n; i++) {
            const frac = n > 1 ? i / (n - 1) : 0.5;
            tmpBuf[i * 3 + 1] += Math.sin(frac * Math.PI) * archLift;
          }
        }
      } else if (slot.kind === 'filament') {
        const waveGain = (1 + activeSpeak * v.energy * 0.85 + think * 0.35) * (reducedMotion ? 0.15 : 1);
        for (let i = 0; i < n; i++) {
          const along = i / Math.max(1, n - 1);
          const p = slot.basePts[i];
          const swayY = Math.sin(timeVal * 0.95 - along * 3.0 + slot.seed * 6.283) * 0.026 * along * waveGain;
          const swayZ = Math.cos(timeVal * 0.72 - along * 2.5 + slot.seed * 8.1) * 0.016 * along * waveGain;
          const listenPull = listen * (0.14 + v.energy * 0.12) * along;
          tmpBuf[i * 3] = p[0] * (1 - listenPull * 0.35);
          tmpBuf[i * 3 + 1] = p[1] + swayY;
          tmpBuf[i * 3 + 2] = p[2] + swayZ + listenPull * 0.22;
        }
      }

      // Write both side=-1 and side=+1 ribbon vertices + exact prev/next tangents
      for (let i = 0; i < n; i++) {
        const pIdx = slot.startPt + i;
        const v0 = pIdx * 2 * 3;
        const v1 = v0 + 3;
        const ip = Math.max(0, i - 1) * 3;
        const ic = i * 3;
        const in_ = Math.min(n - 1, i + 1) * 3;

        const cx = tmpBuf[ic], cy = tmpBuf[ic + 1], cz = tmpBuf[ic + 2];
        const px = tmpBuf[ip], py = tmpBuf[ip + 1], pz = tmpBuf[ip + 2];
        const nx = tmpBuf[in_], ny = tmpBuf[in_ + 1], nz = tmpBuf[in_ + 2];

        posArr[v0] = cx; posArr[v0 + 1] = cy; posArr[v0 + 2] = cz;
        posArr[v1] = cx; posArr[v1 + 1] = cy; posArr[v1 + 2] = cz;
        prevArr[v0] = px; prevArr[v0 + 1] = py; prevArr[v0 + 2] = pz;
        prevArr[v1] = px; prevArr[v1 + 1] = py; prevArr[v1 + 2] = pz;
        nextArr[v0] = nx; nextArr[v0 + 1] = ny; nextArr[v0 + 2] = nz;
        nextArr[v1] = nx; nextArr[v1 + 1] = ny; nextArr[v1 + 2] = nz;
      }
    }

    (built.ribbonGeo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    (built.ribbonGeo.getAttribute('aPrev') as THREE.BufferAttribute).needsUpdate = true;
    (built.ribbonGeo.getAttribute('aNext') as THREE.BufferAttribute).needsUpdate = true;

    // 4. Push GPU uniforms (physical drawing-buffer resolution + live assistant states)
    const pr = gl.getPixelRatio();
    built.ribbonMat.uniforms.uResolution.value.set(gl.domElement.width, gl.domElement.height);
    built.ribbonMat.uniforms.uPixelRatio.value = pr;
    built.ribbonMat.uniforms.uTime.value = timeVal;
    built.ribbonMat.uniforms.uListen.value = listen;
    built.ribbonMat.uniforms.uThink.value = think;
    built.ribbonMat.uniforms.uSpeak.value = activeSpeak;
    built.ribbonMat.uniforms.uError.value = error;
    built.ribbonMat.uniforms.uEnergy.value = v.energy;

    built.nodeMat.uniforms.uTime.value = timeVal;
    built.nodeMat.uniforms.uPixelRatio.value = pr;
    built.nodeMat.uniforms.uListen.value = listen;
    built.nodeMat.uniforms.uThink.value = think;
    built.nodeMat.uniforms.uSpeak.value = activeSpeak;
    built.nodeMat.uniforms.uError.value = error;
    built.nodeMat.uniforms.uEnergy.value = v.energy;

    for (const em of [built.leftEyeMat, built.rightEyeMat]) {
      em.uniforms.uBlink.value = blinkVal;
      em.uniforms.uListen.value = listen;
      em.uniforms.uThink.value = think;
      em.uniforms.uSpeak.value = activeSpeak;
      em.uniforms.uError.value = error;
      em.uniforms.uGaze.value.set(gazeSmoothRef.current.x, gazeSmoothRef.current.y);
    }
  });

  if (!data || !built) return null;
  const leftEye = data.meta.eyes.left;
  const rightEye = data.meta.eyes.right;

  return (
    <group ref={rootRef}>
      <NeuralAuraStateField />

      <group ref={pivotRef}>
        {/* Unified Screen-Space Anti-Aliased Luminous Pure Line-Art Ribbons (1 draw call!) */}
        <mesh geometry={built.ribbonGeo} material={built.ribbonMat} frustumCulled={false} renderOrder={2} />

        {/* Pure Line-Art Hollow Iris & Pupil Curves (ZERO solid eyeballs or opaque sclera!) */}
        <mesh
          geometry={built.eyeGeo}
          material={built.leftEyeMat}
          position={[leftEye.center[0], leftEye.center[1] - 0.002, leftEye.irisZ + 0.004]}
          rotation={[0, -0.16, 0]}
          renderOrder={3}
        />
        <mesh
          geometry={built.eyeGeo}
          material={built.rightEyeMat}
          position={[rightEye.center[0], rightEye.center[1] - 0.002, rightEye.irisZ + 0.004]}
          rotation={[0, 0.16, 0]}
          renderOrder={3}
        />

        {/* Sparse Jewel-Like Synaptic Star-Nodes */}
        <points geometry={built.nodeGeo} material={built.nodeMat} renderOrder={4} />
      </group>
    </group>
  );
}

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore } from '../../../store/useExperienceStore';
import { useAbstractTopology, type AbstractTopologyData } from './useAbstractTopology';
import { AbstractStateAura } from './AbstractStateAura';

/* -------------------------------------------------------------------------- */
/* Custom GPU Shaders — Prototype 2: Negative-Space Contour Constellation     */
/* Inspired by Reference Image 2 (Electric Blue / Cyan / Violet / Rose-Pink)  */
/* -------------------------------------------------------------------------- */

const CONSTELLATION_EDGE_VERT = /* glsl */ `
  attribute float aSalience;
  attribute float aMouth;
  attribute float aSeed;

  uniform float uTime;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;
  uniform float uAudio;

  varying float vSalience;
  varying float vPulse;
  varying float vX;
  varying float vY;
  varying float vMouth;
  varying float vSeed;

  void main() {
    vec3 p = position;

    // Gentle weightless cosmic drift
    p.y += sin(uTime * 1.05 + p.x * 2.2) * 0.008;

    // LISTENING: contour constellation gently draws inward with crisp attentive focus
    p *= (1.0 - uListen * 0.032 * (0.5 + 0.5 * sin(uTime * 3.2 - length(p) * 3.4)));

    // THINKING: constellation fragments subtly breathe/reorganize in geometric waves
    float reorg = sin(uTime * 3.6 + p.y * 4.5 + aSeed * 6.2831);
    vec3 radial = normalize(vec3(p.x, p.y * 0.45, p.z + 0.001));
    p += radial * smoothstep(0.45, 1.0, reorg) * uThink * 0.036;

    // SPEAKING: sculpted lip filigree articulates smoothly with live acoustic rhythm
    float vOsc = sin(uTime * 11.2 + p.x * 8.0) * 0.55 + cos(uTime * 15.8 - p.y * 9.0) * 0.45;
    p.y -= aMouth * uSpeak * (0.052 + uAudio * 0.062) * max(0.0, 0.5 + 0.5 * vOsc);
    p.z += aMouth * uSpeak * (0.025 + uAudio * 0.03) * vOsc;

    float wave = smoothstep(0.58, 1.0, sin(p.y * 5.2 - uTime * (1.7 + uThink * 3.8) + p.x * 3.4));
    float speakWave = smoothstep(0.65, 1.0, sin(length(p.xy - vec2(0.0, -0.56)) * 8.0 - uTime * 6.4));
    vPulse = max(wave * (0.35 + uThink * 0.95), speakWave * uSpeak * 0.95);

    vSalience = aSalience;
    vX = p.x;
    vY = p.y;
    vMouth = aMouth;
    vSeed = aSeed;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const CONSTELLATION_EDGE_FRAG = /* glsl */ `
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;

  varying float vSalience;
  varying float vPulse;
  varying float vX;
  varying float vY;
  varying float vMouth;
  varying float vSeed;

  void main() {
    // Signature Ref 2 chromatic weave: electric sapphire -> cyan -> violet -> subtle luminous rose-pink
    vec3 colElectricBlue = vec3(0.16, 0.44, 1.00);
    vec3 colCyan         = vec3(0.08, 0.88, 1.00);
    vec3 colViolet       = vec3(0.60, 0.30, 0.98);
    vec3 colRose         = vec3(0.96, 0.34, 0.68);
    vec3 colWhiteCyan    = vec3(0.84, 0.96, 1.00);
    vec3 colCoral        = vec3(0.98, 0.42, 0.46);

    // Sweeping poetic diagonal gradient: upper-left forehead/brow rose-violet -> eyes/nose cyan -> sweeping jawline electric blue!
    float diag = smoothstep(-0.75, 0.75, vY * 0.72 - vX * 0.55);
    vec3 col = mix(colElectricBlue, colCyan, smoothstep(-0.15, 0.75, vSalience) * 0.65);
    col = mix(col, colViolet, diag * 0.52 + uThink * 0.25);
    col = mix(col, colRose, smoothstep(0.42, 0.92, diag) * 0.74 + vMouth * (0.45 + uSpeak * 0.42));
    col = mix(col, colWhiteCyan, clamp(vPulse * 0.68, 0.0, 0.80));
    col = mix(col, colCoral, uError * 0.9);

    float bottomFade = smoothstep(-1.72, -1.22, vY);
    float alpha = (0.34 + vSalience * 0.26 + vPulse * 0.30 + uListen * 0.16) * bottomFade;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.90));
  }
`;

const CONSTELLATION_STAR_VERT = /* glsl */ `
  attribute float aSalience;
  attribute float aMouth;
  attribute float aSeed;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uAudio;

  varying float vX;
  varying float vY;
  varying float vSpark;
  varying float vSeed;

  void main() {
    vec3 p = position;
    p.y += sin(uTime * 1.05 + p.x * 2.2) * 0.008;
    p *= (1.0 - uListen * 0.032 * (0.5 + 0.5 * sin(uTime * 3.2 - length(p) * 3.4)));

    float reorg = sin(uTime * 3.6 + p.y * 4.5 + aSeed * 6.2831);
    vec3 radial = normalize(vec3(p.x, p.y * 0.45, p.z + 0.001));
    p += radial * smoothstep(0.45, 1.0, reorg) * uThink * 0.036;

    float vOsc = sin(uTime * 11.2 + p.x * 8.0) * 0.55 + cos(uTime * 15.8 - p.y * 9.0) * 0.45;
    p.y -= aMouth * uSpeak * (0.052 + uAudio * 0.062) * max(0.0, 0.5 + 0.5 * vOsc);

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float twinkle = 0.62 + 0.38 * sin(uTime * (1.6 + aSeed * 2.4) + aSeed * 22.0);
    float seq = smoothstep(0.62, 1.0, sin(p.y * 5.0 - uTime * (2.2 + uThink * 4.2) + p.x * 3.0));
    vSpark = twinkle * 0.68 + seq * (0.35 + uThink * 0.95 + uSpeak * 0.75);

    float sz = (0.14 + aSalience * 0.18 + smoothstep(0.78, 1.0, aSeed) * 0.24) * (0.85 + vSpark * 0.38);
    gl_PointSize = sz * uPixelRatio * (102.0 / max(-mvPos.z, 1.2));

    vX = p.x;
    vY = p.y;
    vSeed = aSeed;
  }
`;

const CONSTELLATION_STAR_FRAG = /* glsl */ `
  uniform float uError;

  varying float vX;
  varying float vY;
  varying float vSpark;
  varying float vSeed;

  void main() {
    vec2 d = gl_PointCoord - vec2(0.5);
    float r = length(d);
    if (r > 0.5) discard;

    float core = smoothstep(0.17, 0.0, r);
    float halo = exp(-r * r * 17.0) * 0.78;
    float diamond = exp(-(abs(d.x) + abs(d.y)) * 12.0) * 0.42;
    float shape = core * 1.15 + halo + diamond;

    vec3 colCyan   = vec3(0.32, 0.92, 1.00);
    vec3 colViolet = vec3(0.70, 0.44, 1.00);
    vec3 colRose   = vec3(0.98, 0.45, 0.76);
    vec3 colWhite  = vec3(0.96, 0.99, 1.00);
    vec3 colCoral  = vec3(1.00, 0.48, 0.50);

    float diag = smoothstep(-0.7, 0.75, vY * 0.7 - vX * 0.5);
    vec3 col = mix(colCyan, colViolet, diag * 0.55);
    col = mix(col, colRose, smoothstep(0.55, 0.95, diag) * 0.58 + smoothstep(0.84, 1.0, vSeed) * 0.35);
    col = mix(col, colWhite, core * 0.88);
    col = mix(col, colCoral, uError * 0.9);

    float bottomFade = smoothstep(-1.72, -1.20, vY);
    gl_FragColor = vec4(col, clamp(shape * (0.58 + vSpark * 0.45) * bottomFade, 0.0, 1.0));
  }
`;

const COSMIC_DUST_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float ang = uTime * (0.06 + uThink * 0.14) + aPhase;
    p.x += sin(ang) * 0.08;
    p.y += cos(ang * 0.8) * 0.07;
    // In LISTENING, surrounding neural dust subtly drifts inward toward the constellation
    p.xy *= (1.0 - uListen * 0.14);

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float tw = 0.42 + 0.58 * sin(uTime * (0.9 + fract(aPhase) * 1.4) + aPhase * 6.2831);
    vAlpha = tw * (0.52 + uSpeak * 0.25 + uThink * 0.22);
    vColor = aColor;
    gl_PointSize = aSize * uPixelRatio * (155.0 / max(-mvPos.z, 1.5));
  }
`;

const COSMIC_DUST_FRAG = /* glsl */ `
  uniform float uError;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 d = gl_PointCoord - vec2(0.5);
    float r = length(d);
    if (r > 0.5) discard;
    float glow = exp(-r * r * 14.0);
    vec3 col = mix(vColor, vec3(0.98, 0.45, 0.48), uError * 0.85);
    gl_FragColor = vec4(col, glow * vAlpha);
  }
`;

/** Builds the signature Ref-2 geometric spoked-star mandala iris constellation! */
function buildMandalaIrisGeometry(): THREE.BufferGeometry {
  const spokes = 12;
  const rInner = 0.025;
  const rOuter = 0.064;
  const pts: number[] = [];

  for (let i = 0; i < spokes; i++) {
    const a0 = (i / spokes) * Math.PI * 2;
    const a1 = ((i + 1) / spokes) * Math.PI * 2;
    const aMid = ((i + 0.5) / spokes) * Math.PI * 2;

    const ix0 = Math.cos(a0) * rInner;
    const iy0 = Math.sin(a0) * rInner;
    const ix1 = Math.cos(a1) * rInner;
    const iy1 = Math.sin(a1) * rInner;

    const ox0 = Math.cos(a0) * rOuter;
    const oy0 = Math.sin(a0) * rOuter;
    const ox1 = Math.cos(a1) * rOuter;
    const oy1 = Math.sin(a1) * rOuter;

    const mx = Math.cos(aMid) * (rOuter * 0.72);
    const my = Math.sin(aMid) * (rOuter * 0.72);

    // Inner polygon ring
    pts.push(ix0, iy0, 0, ix1, iy1, 0);
    // Outer polygon ring
    pts.push(ox0, oy0, 0, ox1, oy1, 0);
    // Radial geodesic spokes & triangulated facets
    pts.push(ix0, iy0, 0, ox0, oy0, 0);
    pts.push(ix0, iy0, 0, mx, my, 0);
    pts.push(ix1, iy1, 0, mx, my, 0);
    pts.push(ox0, oy0, 0, mx, my, 0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return geo;
}

function buildConstellationGeometries(data: AbstractTopologyData) {
  const { positions, edges, salience, mouthWeight } = data.p2;
  const vCount = positions.length / 3;

  const seeds = new Float32Array(vCount);
  let s = 51923;
  for (let i = 0; i < vCount; i++) {
    s = (s * 16807) % 2147483647;
    seeds[i] = (s - 1) / 2147483646;
  }

  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  edgeGeo.setAttribute('aSalience', new THREE.Float32BufferAttribute(salience, 1));
  edgeGeo.setAttribute('aMouth', new THREE.Float32BufferAttribute(mouthWeight, 1));
  edgeGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  edgeGeo.setIndex(edges);

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  starGeo.setAttribute('aSalience', new THREE.Float32BufferAttribute(salience, 1));
  starGeo.setAttribute('aMouth', new THREE.Float32BufferAttribute(mouthWeight, 1));
  starGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

  // Layered ambient cosmic depth particles + subtle horizontal holographic wave traces (Ref 2 atmosphere!)
  const dustCount = 460;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSize = new Float32Array(dustCount);
  const dustPhase = new Float32Array(dustCount);
  const dustCol = new Float32Array(dustCount * 3);

  const pal = [
    new THREE.Color('#22d3ee'),
    new THREE.Color('#3b82f6'),
    new THREE.Color('#a855f7'),
    new THREE.Color('#f472b6'),
  ];

  let s2 = 88211;
  const rand = () => {
    s2 = (s2 * 16807) % 2147483647;
    return (s2 - 1) / 2147483646;
  };

  for (let i = 0; i < dustCount; i++) {
    // Cluster gently around the feminine negative-space silhouette + extending horizontally
    const spreadX = (rand() - 0.5) * 4.4;
    const spreadY = -1.65 + rand() * 3.1;
    const spreadZ = -1.35 + rand() * 1.9;
    dustPos[i * 3] = spreadX;
    dustPos[i * 3 + 1] = spreadY;
    dustPos[i * 3 + 2] = spreadZ;

    dustSize[i] = rand() > 0.85 ? 0.42 + rand() * 0.34 : 0.14 + rand() * 0.22;
    dustPhase[i] = rand() * 10.0;

    const c = pal[Math.floor(rand() * pal.length)];
    dustCol[i * 3] = c.r;
    dustCol[i * 3 + 1] = c.g;
    dustCol[i * 3 + 2] = c.b;
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('aSize', new THREE.BufferAttribute(dustSize, 1));
  dustGeo.setAttribute('aPhase', new THREE.BufferAttribute(dustPhase, 1));
  dustGeo.setAttribute('aColor', new THREE.BufferAttribute(dustCol, 3));

  // 14 subtle staggered cosmic horizon wisps floating softly behind the constellation
  const tracePos: number[] = [];
  const traceCol: number[] = [];
  const cT1 = new THREE.Color('#38bdf8');
  const cT2 = new THREE.Color('#c084fc');
  const cT3 = new THREE.Color('#f472b6');
  for (let i = 0; i < 14; i++) {
    const y = -1.35 + (i / 13) * 2.45 + (rand() - 0.5) * 0.08;
    const z = -0.85 - rand() * 0.65;
    const cx = (rand() - 0.5) * 2.2;
    const halfW = 0.45 + rand() * 0.65;
    tracePos.push(cx - halfW, y, z, cx + halfW, y, z);
    const c = i % 3 === 0 ? cT1 : i % 3 === 1 ? cT2 : cT3;
    traceCol.push(c.r * 0.05, c.g * 0.05, c.b * 0.05, c.r * 0.42, c.g * 0.42, c.b * 0.42);
  }
  const traceGeo = new THREE.BufferGeometry();
  traceGeo.setAttribute('position', new THREE.Float32BufferAttribute(tracePos, 3));
  traceGeo.setAttribute('color', new THREE.Float32BufferAttribute(traceCol, 3));

  const mandalaGeo = buildMandalaIrisGeometry();

  return { edgeGeo, starGeo, dustGeo, traceGeo, mandalaGeo };
}

/**
 * PROTOTYPE 2 — "Negative-Space Contour Constellation"
 * Inspired by Reference Image 2:
 * Ultra-poetic feminine silhouette emerging purely from star-constellation contour ribbons
 * (brows, geometric mandala eyes, nose profile, sculpted lips, sweeping jaw/neck) in electric blue,
 * cyan, violet, and luminous rose-pink — dissolving cheeks & interior completely into deep cosmic void!
 */
export function PrototypeContourConstellation() {
  const { size, viewport } = useThree();
  const data = useAbstractTopology();

  const rootRef = useRef<THREE.Group>(null);
  const pivotRef = useRef<THREE.Group>(null);
  const eyeLRef = useRef<THREE.Group>(null);
  const eyeRRef = useRef<THREE.Group>(null);
  const irisSpinL = useRef<THREE.LineSegments>(null);
  const irisSpinR = useRef<THREE.LineSegments>(null);

  const blends = useRef({ listen: 0, think: 0, speak: 0, error: 0 });
  const blinkTimer = useRef(2.8);
  const blinkProg = useRef(0);

  const built = useMemo(() => {
    if (!data) return null;
    const geos = buildConstellationGeometries(data);

    const shared = () => ({
      uTime: { value: 0 },
      uListen: { value: 0 },
      uThink: { value: 0 },
      uSpeak: { value: 0 },
      uError: { value: 0 },
      uAudio: { value: 0 },
    });

    const edgeMat = new THREE.ShaderMaterial({
      vertexShader: CONSTELLATION_EDGE_VERT,
      fragmentShader: CONSTELLATION_EDGE_FRAG,
      uniforms: shared(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const starMat = new THREE.ShaderMaterial({
      vertexShader: CONSTELLATION_STAR_VERT,
      fragmentShader: CONSTELLATION_STAR_FRAG,
      uniforms: {
        ...shared(),
        uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio, 1.75) : 1 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const dustMat = new THREE.ShaderMaterial({
      vertexShader: COSMIC_DUST_VERT,
      fragmentShader: COSMIC_DUST_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio, 1.75) : 1 },
        uListen: { value: 0 },
        uThink: { value: 0 },
        uSpeak: { value: 0 },
        uError: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const traceMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const mandalaMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#c8f4ff'),
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const irisGlowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#f0abfc'),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return { ...geos, edgeMat, starMat, dustMat, traceMat, mandalaMat, irisGlowMat };
  }, [data]);

  useEffect(() => {
    return () => {
      if (!built) return;
      built.edgeGeo.dispose();
      built.starGeo.dispose();
      built.dustGeo.dispose();
      built.traceGeo.dispose();
      built.mandalaGeo.dispose();
      built.edgeMat.dispose();
      built.starMat.dispose();
      built.dustMat.dispose();
      built.traceMat.dispose();
      built.mandalaMat.dispose();
      built.irisGlowMat.dispose();
    };
  }, [built]);

  useFrame(({ clock, gl }, delta) => {
    if (!built) return;
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const { pointer, assistantState, reducedMotion, audioEnergy } = useExperienceStore.getState();

    blends.current.listen = THREE.MathUtils.lerp(blends.current.listen, assistantState === 'listening' ? 1 : 0, dt * 4.5);
    blends.current.think = THREE.MathUtils.lerp(blends.current.think, assistantState === 'thinking' ? 1 : 0, dt * 4.0);
    blends.current.speak = THREE.MathUtils.lerp(blends.current.speak, assistantState === 'speaking' ? 1 : 0, dt * 5.5);
    blends.current.error = THREE.MathUtils.lerp(blends.current.error, assistantState === 'error' ? 1 : 0, dt * 4.5);

    const { listen, think, speak, error } = blends.current;
    const synthAudio = speak > 0.02
      ? Math.max(audioEnergy, 0.45 + 0.35 * Math.sin(t * 7.5) + 0.2 * Math.cos(t * 11.7))
      : 0;

    if (rootRef.current) {
      const isDesktop = size.width >= 1024;
      const targetX = isDesktop ? -viewport.width * 0.28 : 0.0;
      const targetY = isDesktop ? 0.22 : 0.28;
      const baseScale = isDesktop
        ? Math.min(viewport.height * 0.30, viewport.width * 0.172)
        : Math.min(viewport.height * 0.265, viewport.width * 0.39);
      const floatY = reducedMotion ? 0 : Math.sin(t * 1.05) * 0.042;

      rootRef.current.position.x = THREE.MathUtils.lerp(rootRef.current.position.x, targetX, dt * 5);
      rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, targetY + floatY, dt * 5);
      rootRef.current.scale.setScalar(THREE.MathUtils.lerp(rootRef.current.scale.x, baseScale, dt * 5));
    }

    if (pivotRef.current) {
      const isDesktop = size.width >= 1024;
      // Poetic 3/4 face reveal echoing Reference Image 2 (accounting for left-stage camera offset!)
      const baseYaw = isDesktop ? 0.62 : 0.36;
      const idleY = reducedMotion ? 0 : Math.sin(t * 0.44) * 0.05;
      const idleX = reducedMotion ? 0 : Math.cos(t * 0.34) * 0.02;
      const targetYaw = baseYaw + (reducedMotion ? 0 : pointer.x * 0.26 + idleY);
      const targetPitch = (reducedMotion ? 0 : -pointer.y * 0.15 + idleX) + listen * 0.04 + speak * Math.sin(t * 3.4) * 0.02;
      const targetRoll = think * (0.04 + Math.sin(t * 0.85) * 0.015);

      pivotRef.current.rotation.y = THREE.MathUtils.lerp(pivotRef.current.rotation.y, targetYaw, dt * 3.6);
      pivotRef.current.rotation.x = THREE.MathUtils.lerp(pivotRef.current.rotation.x, targetPitch, dt * 3.6);
      pivotRef.current.rotation.z = THREE.MathUtils.lerp(pivotRef.current.rotation.z, targetRoll, dt * 3.0);
    }

    // Geometric Mandala Eye blink + graceful rotation in THINKING
    blinkTimer.current -= dt;
    if (blinkTimer.current <= 0) {
      blinkProg.current = 1.0;
      blinkTimer.current = 3.2 + (Math.sin(t * 9.3) * 0.5 + 0.5) * 3.5;
    }
    if (blinkProg.current > 0) {
      blinkProg.current = Math.max(0, blinkProg.current - dt * 6.4);
    }
    const blinkY = reducedMotion ? 1.0 : Math.max(0.08, 1.0 - Math.sin(blinkProg.current * Math.PI) * 0.92);
    if (eyeLRef.current && eyeRRef.current) {
      eyeLRef.current.scale.y = blinkY;
      eyeRRef.current.scale.y = blinkY;
    }
    const irisSpin = reducedMotion ? 0 : t * (0.14 + think * 0.95 + speak * 0.32);
    if (irisSpinL.current && irisSpinR.current) {
      irisSpinL.current.rotation.z = irisSpin;
      irisSpinR.current.rotation.z = -irisSpin;
    }

    built.mandalaMat.color.set(error > 0.5 ? '#fda4af' : think > 0.5 ? '#c4b5fd' : '#c8f4ff');
    built.irisGlowMat.color.set(error > 0.5 ? '#fb7185' : speak > 0.5 ? '#f472b6' : '#a78bfa');
    built.traceMat.opacity = 0.16 + think * 0.16 + speak * 0.14;

    const timeVal = reducedMotion ? t * 0.15 : t;
    for (const m of [built.edgeMat, built.starMat]) {
      m.uniforms.uTime.value = timeVal;
      m.uniforms.uListen.value = listen;
      m.uniforms.uThink.value = think;
      m.uniforms.uSpeak.value = speak;
      m.uniforms.uError.value = error;
      m.uniforms.uAudio.value = synthAudio;
    }
    built.starMat.uniforms.uPixelRatio.value = gl.getPixelRatio();
    built.dustMat.uniforms.uTime.value = timeVal;
    built.dustMat.uniforms.uPixelRatio.value = gl.getPixelRatio();
    built.dustMat.uniforms.uListen.value = listen;
    built.dustMat.uniforms.uThink.value = think;
    built.dustMat.uniforms.uSpeak.value = speak;
    built.dustMat.uniforms.uError.value = error;
  });

  if (!data || !built) return null;

  const [lx, ly, lz] = data.meta.eyeLeft;
  const [rx, ry, rz] = data.meta.eyeRight;

  return (
    <group ref={rootRef}>
      <AbstractStateAura accentMode="rose-constellation" />

      {/* Layered cosmic particle depth & subtle horizontal holographic traces */}
      <points geometry={built.dustGeo} material={built.dustMat} renderOrder={1} />
      <lineSegments geometry={built.traceGeo} material={built.traceMat} renderOrder={1} />

      <group ref={pivotRef}>
        {/* Curated negative-space contour constellation lines (electric blue / cyan / violet / rose-pink) */}
        <lineSegments geometry={built.edgeGeo} material={built.edgeMat} renderOrder={3} />

        {/* Brilliant starlight nodes anchoring every constellation vertex */}
        <points geometry={built.starGeo} material={built.starMat} renderOrder={4} />

        {/* Signature Geometric Spoked-Star Mandala Eye Constellations */}
        <group ref={eyeLRef} position={[lx, ly, lz + 0.015]}>
          <lineSegments ref={irisSpinL} geometry={built.mandalaGeo} material={built.mandalaMat} renderOrder={5} />
          <mesh material={built.irisGlowMat} renderOrder={4}>
            <ringGeometry args={[0.014, 0.028, 24]} />
          </mesh>
        </group>

        <group ref={eyeRRef} position={[rx, ry, rz + 0.015]}>
          <lineSegments ref={irisSpinR} geometry={built.mandalaGeo} material={built.mandalaMat} renderOrder={5} />
          <mesh material={built.irisGlowMat} renderOrder={4}>
            <ringGeometry args={[0.014, 0.028, 24]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore } from '../../../store/useExperienceStore';
import { useAbstractTopology, type AbstractTopologyData } from './useAbstractTopology';
import { AbstractStateAura } from './AbstractStateAura';

/* -------------------------------------------------------------------------- */
/* Custom GPU Shaders — Prototype 1: Luminous Neural Lattice (Ref Image 1)   */
/* -------------------------------------------------------------------------- */

const LATTICE_EDGE_VERT = /* glsl */ `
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
  varying float vY;
  varying float vZ;
  varying float vMouth;
  varying float vRim;

  void main() {
    vec3 p = position;

    // Subtle organic zero-gravity breathing ripple
    float breathe = sin(uTime * 1.15 + p.y * 1.8) * 0.006;
    p += normalize(p + vec3(0.0, 0.25, 0.001)) * breathe;

    // LISTENING: neural geometry subtly focuses/converges toward core
    p *= (1.0 - uListen * 0.025 * (0.5 + 0.5 * sin(uTime * 3.0 - length(p) * 3.0)));

    // THINKING: delicate geometric reorganization wave propagating upward through neural lattice
    float thinkWave = sin(p.y * 5.2 - uTime * 4.4 + aSeed * 6.2831);
    float thinkShift = smoothstep(0.55, 1.0, thinkWave) * uThink * 0.022 * (1.0 - aSalience * 0.5);
    p += normalize(vec3(p.x, p.y * 0.3, p.z + 0.001)) * thinkShift;

    // SPEAKING: gentle vocal wave modulation around lips & radiating subtly across jawline/neck
    float voiceOsc = sin(uTime * 11.5 + p.x * 7.0) * 0.55 + cos(uTime * 16.0 - p.y * 8.0) * 0.45;
    p.y -= aMouth * uSpeak * (0.045 + uAudio * 0.055) * max(0.0, 0.5 + 0.5 * voiceOsc);
    p.z += aMouth * uSpeak * (0.02 + uAudio * 0.025) * voiceOsc;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vec3 viewDir = normalize(-mvPos.xyz);
    vec3 approxN = normalize(normalMatrix * normalize(vec3(p.x, p.y * 0.55, p.z + 0.12)));
    vRim = 1.0 - abs(dot(viewDir, approxN));

    // Traveling optical impulse waves through the neural lattice
    float wave1 = smoothstep(0.65, 1.0, sin(p.y * 4.6 - uTime * (1.8 + uThink * 3.6) + p.z * 2.4));
    float wave2 = smoothstep(0.75, 1.0, sin(length(p.xy) * 6.0 - uTime * (2.6 + uSpeak * 4.8)));
    vPulse = max(wave1 * (0.35 + uThink * 0.95), wave2 * (0.25 + uSpeak * 0.9 + uListen * 0.65));

    vSalience = aSalience;
    vY = p.y;
    vZ = p.z;
    vMouth = aMouth;

    gl_Position = projectionMatrix * mvPos;
  }
`;

const LATTICE_EDGE_FRAG = /* glsl */ `
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;
  uniform float uOpacityScale;

  varying float vSalience;
  varying float vPulse;
  varying float vY;
  varying float vZ;
  varying float vMouth;
  varying float vRim;

  void main() {
    // Pure linear luminous palette: deep sapphire -> electric cyan -> luminous ice-cyan -> violet/rose whispers
    vec3 colDeepBlue = vec3(0.04, 0.24, 0.78);
    vec3 colCyan     = vec3(0.02, 0.84, 1.00);
    vec3 colIceWhite = vec3(0.72, 0.97, 1.00);
    vec3 colViolet   = vec3(0.50, 0.28, 0.96);
    vec3 colRose     = vec3(0.95, 0.36, 0.68);
    vec3 colCoral    = vec3(0.98, 0.42, 0.46);

    // Front/profile & facial landmarks glow crisp cyan-ice; receding rear cranium fades to rich cobalt-violet
    float frontFactor = smoothstep(-0.85, 0.75, vZ);
    vec3 baseCol = mix(colDeepBlue, colCyan, frontFactor * 0.75 + vSalience * 0.45);
    baseCol = mix(baseCol, colViolet, (1.0 - frontFactor) * 0.42 + uThink * 0.26);
    // Whisper of subtle rose-pink energy around sculpted vocal contours & lower collarbone fade
    float roseMask = vMouth * (0.35 + uSpeak * 0.55) + smoothstep(-1.1, -1.75, vY) * 0.25;
    baseCol = mix(baseCol, colRose, clamp(roseMask * 0.55, 0.0, 0.52));
    // Bright traveling impulses spark toward incandescent ice-cyan
    baseCol = mix(baseCol, colIceWhite, clamp(vPulse * 0.72 + vRim * 0.25, 0.0, 0.85));
    // Restrained warm coral transition on ERROR
    baseCol = mix(baseCol, colCoral, uError * 0.88);

    // Lower collarbone dissolves gracefully into obsidian space; balanced opacity avoids additive mouth washout!
    float bottomFade = smoothstep(-1.86, -1.32, vY);
    float alpha = (0.12 + frontFactor * 0.20 + vSalience * 0.18 + vRim * 0.26 + vPulse * 0.28);
    alpha *= (1.0 + uListen * 0.20 + uThink * 0.24 + uSpeak * 0.25);
    alpha *= bottomFade * uOpacityScale;

    gl_FragColor = vec4(baseCol, clamp(alpha, 0.0, 0.84));
  }
`;

const STAR_NODE_VERT = /* glsl */ `
  attribute float aSalience;
  attribute float aMouth;
  attribute float aSeed;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;
  uniform float uAudio;

  varying float vSalience;
  varying float vSpark;
  varying float vY;
  varying float vZ;
  varying float vSeed;

  void main() {
    vec3 p = position;
    float breathe = sin(uTime * 1.15 + p.y * 1.8) * 0.006;
    p += normalize(p + vec3(0.0, 0.25, 0.001)) * breathe;
    p *= (1.0 - uListen * 0.025 * (0.5 + 0.5 * sin(uTime * 3.0 - length(p) * 3.0)));

    float voiceOsc = sin(uTime * 11.5 + p.x * 7.0) * 0.55 + cos(uTime * 16.0 - p.y * 8.0) * 0.45;
    p.y -= aMouth * uSpeak * (0.045 + uAudio * 0.055) * max(0.0, 0.5 + 0.5 * voiceOsc);

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;

    // Progressive synaptic activation wave (especially expressive in THINKING & SPEAKING)
    float twinkle = 0.55 + 0.45 * sin(uTime * (1.4 + aSeed * 2.2) + aSeed * 19.0);
    float seqWave = smoothstep(0.68, 1.0, sin(p.y * 5.0 - uTime * (2.4 + uThink * 4.5) + aSeed * 3.5));
    vSpark = twinkle * 0.65 + seqWave * (0.35 + uThink * 0.95 + uSpeak * 0.75);

    // Variable-density jewel star sizes: major synaptic hubs sparkle crisply across cranium & silhouette!
    float hub = smoothstep(0.74, 0.99, aSeed) * 1.55;
    float baseSz = (0.10 + aSalience * 0.11 + hub * 0.30) * (0.85 + vSpark * 0.45);
    gl_PointSize = baseSz * uPixelRatio * (128.0 / max(-mvPos.z, 1.2));

    vSalience = aSalience;
    vY = p.y;
    vZ = p.z;
    vSeed = aSeed;
  }
`;

const STAR_NODE_FRAG = /* glsl */ `
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;

  varying float vSalience;
  varying float vSpark;
  varying float vY;
  varying float vZ;
  varying float vSeed;

  void main() {
    vec2 d = gl_PointCoord - vec2(0.5);
    float r = length(d);
    if (r > 0.5) discard;

    // Crisp 4-point neural starlight glint + luminous circular core
    float core = smoothstep(0.16, 0.0, r);
    float halo = exp(-r * r * 18.0) * 0.72;
    float crossFlare = exp(-abs(d.x) * 28.0) * exp(-abs(d.y) * 7.5) + exp(-abs(d.y) * 28.0) * exp(-abs(d.x) * 7.5);
    float shape = core * 1.05 + halo + crossFlare * 0.34 * smoothstep(0.65, 0.98, vSeed);

    vec3 colCyan   = vec3(0.08, 0.90, 1.00);
    vec3 colWhite  = vec3(0.88, 0.99, 1.00);
    vec3 colViolet = vec3(0.62, 0.42, 1.00);
    vec3 colRose   = vec3(0.98, 0.48, 0.76);
    vec3 colCoral  = vec3(0.99, 0.46, 0.48);

    vec3 col = mix(colCyan, colViolet, smoothstep(0.62, 0.92, vSeed) * (0.45 + uThink * 0.4));
    col = mix(col, colRose, smoothstep(0.86, 1.0, vSeed) * (0.42 + uSpeak * 0.45));
    col = mix(col, colWhite, core * 0.85);
    col = mix(col, colCoral, uError * 0.9);

    float bottomFade = smoothstep(-1.86, -1.30, vY);
    float frontFade = smoothstep(-0.95, 0.45, vZ) * 0.7 + 0.3;
    float alpha = shape * (0.42 + vSalience * 0.38 + vSpark * 0.35) * bottomFade * frontFade;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

const TRAILING_FILAMENT_VERT = /* glsl */ `
  attribute float aAlong;
  attribute float aStrand;

  uniform float uTime;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uAudio;

  varying float vAlong;
  varying float vStrand;
  varying float vPulse;

  void main() {
    vec3 p = position;

    // Graceful gossamer wind-stream undulation increasing smoothly along the trailing filament tail
    float tail = aAlong * aAlong;
    float speed = 1.2 + uThink * 1.4 + uSpeak * 1.8;
    float swayY = sin(uTime * speed - aAlong * 5.2 + aStrand * 6.2831) * (0.09 + uSpeak * 0.06) * tail;
    float swayZ = cos(uTime * (speed * 0.8) - aAlong * 4.4 + aStrand * 9.1) * 0.075 * tail;
    // In LISTENING, filaments sweep slightly inward toward the head core
    float pullX = uListen * 0.24 * tail;

    p.y += swayY;
    p.z += swayZ;
    p.x += pullX;

    // Traveling photon streaks shooting cleanly out from the cranium into obsidian space
    vPulse = smoothstep(0.55, 1.0, sin(aAlong * 10.5 - uTime * (2.6 + uThink * 3.8 + uSpeak * 4.2) + aStrand * 12.0));
    vAlong = aAlong;
    vStrand = aStrand;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const TRAILING_FILAMENT_FRAG = /* glsl */ `
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;

  varying float vAlong;
  varying float vStrand;
  varying float vPulse;

  void main() {
    vec3 colCyan   = vec3(0.05, 0.88, 1.00);
    vec3 colBlue   = vec3(0.16, 0.45, 0.98);
    vec3 colViolet = vec3(0.58, 0.34, 0.98);
    vec3 colRose   = vec3(0.95, 0.42, 0.72);
    vec3 colCoral  = vec3(0.98, 0.44, 0.46);

    vec3 col = mix(colCyan, colBlue, vAlong * 0.65);
    col = mix(col, colViolet, smoothstep(0.35, 0.95, vAlong) * (0.45 + uThink * 0.4));
    col = mix(col, colRose, smoothstep(0.7, 1.0, fract(vStrand * 3.7)) * (0.35 + uSpeak * 0.4));
    col += vec3(0.35, 0.55, 0.65) * vPulse * 0.55;
    col = mix(col, colCoral, uError * 0.9);

    float fadeIn = smoothstep(0.0, 0.08, vAlong);
    float fadeOut = 1.0 - smoothstep(0.45, 1.0, vAlong);
    float alpha = fadeIn * fadeOut * (0.28 + vPulse * 0.56);

    gl_FragColor = vec4(col, alpha);
  }
`;

/** Ultra-faint dark hollow Fresnel depth mist so back lines recede organically without ever looking like solid skin */
const HOLLOW_DEPTH_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vY;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mvPos.xyz);
    vY = position.y;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const HOLLOW_DEPTH_FRAG = /* glsl */ `
  uniform float uError;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vY;
  void main() {
    float fresnel = pow(1.0 - abs(dot(vNormal, vView)), 3.2);
    vec3 rimCol = mix(vec3(0.02, 0.58, 0.92), vec3(0.85, 0.34, 0.42), uError * 0.85);
    vec3 darkCore = vec3(0.006, 0.012, 0.035);
    vec3 col = mix(darkCore, rimCol, fresnel * 0.72);
    float bottomFade = smoothstep(-1.86, -1.35, vY);
    // Whisper-subtle translucent depth mist: keeps rear web recessed with ZERO solid mask appearance
    float alpha = (0.045 + fresnel * 0.14) * bottomFade;
    gl_FragColor = vec4(col, alpha);
  }
`;

function buildLatticeGeometries(data: AbstractTopologyData) {
  const { positions, edges, chords, triangles, salience, mouthWeight } = data.p1;
  const vCount = positions.length / 3;

  // Deterministic per-vertex seed
  const seeds = new Float32Array(vCount);
  let s = 31337;
  for (let i = 0; i < vCount; i++) {
    s = (s * 16807) % 2147483647;
    seeds[i] = (s - 1) / 2147483646;
  }

  // 1. Primary Luminous Edge Lattice
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  edgeGeo.setAttribute('aSalience', new THREE.Float32BufferAttribute(salience, 1));
  edgeGeo.setAttribute('aMouth', new THREE.Float32BufferAttribute(mouthWeight, 1));
  edgeGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  edgeGeo.setIndex(edges);

  // 2. Internal & Surface Long-Range Synaptic Chords
  const chordGeo = new THREE.BufferGeometry();
  chordGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  chordGeo.setAttribute('aSalience', new THREE.Float32BufferAttribute(salience, 1));
  chordGeo.setAttribute('aMouth', new THREE.Float32BufferAttribute(mouthWeight, 1));
  chordGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  chordGeo.setIndex(chords);

  // 3. Sparkling Synaptic Star Nodes
  const nodeGeo = new THREE.BufferGeometry();
  nodeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  nodeGeo.setAttribute('aSalience', new THREE.Float32BufferAttribute(salience, 1));
  nodeGeo.setAttribute('aMouth', new THREE.Float32BufferAttribute(mouthWeight, 1));
  nodeGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

  // 4. Ultra-Translucent Hollow Depth Veil (prevents back-side spaghetti clutter without solid skin look)
  const veilGeo = new THREE.BufferGeometry();
  veilGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  veilGeo.setIndex(triangles);
  veilGeo.computeVertexNormals();

  // 5. 30 Graceful Gossamer Energy Filaments streaming backward from temple/occiput/neck into obsidian space
  const strandCount = 30;
  const segsPerStrand = 26;
  const filPos: number[] = [];
  const filAlong: number[] = [];
  const filStrand: number[] = [];
  const filIdx: number[] = [];

  let seed2 = 77119;
  const rand = () => {
    seed2 = (seed2 * 16807) % 2147483647;
    return (seed2 - 1) / 2147483646;
  };

  let vOffset = 0;
  for (let st = 0; st < strandCount; st++) {
    const f = st / (strandCount - 1);
    // Anchor along temple, ear, occiput & upper neck curve
    const y0 = -1.25 + f * 2.05;
    const z0 = -0.78 + rand() * 0.55;
    const side = rand() > 0.2 ? -1 : 1; // Predominantly trailing backward-left matching 3/4 silhouette poise!
    const x0 = side * (0.42 + rand() * 0.28);

    const len = 1.45 + rand() * 1.45;
    const p0 = new THREE.Vector3(x0, y0, z0);
    const p1 = new THREE.Vector3(x0 - len * 0.34, y0 + (rand() - 0.45) * 0.35, z0 - len * 0.28);
    const p2 = new THREE.Vector3(x0 - len * 0.72, y0 + (rand() - 0.5) * 0.58, z0 - len * 0.52);
    const p3 = new THREE.Vector3(x0 - len * 1.08, y0 + (rand() - 0.5) * 0.72, z0 - len * 0.68);
    const curve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
    const pts = curve.getPoints(segsPerStrand);

    for (let k = 0; k <= segsPerStrand; k++) {
      const pt = pts[k];
      filPos.push(pt.x, pt.y, pt.z);
      filAlong.push(k / segsPerStrand);
      filStrand.push(f);
      if (k < segsPerStrand) {
        filIdx.push(vOffset + k, vOffset + k + 1);
      }
    }
    vOffset += segsPerStrand + 1;
  }

  const filamentGeo = new THREE.BufferGeometry();
  filamentGeo.setAttribute('position', new THREE.Float32BufferAttribute(filPos, 3));
  filamentGeo.setAttribute('aAlong', new THREE.Float32BufferAttribute(filAlong, 1));
  filamentGeo.setAttribute('aStrand', new THREE.Float32BufferAttribute(filStrand, 1));
  filamentGeo.setIndex(filIdx);

  // 6. Delicate Geometric Concentric Holographic Iris Rings (nested subtly in almond orbits)
  const makeIrisRing = (radius: number, segs: number) => {
    const pts: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(Math.cos(a) * radius, Math.sin(a) * radius * 0.82, 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  };
  const irisOuterGeo = makeIrisRing(0.052, 28);
  const irisInnerGeo = makeIrisRing(0.025, 20);

  return { edgeGeo, chordGeo, nodeGeo, veilGeo, filamentGeo, irisOuterGeo, irisInnerGeo };
}

/**
 * PROTOTYPE 1 — "Luminous Neural Lattice"
 * Inspired by Reference Image 1:
 * Pure translucent luminous cyan/blue/violet/subtle rose-pink hollow feminine neural web
 * (head + graceful slender neck + collarbone), 190 internal synaptic chords, sparkling star nodes,
 * pure geometric concentric iris rings, and 30 flowing gossamer energy filaments streaming into obsidian space.
 */
export function PrototypeLuminousLattice() {
  const { size, viewport } = useThree();
  const data = useAbstractTopology();

  const rootRef = useRef<THREE.Group>(null);
  const pivotRef = useRef<THREE.Group>(null);
  const eyeLRef = useRef<THREE.Group>(null);
  const eyeRRef = useRef<THREE.Group>(null);

  const blends = useRef({ listen: 0, think: 0, speak: 0, error: 0 });
  const blinkTimer = useRef(2.5);
  const blinkProg = useRef(0);

  const built = useMemo(() => {
    if (!data) return null;
    const geos = buildLatticeGeometries(data);

    const sharedUniforms = () => ({
      uTime: { value: 0 },
      uListen: { value: 0 },
      uThink: { value: 0 },
      uSpeak: { value: 0 },
      uError: { value: 0 },
      uAudio: { value: 0 },
    });

    const edgeMat = new THREE.ShaderMaterial({
      vertexShader: LATTICE_EDGE_VERT,
      fragmentShader: LATTICE_EDGE_FRAG,
      uniforms: { ...sharedUniforms(), uOpacityScale: { value: 0.72 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const chordMat = new THREE.ShaderMaterial({
      vertexShader: LATTICE_EDGE_VERT,
      fragmentShader: LATTICE_EDGE_FRAG,
      uniforms: { ...sharedUniforms(), uOpacityScale: { value: 0.30 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const nodeMat = new THREE.ShaderMaterial({
      vertexShader: STAR_NODE_VERT,
      fragmentShader: STAR_NODE_FRAG,
      uniforms: {
        ...sharedUniforms(),
        uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio, 1.75) : 1 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const filamentMat = new THREE.ShaderMaterial({
      vertexShader: TRAILING_FILAMENT_VERT,
      fragmentShader: TRAILING_FILAMENT_FRAG,
      uniforms: sharedUniforms(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const veilMat = new THREE.ShaderMaterial({
      vertexShader: HOLLOW_DEPTH_VERT,
      fragmentShader: HOLLOW_DEPTH_FRAG,
      uniforms: { uError: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    });

    const irisMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#67f3ff'),
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const irisCoreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#c8fbff'),
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const irisOuterLineL = new THREE.Line(geos.irisOuterGeo, irisMat);
    const irisInnerLineL = new THREE.Line(geos.irisInnerGeo, irisMat);
    const irisOuterLineR = new THREE.Line(geos.irisOuterGeo, irisMat);
    const irisInnerLineR = new THREE.Line(geos.irisInnerGeo, irisMat);

    return {
      ...geos,
      edgeMat,
      chordMat,
      nodeMat,
      filamentMat,
      veilMat,
      irisMat,
      irisCoreMat,
      irisOuterLineL,
      irisInnerLineL,
      irisOuterLineR,
      irisInnerLineR,
    };
  }, [data]);

  useEffect(() => {
    return () => {
      if (!built) return;
      built.edgeGeo.dispose();
      built.chordGeo.dispose();
      built.nodeGeo.dispose();
      built.veilGeo.dispose();
      built.filamentGeo.dispose();
      built.irisOuterGeo.dispose();
      built.irisInnerGeo.dispose();
      built.edgeMat.dispose();
      built.chordMat.dispose();
      built.nodeMat.dispose();
      built.filamentMat.dispose();
      built.veilMat.dispose();
      built.irisMat.dispose();
      built.irisCoreMat.dispose();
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
      ? Math.max(audioEnergy, 0.45 + 0.35 * Math.sin(t * 7.8) + 0.2 * Math.cos(t * 12.1))
      : 0;

    // 1. Responsive framing (left ~41.5% desktop stage / full-bleed mobile hero)
    if (rootRef.current) {
      const isDesktop = size.width >= 1024;
      const targetX = isDesktop ? -viewport.width * 0.275 : 0.02;
      const targetY = isDesktop ? 0.24 : 0.30;
      const baseScale = isDesktop
        ? Math.min(viewport.height * 0.285, viewport.width * 0.165)
        : Math.min(viewport.height * 0.255, viewport.width * 0.375);

      const floatY = reducedMotion ? 0 : Math.sin(t * 1.1) * 0.04;
      rootRef.current.position.x = THREE.MathUtils.lerp(rootRef.current.position.x, targetX, dt * 5);
      rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, targetY + floatY, dt * 5);
      rootRef.current.scale.setScalar(THREE.MathUtils.lerp(rootRef.current.scale.x, baseScale, dt * 5));
    }

    // 2. Sculptural 3/4-profile feminine poise echoing Reference Image 1 (accounting for left-stage parallax!)
    if (pivotRef.current) {
      const isDesktop = size.width >= 1024;
      const baseYaw = isDesktop ? 0.92 : 0.64;
      const idleY = reducedMotion ? 0 : Math.sin(t * 0.45) * 0.055;
      const idleX = reducedMotion ? 0 : Math.cos(t * 0.36) * 0.02;
      const targetYaw = baseYaw + (reducedMotion ? 0 : pointer.x * 0.28 + idleY);
      const targetPitch = (reducedMotion ? 0 : -pointer.y * 0.16 + idleX) + listen * 0.04 + speak * Math.sin(t * 3.2) * 0.022;
      const targetRoll = think * (0.045 + Math.sin(t * 0.9) * 0.015);

      pivotRef.current.rotation.y = THREE.MathUtils.lerp(pivotRef.current.rotation.y, targetYaw, dt * 3.6);
      pivotRef.current.rotation.x = THREE.MathUtils.lerp(pivotRef.current.rotation.x, targetPitch, dt * 3.6);
      pivotRef.current.rotation.z = THREE.MathUtils.lerp(pivotRef.current.rotation.z, targetRoll, dt * 3.2);
    }

    // 3. Geometric Iris Ring subtle blink & color reactivity
    blinkTimer.current -= dt;
    if (blinkTimer.current <= 0) {
      blinkProg.current = 1.0;
      blinkTimer.current = 3.0 + (Math.sin(t * 11.7) * 0.5 + 0.5) * 3.4;
    }
    if (blinkProg.current > 0) {
      blinkProg.current = Math.max(0, blinkProg.current - dt * 6.5);
    }
    const blinkScaleY = reducedMotion ? 1.0 : Math.max(0.08, 1.0 - Math.sin(blinkProg.current * Math.PI) * 0.92);
    if (eyeLRef.current && eyeRRef.current) {
      eyeLRef.current.scale.y = blinkScaleY;
      eyeRRef.current.scale.y = blinkScaleY;
    }
    built.irisMat.color.set(error > 0.5 ? '#fb7185' : think > 0.5 ? '#a78bfa' : '#67f3ff');
    built.irisCoreMat.color.set(error > 0.5 ? '#fecdd3' : '#e0fdff');

    // 4. Update all GPU Shader Uniforms
    const timeVal = reducedMotion ? t * 0.15 : t;
    const mats = [built.edgeMat, built.chordMat, built.nodeMat, built.filamentMat];
    for (const m of mats) {
      m.uniforms.uTime.value = timeVal;
      m.uniforms.uListen.value = listen;
      m.uniforms.uThink.value = think;
      m.uniforms.uSpeak.value = speak;
      m.uniforms.uError.value = error;
      m.uniforms.uAudio.value = synthAudio;
    }
    built.nodeMat.uniforms.uPixelRatio.value = gl.getPixelRatio();
    built.veilMat.uniforms.uError.value = error;
  });

  if (!data || !built) return null;

  const [lx, ly, lz] = data.meta.eyeLeft;
  const [rx, ry, rz] = data.meta.eyeRight;

  return (
    <group ref={rootRef}>
      <AbstractStateAura accentMode="cyan-lattice" />

      <group ref={pivotRef}>
        {/* Layer 1: Ultra-faint dark hollow Fresnel depth mist (no skin/solid look) */}
        <mesh geometry={built.veilGeo} material={built.veilMat} renderOrder={1} />

        {/* Layer 2: 3,341 fine luminous cyan/blue/violet neural lattice edges */}
        <lineSegments geometry={built.edgeGeo} material={built.edgeMat} renderOrder={2} />

        {/* Layer 3: 190 internal & surface long-range synaptic chords */}
        <lineSegments geometry={built.chordGeo} material={built.chordMat} renderOrder={2} />

        {/* Layer 4: 1,141 variable-density sparkling synaptic star nodes */}
        <points geometry={built.nodeGeo} material={built.nodeMat} renderOrder={4} />

        {/* Layer 5: 30 gossamer energy filaments streaming backward into obsidian space */}
        <lineSegments geometry={built.filamentGeo} material={built.filamentMat} renderOrder={3} />

        {/* Layer 6: Pure geometric concentric holographic iris rings */}
        <group ref={eyeLRef} position={[lx, ly, lz + 0.01]}>
          <primitive object={built.irisOuterLineL} />
          <primitive object={built.irisInnerLineL} />
          <mesh material={built.irisCoreMat}>
            <circleGeometry args={[0.012, 16]} />
          </mesh>
        </group>

        <group ref={eyeRRef} position={[rx, ry, rz + 0.01]}>
          <primitive object={built.irisOuterLineR} />
          <primitive object={built.irisInnerLineR} />
          <mesh material={built.irisCoreMat}>
            <circleGeometry args={[0.012, 16]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

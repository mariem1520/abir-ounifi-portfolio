import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore } from '../../../store/useExperienceStore';
import { useNeuralAuraData, type NeuralAuraGeometryData } from './useNeuralAuraData';
import { NeuralAuraStateField } from './NeuralAuraStateField';
import {
  P4_BOKEH_FRAG,
  P4_BOKEH_VERT,
  P4_CHORD_FRAG,
  P4_CHORD_VERT,
  P4_CLOUD_FRAG,
  P4_CLOUD_VERT,
  P4_HOLLOW_VEIL_FRAG,
  P4_HOLLOW_VEIL_VERT,
  P4_STREAM_FRAG,
  P4_STREAM_VERT,
  P4_SURFACE_EDGE_FRAG,
  P4_SURFACE_EDGE_VERT,
} from './neuralAuraShaders';

/**
 * Cleanly separates real Web Audio API FFT energy (`audioEnergySource === 'live-audio'`)
 * from simulated preview cadence (only used during manual state inspection or non-FFT fallback).
 */
function resolveNeuralAuraSpeechActivity(
  speakBlend: number,
  listenBlend: number,
  externalAudioEnergy: number,
  audioEnergySource: 'none' | 'live-audio' | 'simulated',
  elapsedSec: number,
): { visualEnergy: number; isLiveAudioSynced: boolean } {
  if (audioEnergySource === 'live-audio' && externalAudioEnergy > 0.001) {
    return {
      visualEnergy: THREE.MathUtils.clamp(externalAudioEnergy, 0, 1),
      isLiveAudioSynced: true,
    };
  }
  if (listenBlend > 0.02) {
    return { visualEnergy: 0, isLiveAudioSynced: false };
  }
  if (speakBlend <= 0.01) {
    return { visualEnergy: 0, isLiveAudioSynced: false };
  }
  const simulated = 0.42 + 0.34 * Math.sin(elapsedSec * 7.4) + 0.24 * Math.cos(elapsedSec * 11.8);
  return { visualEnergy: simulated, isLiveAudioSynced: false };
}

function buildChordLineGeometry(positions: number[], chordPairs: number[], seedStart: number): THREE.BufferGeometry {
  const segCount = Math.floor(chordPairs.length / 2);
  const segPos = new Float32Array(segCount * 2 * 3);
  const segAlong = new Float32Array(segCount * 2);
  const segPhase = new Float32Array(segCount * 2);

  let s = seedStart;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let i = 0; i < segCount; i++) {
    const u = chordPairs[i * 2];
    const v = chordPairs[i * 2 + 1];
    const ph = rand();

    segPos[i * 6] = positions[u * 3];
    segPos[i * 6 + 1] = positions[u * 3 + 1];
    segPos[i * 6 + 2] = positions[u * 3 + 2];
    segPos[i * 6 + 3] = positions[v * 3];
    segPos[i * 6 + 4] = positions[v * 3 + 1];
    segPos[i * 6 + 5] = positions[v * 3 + 2];

    segAlong[i * 2] = 0.0;
    segAlong[i * 2 + 1] = 1.0;
    segPhase[i * 2] = ph;
    segPhase[i * 2 + 1] = ph;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(segPos, 3));
  geo.setAttribute('aAlong', new THREE.BufferAttribute(segAlong, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(segPhase, 1));
  return geo;
}

function buildNeuralAuraGeometries(data: NeuralAuraGeometryData) {
  const { positions, edges, triangles, salience, dissolve, cortex, mouthWeight } = data.surface;
  const vCount = positions.length / 3;

  const seeds = new Float32Array(vCount);
  let s = 44771;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < vCount; i++) seeds[i] = rand();

  // 1. Dissolving Variable-Density Profile Lattice
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  edgeGeo.setAttribute('aSalience', new THREE.Float32BufferAttribute(salience, 1));
  edgeGeo.setAttribute('aDissolve', new THREE.Float32BufferAttribute(dissolve, 1));
  edgeGeo.setAttribute('aCortex', new THREE.Float32BufferAttribute(cortex, 1));
  edgeGeo.setAttribute('aMouth', new THREE.Float32BufferAttribute(mouthWeight, 1));
  edgeGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  edgeGeo.setIndex(edges);

  // 2. Whisper-Subtle Dark Hollow Fresnel Veil
  const veilGeo = new THREE.BufferGeometry();
  veilGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  veilGeo.setIndex(triangles);
  veilGeo.computeVertexNormals();

  // 3. Dual-Tone Internal Synaptic Chords (Cyan/Sapphire + Warm Amber-Gold Cortex Firing)
  const cyanChordGeo = buildChordLineGeometry(positions, data.cyanChords, 55109);

  // Append 14 long delicate spatial rays shooting gracefully from the cortex/face out into obsidian space (Ref 1!)
  const extraRayPos: number[] = [];
  const extraRayAlong: number[] = [];
  const extraRayPhase: number[] = [];
  for (let i = 0; i < 14; i++) {
    const startY = -0.35 + (i / 13) * 1.15;
    const startZ = -0.25 + rand() * 0.78;
    const startX = (rand() - 0.5) * 0.48;
    const forward = i % 3 === 0 ? 1 : -1;
    const len = 1.45 + rand() * 1.35;
    const endX = startX + (rand() - 0.5) * 0.9;
    const endY = startY + (rand() - 0.42) * 0.85;
    const endZ = startZ + forward * len;
    const ph = rand();
    extraRayPos.push(startX, startY, startZ, endX, endY, endZ);
    extraRayAlong.push(0.0, 1.0);
    extraRayPhase.push(ph, ph);
  }

  const baseAmberGeo = buildChordLineGeometry(positions, data.amberChords, 88913);
  const basePos = baseAmberGeo.getAttribute('position').array as Float32Array;
  const baseAlong = baseAmberGeo.getAttribute('aAlong').array as Float32Array;
  const basePhase = baseAmberGeo.getAttribute('aPhase').array as Float32Array;
  baseAmberGeo.dispose();

  const mergedPos = new Float32Array(basePos.length + extraRayPos.length);
  mergedPos.set(basePos, 0);
  mergedPos.set(extraRayPos, basePos.length);
  const mergedAlong = new Float32Array(baseAlong.length + extraRayAlong.length);
  mergedAlong.set(baseAlong, 0);
  mergedAlong.set(extraRayAlong, baseAlong.length);
  const mergedPhase = new Float32Array(basePhase.length + extraRayPhase.length);
  mergedPhase.set(basePhase, 0);
  mergedPhase.set(extraRayPhase, basePhase.length);

  const amberChordGeo = new THREE.BufferGeometry();
  amberChordGeo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
  amberChordGeo.setAttribute('aAlong', new THREE.BufferAttribute(mergedAlong, 1));
  amberChordGeo.setAttribute('aPhase', new THREE.BufferAttribute(mergedPhase, 1));

  // 4. Dissolving & Reforming Cosmic Surface Cloud
  const cloudCount = data.cloud.positions.length / 3;
  const cloudSeeds = new Float32Array(cloudCount);
  for (let i = 0; i < cloudCount; i++) cloudSeeds[i] = rand();

  const cloudGeo = new THREE.BufferGeometry();
  cloudGeo.setAttribute('position', new THREE.Float32BufferAttribute(data.cloud.positions, 3));
  cloudGeo.setAttribute('aDrift', new THREE.Float32BufferAttribute(data.cloud.drift, 3));
  cloudGeo.setAttribute('aDissolve', new THREE.Float32BufferAttribute(data.cloud.dissolve, 1));
  cloudGeo.setAttribute('aCortex', new THREE.Float32BufferAttribute(data.cloud.cortex, 1));
  cloudGeo.setAttribute('aRole', new THREE.Float32BufferAttribute(data.cloud.role, 1));
  cloudGeo.setAttribute('aMouth', new THREE.Float32BufferAttribute(data.cloud.mouthWeight, 1));
  cloudGeo.setAttribute('aSeed', new THREE.BufferAttribute(cloudSeeds, 1));

  // 5. 44 Multi-Scale Organic Flowing Neural Filaments Streaming Behind Occiput & Neck (Ref 1 + Ref 2!)
  const strandCount = 44;
  const segsPerStrand = 30;
  const stPos: number[] = [];
  const stAlong: number[] = [];
  const stStrand: number[] = [];
  const stAmber: number[] = [];
  const stIdx: number[] = [];

  let vOffset = 0;
  for (let st = 0; st < strandCount; st++) {
    const f = st / (strandCount - 1);
    const y0 = -1.36 + f * 2.24;
    // Anchor organically along rear cranium, cognitive cortex edge, temple, ear & slender neck
    const z0 = -0.32 - rand() * 0.48;
    const x0 = (rand() - 0.5) * 0.86;
    // Varied organic reach: mix of sweeping long gossamer trails & delicate mid-range whispers
    const len = 1.45 + rand() * 1.90;
    const isAmber = f > 0.38 && f < 0.90 && rand() < 0.32 ? 1.0 : 0.0;
    const arcLift = (f - 0.45) * 0.42;

    const p0 = new THREE.Vector3(x0, y0, z0);
    const p1 = new THREE.Vector3(x0 + (rand() - 0.5) * 0.48, y0 + arcLift * 0.35 + (rand() - 0.42) * 0.36, z0 - len * 0.32);
    const p2 = new THREE.Vector3(x0 + (rand() - 0.5) * 0.84, y0 + arcLift * 0.72 + (rand() - 0.40) * 0.64, z0 - len * 0.68);
    const p3 = new THREE.Vector3(x0 + (rand() - 0.5) * 1.12, y0 + arcLift + (rand() - 0.38) * 0.88, z0 - len * 1.08);
    const curve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
    const pts = curve.getPoints(segsPerStrand);

    for (let k = 0; k <= segsPerStrand; k++) {
      const pt = pts[k];
      stPos.push(pt.x, pt.y, pt.z);
      stAlong.push(k / segsPerStrand);
      stStrand.push(f);
      stAmber.push(isAmber);
      if (k < segsPerStrand) {
        stIdx.push(vOffset + k, vOffset + k + 1);
      }
    }
    vOffset += segsPerStrand + 1;
  }

  const streamGeo = new THREE.BufferGeometry();
  streamGeo.setAttribute('position', new THREE.Float32BufferAttribute(stPos, 3));
  streamGeo.setAttribute('aAlong', new THREE.Float32BufferAttribute(stAlong, 1));
  streamGeo.setAttribute('aStrand', new THREE.Float32BufferAttribute(stStrand, 1));
  streamGeo.setAttribute('aIsAmber', new THREE.Float32BufferAttribute(stAmber, 1));
  streamGeo.setIndex(stIdx);

  // 6. Deep-Space Parallax Peripheral Neural Web (adds refined 3D spatial depth on cursor movement!)
  const periNodes: THREE.Vector3[] = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + rand() * 0.35;
    const rad = 1.48 + rand() * 1.35;
    const py = -1.45 + rand() * 2.85;
    const pz = -1.35 - rand() * 1.15;
    periNodes.push(new THREE.Vector3(Math.cos(a) * rad, py, pz));
  }
  const periPos: number[] = [];
  const periCol: number[] = [];
  const cPeriCyan = new THREE.Color('#22d3ee');
  const cPeriAmber = new THREE.Color('#fbbf24');
  for (let i = 0; i < periNodes.length; i++) {
    for (let j = i + 1; j < periNodes.length; j++) {
      const d = periNodes[i].distanceTo(periNodes[j]);
      if (d > 0.75 && d < 1.55 && periPos.length < 22 * 6) {
        periPos.push(
          periNodes[i].x, periNodes[i].y, periNodes[i].z,
          periNodes[j].x, periNodes[j].y, periNodes[j].z,
        );
        const c = (i + j) % 5 === 0 ? cPeriAmber : cPeriCyan;
        periCol.push(c.r * 0.25, c.g * 0.25, c.b * 0.25, c.r * 0.65, c.g * 0.65, c.b * 0.65);
      }
    }
  }
  const peripheralWebGeo = new THREE.BufferGeometry();
  peripheralWebGeo.setAttribute('position', new THREE.Float32BufferAttribute(periPos, 3));
  peripheralWebGeo.setAttribute('color', new THREE.Float32BufferAttribute(periCol, 3));

  // 7. Cinematic Layered Depth-of-Field Bokeh Orbs (74 restrained cyan & warm amber floating spheres)
  const bokehCount = 74;
  const bPos = new Float32Array(bokehCount * 3);
  const bSize = new Float32Array(bokehCount);
  const bPhase = new Float32Array(bokehCount);
  const bAmber = new Float32Array(bokehCount);
  for (let i = 0; i < bokehCount; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = 0.85 + rand() * 1.98;
    bPos[i * 3] = Math.cos(angle) * rad * 1.05;
    bPos[i * 3 + 1] = -1.65 + rand() * 3.15;
    bPos[i * 3 + 2] = -1.85 + rand() * 3.15;
    // Mix of subtle medium bokeh and rare foreground luminous orbs
    bSize[i] = rand() > 0.82 ? 0.64 + rand() * 0.44 : 0.24 + rand() * 0.32;
    bPhase[i] = rand() * 12.0;
    bAmber[i] = rand() < 0.34 ? 1.0 : 0.0;
  }
  const bokehGeo = new THREE.BufferGeometry();
  bokehGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  bokehGeo.setAttribute('aSize', new THREE.BufferAttribute(bSize, 1));
  bokehGeo.setAttribute('aPhase', new THREE.BufferAttribute(bPhase, 1));
  bokehGeo.setAttribute('aIsAmber', new THREE.BufferAttribute(bAmber, 1));

  return {
    edgeGeo,
    veilGeo,
    cyanChordGeo,
    amberChordGeo,
    cloudGeo,
    streamGeo,
    peripheralWebGeo,
    bokehGeo,
    cloudCount,
    bokehCount,
  };
}

/**
 * PROTOTYPE P4 — "NEURAL AURA"
 * Isolated synthesis combining both newly supplied visual references:
 * - Sculptural translucent feminine profile crafted from variable-density cyan/sapphire neural wireframe
 * - Restrained warm golden-amber synaptic firing network & luminous frontal cognitive cortex
 * - Organic posterior cranium dissolution into cosmic stardust particles & 36 flowing neural filaments
 * - Layered cinematic depth-of-field cyan & amber bokeh orbs with smooth cursor parallax
 * - Full 5-state interactive choreography (IDLE, LISTENING, THINKING, SPEAKING, ERROR)
 */
export function PrototypeNeuralAura() {
  const { size, viewport } = useThree();
  const data = useNeuralAuraData();

  const rootRef = useRef<THREE.Group>(null);
  const pivotRef = useRef<THREE.Group>(null);
  const bokehRef = useRef<THREE.Points>(null);
  const peripheralWebRef = useRef<THREE.LineSegments>(null);
  const eyeSparkLRef = useRef<THREE.Mesh>(null);
  const eyeSparkRRef = useRef<THREE.Mesh>(null);

  const blends = useRef({ listen: 0, think: 0, speak: 0, error: 0 });
  const blinkTimer = useRef(2.8);
  const blinkProg = useRef(0);

  const built = useMemo(() => {
    if (!data) return null;
    const geos = buildNeuralAuraGeometries(data);

    const baseUniforms = () => ({
      uTime: { value: 0 },
      uListen: { value: 0 },
      uThink: { value: 0 },
      uSpeak: { value: 0 },
      uError: { value: 0 },
      uVisualEnergy: { value: 0 },
    });

    const pixelRatio = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio, 1.75) : 1;

    const edgeMat = new THREE.ShaderMaterial({
      vertexShader: P4_SURFACE_EDGE_VERT,
      fragmentShader: P4_SURFACE_EDGE_FRAG,
      uniforms: { ...baseUniforms(), uOpacityScale: { value: 0.74 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const cyanChordMat = new THREE.ShaderMaterial({
      vertexShader: P4_CHORD_VERT,
      fragmentShader: P4_CHORD_FRAG,
      uniforms: { ...baseUniforms(), uIsAmber: { value: 0.0 }, uOpacityScale: { value: 0.40 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const amberChordMat = new THREE.ShaderMaterial({
      vertexShader: P4_CHORD_VERT,
      fragmentShader: P4_CHORD_FRAG,
      uniforms: { ...baseUniforms(), uIsAmber: { value: 1.0 }, uOpacityScale: { value: 0.56 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const cloudMat = new THREE.ShaderMaterial({
      vertexShader: P4_CLOUD_VERT,
      fragmentShader: P4_CLOUD_FRAG,
      uniforms: { ...baseUniforms(), uPixelRatio: { value: pixelRatio } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const streamMat = new THREE.ShaderMaterial({
      vertexShader: P4_STREAM_VERT,
      fragmentShader: P4_STREAM_FRAG,
      uniforms: baseUniforms(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const bokehMat = new THREE.ShaderMaterial({
      vertexShader: P4_BOKEH_VERT,
      fragmentShader: P4_BOKEH_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uListen: { value: 0 },
        uThink: { value: 0 },
        uSpeak: { value: 0 },
        uError: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const veilMat = new THREE.ShaderMaterial({
      vertexShader: P4_HOLLOW_VEIL_VERT,
      fragmentShader: P4_HOLLOW_VEIL_FRAG,
      uniforms: { uThink: { value: 0 }, uError: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    });

    // Subtle luminous ice-cyan ocular starlight whisper (no cartoonish target rings!)
    const eyeSparkMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#c8f9ff'),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const peripheralWebMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return {
      ...geos,
      edgeMat,
      cyanChordMat,
      amberChordMat,
      cloudMat,
      streamMat,
      bokehMat,
      veilMat,
      eyeSparkMat,
      peripheralWebMat,
    };
  }, [data]);

  useEffect(() => {
    return () => {
      if (!built) return;
      built.edgeGeo.dispose();
      built.veilGeo.dispose();
      built.cyanChordGeo.dispose();
      built.amberChordGeo.dispose();
      built.cloudGeo.dispose();
      built.streamGeo.dispose();
      built.peripheralWebGeo.dispose();
      built.bokehGeo.dispose();
      built.edgeMat.dispose();
      built.cyanChordMat.dispose();
      built.amberChordMat.dispose();
      built.cloudMat.dispose();
      built.streamMat.dispose();
      built.bokehMat.dispose();
      built.veilMat.dispose();
      built.eyeSparkMat.dispose();
      built.peripheralWebMat.dispose();
    };
  }, [built]);

  useFrame(({ clock, gl }, delta) => {
    if (!built) return;
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const { pointer, assistantState, reducedMotion, audioEnergy, audioEnergySource, qualityTier } =
      useExperienceStore.getState();

    blends.current.listen = THREE.MathUtils.lerp(blends.current.listen, assistantState === 'listening' ? 1 : 0, dt * 4.5);
    blends.current.think = THREE.MathUtils.lerp(blends.current.think, assistantState === 'thinking' ? 1 : 0, dt * 4.0);
    blends.current.speak = THREE.MathUtils.lerp(blends.current.speak, assistantState === 'speaking' ? 1 : 0, dt * 5.5);
    blends.current.error = THREE.MathUtils.lerp(blends.current.error, assistantState === 'error' ? 1 : 0, dt * 4.5);

    const { listen, think, speak, error } = blends.current;
    const { visualEnergy } = resolveNeuralAuraSpeechActivity(
      speak,
      listen,
      audioEnergy,
      audioEnergySource,
      t,
    );

    // Quality-tier adaptive particle density for smooth desktop & mobile frame rates
    const cloudRatio = qualityTier === 'high' ? 1.0 : qualityTier === 'medium' ? 0.72 : 0.45;
    const bokehRatio = qualityTier === 'high' ? 1.0 : qualityTier === 'medium' ? 0.65 : 0.35;
    built.cloudGeo.setDrawRange(0, Math.floor(built.cloudCount * cloudRatio));
    built.bokehGeo.setDrawRange(0, Math.floor(built.bokehCount * bokehRatio));

    // 1. Responsive heroic framing on left ~41.5% desktop stage & centered mobile hero
    if (rootRef.current) {
      const isDesktop = size.width >= 1024;
      const targetX = isDesktop ? -viewport.width * 0.272 : 0.02;
      const targetY = isDesktop ? 0.24 : 0.30;
      const baseScale = isDesktop
        ? Math.min(viewport.height * 0.288, viewport.width * 0.168)
        : Math.min(viewport.height * 0.256, viewport.width * 0.378);

      const floatY = reducedMotion ? 0 : Math.sin(t * 1.08) * 0.038;
      rootRef.current.position.x = THREE.MathUtils.lerp(rootRef.current.position.x, targetX, dt * 5);
      rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, targetY + floatY, dt * 5);
      rootRef.current.scale.setScalar(THREE.MathUtils.lerp(rootRef.current.scale.x, baseScale, dt * 5));
    }

    // 2. Sculptural 3/4-profile feminine poise echoing both supplied references + smooth cursor tracking
    if (pivotRef.current) {
      const isDesktop = size.width >= 1024;
      const baseYaw = isDesktop ? 1.06 : 0.78;
      const idleY = reducedMotion ? 0 : Math.sin(t * 0.42) * 0.055;
      const idleX = reducedMotion ? 0 : Math.cos(t * 0.34) * 0.018;
      const targetYaw = baseYaw + (reducedMotion ? 0 : pointer.x * 0.28 + idleY);
      const targetPitch = (reducedMotion ? 0 : -pointer.y * 0.15 + idleX) + listen * 0.04 + speak * Math.sin(t * 3.1) * 0.02;
      const targetRoll = think * (0.042 + Math.sin(t * 0.85) * 0.014);

      pivotRef.current.rotation.y = THREE.MathUtils.lerp(pivotRef.current.rotation.y, targetYaw, dt * 3.6);
      pivotRef.current.rotation.x = THREE.MathUtils.lerp(pivotRef.current.rotation.x, targetPitch, dt * 3.6);
      pivotRef.current.rotation.z = THREE.MathUtils.lerp(pivotRef.current.rotation.z, targetRoll, dt * 3.0);
    }

    // 3. Subtle depth-of-field bokeh & peripheral deep-space neural web parallax responding to cursor
    if (bokehRef.current) {
      const px = reducedMotion ? 0 : -pointer.x * 0.18;
      const py = reducedMotion ? 0 : -pointer.y * 0.12;
      bokehRef.current.position.x = THREE.MathUtils.lerp(bokehRef.current.position.x, px, dt * 2.5);
      bokehRef.current.position.y = THREE.MathUtils.lerp(bokehRef.current.position.y, py, dt * 2.5);
    }
    if (peripheralWebRef.current) {
      const wx = reducedMotion ? 0 : -pointer.x * 0.24;
      const wy = reducedMotion ? 0 : -pointer.y * 0.15;
      peripheralWebRef.current.position.x = THREE.MathUtils.lerp(peripheralWebRef.current.position.x, wx, dt * 2.2);
      peripheralWebRef.current.position.y = THREE.MathUtils.lerp(peripheralWebRef.current.position.y, wy, dt * 2.2);
      peripheralWebRef.current.rotation.y = reducedMotion ? 0 : Math.sin(t * 0.12) * 0.12;
      built.peripheralWebMat.opacity = 0.14 + think * 0.14 + listen * 0.08;
    }

    // 4. Whisper-delicate ocular starlight blink
    blinkTimer.current -= dt;
    if (blinkTimer.current <= 0) {
      blinkProg.current = 1.0;
      blinkTimer.current = 3.1 + (Math.sin(t * 10.9) * 0.5 + 0.5) * 3.5;
    }
    if (blinkProg.current > 0) {
      blinkProg.current = Math.max(0, blinkProg.current - dt * 6.5);
    }
    const blinkScale = reducedMotion ? 1.0 : Math.max(0.08, 1.0 - Math.sin(blinkProg.current * Math.PI) * 0.92);
    if (eyeSparkLRef.current && eyeSparkRRef.current) {
      eyeSparkLRef.current.scale.y = blinkScale;
      eyeSparkRRef.current.scale.y = blinkScale;
    }
    built.eyeSparkMat.color.set(error > 0.5 ? '#fda4af' : think > 0.5 ? '#fde68a' : '#c8f9ff');
    built.eyeSparkMat.opacity = 0.56 + listen * 0.22 + think * 0.20;

    // 5. Update GPU shader uniforms cleanly
    const timeVal = reducedMotion ? t * 0.15 : t;
    const pr = gl.getPixelRatio();

    for (const m of [built.edgeMat, built.cyanChordMat, built.amberChordMat, built.cloudMat, built.streamMat]) {
      m.uniforms.uTime.value = timeVal;
      m.uniforms.uListen.value = listen;
      m.uniforms.uThink.value = think;
      m.uniforms.uSpeak.value = speak;
      m.uniforms.uError.value = error;
      m.uniforms.uVisualEnergy.value = visualEnergy;
    }
    built.cloudMat.uniforms.uPixelRatio.value = pr;

    built.bokehMat.uniforms.uTime.value = timeVal;
    built.bokehMat.uniforms.uPixelRatio.value = pr;
    built.bokehMat.uniforms.uListen.value = listen;
    built.bokehMat.uniforms.uThink.value = think;
    built.bokehMat.uniforms.uSpeak.value = speak;
    built.bokehMat.uniforms.uError.value = error;

    built.veilMat.uniforms.uThink.value = think;
    built.veilMat.uniforms.uError.value = error;
  });

  if (!data || !built) return null;

  const [lx, ly, lz] = data.meta.eyeLeft;
  const [rx, ry, rz] = data.meta.eyeRight;

  return (
    <group ref={rootRef}>
      <NeuralAuraStateField />

      {/* Layer 6: Deep-space parallax peripheral neural web & soft cyan/amber optical bokeh */}
      <lineSegments ref={peripheralWebRef} geometry={built.peripheralWebGeo} material={built.peripheralWebMat} renderOrder={0} />
      <points ref={bokehRef} geometry={built.bokehGeo} material={built.bokehMat} renderOrder={1} />

      <group ref={pivotRef}>
        {/* Layer 1: Ultra-faint dark hollow Fresnel depth veil (no skin/solid look) */}
        <mesh geometry={built.veilGeo} material={built.veilMat} renderOrder={1} />

        {/* Layer 2: Variable-density dissolving cyan/sapphire profile lattice */}
        <lineSegments geometry={built.edgeGeo} material={built.edgeMat} renderOrder={2} />

        {/* Layer 3A: Internal sapphire/cyan synaptic chords */}
        <lineSegments geometry={built.cyanChordGeo} material={built.cyanChordMat} renderOrder={3} />

        {/* Layer 3B: Warm golden-amber cognitive cortex chords & spatial rays */}
        <lineSegments geometry={built.amberChordGeo} material={built.amberChordMat} renderOrder={3} />

        {/* Layer 4: 36 flowing dual-tone neural filaments streaming into negative space */}
        <lineSegments geometry={built.streamGeo} material={built.streamMat} renderOrder={3} />

        {/* Layer 5: Dissolving & reforming cosmic stardust particles */}
        <points geometry={built.cloudGeo} material={built.cloudMat} renderOrder={4} />

        {/* Subtle embedded ocular starlight whisper (no robotic bullseye rings) */}
        <mesh ref={eyeSparkLRef} position={[lx, ly, lz + 0.008]} material={built.eyeSparkMat} renderOrder={4}>
          <circleGeometry args={[0.015, 16]} />
        </mesh>
        <mesh ref={eyeSparkRRef} position={[rx, ry, rz + 0.008]} material={built.eyeSparkMat} renderOrder={4}>
          <circleGeometry args={[0.015, 16]} />
        </mesh>
      </group>
    </group>
  );
}

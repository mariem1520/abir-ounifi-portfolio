import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore } from '../../../store/useExperienceStore';
import { neuralSpeechState } from './speechArticulation';

const AURA_ARC_VERT = /* glsl */ `
  attribute float aAngle;

  uniform float uTime;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;
  uniform float uVisualEnergy;
  uniform float uSpeechHigh;
  uniform float uRingIdx;

  varying float vAngle;
  varying float vGlow;

  void main() {
    vAngle = aAngle;
    vec3 p = position;

    // LISTENING: crisp concentric waves converge inward, pulsing subtly with real microphone RMS
    float pull = uListen * (0.24 + uVisualEnergy * 0.14 + 0.08 * sin(uTime * 3.1 - uRingIdx * 1.2));
    p.xy *= (1.0 - pull);

    // SPEAKING: graceful acoustic contour ripples modulated cleanly by real speech energy + high-band fricatives
    float wave =
      sin(aAngle * 6.0 + uTime * 7.2 + uRingIdx * 1.6) * 0.55 +
      cos(aAngle * 11.0 - uTime * 9.4) * (0.30 + uSpeechHigh * 0.32) +
      sin(aAngle * 3.0 + uTime * 4.2) * 0.15;
    float speakDisp = uSpeak * (0.03 + uVisualEnergy * 0.082 + uSpeechHigh * 0.025) * (1.0 - uRingIdx * 0.16);
    p.xy *= (1.0 + wave * speakDisp);
    p.z += sin(aAngle * 5.0 - uTime * 5.0 + uRingIdx) * uSpeak * (0.045 + uVisualEnergy * 0.045);

    // THINKING: harmonic geometric breathing
    p.xy *= (1.0 + sin(aAngle * 8.0 + uTime * 3.8 + uRingIdx * 2.0) * uThink * 0.035);

    // ERROR: restrained calm damping oscillation
    p.xy *= (1.0 + sin(uTime * 2.2 - uRingIdx * 0.9) * uError * 0.02);

    vGlow = 0.5 + 0.5 * sin(aAngle * 3.0 - uTime * (1.9 + uThink * 3.4 + uSpeak * 3.8) + uRingIdx * 2.1);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const AURA_ARC_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;
  uniform float uSpeechHigh;
  uniform float uOpacity;

  varying float vAngle;
  varying float vGlow;

  void main() {
    vec3 colCyan   = vec3(0.04, 0.86, 1.00);
    vec3 colViolet = vec3(0.54, 0.34, 0.96);
    vec3 colAmber  = vec3(1.00, 0.72, 0.24);
    vec3 colRose   = vec3(0.95, 0.42, 0.72);
    vec3 colCoral  = vec3(0.98, 0.44, 0.46);

    float mixGrad = 0.5 + 0.5 * sin(vAngle * 2.0 + uTime * 0.7);
    vec3 col = mix(colCyan, colViolet, mixGrad * 0.45 + uThink * 0.25);
    // Warm amber spark accents ignite gracefully during THINKING!
    col = mix(col, colAmber, smoothstep(0.62, 0.96, vGlow) * (0.22 + uThink * 0.65) * (1.0 - uListen * 0.7));
    // Subtle rose + crystalline high-band harmonic highlight during SPEAKING
    col = mix(col, colRose, smoothstep(0.60, 0.95, vGlow) * uSpeak * (0.40 + uSpeechHigh * 0.38));
    col = mix(col, colCoral, uError * 0.90);

    // Fine optical segmentation in THINKING, sleek continuous waveforms in LISTENING & SPEAKING
    float dash = mix(1.0, smoothstep(0.24, 0.68, 0.5 + 0.5 * sin(vAngle * 20.0 - uTime * 5.0)), uThink * 0.82);
    float alpha = uOpacity * (0.40 + 0.60 * vGlow) * dash;
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Isolated spatial state field exclusively for Prototype P4 — NEURAL AURA.
 * Renders subtle cognitive-cortex halo glow, converging LISTENING waves & rays,
 * amber/cyan THINKING reorganization arcs, simulated/audio-driven SPEAKING contours,
 * and restrained warm coral ERROR stabilization.
 */
export function NeuralAuraStateField() {
  const groupRef = useRef<THREE.Group>(null);
  const raysRef = useRef<THREE.LineSegments>(null);
  const cortexGlowRef = useRef<THREE.Sprite>(null);

  const rings = useMemo(() => {
    const radii = [1.34, 1.62, 1.92];
    const segs = 144;
    return radii.map((radius, idx) => {
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array((segs + 1) * 3);
      const angles = new Float32Array(segs + 1);
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pos[i * 3] = Math.cos(a) * radius;
        pos[i * 3 + 1] = Math.sin(a) * radius * 1.05;
        pos[i * 3 + 2] = 0;
        angles[i] = a;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));

      const mat = new THREE.ShaderMaterial({
        vertexShader: AURA_ARC_VERT,
        fragmentShader: AURA_ARC_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uListen: { value: 0 },
          uThink: { value: 0 },
          uSpeak: { value: 0 },
          uError: { value: 0 },
          uVisualEnergy: { value: 0 },
          uSpeechHigh: { value: 0 },
          uRingIdx: { value: idx },
          uOpacity: { value: 0.08 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      return { geo, mat, line: new THREE.Line(geo, mat) };
    });
  }, []);

  // Converging neural attention rays for LISTENING & THINKING
  const rays = useMemo(() => {
    const count = 20;
    const pos = new Float32Array(count * 2 * 3);
    const col = new Float32Array(count * 2 * 3);
    const cIn = new THREE.Color('#38e8ff');
    const cOut = new THREE.Color('#1e3a8a');
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (i % 2) * 0.07;
      const r0 = 0.96 + (i % 3) * 0.08;
      const r1 = 1.92 + (i % 4) * 0.16;
      const zTilt = Math.sin(a * 2.0) * 0.3;
      pos[i * 6] = Math.cos(a) * r0;
      pos[i * 6 + 1] = Math.sin(a) * r0 - 0.12;
      pos[i * 6 + 2] = zTilt * 0.35;
      pos[i * 6 + 3] = Math.cos(a) * r1;
      pos[i * 6 + 4] = Math.sin(a) * r1 - 0.12;
      pos[i * 6 + 5] = zTilt;

      col[i * 6] = cIn.r;
      col[i * 6 + 1] = cIn.g;
      col[i * 6 + 2] = cIn.b;
      col[i * 6 + 3] = cOut.r * 0.15;
      col[i * 6 + 4] = cOut.g * 0.15;
      col[i * 6 + 5] = cOut.b * 0.15;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geo, mat };
  }, []);

  // Soft radial procedural glow texture for the restrained frontal-cortex cognitive spark (Ref 2!)
  const cortexSpriteMat = useMemo(() => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const c = size / 2;
      const g = ctx.createRadialGradient(c, c, 2, c, c, c);
      g.addColorStop(0.0, 'rgba(255, 240, 200, 0.95)');
      g.addColorStop(0.24, 'rgba(251, 191, 36, 0.48)');
      g.addColorStop(0.55, 'rgba(56, 189, 248, 0.16)');
      g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: new THREE.Color('#ffd075'),
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { tex, mat };
  }, []);

  useEffect(() => {
    return () => {
      rings.forEach((r) => {
        r.geo.dispose();
        r.mat.dispose();
      });
      rays.geo.dispose();
      rays.mat.dispose();
      cortexSpriteMat.tex.dispose();
      cortexSpriteMat.mat.dispose();
    };
  }, [rings, rays, cortexSpriteMat]);

  const blends = useRef({ listen: 0, think: 0, speak: 0, error: 0 });

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const { assistantState, audioEnergy, audioEnergySource, reducedMotion } =
      useExperienceStore.getState();

    blends.current.listen = THREE.MathUtils.lerp(blends.current.listen, assistantState === 'listening' ? 1 : 0, dt * 4.5);
    blends.current.think = THREE.MathUtils.lerp(blends.current.think, assistantState === 'thinking' ? 1 : 0, dt * 4.0);
    blends.current.speak = THREE.MathUtils.lerp(blends.current.speak, assistantState === 'speaking' ? 1 : 0, dt * 5.5);
    blends.current.error = THREE.MathUtils.lerp(blends.current.error, assistantState === 'error' ? 1 : 0, dt * 4.5);

    const { listen, think, speak, error } = blends.current;

    // Strictly separate real Web Audio FFT amplitude from simulated fallback cadence
    const hasLiveSpeechBand =
      neuralSpeechState.active &&
      (neuralSpeechState.mode === 'word-viseme-fft' ||
        neuralSpeechState.mode === 'spectral-fft' ||
        neuralSpeechState.mode === 'mic-fft');
    const hasLiveAudio = (audioEnergySource === 'live-audio' && audioEnergy > 0.001) || hasLiveSpeechBand;
    const simulatedCadence =
      !hasLiveAudio && speak > 0.02
        ? 0.44 + 0.34 * Math.sin(t * 7.2) + 0.22 * Math.cos(t * 11.4)
        : 0;
    const visualEnergy = hasLiveSpeechBand
      ? Math.max(audioEnergy, neuralSpeechState.rms)
      : hasLiveAudio
        ? audioEnergy
        : simulatedCadence;
    const speechHigh = hasLiveSpeechBand && speak > 0.02 ? neuralSpeechState.highBand : 0;

    rings.forEach((r, idx) => {
      const u = r.mat.uniforms;
      u.uTime.value = reducedMotion ? t * 0.15 : t;
      u.uListen.value = listen;
      u.uThink.value = think;
      u.uSpeak.value = speak;
      u.uError.value = error;
      u.uVisualEnergy.value = visualEnergy;
      u.uSpeechHigh.value = speechHigh;

      const idleBase = idx === 0 ? 0.06 : 0.02;
      const activeBoost =
        listen * (0.44 - idx * 0.08) +
        think * (0.42 - idx * 0.06) +
        speak * (0.50 - idx * 0.09) +
        error * (0.42 - idx * 0.08);
      u.uOpacity.value = Math.min(0.68, idleBase + activeBoost);

      const spin = reducedMotion ? 0 : 0.10 + think * 0.44 + listen * 0.16;
      r.line.rotation.x = 0.28 + idx * 0.36 + Math.sin(t * 0.34 + idx) * (0.12 + think * 0.24);
      r.line.rotation.y = -0.24 + idx * 0.40 + t * spin * (idx % 2 === 0 ? 1 : -1);
      r.line.rotation.z = t * (reducedMotion ? 0 : 0.05 + think * 0.22) * (idx === 1 ? -1 : 1);
    });

    if (raysRef.current) {
      rays.mat.opacity = listen * 0.38 + think * 0.14;
      const scale = 1.0 - listen * (0.14 + 0.05 * Math.sin(t * 3.3));
      raysRef.current.scale.setScalar(scale);
      raysRef.current.rotation.z = reducedMotion ? 0 : t * (0.07 + listen * 0.20);
    }

    // Restrained frontal-cortex cognitive halo: whisper in IDLE, radiant golden-amber burst in THINKING!
    if (cortexGlowRef.current) {
      const pulse = reducedMotion ? 1.0 : 0.90 + 0.10 * Math.sin(t * (1.8 + think * 3.8));
      const baseOp = 0.16 + think * 0.34 + speak * 0.10 - listen * 0.08;
      cortexSpriteMat.mat.opacity = Math.max(0.05, baseOp) * pulse;
      cortexSpriteMat.mat.color.set(error > 0.5 ? '#fb7185' : listen > 0.5 ? '#38bdf8' : '#ffd075');
      const sc = (0.76 + think * 0.34) * pulse;
      cortexGlowRef.current.scale.set(sc, sc, 1);
    }

    if (groupRef.current) {
      groupRef.current.position.y = -0.16;
    }
  });

  return (
    <group ref={groupRef}>
      {rings.map((r, i) => (
        <primitive key={i} object={r.line} />
      ))}
      <lineSegments ref={raysRef} geometry={rays.geo} material={rays.mat} renderOrder={2} />
      {/* Subtle cognitive-cortex ambient glow tucked inside the upper front cranium */}
      <sprite ref={cortexGlowRef} position={[0.08, 0.44, -0.05]} material={cortexSpriteMat.mat} renderOrder={1} />
    </group>
  );
}

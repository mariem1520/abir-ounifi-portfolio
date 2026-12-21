import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore } from '../../../store/useExperienceStore';

interface AbstractStateAuraProps {
  /** Subtle tint multiplier to complement each prototype's artistic personality */
  accentMode: 'cyan-lattice' | 'rose-constellation' | 'violet-filament';
}

const WAVE_RING_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uSpeak;
  uniform float uListen;
  uniform float uThink;
  uniform float uError;
  uniform float uAudio;
  uniform float uRingIndex;

  attribute float aAngle;

  varying float vGlow;
  varying float vAngle;

  void main() {
    vAngle = aAngle;
    vec3 p = position;

    // LISTENING: rings smoothly converge inward toward entity core with crisp concentric pulse
    float listenPull = uListen * (0.28 + 0.12 * sin(uTime * 3.2 - uRingIndex * 1.1));
    p.xy *= (1.0 - listenPull);

    // SPEAKING: radial luminous acoustic waveform responds dynamically to voice energy
    float voiceWave =
      sin(aAngle * 7.0 + uTime * 7.5 + uRingIndex * 1.4) * 0.55 +
      cos(aAngle * 13.0 - uTime * 9.8) * 0.30 +
      sin(aAngle * 3.0 + uTime * 4.4) * 0.15;
    float speakAmp = uSpeak * (0.045 + uAudio * 0.085) * (1.0 - uRingIndex * 0.15);
    float radialScale = 1.0 + voiceWave * speakAmp;
    p.xy *= radialScale;
    p.z += sin(aAngle * 5.0 - uTime * 5.2 + uRingIndex) * uSpeak * 0.06;

    // THINKING: geometric harmonic phase modulation
    float thinkRipple = sin(aAngle * 6.0 + uTime * 4.0 + uRingIndex * 2.1) * uThink * 0.04;
    p.xy *= (1.0 + thinkRipple);

    // ERROR: calm restrained stabilization pulse
    float errPulse = sin(uTime * 2.4 - uRingIndex * 0.9) * uError * 0.025;
    p.xy *= (1.0 + errPulse);

    vGlow = 0.5 + 0.5 * sin(aAngle * 4.0 - uTime * (2.2 + uThink * 3.5 + uSpeak * 4.0) + uRingIndex * 1.7);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const WAVE_RING_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uSpeak;
  uniform float uListen;
  uniform float uThink;
  uniform float uError;
  uniform float uOpacity;
  uniform vec3 uColorPrimary;
  uniform vec3 uColorSecondary;

  varying float vGlow;
  varying float vAngle;

  void main() {
    vec3 colCyan = uColorPrimary;
    vec3 colViolet = vec3(0.56, 0.36, 0.98);
    vec3 colRose = uColorSecondary;
    vec3 colCoral = vec3(0.98, 0.44, 0.48);

    float grad = 0.5 + 0.5 * sin(vAngle * 2.0 + uTime * 0.8);
    vec3 col = mix(colCyan, colViolet, grad * 0.55 + uThink * 0.35);
    col = mix(col, colRose, smoothstep(0.55, 0.95, vGlow) * (0.28 + uSpeak * 0.45));
    col = mix(col, colCoral, uError * 0.92);

    // Segmented neural light-dash feel during THINKING, smooth continuous waveforms in LISTENING/SPEAKING
    float dash = mix(1.0, smoothstep(0.22, 0.65, 0.5 + 0.5 * sin(vAngle * 18.0 - uTime * 5.2)), uThink * 0.85);
    float alpha = uOpacity * (0.45 + 0.55 * vGlow) * dash;
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Shared pure-geometry state aura surrounding each abstract digital intelligence prototype:
 * - IDLE: whisper-quiet ultra-faint orbital harmonic ring
 * - LISTENING: concentric luminous waves converging inward toward the core + radial inflow rays
 * - THINKING: rotating segmented geometric telemetry rings reorganizing smoothly
 * - SPEAKING: vibrant 3D synchronized acoustic waveform arcs pulsing around the voice axis
 * - ERROR: restrained warm coral harmonic containment ring
 */
export function AbstractStateAura({ accentMode }: AbstractStateAuraProps) {
  const groupRef = useRef<THREE.Group>(null);
  const raysRef = useRef<THREE.LineSegments>(null);

  const ringData = useMemo(() => {
    const radii = [1.28, 1.54, 1.82];
    const segments = 144;
    return radii.map((radius, rIdx) => {
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array((segments + 1) * 3);
      const angles = new Float32Array(segments + 1);
      for (let i = 0; i <= segments; i++) {
        const a = (i / segments) * Math.PI * 2;
        pos[i * 3] = Math.cos(a) * radius;
        pos[i * 3 + 1] = Math.sin(a) * radius * 1.06;
        pos[i * 3 + 2] = 0;
        angles[i] = a;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));

      const primary =
        accentMode === 'rose-constellation'
          ? new THREE.Color('#38bdf8')
          : accentMode === 'violet-filament'
            ? new THREE.Color('#22d3ee')
            : new THREE.Color('#00e5ff');
      const secondary =
        accentMode === 'rose-constellation'
          ? new THREE.Color('#f472b6')
          : accentMode === 'violet-filament'
            ? new THREE.Color('#c084fc')
            : new THREE.Color('#f472b6');

      const mat = new THREE.ShaderMaterial({
        vertexShader: WAVE_RING_VERT,
        fragmentShader: WAVE_RING_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uSpeak: { value: 0 },
          uListen: { value: 0 },
          uThink: { value: 0 },
          uError: { value: 0 },
          uAudio: { value: 0 },
          uRingIndex: { value: rIdx },
          uOpacity: { value: 0.14 },
          uColorPrimary: { value: primary },
          uColorSecondary: { value: secondary },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      return { geo, mat, line: new THREE.Line(geo, mat) };
    });
  }, [accentMode]);

  // 24 radial converging inflow filaments visible cleanly in LISTENING & subtly in THINKING
  const raysObj = useMemo(() => {
    const count = 24;
    const pos = new Float32Array(count * 2 * 3);
    const col = new Float32Array(count * 2 * 3);
    const cOuter = new THREE.Color('#1d4ed8');
    const cInner = new THREE.Color('#00e5ff');
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (i % 2) * 0.08;
      const rIn = 0.92 + (i % 3) * 0.08;
      const rOut = 1.85 + (i % 4) * 0.18;
      const zTilt = Math.sin(a * 2.0) * 0.35;
      pos[i * 6] = Math.cos(a) * rIn;
      pos[i * 6 + 1] = Math.sin(a) * rIn - 0.15;
      pos[i * 6 + 2] = zTilt * 0.4;
      pos[i * 6 + 3] = Math.cos(a) * rOut;
      pos[i * 6 + 4] = Math.sin(a) * rOut - 0.15;
      pos[i * 6 + 5] = zTilt;

      col[i * 6] = cInner.r;
      col[i * 6 + 1] = cInner.g;
      col[i * 6 + 2] = cInner.b;
      col[i * 6 + 3] = cOuter.r * 0.2;
      col[i * 6 + 4] = cOuter.g * 0.2;
      col[i * 6 + 5] = cOuter.b * 0.2;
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

  useEffect(() => {
    return () => {
      ringData.forEach((r) => {
        r.geo.dispose();
        r.mat.dispose();
      });
      raysObj.geo.dispose();
      raysObj.mat.dispose();
    };
  }, [ringData, raysObj]);

  const blends = useRef({ listen: 0, think: 0, speak: 0, error: 0 });

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const { assistantState, audioEnergy, reducedMotion } = useExperienceStore.getState();

    blends.current.listen = THREE.MathUtils.lerp(blends.current.listen, assistantState === 'listening' ? 1 : 0, dt * 4.5);
    blends.current.think = THREE.MathUtils.lerp(blends.current.think, assistantState === 'thinking' ? 1 : 0, dt * 4.0);
    blends.current.speak = THREE.MathUtils.lerp(blends.current.speak, assistantState === 'speaking' ? 1 : 0, dt * 5.5);
    blends.current.error = THREE.MathUtils.lerp(blends.current.error, assistantState === 'error' ? 1 : 0, dt * 4.5);

    const { listen, think, speak, error } = blends.current;
    const synthAudio = speak > 0.02
      ? Math.max(audioEnergy, 0.45 + 0.35 * Math.sin(t * 7.4) + 0.2 * Math.cos(t * 11.3))
      : 0;

    ringData.forEach((r, idx) => {
      const u = r.mat.uniforms;
      u.uTime.value = reducedMotion ? t * 0.15 : t;
      u.uListen.value = listen;
      u.uThink.value = think;
      u.uSpeak.value = speak;
      u.uError.value = error;
      u.uAudio.value = synthAudio;

      // Subtle in idle, vivid and unmistakable in listening / thinking / speaking / error!
      const idleBase = idx === 0 ? 0.08 : 0.03;
      const activeBoost =
        listen * (0.48 - idx * 0.08) +
        think * (0.42 - idx * 0.06) +
        speak * (0.58 - idx * 0.10) +
        error * (0.46 - idx * 0.09);
      u.uOpacity.value = Math.min(0.75, idleBase + activeBoost);

      // Gentle 3D orbital tilt per ring so rings feel sculptural & futuristic, not flat 2D circles
      const speed = reducedMotion ? 0 : 0.12 + think * 0.48 + listen * 0.18;
      r.line.rotation.x = 0.25 + idx * 0.38 + Math.sin(t * 0.35 + idx) * (0.14 + think * 0.28);
      r.line.rotation.y = -0.22 + idx * 0.42 + t * speed * (idx % 2 === 0 ? 1 : -1);
      r.line.rotation.z = t * (reducedMotion ? 0 : 0.06 + think * 0.25) * (idx === 1 ? -1 : 1);
    });

    if (raysRef.current) {
      raysObj.mat.opacity = listen * 0.42 + think * 0.14;
      const convergeScale = 1.0 - listen * (0.14 + 0.06 * Math.sin(t * 3.5));
      raysRef.current.scale.setScalar(convergeScale);
      raysRef.current.rotation.z = reducedMotion ? 0 : t * (0.08 + listen * 0.22);
    }

    if (groupRef.current) {
      groupRef.current.position.y = -0.18;
    }
  });

  return (
    <group ref={groupRef}>
      {ringData.map((r, i) => (
        <primitive key={i} object={r.line} />
      ))}
      <lineSegments ref={raysRef} geometry={raysObj.geo} material={raysObj.mat} renderOrder={2} />
    </group>
  );
}

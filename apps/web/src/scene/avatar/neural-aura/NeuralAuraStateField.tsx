import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore } from '../../../store/useExperienceStore';
import { neuralAuraAnimator } from './neuralAuraAnimator';

const AURA_ARC_VERT = /* glsl */ `
  attribute float aAngle;

  uniform float uTime;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;
  uniform float uVisualEnergy;
  uniform float uRingIdx;

  varying float vAngle;
  varying float vGlow;

  void main() {
    vAngle = aAngle;
    vec3 p = position;

    // LISTENING: gentle concentric wave pulls softly inward behind the head
    float pull = uListen * (0.14 + uVisualEnergy * 0.08 + 0.04 * sin(uTime * 2.6 - uRingIdx * 1.1));
    p.xy *= (1.0 - pull);

    // SPEAKING: restrained subtle acoustic breathing strictly behind the cranium (never crossing face!)
    float wave =
      sin(aAngle * 5.0 + uTime * 4.2 + uRingIdx * 1.4) * 0.55 +
      cos(aAngle * 8.0 - uTime * 5.6) * 0.30 +
      sin(aAngle * 3.0 + uTime * 2.8) * 0.15;
    float speakDisp = uSpeak * (0.014 + uVisualEnergy * 0.024) * (1.0 - uRingIdx * 0.18);
    p.xy *= (1.0 + wave * speakDisp);

    // THINKING: calm harmonic breathing
    p.xy *= (1.0 + sin(aAngle * 6.0 + uTime * 2.4 + uRingIdx * 1.8) * uThink * 0.018);

    // ERROR: restrained calm damping
    p.xy *= (1.0 + sin(uTime * 2.0 - uRingIdx * 0.9) * uError * 0.012);

    vGlow = 0.5 + 0.5 * sin(aAngle * 3.0 - uTime * (1.4 + uThink * 2.2 + uSpeak * 2.0) + uRingIdx * 2.1);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const AURA_ARC_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;
  uniform float uOpacity;

  varying float vAngle;
  varying float vGlow;

  void main() {
    vec3 colCyan   = vec3(0.04, 0.84, 1.00);
    vec3 colViolet = vec3(0.48, 0.30, 0.92);
    vec3 colAmber  = vec3(1.00, 0.72, 0.24);
    vec3 colRose   = vec3(0.92, 0.42, 0.70);
    vec3 colCoral  = vec3(0.98, 0.44, 0.46);

    float mixGrad = 0.5 + 0.5 * sin(vAngle * 2.0 + uTime * 0.5);
    vec3 col = mix(colCyan, colViolet, mixGrad * 0.45 + uThink * 0.22);
    col = mix(col, colAmber, smoothstep(0.68, 0.98, vGlow) * (0.16 + uThink * 0.52) * (1.0 - uListen * 0.7));
    col = mix(col, colRose, smoothstep(0.65, 0.96, vGlow) * uSpeak * 0.30);
    col = mix(col, colCoral, uError * 0.88);

    float dash = mix(1.0, smoothstep(0.28, 0.72, 0.5 + 0.5 * sin(vAngle * 18.0 - uTime * 3.6)), uThink * 0.75);
    float alpha = uOpacity * (0.38 + 0.62 * vGlow) * dash;
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Restrained rear-plane ambient state halo for Prototype P4 — NEURAL AURA.
 *
 * Reads synchronized state directly from `neuralAuraAnimator.getLatestFrame()` (no duplicate
 * animation loop) and stays softly behind the head (`z = -0.68`) so no orbital lines ever
 * cross in front of the face or distract from natural speech articulation.
 */
export function NeuralAuraStateField() {
  const groupRef = useRef<THREE.Group>(null);
  const raysRef = useRef<THREE.LineSegments>(null);
  const cortexGlowRef = useRef<THREE.Sprite>(null);

  const rings = useMemo(() => {
    const radii = [1.22, 1.44, 1.66];
    const segs = 128;
    return radii.map((radius, idx) => {
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array((segs + 1) * 3);
      const angles = new Float32Array(segs + 1);
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pos[i * 3] = Math.cos(a) * radius;
        pos[i * 3 + 1] = Math.sin(a) * radius * 1.04;
        pos[i * 3 + 2] = -0.68 - idx * 0.14;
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
          uRingIdx: { value: idx },
          uOpacity: { value: 0.04 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      return { geo, mat, line: new THREE.Line(geo, mat) };
    });
  }, []);

  // Restrained rear attention rays visible gently during LISTENING & THINKING
  const rays = useMemo(() => {
    const count = 16;
    const pos = new Float32Array(count * 2 * 3);
    const col = new Float32Array(count * 2 * 3);
    const cIn = new THREE.Color('#38e8ff');
    const cOut = new THREE.Color('#1e3a8a');
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (i % 2) * 0.07;
      const r0 = 1.02 + (i % 3) * 0.08;
      const r1 = 1.68 + (i % 4) * 0.12;
      pos[i * 6] = Math.cos(a) * r0;
      pos[i * 6 + 1] = Math.sin(a) * r0 - 0.12;
      pos[i * 6 + 2] = -0.72;
      pos[i * 6 + 3] = Math.cos(a) * r1;
      pos[i * 6 + 4] = Math.sin(a) * r1 - 0.12;
      pos[i * 6 + 5] = -0.82;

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

  const cortexSpriteMat = useMemo(() => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const c = size / 2;
      const g = ctx.createRadialGradient(c, c, 2, c, c, c);
      g.addColorStop(0.0, 'rgba(255, 240, 200, 0.92)');
      g.addColorStop(0.24, 'rgba(251, 191, 36, 0.44)');
      g.addColorStop(0.55, 'rgba(56, 189, 248, 0.14)');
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
      opacity: 0.14,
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

  useFrame(() => {
    const { reducedMotion } = useExperienceStore.getState();
    const f = neuralAuraAnimator.getLatestFrame();
    const t = f.timeVal;
    const { listen, think, activeSpeak: speak, error, filamentEnergy } = f;

    rings.forEach((r, idx) => {
      const u = r.mat.uniforms;
      u.uTime.value = t;
      u.uListen.value = listen;
      u.uThink.value = think;
      u.uSpeak.value = speak;
      u.uError.value = error;
      u.uVisualEnergy.value = filamentEnergy;

      // Whisper-subtle atmospheric depth behind the head — NEVER loud distracting orbital hoops!
      const idleBase = idx === 0 ? 0.032 : 0.012;
      const activeBoost =
        listen * (0.16 - idx * 0.04) +
        think * (0.13 - idx * 0.03) +
        speak * (0.085 - idx * 0.025) +
        error * (0.14 - idx * 0.03);
      u.uOpacity.value = Math.min(0.22, idleBase + activeBoost);

      // Keep rings strictly planar behind the cranium (max ±0.06 rad tilt) so none cross the face
      r.line.rotation.x = reducedMotion ? 0 : Math.sin(t * 0.24 + idx) * 0.05;
      r.line.rotation.y = reducedMotion ? 0 : Math.cos(t * 0.20 + idx * 1.3) * 0.06;
      r.line.rotation.z = reducedMotion ? 0 : t * (0.02 + think * 0.08) * (idx === 1 ? -1 : 1);
    });

    if (raysRef.current) {
      rays.mat.opacity = listen * 0.22 + think * 0.08;
      const scale = 1.0 - listen * (0.10 + 0.03 * Math.sin(t * 2.8));
      raysRef.current.scale.setScalar(scale);
      raysRef.current.rotation.z = reducedMotion ? 0 : t * (0.04 + listen * 0.12);
    }

    if (cortexGlowRef.current) {
      const pulse = reducedMotion ? 1.0 : 0.92 + 0.08 * Math.sin(t * (1.6 + think * 3.0));
      const baseOp = 0.14 + think * 0.26 + speak * 0.04 - listen * 0.06;
      cortexSpriteMat.mat.opacity = Math.max(0.04, baseOp) * pulse;
      cortexSpriteMat.mat.color.set(error > 0.5 ? '#fb7185' : listen > 0.5 ? '#38bdf8' : '#ffd075');
      const sc = (0.72 + think * 0.28) * pulse;
      cortexGlowRef.current.scale.set(sc, sc, 1);
    }

    if (groupRef.current) {
      groupRef.current.position.y = -0.14;
    }
  });

  return (
    <group ref={groupRef}>
      {rings.map((r, i) => (
        <primitive key={i} object={r.line} />
      ))}
      <lineSegments ref={raysRef} geometry={rays.geo} material={rays.mat} renderOrder={0} />
      <sprite ref={cortexGlowRef} position={[0.06, 0.42, -0.25]} material={cortexSpriteMat.mat} renderOrder={1} />
    </group>
  );
}

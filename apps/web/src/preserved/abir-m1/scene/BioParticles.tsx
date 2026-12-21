import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePortfolioStore } from '../store/usePortfolioStore';

const PARTICLE_VERTEX = /* glsl */ `
  attribute float aScale;
  attribute float aPhase;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uSpeed;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;

    vec3 pos = position;
    float wave = uTime * uSpeed + aPhase;
    pos.x += sin(wave * 0.72 + pos.y * 0.6) * 0.24;
    pos.y += cos(wave * 0.58 + pos.x * 0.5) * 0.22;
    pos.z += sin(wave * 0.45 + aPhase) * 0.18;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.55 + 0.45 * sin(wave * 1.45);
    vAlpha = twinkle * smoothstep(-10.0, -2.0, mvPosition.z);

    gl_PointSize = aScale * uPixelRatio * (180.0 / max(-mvPosition.z, 1.5));
  }
`;

const PARTICLE_FRAGMENT = /* glsl */ `
  precision mediump float;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 d = gl_PointCoord - vec2(0.5);
    float r = length(d);
    if (r > 0.5) discard;

    // Soft fluorescence microscopy bokeh falloff
    float softGlow = exp(-r * r * 14.0);
    float core = smoothstep(0.28, 0.0, r) * 0.55;
    float alpha = (softGlow * 0.65 + core) * vAlpha * 0.72;

    gl_FragColor = vec4(vColor, alpha);
  }
`;

const MAX_PARTICLES = 110;

export function BioParticles() {
  const qualityTier = usePortfolioStore((s) => s.qualityTier);
  const pointsRef = useRef<THREE.Points>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const activeCount = qualityTier === 'high' ? 110 : qualityTier === 'medium' ? 60 : 28;

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(MAX_PARTICLES * 3);
    const scales = new Float32Array(MAX_PARTICLES);
    const phases = new Float32Array(MAX_PARTICLES);
    const colors = new Float32Array(MAX_PARTICLES * 3);

    const palette = [
      new THREE.Color('#22D3EE'), // Luminous Cyan
      new THREE.Color('#60A5FA'), // Electric Blue
      new THREE.Color('#A78BFA'), // Neural Violet
      new THREE.Color('#F472B6'), // Subtle Pink
    ];

    // Deterministic seeded distribution for reproducible visual aesthetics
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < MAX_PARTICLES; i++) {
      // Slightly denser near the left 3D assistant stage, sparse across the full atmosphere
      const biasLeft = rand() < 0.58;
      const x = biasLeft ? -4.2 + rand() * 4.4 : -6.2 + rand() * 12.4;
      const y = -3.8 + rand() * 7.6;
      const z = -1.2 - rand() * 4.8;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      scales[i] = 0.28 + rand() * 0.72;
      phases[i] = rand() * Math.PI * 2;

      const pick = rand();
      const color =
        pick < 0.44
          ? palette[0]
          : pick < 0.74
            ? palette[1]
            : pick < 0.91
              ? palette[2]
              : palette[3];

      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSpeed: { value: 0.42 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio, 1.75) : 1 },
    }),
    [],
  );

  useFrame(({ gl }, delta) => {
    const mat = matRef.current;
    const pts = pointsRef.current;
    if (!mat || !pts) return;

    const { assistantState, pointer, reducedMotion } = usePortfolioStore.getState();
    const clampedDelta = Math.min(delta, 0.05);

    const targetSpeed = reducedMotion
      ? 0.08
      : assistantState === 'thinking'
        ? 0.95
        : assistantState === 'speaking'
          ? 0.75
          : assistantState === 'listening'
            ? 0.62
            : 0.38;

    mat.uniforms.uSpeed.value = THREE.MathUtils.lerp(mat.uniforms.uSpeed.value, targetSpeed, clampedDelta * 3);
    mat.uniforms.uTime.value += clampedDelta;
    mat.uniforms.uPixelRatio.value = gl.getPixelRatio();

    // Gentle parallax drift
    pts.rotation.y = THREE.MathUtils.lerp(pts.rotation.y, pointer.x * 0.06, clampedDelta * 2.5);
    pts.rotation.x = THREE.MathUtils.lerp(pts.rotation.x, -pointer.y * 0.04, clampedDelta * 2.5);
    geometry.setDrawRange(0, activeCount);
  });

  return (
    <points ref={pointsRef} geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={matRef}
        vertexShader={PARTICLE_VERTEX}
        fragmentShader={PARTICLE_FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

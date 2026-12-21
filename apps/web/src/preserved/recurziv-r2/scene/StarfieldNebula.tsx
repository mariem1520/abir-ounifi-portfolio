import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore } from '../store/useExperienceStore';

const NEBULA_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * Obsidian cosmic backdrop with subtle deep-violet/indigo radial nebula glow
 * positioned behind the 3D wireframe head (matching verified live Recurziv contrast).
 */
const NEBULA_FRAG = /* glsl */ `
  precision mediump float;
  varying vec2 vUv;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uHeadCenter;
  uniform vec2 uMouse;
  uniform float uSpeaking;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);

    vec2 p = uv - uHeadCenter - uMouse * vec2(0.02, 0.015);
    p.x *= aspect;

    // Subtle organic nebula modulation
    float n1 = noise(p * 2.4 + vec2(uTime * 0.05, -uTime * 0.04));
    float n2 = noise(p * 4.8 - vec2(uTime * 0.03, uTime * 0.06));
    float cloud = n1 * 0.65 + n2 * 0.35;

    // Primary pitch-dark cosmic void
    vec3 colVoid = vec3(0.012, 0.018, 0.045);    // #03050c
    vec3 colIndigo = vec3(0.115, 0.085, 0.340);  // Deep indigo
    vec3 colViolet = vec3(0.285, 0.110, 0.485);  // Subtle violet haze behind lower face/edges
    vec3 colCyanHint = vec3(0.015, 0.240, 0.360);

    // Lower-right / perimeter violet cloud matching live Recurziv reference (tighter radius keeps deep obsidian void!)
    float distCenter = length(p);
    float distLower = length(p - vec2(0.05, -0.14));
    float distUpperLeft = length(p - vec2(-0.16, 0.10));

    float indigoHalo = exp(-distCenter * distCenter * 6.5) * (0.45 + 0.35 * cloud);
    float violetCloud = exp(-distLower * distLower * 7.8) * (0.42 + 0.45 * cloud);
    float upperViolet = exp(-distUpperLeft * distUpperLeft * 9.2) * (0.16 + 0.25 * cloud);
    float cyanCore = exp(-distCenter * distCenter * 10.5) * (0.12 + uSpeaking * 0.16);

    vec3 color = colVoid;
    color += colIndigo * indigoHalo * 0.50;
    color += colViolet * (violetCloud * 0.44 + upperViolet * 0.20);
    color += colCyanHint * cyanCore;

    // Gentle right-edge subtle indigo nebula whisper near right viewport margin
    float farRightDist = length((uv - vec2(0.98, 0.12)) * vec2(aspect, 1.0));
    color += colViolet * exp(-farRightDist * farRightDist * 9.0) * 0.18 * cloud;

    // Dither against 8-bit dark banding
    float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    color += (dither - 0.5) * 0.004;

    gl_FragColor = vec4(color, 1.0);
  }
`;

const STAR_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float twinkle = 0.58 + 0.42 * sin(uTime * (0.7 + fract(aPhase) * 1.1) + aPhase * 6.2831);
    vAlpha = twinkle;
    gl_PointSize = aSize * uPixelRatio * (165.0 / max(-mvPos.z, 2.0));
  }
`;

const STAR_FRAG = /* glsl */ `
  precision mediump float;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 d = gl_PointCoord - vec2(0.5);
    float r = length(d);
    if (r > 0.5) discard;

    float core = smoothstep(0.26, 0.0, r);
    float halo = exp(-r * r * 14.0) * 0.68;
    float alpha = (core * 0.92 + halo) * vAlpha * 0.92;
    gl_FragColor = vec4(vColor, alpha);
  }
`;

const MAX_STARS = 820;

export function StarfieldNebula() {
  const { size } = useThree();
  const qualityTier = useExperienceStore((s) => s.qualityTier);
  const nebulaMatRef = useRef<THREE.ShaderMaterial>(null);
  const starMatRef = useRef<THREE.ShaderMaterial>(null);
  const starPointsRef = useRef<THREE.Points>(null);

  const activeStarCount = qualityTier === 'high' ? 820 : qualityTier === 'medium' ? 480 : 240;

  const nebulaUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(size.width, size.height) },
      uHeadCenter: { value: new THREE.Vector2(0.21, 0.50) },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uSpeaking: { value: 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const starGeometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(MAX_STARS * 3);
    const sizes = new Float32Array(MAX_STARS);
    const phases = new Float32Array(MAX_STARS);
    const colors = new Float32Array(MAX_STARS * 3);

    const palette = [
      new THREE.Color('#dcecff'), // Crisp ice-white
      new THREE.Color('#9ecbff'), // Cool star blue
      new THREE.Color('#c8b6ff'), // Soft lavender tint
      new THREE.Color('#7be8ff'), // Faint cyan glint
    ];

    let seed = 88421;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < MAX_STARS; i++) {
      positions[i * 3] = -9.5 + rand() * 19.0;
      positions[i * 3 + 1] = -5.8 + rand() * 11.6;
      positions[i * 3 + 2] = -2.2 - rand() * 7.5;

      // Mix of crisp pinpricks and occasional slightly brighter bokeh stars
      const bright = rand() > 0.86;
      sizes[i] = bright ? 0.34 + rand() * 0.28 : 0.14 + rand() * 0.18;
      phases[i] = rand() * 10.0;

      const pick = rand();
      const c =
        pick < 0.56 ? palette[0] : pick < 0.78 ? palette[1] : pick < 0.92 ? palette[2] : palette[3];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  const starUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio, 1.75) : 1 },
    }),
    [],
  );

  useFrame(({ gl }, delta) => {
    const dt = Math.min(delta, 0.05);
    const { pointer, assistantState, reducedMotion } = useExperienceStore.getState();

    const isDesktop = size.width >= 1024;
    const targetCenterX = isDesktop ? 0.21 : 0.50;
    const targetCenterY = isDesktop ? 0.50 : 0.53;

    if (nebulaMatRef.current) {
      nebulaMatRef.current.uniforms.uTime.value += reducedMotion ? dt * 0.15 : dt;
      nebulaMatRef.current.uniforms.uResolution.value.set(size.width, size.height);
      nebulaMatRef.current.uniforms.uHeadCenter.value.x = THREE.MathUtils.lerp(
        nebulaMatRef.current.uniforms.uHeadCenter.value.x,
        targetCenterX,
        dt * 4,
      );
      nebulaMatRef.current.uniforms.uHeadCenter.value.y = THREE.MathUtils.lerp(
        nebulaMatRef.current.uniforms.uHeadCenter.value.y,
        targetCenterY,
        dt * 4,
      );
      nebulaMatRef.current.uniforms.uMouse.value.x = THREE.MathUtils.lerp(
        nebulaMatRef.current.uniforms.uMouse.value.x,
        pointer.x,
        dt * 3,
      );
      nebulaMatRef.current.uniforms.uMouse.value.y = THREE.MathUtils.lerp(
        nebulaMatRef.current.uniforms.uMouse.value.y,
        pointer.y,
        dt * 3,
      );
      nebulaMatRef.current.uniforms.uSpeaking.value = THREE.MathUtils.lerp(
        nebulaMatRef.current.uniforms.uSpeaking.value,
        assistantState === 'speaking' ? 1 : 0,
        dt * 4,
      );
    }

    if (starMatRef.current && starPointsRef.current) {
      starMatRef.current.uniforms.uTime.value += reducedMotion ? dt * 0.15 : dt;
      starMatRef.current.uniforms.uPixelRatio.value = gl.getPixelRatio();

      // Subtle starfield parallax matching verified Recurziv cursor response
      starPointsRef.current.position.x = THREE.MathUtils.lerp(
        starPointsRef.current.position.x,
        -pointer.x * 0.22,
        dt * 2.4,
      );
      starPointsRef.current.position.y = THREE.MathUtils.lerp(
        starPointsRef.current.position.y,
        -pointer.y * 0.16,
        dt * 2.4,
      );
      starGeometry.setDrawRange(0, activeStarCount);
    }
  });

  return (
    <>
      <mesh frustumCulled={false} renderOrder={-20}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial
          ref={nebulaMatRef}
          vertexShader={NEBULA_VERT}
          fragmentShader={NEBULA_FRAG}
          uniforms={nebulaUniforms}
          depthWrite={false}
          depthTest={false}
        />
      </mesh>

      <points ref={starPointsRef} geometry={starGeometry} frustumCulled={false} renderOrder={-10}>
        <shaderMaterial
          ref={starMatRef}
          vertexShader={STAR_VERT}
          fragmentShader={STAR_FRAG}
          uniforms={starUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </>
  );
}

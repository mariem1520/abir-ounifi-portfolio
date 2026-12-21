import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { usePortfolioStore, type AssistantState } from '../store/usePortfolioStore';

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform vec2 uFocusCenter;
  uniform float uFlowSpeed;
  uniform float uStateListening;
  uniform float uStateThinking;
  uniform float uStateSpeaking;
  uniform float uAudioEnergy;
  uniform float uOctaves;

  // Compact 2D Simplex Noise
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(
      0.211324865405187,
      0.366025403784439,
     -0.577350269189626,
      0.024390243902439
    );
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  // Smooth low-frequency fluid silk FBM (avoids muddy high-frequency cloud noise)
  float smoothFbm(vec2 p) {
    float val = 0.0;
    float amp = 0.58;
    mat2 rot = mat2(0.84, 0.54, -0.54, 0.84);
    for (int i = 0; i < 3; i++) {
      if (float(i) >= uOctaves) break;
      val += amp * snoise(p);
      p = rot * p * 1.55 + vec2(0.23, -0.19);
      amp *= 0.45;
    }
    return val;
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);

    // Coordinates anchored on the persistent 3D assistant stage focal point
    vec2 p = (uv - uFocusCenter);
    p.x *= aspect;

    vec2 parallax = uMouse * vec2(0.065, 0.045);
    vec2 stageP = p - parallax * 0.42;
    float dist = length(stageP);
    float angle = atan(stageP.y, stageP.x);

    float t = uTime;

    // Broad, velvety liquid-silk domain warping (Meta AI luminous fluid feel)
    vec2 q = stageP * 0.72;
    vec2 flowA = vec2(
      smoothFbm(q + vec2(t * 0.14, -t * 0.10)),
      smoothFbm(q + vec2(-t * 0.11 + 2.4, t * 0.13 + 1.3))
    );
    float silkField = smoothFbm(q * 0.95 + flowA * (0.85 + uStateThinking * 0.25));

    // Organic ribbon bands sweeping smoothly behind the stage
    float ribbonWave = sin(stageP.x * 2.1 - stageP.y * 1.35 + silkField * 2.8 + t * 0.45);
    float ribbonCore = exp(-pow(ribbonWave, 2.0) * 5.2);
    float secondaryWave = cos(stageP.x * 1.4 + stageP.y * 2.0 - silkField * 2.2 - t * 0.32);
    float secondaryRibbon = exp(-pow(secondaryWave, 2.0) * 6.5);

    // Sculpted Meta AI liquid-glass ring & radiant core around the assistant focal area
    float organicRadius =
      0.275
      + 0.018 * sin(angle * 2.0 + t * 0.85 + silkField * 1.8)
      + 0.012 * cos(angle * 3.0 - t * 0.65)
      + uAudioEnergy * 0.028;

    float ringDelta = abs(dist - organicRadius);
    float liquidRingSharp = exp(-ringDelta * ringDelta * (210.0 - uStateListening * 60.0));
    float liquidRingSoft = exp(-ringDelta * ringDelta * 26.0);
    float innerMist = exp(-dist * dist * (4.4 - uAudioEnergy * 0.8));

    // Iridescent angular color sweep along the liquid-glass ring
    float ringPhase = angle + silkField * 1.65 + t * (0.45 + uStateThinking * 0.55);
    float cyanWeight = 0.5 + 0.5 * sin(ringPhase);
    float violetWeight = 0.5 + 0.5 * sin(ringPhase + 2.15);
    float pinkWeight = pow(0.5 + 0.5 * sin(ringPhase + 4.35), 1.8);

    // Rich deep navy / midnight-blue foundation (preserves luxury dark contrast)
    vec3 colVoid     = vec3(0.012, 0.024, 0.064); // #030610
    vec3 colMidnight = vec3(0.026, 0.056, 0.145); // #070E25
    vec3 colSapphire = vec3(0.110, 0.375, 0.945); // #1C60F1
    vec3 colCyan     = vec3(0.080, 0.840, 0.960); // #14D6F5
    vec3 colViolet   = vec3(0.505, 0.295, 0.965); // #814BF6
    vec3 colPink     = vec3(0.945, 0.305, 0.635); // #F14EA2

    // Velvety dark backdrop gradient
    vec3 color = mix(colVoid, colMidnight, exp(-dist * dist * 1.15) * 0.85);

    // Soft atmospheric fluid ribbons with restrained intensity so deep navy dominates
    float stageEnvelope = exp(-dist * dist * 0.95);
    color += colSapphire * ribbonCore * (0.20 + uStateListening * 0.08) * (0.35 + stageEnvelope * 0.65);
    color += colViolet * secondaryRibbon * (0.14 + uStateThinking * 0.22) * (0.3 + stageEnvelope * 0.7);
    color += colCyan * ribbonCore * smoothstep(0.05, 0.85, silkField + 0.35) * (0.12 + uStateListening * 0.14) * stageEnvelope;
    color += colPink * secondaryRibbon * pinkWeight * (0.045 + uStateSpeaking * 0.11 + uStateThinking * 0.03) * stageEnvelope;

    // Focal Meta AI liquid-glass ring & soft radial illumination behind digital human
    vec3 ringColor =
      colSapphire * 0.42
      + colCyan * (0.48 * cyanWeight + uStateListening * 0.34)
      + colViolet * (0.42 * violetWeight + uStateThinking * 0.42)
      + colPink * (0.24 * pinkWeight + uStateSpeaking * 0.36);

    color += mix(colSapphire, colCyan, 0.45 + uStateListening * 0.35) * innerMist * (0.14 + uAudioEnergy * 0.14);
    color += ringColor * liquidRingSoft * (0.16 + uStateThinking * 0.08 + uStateSpeaking * 0.09 + uAudioEnergy * 0.12);
    color += (ringColor * 1.05 + vec3(0.10, 0.14, 0.20)) * liquidRingSharp * (0.26 + uStateListening * 0.18 + uStateSpeaking * 0.14 + uAudioEnergy * 0.18);

    // Calm darkening veil beneath the right glass workspace for effortless typography contrast
    float rightVeil = smoothstep(0.28, 0.92, uv.x);
    color = mix(color, colVoid * 1.12 + color * 0.28, rightVeil * 0.58);

    // Subtle specular vignette & filmic ACES-style curve preserving true midnight blacks
    float edgeVignette = smoothstep(1.65, 0.25, length((uv - 0.5) * vec2(aspect, 1.0)));
    color *= 0.82 + 0.18 * edgeVignette;
    color = (color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14);

    // Micro-dither to eliminate 8-bit dark gradient banding
    float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    color += (dither - 0.5) * 0.005;

    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`;

function getTargetStateWeights(state: AssistantState) {
  return {
    listening: state === 'listening' ? 1 : 0,
    thinking: state === 'thinking' ? 1 : 0,
    speaking: state === 'speaking' ? 1 : 0,
    speed:
      state === 'thinking'
        ? 0.58
        : state === 'speaking'
          ? 0.46
          : state === 'listening'
            ? 0.38
            : 0.24,
  };
}

export function FluidAtmosphereShader() {
  const { size } = useThree();
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const timeAccumRef = useRef(0);
  const smoothMouseRef = useRef(new THREE.Vector2(0, 0));

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(size.width, size.height) },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uFocusCenter: { value: new THREE.Vector2(0.22, 0.51) },
      uFlowSpeed: { value: 0.24 },
      uStateListening: { value: 0 },
      uStateThinking: { value: 0 },
      uStateSpeaking: { value: 0 },
      uAudioEnergy: { value: 0 },
      uOctaves: { value: 3.0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((_, delta) => {
    const mat = materialRef.current;
    if (!mat) return;

    const clampedDelta = Math.min(delta, 0.05);
    const { assistantState, pointer, qualityTier, reducedMotion, audioEnergy } =
      usePortfolioStore.getState();

    const targets = getTargetStateWeights(assistantState);
    const lerpRate = Math.min(1, clampedDelta * 3.4);

    mat.uniforms.uResolution.value.set(size.width, size.height);

    const isDesktop = size.width >= 1024;
    const targetCenterX = isDesktop ? 0.22 : 0.5;
    const targetCenterY = isDesktop ? 0.51 : 0.77;
    mat.uniforms.uFocusCenter.value.x = THREE.MathUtils.lerp(
      mat.uniforms.uFocusCenter.value.x,
      targetCenterX,
      lerpRate,
    );
    mat.uniforms.uFocusCenter.value.y = THREE.MathUtils.lerp(
      mat.uniforms.uFocusCenter.value.y,
      targetCenterY,
      lerpRate,
    );

    smoothMouseRef.current.x = THREE.MathUtils.lerp(smoothMouseRef.current.x, pointer.x, lerpRate);
    smoothMouseRef.current.y = THREE.MathUtils.lerp(smoothMouseRef.current.y, pointer.y, lerpRate);
    mat.uniforms.uMouse.value.copy(smoothMouseRef.current);

    mat.uniforms.uFlowSpeed.value = THREE.MathUtils.lerp(
      mat.uniforms.uFlowSpeed.value,
      reducedMotion ? 0.06 : targets.speed,
      lerpRate,
    );

    timeAccumRef.current += clampedDelta * mat.uniforms.uFlowSpeed.value * 2.1;
    mat.uniforms.uTime.value = timeAccumRef.current;

    mat.uniforms.uStateListening.value = THREE.MathUtils.lerp(
      mat.uniforms.uStateListening.value,
      targets.listening,
      lerpRate,
    );
    mat.uniforms.uStateThinking.value = THREE.MathUtils.lerp(
      mat.uniforms.uStateThinking.value,
      targets.thinking,
      lerpRate,
    );
    mat.uniforms.uStateSpeaking.value = THREE.MathUtils.lerp(
      mat.uniforms.uStateSpeaking.value,
      targets.speaking,
      lerpRate,
    );

    const simulatedEnergy =
      assistantState === 'speaking'
        ? 0.30 + 0.18 * Math.sin(timeAccumRef.current * 5.0) * Math.cos(timeAccumRef.current * 2.8)
        : assistantState === 'listening'
          ? 0.20 + 0.08 * Math.sin(timeAccumRef.current * 3.6)
          : 0.0;

    const effectiveEnergy = Math.max(audioEnergy, simulatedEnergy);
    mat.uniforms.uAudioEnergy.value = THREE.MathUtils.lerp(
      mat.uniforms.uAudioEnergy.value,
      effectiveEnergy,
      Math.min(1, clampedDelta * 6.0),
    );

    mat.uniforms.uOctaves.value = qualityTier === 'high' ? 3.0 : qualityTier === 'medium' ? 2.0 : 1.0;
  });

  return (
    <mesh frustumCulled={false} renderOrder={-10}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        uniforms={uniforms}
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
}

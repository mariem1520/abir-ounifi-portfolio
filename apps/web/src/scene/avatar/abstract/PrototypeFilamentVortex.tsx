import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore } from '../../../store/useExperienceStore';
import { useAbstractTopology, type AbstractTopologyData } from './useAbstractTopology';
import { AbstractStateAura } from './AbstractStateAura';

/* -------------------------------------------------------------------------- */
/* Custom GPU Shaders — Prototype 3: Sculptural Flowing Filament Entity       */
/* ZERO triangular mesh: 48 optical iso-contours + 11 meridians + cloud       */
/* -------------------------------------------------------------------------- */

const STREAMLINE_VERT = /* glsl */ `
  attribute float aAlong;
  attribute float aCurveId;

  uniform float uTime;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;
  uniform float uAudio;
  uniform float uIsMeridian;

  varying float vAlong;
  varying float vCurveId;
  varying float vPhoton;
  varying float vY;
  varying float vZ;
  varying float vVocal;

  void main() {
    vec3 p = position;

    // Gentle living optical-fiber breathing
    float breath = sin(uTime * 1.2 + p.y * 2.4 + aCurveId * 3.14) * 0.008;
    p.xz *= (1.0 + breath);

    // LISTENING: streamlines converge crisply inward with centered harmonic focus
    float listenFocus = uListen * (0.045 + 0.02 * sin(uTime * 3.4 - p.y * 4.0));
    p.xz *= (1.0 - listenFocus);

    // THINKING: alternating sculptural ribbons counter-phase & reorganize gracefully!
    float parity = mod(floor(aCurveId * 48.0), 2.0) * 2.0 - 1.0;
    float thinkAngle = uThink * parity * sin(uTime * 2.2 + aCurveId * 6.2831) * 0.075 * (1.0 - uIsMeridian);
    float cs = cos(thinkAngle);
    float sn = sin(thinkAngle);
    p.xz = mat2(cs, -sn, sn, cs) * p.xz;

    // SPEAKING: lower-face & vocal-band streamlines transform smoothly into live 3D acoustic waveforms!
    float vocalBand = exp(-pow((p.y + 0.56) / 0.34, 2.0)) * smoothstep(0.05, 0.72, p.z);
    float acoustic =
      sin(aAlong * 25.132 + uTime * 10.5) * 0.55 +
      cos(aAlong * 43.982 - uTime * 13.8) * 0.30 +
      sin(aAlong * 12.566 + uTime * 6.2) * 0.15;
    float waveDisp = vocalBand * uSpeak * (0.042 + uAudio * 0.068) * acoustic;
    p.z += waveDisp;
    p.y += waveDisp * 0.45;

    // Flowing luminous photon packets gliding seamlessly along every sculptural fiber!
    float speed = 1.6 + uThink * 3.4 + uSpeak * 3.2 + uListen * 1.1;
    float p1 = smoothstep(0.58, 1.0, sin(aAlong * 12.566 - uTime * speed + aCurveId * 18.0));
    float p2 = smoothstep(0.74, 1.0, sin(p.y * 5.2 - uTime * (speed * 0.9)));
    vPhoton = max(p1, p2 * (0.45 + uThink * 0.85));

    vAlong = aAlong;
    vCurveId = aCurveId;
    vY = p.y;
    vZ = p.z;
    vVocal = vocalBand;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const STREAMLINE_FRAG = /* glsl */ `
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;
  uniform float uOpacityScale;

  varying float vAlong;
  varying float vCurveId;
  varying float vPhoton;
  varying float vY;
  varying float vZ;
  varying float vVocal;

  void main() {
    vec3 colSapphire = vec3(0.10, 0.34, 0.94);
    vec3 colCyan     = vec3(0.02, 0.88, 1.00);
    vec3 colViolet   = vec3(0.56, 0.32, 0.98);
    vec3 colRose     = vec3(0.95, 0.40, 0.72);
    vec3 colIce      = vec3(0.84, 0.98, 1.00);
    vec3 colCoral    = vec3(0.98, 0.44, 0.46);

    float front = smoothstep(-0.85, 0.78, vZ);
    float hGrad = smoothstep(-1.75, 0.95, vY);

    // Rich fluid gradient across the silhouette: deep sapphire-violet base -> luminous cyan facial curves -> soft rose accents
    vec3 col = mix(colSapphire, colCyan, front * 0.78 + hGrad * 0.25);
    col = mix(col, colViolet, (1.0 - front) * 0.55 + uThink * 0.28);
    col = mix(col, colRose, vVocal * (0.35 + uSpeak * 0.52) + smoothstep(0.65, 0.95, sin(vCurveId * 14.0)) * 0.16);
    col = mix(col, colIce, clamp(vPhoton * 0.76, 0.0, 0.88));
    col = mix(col, colCoral, uError * 0.9);

    float bottomFade = smoothstep(-1.86, -1.30, vY);
    float alpha = (0.16 + front * 0.44 + vPhoton * 0.38) * (1.0 + uListen * 0.18 + uSpeak * 0.22);
    alpha *= bottomFade * uOpacityScale;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
  }
`;

const CLOUD_VERT = /* glsl */ `
  attribute float aSalience;
  attribute float aMouth;
  attribute float aSeed;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uAudio;

  varying float vSalience;
  varying float vSpark;
  varying float vY;
  varying float vZ;
  varying float vSeed;

  void main() {
    vec3 p = position;

    // Soft orbital neural drift around the feminine silhouette
    float drift = (1.0 - aSalience * 0.7) * 0.025;
    p.x += sin(uTime * 0.9 + aSeed * 18.0) * drift;
    p.y += cos(uTime * 0.75 + aSeed * 13.0) * drift;
    p.xz *= (1.0 - uListen * 0.05);

    // Vocal harmonic shimmer around lips
    p.z += aMouth * uSpeak * (0.04 + uAudio * 0.05) * sin(uTime * 11.0 + p.x * 9.0);

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float tw = 0.55 + 0.45 * sin(uTime * (1.4 + aSeed * 2.5) + aSeed * 24.0);
    float wave = smoothstep(0.66, 1.0, sin(p.y * 5.0 - uTime * (2.2 + uThink * 4.2) + aSeed * 4.0));
    vSpark = tw * 0.62 + wave * (0.38 + uThink * 0.9 + uSpeak * 0.75);

    float sz = (0.12 + aSalience * 0.20 + smoothstep(0.8, 1.0, aSeed) * 0.22) * (0.85 + vSpark * 0.40);
    gl_PointSize = sz * uPixelRatio * (112.0 / max(-mvPos.z, 1.2));

    vSalience = aSalience;
    vY = p.y;
    vZ = p.z;
    vSeed = aSeed;
  }
`;

const CLOUD_FRAG = /* glsl */ `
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

    float core = smoothstep(0.18, 0.0, r);
    float halo = exp(-r * r * 16.0) * 0.74;

    vec3 colCyan   = vec3(0.12, 0.90, 1.00);
    vec3 colViolet = vec3(0.64, 0.42, 1.00);
    vec3 colRose   = vec3(0.98, 0.46, 0.78);
    vec3 colWhite  = vec3(0.90, 0.99, 1.00);
    vec3 colCoral  = vec3(0.99, 0.46, 0.48);

    vec3 col = mix(colCyan, colViolet, smoothstep(0.45, 0.85, vSeed) * (0.55 + uThink * 0.35));
    col = mix(col, colRose, smoothstep(0.80, 1.0, vSeed) * (0.5 + uSpeak * 0.4));
    col = mix(col, colWhite, core * 0.8);
    col = mix(col, colCoral, uError * 0.9);

    float bottomFade = smoothstep(-1.86, -1.32, vY);
    float front = smoothstep(-0.9, 0.55, vZ) * 0.72 + 0.28;
    float alpha = (core + halo) * (0.24 + vSalience * 0.22 + vSpark * 0.26) * bottomFade * front;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.82));
  }
`;

function packCurvesToLineSegments(curves: number[][]): THREE.BufferGeometry {
  const pos: number[] = [];
  const along: number[] = [];
  const curveId: number[] = [];
  const idx: number[] = [];

  let offset = 0;
  const totalCurves = Math.max(1, curves.length);
  for (let c = 0; c < curves.length; c++) {
    const flat = curves[c];
    const nPts = Math.floor(flat.length / 3);
    if (nPts < 2) continue;
    const cid = c / totalCurves;
    for (let i = 0; i < nPts; i++) {
      pos.push(flat[i * 3], flat[i * 3 + 1], flat[i * 3 + 2]);
      along.push(i / (nPts - 1));
      curveId.push(cid);
      if (i < nPts - 1) {
        idx.push(offset + i, offset + i + 1);
      }
    }
    offset += nPts;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aAlong', new THREE.Float32BufferAttribute(along, 1));
  geo.setAttribute('aCurveId', new THREE.Float32BufferAttribute(curveId, 1));
  geo.setIndex(idx);
  return geo;
}

function buildFilamentGeometries(data: AbstractTopologyData) {
  const hGeo = packCurvesToLineSegments(data.p3.streamlines);
  const vGeo = packCurvesToLineSegments(data.p3.meridians);

  const cloudCount = data.p3.cloud.length / 3;
  const seeds = new Float32Array(cloudCount);
  let s = 61231;
  for (let i = 0; i < cloudCount; i++) {
    s = (s * 16807) % 2147483647;
    seeds[i] = (s - 1) / 2147483646;
  }

  const cloudGeo = new THREE.BufferGeometry();
  cloudGeo.setAttribute('position', new THREE.Float32BufferAttribute(data.p3.cloud, 3));
  cloudGeo.setAttribute('aSalience', new THREE.Float32BufferAttribute(data.p3.cloudSalience, 1));
  cloudGeo.setAttribute('aMouth', new THREE.Float32BufferAttribute(data.p3.cloudMouth, 1));
  cloudGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

  // Minimalist luminous crescent eye arcs (pure abstract light geometry, zero realistic eyeball)
  const makeArc = (rX: number, rY: number, startA: number, endA: number, segs: number) => {
    const pts: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const a = startA + (i / segs) * (endA - startA);
      pts.push(Math.cos(a) * rX, Math.sin(a) * rY, 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  };
  const eyeUpperArcGeo = makeArc(0.082, 0.038, 0.14, Math.PI - 0.14, 24);
  const eyeLowerArcGeo = makeArc(0.074, 0.030, Math.PI + 0.18, Math.PI * 2 - 0.18, 20);

  return { hGeo, vGeo, cloudGeo, eyeUpperArcGeo, eyeLowerArcGeo };
}

/**
 * PROTOTYPE 3 — "Sculptural Flowing Filament Entity"
 * Original biomedical / neural-tractography synthesis with ZERO triangular mesh!
 * Constructed purely from 48 flowing optical-fiber horizontal iso-contour streamlines,
 * 11 vertical meridian flow threads, 1,084 variable-density suspended synaptic particles,
 * and minimalist luminous eye light arcs.
 */
export function PrototypeFilamentVortex() {
  const { size, viewport } = useThree();
  const data = useAbstractTopology();

  const rootRef = useRef<THREE.Group>(null);
  const pivotRef = useRef<THREE.Group>(null);
  const eyeLRef = useRef<THREE.Group>(null);
  const eyeRRef = useRef<THREE.Group>(null);

  const blends = useRef({ listen: 0, think: 0, speak: 0, error: 0 });
  const blinkTimer = useRef(2.6);
  const blinkProg = useRef(0);

  const built = useMemo(() => {
    if (!data) return null;
    const geos = buildFilamentGeometries(data);

    const baseUniforms = () => ({
      uTime: { value: 0 },
      uListen: { value: 0 },
      uThink: { value: 0 },
      uSpeak: { value: 0 },
      uError: { value: 0 },
      uAudio: { value: 0 },
    });

    const hMat = new THREE.ShaderMaterial({
      vertexShader: STREAMLINE_VERT,
      fragmentShader: STREAMLINE_FRAG,
      uniforms: { ...baseUniforms(), uIsMeridian: { value: 0.0 }, uOpacityScale: { value: 0.94 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const vMat = new THREE.ShaderMaterial({
      vertexShader: STREAMLINE_VERT,
      fragmentShader: STREAMLINE_FRAG,
      uniforms: { ...baseUniforms(), uIsMeridian: { value: 1.0 }, uOpacityScale: { value: 0.16 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const cloudMat = new THREE.ShaderMaterial({
      vertexShader: CLOUD_VERT,
      fragmentShader: CLOUD_FRAG,
      uniforms: {
        ...baseUniforms(),
        uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio, 1.75) : 1 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const eyeArcMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#7cf6ff'),
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const eyeCoreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#e0fcff'),
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const eyeLUp = new THREE.Line(geos.eyeUpperArcGeo, eyeArcMat);
    const eyeLLo = new THREE.Line(geos.eyeLowerArcGeo, eyeArcMat);
    const eyeRUp = new THREE.Line(geos.eyeUpperArcGeo, eyeArcMat);
    const eyeRLo = new THREE.Line(geos.eyeLowerArcGeo, eyeArcMat);

    return { ...geos, hMat, vMat, cloudMat, eyeArcMat, eyeCoreMat, eyeLUp, eyeLLo, eyeRUp, eyeRLo };
  }, [data]);

  useEffect(() => {
    return () => {
      if (!built) return;
      built.hGeo.dispose();
      built.vGeo.dispose();
      built.cloudGeo.dispose();
      built.eyeUpperArcGeo.dispose();
      built.eyeLowerArcGeo.dispose();
      built.hMat.dispose();
      built.vMat.dispose();
      built.cloudMat.dispose();
      built.eyeArcMat.dispose();
      built.eyeCoreMat.dispose();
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
      ? Math.max(audioEnergy, 0.45 + 0.35 * Math.sin(t * 7.6) + 0.2 * Math.cos(t * 12.2))
      : 0;

    if (rootRef.current) {
      const isDesktop = size.width >= 1024;
      const targetX = isDesktop ? -viewport.width * 0.28 : 0.0;
      const targetY = isDesktop ? 0.24 : 0.30;
      const baseScale = isDesktop
        ? Math.min(viewport.height * 0.29, viewport.width * 0.168)
        : Math.min(viewport.height * 0.258, viewport.width * 0.38);
      const floatY = reducedMotion ? 0 : Math.sin(t * 1.12) * 0.042;

      rootRef.current.position.x = THREE.MathUtils.lerp(rootRef.current.position.x, targetX, dt * 5);
      rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, targetY + floatY, dt * 5);
      rootRef.current.scale.setScalar(THREE.MathUtils.lerp(rootRef.current.scale.x, baseScale, dt * 5));
    }

    if (pivotRef.current) {
      const isDesktop = size.width >= 1024;
      const baseYaw = isDesktop ? 0.74 : 0.46;
      const idleY = reducedMotion ? 0 : Math.sin(t * 0.46) * 0.06;
      const idleX = reducedMotion ? 0 : Math.cos(t * 0.35) * 0.02;
      const targetYaw = baseYaw + (reducedMotion ? 0 : pointer.x * 0.28 + idleY);
      const targetPitch = (reducedMotion ? 0 : -pointer.y * 0.16 + idleX) + listen * 0.04 + speak * Math.sin(t * 3.3) * 0.02;
      const targetRoll = think * (0.048 + Math.sin(t * 0.95) * 0.015);

      pivotRef.current.rotation.y = THREE.MathUtils.lerp(pivotRef.current.rotation.y, targetYaw, dt * 3.6);
      pivotRef.current.rotation.x = THREE.MathUtils.lerp(pivotRef.current.rotation.x, targetPitch, dt * 3.6);
      pivotRef.current.rotation.z = THREE.MathUtils.lerp(pivotRef.current.rotation.z, targetRoll, dt * 3.0);
    }

    blinkTimer.current -= dt;
    if (blinkTimer.current <= 0) {
      blinkProg.current = 1.0;
      blinkTimer.current = 3.1 + (Math.sin(t * 10.4) * 0.5 + 0.5) * 3.5;
    }
    if (blinkProg.current > 0) {
      blinkProg.current = Math.max(0, blinkProg.current - dt * 6.5);
    }
    const blinkY = reducedMotion ? 1.0 : Math.max(0.08, 1.0 - Math.sin(blinkProg.current * Math.PI) * 0.92);
    if (eyeLRef.current && eyeRRef.current) {
      eyeLRef.current.scale.y = blinkY;
      eyeRRef.current.scale.y = blinkY;
    }

    built.eyeArcMat.color.set(error > 0.5 ? '#fb7185' : think > 0.5 ? '#c4b5fd' : '#7cf6ff');
    built.eyeCoreMat.color.set(error > 0.5 ? '#fecdd3' : '#e0fcff');

    const timeVal = reducedMotion ? t * 0.15 : t;
    for (const m of [built.hMat, built.vMat, built.cloudMat]) {
      m.uniforms.uTime.value = timeVal;
      m.uniforms.uListen.value = listen;
      m.uniforms.uThink.value = think;
      m.uniforms.uSpeak.value = speak;
      m.uniforms.uError.value = error;
      m.uniforms.uAudio.value = synthAudio;
    }
    built.cloudMat.uniforms.uPixelRatio.value = gl.getPixelRatio();
  });

  if (!data || !built) return null;

  const [lx, ly, lz] = data.meta.eyeLeft;
  const [rx, ry, rz] = data.meta.eyeRight;

  return (
    <group ref={rootRef}>
      <AbstractStateAura accentMode="violet-filament" />

      <group ref={pivotRef}>
        {/* 48 Sculptural Horizontal Flowing Iso-Contour Optical Fibers (ZERO triangular mesh!) */}
        <lineSegments geometry={built.hGeo} material={built.hMat} renderOrder={3} />

        {/* 11 Subtle Vertical Meridian / Tractography Flow Curves */}
        <lineSegments geometry={built.vGeo} material={built.vMat} renderOrder={2} />

        {/* 1,084 Variable-Density Suspended Synaptic Stardust Cloud */}
        <points geometry={built.cloudGeo} material={built.cloudMat} renderOrder={4} />

        {/* Minimalist Abstract Luminous Eye Light Arcs */}
        <group ref={eyeLRef} position={[lx, ly, lz + 0.012]}>
          <primitive object={built.eyeLUp} />
          <primitive object={built.eyeLLo} />
          <mesh material={built.eyeCoreMat}>
            <circleGeometry args={[0.012, 16]} />
          </mesh>
        </group>

        <group ref={eyeRRef} position={[rx, ry, rz + 0.012]}>
          <primitive object={built.eyeRUp} />
          <primitive object={built.eyeRLo} />
          <mesh material={built.eyeCoreMat}>
            <circleGeometry args={[0.012, 16]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

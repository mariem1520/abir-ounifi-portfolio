import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { FacialRigSpline, NeuralAuraFacialRigData } from './useNeuralAuraData';
import { evaluateSplineInto, type FacialRigLiveWeights } from './facialRigEval';

export interface LiveFacialTelemetryRef {
  weights: FacialRigLiveWeights;
  teethHint: number;
  gazeX: number;
  gazeY: number;
  listen: number;
  think: number;
  speak: number;
  error: number;
  energy: number;
}

const HOLO_IRIS_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Refined Calm Feminine Holographic Digital Eye Shader (Milestone C8):
 * - Calm relaxed upper-lid drape gently kissing top ~20% of the iris (zero startled "staring" look!)
 * - Soft deep midnight-indigo orbital sclera smoothly fading at outer corners
 * - Translucent sapphire-to-cyan iris with delicate 16 radial neural fibers & soft limbal ring
 * - Deep obsidian central pupil + dual pinpoint corneal catchlights
 * - Live eyelid almond blink closure (`uBlink`) and subtle upper-lid shadow depth
 */
const HOLO_IRIS_FRAG = /* glsl */ `
  uniform float uBlink;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;
  uniform vec2 uGaze;

  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0; // -1..+1 over orbital disk
    float rOuter = length(p);
    if (rOuter > 1.0) discard;

    // Graceful almond eyelid aperture — relaxed upper lid naturally covers top ~20% of iris
    float halfOpen = mix(0.47, 0.018, clamp(uBlink, 0.0, 1.0));
    float upperCurve = (1.0 - p.x * p.x * 0.78) * halfOpen + 0.02;
    float lowerCurve = -(1.0 - p.x * p.x * 0.80) * 0.48 - 0.01;
    if (p.y > upperCurve || p.y < lowerCurve) discard;

    // Soft feathered fade right at the almond edge so the eye sits naturally inside the socket
    float edgeFeather = smoothstep(0.0, 0.12, upperCurve - p.y) * smoothstep(0.0, 0.12, p.y - lowerCurve);
    float cornerFeather = smoothstep(1.0, 0.70, abs(p.x));

    // Slightly elevated iris center so the upper lid naturally drapes over its top rim
    vec2 ip = p - vec2(uGaze.x * 7.2, uGaze.y * 7.2 + 0.075);
    float r = length(ip);
    float ang = atan(ip.y, ip.x);

    vec3 colSclera = vec3(0.016, 0.044, 0.115);
    vec3 colLimbus = vec3(0.035, 0.46, 0.88);
    vec3 colIris   = vec3(0.08, 0.78, 0.98);
    vec3 colInner  = vec3(0.56, 0.93, 1.00);
    vec3 colPupil  = vec3(0.006, 0.014, 0.032);
    vec3 colThink  = vec3(0.52, 0.38, 0.96);
    vec3 colError  = vec3(0.84, 0.40, 0.46);

    float irisR = 0.57;
    float pupilR = 0.22;

    vec3 col = colSclera;
    float alpha = 0.76 * edgeFeather * cornerFeather;

    if (r < irisR) {
      float fibers = 0.5 + 0.5 * sin(ang * 16.0);
      float fineRing = smoothstep(0.042, 0.0, abs(r - 0.37));
      float limbalRing = smoothstep(0.09, 0.0, abs(r - (irisR - 0.035)));
      float pupilHalo = smoothstep(0.055, 0.0, abs(r - (pupilR + 0.025)));

      vec3 irisTone = mix(colLimbus, colIris, 0.38 + fibers * 0.36);
      irisTone = mix(irisTone, colThink, uThink * 0.32);
      irisTone = mix(irisTone, colError, uError * 0.70);

      float irisBody = smoothstep(irisR, irisR - 0.06, r) * (0.42 + fibers * 0.26);
      col = mix(colSclera, irisTone, irisBody);
      col = mix(col, colInner, clamp(limbalRing * 0.52 + fineRing * 0.28 + pupilHalo * 0.48, 0.0, 0.82));

      // Crisp dark pupil interior
      float inPupil = smoothstep(pupilR + 0.03, pupilR - 0.015, r);
      col = mix(col, colPupil, inPupil);

      // Dual refined pinpoint corneal catchlights (upper-left primary + subtle lower-right reflection)
      float glint1 = smoothstep(0.088, 0.018, length(ip - vec2(-0.15, 0.14)));
      float glint2 = smoothstep(0.052, 0.012, length(ip - vec2(0.14, -0.13))) * 0.38;
      col += vec3(0.76, 0.96, 1.0) * (glint1 * 0.78 + glint2) * (0.82 + uListen * 0.14 + uSpeak * 0.08);

      alpha = clamp(0.94 * edgeFeather, 0.0, 0.96);
    }

    // Soft anatomical upper-eyelid shadow casting natural depth across the top of the eye
    float upperShadow = smoothstep(upperCurve, upperCurve - 0.20, p.y);
    col *= (0.46 + 0.54 * upperShadow);

    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Per-vertex tapered luminous line shader so brows, eyelids, nasal contours, cheekbones,
 * and lip edges fade gracefully at their endpoints instead of looking like stark vector outlines.
 */
const TAPERED_LINE_VERT = /* glsl */ `
  attribute float aTaper;
  varying float vTaper;
  void main() {
    vTaper = aTaper;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const TAPERED_LINE_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vTaper;
  void main() {
    float a = uOpacity * vTaper;
    if (a < 0.01) discard;
    gl_FragColor = vec4(uColor, a);
  }
`;

/** Soft curved frosted holographic dental-arch whisper (strictly restrained inside open mouth!) */
const HOLO_TEETH_FRAG = /* glsl */ `
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    if (uOpacity < 0.005) discard;
    vec2 p = (vUv - 0.5) * 2.0; // -1..+1
    // Gentle arch curve (slightly lower in center front incisors, tapering gently at corners)
    float archDrop = p.x * p.x * 0.35;
    float inArch = smoothstep(1.0, 0.52, abs(p.x))
                 * smoothstep(1.0, 0.42, p.y + archDrop)
                 * smoothstep(-1.0, -0.25, p.y - archDrop * 0.4);
    vec3 col = mix(vec3(0.45, 0.85, 0.98), vec3(0.76, 0.95, 1.00), smoothstep(0.7, 0.0, abs(p.x)));
    gl_FragColor = vec4(col, inArch * uOpacity);
  }
`;

interface DynamicLineEntry {
  key: keyof NeuralAuraFacialRigData['splines'];
  spline: FacialRigSpline;
  geo: THREE.BufferGeometry;
  buf: Float32Array;
  mat: THREE.ShaderMaterial;
  line: THREE.Line;
  baseOpacity: number;
  role: 'eyeUpper' | 'eyeLower' | 'brow' | 'noseBridge' | 'nose' | 'nostril' | 'lipOuter' | 'lipInner' | 'structure';
}

function buildRibbonGeometry(upperPts: number, lowerPts: number): THREE.BufferGeometry {
  const n = Math.min(upperPts, lowerPts);
  const pos = new Float32Array(n * 2 * 3);
  const indices: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const u0 = i * 2;
    const l0 = i * 2 + 1;
    const u1 = (i + 1) * 2;
    const l1 = (i + 1) * 2 + 1;
    indices.push(u0, l0, u1, u1, l0, l1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(indices);
  return geo;
}

function updateRibbonGeometry(
  geo: THREE.BufferGeometry,
  upperBuf: Float32Array,
  lowerBuf: Float32Array,
  count: number,
  zOffset = 0,
): void {
  const attr = geo.getAttribute('position') as THREE.BufferAttribute;
  const arr = attr.array as Float32Array;
  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const oU = i * 6;
    const oL = oU + 3;
    arr[oU] = upperBuf[i3];
    arr[oU + 1] = upperBuf[i3 + 1];
    arr[oU + 2] = upperBuf[i3 + 2] + zOffset;
    arr[oL] = lowerBuf[i3];
    arr[oL + 1] = lowerBuf[i3 + 1];
    arr[oL + 2] = lowerBuf[i3 + 2] + zOffset;
  }
  attr.needsUpdate = true;
}

interface NeuralAuraFacialFeaturesProps {
  rig: NeuralAuraFacialRigData;
  telemetryRef: React.MutableRefObject<LiveFacialTelemetryRef>;
}

/**
 * Milestone C8 Coherent Anatomical Facial Feature Layer (WebGL 2).
 * Renders calm, expressive feminine holographic eyes (iris/pupil/blinking eyelids/soft tapered brows),
 * sculpted nasal bridge/tip/nostrils, 3D-shaded holographic lips with dark recessed mouth cavity &
 * softly feathered upper-dental arc whisper, plus harmonious cheekbone/jawline structure.
 */
export function NeuralAuraFacialFeatures({ rig, telemetryRef }: NeuralAuraFacialFeaturesProps) {
  const built = useMemo(() => {
    const specs: {
      key: keyof NeuralAuraFacialRigData['splines'];
      color: string;
      opacity: number;
      role: DynamicLineEntry['role'];
      taperPow: number;
      minEnd: number;
    }[] = [
      // Eyes & Brows — refined lash sweep + delicate lower lid + soft tapered brows
      { key: 'leftUpperLid', color: '#6be9ff', opacity: 0.80, role: 'eyeUpper', taperPow: 0.45, minEnd: 0.18 },
      { key: 'leftLowerLid', color: '#2cb8f2', opacity: 0.44, role: 'eyeLower', taperPow: 0.65, minEnd: 0.12 },
      { key: 'leftCrease', color: '#1b8fd6', opacity: 0.22, role: 'eyeLower', taperPow: 0.90, minEnd: 0.0 },
      { key: 'leftBrow', color: '#4cc6ff', opacity: 0.50, role: 'brow', taperPow: 0.75, minEnd: 0.05 },
      { key: 'rightUpperLid', color: '#6be9ff', opacity: 0.80, role: 'eyeUpper', taperPow: 0.45, minEnd: 0.18 },
      { key: 'rightLowerLid', color: '#2cb8f2', opacity: 0.44, role: 'eyeLower', taperPow: 0.65, minEnd: 0.12 },
      { key: 'rightCrease', color: '#1b8fd6', opacity: 0.22, role: 'eyeLower', taperPow: 0.90, minEnd: 0.0 },
      { key: 'rightBrow', color: '#4cc6ff', opacity: 0.50, role: 'brow', taperPow: 0.75, minEnd: 0.05 },
      // Nose & Nostrils — luminous cyan contours fading softly at glabella/cheeks (never a stark white stick!)
      { key: 'noseBridge', color: '#64e2ff', opacity: 0.48, role: 'noseBridge', taperPow: 0.80, minEnd: 0.06 },
      { key: 'leftNoseWall', color: '#28adef', opacity: 0.36, role: 'nose', taperPow: 0.70, minEnd: 0.08 },
      { key: 'rightNoseWall', color: '#28adef', opacity: 0.36, role: 'nose', taperPow: 0.70, minEnd: 0.08 },
      { key: 'noseTipArc', color: '#6eeaff', opacity: 0.62, role: 'nose', taperPow: 0.55, minEnd: 0.14 },
      { key: 'leftNostril', color: '#1a85c4', opacity: 0.46, role: 'nostril', taperPow: 0.55, minEnd: 0.12 },
      { key: 'rightNostril', color: '#1a85c4', opacity: 0.46, role: 'nostril', taperPow: 0.55, minEnd: 0.12 },
      { key: 'leftPhiltrum', color: '#2498dd', opacity: 0.22, role: 'nose', taperPow: 0.85, minEnd: 0.0 },
      { key: 'rightPhiltrum', color: '#2498dd', opacity: 0.22, role: 'nose', taperPow: 0.85, minEnd: 0.0 },
      // Mouth & Lips — silky cyan-ice contours tapering softly into mouth corners
      { key: 'upperLipOuter', color: '#78ebff', opacity: 0.74, role: 'lipOuter', taperPow: 0.52, minEnd: 0.12 },
      { key: 'upperLipInner', color: '#38c4f2', opacity: 0.52, role: 'lipInner', taperPow: 0.58, minEnd: 0.08 },
      { key: 'lowerLipInner', color: '#38c4f2', opacity: 0.52, role: 'lipInner', taperPow: 0.58, minEnd: 0.08 },
      { key: 'lowerLipOuter', color: '#6ee4ff', opacity: 0.70, role: 'lipOuter', taperPow: 0.55, minEnd: 0.12 },
      // Cheekbones, Jawline & Chin — subtle structural wisps melting right into the neural mesh
      { key: 'leftCheek', color: '#208dd6', opacity: 0.22, role: 'structure', taperPow: 1.0, minEnd: 0.0 },
      { key: 'rightCheek', color: '#208dd6', opacity: 0.22, role: 'structure', taperPow: 1.0, minEnd: 0.0 },
      { key: 'jawline', color: '#2db2ec', opacity: 0.38, role: 'structure', taperPow: 0.65, minEnd: 0.04 },
      { key: 'chinArc', color: '#4ccdff', opacity: 0.38, role: 'structure', taperPow: 0.75, minEnd: 0.05 },
    ];

    const lines: DynamicLineEntry[] = specs.map((sp) => {
      const spline = rig.splines[sp.key];
      const n = spline.points.length;
      const buf = new Float32Array(n * 3);
      const taper = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        buf[i * 3] = spline.points[i][0];
        buf[i * 3 + 1] = spline.points[i][1];
        buf[i * 3 + 2] = spline.points[i][2];
        const frac = n > 1 ? i / (n - 1) : 0.5;
        const bell = Math.pow(Math.max(0, Math.sin(frac * Math.PI)), sp.taperPow);
        taper[i] = sp.minEnd + (1 - sp.minEnd) * bell;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(buf, 3));
      geo.setAttribute('aTaper', new THREE.BufferAttribute(taper, 1));
      const mat = new THREE.ShaderMaterial({
        vertexShader: TAPERED_LINE_VERT,
        fragmentShader: TAPERED_LINE_FRAG,
        uniforms: {
          uColor: { value: new THREE.Color(sp.color) },
          uOpacity: { value: sp.opacity },
        },
        transparent: true,
        depthWrite: false,
      });
      const line = new THREE.Line(geo, mat);
      return {
        key: sp.key,
        spline,
        geo,
        buf,
        mat,
        line,
        baseOpacity: sp.opacity,
        role: sp.role,
      };
    });

    const lineByKey = Object.fromEntries(lines.map((l) => [l.key, l])) as Record<
      keyof NeuralAuraFacialRigData['splines'],
      DynamicLineEntry
    >;

    // Stylized Holographic Eyes (Left & Right Shader Disks aligned to exact CC0 eyeball sockets)
    const eyeGeo = new THREE.PlaneGeometry(0.245, 0.148);
    const makeEyeMat = () =>
      new THREE.ShaderMaterial({
        vertexShader: HOLO_IRIS_VERT,
        fragmentShader: HOLO_IRIS_FRAG,
        uniforms: {
          uBlink: { value: 0 },
          uListen: { value: 0 },
          uThink: { value: 0 },
          uSpeak: { value: 0 },
          uError: { value: 0 },
          uGaze: { value: new THREE.Vector2(0, 0) },
        },
        transparent: true,
        depthWrite: false,
      });
    const leftEyeMat = makeEyeMat();
    const rightEyeMat = makeEyeMat();

    // True Dark Recessed Mouth Cavity Mesh (spanned dynamically between upperLipInner & lowerLipInner!)
    const mouthCavityGeo = buildRibbonGeometry(
      rig.splines.upperLipInner.points.length,
      rig.splines.lowerLipInner.points.length,
    );
    const mouthCavityMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#02050d'),
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    // Sculpted Translucent Upper & Lower Lip Volume Ribbons (subtle sapphire-violet upper, luminous cyan-blue lower!)
    const upperLipFillGeo = buildRibbonGeometry(
      rig.splines.upperLipOuter.points.length,
      rig.splines.upperLipInner.points.length,
    );
    const lowerLipFillGeo = buildRibbonGeometry(
      rig.splines.lowerLipInner.points.length,
      rig.splines.lowerLipOuter.points.length,
    );
    const upperLipFillMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#192c68'),
      transparent: true,
      opacity: 0.30,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const lowerLipFillMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#1a5a94'),
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    // Subtle Feathered Holographic Upper Dental Arc Whisper (visible ONLY inside open EE/FV/AA!)
    const teethGeo = new THREE.PlaneGeometry(0.235, 0.046);
    const teethMat = new THREE.ShaderMaterial({
      vertexShader: HOLO_IRIS_VERT,
      fragmentShader: HOLO_TEETH_FRAG,
      uniforms: {
        uOpacity: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
    });

    return {
      lines,
      lineByKey,
      eyeGeo,
      leftEyeMat,
      rightEyeMat,
      mouthCavityGeo,
      mouthCavityMat,
      upperLipFillGeo,
      lowerLipFillGeo,
      upperLipFillMat,
      lowerLipFillMat,
      teethGeo,
      teethMat,
      upperOuterTemp: new Float32Array(rig.splines.upperLipInner.points.length * 3),
      lowerOuterTemp: new Float32Array(rig.splines.lowerLipInner.points.length * 3),
    };
  }, [rig]);

  useEffect(() => {
    return () => {
      built.lines.forEach((l) => {
        l.geo.dispose();
        l.mat.dispose();
      });
      built.eyeGeo.dispose();
      built.leftEyeMat.dispose();
      built.rightEyeMat.dispose();
      built.mouthCavityGeo.dispose();
      built.mouthCavityMat.dispose();
      built.upperLipFillGeo.dispose();
      built.lowerLipFillGeo.dispose();
      built.upperLipFillMat.dispose();
      built.lowerLipFillMat.dispose();
      built.teethGeo.dispose();
      built.teethMat.dispose();
    };
  }, [built]);

  useFrame(() => {
    const tel = telemetryRef.current;
    const w = tel.weights;

    // 1. Update all 24 tapered coherent anatomical landmark splines in exact lockstep with live morphs
    for (let i = 0; i < built.lines.length; i++) {
      const entry = built.lines[i];
      evaluateSplineInto(entry.spline, w, entry.buf);
      (entry.geo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;

      const uCol = entry.mat.uniforms.uColor.value as THREE.Color;
      if (tel.error > 0.35) {
        uCol.set(entry.role === 'eyeUpper' || entry.role === 'lipOuter' ? '#fda4af' : '#d66e82');
      } else if (entry.role === 'lipOuter') {
        uCol.set(tel.speak > 0.2 ? '#92f0ff' : '#78ebff');
      } else if (entry.role === 'eyeUpper') {
        uCol.set(tel.listen > 0.3 ? '#9cf5ff' : '#6be9ff');
      } else if (entry.role === 'eyeLower') {
        uCol.set('#2cb8f2');
      } else if (entry.role === 'brow') {
        uCol.set('#4cc6ff');
      } else if (entry.role === 'noseBridge') {
        uCol.set('#64e2ff');
      } else if (entry.role === 'nose') {
        uCol.set(entry.key === 'noseTipArc' ? '#6eeaff' : '#28adef');
      } else if (entry.role === 'nostril') {
        uCol.set('#1a85c4');
      } else if (entry.role === 'lipInner') {
        uCol.set('#38c4f2');
      } else {
        uCol.set('#2db2ec');
      }
      entry.mat.uniforms.uOpacity.value =
        entry.baseOpacity * (1 + (entry.role === 'lipOuter' ? tel.speak * tel.energy * 0.14 : 0));
    }

    // 2. Update live Dark Mouth Cavity & Sculpted Upper/Lower Lip Volume Ribbons
    const uIn = built.lineByKey.upperLipInner.buf;
    const lIn = built.lineByKey.lowerLipInner.buf;
    const uOut = built.lineByKey.upperLipOuter.buf;
    const lOut = built.lineByKey.lowerLipOuter.buf;
    const innerN = built.lineByKey.upperLipInner.spline.points.length;

    // Gentle natural central arch lift on upperLipInner during speech so open mouth never has a flat top edge
    const archLift = (w.jaw * 0.7 + w.aa * 0.4 + w.ee * 0.35) * 0.011;
    if (archLift > 0.0005) {
      for (let i = 0; i < innerN; i++) {
        const frac = innerN > 1 ? i / (innerN - 1) : 0.5;
        uIn[i * 3 + 1] += Math.sin(frac * Math.PI) * archLift;
      }
      (built.lineByKey.upperLipInner.geo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    }

    updateRibbonGeometry(built.mouthCavityGeo, uIn, lIn, innerN, -0.012);

    const outerN = built.lineByKey.upperLipOuter.spline.points.length;
    for (let i = 0; i < innerN; i++) {
      const oi = Math.round((i / (innerN - 1)) * (outerN - 1));
      built.upperOuterTemp[i * 3] = uOut[oi * 3];
      built.upperOuterTemp[i * 3 + 1] = uOut[oi * 3 + 1];
      built.upperOuterTemp[i * 3 + 2] = uOut[oi * 3 + 2];
      built.lowerOuterTemp[i * 3] = lOut[oi * 3];
      built.lowerOuterTemp[i * 3 + 1] = lOut[oi * 3 + 1];
      built.lowerOuterTemp[i * 3 + 2] = lOut[oi * 3 + 2];
    }
    updateRibbonGeometry(built.upperLipFillGeo, built.upperOuterTemp, uIn, innerN, -0.004);
    updateRibbonGeometry(built.lowerLipFillGeo, lIn, built.lowerOuterTemp, innerN, -0.004);

    // Measure actual live mouth opening height at center to gate cavity & restrained upper-teeth whisper
    const midIdx = Math.floor(innerN / 2) * 3;
    const liveGap = Math.max(0, uIn[midIdx + 1] - lIn[midIdx + 1]);
    built.mouthCavityMat.opacity = liveGap > 0.011 ? Math.min(0.96, liveGap * 15.0) : 0;

    // Soft curved frosted dental-arch whisper strictly gated by live opening & teethHint (max 0.22)
    const teethVis = liveGap > 0.024 ? Math.min(0.22, (liveGap - 0.024) * 4.4 * Math.max(0.35, tel.teethHint)) : 0;
    built.teethMat.uniforms.uOpacity.value = tel.error > 0.25 ? 0 : teethVis;
    built.upperLipFillMat.color.set(tel.error > 0.35 ? '#4c1d32' : '#192c68');
    built.lowerLipFillMat.color.set(tel.error > 0.35 ? '#61253d' : tel.speak > 0.2 ? '#226ca8' : '#1a5a94');

    // 3. Update Stylized Holographic Eye Shaders (blinking + natural gaze!)
    for (const em of [built.leftEyeMat, built.rightEyeMat]) {
      em.uniforms.uBlink.value = w.blink;
      em.uniforms.uListen.value = tel.listen;
      em.uniforms.uThink.value = tel.think;
      em.uniforms.uSpeak.value = tel.speak;
      em.uniforms.uError.value = tel.error;
      em.uniforms.uGaze.value.set(tel.gazeX, tel.gazeY);
    }
  });

  const leftEye = rig.meta.eyes.left;
  const rightEye = rig.meta.eyes.right;
  const teethArch = rig.meta.upperTeethArch;

  return (
    <group name="c8-anatomical-facial-features">
      {/* Left & Right Stylized Holographic Digital Eyes aligned precisely inside orbital sockets */}
      <mesh
        geometry={built.eyeGeo}
        material={built.leftEyeMat}
        position={[leftEye.center[0], leftEye.center[1] - 0.002, leftEye.irisZ + 0.006]}
        rotation={[0, -0.17, 0]}
        renderOrder={5}
      />
      <mesh
        geometry={built.eyeGeo}
        material={built.rightEyeMat}
        position={[rightEye.center[0], rightEye.center[1] - 0.002, rightEye.irisZ + 0.006]}
        rotation={[0, 0.17, 0]}
        renderOrder={5}
      />

      {/* True Dark Recessed Mouth Cavity + Softly Feathered Upper Dental Arc Whisper */}
      <mesh geometry={built.mouthCavityGeo} material={built.mouthCavityMat} renderOrder={5} />
      <mesh
        geometry={built.teethGeo}
        material={built.teethMat}
        position={[0, teethArch.y - 0.024, teethArch.z + 0.048]}
        renderOrder={6}
      />

      {/* Sculpted Translucent Upper & Lower Lip Volume Shading Ribbons */}
      <mesh geometry={built.upperLipFillGeo} material={built.upperLipFillMat} renderOrder={6} />
      <mesh geometry={built.lowerLipFillGeo} material={built.lowerLipFillMat} renderOrder={6} />

      {/* All 24 Tapered Luminous Anatomical Contour Splines */}
      {built.lines.map((entry) => (
        <primitive key={entry.key} object={entry.line} renderOrder={7} />
      ))}
    </group>
  );
}

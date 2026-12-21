import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useExperienceStore } from '../../store/useExperienceStore';

const HEAD_MODEL_URL = '/models/demo-head-cc0.glb';

useGLTF.preload(HEAD_MODEL_URL);

/**
 * Generates a crisp circular segmented glowing cyan iris reticle texture
 * matching the circular cyan reticle eyes verified on live Recurziv.
 */
function createReticleTexture(): THREE.CanvasTexture {
  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;

    // Controlled luminous cyan iris glow (no excessive screen wash)
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 70);
    grad.addColorStop(0, 'rgba(235, 254, 255, 1)');
    grad.addColorStop(0.24, 'rgba(34, 226, 255, 0.96)');
    grad.addColorStop(0.52, 'rgba(0, 175, 255, 0.28)');
    grad.addColorStop(1, 'rgba(0, 140, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // 6-segment circular cyan reticle ring
    const segments = 6;
    const radius = 34;
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(180, 250, 255, 0.98)';
    for (let i = 0; i < segments; i++) {
      const start = (i * Math.PI * 2) / segments + 0.18;
      const end = ((i + 1) * Math.PI * 2) / segments - 0.18;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, start, end);
      ctx.stroke();
    }

    // Crisp luminous inner iris ring + dark micro-pupil
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(230, 254, 255, 0.98)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 105, 165, 0.9)';
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Soft circular dot texture for glowing mesh vertices */
function createVertexDotTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const grad = ctx.createRadialGradient(cx, cx, 1, cx, cx, 28);
    grad.addColorStop(0, 'rgba(220, 252, 255, 1)');
    grad.addColorStop(0.35, 'rgba(60, 224, 255, 0.85)');
    grad.addColorStop(1, 'rgba(0, 180, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

interface ExtractedHeadRig {
  geometry: THREE.BufferGeometry;
  morphDictionary: Record<string, number>;
  morphCount: number;
  eyeLeftPos: [number, number, number];
  eyeRightPos: [number, number, number];
}

/**
 * Anatomically sculpted CC0 human head mesh (`demo-head-cc0.glb`) rendered in
 * Recurziv's signature glowing cyan/cobalt wireframe aesthetic with:
 * - Real sculpted forehead, brow ridge, orbital eye sockets, nose, nostrils, cheekbones,
 *   ears, sculpted lips, jaw, and chin (MakeHuman/MPFB CC0 base topology)
 * - 26 real GPU ARKit + Oculus Viseme morph targets (eyelid blinks, brows, smile, jawOpen, visemes)
 * - Inner dark-indigo depth-occluding sculpted shell (prevents back-side wireframe clutter)
 * - Glowing cyan/cobalt wireframe edges & vertex dots deformed in GPU lockstep
 * - Luminous segmented cyan eye reticles positioned inside the real orbital sockets
 * - Real-time cursor yaw/pitch tracking, natural blinking, thinking expressions, and speaking lip-sync
 */
export function WireframeHead() {
  const { size, viewport } = useThree();
  const gltf = useGLTF(HEAD_MODEL_URL);

  const rootGroupRef = useRef<THREE.Group>(null);
  const headPivotRef = useRef<THREE.Group>(null);
  const coreMeshRef = useRef<THREE.Mesh>(null);
  const wireMeshRef = useRef<THREE.Mesh>(null);
  const pointsRef = useRef<THREE.Points>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);
  const leftEyeMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const rightEyeMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const wireMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const speakLightRef = useRef<THREE.PointLight>(null);

  const blinkTimerRef = useRef(2.6);
  const blinkProgressRef = useRef(0);
  const speakPhaseRef = useRef(0);
  const speakBlendRef = useRef(0);
  const thinkBlendRef = useRef(0);

  const reticleTexture = useMemo(() => createReticleTexture(), []);
  const dotTexture = useMemo(() => createVertexDotTexture(), []);

  useEffect(() => {
    return () => {
      reticleTexture.dispose();
      dotTexture.dispose();
    };
  }, [reticleTexture, dotTexture]);

  const headRig = useMemo<ExtractedHeadRig | null>(() => {
    let foundMesh: THREE.Mesh | null = null;
    gltf.scene.traverse((obj) => {
      if (!foundMesh && (obj as THREE.Mesh).isMesh) {
        foundMesh = obj as THREE.Mesh;
      }
    });
    if (!foundMesh) return null;

    const mesh = foundMesh as THREE.Mesh;
    const geometry = mesh.geometry;
    const morphDictionary = (mesh.morphTargetDictionary ?? {}) as Record<string, number>;
    const morphCount = mesh.morphTargetInfluences?.length ?? Object.keys(morphDictionary).length;

    const extras = mesh.userData as {
      eyeLeftPos?: [number, number, number];
      eyeRightPos?: [number, number, number];
    };

    return {
      geometry,
      morphDictionary,
      morphCount,
      eyeLeftPos: extras.eyeLeftPos ?? [-0.2745, -0.0164, 0.6822],
      eyeRightPos: extras.eyeRightPos ?? [0.272, -0.0168, 0.6822],
    };
  }, [gltf]);

  // Shared GPU morph target influences array so core shell, wireframe, and vertex dots deform identically
  const sharedInfluences = useMemo(
    () => (headRig ? new Array<number>(headRig.morphCount).fill(0) : []),
    [headRig],
  );

  // Sync the shared influences array onto all three morphed primitives once mounted
  useEffect(() => {
    if (!headRig) return;
    if (coreMeshRef.current) {
      coreMeshRef.current.morphTargetDictionary = headRig.morphDictionary;
      coreMeshRef.current.morphTargetInfluences = sharedInfluences;
    }
    if (wireMeshRef.current) {
      wireMeshRef.current.morphTargetDictionary = headRig.morphDictionary;
      wireMeshRef.current.morphTargetInfluences = sharedInfluences;
    }
    if (pointsRef.current) {
      pointsRef.current.morphTargetDictionary = headRig.morphDictionary;
      pointsRef.current.morphTargetInfluences = sharedInfluences;
    }
  }, [headRig, sharedInfluences]);

  useFrame(({ clock }, delta) => {
    if (!headRig) return;
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const { pointer, assistantState, reducedMotion, audioEnergy } = useExperienceStore.getState();

    const isSpeaking = assistantState === 'speaking';
    const isThinking = assistantState === 'thinking';

    speakBlendRef.current = THREE.MathUtils.lerp(speakBlendRef.current, isSpeaking ? 1 : 0, dt * 6.0);
    thinkBlendRef.current = THREE.MathUtils.lerp(thinkBlendRef.current, isThinking ? 1 : 0, dt * 4.2);

    // Helper to smoothly interpolate any named ARKit / Oculus morph target
    const lerpMorph = (name: string, target: number, speed = 8.0) => {
      const idx = headRig.morphDictionary[name];
      if (idx === undefined) return;
      sharedInfluences[idx] = THREE.MathUtils.lerp(sharedInfluences[idx], target, Math.min(1, dt * speed));
    };

    // 1. Responsive framing matching live Recurziv split proportions (~41.5% left stage desktop / full-bleed mobile)
    if (rootGroupRef.current) {
      const isDesktop = size.width >= 1024;
      const targetX = isDesktop ? -viewport.width * 0.285 : 0;
      const targetY = isDesktop ? 0.02 : 0.14;
      const baseScale = isDesktop
        ? Math.min(viewport.height * 0.34, viewport.width * 0.195)
        : Math.min(viewport.height * 0.275, viewport.width * 0.42);

      const breathingY = reducedMotion ? 0 : Math.sin(t * 1.3) * 0.022;

      rootGroupRef.current.position.x = THREE.MathUtils.lerp(rootGroupRef.current.position.x, targetX, dt * 6);
      rootGroupRef.current.position.y = THREE.MathUtils.lerp(
        rootGroupRef.current.position.y,
        targetY + breathingY,
        dt * 6,
      );
      const nextScale = THREE.MathUtils.lerp(rootGroupRef.current.scale.x, baseScale, dt * 6);
      rootGroupRef.current.scale.setScalar(nextScale);
    }

    // 2. Real-time smooth cursor yaw/pitch tracking + desktop off-axis perspective compensation
    // Because the camera sits at x=0 while the head sits in the left ~41% stage, adding a gentle
    // base yaw turns the head squarely toward the viewer so both ears frame symmetrically (like live Recurziv).
    if (headPivotRef.current) {
      const isDesktop = size.width >= 1024;
      const baseDesktopYaw = isDesktop ? 0.24 : 0;
      const idleDriftY = reducedMotion ? 0 : Math.sin(t * 0.5) * 0.028;
      const idleDriftX = reducedMotion ? 0 : Math.cos(t * 0.38) * 0.014;
      const thinkTiltZ = thinkBlendRef.current * 0.048 * Math.sin(t * 0.95);
      const speakNodX = speakBlendRef.current * Math.sin(t * 3.8) * 0.024;

      const targetYaw = baseDesktopYaw + (reducedMotion ? 0 : pointer.x * 0.28 + idleDriftY);
      const targetPitch = reducedMotion ? 0 : -pointer.y * 0.17 + idleDriftX + speakNodX;

      headPivotRef.current.rotation.y = THREE.MathUtils.lerp(headPivotRef.current.rotation.y, targetYaw, dt * 4.2);
      headPivotRef.current.rotation.x = THREE.MathUtils.lerp(headPivotRef.current.rotation.x, targetPitch, dt * 4.2);
      headPivotRef.current.rotation.z = THREE.MathUtils.lerp(headPivotRef.current.rotation.z, thinkTiltZ, dt * 3.2);
    }

    // 3. Natural real eyelid blinking via ARKit eyeBlinkLeft / eyeBlinkRight morph targets
    blinkTimerRef.current -= dt;
    if (blinkTimerRef.current <= 0) {
      blinkProgressRef.current = 1.0;
      blinkTimerRef.current = 2.8 + (Math.sin(t * 13.7) * 0.5 + 0.5) * 3.5;
    }
    if (blinkProgressRef.current > 0) {
      blinkProgressRef.current = Math.max(0, blinkProgressRef.current - dt * 6.5);
    }
    const blinkVal = reducedMotion ? 0 : Math.sin(blinkProgressRef.current * Math.PI);
    lerpMorph('eyeBlinkLeft', blinkVal, 26);
    lerpMorph('eyeBlinkRight', blinkVal, 26);

    // 4. Subtle natural facial expressions (idle warmth, thinking brow concentration, speaking emphasis)
    const smileTarget = isSpeaking ? 0.14 : isThinking ? 0.03 : 0.09;
    lerpMorph('mouthSmileLeft', smileTarget, 4.5);
    lerpMorph('mouthSmileRight', smileTarget, 4.5);
    lerpMorph('cheekSquintLeft', smileTarget * 0.65, 4.5);
    lerpMorph('cheekSquintRight', smileTarget * 0.65, 4.5);

    const thinkBrowInner = thinkBlendRef.current * (0.42 + 0.12 * Math.sin(t * 1.8));
    const thinkBrowDown = thinkBlendRef.current * 0.18;
    const speakBrowUp = speakBlendRef.current * (0.14 + 0.12 * Math.max(0, Math.sin(t * 2.7)));
    lerpMorph('browInnerUp', thinkBrowInner + speakBrowUp, 5.0);
    lerpMorph('browDownLeft', thinkBrowDown, 5.0);
    lerpMorph('browDownRight', thinkBrowDown, 5.0);
    lerpMorph('browOuterUpLeft', speakBrowUp * 0.9, 5.0);
    lerpMorph('browOuterUpRight', speakBrowUp * 0.9, 5.0);

    // 5. Real GPU morph-target lip-sync speech articulation (ARKit jawOpen + Oculus visemes)
    if (speakBlendRef.current > 0.005) {
      speakPhaseRef.current += dt * 8.6;
      const p = speakPhaseRef.current;
      const energy = Math.max(audioEnergy, 0.48 + 0.35 * Math.sin(p) + 0.22 * Math.cos(p * 1.73));
      const sb = speakBlendRef.current;

      // Natural phonetic syllable envelope mixing jawOpen, aa, O, E, funnel, and occasional PP closure
      const openWave = Math.max(0, 0.55 + 0.45 * Math.sin(p * 1.05)) * energy;
      const oWave = Math.max(0, Math.sin(p * 0.68 + 1.2)) * 0.65;
      const eWave = Math.max(0, Math.sin(p * 0.92 + 2.6)) * 0.55;
      const closePulse = Math.pow(Math.max(0, Math.sin(p * 0.54 + 4.1)), 6.0);

      lerpMorph('jawOpen', sb * openWave * (1 - closePulse * 0.85) * 0.52, 16);
      lerpMorph('viseme_aa', sb * openWave * (1 - closePulse) * 0.58, 16);
      lerpMorph('viseme_O', sb * oWave * (1 - closePulse) * 0.5, 14);
      lerpMorph('viseme_E', sb * eWave * (1 - closePulse) * 0.42, 14);
      lerpMorph('mouthFunnel', sb * oWave * 0.35, 14);
      lerpMorph('mouthPucker', sb * oWave * 0.24, 14);
      lerpMorph('viseme_PP', sb * closePulse * 0.65, 18);
    } else {
      lerpMorph('jawOpen', 0, 10);
      lerpMorph('viseme_aa', 0, 10);
      lerpMorph('viseme_O', 0, 10);
      lerpMorph('viseme_E', 0, 10);
      lerpMorph('mouthFunnel', 0, 10);
      lerpMorph('mouthPucker', 0, 10);
      lerpMorph('viseme_PP', 0, 10);
    }

    // 6. Position segmented cyan eye reticles cleanly inside the real sculpted orbital sockets
    const eyeScaleY = Math.max(0.06, 1.0 - blinkVal * 0.94);
    const eyeShiftX = pointer.x * 0.022;
    const eyeShiftY = pointer.y * 0.015;
    const reticleOpacity = Math.max(0.05, 1.0 - blinkVal * 0.92);

    if (leftEyeRef.current && rightEyeRef.current) {
      leftEyeRef.current.position.set(
        headRig.eyeLeftPos[0] + eyeShiftX,
        headRig.eyeLeftPos[1] + eyeShiftY,
        headRig.eyeLeftPos[2] - 0.015,
      );
      rightEyeRef.current.position.set(
        headRig.eyeRightPos[0] + eyeShiftX,
        headRig.eyeRightPos[1] + eyeShiftY,
        headRig.eyeRightPos[2] - 0.015,
      );
      leftEyeRef.current.scale.set(0.215, 0.215 * eyeScaleY, 1);
      rightEyeRef.current.scale.set(0.215, 0.215 * eyeScaleY, 1);
      leftEyeRef.current.rotation.z = t * 0.22;
      rightEyeRef.current.rotation.z = -t * 0.22;
    }

    if (leftEyeMatRef.current && rightEyeMatRef.current) {
      leftEyeMatRef.current.opacity = reticleOpacity;
      rightEyeMatRef.current.opacity = reticleOpacity;
    }

    if (wireMatRef.current) {
      const thinkPulse = thinkBlendRef.current * (0.08 + 0.06 * Math.sin(t * 3.4));
      wireMatRef.current.opacity = 0.68 + speakBlendRef.current * 0.18 + thinkPulse;
    }

    if (speakLightRef.current) {
      speakLightRef.current.intensity = 1.6 + speakBlendRef.current * 2.8 + thinkBlendRef.current * 1.1;
    }
  });

  if (!headRig) return null;

  return (
    <group ref={rootGroupRef}>
      {/* Subtle studio lighting sculpting the dark inner core depth (cheekbones, nose, jaw, ears) */}
      <directionalLight position={[1.2, 2.0, 2.6]} intensity={1.35} color="#38bdf8" />
      <directionalLight position={[-2.0, -1.2, 1.4]} intensity={1.6} color="#6366f1" />
      <directionalLight position={[2.2, -1.5, 0.8]} intensity={1.4} color="#7c3aed" />
      <pointLight ref={speakLightRef} position={[0, -0.5, 1.8]} distance={4.5} intensity={1.6} color="#00d4ff" />

      <group ref={headPivotRef}>
        {/* Layer 1: Inner sculpted dark midnight-indigo depth-occluding core (deforms via all 26 GPU morph targets) */}
        <mesh ref={coreMeshRef} geometry={headRig.geometry} scale={0.992} renderOrder={1}>
          <meshStandardMaterial
            color="#060c22"
            emissive="#09153c"
            emissiveIntensity={0.48}
            roughness={0.76}
            metalness={0.18}
            polygonOffset
            polygonOffsetFactor={2}
            polygonOffsetUnits={2}
          />
        </mesh>

        {/* Layer 2: Rich saturated electric-cyan/cobalt wireframe edges (linear tint counters sRGB desaturation) */}
        <mesh ref={wireMeshRef} geometry={headRig.geometry} renderOrder={2}>
          <meshBasicMaterial
            ref={wireMatRef}
            color="#00bfff"
            vertexColors
            wireframe
            transparent
            opacity={0.70}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        {/* Layer 3: Glowing electric-cyan vertex intersection nodes (exact GPU morph lockstep) */}
        <points ref={pointsRef} geometry={headRig.geometry} renderOrder={3}>
          <pointsMaterial
            color="#18e2ff"
            vertexColors
            map={dotTexture}
            size={0.032}
            sizeAttenuation
            transparent
            opacity={0.86}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>

        {/* Layer 4: Luminous Segmented Cyan Reticle Eyes nestled inside real sculpted orbital sockets */}
        <mesh ref={leftEyeRef} position={headRig.eyeLeftPos} renderOrder={4}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            ref={leftEyeMatRef}
            map={reticleTexture}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        <mesh ref={rightEyeRef} position={headRig.eyeRightPos} renderOrder={4}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            ref={rightEyeMatRef}
            map={reticleTexture}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}

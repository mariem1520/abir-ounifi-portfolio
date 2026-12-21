import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { NeuralConstellation } from './NeuralConstellation';
import { useExperienceStore } from '../../store/useExperienceStore';

const FEMININE_BUST_URL = '/models/abir-feminine-bust-cc0.glb';

useGLTF.preload(FEMININE_BUST_URL);

/** Generates a seamless high-frequency micro-skin pore bump texture for photorealistic grazing light */
function createMicroSkinBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    let seed = 13379;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < img.data.length; i += 4) {
      const n = Math.floor(110 + rand() * 36);
      img.data[i] = n;
      img.data[i + 1] = n;
      img.data[i + 2] = n;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.needsUpdate = true;
  return tex;
}

/** Soft jewel-like pinpoint glow sprite for controlled holographic micro-vertices */
function createStardustDotTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const grad = ctx.createRadialGradient(cx, cx, 1, cx, cx, 28);
    grad.addColorStop(0, 'rgba(245, 254, 255, 1)');
    grad.addColorStop(0.28, 'rgba(85, 232, 255, 0.9)');
    grad.addColorStop(0.65, 'rgba(168, 85, 247, 0.22)');
    grad.addColorStop(1, 'rgba(0, 180, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

interface MorphedMeshEntry {
  mesh: THREE.Mesh | THREE.Points;
  dict: Record<string, number>;
  influences: number[];
}

/**
 * 5-Layer Realistic Feminine Holographic 3D Digital Human (Abir's Portfolio AI Assistant)
 * Built on our verified CC0 MakeHuman/MPFB adult female bust (`abir-feminine-bust-cc0.glb`):
 *
 * - Layer 1: Photorealistic female PBR anatomical bust (skin w/ micro-pore bump & warm rose sheen,
 *            clearcoat glossy realistic eyes, sculpted brows & lashes, teeth & tongue, obsidian-dark hair)
 * - Layer 2: Fine cyan/electric-blue/violet/rose surface-hugging triangular holographic wireframe
 *            following real 3D facial topology (leaving realistic eyes unobstructed!)
 * - Layer 3: Controlled glowing micro-vertices & stardust sparkles deformed in GPU lockstep
 * - Layer 4: Detached outer 3D neural constellation & floating atmospheric traces
 * - Layer 5: Cinematic chiaroscuro cyan key/rim + warm rose-magenta subsurface + violet back-rim lighting
 *
 * Supports all 5 states (`idle`, `listening`, `thinking`, `speaking`, `error`) with real
 * GPU ARKit & Oculus Viseme morph targets, natural blinking, eye gaze, cursor head tracking,
 * and synchronized lip-sync across lips, wireframe, vertices, teeth, and tongue.
 */
export function FeminineHolographicAvatar() {
  const { size, viewport } = useThree();
  const gltf = useGLTF(FEMININE_BUST_URL);

  const rootGroupRef = useRef<THREE.Group>(null);
  const headPivotRef = useRef<THREE.Group>(null);
  const keyCyanLightRef = useRef<THREE.DirectionalLight>(null);
  const roseAccentLightRef = useRef<THREE.PointLight>(null);
  const scanLightRef = useRef<THREE.PointLight>(null);
  const wireMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const pointsMatRef = useRef<THREE.PointsMaterial | null>(null);

  const blinkTimerRef = useRef(2.4);
  const blinkProgressRef = useRef(0);
  const speakPhaseRef = useRef(0);
  const speakBlendRef = useRef(0);
  const thinkBlendRef = useRef(0);
  const listenBlendRef = useRef(0);
  const errorBlendRef = useRef(0);

  const skinBumpTex = useMemo(() => createMicroSkinBumpTexture(), []);
  const stardustTex = useMemo(() => createStardustDotTexture(), []);

  useEffect(() => {
    return () => {
      skinBumpTex.dispose();
      stardustTex.dispose();
    };
  }, [skinBumpTex, stardustTex]);

  // Configure all 8 extracted sub-meshes once and bind unified GPU morph-target control
  const { bustGroup, morphedEntries } = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    const entries: MorphedMeshEntry[] = [];
    let overlayGeometry: THREE.BufferGeometry | null = null;
    let overlayDict: Record<string, number> | null = null;
    let overlayInfluences: number[] | null = null;

    cloned.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      const oldMat = mesh.material as THREE.MeshStandardMaterial;

      if (mesh.name === 'FemaleBustSkin') {
        const skinMat = new THREE.MeshPhysicalMaterial({
          map: oldMat.map ?? null,
          color: new THREE.Color('#c8dcf4'), // Natural cool studio skin tone matching cyan/cobalt chiaroscuro
          bumpMap: skinBumpTex,
          bumpScale: 0.0075,
          roughness: 0.48,
          metalness: 0.02,
          sheen: 0.38,
          sheenRoughness: 0.55,
          sheenColor: new THREE.Color('#f472b6'), // Delicate warm rose subsurface edge sheen
          clearcoat: 0.16,
          clearcoatRoughness: 0.34,
        });
        mesh.material = skinMat;
        mesh.renderOrder = 1;
      } else if (mesh.name === 'FemaleEyes') {
        // Luminous realistic human eyes with crisp clearcoat catchlights (never hollow/black!)
        const eyeMat = new THREE.MeshPhysicalMaterial({
          map: oldMat.map ?? null,
          color: new THREE.Color('#eef7ff'),
          emissiveMap: oldMat.map ?? null,
          emissive: new THREE.Color('#7dd3fc'),
          emissiveIntensity: 0.42,
          roughness: 0.06,
          metalness: 0.0,
          clearcoat: 1.0,
          clearcoatRoughness: 0.02,
        });
        mesh.material = eyeMat;
        mesh.renderOrder = 1;
      } else if (mesh.name === 'FemaleBrows' || mesh.name === 'FemaleLashes') {
        mesh.material = new THREE.MeshStandardMaterial({
          color: new THREE.Color(mesh.name === 'FemaleLashes' ? '#04060d' : '#0b0f1b'),
          roughness: 0.72,
          metalness: 0.05,
        });
        mesh.renderOrder = 2;
      } else if (mesh.name === 'FemaleHair') {
        mesh.material = new THREE.MeshPhysicalMaterial({
          map: oldMat.map ?? null,
          color: new THREE.Color('#5c7094'), // Dark obsidian hair catching icy cyan speculars
          roughness: 0.48,
          metalness: 0.08,
          sheen: 0.65,
          sheenRoughness: 0.4,
          sheenColor: new THREE.Color('#38bdf8'),
          alphaTest: 0.34,
          side: THREE.DoubleSide,
        });
        mesh.renderOrder = 2;
      } else if (mesh.name === 'FemaleTeeth') {
        mesh.material = new THREE.MeshPhysicalMaterial({
          map: oldMat.map ?? null,
          color: new THREE.Color('#e2f2ff'),
          roughness: 0.2,
          clearcoat: 0.6,
          clearcoatRoughness: 0.18,
        });
        mesh.renderOrder = 1;
      } else if (mesh.name === 'FemaleTongue') {
        mesh.material = new THREE.MeshStandardMaterial({
          map: oldMat.map ?? null,
          color: new THREE.Color('#c97a96'),
          roughness: 0.45,
        });
        mesh.renderOrder = 1;
      } else if (mesh.name === 'HolographicOverlay') {
        // Layer 2 — Ultra-fine delicate cyan/blue/violet/rose hairline wireframe hugging her real skin
        const wireMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color('#38e8ff'),
          vertexColors: true,
          wireframe: true,
          transparent: true,
          opacity: 0.22,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        wireMatRef.current = wireMat;
        mesh.material = wireMat;
        mesh.renderOrder = 3;

        overlayGeometry = mesh.geometry;
        overlayDict = (mesh.morphTargetDictionary ?? null) as Record<string, number> | null;
        overlayInfluences = mesh.morphTargetInfluences ?? null;
      }

      if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
        entries.push({
          mesh,
          dict: mesh.morphTargetDictionary as Record<string, number>,
          influences: mesh.morphTargetInfluences,
        });
      }
    });

    // Layer 3 — Controlled glowing micro-vertices & stardust sparkles locked to HolographicOverlay morph targets
    if (overlayGeometry) {
      const ptsMat = new THREE.PointsMaterial({
        color: new THREE.Color('#7befff'),
        vertexColors: true,
        map: stardustTex,
        size: 0.025,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      pointsMatRef.current = ptsMat;
      const pts = new THREE.Points(overlayGeometry, ptsMat);
      pts.name = 'HolographicVertices';
      pts.renderOrder = 4;
      if (overlayDict && overlayInfluences) {
        pts.morphTargetDictionary = overlayDict;
        pts.morphTargetInfluences = overlayInfluences;
      }
      cloned.add(pts);
    }

    return { bustGroup: cloned, morphedEntries: entries };
  }, [gltf, skinBumpTex, stardustTex]);

  // Smoothly interpolate a named ARKit / Oculus morph target across ALL synchronized sub-meshes
  const setGlobalMorph = (name: string, target: number, dt: number, speed = 8.0) => {
    const k = Math.min(1, dt * speed);
    for (const entry of morphedEntries) {
      const idx = entry.dict[name];
      if (idx !== undefined) {
        entry.influences[idx] = THREE.MathUtils.lerp(entry.influences[idx], target, k);
      }
    }
  };

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const { pointer, assistantState, reducedMotion, audioEnergy } = useExperienceStore.getState();

    const isListening = assistantState === 'listening';
    const isThinking = assistantState === 'thinking';
    const isSpeaking = assistantState === 'speaking';
    const isError = assistantState === 'error';

    listenBlendRef.current = THREE.MathUtils.lerp(listenBlendRef.current, isListening ? 1 : 0, dt * 5);
    thinkBlendRef.current = THREE.MathUtils.lerp(thinkBlendRef.current, isThinking ? 1 : 0, dt * 4.5);
    speakBlendRef.current = THREE.MathUtils.lerp(speakBlendRef.current, isSpeaking ? 1 : 0, dt * 6);
    errorBlendRef.current = THREE.MathUtils.lerp(errorBlendRef.current, isError ? 1 : 0, dt * 5);

    // 1. Responsive heroic portrait framing (left ~41.5% desktop stage / full-bleed mobile hero)
    if (rootGroupRef.current) {
      const isDesktop = size.width >= 1024;
      const targetX = isDesktop ? -viewport.width * 0.285 : 0;
      const targetY = isDesktop ? 0.16 : 0.24;
      const baseScale = isDesktop
        ? Math.min(viewport.height * 0.34, viewport.width * 0.195)
        : Math.min(viewport.height * 0.285, viewport.width * 0.43);

      const breathingY = reducedMotion ? 0 : Math.sin(t * 1.15) * 0.022;

      rootGroupRef.current.position.x = THREE.MathUtils.lerp(rootGroupRef.current.position.x, targetX, dt * 5.5);
      rootGroupRef.current.position.y = THREE.MathUtils.lerp(
        rootGroupRef.current.position.y,
        targetY + breathingY,
        dt * 5.5,
      );
      const nextScale = THREE.MathUtils.lerp(rootGroupRef.current.scale.x, baseScale, dt * 5.5);
      rootGroupRef.current.scale.setScalar(nextScale);
    }

    // 2. Natural poised head rotation + cursor tracking (gentle desktop yaw frames her symmetrically + elegantly)
    if (headPivotRef.current) {
      const isDesktop = size.width >= 1024;
      const baseDesktopYaw = isDesktop ? 0.22 : 0.0;
      const idleDriftY = reducedMotion ? 0 : Math.sin(t * 0.46) * 0.032;
      const idleDriftX = reducedMotion ? 0 : Math.cos(t * 0.36) * 0.014;
      const listenInclineX = listenBlendRef.current * 0.045;
      const thinkTiltZ = thinkBlendRef.current * (0.048 + 0.015 * Math.sin(t * 0.9));
      const speakNodX = speakBlendRef.current * Math.sin(t * 3.6) * 0.024;

      const targetYaw = baseDesktopYaw + (reducedMotion ? 0 : pointer.x * 0.25 + idleDriftY);
      const targetPitch =
        (reducedMotion ? 0 : -pointer.y * 0.15 + idleDriftX) + listenInclineX + speakNodX;

      headPivotRef.current.rotation.y = THREE.MathUtils.lerp(headPivotRef.current.rotation.y, targetYaw, dt * 3.8);
      headPivotRef.current.rotation.x = THREE.MathUtils.lerp(headPivotRef.current.rotation.x, targetPitch, dt * 3.8);
      headPivotRef.current.rotation.z = THREE.MathUtils.lerp(headPivotRef.current.rotation.z, thinkTiltZ, dt * 3.0);
    }

    // 3. Natural real eye gaze via ARKit eyeLook morph targets (eyes lead head smoothly!)
    const gx = reducedMotion ? 0 : THREE.MathUtils.clamp(pointer.x * 0.65, -0.65, 0.65);
    const gy = reducedMotion ? 0 : THREE.MathUtils.clamp(pointer.y * 0.55, -0.55, 0.55);
    // Subtle thoughtful upward glance while thinking
    const thinkEyeUp = thinkBlendRef.current * 0.28;
    setGlobalMorph('eyeLookOutRight', Math.max(0, gx), dt, 10);
    setGlobalMorph('eyeLookInLeft', Math.max(0, gx), dt, 10);
    setGlobalMorph('eyeLookOutLeft', Math.max(0, -gx), dt, 10);
    setGlobalMorph('eyeLookInRight', Math.max(0, -gx), dt, 10);
    setGlobalMorph('eyeLookUpLeft', Math.max(0, gy) + thinkEyeUp, dt, 10);
    setGlobalMorph('eyeLookUpRight', Math.max(0, gy) + thinkEyeUp, dt, 10);
    setGlobalMorph('eyeLookDownLeft', Math.max(0, -gy), dt, 10);
    setGlobalMorph('eyeLookDownRight', Math.max(0, -gy), dt, 10);

    // 4. Natural periodic blinking (skin eyelids + eyelashes synchronized!)
    blinkTimerRef.current -= dt;
    if (blinkTimerRef.current <= 0) {
      blinkProgressRef.current = 1.0;
      blinkTimerRef.current = 2.7 + (Math.sin(t * 14.3) * 0.5 + 0.5) * 3.6;
    }
    if (blinkProgressRef.current > 0) {
      blinkProgressRef.current = Math.max(0, blinkProgressRef.current - dt * 6.8);
    }
    const blinkVal = reducedMotion ? 0 : Math.sin(blinkProgressRef.current * Math.PI);
    setGlobalMorph('eyeBlinkLeft', blinkVal, dt, 28);
    setGlobalMorph('eyeBlinkRight', blinkVal, dt, 28);

    // 5. Intelligent, warm, approachable facial expressions across all 5 states
    const smileVal = isError ? 0.0 : isThinking ? 0.04 : isSpeaking ? 0.16 : isListening ? 0.14 : 0.11;
    setGlobalMorph('mouthSmileLeft', smileVal, dt, 4.5);
    setGlobalMorph('mouthSmileRight', smileVal, dt, 4.5);
    setGlobalMorph('cheekSquintLeft', smileVal * 0.65, dt, 4.5);
    setGlobalMorph('cheekSquintRight', smileVal * 0.65, dt, 4.5);

    const browInner =
      thinkBlendRef.current * (0.36 + 0.08 * Math.sin(t * 1.7)) +
      errorBlendRef.current * 0.28 +
      speakBlendRef.current * (0.12 + 0.10 * Math.max(0, Math.sin(t * 2.5)));
    const browOuter =
      listenBlendRef.current * 0.16 +
      speakBlendRef.current * (0.14 + 0.10 * Math.max(0, Math.sin(t * 2.3 + 0.4)));
    const browDown = thinkBlendRef.current * 0.12 + errorBlendRef.current * 0.14;

    setGlobalMorph('browInnerUp', browInner, dt, 5.0);
    setGlobalMorph('browOuterUpLeft', browOuter, dt, 5.0);
    setGlobalMorph('browOuterUpRight', browOuter, dt, 5.0);
    setGlobalMorph('browDownLeft', browDown, dt, 5.0);
    setGlobalMorph('browDownRight', browDown, dt, 5.0);

    // 6. Synchronized GPU Lip-Sync (Skin, Holographic Wireframe, Vertices, Teeth & Tongue!)
    if (speakBlendRef.current > 0.005) {
      speakPhaseRef.current += dt * 8.4;
      const p = speakPhaseRef.current;
      const energy = Math.max(audioEnergy, 0.50 + 0.32 * Math.sin(p) + 0.20 * Math.cos(p * 1.67));
      const sb = speakBlendRef.current;

      const openWave = Math.max(0, 0.52 + 0.48 * Math.sin(p * 1.04)) * energy;
      const oWave = Math.max(0, Math.sin(p * 0.68 + 1.1)) * 0.62;
      const eWave = Math.max(0, Math.sin(p * 0.94 + 2.5)) * 0.52;
      const closePulse = Math.pow(Math.max(0, Math.sin(p * 0.52 + 4.0)), 6.0);

      setGlobalMorph('jawOpen', sb * openWave * (1 - closePulse * 0.85) * 0.48, dt, 16);
      setGlobalMorph('viseme_aa', sb * openWave * (1 - closePulse) * 0.54, dt, 16);
      setGlobalMorph('viseme_O', sb * oWave * (1 - closePulse) * 0.46, dt, 14);
      setGlobalMorph('viseme_E', sb * eWave * (1 - closePulse) * 0.38, dt, 14);
      setGlobalMorph('mouthFunnel', sb * oWave * 0.34, dt, 14);
      setGlobalMorph('mouthPucker', sb * oWave * 0.22, dt, 14);
      setGlobalMorph('viseme_PP', sb * closePulse * 0.62, dt, 18);
    } else {
      // Very subtle relaxed parted-lip poise in idle/listening (echoing reference image!)
      const subtlePart = isListening ? 0.045 : isError ? 0.02 : 0.03;
      setGlobalMorph('jawOpen', subtlePart, dt, 8);
      setGlobalMorph('viseme_aa', 0, dt, 10);
      setGlobalMorph('viseme_O', 0, dt, 10);
      setGlobalMorph('viseme_E', 0, dt, 10);
      setGlobalMorph('mouthFunnel', 0, dt, 10);
      setGlobalMorph('mouthPucker', 0, dt, 10);
      setGlobalMorph('viseme_PP', 0, dt, 10);
    }

    // 7. Layer 5 — State-Reactive Holographic Intensity & Scanning Illumination
    if (wireMatRef.current) {
      const scanRipple = thinkBlendRef.current * (0.07 + 0.05 * Math.sin(t * 3.8));
      const speakLift = speakBlendRef.current * (0.05 + 0.04 * Math.sin(t * 7.2));
      wireMatRef.current.opacity = 0.21 + listenBlendRef.current * 0.07 + scanRipple + speakLift;
      wireMatRef.current.color.set(isError ? '#fb7185' : isThinking ? '#60a5fa' : '#38e8ff');
    }

    if (pointsMatRef.current) {
      pointsMatRef.current.opacity =
        0.68 + listenBlendRef.current * 0.14 + thinkBlendRef.current * 0.16 + speakBlendRef.current * 0.14;
      pointsMatRef.current.color.set(isError ? '#fda4af' : '#7befff');
    }

    if (keyCyanLightRef.current) {
      keyCyanLightRef.current.intensity =
        2.35 + listenBlendRef.current * 0.55 + speakBlendRef.current * 0.35 - errorBlendRef.current * 0.5;
    }

    if (roseAccentLightRef.current) {
      roseAccentLightRef.current.intensity =
        0.48 + speakBlendRef.current * 0.24 + errorBlendRef.current * 0.65;
    }

    if (scanLightRef.current) {
      // Smooth top-to-bottom cyan optical scan sweep active during THINKING state
      scanLightRef.current.position.y = Math.sin(t * 2.1) * 1.15;
      scanLightRef.current.intensity = thinkBlendRef.current * 3.2;
    }
  });

  return (
    <group ref={rootGroupRef}>
      {/* Layer 5 — Balanced Cinematic Chiaroscuro Lighting matching reference portrait (no harsh red split!) */}
      {/* Primary electric-cyan key carving forehead, brow, nose bridge, cheekbones & slender neck */}
      <directionalLight
        ref={keyCyanLightRef}
        position={[-2.6, 1.35, 3.2]}
        intensity={2.35}
        color="#38e8ff"
      />

      {/* Cool sapphire-blue soft fill illuminating the right cheek & ear smoothly in midnight blue */}
      <directionalLight position={[2.4, 0.35, 2.5]} intensity={1.05} color="#3b82f6" />

      {/* Deep violet hair & ear silhouette back-rim light */}
      <directionalLight position={[3.0, 1.0, -1.8]} intensity={2.3} color="#7c3aed" />

      {/* Delicate restrained warm rose-magenta biological kiss localized near lips & under-nose */}
      <pointLight
        ref={roseAccentLightRef}
        position={[0.12, -0.58, 1.95]}
        distance={3.0}
        intensity={0.48}
        color="#f43f8e"
      />

      {/* Luminous cyan rim grazing the slender neck contour (signature reference glow!) */}
      <pointLight position={[-1.4, -1.35, 1.85]} distance={3.8} intensity={1.35} color="#22d3ee" />

      {/* Crisp front-top specular catchlight for realistic glossy irises */}
      <pointLight position={[-0.45, 0.78, 3.0]} distance={6.0} intensity={0.85} color="#e0f7ff" />

      {/* Controlled vertical cyan scanning light activated smoothly in THINKING state */}
      <pointLight
        ref={scanLightRef}
        position={[0.0, 0.0, 1.9]}
        distance={3.5}
        intensity={0.0}
        color="#00e5ff"
      />

      <group ref={headPivotRef}>
        <primitive object={bustGroup} />
        <NeuralConstellation />
      </group>
    </group>
  );
}

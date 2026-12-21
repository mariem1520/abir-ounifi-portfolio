import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore } from '../../store/useExperienceStore';

function createNodeGlowTexture(): THREE.CanvasTexture {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const g = ctx.createRadialGradient(cx, cx, 1, cx, cx, 42);
    g.addColorStop(0, 'rgba(240, 253, 255, 1)');
    g.addColorStop(0.22, 'rgba(56, 224, 255, 0.92)');
    g.addColorStop(0.55, 'rgba(59, 130, 246, 0.32)');
    g.addColorStop(1, 'rgba(37, 99, 235, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Layer 4 — Detached 3D Neural Constellation & Atmospheric Energy Traces:
 * Sparse glowing cyan/electric-blue/violet-pink nodes and connecting filaments
 * radiating gently outward from the temple, hair, ear, and neck into obsidian space
 * (directly echoing the upper-right constellation filaments of the reference portrait).
 */
export function NeuralConstellation() {
  const groupRef = useRef<THREE.Group>(null);
  const lineMatRef = useRef<THREE.LineBasicMaterial>(null);
  const pointsMatRef = useRef<THREE.PointsMaterial>(null);

  const glowTex = useMemo(() => createNodeGlowTexture(), []);
  useEffect(() => () => glowTex.dispose(), [glowTex]);

  const { nodeGeo, edgeGeo } = useMemo(() => {
    let seed = 91337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Place 42 nodes artfully around the upper-right temple/hair/ear arc and lower neck mist,
    // leaving her central face completely unobstructed.
    const pts: THREE.Vector3[] = [];
    const cols: number[] = [];

    const colCyan = new THREE.Color('#22d3ee');
    const colBlue = new THREE.Color('#3b82f6');
    const colViolet = new THREE.Color('#a78bfa');
    const colPink = new THREE.Color('#f472b6');

    for (let i = 0; i < 42; i++) {
      let x = 0;
      let y = 0;
      let z = 0;

      if (i < 24) {
        // Upper-right & right-temple floating constellation wing (signature reference motif)
        const angle = -0.55 + rand() * 1.95; // right side sweeping up above temple
        const radius = 0.88 + rand() * 0.78;
        x = Math.cos(angle) * radius * 0.95 + 0.12;
        y = Math.sin(angle) * radius * 0.95 + 0.16;
        z = -0.35 + rand() * 0.85;
      } else if (i < 34) {
        // Soft left-side outer rim dust traces
        const angle = Math.PI - 0.5 + rand() * 1.3;
        const radius = 0.92 + rand() * 0.55;
        x = Math.cos(angle) * radius * 0.9;
        y = Math.sin(angle) * radius * 0.85 - 0.05;
        z = -0.45 + rand() * 0.75;
      } else {
        // Subtle lower neck / collarbone stardust traces
        x = -0.75 + rand() * 1.5;
        y = -1.05 - rand() * 0.55;
        z = -0.15 + rand() * 0.7;
      }

      pts.push(new THREE.Vector3(x, y, z));

      const r = rand();
      const c = r < 0.48 ? colCyan : r < 0.74 ? colBlue : r < 0.90 ? colViolet : colPink;
      cols.push(c.r, c.g, c.b);
    }

    // Connect nearby constellation nodes with delicate filaments
    const edgeVerts: number[] = [];
    const edgeCols: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      let links = 0;
      for (let j = i + 1; j < pts.length; j++) {
        const d = pts[i].distanceTo(pts[j]);
        if (d > 0.22 && d < 0.68 && links < 3) {
          edgeVerts.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z);
          edgeCols.push(
            cols[i * 3],
            cols[i * 3 + 1],
            cols[i * 3 + 2],
            cols[j * 3],
            cols[j * 3 + 1],
            cols[j * 3 + 2],
          );
          links++;
        }
      }
    }

    const nPositions = new Float32Array(pts.length * 3);
    pts.forEach((p, idx) => {
      nPositions[idx * 3] = p.x;
      nPositions[idx * 3 + 1] = p.y;
      nPositions[idx * 3 + 2] = p.z;
    });

    const nGeo = new THREE.BufferGeometry();
    nGeo.setAttribute('position', new THREE.BufferAttribute(nPositions, 3));
    nGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cols), 3));

    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(edgeVerts), 3));
    eGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(edgeCols), 3));

    return { nodeGeo: nGeo, edgeGeo: eGeo };
  }, []);

  const targetTintRef = useRef(new THREE.Color('#7dd3fc'));
  const currentTintRef = useRef(new THREE.Color('#7dd3fc'));

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const { assistantState, pointer, reducedMotion } = useExperienceStore.getState();

    if (groupRef.current) {
      const drift = reducedMotion ? 0 : Math.sin(t * 0.45) * 0.03;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        pointer.x * 0.14 + drift,
        dt * 2.5,
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        -pointer.y * 0.08,
        dt * 2.5,
      );
      groupRef.current.position.y = reducedMotion ? 0 : Math.sin(t * 0.85) * 0.025;
    }

    // Subtle cognitive-state tint modulation across the outer constellation
    if (assistantState === 'error') {
      targetTintRef.current.set('#fb7185'); // Restrained warm rose-coral error ripple
    } else if (assistantState === 'thinking') {
      targetTintRef.current.set('#a78bfa'); // Neural violet-cyan focus
    } else if (assistantState === 'listening') {
      targetTintRef.current.set('#38bdf8'); // Crisp attentive cyan
    } else if (assistantState === 'speaking') {
      targetTintRef.current.set('#67e8f9'); // Bright luminous speech resonance
    } else {
      targetTintRef.current.set('#7dd3fc');
    }

    currentTintRef.current.lerp(targetTintRef.current, dt * 4.5);

    const pulse =
      assistantState === 'speaking'
        ? 0.14 * Math.sin(t * 6.0)
        : assistantState === 'thinking'
          ? 0.12 * Math.sin(t * 3.4)
          : assistantState === 'listening'
            ? 0.10 * Math.sin(t * 2.6)
            : assistantState === 'error'
              ? 0.14 * Math.sin(t * 4.2)
              : 0.04 * Math.sin(t * 1.4);

    if (lineMatRef.current) {
      lineMatRef.current.color.copy(currentTintRef.current);
      lineMatRef.current.opacity = Math.max(0.14, 0.24 + pulse);
    }

    if (pointsMatRef.current) {
      pointsMatRef.current.color.copy(currentTintRef.current);
      pointsMatRef.current.opacity = Math.max(0.45, 0.76 + pulse);
    }
  });

  return (
    <group ref={groupRef}>
      <lineSegments geometry={edgeGeo} renderOrder={4}>
        <lineBasicMaterial
          ref={lineMatRef}
          vertexColors
          transparent
          opacity={0.25}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>

      <points geometry={nodeGeo} renderOrder={5}>
        <pointsMaterial
          ref={pointsMatRef}
          vertexColors
          map={glowTex}
          size={0.09}
          sizeAttenuation
          transparent
          opacity={0.78}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
}

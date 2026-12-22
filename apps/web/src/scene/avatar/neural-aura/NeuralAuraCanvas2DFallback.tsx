import { useEffect, useRef } from 'react';
import { useExperienceStore } from '../../../store/useExperienceStore';
import { evaluateSpeechArticulationTargets } from './speechArticulation';
import { useNeuralAuraData } from './useNeuralAuraData';

/**
 * High-craft HTML5 Canvas 2D fallback renderer for P4 — NEURAL AURA.
 * Automatically activates if Google Chrome (or any browser) has WebGL 2 disabled,
 * blocked by an extension/policy, limited to WebGL 1, or experiences unrecoverable
 * GPU context loss—ensuring P4 Neural Aura ALWAYS renders, animates, turns smoothly
 * toward the viewer when speaking, and reacts to real audio energy.
 */
export function NeuralAuraCanvas2DFallback() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const data = useNeuralAuraData();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let curYaw = 0.95;
    let curPitch = 0;
    let speakHold = 0;
    let speakBlend = 0;
    let listenBlend = 0;
    let thinkBlend = 0;
    let errorBlend = 0;

    // Deterministic ambient background stars
    const stars: { x: number; y: number; r: number; ph: number; amber: boolean }[] = [];
    let seed = 91337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 110; i++) {
      stars.push({
        x: rand(),
        y: rand(),
        r: 0.6 + rand() * 1.4,
        ph: rand() * Math.PI * 2,
        amber: rand() < 0.14,
      });
    }

    // Pre-subsample surface edges & cloud points for crisp 60fps 2D Canvas rendering on any laptop
    const positions = data?.surface.positions ?? [];
    const edges = data?.surface.edges ?? [];
    const cloudPos = data?.cloud.positions ?? [];
    const vCount = Math.floor(positions.length / 3);
    const edgeStep = edges.length > 6000 ? 4 : 2;
    const cloudStep = cloudPos.length > 4500 ? 6 : 3;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      const { assistantState, pointer, reducedMotion } = useExperienceStore.getState();
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isDesktop = w >= 1024;

      if (assistantState === 'speaking') {
        speakHold = 0.42;
      } else if (speakHold > 0) {
        speakHold = Math.max(0, speakHold - dt);
      }
      const speakingEngaged = assistantState === 'speaking' || speakHold > 0;

      const damp = (cur: number, dst: number, rate: number) => cur + (dst - cur) * (1 - Math.exp(-dt * rate));
      speakBlend = damp(speakBlend, assistantState === 'speaking' ? 1 : 0, 5.5);
      listenBlend = damp(listenBlend, assistantState === 'listening' ? 1 : 0, 4.5);
      thinkBlend = damp(thinkBlend, assistantState === 'thinking' ? 1 : 0, 4.0);
      errorBlend = damp(errorBlend, assistantState === 'error' ? 1 : 0, 4.5);

      const vis = evaluateSpeechArticulationTargets(speakBlend, listenBlend, elapsed);
      const energy = vis.energy;

      // Exact same smooth front-facing turn logic as WebGL P4
      const restYaw = isDesktop ? 1.06 : 0.78;
      const frontYaw = isDesktop ? 0.30 : 0.0;
      const listenYaw = restYaw + (frontYaw - restYaw) * 0.32;
      let targetYaw = restYaw;
      if (speakingEngaged) {
        targetYaw = frontYaw + (reducedMotion ? 0 : Math.sin(elapsed * 1.4) * 0.04 * (0.3 + energy * 0.7));
      } else if (listenBlend > 0.05) {
        targetYaw = restYaw + (listenYaw - restYaw) * listenBlend;
      }
      if (!reducedMotion) {
        targetYaw += pointer.x * (speakingEngaged ? 0.10 : 0.22) + Math.sin(elapsed * 0.45) * 0.04;
      }
      const targetPitch =
        (speakingEngaged ? 0.03 + (reducedMotion ? 0 : Math.sin(elapsed * 2.4) * 0.03 * energy) : 0) +
        (reducedMotion ? 0 : -pointer.y * 0.12);

      curYaw = damp(curYaw, targetYaw, speakingEngaged ? 2.6 : 1.7);
      curPitch = damp(curPitch, targetPitch, 2.8);

      // 1. Deep obsidian cosmic backdrop + subtle nebula glow
      ctx.fillStyle = '#03050c';
      ctx.fillRect(0, 0, w, h);

      const cx = isDesktop ? w * 0.215 : w * 0.5;
      const cy = isDesktop ? h * 0.47 : h * 0.45;
      const scale = Math.min(isDesktop ? w * 0.18 : w * 0.36, h * 0.27);

      const neb = ctx.createRadialGradient(cx, cy, scale * 0.08, cx, cy, scale * 1.75);
      if (errorBlend > 0.4) {
        neb.addColorStop(0, `rgba(251, 113, 133, ${0.22 + errorBlend * 0.12})`);
      } else if (thinkBlend > 0.4) {
        neb.addColorStop(0, `rgba(167, 139, 250, ${0.20 + thinkBlend * 0.12})`);
      } else {
        neb.addColorStop(0, `rgba(0, 212, 255, ${0.16 + speakBlend * (0.10 + energy * 0.12)})`);
      }
      neb.addColorStop(0.5, 'rgba(30, 58, 138, 0.10)');
      neb.addColorStop(1, 'rgba(3, 5, 12, 0)');
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, w, h);

      // 2. Subtle starfield
      for (const st of stars) {
        const tw = reducedMotion ? 0.6 : 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(elapsed * 1.3 + st.ph));
        ctx.fillStyle = st.amber ? `rgba(251, 191, 36, ${tw * 0.42})` : `rgba(190, 232, 255, ${tw * 0.55})`;
        ctx.beginPath();
        ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Concentric reactive neural state aura rings
      const ringAlpha = 0.12 + speakBlend * (0.28 + energy * 0.22) + listenBlend * 0.28 + thinkBlend * 0.24;
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const rad = scale * (0.98 + rIdx * 0.22) * (1 - listenBlend * 0.12 + speakBlend * energy * 0.05);
        ctx.strokeStyle =
          errorBlend > 0.4
            ? `rgba(251, 113, 133, ${ringAlpha * (0.75 - rIdx * 0.18)})`
            : thinkBlend > 0.4 && rIdx === 1
              ? `rgba(251, 191, 36, ${ringAlpha * 0.65})`
              : `rgba(34, 211, 238, ${ringAlpha * (0.75 - rIdx * 0.18)})`;
        ctx.lineWidth = rIdx === 0 ? 1.15 : 0.8;
        ctx.beginPath();
        ctx.ellipse(
          cx,
          cy + scale * 0.08,
          rad,
          rad * (0.94 + Math.sin(elapsed * 0.8 + rIdx) * 0.04),
          (rIdx - 1) * 0.25 + (reducedMotion ? 0 : elapsed * 0.08 * (rIdx % 2 === 0 ? 1 : -1)),
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }

      // 4. 3D-projected P4 Neural Aura silhouette mesh & cosmic particles
      const cosY = Math.cos(curYaw);
      const sinY = Math.sin(curYaw);
      const cosX = Math.cos(curPitch);
      const sinX = Math.sin(curPitch);
      const floatY = reducedMotion ? 0 : Math.sin(elapsed * 1.1) * 0.04 * scale;

      const project = (x: number, y: number, z: number): [number, number, number] => {
        const rx = x * cosY + z * sinY;
        const rz = -x * sinY + z * cosY;
        const ry = y * cosX - rz * sinX;
        const fz = y * sinX + rz * cosX;
        const persp = 4.6 / Math.max(1.5, 4.6 - fz);
        return [cx + rx * scale * persp, cy - ry * scale * persp + floatY, fz];
      };

      if (vCount > 0) {
        const projectedX = new Float32Array(vCount);
        const projectedY = new Float32Array(vCount);
        const projectedZ = new Float32Array(vCount);
        const jawShift = speakBlend * (vis.open * 0.085 + vis.round * 0.045);

        for (let i = 0; i < vCount; i++) {
          const px = positions[i * 3];
          let py = positions[i * 3 + 1];
          const pz = positions[i * 3 + 2];
          // Subtle jaw/mouth region articulation synchronized with real audio
          if (jawShift > 0.001 && py < -0.35 && py > -0.95 && pz > 0.15) {
            py -= jawShift * Math.min(1, (pz - 0.15) * 1.8);
          }
          const [sx, sy, sz] = project(px, py, pz);
          projectedX[i] = sx;
          projectedY[i] = sy;
          projectedZ[i] = sz;
        }

        // Flowing posterior neural filaments
        ctx.lineWidth = 0.9;
        for (let f = 0; f < 18; f++) {
          const t = f / 17;
          const y0 = -1.1 + t * 1.9;
          const [sx, sy] = project(-0.25, y0, -0.45);
          const sway = reducedMotion ? 0 : Math.sin(elapsed * (1.2 + speakBlend * 1.5) + f * 0.7) * (12 + energy * 16);
          const grad = ctx.createLinearGradient(sx, sy, sx - scale * 1.2, sy + sway);
          const colBase = f % 4 === 0 ? '251, 191, 36' : '34, 211, 238';
          grad.addColorStop(0, `rgba(${colBase}, ${0.34 + speakBlend * energy * 0.25})`);
          grad.addColorStop(1, `rgba(${colBase}, 0)`);
          ctx.strokeStyle = grad;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(sx - scale * 0.55, sy + sway * 0.6, sx - scale * 1.2, sy + sway);
          ctx.stroke();
        }

        // Delicate luminous facial neural wireframe edges
        ctx.lineWidth = 0.72;
        ctx.strokeStyle =
          errorBlend > 0.4
            ? 'rgba(251, 113, 133, 0.42)'
            : `rgba(56, 226, 255, ${0.34 + speakBlend * (0.12 + energy * 0.18)})`;
        ctx.beginPath();
        for (let i = 0; i < edges.length - 1; i += edgeStep) {
          const a = edges[i];
          const b = edges[i + 1];
          if (projectedZ[a] < -0.55 && projectedZ[b] < -0.55) continue;
          ctx.moveTo(projectedX[a], projectedY[a]);
          ctx.lineTo(projectedX[b], projectedY[b]);
        }
        ctx.stroke();

        // Luminous synaptic cloud nodes
        for (let i = 0; i < cloudPos.length; i += cloudStep) {
          const [sx, sy, sz] = project(cloudPos[i], cloudPos[i + 1], cloudPos[i + 2]);
          if (sz < -0.4) continue;
          const isAmber = (i / 3) % 13 === 0;
          const a = Math.min(0.85, 0.28 + Math.max(0, sz) * 0.45 + speakBlend * energy * 0.2);
          ctx.fillStyle =
            errorBlend > 0.4
              ? `rgba(251, 113, 133, ${a})`
              : isAmber
                ? `rgba(251, 191, 36, ${a * 0.85})`
                : `rgba(165, 243, 252, ${a})`;
          ctx.fillRect(sx, sy, isAmber ? 2.1 : 1.5, isAmber ? 2.1 : 1.5);
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [data]);

  return (
    <canvas
      ref={canvasRef}
      data-renderer="canvas2d-fallback"
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  );
}

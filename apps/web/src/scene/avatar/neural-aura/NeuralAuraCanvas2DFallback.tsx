import { useEffect, useRef } from 'react';
import { useExperienceStore } from '../../../store/useExperienceStore';
import { evaluateSpeechArticulationTargets, speechSyncChannel } from './speechArticulation';
import {
  buildLiveFacialWeights,
  computePresenterPoseTargets,
  evaluateSplineInto,
  stepNaturalBlink,
  type BlinkControllerState,
} from './facialRigEval';
import {
  useNeuralAuraLineArt,
  type FacialRigSpline,
  type LineArtEyeSpec,
} from './useNeuralAuraData';

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function makeStarStamp(r: number, g: number, b: number, size = 28): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const half = size / 2;
  const gr = ctx.createRadialGradient(half, half, 0, half, half, half);
  gr.addColorStop(0.0, 'rgba(235, 252, 255, 0.96)');
  gr.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, 0.65)`);
  gr.addColorStop(0.65, `rgba(${r}, ${g}, ${b}, 0.14)`);
  gr.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, size, size);
  return c;
}

interface GlowCurveOpts {
  coreRgb: [number, number, number];
  midRgb: [number, number, number];
  haloRgb: [number, number, number];
  coreW: number;
  glowW: number;
  alpha: number;
  taperEnds?: boolean;
  minEnd?: number;
  haloAlpha?: number;
  midAlpha?: number;
  pulsePos?: number;
}

/**
 * Milestone C8 Exact Visual-Twin HD Canvas 2D Pure Line-Art Engine.
 *
 * Activates automatically when a user's Chrome profile blocks WebGL 2 or triggers context loss.
 * Renders the EXACT same `abir-p4-lineart-c8-cc0.json` pure line-art 3D contours, delicate eyes
 * & lashes, hollow line-art iris rings, minimal nose, pure line-art speaking lips, graceful
 * asymmetric crown & neck curves, restrained flowing neural filaments, and sparse star-nodes
 * using identical kinematics, natural blinking, and real TTS viseme + Web Audio FFT synchronization.
 */
export function NeuralAuraCanvas2DFallback() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const data = useNeuralAuraLineArt();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    // Pre-baked nebula backdrop & crisp twinkling star stamps for smooth 50-60fps rendering
    const nebulaCanvas = document.createElement('canvas');
    nebulaCanvas.width = 480;
    nebulaCanvas.height = 300;
    let nebulaIsDesktop: boolean | null = null;

    const rebuildNebulaBackdrop = (isDesktop: boolean) => {
      nebulaIsDesktop = isDesktop;
      const nw = nebulaCanvas.width;
      const nh = nebulaCanvas.height;
      const nctx = nebulaCanvas.getContext('2d')!;
      nctx.globalCompositeOperation = 'source-over';
      nctx.fillStyle = '#02040b';
      nctx.fillRect(0, 0, nw, nh);

      const headCx = (isDesktop ? 0.21 : 0.5) * nw;
      const headCy = (isDesktop ? 0.48 : 0.47) * nh;
      const rMain = Math.min(nw, nh) * (isDesktop ? 0.52 : 0.62);

      nctx.globalCompositeOperation = 'lighter';
      const g1 = nctx.createRadialGradient(headCx, headCy, 0, headCx, headCy, rMain);
      g1.addColorStop(0.0, 'rgba(10, 48, 108, 0.28)');
      g1.addColorStop(0.45, 'rgba(26, 20, 74, 0.16)');
      g1.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      nctx.fillStyle = g1;
      nctx.fillRect(0, 0, nw, nh);

      const g2 = nctx.createRadialGradient(headCx * 0.9, headCy * 1.12, 0, headCx * 0.9, headCy * 1.12, rMain * 0.95);
      g2.addColorStop(0.0, 'rgba(46, 22, 106, 0.18)');
      g2.addColorStop(0.65, 'rgba(12, 24, 62, 0.08)');
      g2.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      nctx.fillStyle = g2;
      nctx.fillRect(0, 0, nw, nh);
    };

    const stamps = {
      cyan: makeStarStamp(44, 214, 255, 24),
      blue: makeStarStamp(56, 130, 255, 24),
      violet: makeStarStamp(138, 92, 246, 24),
      amber: makeStarStamp(255, 192, 74, 28),
      coral: makeStarStamp(250, 114, 126, 26),
    };

    const stars: { x: number; y: number; r: number; ph: number; kind: number }[] = [];
    for (let i = 0; i < 200; i++) {
      stars.push({
        x: ((i * 73.13) % 1000) / 1000,
        y: ((i * 41.79 + 193) % 1000) / 1000,
        r: 0.7 + ((i * 17) % 10) * 0.14,
        ph: ((i * 29.3) % 100) / 100,
        kind: i % 3,
      });
    }

    // Live damped animation states (exact parity with WebGL 2 PrototypeNeuralAura)
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let listenBlend = 0;
    let thinkBlend = 0;
    let speakBlend = 0;
    let errorBlend = 0;
    let speakHold = 0;
    let speakFocus = 0;
    let phraseEnergy = 0;
    let motionPhase = 0;

    let smoothJaw = 0;
    let smoothOpen = 0;
    let smoothRound = 0;
    let smoothSpread = 0;
    let smoothFric = 0;
    let smoothClose = 0;
    let smoothEnergy = 0;

    let curRootX = 0;
    let curRootY = 0.24;
    let curScale = 1.0;
    let curYaw = 0.42;
    let curPitch = 0;
    let curRoll = 0;
    let gazeX = 0;
    let gazeY = 0;
    let smoothBrow = 0;
    const blinkCtrl: BlinkControllerState = { timer: 2.2, phase: 0, pendingDouble: false };

    let tabVisible = document.visibilityState !== 'hidden';
    let focalPx = 1000;
    let vpWidth = 6.0;
    let vpHeight = 3.5;

    const FOV_TAN = Math.tan((38 * Math.PI) / 360);
    const CAM_Z = 5.1;
    const CAM_Y = 0.05;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      focalPx = (h * 0.5) / FOV_TAN;
      vpHeight = 2 * CAM_Z * FOV_TAN;
      vpWidth = vpHeight * (w / h);
    };

    const onVisibility = () => {
      tabVisible = document.visibilityState !== 'hidden';
      lastTime = performance.now();
    };

    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);

    // Zero-allocation scratch buffers sized cleanly above longest contour polyline (123+ pts)
    const maxContourPts = data ? Math.max(256, ...data.contours.map((c) => c.points.length)) : 256;
    const splineTmp = new Float32Array(maxContourPts * 3);
    const upLidTmp = new Float32Array(64 * 3);
    const loLidTmp = new Float32Array(64 * 3);

    const buildSmoothPath = (pts2d: [number, number][]) => {
      const n = pts2d.length;
      if (n < 2) return;
      ctx.beginPath();
      ctx.moveTo(pts2d[0][0], pts2d[0][1]);
      if (n === 2) {
        ctx.lineTo(pts2d[1][0], pts2d[1][1]);
        return;
      }
      for (let i = 1; i < n - 1; i++) {
        const mx = (pts2d[i][0] + pts2d[i + 1][0]) * 0.5;
        const my = (pts2d[i][1] + pts2d[i + 1][1]) * 0.5;
        ctx.quadraticCurveTo(pts2d[i][0], pts2d[i][1], mx, my);
      }
      ctx.lineTo(pts2d[n - 1][0], pts2d[n - 1][1]);
    };

    const drawSilkGlowCurve = (pts2d: [number, number][], opts: GlowCurveOpts) => {
      const n = pts2d.length;
      if (n < 2) return;
      const {
        coreRgb,
        midRgb,
        haloRgb,
        coreW,
        glowW,
        alpha,
        taperEnds = true,
        minEnd = 0.0,
        haloAlpha = 0.20,
        midAlpha = 0.38,
        pulsePos = -1,
      } = opts;

      const makeStyle = (rgb: [number, number, number], a: number) => {
        const clamped = clamp01(a);
        if (!taperEnds) return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamped})`;
        const p0 = pts2d[0];
        const p1 = pts2d[n - 1];
        if (
          !Number.isFinite(p0[0]) ||
          !Number.isFinite(p0[1]) ||
          !Number.isFinite(p1[0]) ||
          !Number.isFinite(p1[1]) ||
          Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) < 6
        ) {
          return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamped})`;
        }
        const g = ctx.createLinearGradient(p0[0], p0[1], p1[0], p1[1]);
        const eA = clamped * minEnd;
        g.addColorStop(0.0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${eA})`);
        g.addColorStop(0.14, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamped * 0.88})`);
        g.addColorStop(0.5, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamped})`);
        g.addColorStop(0.86, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamped * 0.88})`);
        g.addColorStop(1.0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${eA})`);
        return g;
      };

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = 1;

      if (glowW > 0 && haloAlpha > 0) {
        ctx.strokeStyle = makeStyle(haloRgb, alpha * haloAlpha);
        ctx.lineWidth = glowW * 1.85;
        buildSmoothPath(pts2d);
        ctx.stroke();

        ctx.strokeStyle = makeStyle(midRgb, alpha * midAlpha);
        ctx.lineWidth = glowW * 0.72;
        buildSmoothPath(pts2d);
        ctx.stroke();
      }

      ctx.strokeStyle = makeStyle(coreRgb, alpha);
      ctx.lineWidth = coreW;
      buildSmoothPath(pts2d);
      ctx.stroke();

      if (pulsePos >= 0 && n >= 5) {
        const idx = Math.floor(pulsePos * (n - 2));
        const sub = pts2d.slice(Math.max(0, idx - 1), Math.min(n, idx + 3));
        if (sub.length >= 2) {
          ctx.strokeStyle = `rgba(225, 254, 255, ${clamp01(alpha * 0.85)})`;
          ctx.lineWidth = coreW * 1.4;
          buildSmoothPath(sub);
          ctx.stroke();
        }
      }
    };

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (!tabVisible) return;

      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.05);
      lastTime = now;
      elapsed += dt;

      const { assistantState, avatarViewPreset, pointer, reducedMotion, qualityTier, ttsSyncMode } =
        useExperienceStore.getState();
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      const isDesktop = w >= 1024;
      const t = reducedMotion ? elapsed * 0.15 : elapsed;

      const damp = (cur: number, dst: number, rate: number) =>
        cur + (dst - cur) * (1 - Math.exp(-dt * rate));

      listenBlend = damp(listenBlend, assistantState === 'listening' ? 1 : 0, 4.6);
      thinkBlend = damp(thinkBlend, assistantState === 'thinking' ? 1 : 0, 4.0);
      speakBlend = damp(speakBlend, assistantState === 'speaking' ? 1 : 0, 6.2);
      errorBlend = damp(errorBlend, assistantState === 'error' ? 1 : 0, 4.5);

      if (assistantState === 'speaking') {
        speakHold = 0.55;
      } else if (speakHold > 0) {
        speakHold = Math.max(0, speakHold - dt);
      }
      const speakingEngaged = assistantState === 'speaking' || speakHold > 0;
      speakFocus = damp(speakFocus, speakingEngaged ? 1 : 0, speakingEngaged ? 2.5 : 1.5);

      const targetVis = evaluateSpeechArticulationTargets(
        errorBlend > 0.25 ? 0 : speakBlend,
        listenBlend,
        elapsed,
      );
      const smoothLerp = (cur: number, dst: number, fast = 16, release = 10.5) =>
        damp(cur, dst, dst > cur ? fast : release);

      const motionScale = reducedMotion ? 0.35 : 1.0;
      smoothJaw = smoothLerp(smoothJaw, targetVis.jaw * motionScale, 14.5, 9.5);
      smoothOpen = smoothLerp(smoothOpen, targetVis.open * motionScale, 16.0, 11.0);
      smoothRound = smoothLerp(smoothRound, targetVis.round * motionScale, 15.5, 10.5);
      smoothSpread = smoothLerp(smoothSpread, targetVis.spread * motionScale, 16.5, 11.0);
      smoothFric = smoothLerp(smoothFric, targetVis.fricative * motionScale, 18.0, 12.0);
      smoothClose = smoothLerp(smoothClose, targetVis.closed * motionScale, 18.0, 11.5);
      smoothEnergy = smoothLerp(smoothEnergy, targetVis.energy, 15.0, 10.0);

      const instDrive =
        speakBlend * Math.min(1, smoothEnergy * 0.92 + (smoothJaw + smoothOpen + smoothRound + smoothSpread) * 0.28);
      phraseEnergy = damp(phraseEnergy, instDrive, instDrive > phraseEnergy ? 7.0 : 3.0);
      if (!reducedMotion) {
        motionPhase += dt * (1.0 + speakBlend * (0.62 + phraseEnergy * 1.18) + thinkBlend * 0.45);
      }

      // Exact matching framing & scale as WebGL 2 PrototypeNeuralAura
      const targetX = isDesktop ? -vpWidth * 0.272 : 0.0;
      const targetY = isDesktop ? 0.24 : 0.30;
      const baseScale = isDesktop
        ? Math.min(vpHeight * 0.278, vpWidth * 0.162)
        : Math.min(vpHeight * 0.248, vpWidth * 0.368);
      const floatY = reducedMotion
        ? 0
        : Math.sin(elapsed * 0.92) * 0.020 + speakFocus * (0.012 + Math.sin(motionPhase * 1.15) * 0.008 * phraseEnergy);
      const speakScaleLift = reducedMotion ? 1 : 1 + speakFocus * (0.006 + phraseEnergy * 0.008);

      curRootX = damp(curRootX, targetX, 4.8);
      curRootY = damp(curRootY, targetY + floatY, 4.8);
      curScale = damp(curScale, baseScale * speakScaleLift, 4.5);

      const pose = computePresenterPoseTargets({
        assistantState,
        avatarViewPreset,
        isDesktop,
        targetX,
        camZ: CAM_Z,
        pointerX: pointer.x,
        pointerY: pointer.y,
        reducedMotion,
        elapsed,
        motionPhase,
        listen: listenBlend,
        think: thinkBlend,
        speak: speakBlend,
        error: errorBlend,
        speakFocus,
        phraseEnergy,
      });

      const blinkVal = stepNaturalBlink(blinkCtrl, dt, elapsed, reducedMotion);
      gazeX = damp(gazeX, pose.gazeX, 6.5);
      gazeY = damp(gazeY, pose.gazeY, 6.5);
      smoothBrow = damp(smoothBrow, pose.browLift, 4.8);

      curYaw = damp(curYaw, pose.targetYaw, speakingEngaged ? 2.6 : 2.0);
      curPitch = damp(curPitch, pose.targetPitch, speakingEngaged ? 3.2 : 2.6);
      curRoll = damp(curRoll, pose.targetRoll, 2.6);

      const liveWeights = buildLiveFacialWeights(
        {
          jaw: smoothJaw,
          open: smoothOpen,
          round: smoothRound,
          spread: smoothSpread,
          fricative: smoothFric,
          closed: smoothClose,
          teethHint: 0,
          energy: smoothEnergy,
          highBand: 0,
        },
        speakBlend,
        errorBlend,
        blinkVal,
        smoothBrow,
      );

      (window as unknown as Record<string, unknown>).__p4Motion = {
        state: assistantState,
        viewPreset: avatarViewPreset,
        yaw: Number(curYaw.toFixed(3)),
        yawDeg: Number(((curYaw * 180) / Math.PI).toFixed(1)),
        pitch: Number(curPitch.toFixed(3)),
        roll: Number(curRoll.toFixed(3)),
        restYaw: Number(pose.restYaw.toFixed(3)),
        frontYaw: Number(pose.frontYaw.toFixed(3)),
        speakFocus: Number(speakFocus.toFixed(3)),
        phraseEnergy: Number(phraseEnergy.toFixed(3)),
        jawOpen: Number(smoothJaw.toFixed(3)),
        viseme: assistantState === 'speaking' ? speechSyncChannel.activeViseme : 'REST',
        mouthSyncMode: ttsSyncMode,
        visemeOpen: Number(smoothOpen.toFixed(3)),
        visemeRound: Number(smoothRound.toFixed(3)),
        visemeSpread: Number(smoothSpread.toFixed(3)),
        blink: Number(blinkVal.toFixed(3)),
        renderer: 'canvas2d-fallback',
      };

      // LAYER 0: Obsidian cosmic nebula & subtle twinkling starfield
      if (nebulaIsDesktop !== isDesktop) rebuildNebulaBackdrop(isDesktop);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.drawImage(nebulaCanvas, 0, 0, w, h);

      ctx.globalCompositeOperation = 'lighter';
      const starLimit = qualityTier === 'high' ? 200 : qualityTier === 'medium' ? 140 : 90;
      const starPx = reducedMotion ? 0 : -pointer.x * 18;
      const starPy = reducedMotion ? 0 : pointer.y * 14;
      const starStamps = [stamps.cyan, stamps.blue, stamps.violet];
      for (let i = 0; i < starLimit; i++) {
        const st = stars[i];
        const tw = reducedMotion ? 0.6 : 0.45 + 0.55 * Math.sin(t * (0.7 + (st.ph % 1) * 1.1) + st.ph * 6.28);
        const sx = st.x * w + starPx;
        const sy = st.y * h + starPy;
        const sz = st.r * (0.9 + tw * 0.32) * 2.2;
        ctx.globalAlpha = tw * 0.62;
        ctx.drawImage(starStamps[st.kind], sx - sz * 0.5, sy - sz * 0.5, sz, sz);
      }

      const cosY = Math.cos(curYaw), sinY = Math.sin(curYaw);
      const cosX = Math.cos(curPitch), sinX = Math.sin(curPitch);
      const cosZ = Math.cos(curRoll), sinZ = Math.sin(curRoll);

      const projectRoot = (lx: number, ly: number, lz: number): [number, number] => {
        const wx = curRootX + lx * curScale;
        const wy = curRootY + ly * curScale;
        const wz = lz * curScale;
        const depth = Math.max(0.6, CAM_Z - wz);
        const persp = focalPx / depth;
        return [w * 0.5 + wx * persp, h * 0.5 - (wy - CAM_Y) * persp];
      };

      const projectHead = (lx: number, ly: number, lz: number): [number, number, number, number] => {
        const x1 = lx * cosZ - ly * sinZ;
        const y1 = lx * sinZ + ly * cosZ;
        const y2 = y1 * cosX - lz * sinX;
        const z2 = y1 * sinX + lz * cosX;
        const rx = x1 * cosY + z2 * sinY;
        const rz = -x1 * sinY + z2 * cosY;
        const wx = curRootX + rx * curScale;
        const wy = curRootY + y2 * curScale;
        const wz = rz * curScale;
        const depth = Math.max(0.6, CAM_Z - wz);
        const persp = focalPx / depth;
        return [w * 0.5 + wx * persp, h * 0.5 - (wy - CAM_Y) * persp, rz, persp];
      };

      // Subtle Outer Acoustic State Rings framed cleanly behind the pure line-art silhouette (never crossing eyes/lips!)
      const ringRadii = [1.46, 1.74, 2.02];
      for (let idx = 0; idx < 3; idx++) {
        const idleBase = idx === 0 ? 0.03 : 0.01;
        const activeBoost =
          listenBlend * (0.28 - idx * 0.06) +
          thinkBlend * (0.26 - idx * 0.05) +
          speakBlend * (0.26 - idx * 0.06) +
          errorBlend * (0.26 - idx * 0.06);
        const op = Math.min(0.32, idleBase + activeBoost);
        if (op < 0.015) continue;

        const spin = reducedMotion ? 0 : 0.06 + thinkBlend * 0.28 + listenBlend * 0.12;
        const rxA = 0.08 + idx * 0.10 + Math.sin(t * 0.28 + idx) * (0.06 + thinkBlend * 0.10);
        const ryA = -0.10 + idx * 0.14 + Math.sin(t * 0.24 + idx) * 0.14;
        const crX = Math.cos(rxA), srX = Math.sin(rxA);
        const crY = Math.cos(ryA), srY = Math.sin(ryA);
        const pull = listenBlend * (0.16 + smoothEnergy * 0.10);
        const speakDisp = speakBlend * (0.03 + smoothEnergy * 0.055) * (1 - idx * 0.16);
        const baseR = ringRadii[idx];
        const zBack = -0.52 - idx * 0.14;

        ctx.globalAlpha = op;
        ctx.lineWidth = idx === 0 ? 0.9 : 0.68;
        ctx.strokeStyle =
          errorBlend > 0.5
            ? 'rgba(250, 112, 118, 0.72)'
            : thinkBlend > 0.45 && idx === 1
              ? 'rgba(167, 139, 250, 0.64)'
              : 'rgba(34, 198, 255, 0.56)';
        ctx.beginPath();
        for (let k = 0; k <= 52; k++) {
          const a = (k / 52) * Math.PI * 2;
          const wave = Math.sin(a * 6 + t * 6.4 + idx * 1.6 + spin) * 0.55 + Math.cos(a * 11 - t * 8.6) * 0.3;
          const rMod = (1 - pull) * (1 + wave * speakDisp);
          const px0 = Math.cos(a) * baseR * rMod;
          const py0 = Math.sin(a) * baseR * 1.05 * rMod;
          const pz0 = Math.sin(a * 5 - t * 4.5 + idx) * speakBlend * 0.04;
          const ry1 = py0 * crX - pz0 * srX;
          const rz1 = py0 * srX + pz0 * crX;
          const rx2 = px0 * crY + rz1 * srY;
          const rz2 = -px0 * srY + rz1 * crY + zBack;
          const [sx, sy] = projectRoot(rx2, ry1 - 0.14, rz2);
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }

      if (!data) return;

      // State-aware color palettes (identical to WebGL 2 lineArtShaders.ts!)
      const mixRgb = (a: [number, number, number], b: [number, number, number], k: number): [number, number, number] => [
        Math.round(a[0] + (b[0] - a[0]) * k),
        Math.round(a[1] + (b[1] - a[1]) * k),
        Math.round(a[2] + (b[2] - a[2]) * k),
      ];

      let cHalo: [number, number, number] = [10, 116, 252];
      let cMid: [number, number, number] = [28, 208, 255];
      let cCore: [number, number, number] = [194, 250, 255];
      let cContour: [number, number, number] = [52, 186, 248];

      if (thinkBlend > 0.02) {
        cHalo = mixRgb(cHalo, [106, 72, 245], thinkBlend * 0.46);
        cMid = mixRgb(cMid, [138, 118, 255], thinkBlend * 0.28);
      }
      if (errorBlend > 0.02) {
        cHalo = mixRgb(cHalo, [214, 68, 92], errorBlend * 0.86);
        cMid = mixRgb(cMid, [245, 114, 134], errorBlend * 0.86);
        cCore = mixRgb(cCore, [255, 206, 218], errorBlend * 0.84);
        cContour = mixRgb(cContour, [224, 96, 116], errorBlend * 0.84);
      }

      const activeSpeak = errorBlend > 0.25 ? 0 : speakBlend;
      const evalProjSpline = (sp: FacialRigSpline, isUpperInner = false): [number, number][] => {
        const n = evaluateSplineInto(sp, liveWeights, splineTmp);
        const archLift = isUpperInner
          ? (liveWeights.jaw * 0.62 + liveWeights.aa * 0.34 + liveWeights.ee * 0.20) * 0.011
          : 0;
        const out: [number, number][] = new Array(n);
        for (let i = 0; i < n; i++) {
          let y = splineTmp[i * 3 + 1];
          if (archLift > 0.0005) {
            const frac = n > 1 ? i / (n - 1) : 0.5;
            y += Math.sin(frac * Math.PI) * archLift;
          }
          const [sx, sy] = projectHead(splineTmp[i * 3], y, splineTmp[i * 3 + 2]);
          out[i] = [sx, sy];
        }
        return out;
      };

      // LAYER 1: 18 Delicate Flowing Neural Filaments + 22 Sparse Star-Nodes
      const waveGain = (1 + activeSpeak * smoothEnergy * 0.85 + thinkBlend * 0.35) * (reducedMotion ? 0.15 : 1);
      for (let i = 0; i < data.filaments.length; i++) {
        const fl = data.filaments[i];
        const n = fl.points.length;
        const pts2: [number, number][] = new Array(n);
        for (let k = 0; k < n; k++) {
          const along = k / Math.max(1, n - 1);
          const p = fl.points[k];
          const swayY = Math.sin(t * 0.95 - along * 3.0 + fl.seed * 6.283) * 0.026 * along * waveGain;
          const swayZ = Math.cos(t * 0.72 - along * 2.5 + fl.seed * 8.1) * 0.016 * along * waveGain;
          const listenPull = listenBlend * (0.14 + smoothEnergy * 0.12) * along;
          const [sx, sy] = projectHead(p[0] * (1 - listenPull * 0.35), p[1] + swayY, p[2] + swayZ + listenPull * 0.22);
          pts2[k] = [sx, sy];
        }
        const pulseSpeed = 0.32 * (1 + thinkBlend * 1.15 + activeSpeak * smoothEnergy * 0.72);
        const pulsePos = fl.pulse ? (t * pulseSpeed + fl.seed) % 1 : -1;
        drawSilkGlowCurve(pts2, {
          coreRgb: cContour,
          midRgb: cMid,
          haloRgb: cHalo,
          coreW: 0.7,
          glowW: 2.2,
          alpha: 0.28 + activeSpeak * smoothEnergy * 0.14 + thinkBlend * 0.08,
          haloAlpha: 0.10,
          midAlpha: 0.20,
          taperEnds: true,
          minEnd: 0,
          pulsePos,
        });
      }

      for (const nd of data.nodes) {
        const [sx, sy] = projectHead(nd.p[0], nd.p[1], nd.p[2]);
        const tw = 0.52 + 0.48 * Math.sin(t * (1.2 + nd.seed * 1.4) + nd.seed * 18.85);
        const sz = (5.5 + nd.r * 5.0) * (0.9 + tw * 0.16);
        ctx.globalAlpha = clamp01(tw * (0.72 + thinkBlend * 0.22 + activeSpeak * smoothEnergy * 0.20));
        const stmp = errorBlend > 0.5 ? stamps.coral : nd.warm && listenBlend < 0.5 ? stamps.amber : stamps.cyan;
        ctx.drawImage(stmp, sx - sz * 0.5, sy - sz * 0.5, sz, sz);
      }

      // LAYER 2: 80 Silky Topographic Contours (batched into 2 fast GPU-accelerated 2D path passes -> 50-60 FPS!)
      const appendSmoothSubpath = (pts2d: [number, number][]) => {
        const n = pts2d.length;
        if (n < 2) return;
        ctx.moveTo(pts2d[0][0], pts2d[0][1]);
        if (n === 2) {
          ctx.lineTo(pts2d[1][0], pts2d[1][1]);
          return;
        }
        for (let k = 1; k < n - 1; k++) {
          const mx = (pts2d[k][0] + pts2d[k + 1][0]) * 0.5;
          const my = (pts2d[k][1] + pts2d[k + 1][1]) * 0.5;
          ctx.quadraticCurveTo(pts2d[k][0], pts2d[k][1], mx, my);
        }
        ctx.lineTo(pts2d[n - 1][0], pts2d[n - 1][1]);
      };

      const baseContours: [number, number][][] = [];
      const accentContours: [number, number][][] = [];
      const pulseSegs: [number, number][][] = [];

      for (let i = 0; i < data.contours.length; i++) {
        const c = data.contours[i];
        const pts2 = evalProjSpline(c);
        const isAccent = i % 5 === 0 || c.region === 'forehead';
        if (isAccent) accentContours.push(pts2);
        else baseContours.push(pts2);

        if (i % 9 === 0 && pts2.length >= 5) {
          const pulseSpeed = 0.24 * (1 + thinkBlend * 1.15 + activeSpeak * smoothEnergy * 0.72);
          const pulsePos = (t * pulseSpeed + i * 0.19) % 1;
          const idx = Math.floor(pulsePos * (pts2.length - 2));
          pulseSegs.push(pts2.slice(Math.max(0, idx - 1), Math.min(pts2.length, idx + 3)));
        }
      }

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = 1;

      // Batched base cheek/jaw contours (soft glow + crisp silk core in 2 strokes!)
      ctx.beginPath();
      for (let i = 0; i < baseContours.length; i++) appendSmoothSubpath(baseContours[i]);
      ctx.strokeStyle = `rgba(${cMid[0]},${cMid[1]},${cMid[2]},0.09)`;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      ctx.strokeStyle = `rgba(${cContour[0]},${cContour[1]},${cContour[2]},0.30)`;
      ctx.lineWidth = 0.65;
      ctx.stroke();

      // Batched forehead & accent contours (slightly richer forehead/cheek definition!)
      ctx.beginPath();
      for (let i = 0; i < accentContours.length; i++) appendSmoothSubpath(accentContours[i]);
      ctx.strokeStyle = `rgba(${cMid[0]},${cMid[1]},${cMid[2]},0.13)`;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.strokeStyle = `rgba(${cMid[0]},${cMid[1]},${cMid[2]},0.40)`;
      ctx.lineWidth = 0.80;
      ctx.stroke();

      // Subtle traveling light pulses along selected contours
      if (pulseSegs.length > 0) {
        ctx.beginPath();
        for (let i = 0; i < pulseSegs.length; i++) appendSmoothSubpath(pulseSegs[i]);
        ctx.strokeStyle = `rgba(${cCore[0]},${cCore[1]},${cCore[2]},0.44)`;
        ctx.lineWidth = 1.15;
        ctx.stroke();
      }

      // LAYER 3: Sculpted Jawline Rim, Minimal Asymmetric Crown & Neck Silhouette
      const hr = data.hero;
      drawSilkGlowCurve(evalProjSpline(hr.faceRim), {
        coreRgb: cCore, midRgb: cMid, haloRgb: cHalo,
        coreW: 1.55, glowW: 7.4, alpha: 0.88, haloAlpha: 0.24, midAlpha: 0.44, taperEnds: true, minEnd: 0,
      });
      drawSilkGlowCurve(evalProjSpline(hr.innerRim), {
        coreRgb: cContour, midRgb: cMid, haloRgb: cHalo,
        coreW: 0.72, glowW: 2.6, alpha: 0.34, haloAlpha: 0.10, midAlpha: 0.20, taperEnds: true, minEnd: 0,
      });

      for (const cs of data.crownStrands) {
        const prim = cs.weight > 0.8;
        const pts2: [number, number][] = cs.points.map((p) => {
          const [sx, sy] = projectHead(p[0], p[1], p[2]);
          return [sx, sy];
        });
        drawSilkGlowCurve(pts2, {
          coreRgb: prim ? cCore : cContour, midRgb: cMid, haloRgb: cHalo,
          coreW: prim ? 1.25 : 0.70, glowW: prim ? 5.0 : 2.6, alpha: prim ? 0.72 : 0.40,
          haloAlpha: 0.18, midAlpha: 0.32, taperEnds: true, minEnd: 0,
        });
      }

      for (const nc of data.neckCurves) {
        const prim = nc.weight >= 0.9;
        const mid = nc.weight >= 0.5 && !prim;
        const pts2: [number, number][] = nc.points.map((p) => {
          const [sx, sy] = projectHead(p[0], p[1], p[2]);
          return [sx, sy];
        });
        drawSilkGlowCurve(pts2, {
          coreRgb: prim ? cCore : cContour, midRgb: cMid, haloRgb: cHalo,
          coreW: prim ? 1.38 : mid ? 1.0 : 0.68, glowW: prim ? 5.6 : mid ? 3.8 : 2.2,
          alpha: prim ? 0.78 : mid ? 0.52 : 0.28, haloAlpha: 0.20, midAlpha: 0.34, taperEnds: true, minEnd: 0,
        });
      }

      // LAYER 4: Pure Line-Art Eyes, Delicate Lashes, Hollow Line-Iris & Brows (ZERO solid eyeballs!)
      const drawLineArtEye = (side: 'left' | 'right', eyeSpec: LineArtEyeSpec, lashes: FacialRigSpline[]) => {
        const nU = evaluateSplineInto(hr[`${side}UpperLid`], liveWeights, upLidTmp);
        const nL = evaluateSplineInto(hr[`${side}LowerLid`], liveWeights, loLidTmp);
        const up2: [number, number][] = new Array(nU);
        const lo2: [number, number][] = new Array(nL);
        for (let i = 0; i < nU; i++) {
          const [sx, sy] = projectHead(upLidTmp[i * 3], upLidTmp[i * 3 + 1], upLidTmp[i * 3 + 2]);
          up2[i] = [sx, sy];
        }
        for (let i = 0; i < nL; i++) {
          const [sx, sy] = projectHead(loLidTmp[i * 3], loLidTmp[i * 3 + 1], loLidTmp[i * 3 + 2]);
          lo2[i] = [sx, sy];
        }

        // Hollow Pure Line-Art Iris & Pupil Rings clipped ONLY inside transparent almond eyelids!
        if (blinkVal < 0.84) {
          const [ex, ey, ez, epersp] = projectHead(
            eyeSpec.center[0] + gazeX,
            eyeSpec.center[1] + gazeY + 0.008,
            eyeSpec.irisZ,
          );
          if (ez > -0.1) {
            const irisR = eyeSpec.irisRadius * curScale * epersp * 1.10;
            const pupilR = eyeSpec.pupilRadius * curScale * epersp * 1.02;
            const eyeFade = Math.max(0, 1 - blinkVal * 1.25);

            ctx.save();
            ctx.beginPath();
            for (let i = 0; i < nU; i++) {
              if (i === 0) ctx.moveTo(up2[i][0], up2[i][1]);
              else ctx.lineTo(up2[i][0], up2[i][1]);
            }
            for (let i = nL - 1; i >= 0; i--) ctx.lineTo(lo2[i][0], lo2[i][1]);
            ctx.closePath();
            ctx.clip(); // Strictly transparent clip — ZERO solid fill!

            ctx.globalAlpha = 1;
            ctx.strokeStyle = `rgba(${cMid[0]},${cMid[1]},${cMid[2]},${0.22 * eyeFade})`;
            ctx.lineWidth = 2.8;
            ctx.beginPath(); ctx.arc(ex, ey, irisR, 0, Math.PI * 2); ctx.stroke();

            ctx.strokeStyle = `rgba(${cCore[0]},${cCore[1]},${cCore[2]},${0.62 * eyeFade})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath(); ctx.arc(ex, ey, irisR, 0, Math.PI * 2); ctx.stroke();

            ctx.strokeStyle = `rgba(${cMid[0]},${cMid[1]},${cMid[2]},${0.32 * eyeFade})`;
            ctx.lineWidth = 0.62;
            ctx.beginPath(); ctx.arc(ex, ey, irisR * 0.68, 0, Math.PI * 2); ctx.stroke();

            ctx.strokeStyle = `rgba(${cCore[0]},${cCore[1]},${cCore[2]},${0.54 * eyeFade})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.arc(ex, ey, pupilR, 0, Math.PI * 2); ctx.stroke();

            ctx.fillStyle = `rgba(${cCore[0]},${cCore[1]},${cCore[2]},${0.78 * eyeFade})`;
            ctx.beginPath();
            ctx.arc(ex - irisR * 0.28, ey - irisR * 0.22, Math.max(0.95, irisR * 0.10), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        // Restrained luminous upper/lower lids, crease, delicate lashes & nested brows
        drawSilkGlowCurve(up2, {
          coreRgb: cCore, midRgb: cMid, haloRgb: cHalo,
          coreW: 1.48, glowW: 5.8, alpha: 0.88, haloAlpha: 0.22, midAlpha: 0.42, taperEnds: true, minEnd: 0.12,
        });
        drawSilkGlowCurve(lo2, {
          coreRgb: cCore, midRgb: cMid, haloRgb: cHalo,
          coreW: 0.88, glowW: 3.2, alpha: 0.62, haloAlpha: 0.14, midAlpha: 0.28, taperEnds: true, minEnd: 0.10,
        });
        drawSilkGlowCurve(evalProjSpline(hr[`${side}Crease`]), {
          coreRgb: cContour, midRgb: cMid, haloRgb: cHalo,
          coreW: 0.62, glowW: 2.0, alpha: 0.32, haloAlpha: 0.09, midAlpha: 0.18, taperEnds: true, minEnd: 0,
        });

        // Batched delicate sweeping lashes (zero per-lash gradient allocation!)
        ctx.beginPath();
        for (let li = 0; li < lashes.length; li++) appendSmoothSubpath(evalProjSpline(lashes[li]));
        ctx.strokeStyle = `rgba(${cMid[0]},${cMid[1]},${cMid[2]},0.22)`;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.strokeStyle = `rgba(${cCore[0]},${cCore[1]},${cCore[2]},0.62)`;
        ctx.lineWidth = 0.68;
        ctx.stroke();

        drawSilkGlowCurve(evalProjSpline(hr[`${side}BrowMain`]), {
          coreRgb: cCore, midRgb: cMid, haloRgb: cHalo,
          coreW: 1.24, glowW: 4.8, alpha: 0.78, haloAlpha: 0.19, midAlpha: 0.36, taperEnds: true, minEnd: 0,
        });
        drawSilkGlowCurve(evalProjSpline(hr[`${side}BrowTop`]), {
          coreRgb: cContour, midRgb: cMid, haloRgb: cHalo,
          coreW: 0.66, glowW: 2.4, alpha: 0.38, haloAlpha: 0.10, midAlpha: 0.20, taperEnds: true, minEnd: 0,
        });
        drawSilkGlowCurve(evalProjSpline(hr[`${side}BrowLow`]), {
          coreRgb: cContour, midRgb: cMid, haloRgb: cHalo,
          coreW: 0.62, glowW: 2.2, alpha: 0.34, haloAlpha: 0.09, midAlpha: 0.18, taperEnds: true, minEnd: 0,
        });
      };

      drawLineArtEye('left', data.meta.eyes.left, data.leftLashes);
      drawLineArtEye('right', data.meta.eyes.right, data.rightLashes);

      // LAYER 5: Minimal Sculpted Line-Art Nose
      drawSilkGlowCurve(evalProjSpline(hr.leftNoseWall), {
        coreRgb: cContour, midRgb: cMid, haloRgb: cHalo,
        coreW: 0.68, glowW: 2.2, alpha: 0.36, haloAlpha: 0.09, midAlpha: 0.18, taperEnds: true, minEnd: 0,
      });
      drawSilkGlowCurve(evalProjSpline(hr.rightNoseWall), {
        coreRgb: cContour, midRgb: cMid, haloRgb: cHalo,
        coreW: 0.68, glowW: 2.2, alpha: 0.36, haloAlpha: 0.09, midAlpha: 0.18, taperEnds: true, minEnd: 0,
      });
      drawSilkGlowCurve(evalProjSpline(hr.noseTip), {
        coreRgb: cCore, midRgb: cMid, haloRgb: cHalo,
        coreW: 1.30, glowW: 5.2, alpha: 0.84, haloAlpha: 0.20, midAlpha: 0.38, taperEnds: true, minEnd: 0.06,
      });
      drawSilkGlowCurve(evalProjSpline(hr.leftNostril), {
        coreRgb: cCore, midRgb: cMid, haloRgb: cHalo,
        coreW: 0.84, glowW: 3.0, alpha: 0.54, haloAlpha: 0.13, midAlpha: 0.26, taperEnds: true, minEnd: 0,
      });
      drawSilkGlowCurve(evalProjSpline(hr.rightNostril), {
        coreRgb: cCore, midRgb: cMid, haloRgb: cHalo,
        coreW: 0.84, glowW: 3.0, alpha: 0.54, haloAlpha: 0.13, midAlpha: 0.26, taperEnds: true, minEnd: 0,
      });

      // LAYER 6: Pure Line-Art Lips & Natural Speaking Curves (ZERO solid lips, teeth or cavity!)
      const speakGlow = 1 + activeSpeak * smoothEnergy * 0.16;
      drawSilkGlowCurve(evalProjSpline(hr.upperLipOuter), {
        coreRgb: cCore, midRgb: cMid, haloRgb: cHalo,
        coreW: 1.42, glowW: 5.6 * speakGlow, alpha: 0.90, haloAlpha: 0.22, midAlpha: 0.42, taperEnds: true, minEnd: 0.10,
      });
      drawSilkGlowCurve(evalProjSpline(hr.upperLipMid), {
        coreRgb: cContour, midRgb: cMid, haloRgb: cHalo,
        coreW: 0.62, glowW: 2.0, alpha: 0.34, haloAlpha: 0.08, midAlpha: 0.16, taperEnds: true, minEnd: 0,
      });
      drawSilkGlowCurve(evalProjSpline(hr.upperLipInner, true), {
        coreRgb: cCore, midRgb: cMid, haloRgb: cHalo,
        coreW: 0.96, glowW: 3.4, alpha: 0.74, haloAlpha: 0.14, midAlpha: 0.30, taperEnds: true, minEnd: 0.08,
      });
      drawSilkGlowCurve(evalProjSpline(hr.lowerLipInner), {
        coreRgb: cCore, midRgb: cMid, haloRgb: cHalo,
        coreW: 0.96, glowW: 3.4, alpha: 0.74, haloAlpha: 0.14, midAlpha: 0.30, taperEnds: true, minEnd: 0.08,
      });
      drawSilkGlowCurve(evalProjSpline(hr.lowerLipMid), {
        coreRgb: cContour, midRgb: cMid, haloRgb: cHalo,
        coreW: 0.64, glowW: 2.2, alpha: 0.36, haloAlpha: 0.08, midAlpha: 0.16, taperEnds: true, minEnd: 0,
      });
      drawSilkGlowCurve(evalProjSpline(hr.lowerLipOuter), {
        coreRgb: cCore, midRgb: cMid, haloRgb: cHalo,
        coreW: 1.34, glowW: 5.2 * speakGlow, alpha: 0.86, haloAlpha: 0.20, midAlpha: 0.38, taperEnds: true, minEnd: 0.10,
      });

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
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

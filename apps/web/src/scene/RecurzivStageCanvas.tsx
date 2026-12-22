import { Component, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import { StarfieldNebula } from './StarfieldNebula';
import { FeminineHolographicAvatar } from './avatar/FeminineHolographicAvatar';
import { PrototypeLuminousLattice } from './avatar/abstract/PrototypeLuminousLattice';
import { PrototypeContourConstellation } from './avatar/abstract/PrototypeContourConstellation';
import { PrototypeFilamentVortex } from './avatar/abstract/PrototypeFilamentVortex';
import { preloadAbstractTopology } from './avatar/abstract/useAbstractTopology';
import { PrototypeNeuralAura } from './avatar/neural-aura/PrototypeNeuralAura';
import { NeuralAuraCanvas2DFallback } from './avatar/neural-aura/NeuralAuraCanvas2DFallback';
import {
  preloadNeuralAuraData,
  preloadNeuralAuraSpeechMorphs,
} from './avatar/neural-aura/useNeuralAuraData';
import { useExperienceStore } from '../store/useExperienceStore';

/**
 * Verifies WebGL 2 availability (required by Three.js r175+) without leaking contexts.
 * Immediately disposes the probe context via `WEBGL_lose_context` so React StrictMode
 * never consumes Chrome's per-process WebGL context budget.
 */
let cachedWebGL2Support: boolean | null = null;
function supportsWebGL2(): boolean {
  if (typeof window === 'undefined') return false;
  if (cachedWebGL2Support !== null) return cachedWebGL2Support;
  try {
    if (!window.WebGL2RenderingContext) {
      cachedWebGL2Support = false;
      return false;
    }
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', {
      failIfMajorPerformanceCaveat: false,
      powerPreference: 'default',
    });
    if (!gl) {
      cachedWebGL2Support = false;
      return false;
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedWebGL2Support = true;
    return true;
  } catch {
    cachedWebGL2Support = false;
    return false;
  }
}

interface BoundaryProps {
  children: ReactNode;
  onError: () => void;
  fallback: ReactNode;
}
interface BoundaryState {
  hasError: boolean;
}

/**
 * Isolates WebGL / Three.js renderer errors so a blocked GPU, WebGL1-only driver,
 * or shader/context failure in Chrome falls back cleanly to the live Canvas 2D
 * Neural Aura renderer instead of hiding the agent or crashing the portfolio.
 */
class WebGLErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  public state: BoundaryState = { hasError: false };

  public static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: unknown): void {
    console.warn('[RecurzivStageCanvas] WebGL renderer error caught; activating 2D Neural Aura fallback:', error);
    this.props.onError();
  }

  public render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

/**
 * Persistent single root 3D stage mounted once across the entire application lifecycle.
 * Renders P4 · Neural Aura (plus preserved P1/P2/P3/A1 comparison models) via Three.js WebGL 2
 * with Chrome-safe context management, `webglcontextlost` recovery, and automatic Canvas 2D fallback.
 */
export function RecurzivStageCanvas() {
  const qualityTier = useExperienceStore((s) => s.qualityTier);
  const avatarVariant = useExperienceStore((s) => s.avatarVariant);
  const setQualityTier = useExperienceStore((s) => s.setQualityTier);
  const setPointer = useExperienceStore((s) => s.setPointer);
  const setReducedMotion = useExperienceStore((s) => s.setReducedMotion);

  const [webglAvailable] = useState(() => supportsWebGL2());
  const [webglFailed, setWebglFailed] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [tabVisible, setTabVisible] = useState(() =>
    typeof document === 'undefined' ? true : document.visibilityState !== 'hidden',
  );

  useEffect(() => {
    preloadNeuralAuraData().catch(() => {
      // Handled with automatic retries inside hook
    });
    preloadNeuralAuraSpeechMorphs().catch(() => {
      // Handled with automatic retries inside hook
    });
    preloadAbstractTopology().catch(() => {
      // Handled gracefully inside hook
    });
  }, []);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const y = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
      setPointer(x, y);
    };

    const onVisibility = () => {
      setTabVisible(document.visibilityState !== 'hidden');
    };

    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = (ev: MediaQueryListEvent) => {
      setReducedMotion(ev.matches);
      if (ev.matches) setQualityTier('eco');
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    media.addEventListener('change', onMotionChange);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
      media.removeEventListener('change', onMotionChange);
    };
  }, [setPointer, setQualityTier, setReducedMotion]);

  const handleCanvasCreated = useCallback(
    ({ gl }: { gl: { domElement: HTMLCanvasElement; setSize: (w: number, h: number, updateStyle?: boolean) => void } }) => {
      const dom = gl.domElement;
      // Ensure immediate full-viewport sizing in Chrome without waiting for a deferred ResizeObserver tick
      if (dom.clientWidth === 300 && dom.clientHeight === 150 && window.innerWidth > 300) {
        gl.setSize(window.innerWidth, window.innerHeight, false);
      }

      const onLost = (ev: Event) => {
        ev.preventDefault();
        console.warn('[RecurzivStageCanvas] WebGL context lost; displaying live 2D Neural Aura fallback while awaiting restore.');
        setContextLost(true);
      };
      const onRestored = () => {
        console.info('[RecurzivStageCanvas] WebGL context restored.');
        setContextLost(false);
      };

      dom.addEventListener('webglcontextlost', onLost, false);
      dom.addEventListener('webglcontextrestored', onRestored, false);
    },
    [],
  );

  const dpr: [number, number] =
    qualityTier === 'high' ? [1, 1.75] : qualityTier === 'medium' ? [1, 1.25] : [0.85, 1];

  const useWebGL = webglAvailable && !webglFailed;

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden bg-[#03050c]"
      style={{ width: '100vw', height: '100vh' }}
      aria-hidden="true"
    >
      {useWebGL ? (
        <WebGLErrorBoundary
          onError={() => setWebglFailed(true)}
          fallback={<NeuralAuraCanvas2DFallback />}
        >
          <Canvas
            dpr={dpr}
            frameloop={tabVisible ? 'always' : 'never'}
            style={{ width: '100%', height: '100%', display: 'block' }}
            resize={{ scroll: false, debounce: { scroll: 50, resize: 0 } }}
            camera={{ position: [0, 0.05, 5.1], fov: 38, near: 0.1, far: 45 }}
            gl={{
              antialias: qualityTier !== 'eco',
              alpha: false,
              powerPreference: 'default',
              failIfMajorPerformanceCaveat: false,
              stencil: false,
              depth: true,
              toneMapping: 4, // THREE.ACESFilmicToneMapping
              toneMappingExposure: 1.08,
            }}
            onCreated={handleCanvasCreated}
          >
            <PerformanceMonitor
              onDecline={() => {
                const current = useExperienceStore.getState().qualityTier;
                if (current === 'high') setQualityTier('medium');
                else if (current === 'medium') setQualityTier('eco');
              }}
            />

            {/* Only mount PBR Environment reflections when inspecting preserved Milestone A1 bust */}
            {avatarVariant === 'legacy-a1' && (
              <>
                <ambientLight intensity={0.44} color="#182a54" />
                <Environment resolution={64}>
                  <Lightformer form="rect" intensity={2.4} color="#67e8f9" position={[-4, 2, 4]} scale={[3, 5, 1]} target={[0, 0, 0]} />
                  <Lightformer form="circle" intensity={3.2} color="#e0f7ff" position={[-1.2, 1.4, 4.5]} scale={0.75} target={[0, 0, 0]} />
                  <Lightformer form="rect" intensity={1.4} color="#818cf8" position={[4, 1, 2]} scale={[3, 4, 1]} target={[0, 0, 0]} />
                  <Lightformer form="ring" intensity={0.9} color="#f472b6" position={[0, -2.5, 3]} scale={2.5} target={[0, 0, 0]} />
                </Environment>
              </>
            )}

            <StarfieldNebula />

            <Suspense fallback={null}>
              {avatarVariant === 'p1-lattice' && <PrototypeLuminousLattice />}
              {avatarVariant === 'p2-constellation' && <PrototypeContourConstellation />}
              {avatarVariant === 'p3-filaments' && <PrototypeFilamentVortex />}
              {avatarVariant === 'p4-neural-aura' && <PrototypeNeuralAura />}
              {avatarVariant === 'legacy-a1' && <FeminineHolographicAvatar />}
            </Suspense>
          </Canvas>
        </WebGLErrorBoundary>
      ) : (
        <NeuralAuraCanvas2DFallback />
      )}

      {/* Seamless 2D Neural Aura overlay if WebGL context is temporarily lost in Chrome */}
      {useWebGL && contextLost && (
        <div className="pointer-events-none fixed inset-0 z-10">
          <NeuralAuraCanvas2DFallback />
        </div>
      )}

      {/* Subtle bottom obsidian dissolve veil framing the lower collarbone / neural base */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#03050c] via-[#03050c]/65 to-transparent lg:right-[58.5%]" />
    </div>
  );
}

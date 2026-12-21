import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { FluidAtmosphereShader } from './FluidAtmosphereShader';
import { BioParticles } from './BioParticles';
import { usePortfolioStore } from '../store/usePortfolioStore';

function supportsWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

/**
 * Persistent single root WebGL canvas mounted once across the entire application lifecycle.
 * Milestone 1 renders the Meta AI-inspired fluid luminous environment and optical bio-particles.
 * Milestone 2 mounts the Hybrid 3D Digital Human stage inside this same WebGL context.
 */
export function AtmosphereCanvas() {
  const qualityTier = usePortfolioStore((s) => s.qualityTier);
  const setQualityTier = usePortfolioStore((s) => s.setQualityTier);
  const setPointer = usePortfolioStore((s) => s.setPointer);
  const setReducedMotion = usePortfolioStore((s) => s.setReducedMotion);

  const [webglAvailable] = useState(() => supportsWebGL());
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = -((e.clientY / window.innerHeight) * 2 - 1);
      setPointer(x, y);
    };

    const onVisibility = () => {
      setTabVisible(document.visibilityState === 'visible');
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

  const dpr: [number, number] =
    qualityTier === 'high' ? [1, 1.75] : qualityTier === 'medium' ? [1, 1.25] : [0.85, 1];

  return (
    <div className="fluid-css-fallback fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {webglAvailable && (
        <Canvas
          dpr={dpr}
          frameloop={tabVisible ? 'always' : 'never'}
          camera={{ position: [0, 0, 5], fov: 42, near: 0.1, far: 40 }}
          gl={{
            antialias: qualityTier !== 'eco',
            alpha: false,
            powerPreference: 'high-performance',
            stencil: false,
            depth: true,
          }}
        >
          <PerformanceMonitor
            onDecline={() => {
              const current = usePortfolioStore.getState().qualityTier;
              if (current === 'high') setQualityTier('medium');
              else if (current === 'medium') setQualityTier('eco');
            }}
          />
          <FluidAtmosphereShader />
          <BioParticles />
        </Canvas>
      )}
    </div>
  );
}

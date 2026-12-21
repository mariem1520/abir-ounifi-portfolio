import { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { StarfieldNebula } from './StarfieldNebula';
import { WireframeHead } from './avatar/WireframeHead';
import { useExperienceStore } from '../store/useExperienceStore';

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
 * Persistent root WebGL canvas mounted once across the entire application lifecycle.
 * Renders the Recurziv-faithful deep cosmic starfield, violet/indigo nebula glow,
 * and sculpted CC0 3D wireframe human head with GPU ARKit/Oculus morph targets.
 */
export function RecurzivStageCanvas() {
  const qualityTier = useExperienceStore((s) => s.qualityTier);
  const setQualityTier = useExperienceStore((s) => s.setQualityTier);
  const setPointer = useExperienceStore((s) => s.setPointer);
  const setReducedMotion = useExperienceStore((s) => s.setReducedMotion);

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
    <div className="fixed inset-0 z-0 overflow-hidden bg-[#03050c]" aria-hidden="true">
      {webglAvailable && (
        <Canvas
          dpr={dpr}
          frameloop={tabVisible ? 'always' : 'never'}
          camera={{ position: [0, 0, 5.2], fov: 40, near: 0.1, far: 45 }}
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
              const current = useExperienceStore.getState().qualityTier;
              if (current === 'high') setQualityTier('medium');
              else if (current === 'medium') setQualityTier('eco');
            }}
          />
          <ambientLight intensity={0.45} color="#1e2a5a" />
          <StarfieldNebula />
          <Suspense fallback={null}>
            <WireframeHead />
          </Suspense>
        </Canvas>
      )}
    </div>
  );
}

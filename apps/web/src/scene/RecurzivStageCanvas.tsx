import { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import { StarfieldNebula } from './StarfieldNebula';
import { FeminineHolographicAvatar } from './avatar/FeminineHolographicAvatar';
import { PrototypeLuminousLattice } from './avatar/abstract/PrototypeLuminousLattice';
import { PrototypeContourConstellation } from './avatar/abstract/PrototypeContourConstellation';
import { PrototypeFilamentVortex } from './avatar/abstract/PrototypeFilamentVortex';
import { preloadAbstractTopology } from './avatar/abstract/useAbstractTopology';
import { PrototypeNeuralAura } from './avatar/neural-aura/PrototypeNeuralAura';
import {
  preloadNeuralAuraData,
  preloadNeuralAuraSpeechMorphs,
} from './avatar/neural-aura/useNeuralAuraData';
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
 * Persistent single root WebGL canvas mounted once across the entire application lifecycle.
 * Supports non-destructive switching across the 3 new Feminine Abstract Digital Intelligence
 * prototypes (P1 Lattice, P2 Constellation, P3 Filaments) while preserving the Milestone A1 bust.
 */
export function RecurzivStageCanvas() {
  const qualityTier = useExperienceStore((s) => s.qualityTier);
  const avatarVariant = useExperienceStore((s) => s.avatarVariant);
  const setQualityTier = useExperienceStore((s) => s.setQualityTier);
  const setPointer = useExperienceStore((s) => s.setPointer);
  const setReducedMotion = useExperienceStore((s) => s.setReducedMotion);

  const [webglAvailable] = useState(() => supportsWebGL());
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    preloadAbstractTopology().catch(() => {
      // Handled gracefully inside hook
    });
    preloadNeuralAuraData().catch(() => {
      // Handled gracefully inside hook
    });
    preloadNeuralAuraSpeechMorphs().catch(() => {
      // Handled gracefully inside hook
    });
  }, []);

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
          camera={{ position: [0, 0.05, 5.1], fov: 38, near: 0.1, far: 45 }}
          gl={{
            antialias: qualityTier !== 'eco',
            alpha: false,
            powerPreference: 'high-performance',
            stencil: false,
            depth: true,
            toneMapping: 4, // THREE.ACESFilmicToneMapping
            toneMappingExposure: 1.08,
          }}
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
      )}

      {/* Subtle bottom obsidian dissolve veil framing the lower collarbone / neural base */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#03050c] via-[#03050c]/65 to-transparent lg:right-[58.5%]" />
    </div>
  );
}

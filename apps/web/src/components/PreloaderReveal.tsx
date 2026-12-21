import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useExperienceStore } from '../store/useExperienceStore';

/**
 * Faithful recreation of Recurziv's entry sequence:
 * Full-black minimal % loader -> hairline bar -> "ready" ->
 * glowing electric-cyan horizontal light beam splitting top/bottom curtains open.
 */
export function PreloaderReveal() {
  const preloaderDone = useExperienceStore((s) => s.preloaderDone);
  const preloaderRunId = useExperienceStore((s) => s.preloaderRunId);
  const reducedMotion = useExperienceStore((s) => s.reducedMotion);
  const completePreloader = useExperienceStore((s) => s.completePreloader);

  const [percent, setPercent] = useState(0);
    const [statusLabel, setStatusLabel] = useState('initializing holographic interface');

  const containerRef = useRef<HTMLDivElement>(null);
  const topCurtainRef = useRef<HTMLDivElement>(null);
  const bottomCurtainRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const beamRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (preloaderDone) return;

    setPercent(0);
    setStatusLabel('initializing holographic interface');

    const progressObj = { value: 0 };

    const ctx = gsap.context(() => {
      // Reset initial transform positions when replayed
      gsap.set(topCurtainRef.current, { yPercent: 0 });
      gsap.set(bottomCurtainRef.current, { yPercent: 0 });
      gsap.set(contentRef.current, { opacity: 1 });
      gsap.set(beamRef.current, { opacity: 0, scaleX: 0.05 });

      const tl = gsap.timeline({
        onComplete: () => {
          completePreloader();
        },
      });

      if (reducedMotion) {
        tl.to(progressObj, {
          value: 100,
          duration: 0.45,
          ease: 'power2.out',
          onUpdate: () => {
            const v = Math.round(progressObj.value);
            setPercent(v);
            if (v >= 95) setStatusLabel('ready');
          },
        }).to(containerRef.current, {
          opacity: 0,
          duration: 0.3,
          ease: 'power2.out',
        });
        return;
      }

      // 1. Numeric counter fill + hairline bar
      tl.to(progressObj, {
        value: 99,
        duration: 1.05,
        ease: 'power2.inOut',
        onUpdate: () => {
          const v = Math.round(progressObj.value);
          setPercent(v);
          if (v >= 94) setStatusLabel('ready');
        },
      })
        .to(progressObj, {
          value: 100,
          duration: 0.16,
          onUpdate: () => setPercent(Math.round(progressObj.value)),
        })
        // 2. Fade out numeric HUD
        .to(contentRef.current, {
          opacity: 0,
          duration: 0.2,
          ease: 'power2.in',
        })
        // 3. Ignite crisp glowing electric-cyan horizontal beam along center seam
        .to(
          beamRef.current,
          {
            opacity: 1,
            scaleX: 1,
            duration: 0.28,
            ease: 'power3.out',
          },
          '-=0.05',
        )
        // 4. Split black top & bottom curtains apart vertically to unveil the 3D head
        .to(
          topCurtainRef.current,
          {
            yPercent: -102,
            duration: 0.72,
            ease: 'power3.inOut',
          },
          '+=0.04',
        )
        .to(
          bottomCurtainRef.current,
          {
            yPercent: 102,
            duration: 0.72,
            ease: 'power3.inOut',
          },
          '<',
        )
        .to(
          beamRef.current,
          {
            opacity: 0,
            duration: 0.45,
            ease: 'power2.out',
          },
          '<+0.12',
        );
    }, containerRef);

    return () => ctx.revert();
  }, [preloaderRunId, preloaderDone, reducedMotion, completePreloader]);

  if (preloaderDone) return null;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 overflow-hidden select-none"
      role="status"
      aria-label="Loading Abir Portfolio"
    >
      {/* Top Split Curtain */}
      <div
        ref={topCurtainRef}
        className="absolute inset-x-0 top-0 h-1/2 bg-[#05060a]"
      />

      {/* Bottom Split Curtain */}
      <div
        ref={bottomCurtainRef}
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[#05060a]"
      />

      {/* Glowing Electric-Cyan Horizontal Reveal Beam */}
      <div
        ref={beamRef}
        className="rz-cyan-beam pointer-events-none absolute top-1/2 left-0 z-20 h-[2px] w-full -translate-y-1/2"
      />

      {/* Minimal Numeric Loader Overlay */}
      <div
        ref={contentRef}
        className="relative z-10 flex h-full w-full flex-col items-center justify-between py-10 text-center"
      >
        <p className="text-xs tracking-[0.16em] text-slate-400/80 lowercase">
          abir &nbsp;·&nbsp; biomedical engineering
        </p>

        <div className="flex w-full max-w-[300px] flex-col items-center px-6">
          <div className="flex items-baseline gap-1.5 leading-none">
            <span className="text-7xl font-light tracking-tight text-white tabular-nums sm:text-8xl">
              {percent}
            </span>
            <span className="text-3xl font-light text-slate-500 sm:text-4xl">%</span>
          </div>

          <div className="mt-6 h-[1.5px] w-full overflow-hidden bg-white/12">
            <div
              className="h-full bg-white transition-[width] duration-75"
              style={{ width: `${percent}%` }}
            />
          </div>

          <p className="mt-4 text-xs tracking-[0.06em] text-slate-500 lowercase">
            {statusLabel}
          </p>
        </div>

        <div className="h-4" />
      </div>
    </div>
  );
}

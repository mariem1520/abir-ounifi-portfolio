import { useEffect, useMemo, useState } from 'react';
import { DEMO_STUDIO_HOME } from '../../data/recreationData';
import { useExperienceStore } from '../../store/useExperienceStore';

interface CharToken {
  char: string;
  emphasis: boolean;
}

/**
 * Recreation of Recurziv's `.rz-con-screen` Incoming Transmission card:
 * - Subtle CRT horizontal scanline texture
 * - Concentric gently rotating rounded-square geometry + pulsing cyan center node
 * - Eyebrow -> lowercase bold title + cyan IPA phonetic -> 2-line definition
 * - Progressive typewriter intro with decorative cyan `<em>` highlights + blinking cyan block cursor
 */
export function IncomingTransmissionCard() {
  const preloaderDone = useExperienceStore((s) => s.preloaderDone);
  const reducedMotion = useExperienceStore((s) => s.reducedMotion);

  const flatTokens = useMemo<CharToken[]>(() => {
    const out: CharToken[] = [];
    for (const seg of DEMO_STUDIO_HOME.introSegments) {
      for (const ch of seg.text) {
        out.push({ char: ch, emphasis: seg.emphasis });
      }
    }
    return out;
  }, []);

  const [visibleChars, setVisibleChars] = useState(() => (reducedMotion ? flatTokens.length : 0));

  useEffect(() => {
    if (reducedMotion) {
      setVisibleChars(flatTokens.length);
      return;
    }

    if (!preloaderDone) {
      setVisibleChars(0);
      return;
    }

    let current = 0;
    let timerId: number | undefined;

    const startDelay = window.setTimeout(() => {
      timerId = window.setInterval(() => {
        current += 1;
        setVisibleChars(current);
        if (current >= flatTokens.length && timerId !== undefined) {
          window.clearInterval(timerId);
        }
      }, 24);
    }, 180);

    return () => {
      window.clearTimeout(startDelay);
      if (timerId !== undefined) window.clearInterval(timerId);
    };
  }, [preloaderDone, reducedMotion, flatTokens.length]);

  // Group visible characters back into contiguous normal / emphasis spans for clean semantic markup
  const renderedSegments = useMemo(() => {
    const sliced = flatTokens.slice(0, visibleChars);
    const groups: { text: string; emphasis: boolean }[] = [];
    for (const token of sliced) {
      const last = groups[groups.length - 1];
      if (last && last.emphasis === token.emphasis) {
        last.text += token.char;
      } else {
        groups.push({ text: token.char, emphasis: token.emphasis });
      }
    }
    return groups;
  }, [flatTokens, visibleChars]);

  return (
    <section
      aria-label="Incoming transmission"
      className="rz-inner-card rz-scanlines relative shrink-0 overflow-hidden px-6 py-6 sm:px-8 sm:py-7"
    >
      {/* Concentric Rotated Rounded-Square Geometric Art + Pulsing Cyan Core (Right side of card) */}
      <div
        className="pointer-events-none absolute top-1/2 left-[68%] hidden h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 sm:block"
        aria-hidden="true"
      >
        <div className="rz-orbit-cw absolute top-1/2 left-1/2 h-[272px] w-[272px] rounded-[28px] border border-[#00d4ff]/[0.07]" />
        <div className="rz-orbit-ccw absolute top-1/2 left-1/2 h-[206px] w-[206px] rounded-[24px] border border-[#00d4ff]/[0.10]" />
        <div className="rz-orbit-cw absolute top-1/2 left-1/2 h-[142px] w-[142px] rounded-[18px] border border-[#00d4ff]/[0.13]" />
        <div className="rz-orbit-ccw absolute top-1/2 left-1/2 h-[82px] w-[82px] rounded-[14px] border border-[#00d4ff]/[0.16]" />

        {/* Pulsing Center Cyan Node */}
        <span className="rz-pulse-dot absolute top-1/2 left-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#4ee6ff] shadow-[0_0_16px_4px_rgba(0,212,255,0.55)]" />
      </div>

      {/* Mobile Subtle Center Node */}
      <div
        className="pointer-events-none absolute top-[54%] right-[24%] block sm:hidden"
        aria-hidden="true"
      >
        <span className="rz-pulse-dot block h-2.5 w-2.5 rounded-full bg-[#4ee6ff]/80 shadow-[0_0_14px_3px_rgba(0,212,255,0.45)]" />
      </div>

      {/* Foreground Transmission Content */}
      <div className="relative z-10 max-w-[460px]">
        <p className="rz-mono text-[10px] tracking-[0.12em] text-[#00d4ff]/75 lowercase sm:text-[11px]">
          {DEMO_STUDIO_HOME.transmissionEyebrow}
        </p>

        <div className="mt-3 flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
          <h1 className="text-[32px] leading-[1.08] font-semibold tracking-[-0.025em] text-white lowercase sm:text-[38px]">
            {DEMO_STUDIO_HOME.studioTitle}
          </h1>
          <span className="rz-mono text-[12px] font-normal text-[#00d4ff]/85 sm:text-[13px]">
            {DEMO_STUDIO_HOME.phonetic}
          </span>
        </div>

        <p className="mt-3 max-w-[430px] text-[16px] leading-[1.38] font-normal text-[#e5effa] lowercase sm:text-[18px]">
          {DEMO_STUDIO_HOME.definitionLine1}
          <br />
          {DEMO_STUDIO_HOME.definitionLine2}
        </p>

        <p className="mt-4 min-h-[3.0em] max-w-[390px] text-[14px] leading-[1.58] text-[#8ea4be] lowercase sm:text-[15px]">
          {renderedSegments.map((seg, idx) =>
            seg.emphasis ? (
              <em key={idx} className="font-normal text-[#00d4ff] not-italic">
                {seg.text}
              </em>
            ) : (
              <span key={idx}>{seg.text}</span>
            ),
          )}
          <span className="rz-tx-caret" aria-hidden="true" />
        </p>
      </div>
    </section>
  );
}

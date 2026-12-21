import { useEffect, useState } from 'react';
import { DEMO_STUDIO_HOME } from '../../data/recreationData';
import type { PortfolioSectionId } from '../../data/abirPortfolioData';
import { useExperienceStore } from '../../store/useExperienceStore';

interface IncomingTransmissionCardProps {
  onNavigateSection?: (section: PortfolioSectionId) => void;
}

/**
 * Interactive Incoming Transmission CRT terminal card on the Home hero.
 * Preserves the signature concentric rotating squares & typewriter cursor while
 * allowing visitors to jump straight to About, Projects, or Contact.
 */
export function IncomingTransmissionCard({ onNavigateSection }: IncomingTransmissionCardProps) {
  const reducedMotion = useExperienceStore((s) => s.reducedMotion);
  const [cursorOn, setCursorOn] = useState(true);

  useEffect(() => {
    if (reducedMotion) {
      setCursorOn(true);
      return;
    }
    const id = window.setInterval(() => setCursorOn((v) => !v), 530);
    return () => window.clearInterval(id);
  }, [reducedMotion]);

  return (
    <section
      aria-label="Incoming transmission introduction"
      className="rz-transmission-card relative shrink-0 overflow-hidden px-5 py-5 sm:px-7 sm:py-6"
    >
      {/* Decorative right-side concentric rounded squares + glowing cyan center node */}
      <div
        className="pointer-events-none absolute top-1/2 -right-8 hidden -translate-y-1/2 sm:block"
        aria-hidden="true"
      >
        <div className="rz-concentric-art relative flex h-[230px] w-[230px] items-center justify-center">
          <span className="absolute h-[215px] w-[215px] rounded-[28px] border border-[#00d4ff]/10" />
          <span className="absolute h-[168px] w-[168px] rounded-[22px] border border-[#00d4ff]/14" />
          <span className="absolute h-[122px] w-[122px] rounded-[16px] border border-[#00d4ff]/18" />
          <span className="absolute h-[76px] w-[76px] rounded-[12px] border border-[#00d4ff]/24" />
          <span className="h-[10px] w-[10px] rounded-full bg-[#38e8ff] shadow-[0_0_16px_#00d4ff,0_0_28px_rgba(0,212,255,0.6)]" />
        </div>
      </div>

      {/* Subtle scanline texture */}
      <div className="rz-scanlines pointer-events-none absolute inset-0" aria-hidden="true" />

      {/* Foreground Copy */}
      <div className="relative z-10 max-w-[520px]">
        <p className="rz-mono text-[10px] tracking-[0.18em] text-[#00d4ff]/85 lowercase sm:text-[10.5px]">
          {DEMO_STUDIO_HOME.transmissionEyebrow}
        </p>

        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <h1 className="text-[31px] leading-[1.06] font-bold tracking-[-0.03em] text-white lowercase sm:text-[37px]">
            {DEMO_STUDIO_HOME.studioTitle}
          </h1>
          <span className="rz-mono text-[12px] tracking-[0.04em] text-[#00d4ff]/80 sm:text-[13px]">
            {DEMO_STUDIO_HOME.phonetic}
          </span>
        </div>

        <p className="mt-3 text-[14.5px] leading-[1.45] font-normal text-[#e5eef9] lowercase sm:text-[16px]">
          {DEMO_STUDIO_HOME.definitionLine1}
          <br />
          {DEMO_STUDIO_HOME.definitionLine2}
        </p>

        <p className="mt-4 text-[13px] leading-[1.58] text-[#7c92ad] lowercase sm:text-[13.5px]">
          {DEMO_STUDIO_HOME.introSegments.map((seg, i) => {
            const nextSeg = DEMO_STUDIO_HOME.introSegments[i + 1];
            const prevSeg = DEMO_STUDIO_HOME.introSegments[i - 1];
            // Keep trailing punctuation (`,` or `.`) attached to the preceding button so it never orphans onto a new line
            const leadingPunct =
              prevSeg?.emphasis && (seg.text.startsWith(',') || seg.text.startsWith('.'))
                ? seg.text[0]
                : '';
            const trimmedText = leadingPunct ? seg.text.slice(1) : seg.text;
            const attachedPunct =
              seg.emphasis && nextSeg && (nextSeg.text.startsWith(',') || nextSeg.text.startsWith('.'))
                ? nextSeg.text[0]
                : '';

            if (seg.emphasis && seg.target && onNavigateSection) {
              return (
                <span key={i} className="whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onNavigateSection(seg.target!)}
                    className="inline cursor-pointer p-0 align-baseline font-medium text-[#00d4ff] underline-offset-4 transition hover:text-[#7cf6ff] hover:underline"
                  >
                    {seg.text}
                  </button>
                  {attachedPunct}
                </span>
              );
            }
            if (seg.emphasis) {
              return (
                <span key={i} className="whitespace-nowrap font-medium text-[#00d4ff]">
                  {seg.text}
                  {attachedPunct}
                </span>
              );
            }
            return trimmedText ? <span key={i}>{trimmedText}</span> : null;
          })}
          <span
            aria-hidden="true"
            className={`ml-1 inline-block h-[13px] w-[7px] translate-y-[2px] bg-[#00d4ff] transition-opacity duration-100 ${
              cursorOn ? 'opacity-95 shadow-[0_0_8px_#00d4ff]' : 'opacity-0'
            }`}
          />
        </p>
      </div>
    </section>
  );
}

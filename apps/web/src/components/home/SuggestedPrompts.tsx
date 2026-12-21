import { useEffect, useState } from 'react';
import { DEMO_STUDIO_HOME, DEMO_SUGGESTED_PROMPTS } from '../../data/recreationData';
import { useExperienceStore } from '../../store/useExperienceStore';

interface SuggestedPromptsProps {
  onSelectPrompt: (promptText: string) => void;
}

/**
 * Recreation of Recurziv's `ASK DAINA` section:
 * - Tracked uppercase muted-cyan eyebrow
 * - 4 numbered pills (`01`–`04`) in wrapping horizontal flex on desktop, vertical stack on mobile
 * - Verified sequential `.is-scanning` auto-highlight sweeping across pills every ~2.6s
 *   (pauses automatically while user hovers any pill or when reduced-motion is enabled)
 */
export function SuggestedPrompts({ onSelectPrompt }: SuggestedPromptsProps) {
  const reducedMotion = useExperienceStore((s) => s.reducedMotion);
  const preloaderDone = useExperienceStore((s) => s.preloaderDone);

  const [scanIdx, setScanIdx] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    if (reducedMotion || !preloaderDone || hoveredIdx !== null) return;

    const id = window.setInterval(() => {
      setScanIdx((prev) => (prev + 1) % DEMO_SUGGESTED_PROMPTS.length);
    }, 2600);

    return () => window.clearInterval(id);
  }, [reducedMotion, preloaderDone, hoveredIdx]);

  return (
    <section aria-label="Suggested questions" className="mt-6">
      <p className="rz-mono text-[10px] tracking-[0.18em] text-[#00d4ff]/65 uppercase">
        {DEMO_STUDIO_HOME.askEyebrow}
      </p>

      <div className="mt-3.5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
        {DEMO_SUGGESTED_PROMPTS.map((item, idx) => {
          const isScanning = !reducedMotion && hoveredIdx === null && scanIdx === idx;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPrompt(item.text)}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onFocus={() => setHoveredIdx(idx)}
              onBlur={() => setHoveredIdx(null)}
              className={`rz-pill-btn group inline-flex w-full cursor-pointer items-center gap-3 rounded-[10px] px-4 py-2.5 text-left sm:w-auto ${
                isScanning ? 'is-scanning' : ''
              }`}
            >
              <span className="rz-pill-idx rz-mono shrink-0 text-[11px] font-medium text-[#00d4ff]/55 transition-colors">
                {item.index}
              </span>
              <span className="rz-pill-text text-[13px] leading-snug text-[#9eb2ca] lowercase transition-colors sm:text-[13.5px]">
                {item.text}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

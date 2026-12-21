import { RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { useExperienceStore } from '../store/useExperienceStore';

interface LeftStageHudProps {
  onToggleMenu?: () => void;
}

/**
 * Left persistent 3D wireframe head frame (#face-frame) & bottom status HUD (#ff-hud).
 * Matches verified Recurziv behavior:
 * - Desktop: ~41.5% left column framed by 16x16px subtle corner L-brackets,
 *   top-left slanted-bar wordmark, bottom-left (i) + cyan dot + status + speaker toggle.
 * - Clicking (i) opens the floating DEMO ASSISTANT popover and activates SPEAKING state
 *   (returning cleanly to ONLINE when dismissed, matching live Recurziv).
 * - Mobile: Full-bleed viewport without brackets; top-right rounded mute + hamburger.
 */
export function LeftStageHud({ onToggleMenu }: LeftStageHudProps) {
  const assistantState = useExperienceStore((s) => s.assistantState);
  const setAssistantState = useExperienceStore((s) => s.setAssistantState);
  const soundEnabled = useExperienceStore((s) => s.soundEnabled);
  const toggleSound = useExperienceStore((s) => s.toggleSound);
  const setRoute = useExperienceStore((s) => s.setRoute);
  const infoPopoverOpen = useExperienceStore((s) => s.infoPopoverOpen);
  const setInfoPopoverOpen = useExperienceStore((s) => s.setInfoPopoverOpen);
  const replayPreloader = useExperienceStore((s) => s.replayPreloader);

  const statusText = assistantState.toUpperCase();

  const handleToggleInfo = () => {
    const nextOpen = !infoPopoverOpen;
    setInfoPopoverOpen(nextOpen);
    setAssistantState(nextOpen ? 'speaking' : 'online');
  };

  const handleCloseInfo = () => {
    setInfoPopoverOpen(false);
    setAssistantState('online');
  };

  return (
    <aside className="pointer-events-none relative flex h-full w-full flex-col justify-between p-4 lg:w-[41.5%] lg:p-0">
      {/* Desktop Corner HUD L-Brackets framing the 3D stage (verified absent on mobile) */}
      <div className="pointer-events-none absolute inset-0 hidden lg:block" aria-hidden="true">
        <span className="rz-corner rz-corner-tl" />
        <span className="rz-corner rz-corner-tr" />
        <span className="rz-corner rz-corner-bl" />
        <span className="rz-corner rz-corner-br" />
      </div>

      {/* Top Row: Brand Wordmark + Mobile Sound/Menu Controls */}
      <div className="pointer-events-auto relative z-20 flex items-center justify-between lg:px-6 lg:pt-5">
        <button
          type="button"
          onClick={() => setRoute('home')}
          className="group inline-flex cursor-pointer items-center gap-1.5 text-left focus:outline-none"
          aria-label="Demo Studio Home"
        >
          <span className="text-[22px] font-bold tracking-[-0.03em] text-white lowercase sm:text-[24px]">
            demo studio
          </span>
          {/* 4 slanted parallel bars matching Recurziv wordmark geometry */}
          <span
            className="ml-0.5 inline-flex items-center gap-[3px] text-white/90 transition-colors group-hover:text-cyan-300"
            aria-hidden="true"
          >
            <span className="h-[15px] w-[2.5px] -skew-x-[18deg] bg-current" />
            <span className="h-[15px] w-[2px] -skew-x-[18deg] bg-current opacity-85" />
            <span className="h-[15px] w-[1.75px] -skew-x-[18deg] bg-current opacity-70" />
            <span className="h-[15px] w-[1.5px] -skew-x-[18deg] bg-current opacity-50" />
          </span>
        </button>

        {/* Mobile Top-Right Controls (Mute + 3-line Hamburger) */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? 'Mute Demo Assistant sound' : 'Enable Demo Assistant sound'}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-cyan-400/25 bg-[#061124]/75 text-slate-200 backdrop-blur-md transition hover:border-cyan-400/65 hover:text-cyan-300"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
          </button>

          <button
            type="button"
            onClick={onToggleMenu}
            aria-label="Open menu"
            className="flex h-10 w-10 cursor-pointer flex-col items-end justify-center gap-[5px] px-2 text-slate-200 transition hover:text-cyan-300"
          >
            <span className="h-[1.5px] w-6 bg-current" />
            <span className="h-[1.5px] w-4 bg-current opacity-80" />
            <span className="h-[1.5px] w-5 bg-current opacity-65" />
          </button>
        </div>
      </div>

      {/* Bottom HUD Row: (i) + Glowing Status Dot + DEMO ASSISTANT · STATE + Mute (Desktop) */}
      <div className="pointer-events-auto relative z-20 mb-[84px] flex items-center justify-between lg:mb-0 lg:px-6 lg:pb-5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleToggleInfo}
            aria-label="About Demo Assistant"
            className={`flex h-[22px] w-[22px] cursor-pointer items-center justify-center rounded-full border text-[11px] font-medium italic transition ${
              infoPopoverOpen
                ? 'border-cyan-300 bg-cyan-400/20 text-cyan-200 shadow-[0_0_12px_rgba(0,212,255,0.45)]'
                : 'border-cyan-400/45 bg-[#051022]/80 text-cyan-300 hover:border-cyan-300 hover:bg-cyan-400/15'
            }`}
          >
            i
          </button>

          <span
            className="rz-pulse-dot h-2.5 w-2.5 rounded-full bg-[#00d4ff] shadow-[0_0_10px_#00d4ff]"
            aria-hidden="true"
          />

          <p className="rz-mono flex items-center gap-2 text-[10px] tracking-[0.22em] uppercase sm:text-[11px]">
            <span className="text-slate-400/90">DEMO ASSISTANT</span>
            <span className="text-slate-600">·</span>
            <span className="text-[#00d4ff]">{statusText}</span>
          </p>

          {/* Desktop inline speaker toggle */}
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? 'Mute Demo Assistant sound' : 'Unmute Demo Assistant sound'}
            className="ml-1 hidden cursor-pointer items-center justify-center text-cyan-400/75 transition hover:text-cyan-200 lg:inline-flex"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 text-slate-500" />}
          </button>
        </div>

        {/* Floating DEMO ASSISTANT Info Popover (triggers SPEAKING state like live Recurziv) */}
        {infoPopoverOpen && (
          <div
            role="dialog"
            aria-label="About Demo Assistant"
            className="rz-info-panel absolute bottom-10 left-0 z-30 w-[300px] rounded-2xl p-4 sm:w-[332px] lg:left-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cyan-300/60 bg-cyan-400/20 shadow-[0_0_20px_rgba(0,212,255,0.6)]">
                  <span className="h-4 w-4 rounded-full bg-cyan-100 shadow-[0_0_10px_#fff]" />
                </span>
                <div>
                  <p className="text-[13px] font-medium tracking-[0.22em] text-white uppercase">
                    DEMO ASSISTANT
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-slate-400 lowercase">
                    interactive studio information &amp; navigation assistant
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseInfo}
                aria-label="Close popover"
                className="cursor-pointer text-slate-400 transition hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-cyan-400/12 pt-2.5">
              <span className="rz-mono text-[9.5px] tracking-[0.14em] text-slate-500 uppercase">
                state · speaking preview
              </span>
              <button
                type="button"
                onClick={() => {
                  handleCloseInfo();
                  replayPreloader();
                }}
                className="rz-mono inline-flex cursor-pointer items-center gap-1.5 text-[10px] tracking-[0.1em] text-[#00d4ff]/80 lowercase transition hover:text-[#6ef0ff]"
              >
                <RotateCcw className="h-3 w-3" />
                replay intro
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

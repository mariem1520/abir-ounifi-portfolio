import { useEffect, useRef, useState } from 'react';
import { MessageSquare, X } from 'lucide-react';
import { DEMO_STUDIO_HOME } from '../data/recreationData';
import { LeftStageHud } from './LeftStageHud';
import { IncomingTransmissionCard } from './home/IncomingTransmissionCard';
import { SuggestedPrompts } from './home/SuggestedPrompts';
import { DockedChatBar } from './chat/DockedChatBar';
import { useExperienceStore } from '../store/useExperienceStore';

function formatLiveTime(date: Date): string {
  return date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

/**
 * Milestone R2 Shell — Faithful Recurziv Homepage Composition:
 * - Persistent left 3D sculpted wireframe head stage (~41.5% desktop / full-bleed mobile)
 * - Right translucent dark-glass container (#info-panel, ~58.5% desktop) with:
 *   1. Live location/clock header + staggered 3-line hamburger trigger
 *   2. Incoming Transmission CRT card (concentric squares, IPA phonetic, typewriter cursor)
 *   3. Two-line white/electric-cyan manifesto + hairline divider
 *   4. Auto-scanning `01`–`04` suggested question pills
 *   5. Custom cyan scrollbar + top/bottom triangle endcaps
 * - Docked unlocked bottom chat input bar (`#chat-row`) + 1-line AI disclaimer
 * - Mobile full-bleed hero + floating `z-40` `chat ↔ ×` panel toggle
 */
export function RecurzivShell() {
  const mobilePanelOpen = useExperienceStore((s) => s.mobilePanelOpen);
  const setMobilePanelOpen = useExperienceStore((s) => s.setMobilePanelOpen);
  const setAssistantState = useExperienceStore((s) => s.setAssistantState);

  const [clockText, setClockText] = useState(() => formatLiveTime(new Date()));
  const [inputValue, setInputValue] = useState('');
  const [noticeText, setNoticeText] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const stateTimersRef = useRef<number[]>([]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockText(formatLiveTime(new Date()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    return () => {
      for (const t of stateTimersRef.current) window.clearTimeout(t);
    };
  }, []);

  const clearPendingTimers = () => {
    for (const t of stateTimersRef.current) window.clearTimeout(t);
    stateTimersRef.current = [];
  };

  /**
   * Milestone R2 interactive handoff preview:
   * Selecting a pill or submitting text focuses the unlocked dock, runs a brief authentic
   * THINKING -> SPEAKING -> ONLINE 3D head reaction, and shows a subtle non-intrusive
   * status note while full FastAPI SSE streaming & drawers remain scoped for Milestone R3.
   */
  const triggerInteractionPreview = (query: string) => {
    clearPendingTimers();
    setInputValue(query);
    setNoticeText(`queued "${query}" — real fastAPI text & voice conversation arrives in milestone a2.`);
    setAssistantState('thinking');

    const tSpeak = window.setTimeout(() => {
      setAssistantState('speaking');
    }, 900);

    const tIdle = window.setTimeout(() => {
      setAssistantState('idle');
    }, 3100);

    const tHideNotice = window.setTimeout(() => {
      setNoticeText(null);
    }, 4500);

    stateTimersRef.current.push(tSpeak, tIdle, tHideNotice);
  };

  const handleSelectPrompt = (promptText: string) => {
    triggerInteractionPreview(promptText);
    inputRef.current?.focus();
  };

  const handleSubmitChat = (query: string) => {
    triggerInteractionPreview(query);
    setInputValue('');
  };

  const handleDeferredControl = (label: string) => {
    clearPendingTimers();
    setNoticeText(`${label} — arriving in the next milestone.`);
    const tHide = window.setTimeout(() => setNoticeText(null), 3200);
    stateTimersRef.current.push(tHide);
  };

  return (
    <div className="relative z-10 flex h-full w-full flex-col lg:flex-row lg:gap-[14px] lg:p-[14px]">
      {/* LEFT PERSISTENT 3D STAGE HUD (~41.5% desktop / full-bleed mobile) */}
      <LeftStageHud onToggleMenu={() => handleDeferredControl('8-section portfolio navigation overlay (milestone a3)')} />

      {/* RIGHT COLUMN: Glass Container + Docked Bottom Chat Bar (~58.5% desktop) */}
      <div className="pointer-events-none fixed inset-x-3 bottom-3 z-20 flex flex-col lg:pointer-events-auto lg:static lg:h-full lg:w-[58.5%]">
        {/* Translucent Dark-Glass Main Panel (#info-panel) with top/bottom scrollbar arrow endcaps */}
        <div
          className={`rz-info-panel fixed inset-x-3 top-[78px] bottom-[106px] z-30 flex flex-col overflow-hidden transition-all duration-300 lg:relative lg:inset-auto lg:z-auto lg:flex-1 ${
            mobilePanelOpen
              ? 'pointer-events-auto translate-y-0 opacity-100'
              : 'pointer-events-none translate-y-4 opacity-0 lg:pointer-events-auto lg:translate-y-0 lg:opacity-100'
          }`}
        >
          {/* Subtle Cyan Triangle Scrollbar Endcaps matching Recurziv's right rail */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[6px] right-[5px] z-20 text-[7px] leading-none text-[#00d4ff]/55 select-none"
          >
            ▲
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-[5px] bottom-[6px] z-20 text-[7px] leading-none text-[#00d4ff]/55 select-none"
          >
            ▼
          </span>

          {/* Scrollable Inner Viewport (#panel-scroll) */}
          <main className="rz-scroll flex flex-1 flex-col overflow-y-auto px-5 py-5 pb-16 sm:px-8 sm:py-6 lg:pb-7">
            {/* Top Utility Bar: Pulsing Cyan Dot + Live Coordinates & Clock Left, 3-Line Menu Right */}
            <header className="flex items-center justify-between gap-4 pb-5">
              <div className="rz-mono flex items-center gap-2 text-[10px] tracking-[0.15em] uppercase sm:text-[11px]">
                <span className="h-[7px] w-[7px] rounded-full bg-[#00d4ff] shadow-[0_0_8px_#00d4ff]" />
                <span className="text-[#697f9a]">{DEMO_STUDIO_HOME.locationLabel}</span>
                <span className="text-[#00d4ff] tabular-nums">LOCAL {clockText}</span>
              </div>

              <button
                type="button"
                onClick={() => handleDeferredControl('8-section portfolio navigation overlay (milestone a3)')}
                aria-label="Open menu"
                title="8-Section Navigation Overlay arrives in Milestone A3"
                className="hidden h-9 w-9 cursor-pointer flex-col items-end justify-center gap-[5px] text-slate-300 transition hover:text-[#00d4ff] lg:flex"
              >
                <span className="h-[1px] w-6 bg-current" />
                <span className="h-[1px] w-5 bg-current opacity-85" />
                <span className="h-[1px] w-6 bg-current opacity-70" />
              </button>
            </header>

            {/* Section 1: Incoming Transmission Card (.rz-con-screen) */}
            <IncomingTransmissionCard />

            {/* Section 2: Two-Line Studio Manifesto + Hairline Rule (.rz-rec-manifesto) */}
            <section className="mt-6 shrink-0 sm:mt-8" aria-label="Studio statement">
              <p className="text-[19px] leading-[1.35] font-normal tracking-[-0.01em] text-[#eef5fc] lowercase sm:text-[21px]">
                {DEMO_STUDIO_HOME.manifestoLine1}
              </p>
              <p className="rz-manifesto-cyan mt-0.5 text-[19px] leading-[1.35] font-semibold tracking-[-0.01em] lowercase sm:text-[21px]">
                {DEMO_STUDIO_HOME.manifestoLine2}
              </p>
            </section>

            {/* Hairline Divider pushed nicely with generous breathing room like Recurziv */}
            <div className="mt-auto shrink-0 pt-6 sm:pt-8">
              <div className="h-px w-full bg-[#00d4ff]/12" />

              {/* Section 3: Auto-Scanning Suggested Questions (01–04) */}
              <SuggestedPrompts onSelectPrompt={handleSelectPrompt} />
            </div>
          </main>

          {/* Subtle Non-Intrusive R2 Interaction Feedback Toast (anchored cleanly in upper-right header band so pills stay unobstructed) */}
          {noticeText && (
            <div
              role="status"
              className="pointer-events-auto absolute top-4 right-5 left-5 z-30 flex items-center justify-between gap-3 rounded-xl border border-[#00d4ff]/40 bg-[#041022]/95 px-3.5 py-2 text-[11.5px] text-cyan-100 lowercase shadow-[0_8px_24px_rgba(0,0,0,0.72)] backdrop-blur-md lg:right-16 lg:left-auto lg:max-w-[460px]"
            >
              <span className="truncate">{noticeText}</span>
              <button
                type="button"
                onClick={() => setNoticeText(null)}
                aria-label="Dismiss notice"
                className="shrink-0 cursor-pointer text-slate-400 transition hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Unlocked Interactive Bottom Docked Chat Pill + Disclaimer */}
        <DockedChatBar
          value={inputValue}
          onChange={setInputValue}
          onSubmit={handleSubmitChat}
          onProfileClick={() => handleDeferredControl('visitor details drawer (milestone a2)')}
          onMicClick={() => handleDeferredControl('live microphone speech recognition & voice output (milestone a2)')}
          inputRef={inputRef}
        />
      </div>

      {/* Mobile Floating Chat Panel Toggle (root-level z-40 so it ALWAYS floats clickable above expanded panel) */}
      <button
        type="button"
        onClick={() => setMobilePanelOpen(!mobilePanelOpen)}
        aria-label={mobilePanelOpen ? 'Close Demo Assistant panel' : 'Open Demo Assistant panel'}
        className={`pointer-events-auto fixed right-4 bottom-[96px] z-40 flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border backdrop-blur-md transition lg:hidden ${
          mobilePanelOpen
            ? 'border-cyan-400/80 bg-[#05152b]/95 text-cyan-300 shadow-[0_0_20px_rgba(0,212,255,0.45)]'
            : 'border-cyan-400/35 bg-[#051126]/85 text-slate-200 hover:border-cyan-400/65'
        }`}
      >
        {mobilePanelOpen ? <X className="h-5 w-5" /> : <MessageSquare className="h-4 w-4" />}
      </button>
    </div>
  );
}

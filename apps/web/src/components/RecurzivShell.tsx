import { useEffect, useRef, useState } from 'react';
import { MessageSquare, X } from 'lucide-react';
import { DEMO_STUDIO_HOME } from '../data/recreationData';
import { LeftStageHud } from './LeftStageHud';
import { IncomingTransmissionCard } from './home/IncomingTransmissionCard';
import { SuggestedPrompts } from './home/SuggestedPrompts';
import { DockedChatBar } from './chat/DockedChatBar';
import { ConversationThread } from './chat/ConversationThread';
import { useAssistantController } from '../hooks/useAssistantController';
import { useExperienceStore, type AssistantActionHint } from '../store/useExperienceStore';

function formatLiveTime(date: Date): string {
  return date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

/**
 * Persistent Split-Stage Glass Shell:
 * - Left 3D Stage HUD (~41.5% desktop / full-bleed mobile) with provisional default P4 Neural Aura
 *   and preserved P1/P2/P3/A1 comparison switcher.
 * - Right translucent dark-glass container (#info-panel, ~58.5% desktop) hosting:
 *   - Hero overview (Incoming Transmission + Manifesto + 01–04 Suggested Questions)
 *   - Live multi-turn Conversational Thread connected to FastAPI `/api/chat` + female voice `/api/tts`
 * - Docked bottom chat bar with real microphone STT, live Web Audio FFT sync, and interrupt controls.
 */
export function RecurzivShell() {
  const mobilePanelOpen = useExperienceStore((s) => s.mobilePanelOpen);
  const setMobilePanelOpen = useExperienceStore((s) => s.setMobilePanelOpen);
  const chatOpen = useExperienceStore((s) => s.chatOpen);
  const setChatOpen = useExperienceStore((s) => s.setChatOpen);
  const messages = useExperienceStore((s) => s.messages);
  const isStreaming = useExperienceStore((s) => s.isStreaming);
  const speakingMessageId = useExperienceStore((s) => s.speakingMessageId);
  const micStatus = useExperienceStore((s) => s.micStatus);
  const lastError = useExperienceStore((s) => s.lastError);
  const setLastError = useExperienceStore((s) => s.setLastError);
  const clearMessages = useExperienceStore((s) => s.clearMessages);
  const setAssistantState = useExperienceStore((s) => s.setAssistantState);

  const { sendMessage, speakMessage, stopVoiceOutput, stopAllActivity, toggleMicrophone } =
    useAssistantController();

  const [clockText, setClockText] = useState(() => formatLiveTime(new Date()));
  const [inputValue, setInputValue] = useState('');
  const [noticeText, setNoticeText] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockText(formatLiveTime(new Date()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const showNotice = (text: string) => {
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    setNoticeText(text);
    noticeTimerRef.current = window.setTimeout(() => setNoticeText(null), 4200);
  };

  const handleSelectPrompt = (promptText: string) => {
    setInputValue('');
    void sendMessage(promptText);
  };

  const handleSubmitChat = (query: string) => {
    setInputValue('');
    void sendMessage(query);
  };

  const handleActionHint = (action: AssistantActionHint) => {
    showNotice(
      `section "${action.target}" navigation opens in Milestone C3 (8-section portfolio views).`,
    );
  };

  const handleClearConversation = () => {
    stopAllActivity();
    clearMessages();
    setChatOpen(false);
  };

  const isBusy = isStreaming || speakingMessageId !== null;
  const activeToast = lastError || noticeText;

  return (
    <div className="relative z-10 flex h-full w-full flex-col lg:flex-row lg:gap-[14px] lg:p-[14px]">
      {/* LEFT PERSISTENT 3D STAGE HUD (~41.5% desktop / full-bleed mobile) */}
      <LeftStageHud
        onToggleMenu={() => showNotice('8-section portfolio navigation overlay arrives in Milestone C3.')}
      />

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
          {/* Subtle Cyan Triangle Scrollbar Endcaps */}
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
            {/* Top Utility Bar: Pulsing Cyan Dot + Live Coordinates & Clock Left, Session/Menu Controls Right */}
            <header className="flex items-center justify-between gap-4 pb-5">
              <div className="rz-mono flex items-center gap-2 text-[10px] tracking-[0.15em] uppercase sm:text-[11px]">
                <span className="h-[7px] w-[7px] rounded-full bg-[#00d4ff] shadow-[0_0_8px_#00d4ff]" />
                <span className="text-[#697f9a]">{DEMO_STUDIO_HOME.locationLabel}</span>
                <span className="text-[#00d4ff] tabular-nums">LOCAL {clockText}</span>
              </div>

              <div className="flex items-center gap-3">
                {!chatOpen && messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setChatOpen(true)}
                    className="rz-mono cursor-pointer rounded-full border border-cyan-400/40 bg-cyan-400/10 px-2.5 py-1 text-[9.5px] tracking-[0.14em] text-cyan-200 uppercase transition hover:border-cyan-300"
                  >
                    chat ({messages.length})
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => showNotice('8-section portfolio navigation overlay arrives in Milestone C3.')}
                  aria-label="Open menu"
                  title="8-Section Navigation Overlay arrives in Milestone C3"
                  className="hidden h-9 w-9 cursor-pointer flex-col items-end justify-center gap-[5px] text-slate-300 transition hover:text-[#00d4ff] lg:flex"
                >
                  <span className="h-[1px] w-6 bg-current" />
                  <span className="h-[1px] w-5 bg-current opacity-85" />
                  <span className="h-[1px] w-6 bg-current opacity-70" />
                </button>
              </div>
            </header>

            {chatOpen ? (
              <ConversationThread
                onBackToOverview={() => setChatOpen(false)}
                onReplayVoice={(id, text) => void speakMessage(id, text)}
                onStopVoice={stopVoiceOutput}
                onRetryMessage={(prompt) => void sendMessage(prompt)}
                onActionHint={handleActionHint}
                onClearHistory={handleClearConversation}
              />
            ) : (
              <>
                {/* Section 1: Incoming Transmission Card (.rz-con-screen) */}
                <IncomingTransmissionCard />

                {/* Section 2: Two-Line Studio Manifesto + Hairline Rule */}
                <section className="mt-6 shrink-0 sm:mt-8" aria-label="Portfolio statement">
                  <p className="text-[19px] leading-[1.35] font-normal tracking-[-0.01em] text-[#eef5fc] lowercase sm:text-[21px]">
                    {DEMO_STUDIO_HOME.manifestoLine1}
                  </p>
                  <p className="rz-manifesto-cyan mt-0.5 text-[19px] leading-[1.35] font-semibold tracking-[-0.01em] lowercase sm:text-[21px]">
                    {DEMO_STUDIO_HOME.manifestoLine2}
                  </p>
                </section>

                {/* Hairline Divider + Suggested Questions (01–04) */}
                <div className="mt-auto shrink-0 pt-6 sm:pt-8">
                  <div className="h-px w-full bg-[#00d4ff]/12" />
                  <SuggestedPrompts onSelectPrompt={handleSelectPrompt} />
                </div>
              </>
            )}
          </main>

          {/* Subtle Non-Intrusive Notice / Error Banner */}
          {activeToast && (
            <div
              role="status"
              className={`pointer-events-auto absolute top-4 right-5 left-5 z-30 flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-[11.5px] lowercase shadow-[0_8px_24px_rgba(0,0,0,0.72)] backdrop-blur-md lg:right-16 lg:left-auto lg:max-w-[460px] ${
                lastError
                  ? 'border-rose-400/55 bg-[#1a0812]/95 text-rose-100'
                  : 'border-[#00d4ff]/40 bg-[#041022]/95 text-cyan-100'
              }`}
            >
              <span className="line-clamp-2">{activeToast}</span>
              <button
                type="button"
                onClick={() => {
                  setNoticeText(null);
                  setLastError(null);
                  if (useExperienceStore.getState().assistantState === 'error') {
                    setAssistantState('idle');
                  }
                }}
                aria-label="Dismiss notice"
                className="shrink-0 cursor-pointer text-slate-400 transition hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Real Interactive Bottom Docked Chat Pill + Disclaimer */}
        <DockedChatBar
          value={inputValue}
          onChange={setInputValue}
          onSubmit={handleSubmitChat}
          onStop={stopAllActivity}
          onProfileClick={() => {
            if (messages.length > 0) setChatOpen(!chatOpen);
            else showNotice('ask a question below or tap the microphone to start a live session.');
          }}
          onMicClick={() => void toggleMicrophone()}
          isBusy={isBusy}
          micStatus={micStatus}
          inputRef={inputRef}
        />
      </div>

      {/* Mobile Floating Chat Panel Toggle (root-level z-40) */}
      <button
        type="button"
        onClick={() => setMobilePanelOpen(!mobilePanelOpen)}
        aria-label={mobilePanelOpen ? 'Close Assistant panel' : 'Open Assistant panel'}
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

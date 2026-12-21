import { useEffect, useRef, useState } from 'react';
import { MessageSquare, X } from 'lucide-react';
import { DEMO_STUDIO_HOME } from '../data/recreationData';
import type { PortfolioSectionId } from '../data/abirPortfolioData';
import { LeftStageHud } from './LeftStageHud';
import { IncomingTransmissionCard } from './home/IncomingTransmissionCard';
import { SuggestedPrompts } from './home/SuggestedPrompts';
import { DockedChatBar } from './chat/DockedChatBar';
import { ConversationThread } from './chat/ConversationThread';
import { PortfolioNavOverlay, PortfolioSectionTabs } from './portfolio/PortfolioNavigation';
import { ProjectsSection } from './portfolio/ProjectsSection';
import {
  AboutSection,
  AchievementsSection,
  ContactSection,
  EducationSection,
  ExperienceSection,
  SkillsSection,
} from './portfolio/PortfolioSections';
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

const VALID_SECTIONS = new Set<PortfolioSectionId>([
  'home',
  'about',
  'education',
  'skills',
  'projects',
  'experience',
  'achievements',
  'contact',
]);

/**
 * Complete 8-Section Biomedical Engineering Portfolio Shell + Live Interactive AI Assistant:
 * - Persistent Left 3D Stage HUD (~41.5% desktop / full-bleed mobile) with provisional default
 *   P4 · NEURAL AURA, live Web Audio FFT sync, and preserved P1/P2/P3/A1 comparison switcher.
 * - Persistent Right Dark-Glass Workspace (~58.5% desktop / z-30 mobile overlay) hosting:
 *   - Compact 8-section navigation rail + full hamburger Navigation Overlay
 *   - All 8 Biomedical Engineering sections + interactive GitHub Project Detail View
 *   - Live multi-turn Conversational Thread connected to FastAPI `/api/chat` & female voice `/api/tts`
 *   - Real AI-driven navigation (`navigate` & `open_project` action chips!)
 */
export function RecurzivShell() {
  const route = useExperienceStore((s) => s.route);
  const setRoute = useExperienceStore((s) => s.setRoute);
  const selectedProjectId = useExperienceStore((s) => s.selectedProjectId);
  const setSelectedProjectId = useExperienceStore((s) => s.setSelectedProjectId);
  const menuOpen = useExperienceStore((s) => s.menuOpen);
  const setMenuOpen = useExperienceStore((s) => s.setMenuOpen);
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
  const scrollRef = useRef<HTMLElement>(null);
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

  // Scroll glass panel gracefully to top on section or project-detail switch
  useEffect(() => {
    if (!chatOpen && scrollRef.current) {
      const reduced = useExperienceStore.getState().reducedMotion;
      scrollRef.current.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    }
  }, [route, selectedProjectId, chatOpen]);

  // Keyboard accessibility: Escape closes navigation overlay, project detail view, or error toast
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return;
      if (menuOpen) {
        setMenuOpen(false);
        return;
      }
      if (selectedProjectId) {
        setSelectedProjectId(null);
        return;
      }
      if (lastError || noticeText) {
        setLastError(null);
        setNoticeText(null);
        if (useExperienceStore.getState().assistantState === 'error') {
          setAssistantState('idle');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, selectedProjectId, lastError, noticeText, setMenuOpen, setSelectedProjectId, setLastError, setAssistantState]);

  const showNotice = (text: string) => {
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    setNoticeText(text);
    noticeTimerRef.current = window.setTimeout(() => setNoticeText(null), 3800);
  };

  const navigateToSection = (section: PortfolioSectionId, projectId: string | null = null) => {
    setSelectedProjectId(projectId);
    setRoute(section);
    setChatOpen(false);
    setMenuOpen(false);
    setMobilePanelOpen(true);
  };

  const openProjectDetail = (projectId: string) => {
    navigateToSection('projects', projectId);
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
    if (action.type === 'open_project' && action.target) {
      openProjectDetail(action.target);
      return;
    }
    const target = action.target as PortfolioSectionId;
    if (VALID_SECTIONS.has(target)) {
      navigateToSection(target, null);
    }
  };

  const handleClearConversation = () => {
    stopAllActivity();
    clearMessages();
    setChatOpen(false);
  };

  const activeSection: PortfolioSectionId = VALID_SECTIONS.has(route as PortfolioSectionId)
    ? (route as PortfolioSectionId)
    : 'home';

  const isBusy = isStreaming || speakingMessageId !== null;
  const activeToast = lastError || noticeText;

  const sharedSectionActions = {
    onNavigateSection: (sec: PortfolioSectionId) => navigateToSection(sec),
    onOpenProject: openProjectDetail,
    onAskAssistant: (prompt: string) => {
      setInputValue('');
      void sendMessage(prompt);
    },
  };

  return (
    <div className="relative z-10 flex h-full w-full flex-col lg:flex-row lg:gap-[14px] lg:p-[14px]">
      {/* LEFT PERSISTENT 3D STAGE HUD (~41.5% desktop / full-bleed mobile) */}
      <LeftStageHud onToggleMenu={() => setMenuOpen(true)} />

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
          <main
            ref={scrollRef}
            className="rz-scroll flex flex-1 flex-col overflow-y-auto px-5 py-5 pb-16 sm:px-8 sm:py-6 lg:pb-7"
          >
            {/* Top Utility Bar: Pulsing Cyan Dot + Live Location & Clock Left, Session/Menu Controls Right */}
            <header className="flex shrink-0 items-center justify-between gap-4 pb-3.5">
              <div className="rz-mono flex items-center gap-2 text-[10px] tracking-[0.15em] uppercase sm:text-[11px]">
                <span className="h-[7px] w-[7px] rounded-full bg-[#00d4ff] shadow-[0_0_8px_#00d4ff]" />
                <span className="text-[#697f9a]">{DEMO_STUDIO_HOME.locationLabel}</span>
                <span className="text-[#00d4ff] tabular-nums">LOCAL {clockText}</span>
              </div>

              <div className="flex items-center gap-2.5">
                {!chatOpen && messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setChatOpen(true)}
                    className="rz-mono cursor-pointer rounded-full border border-cyan-400/45 bg-cyan-400/10 px-2.5 py-1 text-[9.5px] tracking-[0.14em] text-cyan-200 uppercase transition hover:border-cyan-300"
                  >
                    chat ({messages.length})
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setMenuOpen(true)}
                  aria-label="Open portfolio navigation menu"
                  title="Open 8-section navigation menu"
                  className="hidden h-9 w-9 cursor-pointer flex-col items-end justify-center gap-[5px] text-slate-300 transition hover:text-[#00d4ff] lg:flex"
                >
                  <span className="h-[1px] w-6 bg-current" />
                  <span className="h-[1px] w-5 bg-current opacity-85" />
                  <span className="h-[1px] w-6 bg-current opacity-70" />
                </button>
              </div>
            </header>

            {/* Compact 8-Section Quick Navigation Rail */}
            <PortfolioSectionTabs
              activeSection={activeSection}
              chatOpen={chatOpen}
              onSelectSection={(sec) => navigateToSection(sec, null)}
            />

            {/* Main Glass Content View (Live AI Chat OR Selected Portfolio Section) */}
            <div
              key={chatOpen ? 'chat' : `${activeSection}-${selectedProjectId ?? 'list'}`}
              className="flex flex-1 flex-col transition-opacity duration-200"
            >
              {chatOpen ? (
                <ConversationThread
                  onBackToOverview={() => setChatOpen(false)}
                  onReplayVoice={(id, text) => void speakMessage(id, text)}
                  onStopVoice={stopVoiceOutput}
                  onRetryMessage={(prompt) => void sendMessage(prompt)}
                  onActionHint={handleActionHint}
                  onClearHistory={handleClearConversation}
                />
              ) : activeSection === 'home' ? (
                <>
                  <IncomingTransmissionCard
                    onNavigateSection={(sec) => navigateToSection(sec, null)}
                  />

                  <section className="mt-5 shrink-0 sm:mt-7" aria-label="Portfolio statement">
                    <p className="text-[18px] leading-[1.35] font-normal tracking-[-0.01em] text-[#eef5fc] lowercase sm:text-[20px]">
                      {DEMO_STUDIO_HOME.manifestoLine1}
                    </p>
                    <p className="rz-manifesto-cyan mt-0.5 text-[18px] leading-[1.35] font-semibold tracking-[-0.01em] lowercase sm:text-[20px]">
                      {DEMO_STUDIO_HOME.manifestoLine2}
                    </p>
                  </section>

                  <div className="mt-auto shrink-0 pt-5 sm:pt-7">
                    <div className="h-px w-full bg-[#00d4ff]/12" />
                    <SuggestedPrompts onSelectPrompt={handleSelectPrompt} />
                  </div>
                </>
              ) : activeSection === 'about' ? (
                <AboutSection {...sharedSectionActions} />
              ) : activeSection === 'education' ? (
                <EducationSection {...sharedSectionActions} />
              ) : activeSection === 'skills' ? (
                <SkillsSection {...sharedSectionActions} />
              ) : activeSection === 'projects' ? (
                <ProjectsSection
                  selectedProjectId={selectedProjectId}
                  onSelectProject={setSelectedProjectId}
                  onAskAboutProject={sharedSectionActions.onAskAssistant}
                />
              ) : activeSection === 'experience' ? (
                <ExperienceSection {...sharedSectionActions} />
              ) : activeSection === 'achievements' ? (
                <AchievementsSection />
              ) : (
                <ContactSection {...sharedSectionActions} />
              )}
            </div>
          </main>

          {/* Subtle Non-Intrusive Notice / Error Banner */}
          {activeToast && (
            <div
              role="status"
              aria-live="polite"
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
            else showNotice('ask a question below or open any of the 8 sections above.');
          }}
          onMicClick={() => void toggleMicrophone()}
          isBusy={isBusy}
          micStatus={micStatus}
          inputRef={inputRef}
        />
      </div>

      {/* Mobile Floating Panel Toggle (root-level z-40) */}
      <button
        type="button"
        onClick={() => setMobilePanelOpen(!mobilePanelOpen)}
        aria-label={mobilePanelOpen ? 'Close Portfolio panel' : 'Open Portfolio panel'}
        className={`pointer-events-auto fixed right-4 bottom-[96px] z-40 flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border backdrop-blur-md transition lg:hidden ${
          mobilePanelOpen
            ? 'border-cyan-400/80 bg-[#05152b]/95 text-cyan-300 shadow-[0_0_20px_rgba(0,212,255,0.45)]'
            : 'border-cyan-400/35 bg-[#051126]/85 text-slate-200 hover:border-cyan-400/65'
        }`}
      >
        {mobilePanelOpen ? <X className="h-5 w-5" /> : <MessageSquare className="h-4 w-4" />}
      </button>

      {/* Full Translucent 8-Section Navigation Drawer Overlay */}
      <PortfolioNavOverlay
        open={menuOpen}
        activeSection={activeSection}
        chatCount={messages.length}
        onClose={() => setMenuOpen(false)}
        onSelectSection={(sec) => navigateToSection(sec, null)}
        onOpenChat={() => {
          setChatOpen(true);
          setMobilePanelOpen(true);
        }}
      />
    </div>
  );
}

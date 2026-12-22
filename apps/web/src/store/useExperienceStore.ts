import { create } from 'zustand';

export type AssistantHudState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'error';
export type AudioEnergySource = 'none' | 'live-audio' | 'simulated';
export type MicStatus = 'idle' | 'requesting' | 'listening' | 'denied' | 'unsupported' | 'error';
export type TtsSyncMode =
  | 'idle'
  | 'viseme-fft'
  | 'audio-fft'
  | 'browser-fallback'
  | 'muted'
  | 'unavailable';

export type AvatarVariant =
  | 'p1-lattice'
  | 'p2-constellation'
  | 'p3-filaments'
  | 'p4-neural-aura'
  | 'legacy-a1';
export type QualityTier = 'high' | 'medium' | 'eco';
export type StageRendererMode = 'webgl2' | 'canvas2d-fallback';
export type AvatarViewPreset = 'presenter' | 'front' | 'three-quarter';
export type PortfolioRoute =
  | 'home'
  | 'about'
  | 'education'
  | 'skills'
  | 'experience'
  | 'projects'
  | 'achievements'
  | 'research'
  | 'contact';

export interface AssistantActionHint {
  type: string;
  target: string;
  label: string;
}

export interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  streaming?: boolean;
  provider?: string;
  fallback?: boolean;
  actions?: AssistantActionHint[];
  voiceMode?: 'viseme-fft' | 'audio-fft' | 'browser-fallback' | 'text-only';
  voiceLabel?: string;
  error?: boolean;
  timestamp: number;
}

export interface BackendHealthInfo {
  online: boolean;
  aiProvider: string;
  aiFallback: boolean;
  ttsProvider: string;
  ttsVoice: string;
  knowledgeLoaded: boolean;
}

interface PointerVector {
  x: number;
  y: number;
}

interface ExperienceStoreState {
  // Assistant & 3D Digital Intelligence State (5 states: idle, listening, thinking, speaking, error)
  assistantState: AssistantHudState;
  avatarVariant: AvatarVariant;
  soundEnabled: boolean;
  audioEnergy: number;
  audioEnergySource: AudioEnergySource;
  pointer: PointerVector;

  // Real Interactive Conversation, Voice & Microphone State (Milestone C2)
  messages: ConversationMessage[];
  chatOpen: boolean;
  isStreaming: boolean;
  speakingMessageId: string | null;
  interimTranscript: string;
  micStatus: MicStatus;
  ttsSyncMode: TtsSyncMode;
  backendHealth: BackendHealthInfo | null;
  lastError: string | null;

  // Performance & Motion
  qualityTier: QualityTier;
  reducedMotion: boolean;
  rendererMode: StageRendererMode;
  avatarViewPreset: AvatarViewPreset;

  // Preloader & Reveal
  preloaderDone: boolean;
  preloaderRunId: number;

  // Navigation & Overlays
  route: PortfolioRoute;
  selectedProjectId: string | null;
  menuOpen: boolean;
  mobilePanelOpen: boolean;
  infoPopoverOpen: boolean;

  // Actions
  setAssistantState: (state: AssistantHudState) => void;
  setAvatarVariant: (variant: AvatarVariant) => void;
  toggleSound: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  setAudioEnergy: (energy: number, source?: AudioEnergySource) => void;
  setPointer: (x: number, y: number) => void;

  addMessage: (msg: ConversationMessage) => void;
  appendMessageToken: (id: string, token: string) => void;
  updateMessage: (id: string, patch: Partial<ConversationMessage>) => void;
  clearMessages: () => void;
  setChatOpen: (open: boolean) => void;
  setIsStreaming: (streaming: boolean) => void;
  setSpeakingMessageId: (id: string | null) => void;
  setInterimTranscript: (text: string) => void;
  setMicStatus: (status: MicStatus) => void;
  setTtsSyncMode: (mode: TtsSyncMode) => void;
  setBackendHealth: (health: BackendHealthInfo | null) => void;
  setLastError: (err: string | null) => void;

  setQualityTier: (tier: QualityTier) => void;
  setReducedMotion: (reduced: boolean) => void;
  setRendererMode: (mode: StageRendererMode) => void;
  setAvatarViewPreset: (preset: AvatarViewPreset) => void;
  completePreloader: () => void;
  replayPreloader: () => void;
  setRoute: (route: PortfolioRoute) => void;
  setSelectedProjectId: (projectId: string | null) => void;
  setMenuOpen: (open: boolean) => void;
  setMobilePanelOpen: (open: boolean) => void;
  setInfoPopoverOpen: (open: boolean) => void;
}

function detectInitialQualityTier(): QualityTier {
  if (typeof window === 'undefined') return 'medium';
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'eco';
  const isMobile = window.innerWidth < 768;
  const cores = navigator.hardwareConcurrency ?? 4;
  if (isMobile || cores <= 4) return 'medium';
  return 'high';
}

function detectInitialVariant(): AvatarVariant {
  if (typeof window === 'undefined') return 'p4-neural-aura';
  const q = new URLSearchParams(window.location.search).get('prototype');
  if (
    q === 'p1-lattice' ||
    q === 'p2-constellation' ||
    q === 'p3-filaments' ||
    q === 'p4-neural-aura' ||
    q === 'legacy-a1'
  ) {
    return q;
  }
  return 'p4-neural-aura';
}

export const useExperienceStore = create<ExperienceStoreState>((set) => ({
  assistantState: 'idle',
  avatarVariant: detectInitialVariant(),
  soundEnabled: true,
  audioEnergy: 0,
  audioEnergySource: 'none',
  pointer: { x: 0, y: 0 },

  messages: [],
  chatOpen: false,
  isStreaming: false,
  speakingMessageId: null,
  interimTranscript: '',
  micStatus: 'idle',
  ttsSyncMode: 'idle',
  backendHealth: null,
  lastError: null,

  qualityTier: detectInitialQualityTier(),
  reducedMotion:
    typeof window !== 'undefined'
      ? Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
      : false,
  rendererMode: 'webgl2',
  avatarViewPreset: 'presenter',

  preloaderDone: false,
  preloaderRunId: 1,

  route: 'home',
  selectedProjectId: null,
  menuOpen: false,
  mobilePanelOpen: false,
  infoPopoverOpen: false,

  setAssistantState: (assistantState) => set({ assistantState }),
  setAvatarVariant: (avatarVariant) => set({ avatarVariant }),
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
  setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
  setAudioEnergy: (audioEnergy, source = 'live-audio') =>
    set({ audioEnergy, audioEnergySource: audioEnergy > 0.001 ? source : 'none' }),
  setPointer: (x, y) => set({ pointer: { x, y } }),

  addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
  appendMessageToken: (id, token) =>
    set((s) => ({
      messages: s.messages.map((m) => (m.id === id ? { ...m, content: m.content + token } : m)),
    })),
  updateMessage: (id, patch) =>
    set((s) => ({
      messages: s.messages.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    })),
  clearMessages: () => set({ messages: [], lastError: null, speakingMessageId: null }),
  setChatOpen: (chatOpen) => set({ chatOpen }),
  setIsStreaming: (isStreaming) => set({ isStreaming }),
  setSpeakingMessageId: (speakingMessageId) => set({ speakingMessageId }),
  setInterimTranscript: (interimTranscript) => set({ interimTranscript }),
  setMicStatus: (micStatus) => set({ micStatus }),
  setTtsSyncMode: (ttsSyncMode) => set({ ttsSyncMode }),
  setBackendHealth: (backendHealth) => set({ backendHealth }),
  setLastError: (lastError) => set({ lastError }),

  setQualityTier: (qualityTier) => set({ qualityTier }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setRendererMode: (rendererMode) => set({ rendererMode }),
  setAvatarViewPreset: (avatarViewPreset) => set({ avatarViewPreset }),
  completePreloader: () => set({ preloaderDone: true }),
  replayPreloader: () =>
    set((s) => ({
      preloaderDone: false,
      preloaderRunId: s.preloaderRunId + 1,
    })),
  setRoute: (route) => set({ route, menuOpen: false, chatOpen: false }),
  setSelectedProjectId: (selectedProjectId) => set({ selectedProjectId }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),
  setMobilePanelOpen: (mobilePanelOpen) => set({ mobilePanelOpen }),
  setInfoPopoverOpen: (infoPopoverOpen) => set({ infoPopoverOpen }),
}));

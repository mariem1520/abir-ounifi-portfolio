import { create } from 'zustand';

export type AssistantHudState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'error';
export type AudioEnergySource = 'none' | 'live-audio' | 'simulated';
export type AvatarVariant =
  | 'p1-lattice'
  | 'p2-constellation'
  | 'p3-filaments'
  | 'p4-neural-aura'
  | 'legacy-a1';
export type QualityTier = 'high' | 'medium' | 'eco';
export type PortfolioRoute =
  | 'home'
  | 'about'
  | 'education'
  | 'skills'
  | 'experience'
  | 'projects'
  | 'research'
  | 'contact';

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

  // Performance & Motion
  qualityTier: QualityTier;
  reducedMotion: boolean;

  // Preloader & Reveal
  preloaderDone: boolean;
  preloaderRunId: number;

  // Navigation & Overlays
  route: PortfolioRoute;
  menuOpen: boolean;
  mobilePanelOpen: boolean;
  infoPopoverOpen: boolean;

  // Actions
  setAssistantState: (state: AssistantHudState) => void;
  setAvatarVariant: (variant: AvatarVariant) => void;
  toggleSound: () => void;
  setAudioEnergy: (energy: number, source?: AudioEnergySource) => void;
  setPointer: (x: number, y: number) => void;
  setQualityTier: (tier: QualityTier) => void;
  setReducedMotion: (reduced: boolean) => void;
  completePreloader: () => void;
  replayPreloader: () => void;
  setRoute: (route: PortfolioRoute) => void;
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
  soundEnabled: false,
  audioEnergy: 0,
  audioEnergySource: 'none',
  pointer: { x: 0, y: 0 },

  qualityTier: detectInitialQualityTier(),
  reducedMotion:
    typeof window !== 'undefined'
      ? Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
      : false,

  preloaderDone: false,
  preloaderRunId: 1,

  route: 'home',
  menuOpen: false,
  mobilePanelOpen: false,
  infoPopoverOpen: false,

  setAssistantState: (assistantState) => set({ assistantState }),
  setAvatarVariant: (avatarVariant) => set({ avatarVariant }),
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
  setAudioEnergy: (audioEnergy, source = 'live-audio') =>
    set({ audioEnergy, audioEnergySource: audioEnergy > 0.001 ? source : 'none' }),
  setPointer: (x, y) => set({ pointer: { x, y } }),
  setQualityTier: (qualityTier) => set({ qualityTier }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  completePreloader: () => set({ preloaderDone: true }),
  replayPreloader: () =>
    set((s) => ({
      preloaderDone: false,
      preloaderRunId: s.preloaderRunId + 1,
    })),
  setRoute: (route) => set({ route, menuOpen: false }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),
  setMobilePanelOpen: (mobilePanelOpen) => set({ mobilePanelOpen }),
  setInfoPopoverOpen: (infoPopoverOpen) => set({ infoPopoverOpen }),
}));

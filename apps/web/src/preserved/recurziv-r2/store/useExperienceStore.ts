import { create } from 'zustand';

export type AssistantHudState = 'online' | 'thinking' | 'speaking' | 'listening';
export type QualityTier = 'high' | 'medium' | 'eco';
export type RecreationRoute = 'home' | 'about' | 'services' | 'projects' | 'contact' | 'privacy' | 'terms';

interface PointerVector {
  x: number;
  y: number;
}

interface ExperienceStoreState {
  // Assistant & 3D Head State
  assistantState: AssistantHudState;
  soundEnabled: boolean;
  audioEnergy: number;
  pointer: PointerVector;

  // Performance & Motion
  qualityTier: QualityTier;
  reducedMotion: boolean;

  // Preloader & Reveal
  preloaderDone: boolean;
  preloaderRunId: number;

  // Navigation & Overlays (prepared cleanly for R2–R5)
  route: RecreationRoute;
  menuOpen: boolean;
  mobilePanelOpen: boolean;
  infoPopoverOpen: boolean;

  // Actions
  setAssistantState: (state: AssistantHudState) => void;
  toggleSound: () => void;
  setAudioEnergy: (energy: number) => void;
  setPointer: (x: number, y: number) => void;
  setQualityTier: (tier: QualityTier) => void;
  setReducedMotion: (reduced: boolean) => void;
  completePreloader: () => void;
  replayPreloader: () => void;
  setRoute: (route: RecreationRoute) => void;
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

export const useExperienceStore = create<ExperienceStoreState>((set) => ({
  assistantState: 'online',
  soundEnabled: false,
  audioEnergy: 0,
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
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
  setAudioEnergy: (audioEnergy) => set({ audioEnergy }),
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

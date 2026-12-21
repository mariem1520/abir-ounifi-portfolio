import { create } from 'zustand';

export type AssistantState = 'idle' | 'listening' | 'thinking' | 'speaking';
export type QualityTier = 'high' | 'medium' | 'eco';
export type PortfolioSectionId =
  | 'home'
  | 'about'
  | 'education'
  | 'skills'
  | 'projects'
  | 'research'
  | 'experience'
  | 'cv'
  | 'contact';

interface PointerVector {
  x: number;
  y: number;
}

interface PortfolioStoreState {
  assistantState: AssistantState;
  qualityTier: QualityTier;
  reducedMotion: boolean;
  audioEnergy: number;
  pointer: PointerVector;
  activeSection: PortfolioSectionId;
  setAssistantState: (state: AssistantState) => void;
  setQualityTier: (tier: QualityTier) => void;
  setReducedMotion: (reduced: boolean) => void;
  setAudioEnergy: (energy: number) => void;
  setPointer: (x: number, y: number) => void;
  setActiveSection: (section: PortfolioSectionId) => void;
}

function detectInitialQualityTier(): QualityTier {
  if (typeof window === 'undefined') return 'medium';
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return 'eco';

  const isMobile = window.innerWidth < 768;
  const cores = navigator.hardwareConcurrency ?? 4;
  if (isMobile || cores <= 4) return 'medium';
  return 'high';
}

export const usePortfolioStore = create<PortfolioStoreState>((set) => ({
  assistantState: 'idle',
  qualityTier: detectInitialQualityTier(),
  reducedMotion:
    typeof window !== 'undefined'
      ? Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
      : false,
  audioEnergy: 0,
  pointer: { x: 0, y: 0 },
  activeSection: 'home',

  setAssistantState: (assistantState) => set({ assistantState }),
  setQualityTier: (qualityTier) => set({ qualityTier }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setAudioEnergy: (audioEnergy) => set({ audioEnergy }),
  setPointer: (x, y) => set({ pointer: { x, y } }),
  setActiveSection: (activeSection) => set({ activeSection }),
}));

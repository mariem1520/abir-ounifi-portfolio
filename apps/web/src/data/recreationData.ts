export interface SuggestedPromptItem {
  id: string;
  index: string;
  text: string;
}

/**
 * Verified-only introductory copy for Abir's Biomedical Engineering portfolio.
 * Strictly zero fabricated universities, degrees, skills, projects, or achievements.
 */
export const DEMO_STUDIO_HOME = {
  locationLabel: 'BIOMEDICAL ENGINEERING · INTEK TUNISIA',
  transmissionEyebrow: '▸ incoming transmission',
  studioTitle: 'abir ounifi',
  phonetic: '/biomedical engineering/',
  definitionLine1: 'final-year biomedical engineering student',
  definitionLine2: 'seeking an international pfe internship.',
  introSegments: [
    { text: "i'm abir's ai assistant — ask me about her ", emphasis: false, target: undefined },
    { text: 'background', emphasis: true, target: 'about' as const },
    { text: ', explore her ', emphasis: false, target: undefined },
    { text: 'projects', emphasis: true, target: 'projects' as const },
    { text: ', or ', emphasis: false, target: undefined },
    { text: 'get in touch', emphasis: true, target: 'contact' as const },
    { text: '.', emphasis: false, target: undefined },
  ] as const,
  manifestoLine1: 'ai/ml, medical imaging, biosignals & embedded systems.',
  manifestoLine2: 'engineered for clinical research & international impact.',
  askEyebrow: "ASK ABIR'S AI ASSISTANT",
  inputPlaceholder: 'ask about abir’s projects, sepsisdefender, smart glass, or skills...',
  disclaimer:
    "abir's ai assistant — grounded strictly in verified github & portfolio data; unverified details remain [pending].",
} as const;

export const DEMO_SUGGESTED_PROMPTS: readonly SuggestedPromptItem[] = [
  {
    id: 'prompt-01',
    index: '01',
    text: "what is abir's biomedical engineering focus & internship goal?",
  },
  {
    id: 'prompt-02',
    index: '02',
    text: 'tell me about sepsisdefender and her hospital icu internship',
  },
  {
    id: 'prompt-03',
    index: '03',
    text: 'walk me through her embedded ai & signal processing projects',
  },
  {
    id: 'prompt-04',
    index: '04',
    text: 'how can international labs or recruiters contact abir?',
  },
] as const;

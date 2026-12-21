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
  locationLabel: 'BIOMEDICAL ENGINEERING · FINAL YEAR',
  transmissionEyebrow: '▸ incoming transmission',
  studioTitle: 'abir',
  phonetic: '/biomedical engineering/',
  definitionLine1: 'final-year biomedical engineering student',
  definitionLine2: 'seeking international internship opportunities.',
  introSegments: [
    { text: "i'm abir's ai assistant — ask me about her ", emphasis: false },
    { text: 'background', emphasis: true },
    { text: ', explore her ', emphasis: false },
    { text: 'projects', emphasis: true },
    { text: ', or ', emphasis: false },
    { text: 'get in touch', emphasis: true },
    { text: '.', emphasis: false },
  ] as const,
  manifestoLine1: 'engineered with clinical precision.',
  manifestoLine2: 'built for international research & innovation.',
  askEyebrow: "ASK ABIR'S AI ASSISTANT",
  inputPlaceholder: 'ask about abir’s background, skills, or projects...',
  disclaimer:
    "abir's ai assistant — answers strictly from verified portfolio information; unverified details remain placeholders.",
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
    text: 'tell me about abir’s education and technical skills',
  },
  {
    id: 'prompt-03',
    index: '03',
    text: 'walk me through abir’s projects and research interests',
  },
  {
    id: 'prompt-04',
    index: '04',
    text: 'how can international labs or recruiters contact abir?',
  },
] as const;

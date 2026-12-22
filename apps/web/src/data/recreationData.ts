export interface SuggestedPromptItem {
  id: string;
  index: string;
  text: string;
}

/**
 * Verified introductory copy grounded strictly in Abir Ounifi's supplied CV & public GitHub.
 */
export const DEMO_STUDIO_HOME = {
  locationLabel: 'BIOMEDICAL ENGINEERING · LE KEF, TUNISIA',
  transmissionEyebrow: '▸ incoming transmission',
  studioTitle: 'abir ounifi',
  phonetic: '/biomedical engineering/',
  definitionLine1: 'final-year biomedical engineering student',
  definitionLine2: 'seeking a 6-month international pfe internship (feb 2027).',
  introSegments: [
    { text: "i'm abir's ai assistant — ask me about her ", emphasis: false, target: undefined },
    { text: 'background', emphasis: true, target: 'about' as const },
    { text: ', explore her ', emphasis: false, target: undefined },
    { text: 'projects', emphasis: true, target: 'projects' as const },
    { text: ', or ', emphasis: false, target: undefined },
    { text: 'get in touch', emphasis: true, target: 'contact' as const },
    { text: '.', emphasis: false, target: undefined },
  ] as const,
  manifestoLine1: 'medical imaging, ai/ml, biosignals & embedded systems.',
  manifestoLine2: 'engineered for clinical research & international impact.',
  askEyebrow: "ASK ABIR'S AI ASSISTANT",
  inputPlaceholder: 'ask about sepsisdefender, jetson segmentation, certifications, or cv...',
  disclaimer:
    "abir's ai assistant — deterministic verified knowledge engine grounded strictly in abir ounifi's cv & public github.",
} as const;

export const DEMO_SUGGESTED_PROMPTS: readonly SuggestedPromptItem[] = [
  {
    id: 'prompt-01',
    index: '01',
    text: "what is abir's biomedical engineering focus & pfe internship goal?",
  },
  {
    id: 'prompt-02',
    index: '02',
    text: 'tell me about sepsisdefender and her hospital icu internships',
  },
  {
    id: 'prompt-03',
    index: '03',
    text: 'walk me through her medical imaging & jetson nano ai projects',
  },
  {
    id: 'prompt-04',
    index: '04',
    text: 'what certifications does abir hold and how can recruiters reach her?',
  },
] as const;

export interface SuggestedPromptItem {
  id: string;
  index: string;
  text: string;
}

export const DEMO_STUDIO_HOME = {
  locationLabel: 'DEMO CITY · 00.00°N',
  transmissionEyebrow: '▸ incoming transmission',
  studioTitle: 'demo studio',
  phonetic: '/ˈdɛmoʊ ˈstjuːdi.oʊ/',
  definitionLine1: 'an interactive system refined',
  definitionLine2: 'until every detail holds.',
  introSegments: [
    { text: "i'm demo assistant — ask me what we ", emphasis: false },
    { text: 'build', emphasis: true },
    { text: ', explore a ', emphasis: false },
    { text: 'live preview', emphasis: true },
    { text: ', or ', emphasis: false },
    { text: 'open a line', emphasis: true },
    { text: '.', emphasis: false },
  ] as const,
  manifestoLine1: "we don't ship the first draft.",
  manifestoLine2: 'we ship the one built to last.',
  askEyebrow: 'ASK DEMO ASSISTANT',
  inputPlaceholder: 'what do you do?',
  disclaimer:
    "demo assistant is an ai assistant — answers may be inaccurate and aren't a binding quote or advice.",
} as const;

export const DEMO_SUGGESTED_PROMPTS: readonly SuggestedPromptItem[] = [
  {
    id: 'prompt-01',
    index: '01',
    text: 'what kinds of digital products do you build?',
  },
  {
    id: 'prompt-02',
    index: '02',
    text: 'can demo studio collaborate behind our team?',
  },
  {
    id: 'prompt-03',
    index: '03',
    text: 'i have a product concept — where do we start?',
  },
  {
    id: 'prompt-04',
    index: '04',
    text: 'can you refine an existing product or codebase?',
  },
] as const;

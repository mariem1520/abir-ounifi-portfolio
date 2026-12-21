import type { PortfolioContent, PortfolioNavItem } from './types';

export const PORTFOLIO_SECTIONS: readonly PortfolioNavItem[] = [
  { id: 'home', index: '01', label: 'Home', shortDescription: 'Overview & Hybrid AI Assistant' },
  { id: 'about', index: '02', label: 'About Abir', shortDescription: 'Background & scientific motivation' },
  { id: 'education', index: '03', label: 'Education', shortDescription: 'Academic training & coursework' },
  { id: 'skills', index: '04', label: 'Technical Skills', shortDescription: 'Engineering & biomedical stack' },
  { id: 'projects', index: '05', label: 'Academic Projects', shortDescription: 'Selected biomedical engineering work' },
  { id: 'research', index: '06', label: 'Research Interests', shortDescription: 'Target laboratory & R&D domains' },
  { id: 'experience', index: '07', label: 'Experience', shortDescription: 'Lab, clinical & engineering roles' },
  { id: 'cv', index: '08', label: 'CV / Resume', shortDescription: 'Structured summary & PDF download' },
  { id: 'contact', index: '09', label: 'Contact', shortDescription: 'Direct links & internship inquiries' },
] as const;

/**
 * Single source of truth for Abir's portfolio and AI assistant grounding.
 * Update any field and set `verified: true` as soon as Abir's verified details are ready.
 * The AI assistant strictly refuses to claim unverified placeholder fields as facts.
 */
export const PORTFOLIO_CONTENT: PortfolioContent = {
  meta: {
    lastUpdated: '2026-12-21',
    strictVerificationPolicy:
      'Only fields marked verified: true may be stated as facts about Abir. Never fabricate academic credentials, projects, skills, or experience.',
  },
  profile: {
    firstName: { value: 'Abir', verified: true },
    fullName: {
      value: 'Abir [PLACEHOLDER: Last Name]',
      verified: false,
      placeholderNote: 'Replace with Abir’s verified full name.',
    },
    headline: {
      value: 'Final-Year Biomedical Engineering Student',
      verified: true,
    },
    academicStatus: {
      value: 'Final-year Biomedical Engineering student',
      verified: true,
    },
    internshipGoal: {
      value: 'Seeking international internship opportunities in biomedical engineering, research laboratories, and healthcare technology.',
      verified: true,
    },
    availabilityWindow: {
      value: '[PLACEHOLDER: Target Internship Start Date & Duration]',
      verified: false,
      placeholderNote: 'Add confirmed internship availability dates (e.g., Q2–Q3 2027, 4–6 months).',
    },
    location: {
      value: '[PLACEHOLDER: Current City, Country · Open to International Relocation]',
      verified: false,
    },
    languages: {
      value: ['[PLACEHOLDER: Add verified spoken languages & proficiency levels]'],
      verified: false,
    },
    bio: {
      value:
        '[PLACEHOLDER: Add Abir’s verified biomedical engineering story, core scientific motivation, and international internship objectives.]',
      verified: false,
    },
  },
  education: [
    {
      id: 'edu-primary',
      institution: { value: '[PLACEHOLDER: University / Engineering School Name]', verified: false },
      degree: { value: 'Final-Year Biomedical Engineering Program [PLACEHOLDER: Exact Degree Title]', verified: false },
      period: { value: '[PLACEHOLDER: Start Year – Expected Graduation Year]', verified: false },
      location: { value: '[PLACEHOLDER: City, Country]', verified: false },
      highlights: {
        value: [
          '[PLACEHOLDER: Verified specialization or thesis track]',
          '[PLACEHOLDER: Key biomedical engineering coursework]',
          '[PLACEHOLDER: Verified academic honors, GPA, or distinctions (optional)]',
        ],
        verified: false,
      },
    },
  ],
  skills: [
    {
      id: 'skills-biomed',
      category: 'Biomedical Signals & Imaging',
      items: {
        value: ['[PLACEHOLDER: Add verified biosignal / imaging tools & methods]'],
        verified: false,
      },
    },
    {
      id: 'skills-software',
      category: 'Programming & Computational Methods',
      items: {
        value: ['[PLACEHOLDER: Add verified languages, libraries & simulation tools]'],
        verified: false,
      },
    },
    {
      id: 'skills-hardware',
      category: 'Instrumentation, CAD & Prototyping',
      items: {
        value: ['[PLACEHOLDER: Add verified hardware, electronics or CAD skills]'],
        verified: false,
      },
    },
    {
      id: 'skills-lab',
      category: 'Laboratory & Regulatory Practice',
      items: {
        value: ['[PLACEHOLDER: Add verified wet-lab, clinical or standards experience]'],
        verified: false,
      },
    },
  ],
  projects: [
    {
      id: 'project-slot-1',
      title: { value: '[PLACEHOLDER: Academic Project 01 Title]', verified: false },
      category: { value: '[PLACEHOLDER: Domain Category]', verified: false },
      summary: {
        value: '[PLACEHOLDER: Concise 2-sentence engineering overview of the problem solved and biomedical impact.]',
        verified: false,
      },
      methodology: {
        value: '[PLACEHOLDER: Verified technical approach, experimental setup, or algorithm architecture.]',
        verified: false,
      },
      tools: { value: ['[PLACEHOLDER: Tool 1]', '[PLACEHOLDER: Tool 2]'], verified: false },
      outcomes: { value: '[PLACEHOLDER: Verified measurable outcome or evaluation metric.]', verified: false },
      links: {
        repository: { value: '[PLACEHOLDER: GitHub / Code Link]', verified: false },
        report: { value: '[PLACEHOLDER: Technical Report / Poster PDF]', verified: false },
      },
    },
    {
      id: 'project-slot-2',
      title: { value: '[PLACEHOLDER: Academic Project 02 Title]', verified: false },
      category: { value: '[PLACEHOLDER: Domain Category]', verified: false },
      summary: {
        value: '[PLACEHOLDER: Concise 2-sentence engineering overview of the project scope and role.]',
        verified: false,
      },
      methodology: {
        value: '[PLACEHOLDER: Verified methodology and validation protocol.]',
        verified: false,
      },
      tools: { value: ['[PLACEHOLDER: Tool 1]', '[PLACEHOLDER: Tool 2]'], verified: false },
      outcomes: { value: '[PLACEHOLDER: Verified outcome or deliverable.]', verified: false },
      links: {},
    },
  ],
  researchInterests: [
    {
      id: 'research-slot-1',
      topic: { value: '[PLACEHOLDER: Primary Research Area 01]', verified: false },
      summary: {
        value: '[PLACEHOLDER: Verified description of Abir’s scientific curiosity and target research questions.]',
        verified: false,
      },
    },
    {
      id: 'research-slot-2',
      topic: { value: '[PLACEHOLDER: Primary Research Area 02]', verified: false },
      summary: {
        value: '[PLACEHOLDER: Verified description of methodologies or lab applications Abir aims to explore.]',
        verified: false,
      },
    },
  ],
  experience: [
    {
      id: 'exp-slot-1',
      role: { value: '[PLACEHOLDER: Lab / Clinical / Engineering Role]', verified: false },
      organization: { value: '[PLACEHOLDER: Laboratory, Hospital, or Company Name]', verified: false },
      period: { value: '[PLACEHOLDER: Month Year – Month Year]', verified: false },
      location: { value: '[PLACEHOLDER: City, Country]', verified: false },
      summary: {
        value: '[PLACEHOLDER: Verified responsibilities, instrumentation used, and measurable contribution.]',
        verified: false,
      },
    },
  ],
  cv: {
    pdfUrl: { value: '/docs/Abir_CV_Placeholder.pdf', verified: false },
    lastVerifiedDate: { value: '[PLACEHOLDER: CV Update Date]', verified: false },
    summaryNote: {
      value: '[PLACEHOLDER: Attach Abir’s finalized international CV PDF under apps/web/public/docs/.]',
      verified: false,
    },
  },
  contact: {
    email: { value: '[PLACEHOLDER: abir.email@domain.com]', verified: false },
    linkedin: { value: '[PLACEHOLDER: https://linkedin.com/in/...]', verified: false },
    github: { value: '[PLACEHOLDER: https://github.com/...]', verified: false },
    orcid: { value: '[PLACEHOLDER: https://orcid.org/...]', verified: false },
    timezone: { value: '[PLACEHOLDER: Local Timezone]', verified: false },
  },
};

export const RECRUITER_SUGGESTED_PROMPTS = [
  {
    index: '01',
    text: "What is Abir's current academic focus and internship goal?",
    topic: 'overview',
  },
  {
    index: '02',
    text: "Which sections of Abir's portfolio are currently verified?",
    topic: 'verification',
  },
  {
    index: '03',
    text: "Tell me about Abir's biomedical engineering projects",
    topic: 'projects',
  },
  {
    index: '04',
    text: 'How can an international lab or recruiter contact Abir?',
    topic: 'contact',
  },
] as const;

import type { PortfolioSectionId } from '../store/usePortfolioStore';

export interface VerifiableField<T = string> {
  value: T;
  verified: boolean;
  placeholderNote?: string;
}

export interface PortfolioNavItem {
  id: PortfolioSectionId;
  index: string;
  label: string;
  shortDescription: string;
}

export interface EducationItem {
  id: string;
  institution: VerifiableField;
  degree: VerifiableField;
  period: VerifiableField;
  location: VerifiableField;
  highlights: VerifiableField<string[]>;
}

export interface SkillGroup {
  id: string;
  category: string;
  items: VerifiableField<string[]>;
}

export interface ProjectItem {
  id: string;
  title: VerifiableField;
  category: VerifiableField;
  summary: VerifiableField;
  methodology: VerifiableField;
  tools: VerifiableField<string[]>;
  outcomes: VerifiableField;
  links: {
    repository?: VerifiableField;
    report?: VerifiableField;
  };
}

export interface ResearchInterestItem {
  id: string;
  topic: VerifiableField;
  summary: VerifiableField;
}

export interface ExperienceItem {
  id: string;
  role: VerifiableField;
  organization: VerifiableField;
  period: VerifiableField;
  location: VerifiableField;
  summary: VerifiableField;
}

export interface PortfolioContent {
  meta: {
    lastUpdated: string;
    strictVerificationPolicy: string;
  };
  profile: {
    firstName: VerifiableField;
    fullName: VerifiableField;
    headline: VerifiableField;
    academicStatus: VerifiableField;
    internshipGoal: VerifiableField;
    availabilityWindow: VerifiableField;
    location: VerifiableField;
    languages: VerifiableField<string[]>;
    bio: VerifiableField;
  };
  education: EducationItem[];
  skills: SkillGroup[];
  projects: ProjectItem[];
  researchInterests: ResearchInterestItem[];
  experience: ExperienceItem[];
  cv: {
    pdfUrl: VerifiableField;
    lastVerifiedDate: VerifiableField;
    summaryNote: VerifiableField;
  };
  contact: {
    email: VerifiableField;
    linkedin: VerifiableField;
    github: VerifiableField;
    orcid: VerifiableField;
    timezone: VerifiableField;
  };
}

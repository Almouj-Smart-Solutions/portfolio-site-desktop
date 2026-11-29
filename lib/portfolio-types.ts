export type EducationEntry = {
  id: number;
  dateRange: string;
  degree: string;
  institution: string;
  spacingAfter: number;
};

export type ResearchEntry = {
  id: number;
  title: string;
  description: string;
  spacingAfter: number;
};

export type AwardEntry = {
  id: number;
  year: string;
  title: string;
  description: string;
  spacingAfter: number;
};

export type ExperienceEntry = {
  id: number;
  dateRange: string;
  organization: string;
  location: string;
  spacingAfter: number;
};

export type CvSettingsView = {
  educationTitle: string;
  researchTitle: string;
  awardsTitle: string;
  experienceTitle: string;
};

export type CvCustomFieldView = {
  id: number;
  key: string;
  label: string;
  role: "date" | "title" | "body";
  multiline: boolean;
  position: number;
};

export type CvCustomEntryView = {
  id: number;
  values: Record<string, string>;
  spacingAfter: number;
  position: number;
};

export type CvCustomSectionView = {
  id: number;
  title: string;
  column: "left" | "right";
  layout: "dated" | "stack" | "inline";
  position: number;
  fields: CvCustomFieldView[];
  entries: CvCustomEntryView[];
};

export type AboutView = {
  html: string;
  lineHeight: number;
  paragraphSpacing: number;
};

import type { ProjectLayout } from "@/lib/project-layout";

export type WorkProjectView = {
  slug: string;
  title: string;
  subtitle: string;
  year: number;
  projectType: string;
  architect: string;
  firm: string;
  position: string;
  projectFunction: string;
  awardFeature: string;
  size: string;
  location: string;
  status: string;
  client: string;
  teamLabel: string;
  team: string;
  specificRoles: string;
  timeline: string;
  summary: string;
  essay: string;
  tags: string[];
  layout: ProjectLayout;
  images: string[];
};

export type FooterLinkView = {
  id: number;
  label: string;
  url: string;
};

export type FooterDownloadView = {
  id: number;
  label: string;
  url: string;
  filename: string;
};

export type FooterView = {
  authorName: string;
  email: string;
  copyright: string;
  disciplineLeft: string;
  disciplineCenter: string;
  disciplineRight: string;
  links: FooterLinkView[];
  downloads: FooterDownloadView[];
};

export type SiteView = {
  name: string;
  tagline: string;
  accentPink: string;
  accentOrange: string;
  accentGreen: string;
};

export type PortfolioContent = {
  aboutHtml: string;
  about: AboutView;
  education: EducationEntry[];
  research: ResearchEntry[];
  awards: AwardEntry[];
  experience: ExperienceEntry[];
  cvSettings: CvSettingsView;
  customCvSections: CvCustomSectionView[];
  projects: WorkProjectView[];
  footer: FooterView;
  site: SiteView;
};

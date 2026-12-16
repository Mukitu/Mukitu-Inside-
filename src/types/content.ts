export type PostCategory = 'Research' | 'AI & Systems' | 'Projects' | 'Articles';

/**
 * Mirrors the `public.posts` table in Supabase PostgreSQL.
 */
export interface Post {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  category: PostCategory;
  excerpt: string | null;
  content: string;
  cover_image_url: string | null;
  external_url: string | null;
  repo_url: string | null;
  bibtex: string | null;
  reading_time: number;
  published: boolean;
  featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreatePostInput {
  slug: string;
  title: string;
  subtitle?: string | null;
  category: PostCategory;
  excerpt?: string | null;
  content: string;
  cover_image_url?: string | null;
  external_url?: string | null;
  repo_url?: string | null;
  bibtex?: string | null;
  reading_time?: number;
  published?: boolean;
  featured?: boolean;
}

export type UpdatePostInput = Partial<CreatePostInput>;

/**
 * Mirrors the `public.contact_inquiries` table in Supabase PostgreSQL.
 */
export interface ContactInquiryInput {
  topic: string;
  sender_name: string;
  sender_email: string;
  message: string;
}

export interface ContactInquiryRecord extends ContactInquiryInput {
  id: string;
  read: boolean;
  created_at: string;
}

/* ============================================================================
 * Site Settings CMS Schemas (`public.site_settings` table)
 * ========================================================================== */

export type SettingSectionKey =
  | 'home'
  | 'cv'
  | 'about'
  | 'seo_person'
  | 'contact'
  | 'global';

export interface HomeQuickAction {
  label: string;
  url: string;
  variant: 'primary' | 'secondary' | 'outline';
}

export interface HomeMetricCard {
  metric: string;
  detail: string;
  url: string;
  accent: 'teal' | 'amber' | 'ink';
}

export interface HomeSettings {
  heroEyebrow: string;
  phdBadge: string;
  heroTitle: string;
  heroAlternateName: string;
  heroBio: string;
  profileShortAffiliation: string;
  academicStatus: string;
  nasaMilestoneTitle: string;
  nasaMilestoneDetail: string;
  founderBadgeTitle: string;
  founderBadgeDetail: string;
  ssrnUrl: string;
  ssrnLabel: string;
  researchInterests: string[];
  quickActions: HomeQuickAction[];
  metrics: HomeMetricCard[];
}

export interface CvEducationItem {
  id: string;
  period: string;
  degree: string;
  institution: string;
  details: string;
}

export interface CvPublicationItem {
  id: string;
  year: string;
  title: string;
  authors: string;
  venue: string;
  url: string;
  bibtex: string;
}

export interface CvHonorItem {
  id: string;
  period: string;
  title: string;
  organization: string;
  details: string;
}

export interface CvExperienceItem {
  id: string;
  period: string;
  role: string;
  organization: string;
  url: string;
  bullets: string[];
}

export interface CvSkillGroup {
  id: string;
  category: string;
  skills: string[];
}

export interface CvSettings {
  renderMode: 'structured' | 'latex';
  latexSource: string;
  lastUpdated: string;
  fullName: string;
  bengaliName: string;
  headline: string;
  location: string;
  emails: string[];
  websites: string[];
  pdfUrl: string;
  researchInterestsSummary: string;
  education: CvEducationItem[];
  publications: CvPublicationItem[];
  honors: CvHonorItem[];
  experience: CvExperienceItem[];
  skillGroups: CvSkillGroup[];
}

export interface AboutPlatformItem {
  id?: string;
  name: string;
  domain: string;
  summary: string;
  url: string;
}

export interface AboutProfileLink {
  id: string;
  label: string;
  url: string;
}

export interface AboutNarrativeSection {
  id: string;
  heading: string;
  content: string;
}

export interface AboutHighlightBlock {
  id: string;
  eyebrow: string;
  heading: string;
  description: string;
  imageUrl?: string;
  items: string[];
  ctaLabel?: string;
  ctaUrl?: string;
}

export interface AboutSettings {
  eyebrow: string;
  heading: string;
  bengaliName: string;
  siteTag: string;
  subtitle: string;
  monogram: string;
  avatarUrl: string;
  affiliationShort: string;
  affiliationDetail: string;
  organizationName: string;
  organizationDetail: string;
  phdTargetTitle: string;
  phdTargetDetail: string;
  location: string;
  profileLinks: AboutProfileLink[];
  narrativeHeading: string;
  narrativeParagraphs: string[];
  customSections: AboutNarrativeSection[];
  highlights: AboutHighlightBlock[];
  teamEyebrow: string;
  teamHeading: string;
  teamDescription: string;
  teamMembers: string[];
  platformsHeading: string;
  platformsSubtitle: string;
  platforms: AboutPlatformItem[];
}

export interface SameAsLink {
  label: string;
  url: string;
}

export interface SeoPersonSettings {
  fullName: string;
  alternateName: string;
  jobTitle: string;
  universityAffiliation: string;
  organizationAffiliation: string;
  officialUrl: string;
  imageUrl: string;
  description: string;
  sameAs: SameAsLink[];
}

export interface ContactSettings {
  eyebrow: string;
  heading: string;
  description: string;
  academicEmail: string;
  academicKicker: string;
  academicTitle: string;
  academicDescription: string;
  editorialEmail: string;
  editorialKicker: string;
  editorialTitle: string;
  editorialDescription: string;
  location: string;
  responseNote: string;
  topics: string[];
}

export interface GlobalSettings {
  siteTitle: string;
  tagline: string;
  domain: string;
  headerCtaLabel: string;
  headerCtaSubLabel: string;
  headerCtaUrl: string;
  footerBio: string;
  footerSubline: string;
  copyrightText: string;
  privacyPolicy: string;
  termsOfUse: string;
  disclaimer: string;
}

export interface SiteSettingsBundle {
  home: HomeSettings;
  cv: CvSettings;
  about: AboutSettings;
  seo_person: SeoPersonSettings;
  contact: ContactSettings;
  global: GlobalSettings;
}

export interface AuthorProfile {
  name: string;
  bengaliName: string;
  brand: string;
  domain: string;
  headline: string;
  bioShort: string;
  university: string;
  degree: string;
  batch: string;
  expectedGraduation: string;
  phdGoal: string;
  company: string;
  companyUrl: string;
  emails: {
    academic: string;
    company: string;
  };
  researchInterests: string[];
  links: {
    ssrn: string;
    scholar: string;
    github: string;
    mukisoft: string;
    stockAi: string;
    mukiAi: string;
    skillProof: string;
  };
  nasaMilestone: {
    title: string;
    year: number;
    teamName: string;
    role: string;
    institution: string;
    teammates: string[];
  };
}

export type AppRoute =
  | { view: 'home' }
  | { view: 'category'; category: PostCategory }
  | { view: 'post'; slug: string }
  | { view: 'cv' }
  | { view: 'about' }
  | { view: 'contact' }
  | { view: 'studio' }
  | { view: 'admin' };

export type LegalModalType = 'privacy' | 'terms' | 'disclaimer' | null;

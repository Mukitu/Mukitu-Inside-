import type { AuthorProfile } from '../types/content';

/**
 * Verified owner identity and academic affiliation for Mukitu Inside.
 * Contains strictly factual biography/profile metadata — zero mock posts or demo records.
 */
export const AUTHOR_PROFILE: AuthorProfile = {
  name: 'Mukitu Islam Nishat',
  bengaliName: 'মুকিতু ইসলাম নিশাত',
  brand: 'Mukitu Inside',
  domain: 'mukituinside.dev',
  headline:
    'CSE Undergrad at NBIU • Founder of MukiSoft Technology • NASA Space Apps 2026 Global Nominee • Prospective CS Ph.D. Applicant',
  bioShort:
    'B.Sc. in Computer Science & Engineering candidate at North Bengal International University (27th Batch, expected December 31, 2027) and Founder of MukiSoft Technology, researching applied machine learning, volatility-gated financial inference, and scalable AI systems.',
  university: 'North Bengal International University (NBIU), Bangladesh',
  degree: 'B.Sc. in Computer Science & Engineering (CSE)',
  batch: '27th Batch',
  expectedGraduation: 'December 31, 2027',
  phdGoal:
    'Prospective Ph.D. applicant in Computer Science / Artificial Intelligence / Data-Driven Systems in the United States (Fall 2028 intake).',
  company: 'MukiSoft Technology',
  companyUrl: 'https://mukisoft.tech',
  emails: {
    academic: 'mukituislamnishat@gmail.com',
    company: 'contact@mukisoft.tech',
  },
  researchInterests: [
    'Applied Machine Learning',
    'Financial AI',
    'AI Systems',
    'Space/Earth Data Analytics',
  ],
  links: {
    ssrn: 'https://ssrn.com/abstract=7405518',
    scholar: 'https://scholar.google.com/scholar?q=Mukitu+Islam+Nishat',
    github: 'https://github.com/mukituislamnishat',
    mukisoft: 'https://mukisoft.tech',
    stockAi: 'https://stock.mukisoft.tech',
    mukiAi: 'https://ai.mukisoft.tech',
    skillProof: 'https://skillproof.top',
  },
  nasaMilestone: {
    title: 'NASA Space Apps Challenge 2026 — Global Nominee',
    year: 2026,
    teamName: 'ASTEROID AVENGERS',
    role: 'Team Leader & Systems Architect',
    institution: 'North Bengal International University (NBIU)',
    teammates: [
      'Md Hazrat Ali',
      'Md Forid Sheikh',
      'Md. Tamim Iqbal',
      'Nafisha Tabassum Supti',
    ],
  },
};

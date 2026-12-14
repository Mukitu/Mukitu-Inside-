import type { CvSettings, SiteSettingsBundle } from '../types/content';
import { generateLatexFromStructuredCv } from '../utils/latexCv';

export const OWNER_ADMIN_EMAIL = 'mukituislamnishat@gmail.com';

const DEFAULT_CV_STRUCTURED: Omit<CvSettings, 'renderMode' | 'latexSource'> = {
  lastUpdated: 'December 2026',
  fullName: 'Mukitu Islam Nishat',
  bengaliName: 'মুকিতু ইসলাম নিশাত',
  headline:
    'B.Sc. in Computer Science & Engineering Candidate (Expected Dec 31, 2027), Bangladesh · Prospective U.S. Ph.D. Applicant (Fall 2028)',
  location: 'Bangladesh',
  emails: ['mukituislamnishat@gmail.com', 'contact@mukisoft.tech'],
  websites: ['https://mukisoft.tech', 'https://mukituinside.dev'],
  pdfUrl: '',
  researchInterestsSummary:
    'Applied Machine Learning · Financial AI & Volatility-Gated Inference · Scalable AI Systems · Space & Earth Data Analytics.',
  education: [
    {
      id: 'edu-nbiu',
      period: 'Expected Dec 31, 2027',
      degree: 'B.Sc. in Computer Science and Engineering (CSE)',
      institution: 'North Bengal International University (NBIU), Bangladesh · 27th Batch',
      details:
        'Undergraduate researcher focusing on machine learning systems, financial AI, and orbital data analytics. Preparing for Fall 2028 U.S. CS Ph.D. admission.',
    },
    {
      id: 'edu-hsc',
      period: '2023',
      degree: 'Higher Secondary Certificate (HSC)',
      institution: 'Science Division · Bangladesh',
      details: '',
    },
    {
      id: 'edu-ssc',
      period: '2021',
      degree: 'Secondary School Certificate (SSC)',
      institution: 'Science Division · Bangladesh',
      details: '',
    },
  ],
  publications: [
    {
      id: 'pub-ssrn-7405518',
      year: '2026',
      title:
        'Mitigating Transaction-Cost Degradation in Financial AI via Volatility-Gated Inference',
      authors: 'Mukitu Islam Nishat',
      venue: 'SSRN Electronic Journal · Abstract #7405518',
      url: 'https://ssrn.com/abstract=7405518',
      bibtex: `@article{nishat2026volatilitygated,
  author  = {Nishat, Mukitu Islam},
  title   = {Mitigating Transaction-Cost Degradation in Financial AI via Volatility-Gated Inference},
  journal = {SSRN Electronic Journal},
  year    = {2026},
  note    = {Available at SSRN: https://ssrn.com/abstract=7405518},
  url     = {https://ssrn.com/abstract=7405518}
}`,
    },
    {
      id: 'pub-ai-marketing',
      year: '2026',
      title:
        'Artificial Intelligence in Digital Marketing: A Systematic Review and Strategic Framework for AI-Augmented Marketing',
      authors: 'Mukitu Islam Nishat',
      venue: 'Systematic Review & Strategic Framework Manuscript',
      url: '',
      bibtex: `@article{nishat2026aimarketing,
  author  = {Nishat, Mukitu Islam},
  title   = {Artificial Intelligence in Digital Marketing: A Systematic Review and Strategic Framework for AI-Augmented Marketing},
  year    = {2026}
}`,
    },
  ],
  honors: [
    {
      id: 'hon-nasa-2026',
      period: 'October 2026',
      title: 'Global Nominee — NASA International Space Apps Challenge 2026',
      organization: 'Team Leader, ASTEROID AVENGERS · North Bengal International University (NBIU)',
      details:
        'Teammates: Md Hazrat Ali, Md Forid Sheikh, Md. Tamim Iqbal, Nafisha Tabassum Supti.',
    },
    {
      id: 'hon-nadb',
      period: 'National Finalist',
      title: 'Top 40 Finalist — National Android Development Bootcamp (NADB)',
      organization: 'Bangladesh National Mobile Engineering Bootcamp',
      details: '',
    },
    {
      id: 'hon-buildathons',
      period: '2026',
      title:
        'Participant — Ostad Presents YUNet AIgnite Buildathon 2026 & BHUMI SEBA UI/UX Design Challenge',
      organization: 'National AI & Civic-Tech Competitions',
      details: '',
    },
  ],
  experience: [
    {
      id: 'exp-mukisoft',
      period: 'Present',
      role: 'Founder & Software Developer',
      organization: 'MukiSoft Technology',
      url: 'https://mukisoft.tech',
      bullets: [
        'MukiSoft Stock AI (stock.mukisoft.tech): Machine learning & technical analytics platform for DSE & CSE markets.',
        'MUKI AI (ai.mukisoft.tech): Lightweight AI utilities built for student and developer workflows.',
        'SkillProof (skillproof.top): Verified career passport platform connecting skills to evidence-backed project artifacts.',
      ],
    },
    {
      id: 'exp-bdapps',
      period: 'Published Apps',
      role: 'Mobile App Developer',
      organization: 'bdapps / MyBDApps',
      url: '',
      bullets: [
        'Published Quiz App BD (APP_139081) and Skill Proof on the national bdapps mobile ecosystem.',
      ],
    },
  ],
  skillGroups: [
    {
      id: 'sk-lang',
      category: 'Languages',
      skills: ['Python', 'TypeScript', 'JavaScript', 'C++20', 'PHP', 'x86 Assembly'],
    },
    {
      id: 'sk-fw',
      category: 'Frameworks & Data',
      skills: ['React', 'Next.js', 'Node.js', 'Express.js', 'SQLite'],
    },
    {
      id: 'sk-ml',
      category: 'ML & Tooling',
      skills: ['Google Colab', 'Kaggle', 'Git'],
    },
  ],
};

/**
 * Default verified site configuration for Mukitu Inside.
 * Serves as the live baseline before custom overrides are saved in Supabase `site_settings`.
 * Contains strictly verified biography/affiliation records — zero demo or mock posts.
 */
export const DEFAULT_SITE_SETTINGS: SiteSettingsBundle = {
  home: {
    heroEyebrow: 'Academic Portfolio & Research Publication',
    phdBadge: 'Fall 2028 U.S. CS Ph.D. Applicant',
    heroTitle: 'Mukitu Islam Nishat',
    heroAlternateName: 'মুকিতু ইসলাম নিশাত',
    heroBio:
      'B.Sc. in Computer Science & Engineering candidate at North Bengal International University (27th Batch, expected December 31, 2027) and Founder of MukiSoft Technology, researching applied machine learning, volatility-gated financial inference, and scalable AI systems.',
    profileShortAffiliation: "NBIU CSE '27 · Bangladesh",
    academicStatus:
      'B.Sc. CSE Candidate, North Bengal International University (Expected Dec 31, 2027)',
    nasaMilestoneTitle: 'NASA Space Apps 2026 Global Nominee',
    nasaMilestoneDetail:
      'Team Leader, ASTEROID AVENGERS (with Md Hazrat Ali, Md Forid Sheikh, Md. Tamim Iqbal & Nafisha Tabassum Supti)',
    founderBadgeTitle: 'MukiSoft Technology Founder',
    founderBadgeDetail: 'Founder & Software Developer · mukisoft.tech',
    ssrnUrl: 'https://ssrn.com/abstract=7405518',
    ssrnLabel: 'ssrn.com/abstract=7405518',
    researchInterests: [
      'Applied Machine Learning',
      'Financial AI',
      'AI Systems',
      'Space/Earth Data Analytics',
    ],
    quickActions: [
      { label: 'Download / Print CV', url: '#/cv', variant: 'primary' },
      {
        label: 'SSRN Archive',
        url: 'https://ssrn.com/abstract=7405518',
        variant: 'secondary',
      },
      { label: 'Get in Touch', url: '#/contact', variant: 'outline' },
    ],
    metrics: [
      {
        metric: 'SSRN #7405518',
        detail: 'Volatility-Gated Inference in Financial AI Preprint',
        url: 'https://ssrn.com/abstract=7405518',
        accent: 'teal',
      },
      {
        metric: 'NASA Space Apps 2026',
        detail: 'Global Nominee · Team Leader of ASTEROID AVENGERS',
        url: '#/about',
        accent: 'amber',
      },
      {
        metric: 'MukiSoft Technology',
        detail: 'Stock AI, MUKI AI & SkillProof Production Platforms',
        url: 'https://mukisoft.tech',
        accent: 'teal',
      },
      {
        metric: 'Fall 2028 U.S. Ph.D.',
        detail: 'Prospective CS / AI / Data-Driven Systems Applicant',
        url: '#/cv',
        accent: 'ink',
      },
    ],
  },

  cv: {
    renderMode: 'structured',
    latexSource: generateLatexFromStructuredCv(DEFAULT_CV_STRUCTURED),
    ...DEFAULT_CV_STRUCTURED,
  },

  about: {
    eyebrow: 'Author Monograph & Research Statement',
    heading: 'About Mukitu Islam Nishat',
    bengaliName: 'মুকিতু ইসলাম নিশাত',
    siteTag: 'mukituinside.dev',
    subtitle: 'মুকিতু ইসলাম নিশাত · mukituinside.dev',
    monogram: 'MN',
    avatarUrl: '',
    affiliationShort: "NBIU CSE '27",
    affiliationDetail:
      'North Bengal International University · 27th Batch (Expected Dec 31, 2027)',
    organizationName: 'MukiSoft Technology',
    organizationDetail: 'Founder & Software Developer (mukisoft.tech)',
    phdTargetTitle: 'Fall 2028 U.S. Ph.D. Applicant',
    phdTargetDetail: 'Computer Science, AI & Data-Driven Systems',
    location: 'Bangladesh',
    profileLinks: [
      { id: 'lnk-ssrn', label: 'SSRN', url: 'https://ssrn.com/abstract=7405518' },
      {
        id: 'lnk-scholar',
        label: 'Google Scholar',
        url: 'https://scholar.google.com/scholar?q=Mukitu+Islam+Nishat',
      },
      {
        id: 'lnk-github',
        label: 'GitHub',
        url: 'https://github.com/mukituislamnishat',
      },
      {
        id: 'lnk-mukisoft',
        label: 'MukiSoft Technology',
        url: 'https://mukisoft.tech',
      },
    ],
    narrativeHeading:
      'From Production AI Systems in Bangladesh to Doctoral Computer Science Research',
    narrativeParagraphs: [
      'My path into computer science research began with a pragmatic engineering question: why do machine learning models that look compelling in notebooks so often fail when deployed into noisy, bandwidth-limited, or high-friction real-world environments? As a B.Sc. in Computer Science & Engineering candidate at North Bengal International University (NBIU, 27th Batch, expected completion December 31, 2027), I have pursued both sides of that question—shipping live software systems through MukiSoft Technology while formalizing the underlying failure modes into reproducible academic research.',
      'Through MukiSoft Technology (mukisoft.tech), I designed and deployed three complementary web ecosystems: MukiSoft Stock AI (stock.mukisoft.tech) for quantitative analytics on the Dhaka and Chittagong Stock Exchanges; MUKI AI (ai.mukisoft.tech) for lightweight, structured AI utilities; and SkillProof (skillproof.top) for verified, artifact-backed career passports—alongside earlier mobile applications published via bdapps (Quiz App BD and Skill Proof).',
      'Observing firsthand how brokerage spreads and thin-volume whipsaws eroded naive forecasting models on frontier exchanges motivated my SSRN preprint, Mitigating Transaction-Cost Degradation in Financial AI via Volatility-Gated Inference (SSRN #7405518), as well as my systematic review of AI-augmented digital marketing systems.',
      'Looking ahead, I am preparing to apply for Ph.D. programs in Computer Science, Artificial Intelligence, and Data-Driven Systems in the United States for the Fall 2028 intake. I am eager to collaborate with research labs exploring selective inference, financial AI, scalable ML pipelines, and space/earth data analytics.',
    ],
    customSections: [],
    highlights: [
      {
        id: 'hl-nasa-2026',
        eyebrow: 'Global Milestone · NASA Space Apps Challenge 2026',
        heading: 'Team ASTEROID AVENGERS — Global Nominee',
        description:
          'Leading our five-member North Bengal International University team to Global Nominee recognition at NASA Space Apps Challenge 2026 was a defining collaborative milestone. Every component of our space and Earth data solution reflects the combined effort of the full team:',
        imageUrl: '',
        items: [
          'Mukitu Islam Nishat — Team Leader',
          'Md Hazrat Ali',
          'Md Forid Sheikh',
          'Md. Tamim Iqbal',
          'Nafisha Tabassum Supti',
        ],
        ctaLabel: 'Explore Projects Archive',
        ctaUrl: '/projects',
      },
    ],
    teamEyebrow: 'Global Milestone · NASA Space Apps Challenge 2026',
    teamHeading: 'Team ASTEROID AVENGERS — Global Nominee',
    teamDescription:
      'Leading our five-member North Bengal International University team to Global Nominee recognition at NASA Space Apps Challenge 2026 was a defining collaborative milestone. Every component of our space and Earth data solution reflects the combined effort of the full team:',
    teamMembers: [
      'Mukitu Islam Nishat — Team Leader',
      'Md Hazrat Ali',
      'Md Forid Sheikh',
      'Md. Tamim Iqbal',
      'Nafisha Tabassum Supti',
    ],
    platformsHeading: 'MukiSoft Technology Platforms',
    platformsSubtitle:
      'Production systems translating research insights into practical tools.',
    platforms: [
      {
        id: 'plat-mukisoft',
        name: 'MukiSoft HQ',
        domain: 'mukisoft.tech',
        summary: 'Independent software & applied AI research lab in Bangladesh.',
        url: 'https://mukisoft.tech',
      },
      {
        id: 'plat-stock-ai',
        name: 'MukiSoft Stock AI',
        domain: 'stock.mukisoft.tech',
        summary: 'ML & technical analytics architecture for DSE & CSE markets.',
        url: 'https://stock.mukisoft.tech',
      },
      {
        id: 'plat-muki-ai',
        name: 'MUKI AI',
        domain: 'ai.mukisoft.tech',
        summary: 'Lightweight, schema-constrained AI productivity utilities.',
        url: 'https://ai.mukisoft.tech',
      },
      {
        id: 'plat-skillproof',
        name: 'SkillProof',
        domain: 'skillproof.top',
        summary: 'Verified career passports anchored to concrete project artifacts.',
        url: 'https://skillproof.top',
      },
    ],
  },

  seo_person: {
    fullName: 'Mukitu Islam Nishat',
    alternateName: 'মুকিতু ইসলাম নিশাত',
    jobTitle: 'Computer Science Researcher & Founder at MukiSoft Technology',
    universityAffiliation: 'North Bengal International University (NBIU)',
    organizationAffiliation: 'MukiSoft Technology',
    officialUrl: 'https://mukituinside.dev',
    imageUrl: '',
    description:
      'Mukitu Islam Nishat is a B.Sc. in Computer Science & Engineering candidate at North Bengal International University (NBIU), Founder & Software Developer at MukiSoft Technology, NASA Space Apps Challenge 2026 Global Nominee (Team Leader, ASTEROID AVENGERS), and prospective Fall 2028 U.S. CS Ph.D. applicant researching Financial AI, Applied Machine Learning, and AI Systems.',
    sameAs: [
      { label: 'SSRN', url: 'https://ssrn.com/abstract=7405518' },
      {
        label: 'Google Scholar',
        url: 'https://scholar.google.com/scholar?q=Mukitu+Islam+Nishat',
      },
      { label: 'GitHub', url: 'https://github.com/mukituislamnishat' },
      { label: 'MukiSoft Technology', url: 'https://mukisoft.tech' },
      { label: 'ORCID', url: '' },
      { label: 'LinkedIn', url: '' },
      { label: 'X / Twitter', url: '' },
    ],
  },

  contact: {
    eyebrow: 'Academic & Editorial Correspondence',
    heading: 'Contact Mukitu Islam Nishat',
    description:
      'Welcoming correspondence regarding Fall 2028 U.S. Ph.D. admissions, faculty research supervision, preprint feedback, and MukiSoft Technology collaborations.',
    academicEmail: 'mukituislamnishat@gmail.com',
    academicKicker: 'Ph.D. & Academic Research Inquiries',
    academicTitle: 'Personal & Scholarly Correspondence',
    academicDescription:
      'Best for prospective Ph.D. advisors, research lab invitations, SSRN preprint questions, and co-authorship discussions.',
    editorialEmail: 'contact@mukisoft.tech',
    editorialKicker: 'Editorial & Organization Inquiries',
    editorialTitle: 'MukiSoft Technology & Systems',
    editorialDescription:
      'Best for Mukitu Inside editorial questions, MukiSoft Stock AI, MUKI AI, SkillProof, or technical engineering partnerships.',
    location: 'Bangladesh (BST, UTC+6)',
    responseNote:
      'Typically responds to Ph.D. faculty inquiries and research collaborations within 24–48 hours.',
    topics: [
      'Ph.D. Supervision / Lab Inquiry',
      'Research Collaboration',
      'Engineering / Project',
      'General',
    ],
  },

  global: {
    siteTitle: 'Mukitu Inside',
    tagline: 'Research & Systems by Mukitu Islam Nishat',
    domain: 'mukituinside.dev',
    headerCtaLabel: 'MukiSoft',
    headerCtaSubLabel: 'mukisoft.tech',
    headerCtaUrl: 'https://mukisoft.tech',
    footerBio:
      'B.Sc. in Computer Science & Engineering candidate at North Bengal International University (27th Batch) and Founder of MukiSoft Technology, researching applied machine learning, volatility-gated financial inference, and scalable AI systems.',
    footerSubline: 'North Bengal International University · MukiSoft Technology',
    copyrightText: '© 2026 Mukitu Islam Nishat · Mukitu Inside (mukituinside.dev).',
    privacyPolicy:
      'Mukitu Inside (mukituinside.dev) is an academic research publication and personal portfolio. Reading publications requires no account or tracking cookies. Theme preferences are stored locally in your browser. Inquiries submitted through the Contact form are stored securely solely to respond to academic, research, or engineering correspondence and are never shared with third parties.',
    termsOfUse:
      'Research preprints, summaries, tables, and technical notes published on Mukitu Inside may be cited for scholarly, educational, and non-commercial review using the accompanying BibTeX entries. Linked open-source repositories are governed by their respective licenses.',
    disclaimer:
      'All publications, empirical analyses, and system notes concerning Financial AI, Volatility-Gated Inference (SSRN #7405518), and equity market analytics (MukiSoft Stock AI) are strictly for academic research and educational purposes. Nothing on this website constitutes investment or financial advice. Views expressed are solely those of Mukitu Islam Nishat.',
  },
};

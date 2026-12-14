import { useEffect } from 'react';
import type {
  AppRoute,
  GlobalSettings,
  Post,
  PostCategory,
  SeoPersonSettings,
} from '../types/content';
import { isSafeHttpUrl, sanitizeImageUrl } from '../utils/url';

const SCRIPT_ID = 'mukitu-person-jsonld';
export const CANONICAL_ORIGIN = 'https://www.mukituinside.dev';
const DEFAULT_OG_IMAGE = `${CANONICAL_ORIGIN}/og-default.png`;

const CATEGORY_PATH_MAP: Record<PostCategory, string> = {
  Research: '/research',
  'AI & Systems': '/ai-systems',
  Projects: '/projects',
  Articles: '/articles',
};

const CATEGORY_SEO_DESCRIPTION: Record<PostCategory, string> = {
  Research:
    'Academic preprints, systematic reviews, and empirical studies by Mukitu Islam Nishat on Financial AI, volatility-gated inference, and machine learning.',
  'AI & Systems':
    'Applied AI models, machine learning architectures, quantitative pipelines, and intelligent software systems engineered by Mukitu Islam Nishat.',
  Projects:
    'Software engineering portfolio, NASA Space Apps Challenge 2026 Global Nominee builds, and computational prototypes by Mukitu Islam Nishat.',
  Articles:
    'Technical blog, practical AI engineering guides, and editorial research notes written by Mukitu Islam Nishat on Mukitu Inside.',
};

export function routeToCanonicalPath(route: AppRoute): string {
  switch (route.view) {
    case 'home':
      return '/';
    case 'cv':
      return '/cv';
    case 'about':
      return '/about';
    case 'contact':
      return '/contact';
    case 'admin':
      return '/admin';
    case 'category':
      return CATEGORY_PATH_MAP[route.category];
    case 'post':
      return `/post/${encodeURIComponent(route.slug)}`;
  }
}

function upsertMetaTag(
  attrName: 'name' | 'property',
  attrValue: string,
  content: string
) {
  let el = document.querySelector(
    `meta[${attrName}="${attrValue}"]`
  ) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href: string) {
  let link = document.querySelector(
    'link[rel="canonical"]'
  ) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function ensureBrandFavicons() {
  const specs: Array<{
    selector: string;
    rel: string;
    href: string;
    type?: string;
    sizes?: string;
  }> = [
    {
      selector: 'link[rel="icon"][type="image/svg+xml"]',
      rel: 'icon',
      type: 'image/svg+xml',
      href: '/favicon.svg?v=2',
    },
    {
      selector: 'link[rel="icon"][sizes="32x32"]',
      rel: 'icon',
      type: 'image/png',
      sizes: '32x32',
      href: '/favicon-32x32.png?v=2',
    },
    {
      selector: 'link[rel="apple-touch-icon"]',
      rel: 'apple-touch-icon',
      sizes: '180x180',
      href: '/apple-touch-icon.png?v=2',
    },
  ];

  for (const spec of specs) {
    let el = document.querySelector(spec.selector) as HTMLLinkElement | null;
    if (!el) {
      el = document.createElement('link');
      el.setAttribute('rel', spec.rel);
      if (spec.type) el.setAttribute('type', spec.type);
      if (spec.sizes) el.setAttribute('sizes', spec.sizes);
      document.head.appendChild(el);
    }
    if (el.getAttribute('href') !== spec.href) {
      el.setAttribute('href', spec.href);
    }
  }
}

export function buildPersonJsonLd(
  seo: SeoPersonSettings,
  globalSettings: GlobalSettings,
  activePost?: Post | null
): Record<string, unknown> {
  const officialUrl = isSafeHttpUrl(seo.officialUrl)
    ? seo.officialUrl.trim().replace(/\/$/, '')
    : CANONICAL_ORIGIN;

  const validSameAs = seo.sameAs
    .map((item) => item.url.trim())
    .filter((url) => isSafeHttpUrl(url));

  const personId = `${officialUrl}/#person`;
  const profilePageId = `${officialUrl}/#profilepage`;

  const affiliations: Record<string, unknown>[] = [];
  if (seo.universityAffiliation.trim()) {
    affiliations.push({
      '@type': 'CollegeOrUniversity',
      name: seo.universityAffiliation.trim(),
    });
  }
  if (seo.organizationAffiliation.trim()) {
    affiliations.push({
      '@type': 'Organization',
      name: seo.organizationAffiliation.trim(),
    });
  }

  const personEntity: Record<string, unknown> = {
    '@type': 'Person',
    '@id': personId,
    name: seo.fullName.trim() || 'Mukitu Islam Nishat',
    ...(seo.alternateName.trim()
      ? { alternateName: seo.alternateName.trim() }
      : {}),
    ...(seo.jobTitle.trim() ? { jobTitle: seo.jobTitle.trim() } : {}),
    url: officialUrl,
    ...(isSafeHttpUrl(seo.imageUrl) ? { image: seo.imageUrl.trim() } : {}),
    ...(seo.description.trim() ? { description: seo.description.trim() } : {}),
    ...(affiliations.length > 0 ? { affiliation: affiliations } : {}),
    ...(seo.organizationAffiliation.trim()
      ? {
          worksFor: {
            '@type': 'Organization',
            name: seo.organizationAffiliation.trim(),
          },
        }
      : {}),
    ...(seo.universityAffiliation.trim()
      ? {
          alumniOf: {
            '@type': 'CollegeOrUniversity',
            name: seo.universityAffiliation.trim(),
          },
        }
      : {}),
    ...(validSameAs.length > 0 ? { sameAs: validSameAs } : {}),
  };

  const profilePageEntity: Record<string, unknown> = {
    '@type': 'ProfilePage',
    '@id': profilePageId,
    url: officialUrl,
    name: `${globalSettings.siteTitle.trim() || 'Mukitu Inside'} — ${
      seo.fullName.trim() || 'Mukitu Islam Nishat'
    }`,
    description: seo.description.trim() || globalSettings.tagline.trim(),
    mainEntity: {
      '@id': personId,
    },
  };

  const websiteEntity: Record<string, unknown> = {
    '@type': 'WebSite',
    '@id': `${officialUrl}/#website`,
    url: officialUrl,
    name: globalSettings.siteTitle.trim() || 'Mukitu Inside',
    description: seo.description.trim() || globalSettings.tagline.trim(),
    publisher: {
      '@id': personId,
    },
  };

  const graph: Record<string, unknown>[] = [
    personEntity,
    websiteEntity,
    profilePageEntity,
  ];

  if (activePost) {
    const postUrl = `${CANONICAL_ORIGIN}/post/${encodeURIComponent(activePost.slug)}`;
    const safeCover = isSafeHttpUrl(activePost.cover_image_url)
      ? activePost.cover_image_url!.trim()
      : isSafeHttpUrl(seo.imageUrl)
      ? seo.imageUrl.trim()
      : undefined;

    graph.push({
      '@type':
        activePost.category === 'Research' ? 'ScholarlyArticle' : 'BlogPosting',
      '@id': `${postUrl}#article`,
      url: postUrl,
      headline: activePost.title,
      description:
        activePost.excerpt?.trim() ||
        activePost.subtitle?.trim() ||
        seo.description.trim(),
      datePublished: activePost.created_at,
      dateModified: activePost.updated_at,
      author: { '@id': personId },
      publisher: { '@id': personId },
      ...(safeCover ? { image: safeCover } : {}),
      articleSection: activePost.category,
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

interface PersonSchemaInjectorProps {
  seo: SeoPersonSettings;
  globalSettings: GlobalSettings;
  route: AppRoute;
  activePost?: Post | null;
}

export function PersonSchemaInjector({
  seo,
  globalSettings,
  route,
  activePost,
}: PersonSchemaInjectorProps) {
  useEffect(() => {
    const schema = buildPersonJsonLd(seo, globalSettings, activePost);
    const safeJson = JSON.stringify(schema, null, 2).replace(/</g, '\\u003c');

    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = SCRIPT_ID;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = safeJson;

    const siteTitle = globalSettings.siteTitle.trim() || 'Mukitu Inside';
    const personName = seo.fullName.trim() || 'Mukitu Islam Nishat';
    const defaultDesc =
      seo.description.trim() ||
      'Academic portfolio and research publication of Mukitu Islam Nishat — Applied Machine Learning, Financial AI, AI Systems, and Space/Earth Data Analytics.';

    let pageTitle = `${siteTitle} — Research & Systems by ${personName}`;
    let pageDescription = defaultDesc;
    let ogType = 'website';
    let pageImage = isSafeHttpUrl(seo.imageUrl) ? seo.imageUrl.trim() : '';

    if (route.view === 'post' && activePost) {
      pageTitle = `${activePost.title} · ${siteTitle}`;
      pageDescription =
        activePost.excerpt?.trim() ||
        activePost.subtitle?.trim() ||
        defaultDesc;
      ogType = 'article';
      const postCover = sanitizeImageUrl(activePost.cover_image_url);
      if (postCover && isSafeHttpUrl(postCover)) {
        pageImage = postCover;
      }
    } else if (route.view === 'category') {
      pageTitle = `${route.category} · ${siteTitle}`;
      pageDescription = CATEGORY_SEO_DESCRIPTION[route.category] || defaultDesc;
    } else if (route.view === 'cv') {
      pageTitle = `Academic CV — ${personName} · ${siteTitle}`;
      pageDescription = `LaTeX-typeset Academic Curriculum Vitae of ${personName} (B.Sc. CSE Candidate at NBIU, Founder of MukiSoft Technology, NASA Space Apps 2026 Global Nominee, Fall 2028 U.S. Ph.D. Applicant).`;
    } else if (route.view === 'about') {
      pageTitle = `About ${personName} · ${siteTitle}`;
      pageDescription = defaultDesc;
    } else if (route.view === 'contact') {
      pageTitle = `Contact ${personName} · ${siteTitle}`;
      pageDescription = `Academic, Fall 2028 U.S. Ph.D. supervision, research collaboration, and MukiSoft Technology inquiries for ${personName}.`;
    } else if (route.view === 'admin') {
      pageTitle = `Admin Console · ${siteTitle}`;
      pageDescription = `Protected Supervisor CMS for ${siteTitle}.`;
    }

    const canonicalPath = routeToCanonicalPath(route);
    const canonicalUrl = `${CANONICAL_ORIGIN}${canonicalPath}`;

    document.title = pageTitle;
    ensureBrandFavicons();
    upsertCanonicalLink(canonicalUrl);
    upsertMetaTag('name', 'description', pageDescription);
    upsertMetaTag(
      'name',
      'robots',
      route.view === 'admin' ? 'noindex, nofollow' : 'index, follow'
    );

    // OpenGraph tags
    upsertMetaTag('property', 'og:site_name', siteTitle);
    upsertMetaTag('property', 'og:type', ogType);
    upsertMetaTag('property', 'og:url', canonicalUrl);
    upsertMetaTag('property', 'og:title', pageTitle);
    upsertMetaTag('property', 'og:description', pageDescription);

    // Twitter / X Card tags
    upsertMetaTag('name', 'twitter:card', 'summary_large_image');
    upsertMetaTag('name', 'twitter:title', pageTitle);
    upsertMetaTag('name', 'twitter:description', pageDescription);

    const isPostWithCover =
      route.view === 'post' &&
      Boolean(activePost) &&
      Boolean(activePost?.cover_image_url && isSafeHttpUrl(activePost.cover_image_url));

    let resolvedOgImage = pageImage || DEFAULT_OG_IMAGE;
    let resolvedImageType = 'image/png';

    if (isPostWithCover && activePost) {
      const parsedMs = Date.parse(activePost.updated_at || activePost.created_at);
      const versionToken =
        Number.isFinite(parsedMs) && parsedMs > 0
          ? Math.floor(parsedMs / 1000).toString(36)
          : '1';
      resolvedOgImage = `${CANONICAL_ORIGIN}/api/og-image?slug=${encodeURIComponent(
        activePost.slug
      )}&v=${versionToken}`;
      resolvedImageType = 'image/jpeg';
    } else if (/\.jpe?g(\?|$)/i.test(resolvedOgImage)) {
      resolvedImageType = 'image/jpeg';
    } else if (/\.webp(\?|$)/i.test(resolvedOgImage)) {
      resolvedImageType = 'image/webp';
    }

    upsertMetaTag('property', 'og:image', resolvedOgImage);
    upsertMetaTag('property', 'og:image:secure_url', resolvedOgImage);
    upsertMetaTag('property', 'og:image:type', resolvedImageType);
    upsertMetaTag('property', 'og:image:width', '1200');
    upsertMetaTag('property', 'og:image:height', '630');
    upsertMetaTag('name', 'twitter:image', resolvedOgImage);
  }, [seo, globalSettings, route, activePost]);

  return null;
}

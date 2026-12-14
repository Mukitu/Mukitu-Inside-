import { useEffect } from 'react';
import type { GlobalSettings, SeoPersonSettings } from '../types/content';
import { isSafeHttpUrl } from '../utils/url';

const SCRIPT_ID = 'mukitu-person-jsonld';

export function buildPersonJsonLd(
  seo: SeoPersonSettings,
  globalSettings: GlobalSettings
): Record<string, unknown> {
  const officialUrl = isSafeHttpUrl(seo.officialUrl)
    ? seo.officialUrl.trim()
    : 'https://mukituinside.dev';

  const validSameAs = seo.sameAs
    .map((item) => item.url.trim())
    .filter((url) => isSafeHttpUrl(url));

  const personId = `${officialUrl.replace(/\/$/, '')}/#person`;
  const profilePageId = `${officialUrl.replace(/\/$/, '')}/#profilepage`;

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

  return {
    '@context': 'https://schema.org',
    '@graph': [personEntity, profilePageEntity],
  };
}

interface PersonSchemaInjectorProps {
  seo: SeoPersonSettings;
  globalSettings: GlobalSettings;
  activeView: string;
}

export function PersonSchemaInjector({
  seo,
  globalSettings,
  activeView,
}: PersonSchemaInjectorProps) {
  useEffect(() => {
    const schema = buildPersonJsonLd(seo, globalSettings);
    const safeJson = JSON.stringify(schema, null, 2).replace(/</g, '\\u003c');

    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = SCRIPT_ID;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = safeJson;

    // Keep document title & meta description synchronized with CMS settings
    const siteTitle = globalSettings.siteTitle.trim() || 'Mukitu Inside';
    const personName = seo.fullName.trim() || 'Mukitu Islam Nishat';
    const viewSuffix =
      activeView === 'cv'
        ? 'Academic CV'
        : activeView === 'about'
        ? 'About'
        : activeView === 'contact'
        ? 'Contact'
        : activeView === 'admin'
        ? 'Admin CMS'
        : personName;

    document.title =
      activeView === 'home'
        ? `${siteTitle} — ${personName}`
        : `${viewSuffix} · ${siteTitle}`;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && seo.description.trim()) {
      metaDesc.setAttribute('content', seo.description.trim());
    }
  }, [seo, globalSettings, activeView]);

  return null;
}

import { ArrowRight, ArrowUpRight, FileText, Mail } from 'lucide-react';
import type {
  AboutSettings,
  AppRoute,
  ContactSettings,
  SeoPersonSettings,
} from '../types/content';
import { isSafeHttpUrl, sanitizeHref, sanitizeImageUrl } from '../utils/url';
import { EditorialMedia } from './EditorialMedia';

interface AboutViewProps {
  aboutSettings: AboutSettings;
  seoPerson: SeoPersonSettings;
  contactSettings: ContactSettings;
  onNavigate: (route: AppRoute) => void;
}

export function AboutView({
  aboutSettings,
  seoPerson,
  contactSettings,
  onNavigate,
}: AboutViewProps) {
  const safeAvatar = sanitizeImageUrl(aboutSettings.avatarUrl);
  const safeSameAs = seoPerson.sameAs.filter((item) => isSafeHttpUrl(item.url));

  return (
    <div className="mx-auto max-w-[1140px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      {/* Header */}
      <header className="border-b border-[#E5E7EB] dark:border-[#262D38] pb-8">
        <p className="text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
          {aboutSettings.eyebrow}
        </p>
        <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-semibold leading-[1.12] text-[#111827] dark:text-[#F9FAFB]">
          {aboutSettings.heading}
        </h1>
        <p className="mt-2.5 font-serif text-lg italic text-[#6B7280] dark:text-[#9CA3AF]">
          {aboutSettings.subtitle}
        </p>
      </header>

      {/* Editorial Two-Column Academic Biography Layout */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left Column: High-Contrast Avatar/Monogram Card, Affiliation Details & Verified Links */}
        <aside className="min-w-0 lg:col-span-4 space-y-6 lg:sticky lg:top-28">
          <div className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] overflow-hidden">
            {/* Avatar or High-Contrast Monogram Block */}
            <div className="relative bg-[#111827] dark:bg-[#0B0F17] px-8 py-10 text-center border-b border-[#E5E7EB] dark:border-[#262D38]">
              {safeAvatar ? (
                <img
                  src={safeAvatar}
                  alt={seoPerson.fullName}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  className="mx-auto h-24 w-24 rounded-sm border border-white/15 object-cover"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="mx-auto flex h-24 w-24 items-center justify-center rounded-sm border border-white/15 bg-[#19212E] font-serif text-4xl font-semibold tracking-tight text-[#FAF9F6]"
                >
                  {aboutSettings.monogram || 'MN'}
                </div>
              )}
              <p className="mt-4 font-serif text-xl font-semibold text-[#FAF9F6]">
                {seoPerson.fullName}
              </p>
              {seoPerson.alternateName && (
                <p className="mt-1 text-xs text-[#9CA3AF]">
                  {seoPerson.alternateName}
                </p>
              )}
            </div>

            {/* Affiliation Details */}
            <div className="p-6">
              <dl className="divide-y divide-[#E5E7EB] dark:divide-[#262D38] text-xs">
                <div className="py-3 first:pt-0">
                  <dt className="font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                    Academic Affiliation
                  </dt>
                  <dd className="mt-1 font-semibold text-[#111827] dark:text-[#F3F4F6]">
                    {aboutSettings.affiliationShort}
                  </dd>
                  <dd className="mt-0.5 text-[#4B5563] dark:text-[#9CA3AF]">
                    {aboutSettings.affiliationDetail}
                  </dd>
                </div>

                <div className="py-3">
                  <dt className="font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                    Organization
                  </dt>
                  <dd className="mt-1 font-semibold text-[#111827] dark:text-[#F3F4F6]">
                    {aboutSettings.organizationName}
                  </dd>
                  <dd className="mt-0.5 text-[#4B5563] dark:text-[#9CA3AF]">
                    {aboutSettings.organizationDetail}
                  </dd>
                </div>

                <div className="py-3">
                  <dt className="font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                    Graduate Research Target
                  </dt>
                  <dd className="mt-1 font-medium text-[#0D9488] dark:text-[#2DD4BF]">
                    {aboutSettings.phdTargetTitle}
                  </dd>
                  <dd className="mt-0.5 text-[#4B5563] dark:text-[#9CA3AF]">
                    {aboutSettings.phdTargetDetail}
                  </dd>
                </div>

                <div className="py-3 last:pb-0">
                  <dt className="font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                    Location
                  </dt>
                  <dd className="mt-1 text-[#111827] dark:text-[#F3F4F6]">
                    {aboutSettings.location}
                  </dd>
                </div>
              </dl>

              {/* Verified Identity Links (`sameAs`) */}
              <div className="mt-5 border-t border-[#E5E7EB] dark:border-[#262D38] pt-5 space-y-2.5 text-xs font-medium">
                {safeSameAs.map((link) => (
                  <a
                    key={`${link.label}-${link.url}`}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between text-[#111827] dark:text-[#E5E7EB] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                ))}
                {contactSettings.academicEmail && (
                  <a
                    href={`mailto:${contactSettings.academicEmail}`}
                    className="flex items-center justify-between text-[#0D9488] dark:text-[#2DD4BF] hover:underline underline-offset-4 pt-1"
                  >
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 shrink-0" />
                      <span className="break-all">{contactSettings.academicEmail}</span>
                    </span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Right Column: Detailed Academic & Engineering Narrative */}
        <div className="min-w-0 lg:col-span-8 space-y-10">
          {/* Narrative Essay */}
          <section className="space-y-5 text-[16px] leading-[1.82] text-[#1F2937] dark:text-[#D1D5DB]">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
              {aboutSettings.narrativeHeading}
            </h2>

            {aboutSettings.narrativeParagraphs.map((paragraph, idx) => (
              <p
                key={idx}
                className={idx === 0 ? 'editorial-dropcap' : undefined}
              >
                {paragraph}
              </p>
            ))}

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate({ view: 'cv' })}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#111827] dark:bg-[#0D9488] px-5 py-2 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>View Full Academic CV</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ view: 'contact' })}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-5 py-2 text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#0D9488] dark:hover:border-[#2DD4BF] transition-colors"
              >
                <span>Ph.D. &amp; Research Inquiries</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </section>

          {/* NASA Space Apps 2026 & ASTEROID AVENGERS Full Team Credit */}
          <section className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
              <div className="md:col-span-5">
                <EditorialMedia
                  src="/src/assets/images/featured_asteroid_avengers_1797089117480.jpg"
                  alt="NASA Space Apps 2026 ASTEROID AVENGERS orbital analytics showcase"
                  category="Projects"
                  aspectClass="aspect-[4/3] md:aspect-auto md:h-full"
                  className="border-0 border-b md:border-b-0 md:border-r"
                />
              </div>

              <div className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#D97706] dark:text-[#F59E0B]">
                    {aboutSettings.teamEyebrow}
                  </p>
                  <h3 className="mt-1.5 font-serif text-xl sm:text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
                    {aboutSettings.teamHeading}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                    {aboutSettings.teamDescription}
                  </p>

                  {aboutSettings.teamMembers.length > 0 && (
                    <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs text-[#374151] dark:text-[#D1D5DB]">
                      {aboutSettings.teamMembers.map((member, idx) => (
                        <li
                          key={`${member}-${idx}`}
                          className={
                            idx === 0
                              ? 'font-semibold text-[#111827] dark:text-[#F9FAFB]'
                              : undefined
                          }
                        >
                          {member}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-[#E5E7EB] dark:border-[#262D38]">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({
                        view: 'category',
                        category: 'Projects',
                      })
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline underline-offset-4"
                  >
                    <span>Explore Projects Archive</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* MukiSoft Platforms Grid */}
          {aboutSettings.platforms.length > 0 && (
            <section className="border-t border-[#E5E7EB] dark:border-[#262D38] pt-8">
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
                MukiSoft Technology Platforms
              </h2>
              <p className="mt-1.5 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
                Production systems translating research insights into practical tools.
              </p>
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {aboutSettings.platforms.map((item) => {
                  const safeUrl = sanitizeHref(item.url) ?? '#';
                  return (
                    <a
                      key={`${item.name}-${item.domain}`}
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-5 hover:border-[#0D9488] dark:hover:border-[#2DD4BF] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif text-base font-semibold text-[#111827] dark:text-[#F9FAFB] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors">
                          {item.name}
                        </span>
                        <ArrowUpRight className="h-4 w-4 text-[#9CA3AF] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF]" />
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-[#0D9488] dark:text-[#2DD4BF]">
                        {item.domain}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                        {item.summary}
                      </p>
                    </a>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

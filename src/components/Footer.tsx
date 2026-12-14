import { ArrowUpRight, Lock } from 'lucide-react';
import type {
  AppRoute,
  ContactSettings,
  GlobalSettings,
  LegalModalType,
  SeoPersonSettings,
} from '../types/content';
import { isSafeHttpUrl } from '../utils/url';
import { BrandWordmark } from './BrandWordmark';

interface FooterProps {
  globalSettings: GlobalSettings;
  contactSettings: ContactSettings;
  seoPerson: SeoPersonSettings;
  isAdminLoggedIn: boolean;
  onNavigate: (route: AppRoute) => void;
  onOpenLegal: (type: LegalModalType) => void;
}

export function Footer({
  globalSettings,
  contactSettings,
  seoPerson,
  isAdminLoggedIn,
  onNavigate,
  onOpenLegal,
}: FooterProps) {
  const safeSameAs = seoPerson.sameAs.filter((item) => isSafeHttpUrl(item.url));

  return (
    <footer className="mt-16 border-t border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#0B0E12]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Column 1: Academic Bio */}
          <div className="md:col-span-5">
            <button
              type="button"
              onClick={() => onNavigate({ view: 'home' })}
              aria-label={`${globalSettings.siteTitle || 'Mukitu Inside'} — Home`}
              className="group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0D9488]"
            >
              <BrandWordmark
                siteTitle={globalSettings.siteTitle}
                size="footer"
                showSubtitle
              />
            </button>
            <p className="mt-4 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] max-w-md">
              {globalSettings.footerBio}
            </p>
            <p className="mt-3 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              {seoPerson.fullName}
              {seoPerson.alternateName ? ` (${seoPerson.alternateName})` : ''} ·{' '}
              {globalSettings.domain}
            </p>
          </div>

          {/* Column 2: Editorial Sections */}
          <div className="md:col-span-3">
            <h2 className="font-sans text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]">
              Sections
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
              {[
                {
                  label: 'Research',
                  route: { view: 'category', category: 'Research' } as AppRoute,
                },
                {
                  label: 'AI & Systems',
                  route: { view: 'category', category: 'AI & Systems' } as AppRoute,
                },
                {
                  label: 'Projects',
                  route: { view: 'category', category: 'Projects' } as AppRoute,
                },
                {
                  label: 'Articles',
                  route: { view: 'category', category: 'Articles' } as AppRoute,
                },
                { label: 'Academic CV', route: { view: 'cv' } as AppRoute },
                { label: 'About', route: { view: 'about' } as AppRoute },
              ].map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.route)}
                    className="hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Contact, Verified Links & Legal */}
          <div className="min-w-0 md:col-span-4">
            <h2 className="font-sans text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]">
              Correspondence &amp; Links
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
              {contactSettings.academicEmail && (
                <li>
                  <a
                    href={`mailto:${contactSettings.academicEmail}`}
                    className="font-mono text-xs hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors break-all"
                  >
                    {contactSettings.academicEmail}
                  </a>
                </li>
              )}
              {contactSettings.editorialEmail && (
                <li>
                  <a
                    href={`mailto:${contactSettings.editorialEmail}`}
                    className="font-mono text-xs hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors break-all"
                  >
                    {contactSettings.editorialEmail}
                  </a>
                </li>
              )}
              {safeSameAs.length > 0 && (
                <li className="pt-1 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium">
                  {safeSameAs.slice(0, 5).map((item) => (
                    <a
                      key={`${item.label}-${item.url}`}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:text-[#0D9488] dark:hover:text-[#2DD4BF]"
                    >
                      {item.label} <ArrowUpRight className="h-3 w-3" />
                    </a>
                  ))}
                </li>
              )}
            </ul>

            <div className="mt-6 border-t border-[#E5E7EB] dark:border-[#262D38] pt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              <button
                type="button"
                onClick={() => onOpenLegal('privacy')}
                className="hover:text-[#111827] dark:hover:text-[#F3F4F6] underline-offset-4 hover:underline"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('terms')}
                className="hover:text-[#111827] dark:hover:text-[#F3F4F6] underline-offset-4 hover:underline"
              >
                Terms of Use
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('disclaimer')}
                className="hover:text-[#111827] dark:hover:text-[#F3F4F6] underline-offset-4 hover:underline"
              >
                Academic Disclaimer
              </button>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
          <p>{globalSettings.copyrightText}</p>
          <div className="flex flex-wrap items-center gap-4">
            <span>{globalSettings.footerSubline}</span>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'admin' })}
              className="inline-flex items-center gap-1 text-[#9CA3AF] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors"
              aria-label="Open Admin CMS"
            >
              <Lock className="h-3 w-3" />
              <span>{isAdminLoggedIn ? 'Admin CMS' : 'Admin'}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

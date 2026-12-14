import { useEffect } from 'react';
import {
  ArrowUpRight,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import type { AppRoute, GlobalSettings, PostCategory } from '../types/content';
import { sanitizeHref } from '../utils/url';

interface HeaderProps {
  route: AppRoute;
  globalSettings: GlobalSettings;
  isAdminLoggedIn: boolean;
  onNavigate: (route: AppRoute) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}

interface NavItem {
  label: string;
  route: AppRoute;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Home', route: { view: 'home' } },
  { label: 'Research', route: { view: 'category', category: 'Research' } },
  { label: 'AI & Systems', route: { view: 'category', category: 'AI & Systems' } },
  { label: 'Projects', route: { view: 'category', category: 'Projects' } },
  { label: 'Articles', route: { view: 'category', category: 'Articles' } },
  { label: 'CV', route: { view: 'cv' } },
  { label: 'About', route: { view: 'about' } },
  { label: 'Contact', route: { view: 'contact' } },
];

function isNavActive(current: AppRoute, target: AppRoute): boolean {
  if (current.view !== target.view) return false;
  if (current.view === 'category' && target.view === 'category') {
    return current.category === target.category;
  }
  return true;
}

export function Header({
  route,
  globalSettings,
  isAdminLoggedIn,
  onNavigate,
  isDark,
  onToggleTheme,
  onOpenSearch,
  mobileMenuOpen,
  setMobileMenuOpen,
}: HeaderProps) {
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [mobileMenuOpen, setMobileMenuOpen]);

  const handleNavClick = (target: AppRoute) => {
    onNavigate(target);
    setMobileMenuOpen(false);
  };

  const safeCtaUrl = sanitizeHref(globalSettings.headerCtaUrl) ?? 'https://mukisoft.tech';

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6]/95 dark:bg-[#0D1014]/95 backdrop-blur-md transition-colors duration-200">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
          {/* Masthead Top Row */}
          <div className="flex h-14 sm:h-16 items-center justify-between gap-4">
            {/* Left: Mobile Menu Button + Serif Wordmark */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-md text-[#111827] dark:text-[#F3F4F6] hover:bg-[#111827]/5 dark:hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
              >
                <Menu className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => handleNavClick({ view: 'home' })}
                className="text-left font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#111827] dark:text-[#F9FAFB] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0D9488]"
              >
                {globalSettings.siteTitle || 'Mukitu Inside'}
              </button>
            </div>

            {/* Right: Instant Search, Theme Toggle, Optional Admin Indicator, Header CTA */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {isAdminLoggedIn && (
                <button
                  type="button"
                  onClick={() => handleNavClick({ view: 'admin' })}
                  className={`hidden sm:inline-flex h-10 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    route.view === 'admin'
                      ? 'border-[#0D9488] bg-[#0D9488]/10 text-[#0D9488] dark:text-[#2DD4BF]'
                      : 'border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] text-[#374151] dark:text-[#D1D5DB] hover:border-[#0D9488]'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                  <span>Admin CMS</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenSearch}
                aria-label="Search publications and notes"
                className="inline-flex h-10 items-center gap-2 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-2.5 sm:px-3 text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:border-[#0D9488] dark:hover:border-[#2DD4BF] hover:text-[#111827] dark:hover:text-[#F3F4F6] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
              >
                <Search className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                <span className="hidden sm:inline">Search</span>
                <kbd className="hidden lg:inline-block rounded bg-[#FAF9F6] dark:bg-[#0D1014] px-1.5 py-0.5 font-mono text-[10px] text-[#6B7280] dark:text-[#9CA3AF] border border-[#E5E7EB] dark:border-[#262D38]">
                  ⌘K
                </kbd>
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] text-[#374151] dark:text-[#D1D5DB] hover:border-[#0D9488] dark:hover:border-[#2DD4BF] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <a
                href={safeCtaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#111827] dark:bg-[#0D9488] px-4 text-xs font-medium text-[#FFFFFF] hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
              >
                <span>{globalSettings.headerCtaLabel || 'MukiSoft'}</span>
                {globalSettings.headerCtaSubLabel && (
                  <span className="hidden sm:inline text-white/70">
                    · {globalSettings.headerCtaSubLabel}
                  </span>
                )}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* Clean Single-Row Editorial Navigation Bar (Desktop / Tablet) */}
          <nav
            aria-label="Primary Editorial Sections"
            className="hidden md:flex items-center justify-between border-t border-[#E5E7EB] dark:border-[#262D38] py-2.5"
          >
            <div className="flex items-center gap-7 overflow-x-auto">
              {NAV_ITEMS.map((item) => {
                const active = isNavActive(route, item.route);
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleNavClick(item.route)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative py-1 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0D9488] ${
                      active
                        ? 'text-[#0D9488] dark:text-[#2DD4BF]'
                        : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 -bottom-[11px] h-[2px] bg-[#0D9488] dark:bg-[#2DD4BF]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <span className="hidden lg:inline text-xs text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap shrink-0">
              {globalSettings.domain || 'mukituinside.dev'}
            </span>
          </nav>
        </div>
      </header>

      {/* Responsive Mobile Slide-Out Drawer Menu */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-[#111827]/50 backdrop-blur-xs transition-opacity"
          />

          <div className="fixed inset-y-0 left-0 flex w-[84%] max-w-[320px] flex-col border-r border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] shadow-2xl">
            <div className="flex h-14 items-center justify-between border-b border-[#E5E7EB] dark:border-[#262D38] px-5">
              <span className="font-serif text-lg font-bold text-[#111827] dark:text-[#F9FAFB]">
                {globalSettings.siteTitle || 'Mukitu Inside'}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[#4B5563] dark:text-[#9CA3AF] hover:bg-[#111827]/5 dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-6">
              <nav className="flex flex-col divide-y divide-[#E5E7EB] dark:divide-[#262D38]">
                {NAV_ITEMS.map((item) => {
                  const active = isNavActive(route, item.route);
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => handleNavClick(item.route)}
                      className={`flex min-h-[46px] items-center justify-between text-left text-base font-medium transition-colors ${
                        active
                          ? 'text-[#0D9488] dark:text-[#2DD4BF]'
                          : 'text-[#111827] dark:text-[#E5E7EB]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {active && (
                        <span className="font-mono text-xs text-[#0D9488] dark:text-[#2DD4BF]">
                          Active
                        </span>
                      )}
                    </button>
                  );
                })}
                {isAdminLoggedIn && (
                  <button
                    type="button"
                    onClick={() => handleNavClick({ view: 'admin' })}
                    className="flex min-h-[46px] items-center justify-between text-left text-base font-medium text-[#0D9488] dark:text-[#2DD4BF]"
                  >
                    <span>Admin CMS</span>
                    <ShieldCheck className="h-4 w-4" />
                  </button>
                )}
              </nav>

              <div className="mt-8 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6 space-y-3">
                <p className="text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                  {globalSettings.tagline}
                </p>
                <a
                  href={safeCtaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#111827] dark:bg-[#0D9488] px-4 text-sm font-medium text-white"
                >
                  <span>Visit {globalSettings.headerCtaLabel || 'MukiSoft'}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export const CATEGORY_LABELS: PostCategory[] = [
  'Research',
  'AI & Systems',
  'Projects',
  'Articles',
];

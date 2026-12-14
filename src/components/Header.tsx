import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import type {
  AppRoute,
  GlobalSettings,
  Post,
  PostCategory,
} from '../types/content';
import { sanitizeHref } from '../utils/url';
import { BrandWordmark } from './BrandWordmark';

interface HeaderProps {
  route: AppRoute;
  globalSettings: GlobalSettings;
  posts: Post[];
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
  posts,
  isAdminLoggedIn,
  onNavigate,
  isDark,
  onToggleTheme,
  onOpenSearch,
  mobileMenuOpen,
  setMobileMenuOpen,
}: HeaderProps) {
  const [drawerQuery, setDrawerQuery] = useState('');

  useEffect(() => {
    if (!mobileMenuOpen) {
      setDrawerQuery('');
      return;
    }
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

  const drawerSearchMatches = useMemo(() => {
    const q = drawerQuery.trim().toLowerCase();
    if (!q) return [];
    return posts
      .filter((p) => {
        const hay = `${p.title} ${p.subtitle ?? ''} ${p.excerpt ?? ''} ${p.category}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 5);
  }, [posts, drawerQuery]);

  const handleNavClick = (target: AppRoute) => {
    onNavigate(target);
    setMobileMenuOpen(false);
  };

  const safeCtaUrl =
    sanitizeHref(globalSettings.headerCtaUrl) ?? 'https://mukisoft.tech';

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6]/95 dark:bg-[#0D1014]/95 backdrop-blur-md transition-colors duration-200">
        <div className="mx-auto max-w-[1240px] px-3 sm:px-6 lg:px-8">
          {/* Masthead Top Row */}
          <div className="flex h-14 sm:h-[68px] items-center justify-between gap-2 sm:gap-3 min-w-0">
            {/* Left: Mobile & Tablet Drawer Trigger (< 1024px) + Editorial Masthead Wordmark */}
            <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
                className="inline-flex lg:hidden h-9 w-9 sm:h-11 sm:w-11 -ml-1 items-center justify-center rounded-md text-[#111827] dark:text-[#F3F4F6] hover:bg-[#111827]/5 dark:hover:bg-white/10 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
              >
                <Menu className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => handleNavClick({ view: 'home' })}
                aria-label={`${globalSettings.siteTitle || 'Mukitu Inside'} — Home`}
                className="group whitespace-nowrap shrink-0 py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0D9488]"
              >
                <BrandWordmark
                  siteTitle={globalSettings.siteTitle}
                  size="navbar"
                  showSubtitle
                />
              </button>
            </div>

            {/* Right: Instant Search, Theme Toggle, Optional Admin Indicator, Header CTA */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {isAdminLoggedIn && (
                <button
                  type="button"
                  onClick={() => handleNavClick({ view: 'admin' })}
                  className={`hidden md:inline-flex h-10 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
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
                aria-label="Search publications and articles"
                className="inline-flex h-9 w-9 sm:h-10 sm:w-auto sm:min-w-[40px] items-center justify-center gap-2 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-0 sm:px-3 text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:border-[#0D9488] dark:hover:border-[#2DD4BF] hover:text-[#111827] dark:hover:text-[#F3F4F6] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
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
                className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] text-[#374151] dark:text-[#D1D5DB] hover:border-[#0D9488] dark:hover:border-[#2DD4BF] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <a
                href={safeCtaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 sm:h-10 items-center gap-1 sm:gap-1.5 rounded-full bg-[#111827] dark:bg-[#0D9488] px-2.5 sm:px-4 text-[11px] sm:text-xs font-medium text-[#FFFFFF] hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
              >
                <span>{globalSettings.headerCtaLabel || 'MukiSoft'}</span>
                {globalSettings.headerCtaSubLabel && (
                  <span className="hidden md:inline text-white/70">
                    · {globalSettings.headerCtaSubLabel}
                  </span>
                )}
                <ArrowUpRight className="hidden min-[380px]:inline h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* Desktop 8-Tab Editorial Navigation Bar (>= 1024px) */}
          <nav
            aria-label="Primary Editorial Sections"
            className="hidden lg:flex items-center justify-between border-t border-[#E5E7EB] dark:border-[#262D38] py-2.5"
          >
            <div className="flex items-center gap-7 overflow-x-auto no-scrollbar">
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

            <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap shrink-0">
              {globalSettings.domain || 'mukituinside.dev'}
            </span>
          </nav>
        </div>
      </header>

      {/* Silky GPU-Accelerated Mobile & Tablet Slide-Out Navigation Drawer (< 1024px) */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          mobileMenuOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
        role="dialog"
        aria-modal="true"
        aria-hidden={!mobileMenuOpen}
        aria-label="Mobile and Tablet Navigation"
      >
        {/* Backdrop Blur */}
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-[#111827]/55 backdrop-blur-sm"
        />

        {/* Slide-Out Panel (GPU-accelerated translate3d, 100dvh + safe-area) */}
        <div
          className={`fixed inset-y-0 left-0 flex h-dvh w-[86%] max-w-[360px] flex-col border-r border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] shadow-2xl will-change-transform transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Drawer Header */}
          <div className="flex min-h-[64px] shrink-0 items-center justify-between border-b border-[#E5E7EB] dark:border-[#262D38] px-5 py-3">
            <BrandWordmark
              siteTitle={globalSettings.siteTitle}
              size="drawer"
              showSubtitle
            />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex h-11 w-11 -mr-2 items-center justify-center rounded-md text-[#4B5563] dark:text-[#9CA3AF] hover:bg-[#111827]/5 dark:hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Instant Search Bar inside Drawer */}
          <div className="shrink-0 border-b border-[#E5E7EB] dark:border-[#262D38] px-4 py-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0D9488] dark:text-[#2DD4BF]" />
              <input
                type="search"
                value={drawerQuery}
                onChange={(e) => setDrawerQuery(e.target.value)}
                placeholder="Search papers, systems, articles..."
                aria-label="Quick search archive"
                className="h-11 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] pl-9 pr-8 text-sm text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#9CA3AF] focus:border-[#0D9488] focus:outline-none"
              />
              {drawerQuery && (
                <button
                  type="button"
                  onClick={() => setDrawerQuery('')}
                  aria-label="Clear drawer search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center text-[#6B7280]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {drawerQuery.trim() && (
              <div className="mt-2.5 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] divide-y divide-[#E5E7EB] dark:divide-[#262D38] overflow-hidden">
                {drawerSearchMatches.length === 0 ? (
                  <p className="px-3.5 py-3 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    No entries match “{drawerQuery.trim()}”.
                  </p>
                ) : (
                  drawerSearchMatches.map((post) => (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() =>
                        handleNavClick({ view: 'post', slug: post.slug })
                      }
                      className="flex min-h-[48px] w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[#FAF9F6] dark:hover:bg-white/[0.04]"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-[#0D9488] dark:text-[#2DD4BF]">
                          {post.category}
                        </p>
                        <p className="truncate font-serif text-sm font-semibold text-[#111827] dark:text-[#F9FAFB]">
                          {post.title}
                        </p>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]" />
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* 8 Touch-Friendly 48px Navigation Links */}
          <div className="flex-1 overflow-y-auto px-5 py-3">
            <nav className="flex flex-col divide-y divide-[#E5E7EB] dark:divide-[#262D38]">
              {NAV_ITEMS.map((item) => {
                const active = isNavActive(route, item.route);
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleNavClick(item.route)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-[48px] items-center justify-between text-left text-[15px] font-medium transition-colors ${
                      active
                        ? 'text-[#0D9488] dark:text-[#2DD4BF]'
                        : 'text-[#111827] dark:text-[#E5E7EB]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && (
                      <span className="font-mono text-[11px] text-[#0D9488] dark:text-[#2DD4BF]">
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
                  className="flex min-h-[48px] items-center justify-between text-left text-[15px] font-medium text-[#0D9488] dark:text-[#2DD4BF]"
                >
                  <span>Admin CMS</span>
                  <ShieldCheck className="h-4 w-4" />
                </button>
              )}
            </nav>
          </div>

          {/* Drawer Footer: Theme Toggle + MukiSoft CTA + Safe-Area Padding */}
          <div className="shrink-0 border-t border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-5 pt-3.5 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-3">
            <button
              type="button"
              onClick={onToggleTheme}
              className="flex min-h-[48px] w-full items-center justify-between rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3.5 text-sm font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#0D9488] transition-colors"
            >
              <span className="inline-flex items-center gap-2.5">
                {isDark ? (
                  <Sun className="h-4 w-4 text-[#F59E0B]" />
                ) : (
                  <Moon className="h-4 w-4 text-[#0D9488]" />
                )}
                <span>{isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
              </span>
              <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                {isDark ? 'Dark' : 'Light'}
              </span>
            </button>

            <a
              href={safeCtaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#111827] dark:bg-[#0D9488] px-4 text-sm font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors"
            >
              <span>Visit {globalSettings.headerCtaLabel || 'MukiSoft'}</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

export const CATEGORY_LABELS: PostCategory[] = [
  'Research',
  'AI & Systems',
  'Projects',
  'Articles',
];

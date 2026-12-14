import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { DEFAULT_SITE_SETTINGS, OWNER_ADMIN_EMAIL } from './data/defaultSettings';
import { AUTHOR_PROFILE } from './data/profile';
import { isSupabaseConfigured } from './lib/supabase';
import { authService, isOwnerAdmin } from './services/authService';
import { postsService, type PostsRealtimeEvent } from './services/postsService';
import { settingsService } from './services/settingsService';
import type {
  AppRoute,
  LegalModalType,
  Post,
  PostCategory,
  SettingSectionKey,
  SiteSettingsBundle,
} from './types/content';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { CategoryView } from './components/CategoryView';
import { ArticleDetailView } from './components/ArticleDetailView';
import { CvView } from './components/CvView';
import { AboutView } from './components/AboutView';
import { ContactView } from './components/ContactView';
import { Footer } from './components/Footer';
import { SearchModal } from './components/SearchModal';
import { LegalModal } from './components/LegalModal';
import { PersonSchemaInjector } from './components/PersonSchemaInjector';
import { AdminLoginView } from './components/admin/AdminLoginView';
import { AdminDashboard } from './components/admin/AdminDashboard';

const VALID_CATEGORIES: PostCategory[] = [
  'Research',
  'AI & Systems',
  'Projects',
  'Articles',
];

function parseInitialRoute(): AppRoute {
  const pathname = window.location.pathname.replace(/\/+$/, '');
  const rawHash = window.location.hash.replace(/^#\/?/, '');

  if (pathname === '/admin' || rawHash === 'admin') {
    return { view: 'admin' };
  }

  if (!rawHash || rawHash === 'home') return { view: 'home' };
  if (rawHash === 'cv') return { view: 'cv' };
  if (rawHash === 'about') return { view: 'about' };
  if (rawHash === 'contact') return { view: 'contact' };

  if (rawHash.startsWith('post/')) {
    const slug = decodeURIComponent(rawHash.slice('post/'.length));
    if (slug) return { view: 'post', slug };
  }

  if (rawHash.startsWith('category/')) {
    const rawCat = decodeURIComponent(rawHash.slice('category/'.length));
    const cat = (rawCat === 'Notes' ? 'Articles' : rawCat) as PostCategory;
    if (VALID_CATEGORIES.includes(cat)) {
      return { view: 'category', category: cat };
    }
  }

  return { view: 'home' };
}

function routeToHash(route: AppRoute): string {
  switch (route.view) {
    case 'home':
      return '#/';
    case 'cv':
      return '#/cv';
    case 'about':
      return '#/about';
    case 'contact':
      return '#/contact';
    case 'admin':
      return '#/admin';
    case 'category':
      return `#/category/${encodeURIComponent(route.category)}`;
    case 'post':
      return `#/post/${encodeURIComponent(route.slug)}`;
  }
}

function sortByNewest(items: Post[]): Post[] {
  return [...items].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseInitialRoute());
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : false
  );
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [siteSettings, setSiteSettings] = useState<SiteSettingsBundle>(
    DEFAULT_SITE_SETTINGS
  );
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(!isSupabaseConfigured);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [legalModal, setLegalModal] = useState<LegalModalType>(null);

  const isAdminLoggedIn = useMemo(
    () => isOwnerAdmin(session?.user),
    [session]
  );

  // Supabase Auth session bootstrap + live listener
  useEffect(() => {
    let mounted = true;
    authService.getSession().then((initialSession) => {
      if (!mounted) return;
      setSession(initialSession);
      setAuthReady(true);
    });

    const unsubAuth = authService.onAuthStateChange((nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setAuthReady(true);
    });

    return () => {
      mounted = false;
      unsubAuth();
    };
  }, []);

  // Load live site_settings + subscribe to Supabase Realtime changes
  useEffect(() => {
    let mounted = true;
    settingsService.fetchAllSettings().then((res) => {
      if (mounted) {
        setSiteSettings(res.settings);
      }
    });

    const unsubSettings = settingsService.subscribeToSettings((key, value) => {
      setSiteSettings((prev) => ({
        ...prev,
        [key]: value,
      }));
    });

    return () => {
      mounted = false;
      unsubSettings();
    };
  }, []);

  const updateSettingLocal = useCallback(
    <K extends SettingSectionKey>(key: K, value: SiteSettingsBundle[K]) => {
      setSiteSettings((prev) => ({
        ...prev,
        [key]: value,
      }));
    },
    []
  );

  const loadPosts = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    const result = await postsService.fetchPosts();
    setPosts(sortByNewest(result.posts));
    setLoadError(result.error);
    setIsLoading(false);
  }, []);

  // Initial posts fetch + Supabase Realtime postgres_changes subscription
  useEffect(() => {
    loadPosts();

    const unsubscribe = postsService.subscribeToPosts(
      (event: PostsRealtimeEvent) => {
        setPosts((prev) => {
          if (event.eventType === 'INSERT' && event.newRecord) {
            if (!event.newRecord.published) return prev;
            const exists = prev.some((p) => p.id === event.newRecord!.id);
            const next = exists
              ? prev.map((p) =>
                  p.id === event.newRecord!.id ? event.newRecord! : p
                )
              : [event.newRecord, ...prev];
            return sortByNewest(next);
          }

          if (event.eventType === 'UPDATE' && event.newRecord) {
            if (!event.newRecord.published) {
              return prev.filter((p) => p.id !== event.newRecord!.id);
            }
            const exists = prev.some((p) => p.id === event.newRecord!.id);
            const next = exists
              ? prev.map((p) =>
                  p.id === event.newRecord!.id ? event.newRecord! : p
                )
              : [event.newRecord, ...prev];
            return sortByNewest(next);
          }

          if (event.eventType === 'DELETE' && event.oldRecord?.id) {
            return prev.filter((p) => p.id !== event.oldRecord!.id);
          }

          return prev;
        });
      }
    );

    return () => {
      unsubscribe();
    };
  }, [loadPosts]);

  // Listen for browser back/forward hash navigation
  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseInitialRoute());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Keyboard shortcut Cmd+K / Ctrl+K for instant search modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('mukitu-inside-theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('mukitu-inside-theme', 'light');
      }
      return next;
    });
  }, []);

  const navigate = useCallback((nextRoute: AppRoute) => {
    const nextHash = routeToHash(nextRoute);
    if (
      window.location.pathname.replace(/\/+$/, '') === '/admin' &&
      nextRoute.view !== 'admin'
    ) {
      window.history.replaceState(null, '', `/${nextHash}`);
    } else if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSignOut = useCallback(async () => {
    await authService.signOut();
    setSession(null);
    navigate({ view: 'home' });
  }, [navigate]);

  // Derive currently viewed post & related entries live from realtime posts state
  const activePost = useMemo(() => {
    if (route.view !== 'post') return null;
    return posts.find((p) => p.slug === route.slug) ?? null;
  }, [route, posts]);

  const relatedPosts = useMemo(() => {
    if (!activePost) return [];
    return posts
      .filter((p) => p.id !== activePost.id)
      .sort((a, b) => {
        const aMatch = a.category === activePost.category ? 1 : 0;
        const bMatch = b.category === activePost.category ? 1 : 0;
        return bMatch - aMatch;
      })
      .slice(0, 3);
  }, [activePost, posts]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#111827] dark:bg-[#0D1014] dark:text-[#F3F4F6] transition-colors duration-200">
      {/* Live Schema.org Person + ProfilePage JSON-LD & Dynamic Document Title */}
      <PersonSchemaInjector
        seo={siteSettings.seo_person}
        globalSettings={siteSettings.global}
        activeView={route.view}
      />

      <Header
        route={route}
        globalSettings={siteSettings.global}
        isAdminLoggedIn={isAdminLoggedIn}
        onNavigate={navigate}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onOpenSearch={() => setSearchOpen(true)}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
      />

      <main className="flex-1">
        {route.view === 'home' && (
          <HomeView
            homeSettings={siteSettings.home}
            aboutSettings={siteSettings.about}
            contactSettings={siteSettings.contact}
            seoPerson={siteSettings.seo_person}
            posts={posts}
            isLoading={isLoading}
            isConfigured={isSupabaseConfigured}
            loadError={loadError}
            isAdminLoggedIn={isAdminLoggedIn}
            onRetry={loadPosts}
            onNavigate={navigate}
          />
        )}

        {route.view === 'category' && (
          <CategoryView
            category={route.category}
            posts={posts}
            isLoading={isLoading}
            isAdminLoggedIn={isAdminLoggedIn}
            onNavigate={navigate}
          />
        )}

        {route.view === 'post' &&
          (isLoading ? (
            <div className="mx-auto max-w-[780px] px-4 py-16 animate-pulse space-y-4">
              <div className="h-4 w-36 rounded bg-[#E5E7EB] dark:bg-[#262D38]" />
              <div className="h-9 w-3/4 rounded bg-[#E5E7EB] dark:bg-[#262D38]" />
              <div className="h-4 w-full rounded bg-[#F1EFE9] dark:bg-[#1D2430]" />
              <div className="h-4 w-5/6 rounded bg-[#F1EFE9] dark:bg-[#1D2430]" />
            </div>
          ) : activePost ? (
            <ArticleDetailView
              post={activePost}
              allPosts={posts}
              relatedPosts={relatedPosts}
              profile={AUTHOR_PROFILE}
              onNavigate={navigate}
            />
          ) : (
            <div className="mx-auto max-w-[780px] px-4 py-20 text-center">
              <h1 className="font-serif text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
                Publication Entry Not Found
              </h1>
              <p className="mt-2 text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                This article may have been unpublished, removed, or has not been published yet.
              </p>
              <button
                type="button"
                onClick={() => navigate({ view: 'home' })}
                className="mt-5 inline-flex min-h-[40px] items-center rounded-full bg-[#111827] dark:bg-[#0D9488] px-5 py-2 text-xs font-medium text-white hover:bg-[#0D9488] transition-colors"
              >
                Return to Home
              </button>
            </div>
          ))}

        {route.view === 'cv' && (
          <CvView
            cvSettings={siteSettings.cv}
            posts={posts}
            onNavigate={navigate}
          />
        )}

        {route.view === 'about' && (
          <AboutView
            aboutSettings={siteSettings.about}
            seoPerson={siteSettings.seo_person}
            contactSettings={siteSettings.contact}
            onNavigate={navigate}
          />
        )}

        {route.view === 'contact' && (
          <ContactView
            contactSettings={siteSettings.contact}
            seoPerson={siteSettings.seo_person}
          />
        )}

        {route.view === 'admin' &&
          (!authReady ? (
            <div className="mx-auto max-w-[480px] px-4 py-24 text-center text-xs text-[#6B7280]">
              Checking administrator session…
            </div>
          ) : isAdminLoggedIn ? (
            <AdminDashboard
              ownerEmail={session?.user?.email ?? OWNER_ADMIN_EMAIL}
              settings={siteSettings}
              onUpdateSettingLocal={updateSettingLocal}
              onPostsMutated={loadPosts}
              onNavigate={navigate}
              onSignOut={handleSignOut}
            />
          ) : (
            <AdminLoginView
              onNavigate={navigate}
              onAuthenticated={async () => {
                const nextSession = await authService.getSession();
                setSession(nextSession);
              }}
            />
          ))}
      </main>

      <Footer
        globalSettings={siteSettings.global}
        contactSettings={siteSettings.contact}
        seoPerson={siteSettings.seo_person}
        isAdminLoggedIn={isAdminLoggedIn}
        onNavigate={navigate}
        onOpenLegal={setLegalModal}
      />

      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        posts={posts}
        onNavigate={navigate}
      />

      <LegalModal
        type={legalModal}
        globalSettings={siteSettings.global}
        onClose={() => setLegalModal(null)}
      />
    </div>
  );
}

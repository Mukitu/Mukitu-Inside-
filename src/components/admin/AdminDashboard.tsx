import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  FileText,
  Globe,
  GraduationCap,
  Home,
  Inbox,
  LogOut,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { contactService } from '../../services/contactService';
import type { AppRoute, SettingSectionKey, SiteSettingsBundle } from '../../types/content';
import { AdminAboutSeoTab } from './AdminAboutSeoTab';
import { AdminContactInboxTab } from './AdminContactInboxTab';
import { AdminCvTab } from './AdminCvTab';
import { AdminGlobalTab } from './AdminGlobalTab';
import { AdminHomeTab } from './AdminHomeTab';
import { AdminPostsTab } from './AdminPostsTab';

type AdminTabId = 'posts' | 'home' | 'cv' | 'about_seo' | 'contact_inbox' | 'global';

interface AdminDashboardProps {
  ownerEmail: string;
  settings: SiteSettingsBundle;
  onUpdateSettingLocal: <K extends SettingSectionKey>(
    key: K,
    value: SiteSettingsBundle[K]
  ) => void;
  onPostsMutated: () => void;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

const TABS: {
  id: AdminTabId;
  label: string;
  icon: typeof FileText;
}[] = [
  { id: 'posts', label: 'Posts & Publications', icon: FileText },
  { id: 'home', label: 'Home Page', icon: Home },
  { id: 'cv', label: 'Academic CV', icon: GraduationCap },
  { id: 'about_seo', label: 'About & SEO Schema', icon: Globe },
  { id: 'contact_inbox', label: 'Contact & Inbox', icon: Inbox },
  { id: 'global', label: 'Global & Footer', icon: Settings },
];

export function AdminDashboard({
  ownerEmail,
  settings,
  onUpdateSettingLocal,
  onPostsMutated,
  onNavigate,
  onSignOut,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTabId>('posts');
  const [unreadCount, setUnreadCount] = useState(0);

  // Fetch initial unread inquiry count & listen to real-time updates for badge
  useEffect(() => {
    let active = true;
    const refreshCount = async () => {
      const res = await contactService.fetchInquiries();
      if (active && !res.error) {
        setUnreadCount(res.inquiries.filter((i) => !i.read).length);
      }
    };
    refreshCount();
    const unsub = contactService.subscribeToInquiries(refreshCount);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  return (
    <div className="mx-auto max-w-[1280px] px-3 sm:px-6 lg:px-8 py-6 sm:py-10">
      {/* Executive CMS Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#262D38] pb-5 sm:pb-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#0D9488] dark:text-[#2DD4BF]">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span className="font-medium">Supervisor CMS · Live Supabase Sync</span>
            <span className="text-[#9CA3AF]">·</span>
            <span className="font-mono text-[11px] text-[#4B5563] dark:text-[#9CA3AF] break-all">
              {ownerEmail}
            </span>
          </div>
          <h1 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#111827] dark:text-[#F9FAFB] break-words">
            {settings.global.siteTitle} — Admin Console
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate({ view: 'home' })}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-4 py-2 text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#0D9488] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>View Public Site</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-red-300 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 px-4 py-2 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/60 transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* 6-Tab Horizontally Scrollable Navigation Strip */}
      <nav
        aria-label="Admin CMS sections"
        className="mt-5 sm:mt-6 flex max-w-full items-center gap-1.5 overflow-x-auto no-scrollbar pb-2.5 border-b border-[#E5E7EB] dark:border-[#262D38]"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#111827] dark:bg-[#0D9488] text-white'
                  : 'text-[#4B5563] dark:text-[#9CA3AF] hover:bg-[#FFFFFF] dark:hover:bg-[#141920] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
              {tab.id === 'contact_inbox' && unreadCount > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-mono tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-[#0D9488] text-white'
                  }`}
                >
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Active Tab Panel */}
      <div className="mt-5 sm:mt-6 max-w-full overflow-hidden rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-4 sm:p-8">
        {activeTab === 'posts' && (
          <AdminPostsTab onPostsMutated={onPostsMutated} />
        )}

        {activeTab === 'home' && (
          <AdminHomeTab
            initialSettings={settings.home}
            onSaved={(next) => onUpdateSettingLocal('home', next)}
          />
        )}

        {activeTab === 'cv' && (
          <AdminCvTab
            initialSettings={settings.cv}
            onSaved={(next) => onUpdateSettingLocal('cv', next)}
          />
        )}

        {activeTab === 'about_seo' && (
          <AdminAboutSeoTab
            initialAbout={settings.about}
            initialSeo={settings.seo_person}
            globalSettings={settings.global}
            onSaved={(about, seo) => {
              onUpdateSettingLocal('about', about);
              onUpdateSettingLocal('seo_person', seo);
            }}
          />
        )}

        {activeTab === 'contact_inbox' && (
          <AdminContactInboxTab
            initialSettings={settings.contact}
            initialSeo={settings.seo_person}
            onSaved={(next) => onUpdateSettingLocal('contact', next)}
            onSavedSeo={(nextSeo) => onUpdateSettingLocal('seo_person', nextSeo)}
            onUnreadCountChange={setUnreadCount}
          />
        )}

        {activeTab === 'global' && (
          <AdminGlobalTab
            initialSettings={settings.global}
            onSaved={(next) => onUpdateSettingLocal('global', next)}
          />
        )}
      </div>
    </div>
  );
}

import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { DEFAULT_SITE_SETTINGS } from '../data/defaultSettings';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { SettingSectionKey, SiteSettingsBundle } from '../types/content';

const VALID_KEYS = new Set<SettingSectionKey>([
  'home',
  'cv',
  'about',
  'seo_person',
  'contact',
  'global',
]);

function mergeSection<K extends SettingSectionKey>(
  key: K,
  incoming: unknown
): SiteSettingsBundle[K] {
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
    return DEFAULT_SITE_SETTINGS[key];
  }
  const merged = {
    ...DEFAULT_SITE_SETTINGS[key],
    ...(incoming as Partial<SiteSettingsBundle[K]>),
  };

  // Seamless one-way compatibility for legacy saved `about` records created before highlights/customSections existed
  if (key === 'about') {
    const raw = incoming as Record<string, unknown>;
    const aboutMerged = merged as SiteSettingsBundle['about'];

    if (
      raw.bengaliName === undefined &&
      typeof raw.subtitle === 'string' &&
      !/[\u0980-\u09FF]/.test(raw.subtitle)
    ) {
      aboutMerged.bengaliName = '';
    }

    if (
      raw.highlights === undefined &&
      (typeof raw.teamHeading === 'string' || typeof raw.teamDescription === 'string')
    ) {
      const legacyHeading =
        typeof raw.teamHeading === 'string'
          ? raw.teamHeading
          : DEFAULT_SITE_SETTINGS.about.teamHeading;
      const legacyDesc =
        typeof raw.teamDescription === 'string'
          ? raw.teamDescription
          : DEFAULT_SITE_SETTINGS.about.teamDescription;
      const legacyEyebrow =
        typeof raw.teamEyebrow === 'string'
          ? raw.teamEyebrow
          : DEFAULT_SITE_SETTINGS.about.teamEyebrow;
      const legacyMembers = Array.isArray(raw.teamMembers)
        ? raw.teamMembers.map((m) => String(m))
        : DEFAULT_SITE_SETTINGS.about.teamMembers;

      aboutMerged.highlights =
        legacyHeading.trim() || legacyDesc.trim()
          ? [
              {
                id: 'hl-legacy-team',
                eyebrow: legacyEyebrow,
                heading: legacyHeading,
                description: legacyDesc,
                imageUrl: '',
                items: legacyMembers,
                ctaLabel: 'Explore Projects Archive',
                ctaUrl: '/projects',
              },
            ]
          : [];
    }

    if (!Array.isArray(aboutMerged.customSections)) {
      aboutMerged.customSections = [];
    }
    if (!Array.isArray(aboutMerged.profileLinks)) {
      aboutMerged.profileLinks = DEFAULT_SITE_SETTINGS.about.profileLinks;
    }
    if (!Array.isArray(aboutMerged.highlights)) {
      aboutMerged.highlights = DEFAULT_SITE_SETTINGS.about.highlights;
    }
    if (!Array.isArray(aboutMerged.platforms)) {
      aboutMerged.platforms = DEFAULT_SITE_SETTINGS.about.platforms;
    }
    if (!Array.isArray(aboutMerged.narrativeParagraphs)) {
      aboutMerged.narrativeParagraphs = DEFAULT_SITE_SETTINGS.about.narrativeParagraphs;
    }
  }

  return merged;
}

export interface FetchSettingsResult {
  settings: SiteSettingsBundle;
  configured: boolean;
  error: string | null;
}

export const settingsService = {
  async fetchAllSettings(): Promise<FetchSettingsResult> {
    if (!supabase || !isSupabaseConfigured) {
      return {
        settings: DEFAULT_SITE_SETTINGS,
        configured: false,
        error: null,
      };
    }

    try {
      const { data, error } = await supabase
        .from('site_settings')
        .select('key, value');

      if (error) {
        return {
          settings: DEFAULT_SITE_SETTINGS,
          configured: true,
          error: error.message,
        };
      }

      const merged: SiteSettingsBundle = {
        home: { ...DEFAULT_SITE_SETTINGS.home },
        cv: { ...DEFAULT_SITE_SETTINGS.cv },
        about: { ...DEFAULT_SITE_SETTINGS.about },
        seo_person: { ...DEFAULT_SITE_SETTINGS.seo_person },
        contact: { ...DEFAULT_SITE_SETTINGS.contact },
        global: { ...DEFAULT_SITE_SETTINGS.global },
      };

      for (const row of data ?? []) {
        const key = String(row.key ?? '') as SettingSectionKey;
        if (VALID_KEYS.has(key)) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (merged as any)[key] = mergeSection(key, row.value);
        }
      }

      return {
        settings: merged,
        configured: true,
        error: null,
      };
    } catch (err) {
      return {
        settings: DEFAULT_SITE_SETTINGS,
        configured: true,
        error: err instanceof Error ? err.message : 'Unable to fetch site settings.',
      };
    }
  },

  async saveSettingSection<K extends SettingSectionKey>(
    key: K,
    value: SiteSettingsBundle[K]
  ): Promise<{ ok: boolean; error: string | null }> {
    if (!supabase || !isSupabaseConfigured) {
      return {
        ok: false,
        error: 'Settings service is currently unavailable.',
      };
    }

    try {
      const { error } = await supabase.from('site_settings').upsert(
        {
          key,
          value,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      );

      if (error) {
        return {
          ok: false,
          error: error.message || 'Failed to save settings.',
        };
      }

      return { ok: true, error: null };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unexpected save error.',
      };
    }
  },

  subscribeToSettings(
    onChange: (key: SettingSectionKey, value: SiteSettingsBundle[SettingSectionKey]) => void
  ): () => void {
    const client = supabase;
    if (!client || !isSupabaseConfigured) return () => {};

    const channelName = `mukitu-inside-site-settings-realtime-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;

    const channel = client
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'site_settings',
        },
        (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          const newData = payload.new as Record<string, unknown> | null;
          if (!newData || typeof newData.key !== 'string') return;
          const key = newData.key as SettingSectionKey;
          if (!VALID_KEYS.has(key)) return;
          onChange(key, mergeSection(key, newData.value));
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  },
};

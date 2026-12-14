import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { DEFAULT_SITE_SETTINGS } from '../data/defaultSettings';
import { getSupabaseConfigStatus, isSupabaseConfigured, supabase } from '../lib/supabase';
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
  return {
    ...DEFAULT_SITE_SETTINGS[key],
    ...(incoming as Partial<SiteSettingsBundle[K]>),
  };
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
      const status = getSupabaseConfigStatus();
      return {
        ok: false,
        error: `Supabase is not configured (${status.missingVars.join(', ')} missing).`,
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
          error: error.message || 'Failed to save settings in Supabase.',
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

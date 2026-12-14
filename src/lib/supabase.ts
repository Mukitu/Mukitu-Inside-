import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

const isPlaceholder = (value: string) =>
  !value ||
  value.includes('YOUR_PROJECT_REF') ||
  value.includes('YOUR_SUPABASE_ANON_KEY') ||
  value.startsWith('MY_');

const hasValidUrl = (() => {
  if (isPlaceholder(rawUrl)) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
})();

const hasValidKey = !isPlaceholder(rawAnonKey);

export const isSupabaseConfigured: boolean = hasValidUrl && hasValidKey;

export interface SupabaseConfigStatus {
  configured: boolean;
  missingVars: string[];
  setupHint: string;
}

export function getSupabaseConfigStatus(): SupabaseConfigStatus {
  const missingVars: string[] = [];
  if (!hasValidUrl) missingVars.push('VITE_SUPABASE_URL');
  if (!hasValidKey) missingVars.push('VITE_SUPABASE_ANON_KEY');

  return {
    configured: isSupabaseConfigured,
    missingVars,
    setupHint:
      'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment variables and execute the SQL schema in the Supabase SQL Editor to enable real-time publications and contact submissions.',
  };
}

/**
 * Shared browser Supabase client.
 * Returns `null` safely when environment variables are not configured yet so
 * the application renders gracefully without crashing.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

import type { Session, User } from '@supabase/supabase-js';
import { OWNER_ADMIN_EMAIL } from '../data/defaultSettings';
import { getSupabaseConfigStatus, isSupabaseConfigured, supabase } from '../lib/supabase';

export interface AuthActionResult {
  session: Session | null;
  error: string | null;
}

export function isOwnerAdmin(user: User | null | undefined): boolean {
  if (!user?.email) return false;
  return user.email.trim().toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase();
}

export const authService = {
  async getSession(): Promise<Session | null> {
    if (!supabase || !isSupabaseConfigured) return null;
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) return null;
      return data.session ?? null;
    } catch {
      return null;
    }
  },

  async signInWithEmail(email: string, password: string): Promise<AuthActionResult> {
    if (!supabase || !isSupabaseConfigured) {
      const status = getSupabaseConfigStatus();
      return {
        session: null,
        error: `Supabase is not configured (${status.missingVars.join(', ')} missing).`,
      };
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      return {
        session: null,
        error: 'Please enter both email and password.',
      };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error) {
        return {
          session: null,
          error: error.message || 'Invalid credentials.',
        };
      }

      if (!isOwnerAdmin(data.user)) {
        await supabase.auth.signOut();
        return {
          session: null,
          error: `Access denied. Only the verified site owner (${OWNER_ADMIN_EMAIL}) is authorized to access the Admin CMS.`,
        };
      }

      return {
        session: data.session ?? null,
        error: null,
      };
    } catch (err) {
      return {
        session: null,
        error: err instanceof Error ? err.message : 'Authentication failed.',
      };
    }
  },

  async signOut(): Promise<void> {
    if (!supabase || !isSupabaseConfigured) return;
    try {
      await supabase.auth.signOut();
    } catch {
      // Ignore sign-out errors if session already expired
    }
  },

  onAuthStateChange(callback: (session: Session | null) => void): () => void {
    const client = supabase;
    if (!client || !isSupabaseConfigured) return () => {};

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      callback(session);
    });

    return () => {
      subscription.unsubscribe();
    };
  },
};

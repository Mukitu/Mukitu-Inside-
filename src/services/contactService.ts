import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { getSupabaseConfigStatus, isSupabaseConfigured, supabase } from '../lib/supabase';
import type { ContactInquiryInput, ContactInquiryRecord } from '../types/content';

export interface SubmitInquiryResult {
  ok: boolean;
  error: string | null;
}

export interface FetchInquiriesResult {
  inquiries: ContactInquiryRecord[];
  error: string | null;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeInquiry(row: Record<string, unknown>): ContactInquiryRecord {
  return {
    id: String(row.id ?? ''),
    topic: String(row.topic ?? 'General'),
    sender_name: String(row.sender_name ?? ''),
    sender_email: String(row.sender_email ?? ''),
    message: String(row.message ?? ''),
    read: Boolean(row.read),
    created_at:
      typeof row.created_at === 'string'
        ? row.created_at
        : new Date().toISOString(),
  };
}

export const contactService = {
  async submitInquiry(input: ContactInquiryInput): Promise<SubmitInquiryResult> {
    const topic = input.topic.trim();
    const sender_name = input.sender_name.trim();
    const sender_email = input.sender_email.trim();
    const message = input.message.trim();

    if (!sender_name || !sender_email || !message) {
      return {
        ok: false,
        error: 'Please fill in your name, email address, and message.',
      };
    }

    if (!EMAIL_PATTERN.test(sender_email)) {
      return {
        ok: false,
        error: 'Please enter a valid email address.',
      };
    }

    if (!supabase || !isSupabaseConfigured) {
      const status = getSupabaseConfigStatus();
      return {
        ok: false,
        error: `Database connection is not configured yet (${status.missingVars.join(', ')} missing). You can email directly below.`,
      };
    }

    try {
      const { error } = await supabase.from('contact_inquiries').insert({
        topic: topic || 'General',
        sender_name,
        sender_email,
        message,
      });

      if (error) {
        return {
          ok: false,
          error:
            error.message ||
            'Could not save your inquiry to the database. Please try again or email directly.',
        };
      }

      return { ok: true, error: null };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Network error while submitting your inquiry.',
      };
    }
  },

  async fetchInquiries(): Promise<FetchInquiriesResult> {
    if (!supabase || !isSupabaseConfigured) {
      return { inquiries: [], error: 'Supabase is not configured.' };
    }

    try {
      const { data, error } = await supabase
        .from('contact_inquiries')
        .select('id, topic, sender_name, sender_email, message, read, created_at')
        .order('created_at', { ascending: false });

      if (error) {
        return { inquiries: [], error: error.message };
      }

      return {
        inquiries: (data ?? []).map((row) =>
          normalizeInquiry(row as Record<string, unknown>)
        ),
        error: null,
      };
    } catch (err) {
      return {
        inquiries: [],
        error: err instanceof Error ? err.message : 'Unable to load inquiries.',
      };
    }
  },

  async markInquiryRead(
    id: string,
    read: boolean
  ): Promise<{ ok: boolean; error: string | null }> {
    if (!supabase || !isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }
    try {
      const { error } = await supabase
        .from('contact_inquiries')
        .update({ read })
        .eq('id', id);
      if (error) return { ok: false, error: error.message };
      return { ok: true, error: null };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to update inquiry.',
      };
    }
  },

  async deleteInquiry(id: string): Promise<{ ok: boolean; error: string | null }> {
    if (!supabase || !isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }
    try {
      const { error } = await supabase
        .from('contact_inquiries')
        .delete()
        .eq('id', id);
      if (error) return { ok: false, error: error.message };
      return { ok: true, error: null };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to delete inquiry.',
      };
    }
  },

  subscribeToInquiries(onChange: () => void): () => void {
    const client = supabase;
    if (!client || !isSupabaseConfigured) return () => {};

    const channelName = `mukitu-inside-inquiries-realtime-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;

    const channel = client
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'contact_inquiries',
        },
        (_payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          onChange();
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  },
};

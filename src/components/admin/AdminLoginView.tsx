import { useState } from 'react';
import { AlertCircle, ArrowLeft, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { OWNER_ADMIN_EMAIL } from '../../data/defaultSettings';
import { getSupabaseConfigStatus, isSupabaseConfigured } from '../../lib/supabase';
import { authService } from '../../services/authService';
import type { AppRoute } from '../../types/content';

interface AdminLoginViewProps {
  onNavigate: (route: AppRoute) => void;
  onAuthenticated: () => void;
}

export function AdminLoginView({
  onNavigate,
  onAuthenticated,
}: AdminLoginViewProps) {
  const [email, setEmail] = useState(OWNER_ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const configStatus = getSupabaseConfigStatus();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    const result = await authService.signInWithEmail(email, password);
    setIsLoading(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setPassword('');
    onAuthenticated();
  };

  return (
    <div className="mx-auto max-w-[480px] px-4 sm:px-6 py-10 sm:py-20 pb-[calc(2.5rem+env(safe-area-inset-bottom))]">
      <button
        type="button"
        onClick={() => onNavigate({ view: 'home' })}
        className="mb-6 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Return to Mukitu Inside</span>
      </button>

      <div className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-6 sm:p-9">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-[#111827] dark:bg-[#0D9488] text-white">
            <Lock className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
              Supervisor CMS · Protected Access
            </p>
            <h1 className="font-serif text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
              Admin Sign In
            </h1>
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] break-words">
          Sign in with your Supabase Auth owner account (
          <span className="font-mono text-[#111827] dark:text-[#E5E7EB] break-all">
            {OWNER_ADMIN_EMAIL}
          </span>
          ) to publish entries, edit site pages, manage your CV and Google Knowledge Panel schema,
          and review live visitor inquiries.
        </p>

        {!isSupabaseConfigured && (
          <div className="mt-5 rounded-md border border-[#D97706]/40 bg-[#D97706]/10 p-4 text-xs leading-relaxed text-[#92400E] dark:text-[#FCD34D] break-words">
            <p className="font-semibold">Supabase Configuration Required</p>
            <p className="mt-1">{configStatus.setupHint}</p>
            <p className="mt-1.5 font-mono text-[11px] break-all">
              Missing: {configStatus.missingVars.join(', ')}
            </p>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-md border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-xs text-red-800 dark:text-red-200 break-words"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]"
            >
              Owner Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              disabled={isLoading || !isSupabaseConfigured}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-base sm:text-sm text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              disabled={isLoading || !isSupabaseConfigured}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter Supabase Auth password"
              className="mt-1.5 h-11 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-base sm:text-sm text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#9CA3AF] focus:border-[#0D9488] focus:outline-none disabled:opacity-60"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || !isSupabaseConfigured}
            className="mt-2 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#111827] dark:bg-[#0D9488] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Verifying Owner Session…</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                <span>Sign In to Admin CMS</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

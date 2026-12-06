import React, { useState } from 'react';
import { ArrowRight, Cloud, CloudOff, Lock, Mail, UserCheck } from 'lucide-react';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseClient.ts';
import type { AppRoute, UserProfile } from '../types/index.ts';

interface AuthPageProps {
  profile: UserProfile;
  onAuthSuccess: (email: string, userId: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  profile,
  onAuthSuccess,
  onSignOut,
  onNavigate,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!isSupabaseConfigured) {
      setError('Cloud accounts require VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;

    setLoading(true);
    try {
      if (mode === 'signup') {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (signUpErr) throw signUpErr;
        if (data.user && data.session) {
          await onAuthSuccess(data.user.email || email, data.user.id);
          setMessage('Account created and local guest progress merged.');
        } else {
          setMessage('Check your inbox to confirm your email address, then sign in.');
        }
      } else {
        const { data, error: signInErr } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInErr) throw signInErr;
        if (data.user) {
          await onAuthSuccess(data.user.email || email, data.user.id);
          onNavigate('dashboard');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-8 space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
              {profile.isGuest ? 'Cloud Account & Sync' : 'Signed-In Account'}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Sync progress, lesson stars, and keyboard skill maps across laptop and Android.
            </p>
          </div>
          {isSupabaseConfigured ? (
            <Cloud className="w-6 h-6 text-indigo-500 shrink-0" />
          ) : (
            <CloudOff className="w-6 h-6 text-amber-500 shrink-0" />
          )}
        </div>

        {!isSupabaseConfigured && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs sm:text-sm text-amber-800 dark:text-amber-200 space-y-1.5">
            <div className="font-semibold">Cloud Sync Not Configured in This Environment</div>
            <p className="leading-relaxed">
              Supabase environment credentials (<code className="font-mono">VITE_SUPABASE_URL</code>{' '}
              and <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>) are unset. You can
              use every lesson, sound engine, and adaptive drill offline in Guest Mode right now.
            </p>
          </div>
        )}

        {!profile.isGuest ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-center gap-3">
              <UserCheck className="w-5 h-5 text-emerald-500 shrink-0" />
              <div className="text-sm">
                <div className="font-semibold text-slate-900 dark:text-white">
                  Signed in as {profile.email || profile.displayName}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  Cloud synchronization is active.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="w-full py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Sign Out to Guest Mode
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B0E1A]">
              <button
                type="button"
                onClick={() => setMode('signin')}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'signin'
                    ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('signup')}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'signup'
                    ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E1A] pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E1A] pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {error && (
                <div role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                  {error}
                </div>
              )}
              {message && (
                <div role="status" className="text-xs text-emerald-600 dark:text-emerald-400">
                  {message}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !isSupabaseConfigured}
                className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-500 disabled:opacity-50 transition-colors"
              >
                {loading
                  ? 'Connecting...'
                  : mode === 'signin'
                  ? 'Sign In & Merge Local Progress'
                  : 'Register Account'}
              </button>
            </form>
          </>
        )}

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Guest progress is stored locally in IndexedDB and migrates automatically when you sign in.
          </span>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center gap-1 font-medium text-indigo-600 dark:text-indigo-400 whitespace-nowrap shrink-0"
          >
            Continue as Guest
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

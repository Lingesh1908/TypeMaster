import React, { useState } from 'react';
import { Cloud, CloudOff, Download, RefreshCw, ShieldAlert } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabaseClient.ts';
import type { LocalWorkspaceState } from '../lib/storage.ts';
import type { AppRoute } from '../types/index.ts';

interface AccountSyncPageProps {
  workspace: LocalWorkspaceState;
  syncStatusMessage: string | null;
  isSyncing: boolean;
  onSyncNow: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}

export const AccountSyncPage: React.FC<AccountSyncPageProps> = ({
  workspace,
  syncStatusMessage,
  isSyncing,
  onSyncNow,
  onNavigate,
}) => {
  const [exported, setExported] = useState(false);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(workspace, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `typemaster-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExported(true);
    window.setTimeout(() => setExported(false), 2500);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
          Account & Offline Sync
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
          Manage cloud synchronization, inspect your offline queue, and export backups.
        </p>
      </div>

      {/* Status Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {isSupabaseConfigured && !workspace.profile.isGuest ? (
              <Cloud className="w-6 h-6 text-emerald-500" />
            ) : (
              <CloudOff className="w-6 h-6 text-amber-500" />
            )}
            <div>
              <div className="text-base font-semibold">
                {workspace.profile.isGuest
                  ? 'Guest Mode (Local Storage Only)'
                  : `Cloud Account: ${workspace.profile.email || workspace.profile.displayName}`}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {isSupabaseConfigured
                  ? workspace.profile.isGuest
                    ? 'Sign in to migrate local progress to Supabase PostgreSQL.'
                    : 'Connected to Supabase with Row Level Security.'
                  : 'Supabase credentials are not configured; running offline-first.'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {workspace.profile.isGuest && (
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500"
              >
                Sign In / Migrate
              </button>
            )}
            <button
              type="button"
              disabled={isSyncing}
              onClick={onSyncNow}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              Sync Now
            </button>
          </div>
        </div>

        {syncStatusMessage && (
          <div className="rounded-xl bg-slate-100 dark:bg-[#0B0E1A] px-4 py-2.5 text-xs text-slate-700 dark:text-slate-300">
            {syncStatusMessage}
          </div>
        )}
      </div>

      {/* Offline Queue & Conflict Policy */}
      <div className="grid md:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Offline Sync Queue</h2>
            <span className="font-mono text-xs tabular-nums text-indigo-500">
              {workspace.syncQueue.length} pending
            </span>
          </div>
          {workspace.syncQueue.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No unsynchronized items waiting in the queue.
            </p>
          ) : (
            <ul className="space-y-2 text-xs font-mono">
              {workspace.syncQueue.slice(0, 6).map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between border-b last:border-b-0 border-slate-100 dark:border-slate-800 pb-1.5"
                >
                  <span className="capitalize">{item.type}</span>
                  <span className="text-slate-500">{item.createdAt.slice(11, 19)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-5 space-y-2.5">
          <h2 className="text-sm font-semibold">Conflict Resolution Policy</h2>
          <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1.5 leading-relaxed">
            <li>• Practice sessions use unique client IDs so retries never award duplicate XP.</li>
            <li>• Lesson progress keeps the highest WPM, stars, and completion state across devices.</li>
            <li>• Settings merge by latest <code className="font-mono">updatedAt</code> timestamp.</li>
          </ul>
        </div>
      </div>

      {/* Local Data Warning & Backup */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
            <strong>Important:</strong> Local guest progress is stored inside your browser&apos;s
            IndexedDB or app storage. Clearing browser site data or uninstalling the Android app
            before syncing or exporting a backup will permanently remove unsynced local records.
          </div>
        </div>
        <button
          type="button"
          onClick={handleExportJson}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-[#12172A] border border-amber-500/40 text-xs font-semibold text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          {exported ? 'Backup Downloaded' : 'Export JSON'}
        </button>
      </div>
    </div>
  );
};

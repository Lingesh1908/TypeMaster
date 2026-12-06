import React from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Cloud,
  Gamepad2,
  Home,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getLevelFromXp } from '../lib/typingEngine.ts';
import { OfflineIndicator } from './PWAControls.tsx';
import type { AppRoute, UserProfile } from '../types/index.ts';

interface AppShellProps {
  currentRoute: AppRoute;
  profile: UserProfile;
  isMuted: boolean;
  pendingSyncCount: number;
  onNavigate: (route: AppRoute) => void;
  onToggleMute: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: AppRoute; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'courses', label: 'Courses', icon: BookOpen },
  { id: 'statistics', label: 'Statistics', icon: BarChart3 },
  { id: 'achievements', label: 'Badges', icon: Award },
  { id: 'games', label: 'Mini-Games', icon: Gamepad2 },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'account', label: 'Sync', icon: Cloud },
];

export const AppShell: React.FC<AppShellProps> = ({
  currentRoute,
  profile,
  isMuted,
  pendingSyncCount,
  onNavigate,
  onToggleMute,
  children,
}) => {
  const levelInfo = getLevelFromXp(profile.totalXp);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0E1A] text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0E1324] px-4 py-5 justify-between">
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="px-2 text-lg font-display font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap"
          >
            TypeMaster
          </button>

          <nav aria-label="Main navigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                currentRoute === item.id ||
                (currentRoute === 'lesson' && item.id === 'courses');

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'account' && pendingSyncCount > 0 && (
                    <span className="text-[11px] font-mono tabular-nums opacity-80">
                      {pendingSyncCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="px-2">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {profile.displayName} · Lv {levelInfo.level}
            </div>
            <div className="text-xs font-mono tabular-nums text-indigo-600 dark:text-indigo-400 mt-0.5">
              {profile.totalXp.toLocaleString()} XP
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <span>{isMuted ? 'Audio Muted' : 'Typing Audio On'}</span>
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        {/* Compact Mobile Top Header */}
        <header className="md:hidden sticky top-0 z-30 h-12 pt-safe px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0E1324]/90 backdrop-blur-md">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="text-base font-display font-bold text-slate-900 dark:text-white whitespace-nowrap"
          >
            TypeMaster
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              aria-label="Open settings"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0E1324]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-14 items-center">
          {[
            { id: 'dashboard' as const, label: 'Home', icon: Home },
            { id: 'courses' as const, label: 'Courses', icon: BookOpen },
            { id: 'games' as const, label: 'Games', icon: Gamepad2 },
            { id: 'statistics' as const, label: 'Stats', icon: BarChart3 },
            { id: 'account' as const, label: 'Sync', icon: Cloud },
          ].map((tab) => {
            const Icon = tab.icon;
            const active =
              currentRoute === tab.id || (currentRoute === 'lesson' && tab.id === 'courses');
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
                  active
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium leading-none">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
};

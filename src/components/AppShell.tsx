import React, { useState } from 'react';
import {
  Atom,
  Award,
  BarChart3,
  BookOpen,
  Bot,
  Compass,
  FileText,
  Gamepad2,
  GraduationCap,
  HeartHandshake,
  Home,
  Info,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Moon,
  Settings,
  Shield,
  Sparkles,
  Sun,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../data/i18n';
import { RouteId } from '../types/eduplay';

interface NavGroup {
  label: string;
  items: Array<{ id: RouteId; labelKey: string; icon: React.ComponentType<{ className?: string }> }>;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { state, currentUser, route, setRoute, updatePreferences, signOut, toast } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const lang = state.preferences.language;

  const navGroups: NavGroup[] = [
    {
      label: 'Explore',
      items: [
        { id: 'landing', labelKey: 'navHome', icon: Home },
        { id: 'dashboard', labelKey: 'navDashboard', icon: LayoutDashboard },
        { id: 'topics', labelKey: 'navTopics', icon: Atom },
        { id: 'games', labelKey: 'navGames', icon: Gamepad2 },
        { id: 'galaxy', labelKey: 'navGalaxy', icon: Compass },
      ],
    },
    {
      label: 'Adaptive Learning',
      items: [
        { id: 'rescue', labelKey: 'navRescue', icon: LifeBuoy },
        { id: 'twin', labelKey: 'navTwin', icon: Sparkles },
        { id: 'mentor', labelKey: 'navMentor', icon: Bot },
        { id: 'generator', labelKey: 'navGenerator', icon: Wand2 },
        { id: 'collaborative', labelKey: 'navCollab', icon: Users },
      ],
    },
    {
      label: 'Progress',
      items: [
        { id: 'analytics', labelKey: 'navAnalytics', icon: BarChart3 },
        { id: 'achievements', labelKey: 'navAchievements', icon: Award },
        { id: 'passport', labelKey: 'navPassport', icon: FileText },
        { id: 'parent', labelKey: 'navParent', icon: HeartHandshake },
      ],
    },
    {
      label: 'Educators & System',
      items: [
        { id: 'teacher', labelKey: 'navTeacher', icon: GraduationCap },
        { id: 'students', labelKey: 'navStudents', icon: Users },
        { id: 'mission-builder', labelKey: 'navBuilder', icon: BookOpen },
        { id: 'reports', labelKey: 'navReports', icon: FileText },
        { id: 'admin', labelKey: 'navAdmin', icon: Shield },
        { id: 'settings', labelKey: 'navSettings', icon: Settings },
        { id: 'about', labelKey: 'navAbout', icon: Info },
      ],
    },
  ];

  const handleNav = (id: RouteId) => {
    setRoute(id);
    setDrawerOpen(false);
  };

  const activeRescueCount = state.rescueMissions.filter(
    (r) => r.status === 'active' && (!currentUser || r.userId === currentUser.id),
  ).length;

  return (
    <div className="min-h-screen flex cosmic-canvas-bg" style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}>
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 sticky top-0 h-screen border-r no-print"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-subtle)' }}>
          <button
            type="button"
            onClick={() => handleNav('landing')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
              <circle cx="16" cy="16" r="10" fill="none" stroke="var(--accent)" strokeWidth="2.4" />
              <ellipse cx="16" cy="16" rx="14" ry="5.5" transform="rotate(-24 16 16)" fill="none" stroke="var(--accent-secondary)" strokeWidth="1.8" />
              <circle cx="16" cy="16" r="3.6" fill="var(--accent)" />
            </svg>
            <span className="font-display text-lg font-bold tracking-tight">{t(lang, 'brand')}</span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Main workspace navigation">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="px-3 mb-1.5 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = route === item.id || (route === 'game-play' && item.id === 'games');
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNav(item.id)}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                      style={{
                        backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                        color: active ? 'var(--accent)' : 'var(--text-secondary)',
                      }}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{t(lang, item.labelKey)}</span>
                      </span>
                      {item.id === 'rescue' && activeRescueCount > 0 && (
                        <span className="font-mono-num text-[11px] font-semibold" style={{ color: 'var(--status-warn)' }}>
                          {activeRescueCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-3 border-t space-y-2" style={{ borderColor: 'var(--border-subtle)' }}>
          {currentUser && (
            <div className="px-3 py-2 rounded-xl flex items-center gap-3" style={{ backgroundColor: 'var(--bg-surface-alt)' }}>
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                {currentUser.avatarInitials}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{currentUser.name}</p>
                <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                  {currentUser.role === 'student' ? `Lv ${currentUser.level} · ${currentUser.xp} XP` : currentUser.role}
                </p>
              </div>
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => updatePreferences({ mode: state.preferences.mode === 'dark' ? 'light' : 'dark' })}
              className="btn-secondary flex-1 py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 whitespace-nowrap"
              aria-label="Toggle light or dark mode"
            >
              {state.preferences.mode === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{state.preferences.mode === 'dark' ? t(lang, 'lightMode') : t(lang, 'darkMode')}</span>
            </button>
            <button
              type="button"
              onClick={() => updatePreferences({ language: lang === 'en' ? 'te' : 'en' })}
              className="btn-secondary py-2 px-3 rounded-xl text-xs font-semibold whitespace-nowrap"
              aria-label="Switch language between English and Telugu"
            >
              {lang === 'en' ? 'తెలుగు' : 'EN'}
            </button>
            {currentUser && (
              <button
                type="button"
                onClick={signOut}
                className="btn-secondary p-2 rounded-xl"
                aria-label={t(lang, 'signOut')}
                title={t(lang, 'signOut')}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setDrawerOpen(false)} />
          <div
            className="relative w-72 max-w-[82vw] h-full flex flex-col border-r"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-subtle)' }}>
              <span className="font-display text-lg font-bold">{t(lang, 'brand')}</span>
              <button type="button" onClick={() => setDrawerOpen(false)} className="p-2 rounded-lg" aria-label="Close navigation menu">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-4">
              {navGroups.map((group) => (
                <div key={group.label}>
                  <p className="px-3 mb-1 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                    {group.label}
                  </p>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = route === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNav(item.id)}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-left"
                        style={{
                          backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                          color: active ? 'var(--accent)' : 'var(--text-secondary)',
                        }}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{t(lang, item.labelKey)}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Workspace Top Bar (mobile menu + quick context) */}
        <header
          className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 border-b no-print"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="btn-secondary p-2 rounded-lg"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button type="button" onClick={() => handleNav('dashboard')} className="font-display text-base font-bold whitespace-nowrap">
            {t(lang, 'brand')}
          </button>
          <button
            type="button"
            onClick={() => updatePreferences({ mode: state.preferences.mode === 'dark' ? 'light' : 'dark' })}
            className="btn-secondary p-2 rounded-lg"
            aria-label="Toggle theme appearance"
          >
            {state.preferences.mode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </header>

        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 animate-page-in">
          {children}
        </main>

        {/* Quiet Footer */}
        <footer
          className="px-6 py-4 border-t text-xs flex flex-col sm:flex-row items-center justify-between gap-2 no-print"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
        >
          <span>{t(lang, 'brand')} · {t(lang, 'tagline')}</span>
          <span>Demo estimates active · Transparent adaptive learning prototype</span>
        </footer>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl text-sm font-medium border max-w-sm shadow-lg"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor:
              toast.tone === 'success'
                ? 'var(--status-ok)'
                : toast.tone === 'warn'
                ? 'var(--status-warn)'
                : 'var(--accent)',
            color: 'var(--text-primary)',
          }}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

import React from 'react';
import {
  Globe,
  Info,
  Moon,
  RotateCcw,
  Settings,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GAMES } from '../data/games';
import { SYLLABUS_COUNTS } from '../data/syllabus';
import { ThemeId, TextSizeId } from '../types/eduplay';

export function AdminPage() {
  const {
    state,
    deleteUser,
    updatePlatformSettings,
    toggleSubjectEnabled,
    resetDemoData,
  } = useApp();

  const toggleGame = (gameId: string) => {
    const key = gameId as keyof typeof state.platformSettings.enabledGames;
    updatePlatformSettings({
      enabledGames: {
        ...state.platformSettings.enabledGames,
        [key]: !state.platformSettings.enabledGames[key],
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
            <Shield className="w-3.5 h-3.5" /> Platform Administration
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-1">Admin Console</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Manage accounts, toggle games and syllabus subjects, tune AI Rescue thresholds, and reset demo data.
          </p>
        </div>
        <button
          type="button"
          onClick={resetDemoData}
          className="btn-secondary px-4 py-2 rounded-xl text-xs flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
        </button>
      </div>

      {/* Platform Snapshot */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-card p-5 space-y-1">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Total Users</p>
          <p className="font-mono-num text-2xl font-bold">{state.users.length}</p>
        </div>
        <div className="surface-card p-5 space-y-1">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Gameplay Events</p>
          <p className="font-mono-num text-2xl font-bold">{state.events.length}</p>
        </div>
        <div className="surface-card p-5 space-y-1">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Game Sessions</p>
          <p className="font-mono-num text-2xl font-bold">{state.sessions.length}</p>
        </div>
        <div className="surface-card p-5 space-y-1">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Syllabus Topics</p>
          <p className="font-mono-num text-2xl font-bold">{SYLLABUS_COUNTS.total}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Accounts table */}
        <div className="lg:col-span-7 surface-card p-6 space-y-4">
          <h2 className="font-display text-lg font-bold">User Accounts</h2>
          <div className="space-y-2.5">
            {state.users.map((u) => (
              <div key={u.id} className="surface-alt px-4 py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">
                    {u.name}{' '}
                    <span className="text-[11px] font-normal capitalize" style={{ color: 'var(--text-muted)' }}>
                      · {u.role}{u.isDemo ? ' · Demo' : ''}
                    </span>
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{u.email} · Lv {u.level} · {u.xp} XP</p>
                </div>
                <button
                  type="button"
                  disabled={u.id === state.currentUserId}
                  onClick={() => deleteUser(u.id)}
                  className="p-2 rounded-lg border text-xs disabled:opacity-35"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--status-alert)' }}
                  aria-label={`Remove ${u.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Subjects & Rescue Thresholds */}
        <div className="lg:col-span-5 space-y-5">
          <div className="surface-card p-6 space-y-4">
            <h2 className="font-display text-lg font-bold">Enabled Subjects</h2>
            {(['physics', 'chemistry', 'mathematics'] as const).map((subj) => (
              <label key={subj} className="flex items-center justify-between text-sm cursor-pointer">
                <span className="capitalize">
                  {subj} ({SYLLABUS_COUNTS[subj]} topics)
                </span>
                <input
                  type="checkbox"
                  checked={state.enabledSubjects[subj]}
                  onChange={() => toggleSubjectEnabled(subj)}
                  className="w-4 h-4 accent-sky-400"
                />
              </label>
            ))}
          </div>

          <div className="surface-card p-6 space-y-4">
            <h2 className="font-display text-lg font-bold">AI Rescue Engine Thresholds</h2>
            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span>Consecutive Wrong Trigger</span>
                  <strong className="font-mono-num">{state.platformSettings.rescueTriggerWrongCount}</strong>
                </div>
                <input
                  type="range"
                  min={2}
                  max={5}
                  value={state.platformSettings.rescueTriggerWrongCount}
                  onChange={(e) =>
                    updatePlatformSettings({ rescueTriggerWrongCount: Number(e.target.value) })
                  }
                  className="w-full accent-sky-400"
                />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span>Accuracy Threshold (%)</span>
                  <strong className="font-mono-num">{state.platformSettings.rescueTriggerAccuracyPct}%</strong>
                </div>
                <input
                  type="range"
                  min={40}
                  max={75}
                  step={5}
                  value={state.platformSettings.rescueTriggerAccuracyPct}
                  onChange={(e) =>
                    updatePlatformSettings({ rescueTriggerAccuracyPct: Number(e.target.value) })
                  }
                  className="w-full accent-sky-400"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Games toggle matrix */}
      <div className="surface-card p-6 space-y-4">
        <h2 className="font-display text-lg font-bold">Game Modules ({GAMES.length})</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {GAMES.map((g) => {
            const enabled = state.platformSettings.enabledGames[g.id] ?? true;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => toggleGame(g.id)}
                className="surface-alt p-4 text-left flex items-center justify-between gap-2 transition-colors"
                style={{ borderColor: enabled ? 'var(--accent)' : 'var(--border-subtle)' }}
              >
                <div>
                  <p className="text-sm font-semibold">{g.title}</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{g.planetName}</p>
                </div>
                <span
                  className="text-[11px] font-semibold"
                  style={{ color: enabled ? 'var(--status-ok)' : 'var(--text-muted)' }}
                >
                  {enabled ? 'Active' : 'Off'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const THEME_OPTIONS: Array<{ id: ThemeId; name: string; desc: string; swatch: string }> = [
  { id: 'space', name: 'Space Adventure', desc: 'Deep navy, cyan & violet (default)', swatch: 'linear-gradient(135deg, #060b1c, #38bdf8, #a78bfa)' },
  { id: 'cyber', name: 'Cyber Gaming', desc: 'Obsidian, teal & magenta energy', swatch: 'linear-gradient(135deg, #070d14, #2dd4bf, #f472b6)' },
  { id: 'colorful', name: 'Colorful Education', desc: 'Warm studio tones & bright accents', swatch: 'linear-gradient(135deg, #1d1a36, #fb923c, #38bdf8)' },
  { id: 'premium', name: 'Premium Gaming', desc: 'Charcoal slate & gold highlights', swatch: 'linear-gradient(135deg, #0c0d10, #eab308, #94a3b8)' },
];

export function SettingsPage() {
  const { state, updatePreferences, resetDemoData } = useApp();
  const prefs = state.preferences;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
          <Settings className="w-3.5 h-3.5" /> Personalization & Accessibility
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight mt-1">Settings & Themes</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Preferences are saved automatically in your browser.
        </p>
      </div>

      {/* 4 Themes */}
      <div className="surface-card p-6 space-y-4">
        <h2 className="font-display text-lg font-bold">Visual Theme</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {THEME_OPTIONS.map((t) => {
            const active = prefs.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => updatePreferences({ theme: t.id })}
                className="surface-alt p-4 text-left space-y-3 transition-all"
                style={{
                  borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                  boxShadow: active ? '0 0 0 1px var(--accent)' : undefined,
                }}
              >
                <div className="h-12 rounded-xl" style={{ background: t.swatch }} />
                <div>
                  <p className="font-semibold text-sm">{t.name}</p>
                  <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{t.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Appearance & Language */}
        <div className="surface-card p-6 space-y-5">
          <h2 className="font-display text-lg font-bold flex items-center gap-2">
            <Globe className="w-4 h-4" style={{ color: 'var(--accent)' }} /> Appearance & Language
          </h2>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Appearance Mode</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Switch between dark and light palettes</p>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => updatePreferences({ mode: 'dark' })}
                className="px-3 py-1.5 rounded-lg text-xs border flex items-center gap-1"
                style={{
                  borderColor: prefs.mode === 'dark' ? 'var(--accent)' : 'var(--border-subtle)',
                  backgroundColor: prefs.mode === 'dark' ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                }}
              >
                <Moon className="w-3.5 h-3.5" /> Dark
              </button>
              <button
                type="button"
                onClick={() => updatePreferences({ mode: 'light' })}
                className="px-3 py-1.5 rounded-lg text-xs border flex items-center gap-1"
                style={{
                  borderColor: prefs.mode === 'light' ? 'var(--accent)' : 'var(--border-subtle)',
                  backgroundColor: prefs.mode === 'light' ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                }}
              >
                <Sun className="w-3.5 h-3.5" /> Light
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Interface Language</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Supports English and Telugu (తెలుగు)</p>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => updatePreferences({ language: 'en' })}
                className="px-3 py-1.5 rounded-lg text-xs border"
                style={{
                  borderColor: prefs.language === 'en' ? 'var(--accent)' : 'var(--border-subtle)',
                  backgroundColor: prefs.language === 'en' ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                }}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => updatePreferences({ language: 'te' })}
                className="px-3 py-1.5 rounded-lg text-xs border"
                style={{
                  borderColor: prefs.language === 'te' ? 'var(--accent)' : 'var(--border-subtle)',
                  backgroundColor: prefs.language === 'te' ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                }}
              >
                తెలుగు
              </button>
            </div>
          </div>
        </div>

        {/* Accessibility */}
        <div className="surface-card p-6 space-y-4">
          <h2 className="font-display text-lg font-bold flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4" style={{ color: 'var(--accent)' }} /> Accessibility & Audio
          </h2>
          <div className="flex items-center justify-between">
            <span className="text-sm">Text Size</span>
            <div className="flex gap-1.5">
              {(['normal', 'large', 'xl'] as TextSizeId[]).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => updatePreferences({ textSize: size })}
                  className="px-3 py-1.5 rounded-lg text-xs border"
                  style={{
                    borderColor: prefs.textSize === size ? 'var(--accent)' : 'var(--border-subtle)',
                    backgroundColor: prefs.textSize === size ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                  }}
                >
                  {size === 'xl' ? 'XL' : size === 'large' ? 'Large' : 'Normal'}
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span>High Contrast Borders</span>
            <input
              type="checkbox"
              checked={prefs.highContrast}
              onChange={(e) => updatePreferences({ highContrast: e.target.checked })}
              className="w-4 h-4 accent-sky-400"
            />
          </label>
          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span>Reduced Motion</span>
            <input
              type="checkbox"
              checked={prefs.reducedMotion}
              onChange={(e) => updatePreferences({ reducedMotion: e.target.checked })}
              className="w-4 h-4 accent-sky-400"
            />
          </label>
          <div className="flex items-center justify-between">
            <span className="text-sm">Game Sound Effects</span>
            <button
              type="button"
              onClick={() => updatePreferences({ muted: !prefs.muted })}
              className="btn-secondary px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5"
            >
              {prefs.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              {prefs.muted ? 'Muted' : 'Sound On'}
            </button>
          </div>
        </div>
      </div>

      <div className="surface-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-bold">Reset Local Demo Workspace</h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Restores all synthetic demo accounts, missions, events, and preferences to their initial state.
          </p>
        </div>
        <button
          type="button"
          onClick={resetDemoData}
          className="btn-secondary px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
        </button>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="space-y-6">
      <div className="surface-card overflow-hidden">
        <div className="relative h-52 sm:h-64 w-full overflow-hidden">
          <img
            src="/src/assets/images/banner_space_observatory_1797965559661.jpg"
            alt="EduPlay AI Space Observatory"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8"
            style={{ background: 'linear-gradient(180deg, rgba(6,11,28,0.18) 0%, rgba(6,11,28,0.88) 100%)' }}
          >
            <p className="text-xs font-semibold text-sky-300 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5" /> About EduPlay AI
            </p>
            <h1 className="font-display text-3xl font-bold text-white mt-1">
              EduPlay AI – Level Up Every Learner
            </h1>
            <p className="text-sm text-slate-200 mt-1">
              Explore knowledge. Complete missions. Level up your mind.
            </p>
          </div>
        </div>

        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold">Core Architecture</h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              One shared Sense → Analyse → Adapt → Motivate learning engine collects accuracy, response time, attempts, and hint usage across all 8 educational games and all {SYLLABUS_COUNTS.total} interactive syllabus labs ({SYLLABUS_COUNTS.physics} Physics, {SYLLABUS_COUNTS.chemistry} Chemistry, {SYLLABUS_COUNTS.mathematics} Mathematics).
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold">Transparent AI Prototype</h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Demo accounts, mastery scores, and teacher support indicators are transparent rule-based prototype estimates clearly labeled for review—never validated academic diagnoses. When connected to a server-side key, live explanations and question generation enhance the Space Mentor.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" style={{ color: 'var(--accent)' }} /> Inclusive by Design
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Built with four visual themes, dark and light modes, English and Telugu localization, scalable text sizing, high contrast borders, reduced motion support, and downloadable PDF/CSV progress passports.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

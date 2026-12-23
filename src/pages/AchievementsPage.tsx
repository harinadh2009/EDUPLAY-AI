import React, { useMemo } from 'react';
import { Award, Flame, Lock, Sparkles, Trophy, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { calculateLevelFromXp, evaluateAchievements } from '../engine/learningEngine';

export function AchievementsPage() {
  const { state, currentUser, setRoute } = useApp();
  const user = currentUser ?? state.users.find((u) => u.id === 'student-c') ?? state.users[0];

  const levelInfo = calculateLevelFromXp(user.xp);
  const userTopicGames = state.topicGameProgress?.[user.id];
  const achievements = useMemo(
    () => evaluateAchievements(user, state.events, state.sessions, state.rescueMissions, userTopicGames),
    [user, state.events, state.sessions, state.rescueMissions, userTopicGames],
  );

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const totalBonusXp = achievements.filter((a) => a.unlocked).reduce((acc, a) => acc + a.xpBonus, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
            <Trophy className="w-3.5 h-3.5" /> Smart Reward System
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-1">
            Achievements & Badges
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Rewards celebrate consistent effort, comeback rescues, and multi-subject mastery.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRoute('passport')}
          className="btn-secondary px-4 py-2 rounded-xl text-xs"
        >
          View Progress Passport
        </button>
      </div>

      {/* Level progress banner */}
      <div className="surface-card p-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-7 space-y-2.5">
          <p className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
            Level {levelInfo.level} Explorer · {user.name}
          </p>
          <h2 className="font-display text-2xl font-bold font-mono-num">
            {user.xp.toLocaleString()} Galactic XP
          </h2>
          <div className="h-3 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-surface-alt)' }}>
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${levelInfo.progressPct}%`,
                background: 'linear-gradient(90deg, var(--accent), var(--accent-secondary))',
              }}
            />
          </div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {levelInfo.currentXp} / {levelInfo.nextLevelXp} XP toward Level {levelInfo.level + 1} ({levelInfo.progressPct}%)
          </p>
        </div>
        <div className="md:col-span-5 grid grid-cols-3 gap-3 text-center">
          <div className="surface-alt p-3">
            <Award className="w-5 h-5 mx-auto mb-1" style={{ color: 'var(--status-ok)' }} />
            <p className="font-mono-num text-lg font-bold">{unlockedCount}/{achievements.length}</p>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Unlocked</p>
          </div>
          <div className="surface-alt p-3">
            <Flame className="w-5 h-5 mx-auto mb-1" style={{ color: 'var(--status-warn)' }} />
            <p className="font-mono-num text-lg font-bold">{user.streak}d</p>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Streak</p>
          </div>
          <div className="surface-alt p-3">
            <Zap className="w-5 h-5 mx-auto mb-1" style={{ color: 'var(--accent)' }} />
            <p className="font-mono-num text-lg font-bold">+{totalBonusXp}</p>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Bonus XP</p>
          </div>
        </div>
      </div>

      {/* Achievement cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {achievements.map((badge) => (
          <div
            key={badge.id}
            className="surface-card p-5 flex flex-col gap-3 transition-all"
            style={{
              opacity: badge.unlocked ? 1 : 0.72,
              borderColor: badge.unlocked ? 'var(--accent)' : 'var(--border-subtle)',
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: badge.unlocked ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                  color: badge.unlocked ? 'var(--accent)' : 'var(--text-muted)',
                }}
              >
                {badge.unlocked ? <Sparkles className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
              </div>
              <span
                className="text-[11px] font-mono-num font-semibold"
                style={{ color: badge.unlocked ? 'var(--status-ok)' : 'var(--text-muted)' }}
              >
                +{badge.xpBonus} XP
              </span>
            </div>
            <div>
              <h3 className="font-display text-base font-bold">
                {state.preferences.language === 'te' ? badge.teluguTitle : badge.title}
              </h3>
              <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {badge.description}
              </p>
            </div>
            <div className="mt-auto pt-2 border-t flex items-center justify-between text-[11px]" style={{ borderColor: 'var(--border-subtle)' }}>
              <span className="capitalize" style={{ color: 'var(--text-muted)' }}>{badge.category}</span>
              <span className="font-mono-num font-semibold" style={{ color: badge.unlocked ? 'var(--status-ok)' : 'var(--text-secondary)' }}>
                {badge.unlocked ? 'Earned' : badge.thresholdLabel}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

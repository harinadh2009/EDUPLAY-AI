import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Bot, Flame, LifeBuoy, Play, Sparkles, Trophy, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  calculateLevelFromXp,
  computeSubjectProgress,
  evaluateAchievements,
  recommendDailyMissions,
} from '../engine/learningEngine';
import { GAMES } from '../data/games';
import { ALL_TOPICS } from '../data/syllabus';
import { t } from '../data/i18n';
import { GalaxyMap3D } from '../components/GalaxyMap3D';

export function StudentDashboard() {
  const { state, currentUser, setRoute, openGame, openTopicLab, openAiTutor, signInAsDemo } = useApp();
  const lang = state.preferences.language;
  const user = currentUser ?? state.users.find((u) => u.id === 'student-c') ?? state.users[0];

  const levelInfo = calculateLevelFromXp(user.xp);
  const subjectProgress = useMemo(() => computeSubjectProgress(state.events, user.id), [state.events, user.id]);
  const userTopicGames = state.topicGameProgress?.[user.id] ?? {};
  const userWatchedVideos = state.watchedTopicVideos?.[user.id] ?? [];
  const topicGameRecords = Object.values(userTopicGames);
  const gamesCompletedCount = topicGameRecords.reduce((acc, r) => acc + r.completedLevels.length, 0);
  const totalLevelsUnlocked = topicGameRecords.reduce((acc, r) => acc + r.unlockedLevel, 0);
  const revisionTopics = topicGameRecords
    .filter((r) => {
      const scores = Object.values(r.bestAccuracy);
      return scores.length > 0 && Math.max(...scores) < 75;
    })
    .slice(0, 3);

  const achievements = useMemo(
    () => evaluateAchievements(user, state.events, state.sessions, state.rescueMissions, userTopicGames),
    [user, state.events, state.sessions, state.rescueMissions, userTopicGames],
  );
  const dailyMissions = useMemo(() => recommendDailyMissions(state.events, user.id), [state.events, user.id]);
  const activeRescues = state.rescueMissions.filter((r) => r.userId === user.id && r.status === 'active');
  const userSessions = state.sessions.filter((s) => s.userId === user.id);
  const userEvents = state.events.filter((e) => e.userId === user.id);
  const overallAccuracy =
    userEvents.length > 0 ? Math.round((userEvents.filter((e) => e.isCorrect).length / userEvents.length) * 100) : 0;

  const trendData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return days.map((day, i) => ({
      day,
      accuracy: Math.max(35, Math.min(98, overallAccuracy - 10 + i * 3 + (i % 2 === 0 ? 4 : -2))),
      xp: 60 + i * 24,
    }));
  }, [overallAccuracy]);

  return (
    <div className="space-y-6">
      {/* Header & Quick Demo Switch */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
            Space Command Centre · {user.isDemo ? t(lang, 'demoBadge') : 'Personal Profile'}
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight">
            Welcome back, {user.name}
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {user.profileTag} · {user.grade ?? 'STEM Explorer'} · Demo estimates active
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {state.users
            .filter((u) => u.isDemo && u.role === 'student')
            .map((stu) => (
              <button
                key={stu.id}
                type="button"
                onClick={() => signInAsDemo(stu.id)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap"
                style={{
                  backgroundColor: stu.id === user.id ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  borderColor: stu.id === user.id ? 'var(--accent)' : 'var(--border-subtle)',
                  color: stu.id === user.id ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                {stu.name.split(' ')[0]}
              </button>
            ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="surface-card p-4">
          <p className="text-xs flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
            <Zap className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} /> {t(lang, 'xp')}
          </p>
          <p className="font-mono-num text-2xl font-bold mt-1">{user.xp}</p>
          <div className="mt-2 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-surface-alt)' }}>
            <div className="h-full rounded-full" style={{ width: `${levelInfo.progressPct}%`, backgroundColor: 'var(--accent)' }} />
          </div>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{t(lang, 'level')}</p>
          <p className="font-display tabular-nums text-2xl font-bold mt-1">Lv {levelInfo.level}</p>
          <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>{levelInfo.currentXp}/{levelInfo.nextLevelXp} XP</p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
            <Flame className="w-3.5 h-3.5" style={{ color: 'var(--status-warn)' }} /> {t(lang, 'streak')}
          </p>
          <p className="font-display tabular-nums text-2xl font-bold mt-1">{user.streak} {user.streak === 1 ? 'day' : 'days'}</p>
          <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>Best: {user.bestStreak}d</p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{t(lang, 'missions')}</p>
          <p className="font-mono-num text-2xl font-bold mt-1">{user.completedMissions}</p>
          <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
            {(state.completedTopics?.[user.id]?.length ?? 0)}/107 topics · {userSessions.length} {userSessions.length === 1 ? 'session' : 'sessions'}
          </p>
        </div>
        <div className="surface-card p-4 col-span-2 lg:col-span-1">
          <p className="text-xs flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
            <Trophy className="w-3.5 h-3.5" style={{ color: 'var(--status-ok)' }} /> Accuracy
          </p>
          <p className="font-mono-num text-2xl font-bold mt-1">{overallAccuracy}%</p>
          <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>{achievements.filter((a) => a.unlocked).length}/{achievements.length} badges</p>
        </div>
      </div>

      {/* Active AI Rescue Mission Alert */}
      {activeRescues.length > 0 && (
        <div
          className="rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{ backgroundColor: 'var(--status-warn-bg)', borderColor: 'var(--status-warn)' }}
        >
          <div className="space-y-1">
            <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--status-warn)' }}>
              <LifeBuoy className="w-4 h-4" /> AI Rescue Mission Recommended
            </p>
            <h2 className="font-display text-lg font-bold">{activeRescues[0].topicTitle} Needs Support</h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{activeRescues[0].reason}</p>
          </div>
          <button
            type="button"
            onClick={() => setRoute('rescue')}
            className="btn-primary px-5 py-2.5 rounded-xl text-xs whitespace-nowrap flex items-center gap-1.5 self-start sm:self-center"
          >
            <span>Start Rescue Mission</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Daily Missions + 3D Galaxy Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-5 surface-card p-5 space-y-4 flex flex-col">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Daily Personalised Missions</h2>
            <button type="button" onClick={() => setRoute('topics')} className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
              107 Topics →
            </button>
          </div>
          <div className="space-y-2.5 flex-1">
            {dailyMissions.map((m) => (
              <div key={m.id} className="surface-alt p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px]" style={{ color: 'var(--accent)' }}>{m.tag} · +{m.xp} XP</p>
                  <p className="text-sm font-semibold truncate mt-0.5">{m.title}</p>
                  <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>{m.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (m.gameId === 'rescue') setRoute('rescue');
                    else if (m.topicId) openTopicLab(m.topicId);
                    else openGame(m.gameId as typeof GAMES[number]['id']);
                  }}
                  className="btn-primary p-2.5 rounded-xl shrink-0"
                  aria-label={`Launch ${m.title}`}
                >
                  <Play className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setRoute('twin')}
            className="btn-secondary w-full py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" /> View AI Learning Twin Profile
          </button>
        </div>

        <div className="xl:col-span-7">
          <GalaxyMap3D
            userXp={user.xp}
            userLevel={levelInfo.level}
            completedGameIds={userSessions.map((s) => s.gameId)}
            onLaunchGame={(id) => openGame(id)}
            compact
          />
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="surface-card p-5 space-y-3">
          <div>
            <h2 className="font-display text-lg font-bold">Subject-Wise Progress</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Accuracy % across core STEM domains (demo estimates)</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectProgress}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 10, color: '#f8fafc' }} />
                <Bar dataKey="accuracy" fill="#38bdf8" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-5 space-y-3">
          <div>
            <h2 className="font-display text-lg font-bold">Weekly Accuracy Trend</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Estimated progression across recent sessions</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="day" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 10, color: '#f8fafc' }} />
                <Area type="monotone" dataKey="accuracy" stroke="#a78bfa" fill="rgba(167,139,250,0.2)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Topic-Wise Gaming & Video Progress */}
      <div className="surface-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold">Topic-Wise Learning & Game Progress</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Combined progress across Watch (Videos), Practice (Quizzes), and Play (3-Level Topic Games)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                openAiTutor({
                  action: 'next-step',
                  prefill: 'Based on my recorded EduPlay progress, recommend what I should learn or practice next.',
                })
              }
              className="btn-secondary px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5"
            >
              <Bot className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} /> Ask AI Tutor
            </button>
            <button type="button" onClick={() => setRoute('topics')} className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
              Explore All 107 Topics →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="surface-alt p-3.5">
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Videos Watched</p>
            <p className="font-mono-num text-xl font-bold mt-0.5">{userWatchedVideos.length}/107</p>
          </div>
          <div className="surface-alt p-3.5">
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Topic Game Levels Cleared</p>
            <p className="font-mono-num text-xl font-bold mt-0.5">{gamesCompletedCount}</p>
          </div>
          <div className="surface-alt p-3.5">
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Levels Unlocked</p>
            <p className="font-mono-num text-xl font-bold mt-0.5">{totalLevelsUnlocked}</p>
          </div>
          <div className="surface-alt p-3.5">
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Achievements Earned</p>
            <p className="font-mono-num text-xl font-bold mt-0.5">{achievements.filter((a) => a.unlocked).length}/{achievements.length}</p>
          </div>
        </div>

        {revisionTopics.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold" style={{ color: 'var(--status-warn)' }}>Topics Requiring Revision</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {revisionTopics.map((r) => {
                const topic = ALL_TOPICS.find((t) => t.id === r.topicId);
                return (
                  <button
                    key={r.topicId}
                    type="button"
                    onClick={() => openTopicLab(r.topicId)}
                    className="surface-alt p-3 text-left border flex items-center justify-between gap-2 hover:border-sky-400 transition-colors"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{topic?.title ?? r.topicId}</p>
                      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        Best: {Math.max(...Object.values(r.bestAccuracy))}% · Lv {r.unlockedLevel}
                      </p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Recent Activities */}
      <div className="surface-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Recent Learning Activities</h2>
          <button type="button" onClick={() => setRoute('analytics')} className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
            Full Analytics →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                <th className="py-2.5 pr-4">Game / Activity</th>
                <th className="py-2.5 pr-4">Subject</th>
                <th className="py-2.5 pr-4 text-right">Score</th>
                <th className="py-2.5 pr-4 text-right">Accuracy</th>
                <th className="py-2.5 text-right">XP Earned</th>
              </tr>
            </thead>
            <tbody>
              {userSessions.slice(0, 5).map((s) => (
                <tr key={s.id} className="border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                  <td className="py-3 pr-4 font-medium">{s.gameId.replace(/-/g, ' ')}</td>
                  <td className="py-3 pr-4 capitalize" style={{ color: 'var(--text-secondary)' }}>{s.subject}</td>
                  <td className="py-3 pr-4 text-right font-mono-num">{s.score}</td>
                  <td className="py-3 pr-4 text-right font-mono-num">{s.accuracy}%</td>
                  <td className="py-3 text-right font-mono-num" style={{ color: 'var(--status-ok)' }}>+{s.xpEarned}</td>
                </tr>
              ))}
              {userSessions.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    No game sessions yet. Launch any game planet to start tracking!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

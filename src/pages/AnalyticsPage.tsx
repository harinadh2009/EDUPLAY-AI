import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Download, FileSpreadsheet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  computeSubjectProgress,
  computeSupportCategory,
  computeTopicMasteries,
  evaluateAchievements,
} from '../engine/learningEngine';
import { exportClassCsv, exportStudentPassportPdf } from '../utils/exportPdf';

export function AnalyticsPage() {
  const { state, currentUser, openTopicLab } = useApp();
  const user = currentUser ?? state.users.find((u) => u.id === 'student-c') ?? state.users[0];

  const userEvents = useMemo(() => state.events.filter((e) => e.userId === user.id), [state.events, user.id]);
  const userSessions = useMemo(() => state.sessions.filter((s) => s.userId === user.id), [state.sessions, user.id]);
  const subjectProgress = useMemo(() => computeSubjectProgress(state.events, user.id), [state.events, user.id]);
  const masteries = useMemo(() => computeTopicMasteries(state.events, user.id), [state.events, user.id]);
  const support = useMemo(() => computeSupportCategory(state.events, user.id), [state.events, user.id]);
  const achievements = useMemo(
    () => evaluateAchievements(user, state.events, state.sessions, state.rescueMissions),
    [user, state.events, state.sessions, state.rescueMissions],
  );

  // Rolling accuracy trend across recorded events
  const accuracyTrend = useMemo(() => {
    const sorted = [...userEvents].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    let correct = 0;
    return sorted.map((ev, i) => {
      if (ev.isCorrect) correct += 1;
      return {
        attempt: `#${i + 1}`,
        accuracy: Math.round((correct / (i + 1)) * 100),
        responseSec: ev.responseTimeSec,
      };
    });
  }, [userEvents]);

  const sessionTrend = useMemo(() => {
    return [...userSessions]
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
      .map((s, i) => ({
        session: `S${i + 1}`,
        xp: s.xpEarned,
        accuracy: s.accuracy,
        hints: s.hintsUsed,
      }));
  }, [userSessions]);

  const totalHints = userEvents.reduce((acc, e) => acc + e.hintsUsed, 0);
  const avgTime = userEvents.length
    ? Math.round((userEvents.reduce((acc, e) => acc + e.responseTimeSec, 0) / userEvents.length) * 10) / 10
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
            <BarChart3 className="w-3.5 h-3.5" /> Performance Intelligence · Rule-Based Demo Estimates
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-1">
            Learning Analytics — {user.name}
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Aggregated telemetry across all 8 games, 107 syllabus topic labs, and AI Rescue Missions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportStudentPassportPdf(user, masteries, achievements, userSessions)}
            className="btn-primary px-4 py-2 rounded-xl text-xs flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export PDF
          </button>
          <button
            type="button"
            onClick={() => exportClassCsv([user], state.events)}
            className="btn-secondary px-4 py-2 rounded-xl text-xs flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Recorded Responses', value: userEvents.length, sub: `${userSessions.length} game sessions` },
          { label: 'Overall Accuracy', value: `${support.accuracy}%`, sub: support.category },
          { label: 'Avg Response Time', value: `${avgTime}s`, sub: 'Per question attempt' },
          { label: 'Total Hints Used', value: totalHints, sub: `${support.hintRate} avg per question` },
        ].map((kpi) => (
          <div key={kpi.label} className="surface-card p-5 space-y-1">
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>{kpi.label}</p>
            <p className="font-mono-num text-2xl font-bold">{kpi.value}</p>
            <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="surface-card p-6 space-y-3">
          <h2 className="font-display text-lg font-bold">Subject Mastery & Accuracy</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectProgress}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 10 }} />
                <Legend />
                <Bar dataKey="accuracy" name="Accuracy %" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="mastery" name="Mastery Score" fill="#a78bfa" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-6 space-y-3">
          <h2 className="font-display text-lg font-bold">Cumulative Accuracy Trend</h2>
          <div className="h-64">
            {accuracyTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={accuracyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                  <XAxis dataKey="attempt" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 10 }} />
                  <Line type="monotone" dataKey="accuracy" name="Accuracy %" stroke="#34d399" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs" style={{ color: 'var(--text-muted)' }}>
                Play a game to populate your accuracy curve.
              </div>
            )}
          </div>
        </div>

        <div className="surface-card p-6 space-y-3">
          <h2 className="font-display text-lg font-bold">XP Earned Across Sessions</h2>
          <div className="h-64">
            {sessionTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sessionTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                  <XAxis dataKey="session" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 10 }} />
                  <Area type="monotone" dataKey="xp" name="XP Earned" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.22} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs" style={{ color: 'var(--text-muted)' }}>
                Complete a mission session to inspect XP growth.
              </div>
            )}
          </div>
        </div>

        <div className="surface-card p-6 space-y-3">
          <h2 className="font-display text-lg font-bold">Balanced Skill Radar</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={subjectProgress}>
                <PolarGrid stroke="rgba(148,163,184,0.28)" />
                <PolarAngleAxis dataKey="label" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                <Radar name="Mastery" dataKey="mastery" stroke="#a78bfa" fill="#a78bfa" fillOpacity={0.28} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 10 }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Topic-level table */}
      <div className="surface-card p-6 space-y-4">
        <h2 className="font-display text-lg font-bold">Topic-by-Topic Breakdown</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b text-xs" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                <th className="py-2.5 pr-4">Topic</th>
                <th className="py-2.5 pr-4">Subject</th>
                <th className="py-2.5 pr-4">Attempts</th>
                <th className="py-2.5 pr-4">Accuracy</th>
                <th className="py-2.5 pr-4">Hints</th>
                <th className="py-2.5 pr-4">Avg Time</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {masteries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    No topic attempts recorded yet.
                  </td>
                </tr>
              ) : (
                masteries.map((m) => (
                  <tr key={m.topicId} className="border-b last:border-b-0" style={{ borderColor: 'var(--border-subtle)' }}>
                    <td className="py-3 pr-4 font-medium">{m.topicTitle}</td>
                    <td className="py-3 pr-4 capitalize" style={{ color: 'var(--text-secondary)' }}>{m.subject}</td>
                    <td className="py-3 pr-4 font-mono-num">{m.attempts}</td>
                    <td className="py-3 pr-4 font-mono-num" style={{ color: m.accuracy >= 75 ? 'var(--status-ok)' : m.accuracy >= 58 ? 'var(--status-warn)' : 'var(--status-alert)' }}>
                      {m.accuracy}%
                    </td>
                    <td className="py-3 pr-4 font-mono-num">{m.hintsUsed}</td>
                    <td className="py-3 pr-4 font-mono-num">{m.avgResponseSec}s</td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openTopicLab(m.topicId)}
                        className="btn-secondary px-3 py-1 rounded-lg text-xs"
                      >
                        Open Lab
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

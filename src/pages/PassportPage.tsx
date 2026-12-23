import React, { useMemo } from 'react';
import { Award, Download, Printer, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  computeSubjectProgress,
  computeSupportCategory,
  computeTopicMasteries,
  evaluateAchievements,
} from '../engine/learningEngine';
import { exportStudentPassportPdf } from '../utils/exportPdf';

export function PassportPage() {
  const { state, currentUser } = useApp();
  const user = currentUser ?? state.users.find((u) => u.id === 'student-c') ?? state.users[0];

  const userSessions = useMemo(() => state.sessions.filter((s) => s.userId === user.id), [state.sessions, user.id]);
  const masteries = useMemo(() => computeTopicMasteries(state.events, user.id), [state.events, user.id]);
  const subjects = useMemo(() => computeSubjectProgress(state.events, user.id), [state.events, user.id]);
  const support = useMemo(() => computeSupportCategory(state.events, user.id), [state.events, user.id]);
  const achievements = useMemo(
    () => evaluateAchievements(user, state.events, state.sessions, state.rescueMissions),
    [user, state.events, state.sessions, state.rescueMissions],
  );

  const unlockedBadges = achievements.filter((a) => a.unlocked);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
            <ShieldCheck className="w-3.5 h-3.5" /> Shareable Learning Record
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-1">
            Learning Progress Passport
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Download a real PDF report or print a clean snapshot of progress across STEM missions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportStudentPassportPdf(user, masteries, achievements, userSessions)}
            className="btn-primary px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Download PDF Passport
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-secondary px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" /> Print View
          </button>
        </div>
      </div>

      {/* Printable Passport Sheet */}
      <div className="surface-card overflow-hidden">
        <div
          className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{
            background: 'linear-gradient(125deg, #0b1533 0%, #172756 58%, #1e1b4b 100%)',
            color: '#f8fafc',
          }}
        >
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center font-display text-2xl font-bold border border-sky-300/35 bg-sky-400/15 text-sky-200">
              {user.avatarInitials}
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-sky-300 font-semibold">
                EduPlay AI · Digital Progress Passport
              </p>
              <h2 className="font-display text-2xl font-bold mt-0.5">{user.name}</h2>
              <p className="text-xs text-slate-300 mt-0.5">
                {user.grade ?? 'STEM Explorer'} · Level {user.level} · {user.xp.toLocaleString()} XP · {user.streak}-day streak
              </p>
            </div>
          </div>
          <div className="text-left sm:text-right text-xs text-sky-200 space-y-1">
            <p className="font-semibold">{user.isDemo ? 'Synthetic Demo Profile' : 'Active Learner Profile'}</p>
            <p className="text-slate-300">Issued {new Date().toLocaleDateString()}</p>
            <p className="font-mono-num">Accuracy: {support.accuracy}%</p>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Subject overview */}
          <div className="space-y-3">
            <h3 className="font-display text-lg font-bold">Domain Mastery Snapshot</h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {subjects.map((s) => (
                <div key={s.subject} className="surface-alt p-4 space-y-1.5">
                  <p className="text-xs font-semibold">{s.label}</p>
                  <p className="font-mono-num text-xl font-bold">{s.accuracy}%</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Mastery {s.mastery}/100 · {s.topicsTouched}/{s.totalTopics} topics
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Top practiced topics */}
          <div className="space-y-3">
            <h3 className="font-display text-lg font-bold">Verified Topic History</h3>
            {masteries.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Complete a topic lab or game session to add entries.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {masteries.slice(0, 8).map((m) => (
                  <div key={m.topicId} className="surface-alt px-4 py-3 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-semibold text-sm">{m.topicTitle}</p>
                      <p className="capitalize" style={{ color: 'var(--text-muted)' }}>{m.subject} · {m.attempts} tries · {m.hintsUsed} hints</p>
                    </div>
                    <span className="font-mono-num font-bold" style={{ color: m.accuracy >= 75 ? 'var(--status-ok)' : m.accuracy >= 58 ? 'var(--status-warn)' : 'var(--status-alert)' }}>
                      {m.accuracy}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Earned Badges */}
          <div className="space-y-3">
            <h3 className="font-display text-lg font-bold">Earned Achievements ({unlockedBadges.length})</h3>
            {unlockedBadges.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Badges appear here automatically as you complete missions.</p>
            ) : (
              <div className="flex flex-wrap gap-2.5">
                {unlockedBadges.map((b) => (
                  <div key={b.id} className="surface-alt px-3.5 py-2 flex items-center gap-2 text-xs">
                    <Award className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                    <span className="font-semibold">{b.title}</span>
                    <span className="font-mono-num" style={{ color: 'var(--text-muted)' }}>+{b.xpBonus} XP</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <p className="text-[11px] pt-4 border-t" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
            Transparency Notice: Mastery metrics and support cues in this passport are transparent rule-based demo estimates calculated from gameplay telemetry, not validated academic diagnoses.
          </p>
        </div>
      </div>
    </div>
  );
}

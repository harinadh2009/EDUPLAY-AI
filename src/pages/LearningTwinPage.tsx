import React, { useMemo } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  computeSubjectProgress,
  computeSupportCategory,
  computeTopicMasteries,
  suggestAdaptiveDifficulty,
} from '../engine/learningEngine';

export function LearningTwinPage() {
  const { state, currentUser, openTopicLab, setRoute } = useApp();
  const user = currentUser ?? state.users.find((u) => u.id === 'student-c') ?? state.users[0];

  const subjectProgress = useMemo(() => computeSubjectProgress(state.events, user.id), [state.events, user.id]);
  const masteries = useMemo(() => computeTopicMasteries(state.events, user.id), [state.events, user.id]);
  const support = useMemo(() => computeSupportCategory(state.events, user.id), [state.events, user.id]);

  const strengths = masteries.filter((m) => m.accuracy >= 75);
  const weakAreas = masteries.filter((m) => m.accuracy < 65);
  const recommendedDiff = suggestAdaptiveDifficulty(support.accuracy);

  const radarData = subjectProgress.map((s) => ({
    subject: s.label,
    mastery: s.mastery || s.accuracy,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
            <Sparkles className="w-3.5 h-3.5" /> Digital Learning Profile (Demo Estimate)
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-1">
            AI Learning Twin — {user.name}
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Automatically evolves every time {user.name} completes a game, topic lab, or AI Rescue Mission.
          </p>
        </div>
        <div className="surface-alt px-4 py-2.5 text-xs">
          Support Status: <strong style={{ color: support.category === 'On Track' ? 'var(--status-ok)' : support.category === 'Needs More Practice' ? 'var(--status-warn)' : 'var(--status-alert)' }}>{support.category}</strong> · Next Difficulty: <strong className="capitalize">{recommendedDiff}</strong>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6 surface-card p-6 space-y-3">
          <h2 className="font-display text-lg font-bold">Domain Mastery Radar</h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Transparent rule-based estimate blending accuracy, practice depth, and hint independence.
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(148,163,184,0.28)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Radar name="Mastery" dataKey="mastery" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.28} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 10 }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-1 gap-4">
          <div className="surface-card p-5 space-y-3">
            <h2 className="font-display text-lg font-bold" style={{ color: 'var(--status-ok)' }}>Identified Strengths</h2>
            {strengths.length > 0 ? (
              <div className="space-y-2">
                {strengths.map((s) => (
                  <div key={s.topicId} className="surface-alt px-4 py-2.5 flex items-center justify-between gap-2 text-sm">
                    <span>{s.topicTitle}</span>
                    <span className="font-mono-num text-xs font-semibold" style={{ color: 'var(--status-ok)' }}>{s.accuracy}% · {s.attempts} tries</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Complete more missions with ≥75% accuracy to highlight mastered strengths.</p>
            )}
          </div>

          <div className="surface-card p-5 space-y-3">
            <h2 className="font-display text-lg font-bold" style={{ color: 'var(--status-warn)' }}>Areas Requiring Practice</h2>
            {weakAreas.length > 0 ? (
              <div className="space-y-2">
                {weakAreas.map((w) => (
                  <div key={w.topicId} className="surface-alt px-4 py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium">{w.topicTitle}</p>
                      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{w.accuracy}% accuracy · {w.hintsUsed} hints used</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openTopicLab(w.topicId)}
                      className="btn-primary px-3 py-1.5 rounded-lg text-xs flex items-center gap-1 whitespace-nowrap"
                    >
                      Practice <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>No struggling topics detected right now. Try advanced challenges!</p>
            )}
          </div>
        </div>
      </div>

      {/* Subject Progress Bars */}
      <div className="surface-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold">Topic Coverage & Evidence Trail</h2>
          <button type="button" onClick={() => setRoute('rescue')} className="btn-secondary px-4 py-2 rounded-xl text-xs">
            Open AI Rescue Mission
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {subjectProgress.map((s) => (
            <div key={s.subject} className="surface-alt p-4 space-y-2">
              <p className="text-xs font-semibold">{s.label}</p>
              <p className="font-mono-num text-2xl font-bold">{s.accuracy}%</p>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-surface)' }}>
                <div className="h-full rounded-full" style={{ width: `${s.accuracy}%`, backgroundColor: 'var(--accent)' }} />
              </div>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {s.topicsTouched}/{s.totalTopics} topics touched · {s.attempts} attempts
              </p>
            </div>
          ))}
        </div>
        <div className="pt-2 border-t space-y-1 text-xs" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
          {support.evidence.map((ev, i) => (
            <p key={i}>• {ev}</p>
          ))}
        </div>
      </div>
    </div>
  );
}

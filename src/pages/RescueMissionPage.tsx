import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, LifeBuoy, PlayCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTopicById } from '../data/syllabus';
import { QuizChallengeRunner } from '../components/games/QuizChallengeRunner';

const RESCUE_EMBLEM = '/src/assets/images/emblem_rescue_mission_1797965558494.jpg';

const STEPS = [
  '1. Sense repeated mistakes',
  '2. Identify weak concept',
  '3. Launch mini-game practice',
  '4. Reassess & update Twin',
];

export function RescueMissionPage() {
  const {
    state,
    currentUser,
    launchRescueForTopic,
    advanceRescueMission,
    recordEvent,
    openTopicLab,
    setRoute,
    showToast,
  } = useApp();
  const user = currentUser ?? state.users.find((u) => u.id === 'student-c') ?? state.users[0];

  const userRescues = state.rescueMissions.filter((r) => r.userId === user.id);
  const active = userRescues.find((r) => r.status === 'active') ?? userRescues[0] ?? null;
  const [selectedDemoTopic, setSelectedDemoTopic] = useState<'math-quadratic' | 'phy-kinematics' | 'chem-06-equilibrium'>('math-quadratic');

  const triggerHackathonDemo = () => {
    const topic = getTopicById(selectedDemoTopic);
    const q = topic?.questions[0];
    if (q) {
      recordEvent({
        gameId: 'math-coding-quest',
        topicId: q.topicId,
        subject: q.subject,
        difficulty: q.difficulty,
        isCorrect: false,
        responseTimeSec: 18,
        attempts: 1,
        hintsUsed: 2,
        prompt: q.prompt,
      });
      recordEvent({
        gameId: 'math-coding-quest',
        topicId: q.topicId,
        subject: q.subject,
        difficulty: q.difficulty,
        isCorrect: false,
        responseTimeSec: 22,
        attempts: 2,
        hintsUsed: 3,
        prompt: q.prompt,
      });
    }
    launchRescueForTopic(
      selectedDemoTopic,
      'Live Demo Sequence: 2 consecutive incorrect answers + heavy hint usage detected (demo estimate).',
      38,
    );
    showToast(`Detected difficulty in ${topic?.title ?? selectedDemoTopic} — Rescue launched!`, 'warn');
  };

  const topicObj = active ? getTopicById(active.topicId) : undefined;
  const stageIdx = !active
    ? 0
    : active.stage === 'detected'
    ? 1
    : active.stage === 'practice'
    ? 2
    : active.stage === 'reassess'
    ? 3
    : 4;

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 flex flex-col md:flex-row md:items-center gap-6">
        <img
          src={RESCUE_EMBLEM}
          alt="AI Rescue Mission emblem"
          referrerPolicy="no-referrer"
          className="w-28 h-28 rounded-2xl object-cover shrink-0 border"
          style={{ borderColor: 'var(--border-subtle)' }}
        />
        <div className="space-y-2 flex-1">
          <p className="text-xs font-semibold" style={{ color: 'var(--status-warn)' }}>
            Standout Innovation · Hackathon Demo Flow
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight">AI Rescue Mission</h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            When repeated mistakes appear in a topic, EduPlay AI launches a guided recovery mini-game with progressive hints, mistake explanations, reassessment, and live AI Learning Twin updates.
          </p>
        </div>
      </div>

      {/* Pipeline stepper */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {STEPS.map((label, i) => {
          const done = stageIdx > i;
          return (
            <div
              key={label}
              className="surface-card p-4 border"
              style={{
                borderColor: done ? 'var(--status-ok)' : 'var(--border-subtle)',
                backgroundColor: done ? 'var(--status-ok-bg)' : 'var(--bg-surface)',
              }}
            >
              <p className="text-xs font-semibold" style={{ color: done ? 'var(--status-ok)' : 'var(--text-muted)' }}>
                {done ? 'Completed' : `Step ${i + 1}`}
              </p>
              <p className="text-sm font-medium mt-1">{label}</p>
            </div>
          );
        })}
      </div>

      {/* Instant Hackathon Demo Launcher */}
      {!active && (
        <div className="surface-card p-6 space-y-4">
          <h2 className="font-display text-xl font-bold">Start a Guided Rescue Demonstration</h2>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Simulate 2 consecutive mistakes to watch EduPlay AI automatically detect difficulty and build a rescue recovery path for {user.name}.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedDemoTopic}
              onChange={(e) => setSelectedDemoTopic(e.target.value as typeof selectedDemoTopic)}
              className="px-4 py-2.5 rounded-xl border text-sm"
              style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              <option value="math-quadratic">Mathematics: Quadratic Equations</option>
              <option value="phy-kinematics">Physics: Kinematics</option>
              <option value="chem-06-equilibrium">Chemistry: 06 Equilibrium</option>
            </select>
            <button type="button" onClick={triggerHackathonDemo} className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2">
              <PlayCircle className="w-4 h-4" /> Simulate Mistakes & Trigger Rescue
            </button>
          </div>
        </div>
      )}

      {/* Active Rescue Workflow */}
      {active && topicObj && (
        <div className="space-y-5">
          <div className="surface-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold capitalize" style={{ color: 'var(--status-warn)' }}>
                  {active.status === 'completed' ? 'Rescue Completed' : 'Active Rescue'} · {active.subject}
                </p>
                <h2 className="font-display text-2xl font-bold mt-0.5">{active.topicTitle}</h2>
                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{active.reason}</p>
              </div>
              <div className="flex items-center gap-4 text-center">
                <div className="surface-alt px-4 py-2">
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Before</p>
                  <p className="font-mono-num text-xl font-bold">{active.beforeMastery}%</p>
                </div>
                <div className="surface-alt px-4 py-2">
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>After</p>
                  <p className="font-mono-num text-xl font-bold" style={{ color: 'var(--status-ok)' }}>
                    {active.afterMastery ? `${active.afterMastery}%` : '—'}
                  </p>
                </div>
              </div>
            </div>

            {/* Visual Before / After Recovery Comparison */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-muted)' }}>Before Rescue</span>
                  <span className="font-mono-num font-semibold">{active.beforeMastery}%</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-surface-alt)' }}>
                  <div className="h-full rounded-full" style={{ width: `${active.beforeMastery}%`, backgroundColor: 'var(--status-warn)' }} />
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-muted)' }}>Projected / Reassessed Mastery</span>
                  <span className="font-mono-num font-semibold" style={{ color: 'var(--status-ok)' }}>
                    {active.afterMastery ?? Math.min(92, active.beforeMastery + 38)}%
                  </span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-surface-alt)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${active.afterMastery ?? Math.min(92, active.beforeMastery + 38)}%`,
                      backgroundColor: active.afterMastery ? 'var(--status-ok)' : 'rgba(56,189,248,0.45)',
                    }}
                  />
                </div>
              </div>
            </div>

            {active.stage === 'detected' && (
              <div className="surface-alt p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-semibold">Core Concept Refresher</p>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Formula: <strong>{topicObj.formula}</strong> — {topicObj.keyConcept}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openTopicLab(topicObj.id)}
                    className="btn-secondary px-4 py-2.5 rounded-xl text-xs whitespace-nowrap"
                  >
                    Open Visual Lab
                  </button>
                  <button
                    type="button"
                    onClick={() => advanceRescueMission(active.id, { stage: 'practice' })}
                    className="btn-primary px-5 py-2.5 rounded-xl text-xs whitespace-nowrap flex items-center gap-1.5"
                  >
                    Begin Guided Practice <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {active.stage === 'practice' && (
              <QuizChallengeRunner
                title={`Guided Rescue Practice: ${topicObj.title}`}
                subtitle="Use progressive hints freely. Complete to unlock the reassessment check."
                gameId="rescue-mission"
                questions={topicObj.questions}
                onComplete={(summary) =>
                  advanceRescueMission(active.id, {
                    stage: 'reassess',
                    practiceScore: summary.accuracy,
                  })
                }
              />
            )}

            {active.stage === 'reassess' && (
              <QuizChallengeRunner
                title={`Reassessment Check: ${topicObj.title}`}
                subtitle="Demonstrate improved mastery to update your AI Learning Twin & Teacher Dashboard."
                gameId="rescue-mission"
                questions={[topicObj.questions[0]]}
                onComplete={(summary) =>
                  advanceRescueMission(active.id, {
                    stage: 'completed',
                    status: 'completed',
                    reassessScore: summary.accuracy,
                    afterMastery: Math.max(active.beforeMastery + 28, Math.min(96, summary.accuracy || 85)),
                    completedAt: new Date().toISOString(),
                  })
                }
              />
            )}

            {active.stage === 'completed' && (
              <div className="rounded-xl border p-5 space-y-3" style={{ backgroundColor: 'var(--status-ok-bg)', borderColor: 'var(--status-ok)' }}>
                <p className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--status-ok)' }}>
                  <CheckCircle2 className="w-5 h-5" /> Concept Stabilized! AI Learning Twin Updated (+160 XP)
                </p>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Mastery improved from {active.beforeMastery}% to {active.afterMastery}% (demo estimate).
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setRoute('twin')} className="btn-primary px-4 py-2 rounded-xl text-xs">
                    Open Updated Learning Twin
                  </button>
                  <button type="button" onClick={() => setRoute('teacher')} className="btn-secondary px-4 py-2 rounded-xl text-xs">
                    View Teacher Insights
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Rescue History */}
      <div className="surface-card p-5 space-y-3">
        <h2 className="font-display font-bold flex items-center gap-2">
          <LifeBuoy className="w-4 h-4" style={{ color: 'var(--accent)' }} /> Rescue History & Triggers
        </h2>
        <div className="flex flex-wrap gap-2">
          {(['math-quadratic', 'phy-kinematics', 'chem-06-equilibrium'] as const).map((tid) => (
            <button
              key={tid}
              type="button"
              onClick={() => launchRescueForTopic(tid, 'Manual teacher/student demo launch.', 42)}
              className="btn-secondary px-3 py-1.5 rounded-lg text-xs"
            >
              + Demo Rescue: {getTopicById(tid)?.title}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

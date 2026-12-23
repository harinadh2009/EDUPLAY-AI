import React, { useMemo, useState } from 'react';
import { CheckCircle2, Flag, Rocket, ShieldCheck, Sparkles, Trophy, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ALL_TOPICS } from '../data/syllabus';
import { CollaborativeTeam } from '../types/eduplay';
import { playTone } from '../utils/audio';

export function CollaborativePage() {
  const { state, currentUser, addTeamScore, recordEvent, showToast } = useApp();
  const user = currentUser ?? state.users.find((u) => u.id === 'student-c') ?? state.users[0];

  const [selectedTeamId, setSelectedTeamId] = useState<string>(state.teams[0]?.id ?? 'team-nova');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const activeTeam: CollaborativeTeam | undefined = state.teams.find((t) => t.id === selectedTeamId) ?? state.teams[0];

  const squadQuestions = useMemo(() => {
    const focus = activeTeam?.subjectFocus ?? 'physics';
    const matching = ALL_TOPICS.filter((t) => t.subject === focus).flatMap((t) => t.questions);
    const pool = matching.length >= 4 ? matching : ALL_TOPICS.flatMap((t) => t.questions);
    return pool.slice(0, 6);
  }, [activeTeam?.subjectFocus]);

  const currentQuestion = squadQuestions[questionIndex % squadQuestions.length];

  const sortedTeams = useMemo(
    () => [...state.teams].sort((a, b) => b.score - a.score),
    [state.teams],
  );

  const handleSubmit = () => {
    if (picked === null || !activeTeam || !currentQuestion) return;
    setSubmitted(true);
    const correct = picked === currentQuestion.correctIndex;
    recordEvent({
      gameId: 'quiz-battle',
      topicId: currentQuestion.topicId,
      subject: currentQuestion.subject,
      difficulty: currentQuestion.difficulty,
      isCorrect: correct,
      responseTimeSec: 9,
      attempts: 1,
      hintsUsed: 0,
      selectedOption: currentQuestion.options[picked],
      correctOption: currentQuestion.options[currentQuestion.correctIndex],
      prompt: currentQuestion.prompt,
    });
    if (correct) {
      addTeamScore(activeTeam.id, 60);
      playTone('correct', state.preferences.muted);
    } else {
      playTone('wrong', state.preferences.muted);
      showToast('Review the squad explanation below and try the next beacon.', 'warn');
    }
  };

  const handleNext = () => {
    setPicked(null);
    setSubmitted(false);
    setQuestionIndex((i) => i + 1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
            <Users className="w-3.5 h-3.5" /> Simulated Squad Mode · Demo Collaboration
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-1">
            Collaborative Space Missions
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Contribute points as {user.name} to advance your squad toward orbital mission milestones. Squadmates are simulated demo profiles for single-session testing.
          </p>
        </div>
        <div className="surface-alt px-4 py-2.5 text-xs">
          Active Squad: <strong style={{ color: 'var(--accent)' }}>{activeTeam?.name ?? '—'}</strong> · Local Demo Leaderboard
        </div>
      </div>

      {/* Squad selector cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {sortedTeams.map((team, rank) => {
          const pct = Math.min(100, Math.round((team.score / Math.max(1, team.targetScore)) * 100));
          const isSelected = team.id === activeTeam?.id;
          return (
            <button
              key={team.id}
              type="button"
              onClick={() => {
                setSelectedTeamId(team.id);
                setPicked(null);
                setSubmitted(false);
              }}
              className="surface-card p-5 text-left transition-all flex flex-col gap-3"
              style={{
                borderColor: isSelected ? 'var(--accent)' : 'var(--border-subtle)',
                boxShadow: isSelected ? '0 0 0 1px var(--accent)' : undefined,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold" style={{ color: rank === 0 ? 'var(--status-warn)' : 'var(--text-muted)' }}>
                    Rank #{rank + 1} · {team.subjectFocus.toUpperCase()}
                  </p>
                  <h2 className="font-display text-lg font-bold mt-0.5">{team.name}</h2>
                </div>
                {rank === 0 ? (
                  <Trophy className="w-5 h-5 shrink-0" style={{ color: 'var(--status-warn)' }} />
                ) : (
                  <Rocket className="w-5 h-5 shrink-0" style={{ color: 'var(--accent)' }} />
                )}
              </div>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{team.missionTitle}</p>
              <div className="space-y-1.5 mt-auto">
                <div className="flex items-center justify-between text-xs font-mono-num">
                  <span>{team.score} / {team.targetScore} pts</span>
                  <span>{pct}%</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-surface-alt)' }}>
                  <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }} />
                </div>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {team.members.join(' · ')} · {team.completedChallenges}/{team.totalChallenges} relays
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Live squad relay challenge */}
      {activeTeam && currentQuestion && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-8 surface-card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
                  <Flag className="w-3.5 h-3.5" /> Relay Challenge {questionIndex + 1} · {activeTeam.name}
                </p>
                <h3 className="font-display text-xl font-bold mt-1">{currentQuestion.prompt}</h3>
              </div>
              <span className="text-xs font-mono-num" style={{ color: 'var(--text-muted)' }}>
                +60 Squad Pts
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentQuestion.options.map((opt, idx) => {
                const isPicked = picked === idx;
                const isRight = idx === currentQuestion.correctIndex;
                let border = 'var(--border-subtle)';
                let bg = 'var(--bg-surface-alt)';
                if (submitted) {
                  if (isRight) {
                    border = 'var(--status-ok)';
                    bg = 'var(--status-ok-bg)';
                  } else if (isPicked) {
                    border = 'var(--status-alert)';
                    bg = 'var(--status-alert-bg)';
                  }
                } else if (isPicked) {
                  border = 'var(--accent)';
                  bg = 'var(--accent-soft)';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={submitted}
                    onClick={() => setPicked(idx)}
                    className="p-4 rounded-xl text-left text-sm font-medium border transition-colors"
                    style={{ borderColor: border, backgroundColor: bg }}
                  >
                    <span className="font-mono-num text-xs mr-2 opacity-70">{String.fromCharCode(65 + idx)}.</span>
                    {opt}
                  </button>
                );
              })}
            </div>

            {submitted && (
              <div className="surface-alt p-4 text-sm space-y-1">
                <p className="font-semibold flex items-center gap-1.5" style={{ color: picked === currentQuestion.correctIndex ? 'var(--status-ok)' : 'var(--status-warn)' }}>
                  <CheckCircle2 className="w-4 h-4" />
                  {picked === currentQuestion.correctIndex ? 'Relay unlocked! +60 squad points awarded.' : 'Not quite — relay remains ready for the next attempt.'}
                </p>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{currentQuestion.explanation}</p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {!submitted ? (
                <button
                  type="button"
                  disabled={picked === null}
                  onClick={handleSubmit}
                  className="btn-primary px-5 py-2.5 rounded-xl text-sm disabled:opacity-45"
                >
                  Submit Relay Answer
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNext}
                  className="btn-primary px-5 py-2.5 rounded-xl text-sm"
                >
                  Next Squad Relay
                </button>
              )}
              <button
                type="button"
                onClick={() => addTeamScore(activeTeam.id, 40)}
                className="btn-secondary px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" /> Simulate Teammate Assist (+40)
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 surface-card p-6 space-y-4">
            <h3 className="font-display text-lg font-bold flex items-center gap-2">
              <ShieldCheck className="w-5 h-5" style={{ color: 'var(--accent)' }} /> Squad Roster
            </h3>
            <div className="space-y-2.5">
              {activeTeam.members.map((member, i) => (
                <div key={member} className="surface-alt px-4 py-3 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium">{member}</p>
                    <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {i === 0 ? 'Mission Lead (Simulated)' : 'Crew Specialist (Simulated)'}
                    </p>
                  </div>
                  <span className="font-mono-num text-xs" style={{ color: 'var(--status-ok)' }}>Ready</span>
                </div>
              ))}
            </div>
            <p className="text-[11px] leading-relaxed pt-2 border-t" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
              Note: Real-time multiplayer sockets are disabled in this standalone demo prototype. Squad assists simulate collaborative scoring locally in browser storage.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

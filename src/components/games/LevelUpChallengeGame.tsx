import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, RotateCcw, TrendingUp, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ALL_TOPICS } from '../../data/syllabus';
import { DifficultyLevel } from '../../types/eduplay';
import { playTone } from '../../utils/audio';

const TIERS: DifficultyLevel[] = ['beginner', 'intermediate', 'advanced'];

export function LevelUpChallengeGame() {
  const { recordEvent, recordSession, state } = useApp();
  const [tierIdx, setTierIdx] = useState(0);
  const [stepInTier, setStepInTier] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [total, setTotal] = useState(0);
  const [finished, setFinished] = useState(false);

  const tier = TIERS[tierIdx];

  const questionsByTier = useMemo(() => {
    const all = ALL_TOPICS.flatMap((t) => t.questions);
    return {
      beginner: all.filter((q) => q.difficulty === 'beginner').slice(0, 6),
      intermediate: all.filter((q) => q.difficulty === 'intermediate').slice(0, 6),
      advanced: all.filter((q) => q.difficulty === 'advanced').slice(0, 6),
    };
  }, []);

  const pool = questionsByTier[tier].length > 0 ? questionsByTier[tier] : ALL_TOPICS.flatMap((t) => t.questions).slice(0, 4);
  const q = pool[stepInTier % pool.length];

  const answer = (choiceIdx: number) => {
    if (selected !== null || !q) return;
    setSelected(choiceIdx);
    const ok = choiceIdx === q.correctIndex;
    setTotal((t) => t + 1);
    if (ok) {
      playTone('correct', state.preferences.muted);
      setScore((s) => s + (tierIdx + 1) * 100);
      setCorrect((c) => c + 1);
    } else {
      playTone('wrong', state.preferences.muted);
    }
    recordEvent({
      gameId: 'level-up',
      topicId: q.topicId,
      subject: q.subject,
      difficulty: tier,
      isCorrect: ok,
      responseTimeSec: 12,
      attempts: 1,
      hintsUsed: 0,
      selectedOption: q.options[choiceIdx],
      correctOption: q.options[q.correctIndex],
      prompt: q.prompt,
    });
  };

  const advance = () => {
    if (stepInTier >= 1) {
      if (tierIdx >= 2) {
        setFinished(true);
        recordSession({
          gameId: 'level-up',
          subject: q?.subject ?? 'mathematics',
          score,
          maxScore: 1200,
          accuracy: Math.round((correct / Math.max(1, total)) * 100),
          hintsUsed: 0,
          xpEarned: Math.max(80, Math.round(score * 0.3)),
          completed: true,
          difficulty: 'advanced',
          durationSec: 120,
        });
        playTone('levelup', state.preferences.muted);
        return;
      }
      setTierIdx((t) => t + 1);
      setStepInTier(0);
      playTone('levelup', state.preferences.muted);
    } else {
      setStepInTier((s) => s + 1);
    }
    setSelected(null);
  };

  const restart = () => {
    setTierIdx(0);
    setStepInTier(0);
    setSelected(null);
    setScore(0);
    setCorrect(0);
    setTotal(0);
    setFinished(false);
  };

  if (finished) {
    return (
      <div className="surface-card p-8 text-center space-y-5">
        <Award className="w-12 h-12 mx-auto" style={{ color: 'var(--status-warn)' }} />
        <p className="text-xs font-semibold" style={{ color: 'var(--status-ok)' }}>All 3 Tiers Cleared!</p>
        <h2 className="font-display text-3xl font-bold font-mono-num">{score} pts</h2>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          You climbed Beginner → Intermediate → Advanced Boss ({correct}/{total} correct).
        </p>
        <button type="button" onClick={restart} className="btn-primary px-5 py-2.5 rounded-xl text-sm inline-flex items-center gap-2">
          <RotateCcw className="w-4 h-4" /> Climb Again
        </button>
      </div>
    );
  }

  return (
    <div className="surface-card p-6 space-y-5">
      <div className="grid grid-cols-3 gap-2">
        {TIERS.map((tName, i) => {
          const active = i === tierIdx;
          const done = i < tierIdx;
          return (
            <div
              key={tName}
              className="p-3 rounded-xl border text-center text-xs font-semibold capitalize"
              style={{
                borderColor: active ? 'var(--accent)' : done ? 'var(--status-ok)' : 'var(--border-subtle)',
                backgroundColor: active ? 'var(--accent-soft)' : done ? 'var(--status-ok-bg)' : 'var(--bg-surface-alt)',
                color: active ? 'var(--accent)' : done ? 'var(--status-ok)' : 'var(--text-muted)',
              }}
            >
              Tier {i + 1}: {tName}
            </div>
          );
        })}
      </div>

      {q && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-mono-num" style={{ color: 'var(--text-muted)' }}>
            <span className="flex items-center gap-1"><TrendingUp className="w-3.5 h-3.5" /> Stage {stepInTier + 1}/2 in {tier}</span>
            <span>Score: {score} (+{(tierIdx + 1) * 100} per correct)</span>
          </div>
          <h3 className="text-lg font-semibold leading-snug">{q.prompt}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {q.options.map((opt, oi) => {
              const isPicked = selected === oi;
              const isAnswer = oi === q.correctIndex;
              return (
                <button
                  key={oi}
                  type="button"
                  disabled={selected !== null}
                  onClick={() => answer(oi)}
                  className="p-4 rounded-xl border text-left text-sm font-medium flex items-center justify-between"
                  style={{
                    borderColor: selected !== null ? (isAnswer ? 'var(--status-ok)' : isPicked ? 'var(--status-alert)' : 'var(--border-subtle)') : 'var(--border-subtle)',
                    backgroundColor: selected !== null ? (isAnswer ? 'var(--status-ok-bg)' : isPicked ? 'var(--status-alert-bg)' : 'var(--bg-surface-alt)') : 'var(--bg-surface-alt)',
                  }}
                >
                  <span>{opt}</span>
                  {selected !== null && isAnswer && <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--status-ok)' }} />}
                  {selected !== null && isPicked && !isAnswer && <XCircle className="w-4 h-4 shrink-0" style={{ color: 'var(--status-alert)' }} />}
                </button>
              );
            })}
          </div>
          {selected !== null && (
            <div className="surface-alt p-4 space-y-2 text-xs">
              <p>{q.explanation}</p>
              <div className="flex justify-end">
                <button type="button" onClick={advance} className="btn-primary px-5 py-2 rounded-xl text-xs">
                  {stepInTier >= 1 ? (tierIdx >= 2 ? 'Claim Victory' : `Promote to ${TIERS[tierIdx + 1]} →`) : 'Next Question →'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, RotateCcw, Zap } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ALL_TOPICS } from '../../data/syllabus';
import { DifficultyLevel } from '../../types/eduplay';
import { playTone } from '../../utils/audio';

const DURATION_BY_DIFF: Record<DifficultyLevel, number> = {
  beginner: 75,
  intermediate: 60,
  advanced: 45,
};

export function TimeChallengeGame() {
  const { recordEvent, recordSession, state } = useApp();
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('beginner');
  const [started, setStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(DURATION_BY_DIFF.beginner);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [streak, setStreak] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const recordedRef = useRef(false);

  const pool = useMemo(() => {
    const byDiff = ALL_TOPICS.flatMap((t) => t.questions).filter((q) => q.difficulty === difficulty);
    return byDiff.length >= 6 ? byDiff : ALL_TOPICS.flatMap((t) => t.questions);
  }, [difficulty]);

  const current = pool[idx % pool.length];

  useEffect(() => {
    if (!started || finished) return;
    const timer = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          window.clearInterval(timer);
          setFinished(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [started, finished]);

  useEffect(() => {
    if (!finished || !started || recordedRef.current) return;
    recordedRef.current = true;
    const acc = answered > 0 ? Math.round((correct / answered) * 100) : 0;
    recordSession({
      gameId: 'time-challenge',
      subject: current?.subject ?? 'physics',
      score,
      maxScore: Math.max(500, answered * 120),
      accuracy: acc,
      hintsUsed: 0,
      xpEarned: Math.max(50, Math.round(score * 0.35)),
      completed: true,
      difficulty,
      durationSec: DURATION_BY_DIFF[difficulty] - timeLeft,
    });
  }, [finished, started, answered, correct, current?.subject, score, difficulty, timeLeft, recordSession]);

  const startRound = (diff: DifficultyLevel = difficulty) => {
    setDifficulty(diff);
    setTimeLeft(DURATION_BY_DIFF[diff]);
    setIdx(0);
    setScore(0);
    setCorrect(0);
    setStreak(0);
    setAnswered(0);
    setLastFeedback(null);
    setFinished(false);
    recordedRef.current = false;
    setStarted(true);
  };

  const pickOption = (choiceIdx: number) => {
    if (!current || finished) return;
    const ok = choiceIdx === current.correctIndex;
    setAnswered((a) => a + 1);
    if (ok) {
      playTone('correct', state.preferences.muted);
      const pts = 100 + streak * 30;
      setScore((s) => s + pts);
      setCorrect((c) => c + 1);
      setStreak((st) => st + 1);
      setLastFeedback({ ok: true, text: `+${pts} pts! ${current.explanation}` });
    } else {
      playTone('wrong', state.preferences.muted);
      setStreak(0);
      setLastFeedback({ ok: false, text: `Answer: ${current.options[current.correctIndex]}. ${current.explanation}` });
    }
    recordEvent({
      gameId: 'time-challenge',
      topicId: current.topicId,
      subject: current.subject,
      difficulty,
      isCorrect: ok,
      responseTimeSec: 4,
      attempts: 1,
      hintsUsed: 0,
      prompt: current.prompt,
    });
    setIdx((i) => i + 1);
  };

  if (!started) {
    return (
      <div className="surface-card p-8 text-center space-y-5">
        <Clock className="w-10 h-10 mx-auto" style={{ color: 'var(--accent)' }} />
        <h2 className="font-display text-2xl font-bold">Speed Blitz Time Challenge</h2>
        <p className="text-sm max-w-lg mx-auto" style={{ color: 'var(--text-secondary)' }}>
          Answer as many Physics, Chemistry, and Mathematics questions as possible before the countdown hits zero. Build streaks for bonus points!
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {(['beginner', 'intermediate', 'advanced'] as DifficultyLevel[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => startRound(d)}
              className={d === 'beginner' ? 'btn-primary px-5 py-2.5 rounded-xl text-xs capitalize' : 'btn-secondary px-5 py-2.5 rounded-xl text-xs capitalize'}
            >
              Start {d} ({DURATION_BY_DIFF[d]}s)
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (finished) {
    const acc = answered > 0 ? Math.round((correct / answered) * 100) : 0;
    return (
      <div className="surface-card p-8 text-center space-y-5">
        <p className="text-xs font-semibold" style={{ color: 'var(--status-warn)' }}>Time’s Up!</p>
        <h2 className="font-display text-3xl font-bold font-mono-num">{score} pts</h2>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          {correct}/{answered} correct ({acc}% accuracy) in {difficulty} mode.
        </p>
        <div className="flex justify-center gap-2">
          <button type="button" onClick={() => startRound(difficulty)} className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2">
            <RotateCcw className="w-4 h-4" /> Replay Blitz
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="surface-card p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-3 text-xs font-mono-num">
          <span className="font-bold text-sm" style={{ color: timeLeft <= 10 ? 'var(--status-alert)' : 'var(--accent)' }}>
            ⏱ {timeLeft}s
          </span>
          <span>Score: {score}</span>
          {streak > 0 && <span className="flex items-center gap-0.5" style={{ color: 'var(--status-ok)' }}><Zap className="w-3.5 h-3.5" /> ×{streak}</span>}
        </div>
        <button type="button" onClick={() => setFinished(true)} className="btn-secondary px-3 py-1 rounded-lg text-xs">
          Finish Early
        </button>
      </div>

      {current && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold leading-snug">{current.prompt}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {current.options.map((opt, oi) => (
              <button
                key={`${current.id}-${oi}`}
                type="button"
                onClick={() => pickOption(oi)}
                className="p-4 rounded-xl border text-left text-sm font-medium transition-colors hover:border-sky-400"
                style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)' }}
              >
                <span className="font-mono-num mr-2 opacity-65">{String.fromCharCode(65 + oi)}.</span>
                {opt}
              </button>
            ))}
          </div>
          {lastFeedback && (
            <div
              className="p-3 rounded-xl text-xs border"
              style={{
                borderColor: lastFeedback.ok ? 'var(--status-ok)' : 'var(--status-alert)',
                backgroundColor: lastFeedback.ok ? 'var(--status-ok-bg)' : 'var(--status-alert-bg)',
              }}
            >
              {lastFeedback.text}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

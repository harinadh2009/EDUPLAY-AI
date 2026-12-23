import React, { useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DifficultyLevel, SubjectId } from '../../types/eduplay';
import { playTone } from '../../utils/audio';

interface BlankItem {
  id: string;
  subject: SubjectId;
  topicId: string;
  difficulty: DifficultyLevel;
  sentence: string; // contains ___
  answer: string;
  bank: string[];
  hint: string;
  explanation: string;
}

const ITEMS: BlankItem[] = [
  { id: 'fb1', subject: 'physics', topicId: 'phy-laws-of-motion', difficulty: 'beginner', sentence: 'Newton’s second law states that Force equals mass multiplied by ___.', answer: 'acceleration', bank: ['acceleration', 'velocity', 'pressure', 'density'], hint: 'Measured in m/s².', explanation: 'F = ma connects net force, mass, and acceleration.' },
  { id: 'fb2', subject: 'chemistry', topicId: 'chem-01-mole-concept', difficulty: 'beginner', sentence: 'One mole contains Avogadro’s number of ___ particles.', answer: '6.022e23', bank: ['6.022e23', '3.14', '9.81', '1.6e-19'], hint: 'Approximately 6.022 × 10²³ written in scientific notation.', explanation: 'Avogadro’s constant N_A = 6.022 × 10²³ mol⁻¹.' },
  { id: 'fb3', subject: 'mathematics', topicId: 'math-quadratic', difficulty: 'beginner', sentence: 'The quadratic formula divides −b ± √(b² − 4ac) by ___.', answer: '2a', bank: ['2a', 'a', '4ac', '2b'], hint: 'Twice the leading coefficient.', explanation: 'Completing the square produces denominator 2a for ax² + bx + c = 0.' },
  { id: 'fb4', subject: 'physics', topicId: 'phy-kinematics', difficulty: 'intermediate', sentence: 'At the peak of a projectile’s path, the ___ velocity component is zero.', answer: 'vertical', bank: ['vertical', 'horizontal', 'total', 'angular'], hint: 'Gravity acts along this axis.', explanation: 'Horizontal velocity stays constant while vertical velocity reverses sign at the peak.' },
  { id: 'fb5', subject: 'chemistry', topicId: 'chem-06-equilibrium', difficulty: 'intermediate', sentence: 'Increasing pressure shifts a gaseous equilibrium toward fewer ___ of gas.', answer: 'moles', bank: ['moles', 'atoms', 'colors', 'neutrons'], hint: 'Le Chatelier’s Principle count.', explanation: 'Fewer gas moles occupy less volume, relieving added pressure.' },
  { id: 'fb6', subject: 'mathematics', topicId: 'math-diff-methods', difficulty: 'advanced', sentence: 'The derivative of ln(x) with respect to x equals ___.', answer: '1/x', bank: ['1/x', 'x', 'e^x', 'ln(x)'], hint: 'Reciprocal of x.', explanation: 'Natural log and reciprocal are linked by d/dx[ln x] = 1/x (x > 0).' },
];

export function FillBlanksGame() {
  const { recordEvent, recordSession, state } = useApp();
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('beginner');
  const [idx, setIdx] = useState(0);
  const [value, setValue] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [status, setStatus] = useState<'playing' | 'correct' | 'wrong'>('playing');
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [finished, setFinished] = useState(false);

  const pool = useMemo(() => {
    const filtered = ITEMS.filter((i) => i.difficulty === difficulty);
    return filtered.length > 0 ? filtered : ITEMS;
  }, [difficulty]);

  const current = pool[idx];

  const reset = (nextDiff: DifficultyLevel = difficulty) => {
    setDifficulty(nextDiff);
    setIdx(0);
    setValue('');
    setShowHint(false);
    setStatus('playing');
    setScore(0);
    setCorrect(0);
    setFinished(false);
  };

  const check = () => {
    if (!current || !value.trim() || status !== 'playing') return;
    const ok = value.trim().toLowerCase() === current.answer.toLowerCase();
    setStatus(ok ? 'correct' : 'wrong');
    if (ok) {
      playTone('correct', state.preferences.muted);
      setScore((s) => s + (showHint ? 75 : 100));
      setCorrect((c) => c + 1);
    } else {
      playTone('wrong', state.preferences.muted);
    }
    recordEvent({
      gameId: 'fill-blanks',
      topicId: current.topicId,
      subject: current.subject,
      difficulty,
      isCorrect: ok,
      responseTimeSec: 12,
      attempts: 1,
      hintsUsed: showHint ? 1 : 0,
      selectedOption: value.trim(),
      correctOption: current.answer,
      prompt: current.sentence,
    });
  };

  const next = () => {
    if (idx + 1 >= pool.length) {
      setFinished(true);
      recordSession({
        gameId: 'fill-blanks',
        subject: current?.subject ?? 'physics',
        score,
        maxScore: pool.length * 100,
        accuracy: Math.round((correct / pool.length) * 100),
        hintsUsed: showHint ? 1 : 0,
        xpEarned: Math.max(40, Math.round(score * 0.45)),
        completed: true,
        difficulty,
        durationSec: pool.length * 20,
      });
      return;
    }
    setIdx((i) => i + 1);
    setValue('');
    setShowHint(false);
    setStatus('playing');
  };

  if (finished) {
    return (
      <div className="surface-card p-8 text-center space-y-5">
        <p className="text-xs font-semibold" style={{ color: 'var(--status-ok)' }}>Fill-in-the-Blanks Complete</p>
        <h2 className="font-display text-3xl font-bold">{score} pts</h2>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          {correct}/{pool.length} equations & definitions completed accurately.
        </p>
        <button type="button" onClick={() => reset(difficulty)} className="btn-primary px-5 py-2.5 rounded-xl text-sm inline-flex items-center gap-2">
          <RotateCcw className="w-4 h-4" /> Replay Round
        </button>
      </div>
    );
  }

  return (
    <div className="surface-card p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5">
          {(['beginner', 'intermediate', 'advanced'] as DifficultyLevel[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => reset(d)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border capitalize"
              style={{
                borderColor: difficulty === d ? 'var(--accent)' : 'var(--border-subtle)',
                backgroundColor: difficulty === d ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                color: difficulty === d ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              {d}
            </button>
          ))}
        </div>
        <span className="font-mono-num text-xs" style={{ color: 'var(--text-muted)' }}>
          {idx + 1}/{pool.length} · Score: {score}
        </span>
      </div>

      {current && (
        <div className="space-y-4">
          <div className="surface-alt p-5 text-base font-medium leading-relaxed">
            {current.sentence.split('___').map((part, i, arr) => (
              <React.Fragment key={i}>
                {part}
                {i < arr.length - 1 && (
                  <span
                    className="inline-block min-w-[96px] px-2 mx-1 border-b-2 text-center font-mono-num font-bold"
                    style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}
                  >
                    {value || '_____'}
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {current.bank.map((word) => (
              <button
                key={word}
                type="button"
                disabled={status !== 'playing'}
                onClick={() => setValue(word)}
                className="px-3.5 py-2 rounded-xl border text-xs font-semibold"
                style={{
                  borderColor: value === word ? 'var(--accent)' : 'var(--border-subtle)',
                  backgroundColor: value === word ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                }}
              >
                {word}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              value={value}
              disabled={status !== 'playing'}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (status === 'playing' ? check() : next())}
              placeholder="Or type your answer..."
              className="flex-1 px-4 py-2.5 rounded-xl border text-sm"
              style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            />
            <button
              type="button"
              disabled={showHint || status !== 'playing'}
              onClick={() => setShowHint(true)}
              className="btn-secondary px-3 py-2.5 rounded-xl text-xs flex items-center gap-1"
            >
              <HelpCircle className="w-3.5 h-3.5" /> Hint
            </button>
          </div>

          {showHint && status === 'playing' && (
            <p className="text-xs px-3 py-2 rounded-lg" style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}>
              Hint: {current.hint}
            </p>
          )}

          {status !== 'playing' && (
            <div
              className="p-4 rounded-xl border space-y-1 text-sm"
              style={{
                borderColor: status === 'correct' ? 'var(--status-ok)' : 'var(--status-alert)',
                backgroundColor: status === 'correct' ? 'var(--status-ok-bg)' : 'var(--status-alert-bg)',
              }}
            >
              <p className="font-semibold flex items-center gap-1.5">
                {status === 'correct' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                {status === 'correct' ? 'Spot on!' : `Correct answer: ${current.answer}`}
              </p>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{current.explanation}</p>
            </div>
          )}

          <div className="flex justify-end">
            {status === 'playing' ? (
              <button type="button" disabled={!value.trim()} onClick={check} className="btn-primary px-5 py-2.5 rounded-xl text-sm disabled:opacity-45">
                Check Answer
              </button>
            ) : (
              <button type="button" onClick={next} className="btn-primary px-5 py-2.5 rounded-xl text-sm">
                {idx + 1 >= pool.length ? 'Finish' : 'Next Blank →'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

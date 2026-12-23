import React, { useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, Shuffle, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DifficultyLevel, SubjectId } from '../../types/eduplay';
import { playTone } from '../../utils/audio';

interface WordChallenge {
  word: string;
  subject: SubjectId;
  topicId: string;
  difficulty: DifficultyLevel;
  clue: string;
  hint: string;
  explanation: string;
}

const WORD_BANK: WordChallenge[] = [
  // Beginner
  { word: 'FORCE', subject: 'physics', topicId: 'phy-laws-of-motion', difficulty: 'beginner', clue: 'A push or pull that changes an object’s motion (F = ma).', hint: '5 letters · Starts with F', explanation: 'Force is a vector interaction measured in Newtons (N), defined by Newton’s second law F = ma.' },
  { word: 'MOLE', subject: 'chemistry', topicId: 'chem-01-mole-concept', difficulty: 'beginner', clue: 'SI unit containing 6.022 × 10²³ particles.', hint: '4 letters · Starts with M', explanation: 'One mole represents Avogadro’s number of atoms, molecules, or ions.' },
  { word: 'MATRIX', subject: 'mathematics', topicId: 'math-matrices', difficulty: 'beginner', clue: 'A rectangular grid of numbers arranged in rows and columns.', hint: '6 letters · Ends with X', explanation: 'Matrices compactly model linear equations, graphics transforms, and systems.' },
  { word: 'PROTON', subject: 'chemistry', topicId: 'chem-03-atomic-structure', difficulty: 'beginner', clue: 'Positively charged subatomic particle found in the nucleus.', hint: '6 letters · Starts with P', explanation: 'The number of protons equals the atomic number Z and defines the chemical element.' },
  // Intermediate
  { word: 'VELOCITY', subject: 'physics', topicId: 'phy-kinematics', difficulty: 'intermediate', clue: 'Rate of change of displacement with direction.', hint: '8 letters · Vector counterpart to speed', explanation: 'Velocity is a vector quantity: v = ds/dt, measured in m/s.' },
  { word: 'CATALYST', subject: 'chemistry', topicId: 'chem-11-chemical-kinetics', difficulty: 'intermediate', clue: 'Substance that lowers activation energy without being consumed.', hint: '8 letters · Speeds up reaction rate', explanation: 'Catalysts offer an alternative pathway with lower activation energy Ea.' },
  { word: 'PARABOLA', subject: 'mathematics', topicId: 'math-quadratic', difficulty: 'intermediate', clue: 'U-shaped curve traced by a quadratic equation y = ax² + bx + c.', hint: '8 letters · Projectile path shape', explanation: 'Every quadratic function (a ≠ 0) and ideal projectile trajectory forms a parabola.' },
  { word: 'ISOTOPE', subject: 'chemistry', topicId: 'chem-03-atomic-structure', difficulty: 'intermediate', clue: 'Atoms with the same atomic number but different neutron counts.', hint: '7 letters · Starts with ISO', explanation: 'Isotopes share chemical properties because they have the same electron count.' },
  // Advanced
  { word: 'ENTROPY', subject: 'physics', topicId: 'phy-thermodynamics', difficulty: 'advanced', clue: 'Thermodynamic measure of microscopic disorder in a system.', hint: '7 letters · Symbol S', explanation: 'By the Second Law of Thermodynamics, total entropy of an isolated system never decreases.' },
  { word: 'BENZENE', subject: 'chemistry', topicId: 'chem-28-aromatic-compounds', difficulty: 'advanced', clue: 'Six-carbon aromatic ring with delocalized π electrons (C₆H₆).', hint: '7 letters · Aromatic ring', explanation: 'Resonance across benzene’s six carbons makes all carbon–carbon bonds equal in length.' },
  { word: 'INTEGRAL', subject: 'mathematics', topicId: 'math-definite-int', difficulty: 'advanced', clue: 'Calculus tool used to compute signed area under a curve.', hint: '8 letters · Inverse of derivative', explanation: 'Definite integration sums infinitely thin slices from a lower to upper bound.' },
  { word: 'DIFFRACTION', subject: 'physics', topicId: 'phy-wave-optics', difficulty: 'advanced', clue: 'Bending and spreading of waves around narrow slits or edges.', hint: '11 letters · Wave optics phenomenon', explanation: 'Diffraction is strongest when the aperture size is comparable to the wavelength λ.' },
];

function scrambleWord(word: string, seed = 1): string {
  const arr = word.split('');
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (i * 7 + seed * 3) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const result = arr.join('');
  return result === word ? arr.reverse().join('') : result;
}

export function WordPuzzleGame() {
  const { recordEvent, recordSession, state } = useApp();
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('beginner');
  const [idx, setIdx] = useState(0);
  const [guess, setGuess] = useState('');
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [showHint, setShowHint] = useState(false);
  const [status, setStatus] = useState<'playing' | 'correct' | 'wrong'>('playing');
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [finished, setFinished] = useState(false);

  const pool = useMemo(() => WORD_BANK.filter((w) => w.difficulty === difficulty), [difficulty]);
  const current = pool[idx];
  const scrambled = useMemo(() => (current ? scrambleWord(current.word, shuffleSeed) : ''), [current, shuffleSeed]);

  const resetGame = (nextDiff: DifficultyLevel = difficulty) => {
    setDifficulty(nextDiff);
    setIdx(0);
    setGuess('');
    setShuffleSeed(1);
    setShowHint(false);
    setStatus('playing');
    setScore(0);
    setCorrectCount(0);
    setHintsUsed(0);
    setFinished(false);
  };

  const checkAnswer = () => {
    if (!current || !guess.trim() || status !== 'playing') return;
    const ok = guess.trim().toUpperCase() === current.word;
    setStatus(ok ? 'correct' : 'wrong');
    if (ok) {
      playTone('correct', state.preferences.muted);
      const pts = Math.max(50, 120 - (showHint ? 30 : 0));
      setScore((s) => s + pts);
      setCorrectCount((c) => c + 1);
    } else {
      playTone('wrong', state.preferences.muted);
    }
    recordEvent({
      gameId: 'word-puzzle',
      topicId: current.topicId,
      subject: current.subject,
      difficulty,
      isCorrect: ok,
      responseTimeSec: 14,
      attempts: 1,
      hintsUsed: showHint ? 1 : 0,
      selectedOption: guess.trim().toUpperCase(),
      correctOption: current.word,
      prompt: current.clue,
    });
  };

  const nextWord = () => {
    if (idx + 1 >= pool.length) {
      const accuracy = Math.round((correctCount / pool.length) * 100);
      setFinished(true);
      recordSession({
        gameId: 'word-puzzle',
        subject: current?.subject ?? 'physics',
        score,
        maxScore: pool.length * 120,
        accuracy,
        hintsUsed,
        xpEarned: Math.max(40, Math.round(score * 0.4)),
        completed: true,
        difficulty,
        durationSec: pool.length * 25,
      });
      return;
    }
    setIdx((i) => i + 1);
    setGuess('');
    setShuffleSeed((s) => s + 1);
    setShowHint(false);
    setStatus('playing');
  };

  if (finished) {
    return (
      <div className="surface-card p-8 text-center space-y-5">
        <p className="text-xs font-semibold" style={{ color: 'var(--status-ok)' }}>Word Puzzle Complete</p>
        <h2 className="font-display text-3xl font-bold">Score: {score} pts</h2>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          {correctCount}/{pool.length} terms decoded ({Math.round((correctCount / pool.length) * 100)}% accuracy) · {hintsUsed} hints used
        </p>
        <div className="flex justify-center gap-2">
          <button type="button" onClick={() => resetGame(difficulty)} className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2">
            <RotateCcw className="w-4 h-4" /> Replay Level
          </button>
          {difficulty !== 'advanced' && (
            <button
              type="button"
              onClick={() => resetGame(difficulty === 'beginner' ? 'intermediate' : 'advanced')}
              className="btn-secondary px-5 py-2.5 rounded-xl text-sm"
            >
              Next Difficulty →
            </button>
          )}
        </div>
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
              onClick={() => resetGame(d)}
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
          Word {idx + 1}/{pool.length} · Score: {score}
        </span>
      </div>

      {current && (
        <div className="space-y-4">
          <div className="surface-alt p-5 space-y-2 text-center">
            <p className="text-[11px] uppercase tracking-wider font-semibold" style={{ color: 'var(--accent)' }}>
              {current.subject} · Decode This Term
            </p>
            <p className="text-base font-medium">{current.clue}</p>
            <div className="flex flex-wrap justify-center gap-2 pt-3">
              {scrambled.split('').map((ch, i) => (
                <button
                  key={`${ch}-${i}`}
                  type="button"
                  disabled={status !== 'playing'}
                  onClick={() => setGuess((g) => (g.length < current.word.length ? g + ch : g))}
                  className="w-11 h-11 rounded-xl border font-mono-num text-lg font-bold transition-transform hover:-translate-y-0.5"
                  style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--accent)', color: 'var(--text-primary)' }}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              value={guess}
              disabled={status !== 'playing'}
              onChange={(e) => setGuess(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === 'Enter' && (status === 'playing' ? checkAnswer() : nextWord())}
              placeholder="Type decoded term or tap letters above..."
              className="flex-1 min-w-[200px] px-4 py-2.5 rounded-xl border font-mono-num text-sm tracking-widest uppercase"
              style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            />
            <button
              type="button"
              disabled={status !== 'playing'}
              onClick={() => setShuffleSeed((s) => s + 1)}
              className="btn-secondary px-3 py-2.5 rounded-xl text-xs flex items-center gap-1"
            >
              <Shuffle className="w-3.5 h-3.5" /> Shuffle
            </button>
            <button
              type="button"
              disabled={status !== 'playing' || showHint}
              onClick={() => {
                setShowHint(true);
                setHintsUsed((h) => h + 1);
                playTone('hint', state.preferences.muted);
              }}
              className="btn-secondary px-3 py-2.5 rounded-xl text-xs flex items-center gap-1 disabled:opacity-45"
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
                {status === 'correct' ? `Correct! "${current.word}"` : `Answer: "${current.word}"`}
              </p>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{current.explanation}</p>
            </div>
          )}

          <div className="flex justify-between items-center pt-1">
            <button type="button" onClick={() => setGuess('')} disabled={status !== 'playing'} className="btn-secondary px-4 py-2 rounded-xl text-xs">
              Clear
            </button>
            {status === 'playing' ? (
              <button type="button" disabled={!guess.trim()} onClick={checkAnswer} className="btn-primary px-5 py-2.5 rounded-xl text-sm disabled:opacity-45">
                Check Word
              </button>
            ) : (
              <button type="button" onClick={nextWord} className="btn-primary px-5 py-2.5 rounded-xl text-sm">
                {idx + 1 >= pool.length ? 'Finish Puzzle' : 'Next Word →'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { playTone } from '../../utils/audio';

const PAIRS = [
  { id: 'f1', label: 'F = m·a' },
  { id: 'f1', label: 'Newton 2nd Law' },
  { id: 'f2', label: 'PV = nRT' },
  { id: 'f2', label: 'Ideal Gas Law' },
  { id: 'f3', label: 'E = hν' },
  { id: 'f3', label: 'Photon Energy' },
  { id: 'f4', label: 'pH = −log[H⁺]' },
  { id: 'f4', label: 'Acidity Scale' },
  { id: 'f5', label: 'a² + b² = c²' },
  { id: 'f5', label: 'Pythagoras' },
  { id: 'f6', label: 'V = I·R' },
  { id: 'f6', label: 'Ohm’s Law' },
];

const SEQUENCES = [
  { seq: '2, 6, 12, 20, 30, ?', opts: ['38', '40', '42', '44'], ans: 2, exp: 'Differences increase by +2 each step: +4, +6, +8, +10, +12 → 30 + 12 = 42.' },
  { seq: '1, 1, 2, 3, 5, 8, ?', opts: ['11', '12', '13', '15'], ans: 2, exp: 'Fibonacci pattern: add the previous two terms (5 + 8 = 13).' },
  { seq: '3, 9, 27, 81, ?', opts: ['162', '243', '256', '324'], ans: 1, exp: 'Geometric progression multiplying by 3 each step: 81 × 3 = 243.' },
];

export function MemoryMaster() {
  const { recordEvent, recordSession, state, showToast } = useApp();
  const [mode, setMode] = useState<'pairs' | 'sequence'>('pairs');
  const [seed, setSeed] = useState(0);
  const deck = useMemo(() => {
    const arr = PAIRS.map((p, i) => ({ ...p, uid: `${p.id}-${i}-${seed}` }));
    return arr.sort((a, b) => ((a.label.length * 7 + a.uid.charCodeAt(1) + seed * 11) % 19) - ((b.label.length * 7 + b.uid.charCodeAt(1) + seed * 11) % 19));
  }, [seed]);

  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [seqIdx, setSeqIdx] = useState(0);
  const [seqFeedback, setSeqFeedback] = useState<string | null>(null);

  const handleFlip = (uid: string, pairId: string) => {
    if (flipped.length === 2 || flipped.includes(uid) || matched.includes(pairId)) return;
    playTone('click', state.preferences.muted);
    const next = [...flipped, uid];
    setFlipped(next);

    if (next.length === 2) {
      setMoves((m) => m + 1);
      const first = deck.find((d) => d.uid === next[0])!;
      if (first.id === pairId) {
        const nextMatched = [...matched, pairId];
        setMatched(nextMatched);
        setFlipped([]);
        playTone('correct', state.preferences.muted);
        if (nextMatched.length === PAIRS.length / 2) {
          recordSession({
            gameId: 'memory-master',
            subject: 'mathematics',
            score: Math.max(500, 1000 - moves * 25),
            maxScore: 1000,
            accuracy: Math.min(100, Math.round((6 / Math.max(6, moves + 1)) * 100)),
            hintsUsed: 0,
            xpEarned: 130,
            completed: true,
            difficulty: 'beginner',
            durationSec: 60,
          });
          showToast('Memory board cleared! +130 XP', 'success');
        }
      } else {
        playTone('wrong', state.preferences.muted);
        window.setTimeout(() => setFlipped([]), 700);
      }
    }
  };

  const resetBoard = () => {
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setSeed((s) => s + 1);
  };

  const handleSeqAnswer = (i: number) => {
    const s = SEQUENCES[seqIdx];
    const ok = i === s.ans;
    playTone(ok ? 'correct' : 'wrong', state.preferences.muted);
    setSeqFeedback(`${ok ? 'Correct!' : 'Not quite.'} ${s.exp}`);
    recordEvent({
      gameId: 'memory-master',
      topicId: 'math-sequences-series',
      subject: 'mathematics',
      difficulty: 'beginner',
      isCorrect: ok,
      responseTimeSec: 9,
      attempts: 1,
      hintsUsed: 0,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('pairs')}
            className="px-4 py-2 rounded-lg text-xs font-semibold border"
            style={{
              backgroundColor: mode === 'pairs' ? 'var(--accent-soft)' : 'var(--bg-surface)',
              borderColor: mode === 'pairs' ? 'var(--accent)' : 'var(--border-subtle)',
              color: mode === 'pairs' ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            Formula Pairs
          </button>
          <button
            type="button"
            onClick={() => setMode('sequence')}
            className="px-4 py-2 rounded-lg text-xs font-semibold border"
            style={{
              backgroundColor: mode === 'sequence' ? 'var(--accent-soft)' : 'var(--bg-surface)',
              borderColor: mode === 'sequence' ? 'var(--accent)' : 'var(--border-subtle)',
              color: mode === 'sequence' ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            Number Sequences
          </button>
        </div>
        {mode === 'pairs' && (
          <div className="flex items-center gap-3 text-xs font-mono-num">
            <span>Pairs: {matched.length}/6</span>
            <span>Moves: {moves}</span>
            <button type="button" onClick={resetBoard} className="btn-secondary px-3 py-1.5 rounded-lg flex items-center gap-1">
              <RotateCcw className="w-3.5 h-3.5" /> Shuffle
            </button>
          </div>
        )}
      </div>

      {mode === 'pairs' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {deck.map((card) => {
            const isOpen = flipped.includes(card.uid) || matched.includes(card.id);
            const isDone = matched.includes(card.id);
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleFlip(card.uid, card.id)}
                className="h-24 rounded-xl border p-3 text-sm font-semibold transition-transform hover:-translate-y-0.5 flex items-center justify-center text-center"
                style={{
                  backgroundColor: isDone ? 'var(--status-ok-bg)' : isOpen ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  borderColor: isDone ? 'var(--status-ok)' : isOpen ? 'var(--accent)' : 'var(--border-subtle)',
                  color: isOpen ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                {isOpen ? card.label : 'Flip Card'}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="surface-card p-6 space-y-5 max-w-xl">
          <p className="text-xs font-mono-num" style={{ color: 'var(--text-muted)' }}>
            Sequence {seqIdx + 1} / {SEQUENCES.length}
          </p>
          <p className="font-mono-num text-2xl font-bold">{SEQUENCES[seqIdx].seq}</p>
          <div className="grid grid-cols-2 gap-3">
            {SEQUENCES[seqIdx].opts.map((opt, i) => (
              <button key={opt} type="button" onClick={() => handleSeqAnswer(i)} className="btn-secondary py-3 rounded-xl text-sm font-mono-num">
                {opt}
              </button>
            ))}
          </div>
          {seqFeedback && (
            <div className="surface-alt p-4 text-sm flex flex-col gap-3">
              <p>{seqFeedback}</p>
              <button
                type="button"
                onClick={() => {
                  setSeqIdx((s) => (s + 1) % SEQUENCES.length);
                  setSeqFeedback(null);
                }}
                className="btn-primary self-start px-4 py-2 rounded-lg text-xs"
              >
                Next Sequence
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

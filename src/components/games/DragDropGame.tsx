import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DifficultyLevel, SubjectId } from '../../types/eduplay';
import { playTone } from '../../utils/audio';

interface MatchRound {
  title: string;
  subject: SubjectId;
  topicId: string;
  difficulty: DifficultyLevel;
  pairs: Array<{ id: string; item: string; target: string; explain: string }>;
}

const ROUNDS: MatchRound[] = [
  {
    title: 'SI Units & Physical Quantities',
    subject: 'physics',
    topicId: 'phy-units-dimensions',
    difficulty: 'beginner',
    pairs: [
      { id: 'u1', item: 'Newton (N)', target: 'Force', explain: 'F = ma → kg·m/s² = 1 Newton.' },
      { id: 'u2', item: 'Joule (J)', target: 'Energy / Work', explain: 'W = F·d → N·m = 1 Joule.' },
      { id: 'u3', item: 'Pascal (Pa)', target: 'Pressure', explain: 'P = F/A → N/m² = 1 Pascal.' },
      { id: 'u4', item: 'Watt (W)', target: 'Power', explain: 'P = Energy / time → J/s = 1 Watt.' },
    ],
  },
  {
    title: 'Chemistry Formulas & Concepts',
    subject: 'chemistry',
    topicId: 'chem-01-mole-concept',
    difficulty: 'intermediate',
    pairs: [
      { id: 'c1', item: 'PV = nRT', target: 'Ideal Gas Law', explain: 'Relates pressure, volume, moles, and temperature.' },
      { id: 'c2', item: 'pH = −log[H⁺]', target: 'Acidity Scale', explain: 'Measures hydrogen ion concentration logarithmically.' },
      { id: 'c3', item: 'ΔG = ΔH − TΔS', target: 'Gibbs Free Energy', explain: 'Negative ΔG indicates a spontaneous process.' },
      { id: 'c4', item: 'k = A·e^(−Ea/RT)', target: 'Arrhenius Equation', explain: 'Models temperature effect on reaction rate constant.' },
    ],
  },
  {
    title: 'Calculus & Vector Rules',
    subject: 'mathematics',
    topicId: 'math-diff-methods',
    difficulty: 'advanced',
    pairs: [
      { id: 'm1', item: 'd/dx (sin x)', target: 'cos x', explain: 'Slope of the sine wave equals cosine at every point.' },
      { id: 'm2', item: 'A · B = 0', target: 'Perpendicular Vectors', explain: 'Dot product vanishes when θ = 90°.' },
      { id: 'm3', item: 'b² − 4ac < 0', target: 'Complex Roots', explain: 'Negative discriminant gives conjugate complex roots.' },
      { id: 'm4', item: '∫ (1/x) dx', target: 'ln|x| + C', explain: 'Antiderivative of reciprocal x is the natural logarithm.' },
    ],
  },
];

export function DragDropGame() {
  const { recordEvent, recordSession, state } = useApp();
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('beginner');
  const round = ROUNDS.find((r) => r.difficulty === difficulty) ?? ROUNDS[0];

  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [assignments, setAssignments] = useState<Record<string, string>>({}); // targetId -> itemId
  const [checked, setChecked] = useState(false);

  const shuffledItems = useMemo(() => {
    return [...round.pairs].sort((a, b) => a.item.localeCompare(b.item));
  }, [round]);

  const resetRound = (nextDiff: DifficultyLevel = difficulty) => {
    setDifficulty(nextDiff);
    setSelectedItem(null);
    setAssignments({});
    setChecked(false);
  };

  const assignToTarget = (targetPairId: string, itemId: string) => {
    if (checked) return;
    playTone('click', state.preferences.muted);
    setAssignments((prev) => {
      const next = { ...prev };
      // remove itemId from any previous slot
      for (const k of Object.keys(next)) {
        if (next[k] === itemId) delete next[k];
      }
      next[targetPairId] = itemId;
      return next;
    });
    setSelectedItem(null);
  };

  const handleCheck = () => {
    setChecked(true);
    let correct = 0;
    for (const p of round.pairs) {
      if (assignments[p.id] === p.id) correct += 1;
    }
    const accuracy = Math.round((correct / round.pairs.length) * 100);
    const pts = correct * 100;
    playTone(accuracy >= 75 ? 'levelup' : 'wrong', state.preferences.muted);
    recordEvent({
      gameId: 'drag-drop',
      topicId: round.topicId,
      subject: round.subject,
      difficulty,
      isCorrect: accuracy >= 75,
      responseTimeSec: 25,
      attempts: 1,
      hintsUsed: 0,
      prompt: round.title,
    });
    recordSession({
      gameId: 'drag-drop',
      topicId: round.topicId,
      subject: round.subject,
      score: pts,
      maxScore: round.pairs.length * 100,
      accuracy,
      hintsUsed: 0,
      xpEarned: Math.max(40, Math.round(pts * 0.45)),
      completed: true,
      difficulty,
      durationSec: 40,
    });
  };

  const allPlaced = round.pairs.every((p) => Boolean(assignments[p.id]));
  const correctCount = checked ? round.pairs.filter((p) => assignments[p.id] === p.id).length : 0;

  return (
    <div className="surface-card p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5">
          {(['beginner', 'intermediate', 'advanced'] as DifficultyLevel[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => resetRound(d)}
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
        <span className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
          {round.title}
        </span>
      </div>

      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
        Drag each formula/unit card onto its matching target slot — or click a card first, then click a target slot (mobile & keyboard friendly).
      </p>

      {/* Draggable Bank */}
      <div className="flex flex-wrap gap-2">
        {shuffledItems.map((item) => {
          const isUsed = Object.values(assignments).includes(item.id);
          const isPicked = selectedItem === item.id;
          return (
            <button
              key={item.id}
              type="button"
              draggable={!checked}
              onDragStart={(e) => e.dataTransfer.setData('text/plain', item.id)}
              onClick={() => !checked && setSelectedItem(isPicked ? null : item.id)}
              className="px-4 py-2 rounded-xl border font-mono-num text-xs font-bold transition-all cursor-grab active:cursor-grabbing"
              style={{
                backgroundColor: isPicked ? 'var(--accent)' : isUsed ? 'var(--bg-surface-alt)' : 'var(--bg-elevated)',
                color: isPicked ? 'var(--accent-contrast)' : 'var(--text-primary)',
                borderColor: isPicked ? 'var(--accent)' : 'var(--border-subtle)',
                opacity: isUsed ? 0.55 : 1,
              }}
            >
              {item.item}
            </button>
          );
        })}
      </div>

      {/* Drop Targets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {round.pairs.map((pair) => {
          const assignedId = assignments[pair.id];
          const assignedItem = round.pairs.find((x) => x.id === assignedId);
          const isRight = checked && assignedId === pair.id;
          const isWrong = checked && assignedId !== pair.id;
          return (
            <div
              key={pair.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const droppedId = e.dataTransfer.getData('text/plain');
                if (droppedId) assignToTarget(pair.id, droppedId);
              }}
              onClick={() => selectedItem && assignToTarget(pair.id, selectedItem)}
              className="surface-alt p-4 rounded-xl border border-dashed transition-colors cursor-pointer space-y-2"
              style={{
                borderColor: isRight ? 'var(--status-ok)' : isWrong ? 'var(--status-alert)' : selectedItem ? 'var(--accent)' : 'var(--border-subtle)',
                backgroundColor: isRight ? 'var(--status-ok-bg)' : isWrong ? 'var(--status-alert-bg)' : undefined,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">{pair.target}</span>
                <span
                  className="px-2.5 py-1 rounded-lg font-mono-num text-xs font-semibold border"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                >
                  {assignedItem ? assignedItem.item : 'Drop / Click here'}
                </span>
              </div>
              {checked && (
                <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {isRight ? '✓ Correct: ' : `Correct match: ${pair.item} — `}{pair.explain}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        {checked ? (
          <p className="text-sm font-semibold flex items-center gap-1.5" style={{ color: correctCount === round.pairs.length ? 'var(--status-ok)' : 'var(--status-warn)' }}>
            <CheckCircle2 className="w-4 h-4" />
            {correctCount}/{round.pairs.length} matched correctly · +{correctCount * 100} pts
          </p>
        ) : (
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Placed {Object.keys(assignments).length}/{round.pairs.length} cards
          </span>
        )}
        <div className="flex gap-2">
          <button type="button" onClick={() => resetRound(difficulty)} className="btn-secondary px-4 py-2 rounded-xl text-xs flex items-center gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" /> Replay
          </button>
          {!checked && (
            <button type="button" disabled={!allPlaced} onClick={handleCheck} className="btn-primary px-5 py-2 rounded-xl text-xs disabled:opacity-45">
              Check Matches
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

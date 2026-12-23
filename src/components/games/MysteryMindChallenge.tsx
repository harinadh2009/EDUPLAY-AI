import React, { useState } from 'react';
import { CheckCircle2, Eye } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { playTone } from '../../utils/audio';

const CASES = [
  {
    id: 'case-1',
    title: 'Case 01: The Silent Solar Array',
    brief: 'Orbital Wing B lost voltage output right after passing through a dust cloud, yet the fuse is intact.',
    clues: [
      'Clue 1: Current drops to zero when dust covers the panel glass.',
      'Clue 2: Ultraviolet lamps restore full current even at low brightness.',
      'Clue 3: Bright red laser light still produces zero electron ejection.',
    ],
    question: 'Which physical law best explains why brightness alone failed to restart the sensor?',
    options: [
      'Ohm’s Law resistance spike',
      'Photoelectric threshold frequency (K_max = hν − φ₀)',
      'Doppler shift of sunlight',
      'Thermal expansion of silicon',
    ],
    correct: 1,
    explanation:
      'In the photoelectric effect, each photon needs frequency ν ≥ ν₀ to eject electrons. Red light photons lack energy regardless of intensity.',
  },
  {
    id: 'case-2',
    title: 'Case 02: The Cloudy Sample Tube',
    brief: 'Three unlabeled vials sit in Lab Bay 3. A chemist must identify the phenolic compound safely.',
    clues: [
      'Clue 1: Vial X does not fizz with sodium bicarbonate (not a strong carboxylic acid).',
      'Clue 2: Adding neutral FeCl₃ turns Vial X deep violet.',
      'Clue 3: It has stronger acidity than ethanol because its anion spreads charge into a ring.',
    ],
    question: 'What is inside Vial X?',
    options: ['Ethanol', 'Phenol', 'Acetone', 'Hexane'],
    correct: 1,
    explanation:
      'Neutral FeCl₃ gives a diagnostic violet complex with phenolic –OH groups, and phenoxide resonance raises acidity above alcohols.',
  },
];

export function MysteryMindChallenge() {
  const { recordEvent, recordSession, state, showToast } = useApp();
  const [caseIdx, setCaseIdx] = useState(0);
  const [revealed, setRevealed] = useState<number[]>([0]);
  const [choice, setChoice] = useState<number | null>(null);

  const cur = CASES[caseIdx];

  const revealClue = (i: number) => {
    if (!revealed.includes(i)) {
      setRevealed((r) => [...r, i]);
      playTone('hint', state.preferences.muted);
    }
  };

  const submit = (idx: number) => {
    if (choice !== null) return;
    setChoice(idx);
    const ok = idx === cur.correct;
    playTone(ok ? 'correct' : 'wrong', state.preferences.muted);
    recordEvent({
      gameId: 'mystery-mind',
      topicId: caseIdx === 0 ? 'phy-photoelectric' : 'chem-26-phenols',
      subject: 'logic',
      difficulty: 'intermediate',
      isCorrect: ok,
      responseTimeSec: 22,
      attempts: 1,
      hintsUsed: Math.max(0, revealed.length - 1),
    });
    if (ok) {
      recordSession({
        gameId: 'mystery-mind',
        subject: 'logic',
        score: 880,
        maxScore: 1000,
        accuracy: 100,
        hintsUsed: Math.max(0, revealed.length - 1),
        xpEarned: 150,
        completed: true,
        difficulty: 'intermediate',
        durationSec: 75,
      });
      showToast('Mystery solved! +150 XP earned.', 'success');
    }
  };

  const nextCase = () => {
    setCaseIdx((i) => (i + 1) % CASES.length);
    setRevealed([0]);
    setChoice(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-5 surface-card p-5 space-y-4">
        <div>
          <p className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>Evidence Locker</p>
          <h3 className="font-display text-xl font-bold mt-0.5">{cur.title}</h3>
          <p className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>{cur.brief}</p>
        </div>

        <div className="space-y-2.5">
          {cur.clues.map((c, i) => {
            const open = revealed.includes(i);
            return (
              <div key={i} className="surface-alt p-3.5 rounded-xl">
                {open ? (
                  <p className="text-xs leading-relaxed">{c}</p>
                ) : (
                  <button
                    type="button"
                    onClick={() => revealClue(i)}
                    className="w-full text-left text-xs font-semibold flex items-center gap-2"
                    style={{ color: 'var(--accent)' }}
                  >
                    <Eye className="w-3.5 h-3.5" /> Inspect Clue {i + 1}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-7 surface-card p-6 space-y-5">
        <h4 className="font-display text-lg font-bold">{cur.question}</h4>
        <div className="space-y-2.5">
          {cur.options.map((opt, oi) => (
            <button
              key={opt}
              type="button"
              disabled={choice !== null}
              onClick={() => submit(oi)}
              className="w-full p-4 rounded-xl border text-left text-sm font-medium flex items-center justify-between"
              style={{
                backgroundColor:
                  choice === null
                    ? 'var(--bg-surface-alt)'
                    : oi === cur.correct
                    ? 'var(--status-ok-bg)'
                    : choice === oi
                    ? 'var(--status-alert-bg)'
                    : 'var(--bg-surface-alt)',
                borderColor:
                  choice === null
                    ? 'var(--border-subtle)'
                    : oi === cur.correct
                    ? 'var(--status-ok)'
                    : choice === oi
                    ? 'var(--status-alert)'
                    : 'var(--border-subtle)',
              }}
            >
              <span>{opt}</span>
              {choice !== null && oi === cur.correct && <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--status-ok)' }} />}
            </button>
          ))}
        </div>

        {choice !== null && (
          <div className="surface-alt p-4 space-y-3">
            <p className="text-sm font-semibold" style={{ color: choice === cur.correct ? 'var(--status-ok)' : 'var(--status-alert)' }}>
              {choice === cur.correct ? 'Deduction Confirmed!' : 'Re-check the Clues'}
            </p>
            <p className="text-sm">{cur.explanation}</p>
            <button type="button" onClick={nextCase} className="btn-primary px-4 py-2 rounded-lg text-xs">
              Next Case File
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

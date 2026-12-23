import React, { useState } from 'react';
import { Compass, Lock, Unlock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { playTone } from '../../utils/audio';

const NODES = [
  {
    id: 'n1',
    name: 'Beacon Alpha',
    x: 16,
    y: 72,
    subject: 'physics' as const,
    topicId: 'phy-gravitation',
    prompt: 'What is Earth’s approximate escape velocity?',
    opts: ['7.9 km/s', '11.2 km/s', '9.8 km/s', '16.5 km/s'],
    ans: 1,
    relic: 'Gravity Compass',
  },
  {
    id: 'n2',
    name: 'Coral Ridge',
    x: 38,
    y: 35,
    subject: 'chemistry' as const,
    topicId: 'chem-12-periodicity',
    prompt: 'Which element has the highest electronegativity?',
    opts: ['Oxygen', 'Nitrogen', 'Fluorine', 'Chlorine'],
    ans: 2,
    relic: 'Halogen Crystal',
  },
  {
    id: 'n3',
    name: 'Prime Arch',
    x: 64,
    y: 65,
    subject: 'mathematics' as const,
    topicId: 'math-properties-triangles',
    prompt: 'Sum of interior angles in any Euclidean triangle is:',
    opts: ['90°', '180°', '270°', '360°'],
    ans: 1,
    relic: 'Astrolabe Ring',
  },
  {
    id: 'n4',
    name: 'Crown Vault',
    x: 84,
    y: 28,
    subject: 'physics' as const,
    topicId: 'phy-em-waves',
    prompt: 'Approximate speed of light in vacuum is:',
    opts: ['3 × 10⁶ m/s', '3 × 10⁸ m/s', '3 × 10¹⁰ m/s', '1.5 × 10⁸ m/s'],
    ans: 1,
    relic: 'Starlight Relic',
  },
];

export function KnowledgeTreasureHunt() {
  const { recordEvent, recordSession, state, showToast } = useApp();
  const [unlocked, setUnlocked] = useState<string[]>([]);
  const [activeId, setActiveId] = useState<string>('n1');
  const [msg, setMsg] = useState<string | null>(null);

  const node = NODES.find((n) => n.id === activeId)!;

  const answer = (idx: number) => {
    const ok = idx === node.ans;
    playTone(ok ? 'correct' : 'wrong', state.preferences.muted);
    recordEvent({
      gameId: 'treasure-hunt',
      topicId: node.topicId,
      subject: node.subject,
      difficulty: 'beginner',
      isCorrect: ok,
      responseTimeSec: 11,
      attempts: 1,
      hintsUsed: 0,
    });
    if (ok) {
      if (!unlocked.includes(node.id)) {
        const next = [...unlocked, node.id];
        setUnlocked(next);
        setMsg(`Relic unlocked: ${node.relic}!`);
        if (next.length === NODES.length) {
          recordSession({
            gameId: 'treasure-hunt',
            subject: 'general',
            score: 1000,
            maxScore: 1000,
            accuracy: 100,
            hintsUsed: 0,
            xpEarned: 190,
            completed: true,
            difficulty: 'beginner',
            durationSec: 90,
          });
          showToast('All 4 sector relics recovered! +190 XP', 'success');
        }
      }
    } else {
      setMsg('Incorrect coordinate key. Try again!');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-7 surface-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold flex items-center gap-2">
            <Compass className="w-4 h-4" style={{ color: 'var(--accent)' }} /> Meridian Treasure Map
          </h3>
          <span className="font-mono-num text-xs" style={{ color: 'var(--status-ok)' }}>
            Relics: {unlocked.length}/{NODES.length}
          </span>
        </div>

        <div className="relative h-72 rounded-xl border overflow-hidden" style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)' }}>
          <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
            <polyline
              points={NODES.map((n) => `${n.x},${n.y}`).join(' ')}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="0.6"
              strokeDasharray="2 2"
            />
          </svg>
          {NODES.map((n) => {
            const done = unlocked.includes(n.id);
            const active = activeId === n.id;
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  setActiveId(n.id);
                  setMsg(null);
                }}
                style={{
                  left: `${n.x}%`,
                  top: `${n.y}%`,
                  transform: 'translate(-50%, -50%)',
                  backgroundColor: done ? 'var(--status-ok)' : active ? 'var(--accent)' : 'var(--bg-surface)',
                  color: done || active ? '#061024' : 'var(--text-primary)',
                  borderColor: done ? 'var(--status-ok)' : 'var(--accent)',
                }}
                className="absolute px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 shadow-md"
              >
                {done ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>{n.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-5 surface-card p-5 space-y-4">
        <p className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
          {node.name} · {node.subject.toUpperCase()}
        </p>
        <h4 className="font-semibold text-base">{node.prompt}</h4>
        <div className="space-y-2">
          {node.opts.map((opt, i) => (
            <button
              key={opt}
              type="button"
              disabled={unlocked.includes(node.id)}
              onClick={() => answer(i)}
              className="btn-secondary w-full py-2.5 px-4 rounded-xl text-left text-sm disabled:opacity-60"
            >
              {opt}
            </button>
          ))}
        </div>
        {msg && <p className="text-sm font-medium" style={{ color: msg.includes('unlocked') ? 'var(--status-ok)' : 'var(--status-warn)' }}>{msg}</p>}
      </div>
    </div>
  );
}

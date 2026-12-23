import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { playTone } from '../../utils/audio';

type TileType = 'empty' | 'solar' | 'habitat' | 'hydro' | 'lab' | 'park';

const TOOLS: Array<{ id: Exclude<TileType, 'empty'>; label: string; cost: number; power: number; water: number; green: number; edu: number; sym: string }> = [
  { id: 'solar', label: 'Solar Array', cost: 120, power: 35, water: 0, green: 10, edu: 0, sym: '☀' },
  { id: 'habitat', label: 'Habitat Dome', cost: 150, power: -15, water: -15, green: -5, edu: 5, sym: '⌂' },
  { id: 'hydro', label: 'Water Filter', cost: 110, power: -10, water: 35, green: 5, edu: 0, sym: '≈' },
  { id: 'lab', label: 'STEM Academy', cost: 180, power: -15, water: -5, green: 0, edu: 40, sym: 'Δ' },
  { id: 'park', label: 'Bio Garden', cost: 80, power: 0, water: -5, green: 30, edu: 5, sym: '✿' },
];

export function BuildYourCity() {
  const { recordSession, state, showToast } = useApp();
  const [grid, setGrid] = useState<TileType[]>(Array(16).fill('empty'));
  const [selected, setSelected] = useState<Exclude<TileType, 'empty'>>('solar');
  const [budget, setBudget] = useState(1000);
  const [claimed, setClaimed] = useState(false);

  const stats = grid.reduce(
    (acc, cell) => {
      const def = TOOLS.find((t) => t.id === cell);
      if (!def) return acc;
      return {
        power: acc.power + def.power,
        water: acc.water + def.water,
        green: acc.green + def.green,
        edu: acc.edu + def.edu,
      };
    },
    { power: 20, water: 20, green: 15, edu: 10 },
  );

  const goalMet = stats.power >= 50 && stats.water >= 40 && stats.green >= 40 && stats.edu >= 50;

  const place = (i: number) => {
    const cur = grid[i];
    if (cur !== 'empty') {
      const refund = TOOLS.find((t) => t.id === cur)?.cost ?? 0;
      const next = [...grid];
      next[i] = 'empty';
      setGrid(next);
      setBudget((b) => b + refund);
      playTone('click', state.preferences.muted);
      return;
    }
    const def = TOOLS.find((t) => t.id === selected)!;
    if (budget < def.cost) {
      showToast('Insufficient budget! Click a placed building to refund.', 'warn');
      return;
    }
    const next = [...grid];
    next[i] = selected;
    setGrid(next);
    setBudget((b) => b - def.cost);
    playTone('step', state.preferences.muted);
  };

  const resetCity = () => {
    setGrid(Array(16).fill('empty'));
    setBudget(1000);
    setClaimed(false);
  };

  const claimReward = () => {
    if (!goalMet || claimed) return;
    setClaimed(true);
    recordSession({
      gameId: 'build-your-city',
      subject: 'mathematics',
      score: Math.min(1000, 600 + budget),
      maxScore: 1000,
      accuracy: 100,
      hintsUsed: 0,
      xpEarned: 220,
      completed: true,
      difficulty: 'intermediate',
      durationSec: 120,
    });
    showToast('Sustainable colony certified! +220 XP earned.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Budget', val: `${budget} cr`, ok: budget >= 0 },
          { label: 'Power (≥50)', val: `${stats.power}`, ok: stats.power >= 50 },
          { label: 'Water (≥40)', val: `${stats.water}`, ok: stats.water >= 40 },
          { label: 'Green (≥40)', val: `${stats.green}`, ok: stats.green >= 40 },
          { label: 'STEM (≥50)', val: `${stats.edu}`, ok: stats.edu >= 50 },
        ].map((m) => (
          <div key={m.label} className="surface-card p-3">
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{m.label}</p>
            <p className="font-mono-num text-xl font-bold mt-0.5" style={{ color: m.ok ? 'var(--status-ok)' : 'var(--text-primary)' }}>
              {m.val}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 surface-card p-5 space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="font-display font-bold">Orbital Colony Grid (4×4)</h3>
            <button type="button" onClick={resetCity} className="btn-secondary px-3 py-1.5 rounded-lg text-xs flex items-center gap-1">
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2.5">
            {grid.map((cell, i) => {
              const def = TOOLS.find((t) => t.id === cell);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => place(i)}
                  className="aspect-square rounded-xl border flex flex-col items-center justify-center p-2 text-center transition-colors"
                  style={{
                    backgroundColor: def ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                    borderColor: def ? 'var(--accent)' : 'var(--border-subtle)',
                  }}
                >
                  <span className="text-2xl">{def ? def.sym : '+'}</span>
                  <span className="text-[10px] font-medium mt-1" style={{ color: 'var(--text-secondary)' }}>
                    {def ? def.label.split(' ')[0] : 'Build'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 surface-card p-5 space-y-4">
          <h4 className="font-semibold text-sm">Select Module to Construct</h4>
          <div className="space-y-2">
            {TOOLS.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => setSelected(tool.id)}
                className="w-full p-3 rounded-xl border text-left flex items-center justify-between gap-2"
                style={{
                  backgroundColor: selected === tool.id ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                  borderColor: selected === tool.id ? 'var(--accent)' : 'var(--border-subtle)',
                }}
              >
                <div>
                  <p className="text-sm font-semibold">
                    {tool.sym} {tool.label}
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    P {tool.power >= 0 ? `+${tool.power}` : tool.power} · W {tool.water >= 0 ? `+${tool.water}` : tool.water} · G {tool.green >= 0 ? `+${tool.green}` : tool.green} · E {tool.edu >= 0 ? `+${tool.edu}` : tool.edu}
                  </p>
                </div>
                <span className="font-mono-num text-xs font-bold">{tool.cost} cr</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!goalMet || claimed}
            onClick={claimReward}
            className="btn-primary w-full py-3 rounded-xl text-sm disabled:opacity-45"
          >
            {claimed ? 'Colony Certified!' : goalMet ? 'Certify Colony & Claim +220 XP' : 'Meet All 4 Metric Targets to Certify'}
          </button>
        </div>
      </div>
    </div>
  );
}

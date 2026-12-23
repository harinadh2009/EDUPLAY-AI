import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { playTone } from '../../utils/audio';

export function ScienceExplorer() {
  const { recordEvent, recordSession, state, showToast } = useApp();
  const [lab, setLab] = useState<'ohm' | 'ph' | 'projectile'>('ohm');
  const [voltage, setVoltage] = useState(12);
  const [resistance, setResistance] = useState(6);
  const [acidVol, setAcidVol] = useState(30);
  const [angle, setAngle] = useState(30);
  const [feedback, setFeedback] = useState<string | null>(null);

  const current = voltage / resistance;
  const pH = Math.max(1, Math.min(13, 1 + (acidVol / 100) * 12));
  const range = (40 * 40 * Math.sin((2 * angle * Math.PI) / 180)) / 9.8;

  const checkLab = () => {
    let ok = false;
    let msg = '';
    if (lab === 'ohm') {
      ok = Math.abs(current - 4) <= 0.15;
      msg = ok ? 'Circuit calibrated to exactly 4.0 A! (V = I·R)' : `Current is ${current.toFixed(2)} A. Adjust V or R to hit 4.0 A.`;
    } else if (lab === 'ph') {
      ok = Math.abs(pH - 7) <= 0.5;
      msg = ok ? 'Neutral equilibrium achieved at pH ≈ 7.0!' : `Current pH is ${pH.toFixed(1)}. Balance reagent ratio near pH 7.0.`;
    } else {
      ok = Math.abs(angle - 45) <= 2;
      msg = ok ? `Optimal launch range achieved (${range.toFixed(1)} m at ${angle}°)!` : `Range is ${range.toFixed(1)} m. Hint: max sin(2θ) happens at 45°.`;
    }

    setFeedback(msg);
    playTone(ok ? 'correct' : 'wrong', state.preferences.muted);
    recordEvent({
      gameId: 'science-explorer',
      topicId: lab === 'ohm' ? 'phy-current-electricity' : lab === 'ph' ? 'chem-06-equilibrium' : 'phy-kinematics',
      subject: lab === 'ph' ? 'chemistry' : 'physics',
      difficulty: 'beginner',
      isCorrect: ok,
      responseTimeSec: 16,
      attempts: 1,
      hintsUsed: 0,
    });
    if (ok) {
      recordSession({
        gameId: 'science-explorer',
        subject: lab === 'ph' ? 'chemistry' : 'physics',
        score: 940,
        maxScore: 1000,
        accuracy: 100,
        hintsUsed: 0,
        xpEarned: 170,
        completed: true,
        difficulty: 'beginner',
        durationSec: 65,
      });
      showToast('Lab objective verified! +170 XP earned.', 'success');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'ohm', label: 'Physics: Ohm’s Law Lab' },
          { id: 'ph', label: 'Chemistry: pH Titration Lab' },
          { id: 'projectile', label: 'Physics: Projectile Angle Lab' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setLab(item.id as 'ohm' | 'ph' | 'projectile');
              setFeedback(null);
            }}
            className="px-4 py-2 rounded-lg text-xs font-semibold border"
            style={{
              backgroundColor: lab === item.id ? 'var(--accent-soft)' : 'var(--bg-surface)',
              borderColor: lab === item.id ? 'var(--accent)' : 'var(--border-subtle)',
              color: lab === item.id ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 surface-card p-6 space-y-4">
          {lab === 'ohm' && (
            <>
              <h3 className="font-display text-xl font-bold">Objective: Calibrate Circuit to 4.0 A</h3>
              <svg viewBox="0 0 420 180" className="w-full h-44 rounded-xl border" style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)' }}>
                <rect x="65" y="34" width="290" height="112" rx="14" fill="none" stroke="var(--accent)" strokeWidth="3" />
                <text x="165" y="96" fill="currentColor" fontSize="22" fontFamily="JetBrains Mono" fontWeight="700">
                  {current.toFixed(2)} A
                </text>
                <text x="36" y="94" fill="var(--status-warn)" fontSize="12" fontFamily="JetBrains Mono">{voltage}V</text>
                <text x="195" y="24" fill="var(--accent-secondary)" fontSize="12" fontFamily="JetBrains Mono">{resistance}Ω</text>
              </svg>
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="text-xs space-y-1.5">
                  <div className="flex justify-between"><span>Voltage (V)</span><span className="font-mono-num">{voltage} V</span></div>
                  <input type="range" min={2} max={24} value={voltage} onChange={(e) => setVoltage(Number(e.target.value))} className="w-full accent-sky-400" />
                </label>
                <label className="text-xs space-y-1.5">
                  <div className="flex justify-between"><span>Resistance (R)</span><span className="font-mono-num">{resistance} Ω</span></div>
                  <input type="range" min={1} max={12} value={resistance} onChange={(e) => setResistance(Number(e.target.value))} className="w-full accent-violet-400" />
                </label>
              </div>
            </>
          )}

          {lab === 'ph' && (
            <>
              <h3 className="font-display text-xl font-bold">Objective: Neutralize Solution to pH 7.0</h3>
              <div className="h-44 rounded-xl border flex flex-col items-center justify-center gap-2" style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)' }}>
                <div
                  className="w-28 h-24 rounded-b-2xl border-2 transition-colors"
                  style={{
                    borderColor: 'var(--text-muted)',
                    backgroundColor: pH < 6.4 ? 'rgba(244,63,94,0.55)' : pH > 7.6 ? 'rgba(56,189,248,0.55)' : 'rgba(52,211,153,0.65)',
                  }}
                />
                <p className="font-mono-num text-sm font-bold">
                  pH {pH.toFixed(1)} · {pH < 6.5 ? 'Acidic' : pH > 7.5 ? 'Basic' : 'Neutral'}
                </p>
              </div>
              <label className="text-xs space-y-1.5 block">
                <div className="flex justify-between"><span>Base Reagent Added (%)</span><span className="font-mono-num">{acidVol}%</span></div>
                <input type="range" min={0} max={100} value={acidVol} onChange={(e) => setAcidVol(Number(e.target.value))} className="w-full accent-emerald-400" />
              </label>
            </>
          )}

          {lab === 'projectile' && (
            <>
              <h3 className="font-display text-xl font-bold">Objective: Maximize Range (u = 40 m/s)</h3>
              <svg viewBox="0 0 420 180" className="w-full h-44 rounded-xl border" style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)' }}>
                <line x1="25" y1="152" x2="395" y2="152" stroke="currentColor" strokeOpacity="0.4" />
                <polyline
                  points={Array.from({ length: 24 })
                    .map((_, i) => {
                      const f = i / 23;
                      const x = 25 + f * 350 * (range / 170);
                      const y = 152 - Math.sin(f * Math.PI) * 110 * Math.sin((angle * Math.PI) / 180);
                      return `${x.toFixed(1)},${y.toFixed(1)}`;
                    })
                    .join(' ')}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="3"
                />
                <text x="26" y="28" fill="currentColor" fontSize="12" fontFamily="JetBrains Mono">
                  Angle: {angle}° · Horizontal Range: {range.toFixed(1)} m
                </text>
              </svg>
              <label className="text-xs space-y-1.5 block">
                <div className="flex justify-between"><span>Launch Angle (θ)</span><span className="font-mono-num">{angle}°</span></div>
                <input type="range" min={10} max={85} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full accent-amber-400" />
              </label>
            </>
          )}

          <button type="button" onClick={checkLab} className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Verify Lab Reading
          </button>
          {feedback && <p className="text-sm font-medium" style={{ color: 'var(--accent)' }}>{feedback}</p>}
        </div>

        <div className="lg:col-span-5 surface-card p-5 space-y-3">
          <h4 className="font-semibold text-sm">Safe Virtual Experiment Notes</h4>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {lab === 'ohm'
              ? 'Ohm’s Law states current I is directly proportional to potential difference V and inversely proportional to resistance R.'
              : lab === 'ph'
              ? 'Neutralization balances H⁺ and OH⁻ ions near pH 7.0 where indicator color shifts smoothly to emerald green.'
              : 'Ignoring air resistance, horizontal range R = (u² sin 2θ)/g reaches its peak when 2θ = 90°, i.e. θ = 45°.'}
          </p>
        </div>
      </div>
    </div>
  );
}

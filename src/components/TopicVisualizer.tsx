import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { SyllabusTopic } from '../types/eduplay';

interface Props {
  topic: SyllabusTopic;
}

export function TopicVisualizer({ topic }: Props) {
  const [valA, setValA] = useState(topic.simParams.defaultA);
  const [valB, setValB] = useState(topic.simParams.defaultB);
  const [playing, setPlaying] = useState(true);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    setValA(topic.simParams.defaultA);
    setValB(topic.simParams.defaultB);
    setPhase(0);
  }, [topic.id, topic.simParams.defaultA, topic.simParams.defaultB]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setPhase((p) => (p + 0.08) % (Math.PI * 20));
    }, 60);
    return () => window.clearInterval(id);
  }, [playing]);

  const reset = () => {
    setValA(topic.simParams.defaultA);
    setValB(topic.simParams.defaultB);
    setPhase(0);
  };

  const renderCanvas = () => {
    const k = topic.visualKind;

    // 1. Kinematics / Projectile Trajectory
    if (k === 'kinematics') {
      const u = Math.max(10, valA);
      const deg = Math.max(10, Math.min(82, valB));
      const rad = (deg * Math.PI) / 180;
      const g = 9.8;
      const range = (u * u * Math.sin(2 * rad)) / g;
      const hMax = (u * u * Math.sin(rad) * Math.sin(rad)) / (2 * g);
      const tFlight = (2 * u * Math.sin(rad)) / g;
      const pts: string[] = [];
      for (let i = 0; i <= 32; i++) {
        const frac = i / 32;
        const px = 40 + frac * 420 * Math.min(1, range / 370);
        const py = 215 - (4 * hMax * frac * (1 - frac)) * 1.15;
        pts.push(`${px.toFixed(1)},${Math.max(20, py).toFixed(1)}`);
      }
      const prog = (phase * 0.25) % 1;
      const bx = 40 + prog * 420 * Math.min(1, range / 370);
      const by = Math.max(20, 215 - 4 * hMax * prog * (1 - prog) * 1.15);
      return (
        <>
          <svg viewBox="0 0 500 245" className="w-full h-56 sm:h-64" role="img" aria-label="Projectile trajectory simulator">
            <line x1="35" y1="215" x2="475" y2="215" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
            <line x1="40" y1="20" x2="40" y2="215" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
            <polyline points={pts.join(' ')} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="5 4" />
            <circle cx={bx} cy={by} r="7" fill="var(--accent-secondary)" />
            <text x="48" y="34" fill="currentColor" fontSize="11" fontFamily="JetBrains Mono">
              Range: {range.toFixed(1)} m  ·  H_max: {hMax.toFixed(1)} m  ·  T: {tFlight.toFixed(2)} s
            </text>
          </svg>
        </>
      );
    }

    // 2. Vernier Calipers / Least Count
    if (k === 'vernier') {
      const ms = Math.max(0, Math.min(30, valA));
      const vs = Math.max(0, Math.min(9, valB));
      const reading = ms + vs * 0.1;
      const jawX = 80 + ms * 8 + vs * 0.8;
      return (
        <svg viewBox="0 0 500 245" className="w-full h-56 sm:h-64" role="img" aria-label="Interactive Vernier caliper scale">
          <rect x="40" y="78" width="420" height="44" rx="6" fill="var(--bg-surface-alt)" stroke="var(--border-subtle)" />
          {Array.from({ length: 35 }).map((_, i) => (
            <g key={i}>
              <line x1={60 + i * 11} y1="122" x2={60 + i * 11} y2={i % 5 === 0 ? 96 : 108} stroke="currentColor" strokeOpacity="0.7" strokeWidth="1.2" />
              {i % 5 === 0 && <text x={56 + i * 11} y="92" fill="currentColor" fontSize="10">{i}</text>}
            </g>
          ))}
          <rect x={jawX} y="124" width="130" height="42" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.5" />
          {Array.from({ length: 10 }).map((_, i) => (
            <line key={i} x1={jawX + 10 + i * 10} y1="124" x2={jawX + 10 + i * 10} y2={i === Math.round(vs) ? 154 : 140} stroke={i === Math.round(vs) ? 'var(--accent)' : 'currentColor'} strokeWidth={i === Math.round(vs) ? 2.5 : 1} />
          ))}
          <text x="44" y="42" fill="var(--accent)" fontSize="14" fontFamily="JetBrains Mono" fontWeight="600">
            Total Reading = {reading.toFixed(2)} mm (MSR {ms} + VSR {vs} × 0.1)
          </text>
        </svg>
      );
    }

    // 3. Waves / SHM / Sound / AC / Wave Optics
    if (k === 'wave' || k === 'shm') {
      const freq = Math.max(1, valA * 0.45);
      const amp = Math.max(12, Math.min(72, valB * 7));
      const pts: string[] = [];
      for (let x = 30; x <= 470; x += 6) {
        const t = (x - 30) / 440;
        const y = 122 + Math.sin(t * Math.PI * 2 * freq - phase * 1.4) * amp;
        pts.push(`${x},${y.toFixed(1)}`);
      }
      return (
        <svg viewBox="0 0 500 245" className="w-full h-56 sm:h-64" role="img" aria-label="Interactive wave and oscillation visualizer">
          <line x1="30" y1="122" x2="475" y2="122" stroke="currentColor" strokeOpacity="0.3" strokeDasharray="4 4" />
          <polyline points={pts.join(' ')} fill="none" stroke="var(--accent)" strokeWidth="2.8" />
          <circle cx="250" cy={122 + Math.sin(0.5 * Math.PI * 2 * freq - phase * 1.4) * amp} r="6.5" fill="var(--accent-secondary)" />
          <text x="34" y="34" fill="currentColor" fontSize="11" fontFamily="JetBrains Mono">
            ω ≈ {(freq * 2 * Math.PI).toFixed(1)} rad/s  ·  Amplitude: {valB} {topic.simParams.unitB}
          </text>
        </svg>
      );
    }

    // 4. Ray Optics & Optical Instruments
    if (k === 'optics') {
      const u = Math.max(12, valA);
      const f = Math.max(5, Math.min(25, valB));
      const vDen = 1 / f - 1 / u;
      const v = Math.abs(vDen) < 0.004 ? 999 : 1 / vDen;
      const objX = Math.max(30, 250 - u * 3);
      const imgX = Math.min(470, Math.max(30, 250 + v * 2.2));
      return (
        <svg viewBox="0 0 500 245" className="w-full h-56 sm:h-64" role="img" aria-label="Convex lens ray tracing diagram">
          <line x1="25" y1="125" x2="475" y2="125" stroke="currentColor" strokeOpacity="0.4" />
          <ellipse cx="250" cy="125" rx="10" ry="72" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="2" />
          <circle cx={250 - f * 3} cy="125" r="3" fill="var(--status-warn)" />
          <circle cx={250 + f * 3} cy="125" r="3" fill="var(--status-warn)" />
          <line x1={objX} y1="125" x2={objX} y2="75" stroke="#34d399" strokeWidth="3" />
          <polyline points={`${objX},75 250,75 ${imgX},${v > 0 ? 175 : 75}`} fill="none" stroke="var(--accent-secondary)" strokeWidth="1.8" />
          <line x1={objX} y1="75" x2={imgX} y2={v > 0 ? 175 : 75} stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="4 3" />
          <text x="34" y="32" fill="currentColor" fontSize="11" fontFamily="JetBrains Mono">
            u = −{u} cm  ·  f = +{f} cm  ·  v ≈ {v === 999 ? '∞' : `${v.toFixed(1)} cm`}
          </text>
        </svg>
      );
    }

    // 5. Atomic Bohr Orbits / Photoelectric / Nuclear
    if (k === 'atomic' || k === 'nuclear') {
      const shells = Math.max(2, Math.min(5, Math.round(Math.abs(valA) % 5) + 2));
      return (
        <svg viewBox="0 0 500 245" className="w-full h-56 sm:h-64" role="img" aria-label="Atomic orbital and energy level model">
          {Array.from({ length: shells }).map((_, i) => {
            const r = 34 + i * 24;
            const ang = phase * (1.2 - i * 0.16) + i * 1.4;
            return (
              <g key={i}>
                <circle cx="250" cy="128" r={r} fill="none" stroke="var(--accent)" strokeOpacity="0.45" strokeDasharray={i === 0 ? undefined : '4 4'} />
                <circle cx={250 + Math.cos(ang) * r} cy={128 + Math.sin(ang) * r} r="5" fill="var(--accent-secondary)" />
              </g>
            );
          })}
          <circle cx="250" cy="128" r="14" fill="var(--accent)" />
          <text x="242" y="132" fill="var(--accent-contrast)" fontSize="10" fontWeight="700">+Z</text>
          <text x="30" y="30" fill="currentColor" fontSize="11" fontFamily="JetBrains Mono">
            E_n = −13.6 / {shells}² = {(-13.6 / (shells * shells)).toFixed(2)} eV
          </text>
        </svg>
      );
    }

    // 6. Circuit / Ohm's Law
    if (k === 'circuit' || k === 'electrostatics' || k === 'magnetism') {
      const V = Math.max(1, valA);
      const R = Math.max(1, valB);
      const I = V / R;
      return (
        <svg viewBox="0 0 500 245" className="w-full h-56 sm:h-64" role="img" aria-label="Interactive electrical circuit diagram">
          <rect x="100" y="55" width="300" height="140" rx="18" fill="none" stroke="var(--accent)" strokeWidth="2.5" />
          <rect x="78" y="102" width="44" height="46" rx="6" fill="var(--bg-surface)" stroke="var(--status-warn)" strokeWidth="2" />
          <text x="86" y="129" fill="currentColor" fontSize="11" fontFamily="JetBrains Mono">{V}V</text>
          <rect x="210" y="36" width="80" height="36" rx="6" fill="var(--bg-surface)" stroke="var(--accent-secondary)" strokeWidth="2" />
          <text x="228" y="58" fill="currentColor" fontSize="11" fontFamily="JetBrains Mono">R = {R}Ω</text>
          {Array.from({ length: 6 }).map((_, i) => {
            const p = ((phase * Math.max(0.25, I * 0.25)) + i / 6) % 1;
            const x = 100 + p * 300;
            return <circle key={i} cx={x} cy="195" r="4.5" fill="var(--status-ok)" />;
          })}
          <text x="34" y="28" fill="currentColor" fontSize="11" fontFamily="JetBrains Mono">
            Current I = V/R = {I.toFixed(2)} A  ·  Power P = {(V * I).toFixed(1)} W
          </text>
        </svg>
      );
    }

    // 7. Chemistry Equilibrium / Kinetics / Mole-Gas / Thermo
    if (k === 'equilibrium' || k === 'kinetics' || k === 'mole-gas' || k === 'thermo' || k === 'electrochem') {
      const pH = Math.max(1, Math.min(14, valB));
      const particleCount = 12;
      return (
        <svg viewBox="0 0 500 245" className="w-full h-56 sm:h-64" role="img" aria-label="Interactive molecular reaction and equilibrium chamber">
          <rect x="85" y="48" width="330" height="156" rx="16" fill="var(--bg-surface-alt)" stroke="var(--accent)" strokeWidth="2" />
          {Array.from({ length: particleCount }).map((_, i) => {
            const speed = 0.5 + (Math.abs(valA) / 60);
            const cx = 110 + ((i * 53 + phase * 32 * speed) % 280);
            const cy = 72 + Math.abs(Math.sin(phase * speed + i * 0.9)) * 110;
            return (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={i % 2 === 0 ? 7 : 5}
                fill={i % 2 === 0 ? 'var(--accent)' : 'var(--accent-secondary)'}
              />
            );
          })}
          <text x="32" y="28" fill="currentColor" fontSize="11" fontFamily="JetBrains Mono">
            {k === 'equilibrium' ? `pH = ${pH.toFixed(1)} (${pH < 7 ? 'Acidic' : pH > 7 ? 'Basic' : 'Neutral'})` : `Activity Index: ${valA} ${topic.simParams.unitA}`}  ·  {topic.formula.slice(0, 28)}
          </text>
        </svg>
      );
    }

    // 8. Organic Chemistry Benzene / Chain / Bonding / Biomolecule
    if (k === 'benzene' || k === 'organic-chain' || k === 'bonding' || k === 'biomolecule' || k === 'lattice' || k === 'periodic') {
      const cx = 250;
      const cy = 128;
      const r = 56 + (valA % 25) * 0.6;
      const hexPts = Array.from({ length: 6 })
        .map((_, i) => {
          const a = (i * Math.PI) / 3 - Math.PI / 6 + phase * 0.08;
          return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
        })
        .join(' ');
      return (
        <svg viewBox="0 0 500 245" className="w-full h-56 sm:h-64" role="img" aria-label="Interactive molecular structure geometry">
          <polygon points={hexPts} fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="2.8" />
          <circle cx={cx} cy={cy} r={r * 0.56} fill="none" stroke="var(--accent-secondary)" strokeWidth="2" strokeDasharray="5 4" />
          {Array.from({ length: 6 }).map((_, i) => {
            const a = (i * Math.PI) / 3 - Math.PI / 6 + phase * 0.08;
            return <circle key={i} cx={cx + Math.cos(a) * r} cy={cy + Math.sin(a) * r} r="8" fill="var(--bg-surface)" stroke="var(--accent)" strokeWidth="2" />;
          })}
          <text x="32" y="28" fill="currentColor" fontSize="11" fontFamily="JetBrains Mono">
            {k === 'benzene' ? 'Delocalized 6 π-e⁻ Ring' : k === 'periodic' ? 'Periodic Orbital Shell Map' : 'Molecular Bond Geometry'} · {topic.formula.slice(0, 26)}
          </text>
        </svg>
      );
    }

    // 9. Mathematics: Quadratic / Calculus Slope / Calculus Area / Conic / Trig / Vector
    if (k === 'quadratic' || k === 'calculus-slope' || k === 'calculus-area' || k === 'conic' || k === 'trig' || k === 'complex' || k === 'sets-fn' || k === 'matrix' || k === 'probability' || k === 'combinatorics' || k === 'sequence' || k === 'vector-3d') {
      const a = Math.max(0.25, Math.abs(valA) * 0.14);
      const shift = valB * 6;
      const curve: string[] = [];
      for (let i = -20; i <= 20; i++) {
        const x = 250 + i * 9;
        const yVal =
          k === 'trig'
            ? Math.sin((i + phase) * 0.25 * Math.max(0.5, a * 2)) * 55
            : k === 'calculus-area'
            ? -((i + 20) * (i + 20)) * 0.08 * a
            : -(i * i) * 0.22 * a + shift;
        curve.push(`${x},${Math.max(25, Math.min(220, 155 + yVal)).toFixed(1)}`);
      }
      return (
        <svg viewBox="0 0 500 245" className="w-full h-56 sm:h-64" role="img" aria-label="Interactive mathematical coordinate graph">
          <line x1="30" y1="155" x2="470" y2="155" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" />
          <line x1="250" y1="20" x2="250" y2="230" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" />
          {k === 'calculus-area' && (
            <polygon points={`250,155 ${curve.slice(20, 38).join(' ')} 412,155`} fill="var(--accent-soft)" />
          )}
          <polyline points={curve.join(' ')} fill="none" stroke="var(--accent)" strokeWidth="2.8" />
          <text x="32" y="28" fill="currentColor" fontSize="11" fontFamily="JetBrains Mono">
            a = {valA}  ·  b = {valB}  ·  {topic.formula.slice(0, 32)}
          </text>
        </svg>
      );
    }

    // Default: Units / Gravitation / Energy / Forces / Fluid / Rotation
    const radius = 38 + Math.min(48, Math.abs(valA) * 4.2);
    return (
      <svg viewBox="0 0 500 245" className="w-full h-56 sm:h-64" role="img" aria-label="Interactive scientific vector diagram">
        <circle cx="250" cy="128" r={radius} fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="2" />
        <circle cx={250 + Math.cos(phase * 0.5) * radius} cy={128 + Math.sin(phase * 0.5) * radius} r="8" fill="var(--accent-secondary)" />
        <line x1="250" y1="128" x2={250 + Math.cos(phase * 0.5) * radius} y2={128 + Math.sin(phase * 0.5) * radius} stroke="var(--status-warn)" strokeWidth="2" />
        <text x="32" y="28" fill="currentColor" fontSize="11" fontFamily="JetBrains Mono">
          {topic.simParams.labelA}: {valA} {topic.simParams.unitA}  ·  {topic.simParams.labelB}: {valB} {topic.simParams.unitB}
        </text>
      </svg>
    );
  };

  return (
    <div className="surface-alt p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
            Interactive Visual Lab
          </p>
          <p className="font-mono-num text-sm mt-0.5">{topic.formula}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="btn-secondary px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? 'Pause' : 'Play'}</span>
          </button>
          <button type="button" onClick={reset} className="btn-secondary p-1.5 rounded-lg" aria-label="Reset simulation">
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
        {renderCanvas()}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span style={{ color: 'var(--text-secondary)' }}>{topic.simParams.labelA}</span>
            <span className="font-mono-num font-semibold">
              {valA} {topic.simParams.unitA}
            </span>
          </div>
          <input
            type="range"
            min={topic.simParams.minA}
            max={topic.simParams.maxA}
            value={valA}
            onChange={(e) => setValA(Number(e.target.value))}
            className="w-full accent-sky-400"
          />
        </label>
        <label className="block space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span style={{ color: 'var(--text-secondary)' }}>{topic.simParams.labelB}</span>
            <span className="font-mono-num font-semibold">
              {valB} {topic.simParams.unitB}
            </span>
          </div>
          <input
            type="range"
            min={topic.simParams.minB}
            max={topic.simParams.maxB}
            value={valB}
            onChange={(e) => setValB(Number(e.target.value))}
            className="w-full accent-violet-400"
          />
        </label>
      </div>
    </div>
  );
}

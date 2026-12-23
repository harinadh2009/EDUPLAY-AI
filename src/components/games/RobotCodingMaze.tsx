import React, { useState } from 'react';
import { ArrowUp, CornerDownLeft, CornerDownRight, Play, Repeat, RotateCcw, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { playTone } from '../../utils/audio';

type Cmd = 'FWD' | 'LEFT' | 'RIGHT' | 'LOOP2_FWD' | 'IF_WALL_RIGHT';

interface LevelDef {
  name: string;
  size: number;
  start: { x: number; y: number; dir: 0 | 1 | 2 | 3 }; // 0=E,1=S,2=W,3=N
  goal: { x: number; y: number };
  walls: string[];
  par: number;
  tip: string;
}

const LEVELS: LevelDef[] = [
  {
    name: 'Level 1: Crater Corridor',
    size: 5,
    start: { x: 0, y: 2, dir: 0 },
    goal: { x: 4, y: 2 },
    walls: ['2,0', '2,1', '2,3', '2,4'],
    par: 2,
    tip: 'Use REPEAT 2× FWD twice, or FWD four times to reach the beacon.',
  },
  {
    name: 'Level 2: Solar Bend',
    size: 5,
    start: { x: 0, y: 4, dir: 3 },
    goal: { x: 4, y: 1 },
    walls: ['1,2', '2,2', '3,2', '3,4', '0,0'],
    par: 6,
    tip: 'Drive North past the solar array, turn Right, and cruise East.',
  },
  {
    name: 'Level 3: Conditional Gate',
    size: 5,
    start: { x: 0, y: 0, dir: 0 },
    goal: { x: 4, y: 4 },
    walls: ['3,0', '1,1', '1,2', '3,2', '2,4'],
    par: 8,
    tip: 'Try IF-WALL → RIGHT to automatically dodge dead ends.',
  },
];

const DIRS = [
  { dx: 1, dy: 0, label: 'East', sym: '→' },
  { dx: 0, dy: 1, label: 'South', sym: '↓' },
  { dx: -1, dy: 0, label: 'West', sym: '←' },
  { dx: 0, dy: -1, label: 'North', sym: '↑' },
];

export function RobotCodingMaze() {
  const { recordEvent, recordSession, state, showToast } = useApp();
  const [levelIdx, setLevelIdx] = useState(0);
  const level = LEVELS[levelIdx];

  const [queue, setQueue] = useState<Cmd[]>([]);
  const [robot, setRobot] = useState(level.start);
  const [trail, setTrail] = useState<string[]>([`${level.start.x},${level.start.y}`]);
  const [activeBlockIdx, setActiveBlockIdx] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [status, setStatus] = useState('Queue instructions and press Run Program.');
  const [won, setWon] = useState(false);

  const loadLevel = (i: number) => {
    setLevelIdx(i);
    setRobot(LEVELS[i].start);
    setTrail([`${LEVELS[i].start.x},${LEVELS[i].start.y}`]);
    setActiveBlockIdx(null);
    setQueue([]);
    setWon(false);
    setStatus('Ready on launch pad.');
  };

  const resetRun = () => {
    setRobot(level.start);
    setTrail([`${level.start.x},${level.start.y}`]);
    setActiveBlockIdx(null);
    setWon(false);
    setRunning(false);
    setStatus('Rover returned to start.');
  };

  const addCmd = (c: Cmd) => {
    if (running || queue.length >= 16) return;
    playTone('click', state.preferences.muted);
    setQueue((q) => [...q, c]);
  };

  const runProgram = () => {
    if (running || queue.length === 0) return;
    setRunning(true);
    setWon(false);
    setAttempts((a) => a + 1);

    const expanded: Array<{ cmd: 'FWD' | 'LEFT' | 'RIGHT' | 'IF_WALL_RIGHT'; blockIdx: number }> = [];
    queue.forEach((c, blockIdx) => {
      if (c === 'LOOP2_FWD') {
        expanded.push({ cmd: 'FWD', blockIdx }, { cmd: 'FWD', blockIdx });
      } else {
        expanded.push({ cmd: c, blockIdx });
      }
    });

    let cur = { ...level.start };
    setRobot(cur);
    setTrail([`${cur.x},${cur.y}`]);
    let stepIdx = 0;

    const interval = window.setInterval(() => {
      if (stepIdx >= expanded.length) {
        window.clearInterval(interval);
        setRunning(false);
        setActiveBlockIdx(null);
        const reached = cur.x === level.goal.x && cur.y === level.goal.y;
        if (!reached) {
          playTone('wrong', state.preferences.muted);
          setStatus('Program ended short of the beacon. Adjust your steps and try again.');
          recordEvent({
            gameId: 'robot-coding-maze',
            topicId: 'math-vector-algebra',
            subject: 'coding',
            difficulty: levelIdx === 0 ? 'beginner' : 'intermediate',
            isCorrect: false,
            responseTimeSec: 12,
            attempts: attempts + 1,
            hintsUsed: 0,
          });
        }
        return;
      }

      const { cmd, blockIdx } = expanded[stepIdx];
      setActiveBlockIdx(blockIdx);
      stepIdx += 1;

      if (cmd === 'LEFT') {
        cur = { ...cur, dir: ((cur.dir + 3) % 4) as 0 | 1 | 2 | 3 };
        playTone('step', state.preferences.muted);
      } else if (cmd === 'RIGHT') {
        cur = { ...cur, dir: ((cur.dir + 1) % 4) as 0 | 1 | 2 | 3 };
        playTone('step', state.preferences.muted);
      } else {
        const d = DIRS[cur.dir];
        const nx = cur.x + d.dx;
        const ny = cur.y + d.dy;
        const blocked = nx < 0 || ny < 0 || nx >= level.size || ny >= level.size || level.walls.includes(`${nx},${ny}`);
        if (cmd === 'IF_WALL_RIGHT') {
          if (blocked) {
            cur = { ...cur, dir: ((cur.dir + 1) % 4) as 0 | 1 | 2 | 3 };
            setStatus('Wall detected! Conditional turned rover Right.');
          } else {
            cur = { ...cur, x: nx, y: ny };
          }
          playTone('step', state.preferences.muted);
        } else if (blocked) {
          window.clearInterval(interval);
          setRunning(false);
          setActiveBlockIdx(null);
          playTone('wrong', state.preferences.muted);
          setStatus('Collision with obstacle! Add a Turn or IF-WALL block.');
          recordEvent({
            gameId: 'robot-coding-maze',
            topicId: 'math-vector-algebra',
            subject: 'coding',
            difficulty: 'beginner',
            isCorrect: false,
            responseTimeSec: 10,
            attempts: attempts + 1,
            hintsUsed: 0,
          });
          return;
        } else {
          cur = { ...cur, x: nx, y: ny };
          playTone('step', state.preferences.muted);
        }
      }

      setRobot(cur);
      setTrail((prev) => (prev.includes(`${cur.x},${cur.y}`) ? prev : [...prev, `${cur.x},${cur.y}`]));
      if (cur.x === level.goal.x && cur.y === level.goal.y) {
        window.clearInterval(interval);
        setRunning(false);
        setActiveBlockIdx(null);
        setWon(true);
        playTone('levelup', state.preferences.muted);
        setStatus(`Beacon reached in ${expanded.length} steps! +120 XP earned.`);
        recordEvent({
          gameId: 'robot-coding-maze',
          topicId: 'math-vector-algebra',
          subject: 'coding',
          difficulty: levelIdx === 0 ? 'beginner' : 'intermediate',
          isCorrect: true,
          responseTimeSec: 18,
          attempts: attempts + 1,
          hintsUsed: 0,
        });
        recordSession({
          gameId: 'robot-coding-maze',
          subject: 'coding',
          score: Math.max(600, 1000 - Math.max(0, queue.length - level.par) * 50),
          maxScore: 1000,
          accuracy: 100,
          hintsUsed: 0,
          xpEarned: 120,
          completed: true,
          difficulty: levelIdx === 0 ? 'beginner' : 'intermediate',
          durationSec: 45,
        });
        showToast(`${level.name} cleared! +120 XP`, 'success');
      }
    }, 320);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {LEVELS.map((lv, i) => (
            <button
              key={lv.name}
              type="button"
              onClick={() => loadLevel(i)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors"
              style={{
                backgroundColor: i === levelIdx ? 'var(--accent-soft)' : 'var(--bg-surface)',
                borderColor: i === levelIdx ? 'var(--accent)' : 'var(--border-subtle)',
                color: i === levelIdx ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              Level {i + 1}
            </button>
          ))}
        </div>
        <span className="text-xs font-mono-num" style={{ color: 'var(--text-muted)' }}>
          Attempts: {attempts} · Par: {level.par} blocks
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Maze Grid */}
        <div className="lg:col-span-6 surface-card p-5 space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="font-display font-bold">{level.name}</h3>
            <span className="text-xs" style={{ color: won ? 'var(--status-ok)' : 'var(--text-muted)' }}>
              {won ? 'Cleared!' : `Facing ${DIRS[robot.dir].label}`}
            </span>
          </div>
          <div
            className="grid gap-2 mx-auto max-w-[380px]"
            style={{ gridTemplateColumns: `repeat(${level.size}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: level.size * level.size }).map((_, cellIdx) => {
              const x = cellIdx % level.size;
              const y = Math.floor(cellIdx / level.size);
              const key = `${x},${y}`;
              const isWall = level.walls.includes(key);
              const isGoal = x === level.goal.x && y === level.goal.y;
              const isRover = x === robot.x && y === robot.y;
              const isTrail = trail.includes(key) && !isRover && !isGoal;
              return (
                <div
                  key={key}
                  className="aspect-square rounded-xl border flex items-center justify-center text-lg font-bold transition-transform"
                  style={{
                    backgroundColor: isWall
                      ? 'rgba(190,18,60,0.22)'
                      : isGoal
                      ? 'var(--status-ok-bg)'
                      : isRover
                      ? 'var(--accent-soft)'
                      : isTrail
                      ? 'rgba(56,189,248,0.1)'
                      : 'var(--bg-surface-alt)',
                    borderColor: isWall
                      ? 'var(--status-alert)'
                      : isGoal
                      ? 'var(--status-ok)'
                      : isRover
                      ? 'var(--accent)'
                      : isTrail
                      ? 'rgba(56,189,248,0.35)'
                      : 'var(--border-subtle)',
                  }}
                >
                  {isRover ? DIRS[robot.dir].sym : isGoal ? '★' : isWall ? '■' : isTrail ? '·' : ''}
                </div>
              );
            })}
          </div>
          <div className="flex flex-col items-center gap-2 pt-1">
            <p className="text-xs text-center" style={{ color: won ? 'var(--status-ok)' : 'var(--text-secondary)' }}>
              {status}
            </p>
            {won && levelIdx < LEVELS.length - 1 && (
              <button type="button" onClick={() => loadLevel(levelIdx + 1)} className="btn-primary px-4 py-1.5 rounded-lg text-xs">
                Advance to Level {levelIdx + 2} →
              </button>
            )}
          </div>
        </div>

        {/* Instruction Composer */}
        <div className="lg:col-span-6 surface-card p-5 space-y-4">
          <div>
            <h4 className="font-semibold text-sm">Program Queue ({queue.length}/16)</h4>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Tip: {level.tip}</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <button type="button" onClick={() => addCmd('FWD')} className="btn-secondary py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5">
              <ArrowUp className="w-3.5 h-3.5" /> FWD
            </button>
            <button type="button" onClick={() => addCmd('LEFT')} className="btn-secondary py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5">
              <CornerDownLeft className="w-3.5 h-3.5" /> Turn Left
            </button>
            <button type="button" onClick={() => addCmd('RIGHT')} className="btn-secondary py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5">
              <CornerDownRight className="w-3.5 h-3.5" /> Turn Right
            </button>
            <button type="button" onClick={() => addCmd('LOOP2_FWD')} className="btn-secondary py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5">
              <Repeat className="w-3.5 h-3.5" /> Repeat 2× FWD
            </button>
            <button type="button" onClick={() => addCmd('IF_WALL_RIGHT')} className="btn-secondary py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 col-span-2 sm:col-span-2">
              IF Wall → Turn Right Else FWD
            </button>
          </div>

          <div className="min-h-[84px] p-3 rounded-xl border flex flex-wrap gap-1.5 content-start" style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)' }}>
            {queue.length === 0 ? (
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>No blocks queued yet. Click commands above.</span>
            ) : (
              queue.map((cmd, ci) => {
                const isActive = activeBlockIdx === ci;
                return (
                  <button
                    key={`${cmd}-${ci}`}
                    type="button"
                    disabled={running}
                    onClick={() => setQueue((q) => q.filter((_, k) => k !== ci))}
                    className="px-2.5 py-1 rounded-lg text-xs font-mono-num border transition-colors"
                    style={{
                      backgroundColor: isActive ? 'var(--accent)' : 'var(--bg-surface)',
                      color: isActive ? 'var(--accent-contrast)' : 'var(--text-primary)',
                      borderColor: isActive ? 'var(--accent)' : 'var(--border-subtle)',
                    }}
                    title="Click to remove"
                  >
                    {ci + 1}. {cmd} ×
                  </button>
                );
              })
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={running || queue.length === 0} onClick={runProgram} className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 disabled:opacity-45">
              <Play className="w-4 h-4" />
              <span>{running ? 'Running...' : 'Run Program'}</span>
            </button>
            <button type="button" onClick={resetRun} className="btn-secondary px-4 py-2.5 rounded-xl text-sm flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4" />
              <span>Reset Rover</span>
            </button>
            <button type="button" onClick={() => setQueue([])} className="btn-secondary px-4 py-2.5 rounded-xl text-sm flex items-center gap-1.5">
              <Trash2 className="w-4 h-4" />
              <span>Clear</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

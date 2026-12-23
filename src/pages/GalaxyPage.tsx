import React from 'react';
import { GalaxyMap3D } from '../components/GalaxyMap3D';
import { useApp } from '../context/AppContext';
import { calculateLevelFromXp } from '../engine/learningEngine';
import { GAMES } from '../data/games';

export function GalaxyPage() {
  const { currentUser, state, openGame } = useApp();
  const user = currentUser ?? state.users[0];
  const levelInfo = calculateLevelFromXp(user.xp);
  const completedGameIds = state.sessions
    .filter((s) => s.userId === user.id && s.completed)
    .map((s) => s.gameId);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>Interactive 3D Learning Journey</p>
        <h1 className="font-display text-3xl font-bold tracking-tight mt-1">Dynamic Galaxy Learning Map</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Explore eight orbiting planet destinations representing every EduPlay AI game. Drag to orbit, zoom, or click a planet to launch.
        </p>
      </div>

      <GalaxyMap3D
        userXp={user.xp}
        userLevel={levelInfo.level}
        completedGameIds={completedGameIds}
        recommendedGameId={completedGameIds.includes('math-coding-quest') ? 'science-explorer' : 'math-coding-quest'}
        onLaunchGame={(id) => openGame(id)}
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {GAMES.map((g) => {
          const unlocked = levelInfo.level >= g.unlockLevel || user.xp >= g.unlockXp;
          const done = completedGameIds.includes(g.id);
          return (
            <button
              key={g.id}
              type="button"
              disabled={!unlocked}
              onClick={() => openGame(g.id)}
              className="surface-card p-3.5 text-left flex items-center gap-3 disabled:opacity-45 hover:border-sky-400 transition-colors"
            >
              <div className="w-7 h-7 rounded-full shrink-0" style={{ background: `radial-gradient(circle at 30% 30%, ${g.ringColor}, ${g.color})` }} />
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{g.planetName}</p>
                <p className="text-[11px] truncate" style={{ color: done ? 'var(--status-ok)' : 'var(--text-muted)' }}>
                  {done ? 'Completed' : unlocked ? 'Unlocked' : `Lv ${g.unlockLevel}`}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

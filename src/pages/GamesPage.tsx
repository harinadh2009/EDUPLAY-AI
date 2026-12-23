import React, { useMemo, useState } from 'react';
import { ArrowLeft, Play } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GAMES, getGameById } from '../data/games';
import { ALL_TOPICS } from '../data/syllabus';
import { QuizChallengeRunner } from '../components/games/QuizChallengeRunner';
import { RobotCodingMaze } from '../components/games/RobotCodingMaze';
import { MysteryMindChallenge } from '../components/games/MysteryMindChallenge';
import { KnowledgeTreasureHunt } from '../components/games/KnowledgeTreasureHunt';
import { MemoryMaster } from '../components/games/MemoryMaster';
import { ScienceExplorer } from '../components/games/ScienceExplorer';
import { BuildYourCity } from '../components/games/BuildYourCity';
import { WordPuzzleGame } from '../components/games/WordPuzzleGame';
import { DragDropGame } from '../components/games/DragDropGame';
import { TimeChallengeGame } from '../components/games/TimeChallengeGame';
import { FillBlanksGame } from '../components/games/FillBlanksGame';
import { LevelUpChallengeGame } from '../components/games/LevelUpChallengeGame';
import { GameId } from '../types/eduplay';

export function GamesHubPage() {
  const { currentUser, openGame, state } = useApp();
  const [filter, setFilter] = useState<'all' | 'mathematics' | 'physics' | 'chemistry' | 'coding'>('all');

  const visibleGames = useMemo(() => {
    return GAMES.filter((g) => {
      if (!state.platformSettings.enabledGames[g.id]) return false;
      if (filter === 'all') return true;
      return g.subjects.includes(filter);
    });
  }, [filter, state.platformSettings.enabledGames]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>13 Interactive Learning Destinations</p>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-1">Educational Games Arcade</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Every game offers Beginner, Intermediate, and Advanced levels connected to the AI Learning Engine for mastery, hints, XP, and Rescue triggers.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
          {(['all', 'mathematics', 'physics', 'chemistry', 'coding'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap"
              style={{
                backgroundColor: filter === f ? 'var(--accent)' : 'transparent',
                color: filter === f ? 'var(--accent-contrast)' : 'var(--text-secondary)',
              }}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {visibleGames.map((g) => {
          const unlocked = (currentUser?.level ?? 1) >= g.unlockLevel || (currentUser?.xp ?? 0) >= g.unlockXp;
          const sessions = state.sessions.filter((s) => s.userId === currentUser?.id && s.gameId === g.id);
          return (
            <article key={g.id} className="surface-card p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-full shrink-0" style={{ background: `radial-gradient(circle at 30% 30%, ${g.ringColor}, ${g.color})` }} />
                  <span className="font-mono-num text-xs" style={{ color: 'var(--text-muted)' }}>
                    +{g.xpReward} XP · {g.difficultyLabel}
                  </span>
                </div>
                <div>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{g.planetName}</p>
                  <h2 className="font-display text-lg font-bold leading-snug mt-0.5">{g.title}</h2>
                  <p className="text-xs mt-1.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {g.description}
                  </p>
                </div>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {g.subjects.join(' · ')} · {sessions.length} {sessions.length === 1 ? 'session' : 'sessions'} played
                </p>
              </div>
              <button
                type="button"
                disabled={!unlocked}
                onClick={() => openGame(g.id)}
                className="btn-primary w-full py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 disabled:opacity-45"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{unlocked ? 'Play Game' : `Unlocks Lv ${g.unlockLevel}`}</span>
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export function GamePlayPage() {
  const { activeGameId, selectedTopicId, setRoute } = useApp();
  const game = getGameById(activeGameId) ?? GAMES[0];
  const [battleMode, setBattleMode] = useState<'solo' | 'team'>('solo');
  const [topicFilter, setTopicFilter] = useState<string>(selectedTopicId || 'all');

  const mathQuestQuestions = useMemo(() => {
    const mathTopics = ALL_TOPICS.filter((t) => t.subject === 'mathematics');
    const chosen = topicFilter === 'all' ? mathTopics : mathTopics.filter((t) => t.id === topicFilter);
    const pool = (chosen.length > 0 ? chosen : mathTopics).flatMap((t) => t.questions);
    return pool.slice(0, 6);
  }, [topicFilter]);

  const quizBattleQuestions = useMemo(() => {
    const picks = [
      ...ALL_TOPICS.filter((t) => t.subject === 'physics').slice(0, 2),
      ...ALL_TOPICS.filter((t) => t.subject === 'chemistry').slice(0, 2),
      ...ALL_TOPICS.filter((t) => t.subject === 'mathematics').slice(0, 2),
    ];
    return picks.map((p) => p.questions[0]);
  }, []);

  const renderGame = (id: GameId) => {
    switch (id) {
      case 'math-coding-quest':
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs font-medium" htmlFor="math-topic-select" style={{ color: 'var(--text-secondary)' }}>
                Focus Math Topic:
              </label>
              <select
                id="math-topic-select"
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border text-xs"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
              >
                <option value="all">All 32 Mathematics Topics (Mixed)</option>
                {ALL_TOPICS.filter((t) => t.subject === 'mathematics').map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <QuizChallengeRunner
              title="Math & Coding Quest"
              subtitle="Solve topic challenges with progressive hints — repeated mistakes trigger AI Rescue Mission."
              gameId="math-coding-quest"
              questions={mathQuestQuestions}
            />
          </div>
        );
      case 'robot-coding-maze':
        return <RobotCodingMaze />;
      case 'mystery-mind':
        return <MysteryMindChallenge />;
      case 'treasure-hunt':
        return <KnowledgeTreasureHunt />;
      case 'memory-master':
        return <MemoryMaster />;
      case 'quiz-battle':
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              {(['solo', 'team'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setBattleMode(m)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold border capitalize"
                  style={{
                    backgroundColor: battleMode === m ? 'var(--accent-soft)' : 'var(--bg-surface)',
                    borderColor: battleMode === m ? 'var(--accent)' : 'var(--border-subtle)',
                    color: battleMode === m ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  {m} Mode
                </button>
              ))}
            </div>
            <QuizChallengeRunner
              title={`Quiz Battle Arena (${battleMode === 'team' ? 'Simulated Squad Duel' : 'Solo Mode'})`}
              subtitle="Cross-subject speed & accuracy challenge across Physics, Chemistry, and Mathematics."
              gameId="quiz-battle"
              questions={quizBattleQuestions}
              teamOpponent={battleMode === 'team'}
            />
          </div>
        );
      case 'science-explorer':
        return <ScienceExplorer />;
      case 'build-your-city':
        return <BuildYourCity />;
      case 'word-puzzle':
        return <WordPuzzleGame />;
      case 'drag-drop':
        return <DragDropGame />;
      case 'time-challenge':
        return <TimeChallengeGame />;
      case 'fill-blanks':
        return <FillBlanksGame />;
      case 'level-up':
        return <LevelUpChallengeGame />;
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => setRoute('games')} className="btn-secondary px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5">
          <ArrowLeft className="w-3.5 h-3.5" /> All 13 Games
        </button>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {game.controlsHint}
        </p>
      </div>

      <div>
        <p className="text-xs font-semibold" style={{ color: game.color }}>{game.planetName}</p>
        <h1 className="font-display text-3xl font-bold tracking-tight mt-0.5">{game.title}</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>{game.description}</p>
      </div>

      {renderGame(game.id)}
    </div>
  );
}

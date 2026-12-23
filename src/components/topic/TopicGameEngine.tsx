import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  Bot,
  CheckCircle2,
  Clock,
  HelpCircle,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Wand2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  ALL_TOPIC_GAME_MODES,
  buildTopicGameChallenges,
  getTopicGameProfile,
  LEVEL_META,
  TOPIC_ACHIEVEMENT_DEFS,
  TopicGameChallenge,
  validateAiChallenges,
} from '../../engine/topicGameEngine';
import { SyllabusTopic, TopicGameMode } from '../../types/eduplay';
import { playTone } from '../../utils/audio';
import { TopicVisualizer } from '../TopicVisualizer';
import { TopicGameIllustration } from './TopicGameIllustration';

interface Props {
  topic: SyllabusTopic;
  onReturnToTopic: () => void;
  onOpenArcadeGame: (gameId: SyllabusTopic['recommendedGameId'], topicId: string) => void;
}

type Phase = 'landing' | 'playing' | 'complete';

function shuffleList<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function TopicGameEngine({ topic, onReturnToTopic, onOpenArcadeGame }: Props) {
  const { state, currentUser, recordTopicGameResult, recordEvent, openAiTutor } = useApp();
  const profile = useMemo(() => getTopicGameProfile(topic), [topic]);
  const userId = currentUser?.id ?? 'student-c';
  const progress = state.topicGameProgress?.[userId]?.[topic.id];
  const unlockedLevel = progress?.unlockedLevel ?? 1;

  const [phase, setPhase] = useState<Phase>('landing');
  const [selectedMode, setSelectedMode] = useState<TopicGameMode>(profile.primaryMode);
  const [selectedLevel, setSelectedLevel] = useState<1 | 2 | 3>(1);
  const [optionalTimerOn, setOptionalTimerOn] = useState(false);

  // AI challenge pool
  const [aiChallenges, setAiChallenges] = useState<TopicGameChallenge[]>([]);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);

  // Active gameplay state
  const [challenges, setChallenges] = useState<TopicGameChallenge[]>([]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintShownLevel, setHintShownLevel] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [masteredConcepts, setMasteredConcepts] = useState<string[]>([]);
  const [practiceConcepts, setPracticeConcepts] = useState<string[]>([]);
  const [timeLeft, setTimeLeft] = useState(75);
  const [startedAt, setStartedAt] = useState(0);

  // Matching mode state
  const [matchLeftPicked, setMatchLeftPicked] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [matchMistakes, setMatchMistakes] = useState(0);
  const [shuffledRight, setShuffledRight] = useState<Array<{ id: string; text: string }>>([]);

  // Drag-and-drop ordering mode state
  const [orderItems, setOrderItems] = useState<Array<{ id: string; text: string }>>([]);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  // Memory grid mode state
  const [memCards, setMemCards] = useState<Array<{ uid: string; pairId: string; text: string; side: 'L' | 'R' }>>([]);
  const [memFlipped, setMemFlipped] = useState<string[]>([]);
  const [memMatched, setMemMatched] = useState<string[]>([]);

  // Completion results
  const [completionInfo, setCompletionInfo] = useState<{
    accuracy: number;
    xpEarned: number;
    unlockedNext: (1 | 2 | 3) | null;
    earnedAchievements: string[];
  } | null>(null);

  useEffect(() => {
    setSelectedMode(profile.primaryMode);
    setSelectedLevel(1);
    setPhase('landing');
    setAiChallenges([]);
    setAiMessage(null);
  }, [topic.id, profile.primaryMode]);

  const currentChallenge = challenges[index];

  // Hydrate special interactive boards whenever challenge index changes
  useEffect(() => {
    if (!currentChallenge) return;
    if (currentChallenge.kind === 'match' && currentChallenge.pairs) {
      setMatchLeftPicked(null);
      setMatchedIds([]);
      setMatchMistakes(0);
      setShuffledRight(shuffleList(currentChallenge.pairs.map((p) => ({ id: p.id, text: p.right }))));
    } else if (currentChallenge.kind === 'order' && currentChallenge.orderedSteps) {
      setOrderItems(shuffleList(currentChallenge.orderedSteps));
    } else if (currentChallenge.kind === 'memory' && currentChallenge.pairs) {
      const deck = currentChallenge.pairs.flatMap((p) => [
        { uid: `${p.id}-L`, pairId: p.id, text: p.left, side: 'L' as const },
        { uid: `${p.id}-R`, pairId: p.id, text: p.right, side: 'R' as const },
      ]);
      setMemCards(shuffleList(deck));
      setMemFlipped([]);
      setMemMatched([]);
    }
  }, [currentChallenge]);

  // Optional countdown timer for Timed mode
  useEffect(() => {
    if (phase !== 'playing' || (!optionalTimerOn && selectedMode !== 'timed')) return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          window.clearInterval(id);
          finishGame(score, correctCount, challenges.length, masteredConcepts, practiceConcepts);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, optionalTimerOn, selectedMode, score, correctCount, challenges.length]);

  const handleGenerateAi = () => {
    setGeneratingAi(true);
    const difficulty = LEVEL_META[selectedLevel].difficulty;
    const fresh = buildTopicGameChallenges(topic, selectedMode, selectedLevel, []).map((c, idx) => ({
      ...c,
      id: `local-${Date.now()}-${idx}`,
    }));
    setAiChallenges(fresh);
    setAiMessage(`Loaded a fresh ${difficulty} practice pack for ${topic.title}.`);
    setGeneratingAi(false);
  };

  const startGame = (levelToPlay: 1 | 2 | 3 = selectedLevel, modeToPlay: TopicGameMode = selectedMode) => {
    const built = buildTopicGameChallenges(topic, modeToPlay, levelToPlay, aiChallenges);
    setSelectedLevel(levelToPlay);
    setSelectedMode(modeToPlay);
    setChallenges(built);
    setIndex(0);
    setScore(0);
    setCorrectCount(0);
    setHintsUsed(0);
    setHintShownLevel(0);
    setSelectedChoice(null);
    setAnswered(false);
    setMasteredConcepts([]);
    setPracticeConcepts([]);
    setTimeLeft(modeToPlay === 'timed' ? 75 : 90);
    setStartedAt(Date.now());
    setCompletionInfo(null);
    setPhase('playing');
  };

  const finishGame = (
    finalScore: number,
    finalCorrect: number,
    totalChallenges: number,
    mastered: string[],
    practice: string[],
  ) => {
    const safeTotal = Math.max(1, totalChallenges);
    const accuracy = Math.round((finalCorrect / safeTotal) * 100);
    const xpEarned = Math.max(
      40,
      Math.round((accuracy * 1.4 + Math.min(80, finalScore * 0.1)) * LEVEL_META[selectedLevel].xpMultiplier),
    );
    const durationSec = Math.max(5, Math.round((Date.now() - startedAt) / 1000));
    const res = recordTopicGameResult({
      topicId: topic.id,
      subject: topic.subject,
      mode: selectedMode,
      level: selectedLevel,
      score: finalScore,
      maxScore: safeTotal * 120,
      accuracy,
      hintsUsed,
      xpEarned,
      durationSec,
    });
    setMasteredConcepts(mastered);
    setPracticeConcepts(practice);
    setCompletionInfo({
      accuracy,
      xpEarned,
      unlockedNext: res.unlockedNextLevel,
      earnedAchievements: res.newlyEarnedAchievements,
    });
    setPhase('complete');
  };

  const markChallengeOutcome = (isCorrect: boolean, points: number, conceptLabel: string) => {
    setAnswered(true);
    const nextScore = isCorrect ? score + points : score;
    const nextCorrect = isCorrect ? correctCount + 1 : correctCount;
    setScore(nextScore);
    setCorrectCount(nextCorrect);
    if (isCorrect) {
      playTone('correct', state.preferences.muted);
      setMasteredConcepts((m) => (m.includes(conceptLabel) ? m : [...m, conceptLabel]));
    } else {
      playTone('wrong', state.preferences.muted);
      setPracticeConcepts((p) => (p.includes(conceptLabel) ? p : [...p, conceptLabel]));
    }
    recordEvent({
      gameId: 'topic-lab',
      topicId: topic.id,
      subject: topic.subject,
      difficulty: LEVEL_META[selectedLevel].difficulty,
      isCorrect,
      responseTimeSec: 12,
      attempts: 1,
      hintsUsed: hintShownLevel,
      prompt: currentChallenge?.prompt,
    });
  };

  const handleChoiceSelect = (optionIdx: number) => {
    if (answered || !currentChallenge) return;
    setSelectedChoice(optionIdx);
    const ok = optionIdx === currentChallenge.correctIndex;
    const bonus = hintShownLevel === 0 ? 120 : hintShownLevel === 1 ? 95 : 75;
    markChallengeOutcome(ok, bonus, currentChallenge.conceptLabel);
  };

  const handleMatchRightPick = (pairId: string) => {
    if (!matchLeftPicked || matchedIds.includes(pairId) || !currentChallenge?.pairs) return;
    if (pairId === matchLeftPicked) {
      const nextMatched = [...matchedIds, pairId];
      setMatchedIds(nextMatched);
      setMatchLeftPicked(null);
      playTone('correct', state.preferences.muted);
      if (nextMatched.length === currentChallenge.pairs.length) {
        const pts = Math.max(80, 140 - matchMistakes * 20);
        markChallengeOutcome(matchMistakes <= 1, pts, currentChallenge.conceptLabel);
      }
    } else {
      setMatchMistakes((m) => m + 1);
      playTone('wrong', state.preferences.muted);
      setMatchLeftPicked(null);
    }
  };

  const moveOrderItem = (from: number, to: number) => {
    if (answered || to < 0 || to >= orderItems.length) return;
    const copy = [...orderItems];
    const [item] = copy.splice(from, 1);
    copy.splice(to, 0, item);
    setOrderItems(copy);
  };

  const checkOrder = () => {
    if (answered || !currentChallenge?.orderedSteps) return;
    const ok = orderItems.every((it, idx) => it.id === currentChallenge.orderedSteps![idx].id);
    markChallengeOutcome(ok, ok ? 130 : 40, currentChallenge.conceptLabel);
  };

  const flipMemCard = (uid: string, pairId: string) => {
    if (memMatched.includes(pairId) || memFlipped.includes(uid) || memFlipped.length >= 2 || answered) return;
    const next = [...memFlipped, uid];
    setMemFlipped(next);
    if (next.length === 2) {
      const [a, b] = next.map((id) => memCards.find((c) => c.uid === id)!);
      if (a.pairId === b.pairId) {
        const nextMatched = [...memMatched, a.pairId];
        setMemMatched(nextMatched);
        setMemFlipped([]);
        playTone('correct', state.preferences.muted);
        if (currentChallenge?.pairs && nextMatched.length === currentChallenge.pairs.length) {
          markChallengeOutcome(true, 150, currentChallenge.conceptLabel);
        }
      } else {
        playTone('wrong', state.preferences.muted);
        window.setTimeout(() => setMemFlipped([]), 650);
      }
    }
  };

  const handleNext = () => {
    if (index + 1 >= challenges.length) {
      finishGame(score, correctCount, challenges.length, masteredConcepts, practiceConcepts);
    } else {
      setIndex((i) => i + 1);
      setSelectedChoice(null);
      setAnswered(false);
      setHintShownLevel(0);
    }
  };

  const modeMeta = ALL_TOPIC_GAME_MODES.find((m) => m.id === selectedMode) ?? ALL_TOPIC_GAME_MODES[0];

  // === 1. GAME LANDING SCREEN ===
  if (phase === 'landing') {
    return (
      <div className="space-y-5">
        <div
          className="rounded-2xl border p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-center"
          style={{
            background: `linear-gradient(135deg, ${profile.accentHex}16, var(--bg-surface-alt))`,
            borderColor: `${profile.accentHex}45`,
          }}
        >
          <div className="md:col-span-5">
            <TopicGameIllustration
              kind={profile.illustrationKind}
              accent={profile.accentHex}
              secondary={profile.secondaryHex}
            />
          </div>
          <div className="md:col-span-7 space-y-2.5">
            <p className="text-xs font-semibold capitalize" style={{ color: profile.accentHex }}>
              {topic.subject} · {topic.category} · Est. {modeMeta.estimatedMinutes} min
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-bold leading-tight">{profile.title}</h3>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{profile.subtitle}</p>
            <ul className="text-xs space-y-1 pt-1 list-disc pl-4" style={{ color: 'var(--text-secondary)' }}>
              {profile.objectives.map((obj) => (
                <li key={obj}>{obj}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* 3-Level Progression Selector */}
        <div className="space-y-2">
          <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
            Select Difficulty Level (Unlock Next Tier via Accuracy — Not Speed Alone)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {([1, 2, 3] as const).map((lvl) => {
              const meta = LEVEL_META[lvl];
              const isLocked = lvl > unlockedLevel;
              const isDone = progress?.completedLevels.includes(lvl) ?? false;
              const isActive = selectedLevel === lvl;
              const bestAcc = progress?.bestAccuracy[lvl];
              return (
                <button
                  key={lvl}
                  type="button"
                  disabled={isLocked}
                  onClick={() => setSelectedLevel(lvl)}
                  className="surface-alt p-4 text-left border rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed space-y-1"
                  style={{
                    borderColor: isActive ? profile.accentHex : isDone ? 'var(--status-ok)' : 'var(--border-subtle)',
                    backgroundColor: isActive ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{meta.title}</span>
                    {isLocked ? (
                      <Lock className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
                    ) : isDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5" style={{ color: 'var(--status-ok)' }} />
                    ) : null}
                  </div>
                  <p className="text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                    {isLocked ? `Unlock by scoring ${meta.unlockAccuracy}%+ on Level ${lvl - 1}` : meta.description}
                  </p>
                  {bestAcc !== undefined && (
                    <p className="text-[11px] font-mono-num font-semibold" style={{ color: 'var(--status-ok)' }}>
                      Best: {bestAcc}% accuracy
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 8 Interactive Game Formats Picker */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              Choose Game Format (All 8 Modes Tailored to {topic.title.replace(/^\d+\s*/, '')})
            </p>
            <label className="text-[11px] flex items-center gap-1.5 cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={optionalTimerOn || selectedMode === 'timed'}
                disabled={selectedMode === 'timed'}
                onChange={(e) => setOptionalTimerOn(e.target.checked)}
                className="accent-sky-400"
              />
              Optional timer
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ALL_TOPIC_GAME_MODES.map((m) => {
              const isRec = m.id === profile.primaryMode;
              const isSel = selectedMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMode(m.id)}
                  className="p-3 rounded-xl border text-left transition-colors space-y-0.5"
                  style={{
                    borderColor: isSel ? profile.accentHex : 'var(--border-subtle)',
                    backgroundColor: isSel ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                  }}
                >
                  <p className="text-xs font-semibold truncate">
                    {m.shortLabel} {isRec ? '★' : ''}
                  </p>
                  <p className="text-[10px] leading-snug line-clamp-2" style={{ color: 'var(--text-muted)' }}>
                    {m.tagline}
                  </p>
                </button>
              );
            })}
          </div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            <strong>How to play:</strong> {modeMeta.instructions}
          </p>
        </div>

        {aiMessage && (
          <div className="surface-alt px-4 py-2.5 text-xs flex items-center gap-2 border" style={{ borderColor: 'var(--accent)' }}>
            <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
            <span>{aiMessage}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={generatingAi}
              onClick={handleGenerateAi}
              className="btn-secondary px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 disabled:opacity-60"
            >
              {generatingAi ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
              {generatingAi ? 'Generating AI Set…' : 'Refresh AI Challenges'}
            </button>
            <button
              type="button"
              onClick={() => onOpenArcadeGame(topic.recommendedGameId, topic.id)}
              className="btn-secondary px-4 py-2.5 rounded-xl text-xs"
            >
              Open Full Arcade Game →
            </button>
          </div>
          <button
            type="button"
            onClick={() => startGame(selectedLevel, selectedMode)}
            className="btn-primary px-6 py-3 rounded-xl text-sm font-bold flex items-center gap-2"
          >
            <Play className="w-4 h-4" /> START GAME
          </button>
        </div>
      </div>
    );
  }

  // === 3. COMPLETION SCREEN ===
  if (phase === 'complete' && completionInfo) {
    const canAdvance = selectedLevel < 3 && (unlockedLevel > selectedLevel || completionInfo.unlockedNext !== null);
    return (
      <div className="surface-alt rounded-2xl p-6 sm:p-8 space-y-6 border" style={{ borderColor: profile.accentHex }}>
        <div className="text-center space-y-2">
          <Trophy className="w-11 h-11 mx-auto" style={{ color: completionInfo.accuracy >= 60 ? 'var(--status-ok)' : 'var(--status-warn)' }} />
          <p className="text-xs font-semibold" style={{ color: profile.accentHex }}>
            {LEVEL_META[selectedLevel].title} · {modeMeta.label} Complete
          </p>
          <h3 className="font-display text-3xl font-bold font-mono-num">{score} pts · {completionInfo.accuracy}% Accuracy</h3>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Completed {correctCount}/{challenges.length} challenges · Earned +{completionInfo.xpEarned} Galactic XP
          </p>
          {completionInfo.unlockedNext && (
            <p className="text-xs font-bold inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg" style={{ backgroundColor: 'var(--status-ok-bg)', color: 'var(--status-ok)' }}>
              <Sparkles className="w-3.5 h-3.5" /> Level {completionInfo.unlockedNext} Unlocked!
            </p>
          )}
        </div>

        {completionInfo.earnedAchievements.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold flex items-center gap-1.5 justify-center" style={{ color: 'var(--accent)' }}>
              <Award className="w-4 h-4" /> New Achievements Earned
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {completionInfo.earnedAchievements.map((id) => {
                const def = TOPIC_ACHIEVEMENT_DEFS.find((d) => d.id === id);
                return (
                  <span
                    key={id}
                    className="px-3 py-1.5 rounded-xl border text-xs font-semibold"
                    style={{ borderColor: 'var(--status-ok)', color: 'var(--status-ok)', backgroundColor: 'var(--status-ok-bg)' }}
                  >
                    {def?.title ?? id} (+{def?.xpBonus ?? 40} XP)
                  </span>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border space-y-1.5" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
            <p className="text-xs font-semibold" style={{ color: 'var(--status-ok)' }}>Concepts Mastered</p>
            {masteredConcepts.length > 0 ? (
              <ul className="text-xs space-y-1 list-disc pl-4">
                {masteredConcepts.map((c) => <li key={c}>{c}</li>)}
              </ul>
            ) : (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Review the hints and replay to lock in mastery.</p>
            )}
          </div>
          <div className="p-4 rounded-xl border space-y-1.5" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
            <p className="text-xs font-semibold" style={{ color: 'var(--status-warn)' }}>Needs More Practice</p>
            {practiceConcepts.length > 0 ? (
              <ul className="text-xs space-y-1 list-disc pl-4">
                {practiceConcepts.map((c) => <li key={c}>{c}</li>)}
              </ul>
            ) : (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Outstanding — zero weak concepts this round!</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2.5 pt-2">
          <button type="button" onClick={() => startGame(selectedLevel, selectedMode)} className="btn-secondary px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" /> REPLAY GAME
          </button>
          {canAdvance && (
            <button
              type="button"
              onClick={() => startGame((selectedLevel + 1) as 2 | 3, selectedMode)}
              className="btn-primary px-5 py-2.5 rounded-xl text-xs flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" /> NEXT LEVEL (Lv {selectedLevel + 1})
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              openAiTutor({
                topicId: topic.id,
                subject: topic.subject,
                chapter: topic.category,
                action: practiceConcepts.length > 0 ? 'explain-mistake' : 'practice',
                prefill:
                  practiceConcepts.length > 0
                    ? `After playing the "${topic.title}" game, I want help understanding these concepts: ${practiceConcepts.join(', ')}.`
                    : `I finished the "${topic.title}" game! Give me an advanced challenge question.`,
              })
            }
            className="btn-secondary px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5"
          >
            <Bot className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} /> ASK AI TUTOR
          </button>
          <button
            type="button"
            onClick={() => {
              setPhase('landing');
              onReturnToTopic();
            }}
            className="btn-secondary px-4 py-2.5 rounded-xl text-xs"
          >
            RETURN TO TOPIC
          </button>
        </div>
      </div>
    );
  }

  // === 2. ACTIVE GAMEPLAY ===
  if (!currentChallenge) return null;
  const pct = Math.round(((index + (answered ? 1 : 0)) / Math.max(1, challenges.length)) * 100);

  return (
    <div className="surface-alt rounded-2xl p-5 sm:p-6 space-y-5 border" style={{ borderColor: 'var(--border-subtle)' }}>
      {/* Top Status Strip */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-semibold">
            <span style={{ color: profile.accentHex }}>{LEVEL_META[selectedLevel].title}</span>
            <span style={{ color: 'var(--text-muted)' }}>· {modeMeta.label}</span>
          </div>
          <div className="flex items-center gap-3 font-mono-num">
            {(optionalTimerOn || selectedMode === 'timed') && (
              <span className="flex items-center gap-1 font-bold" style={{ color: timeLeft <= 12 ? 'var(--status-alert)' : 'var(--accent)' }}>
                <Clock className="w-3.5 h-3.5" /> {timeLeft}s
              </span>
            )}
            <span>{index + 1}/{challenges.length}</span>
            <span className="font-bold">Score: {score}</span>
          </div>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-surface)' }}>
          <div className="h-full transition-all duration-300" style={{ width: `${pct}%`, backgroundColor: profile.accentHex }} />
        </div>
      </div>

      {/* Live Interactive Simulation Lab Mode */}
      {currentChallenge.kind === 'simulation' && <TopicVisualizer topic={topic} />}

      {/* Challenge Prompt */}
      <div className="space-y-1.5">
        {currentChallenge.scenarioNote && (
          <p className="text-[11px] font-semibold" style={{ color: profile.accentHex }}>
            {currentChallenge.scenarioNote}
          </p>
        )}
        <h3 className="text-lg font-bold leading-snug">{currentChallenge.prompt}</h3>
      </div>

      {/* CHOICE / SIMULATION / ADVENTURE / TIMED / PUZZLE */}
      {(currentChallenge.kind === 'choice' || currentChallenge.kind === 'simulation') && currentChallenge.options && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {currentChallenge.options.map((opt, oi) => {
            const isPicked = selectedChoice === oi;
            const isCorrect = oi === currentChallenge.correctIndex;
            let border = 'var(--border-subtle)';
            let bg = 'var(--bg-surface)';
            if (answered) {
              if (isCorrect) {
                border = 'var(--status-ok)';
                bg = 'var(--status-ok-bg)';
              } else if (isPicked) {
                border = 'var(--status-alert)';
                bg = 'var(--status-alert-bg)';
              }
            }
            return (
              <button
                key={`${currentChallenge.id}-${oi}`}
                type="button"
                disabled={answered}
                onClick={() => handleChoiceSelect(oi)}
                className="p-4 rounded-xl border text-left text-sm font-medium transition-all hover:border-sky-400 disabled:cursor-default"
                style={{ borderColor: border, backgroundColor: bg }}
              >
                <span className="font-mono-num mr-2 opacity-65">{String.fromCharCode(65 + oi)}.</span>
                {opt}
              </button>
            );
          })}
        </div>
      )}

      {/* MATCHING CHALLENGE */}
      {currentChallenge.kind === 'match' && currentChallenge.pairs && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-2">
            <p className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>1. Select Term</p>
            {currentChallenge.pairs.map((p) => {
              const done = matchedIds.includes(p.id);
              const active = matchLeftPicked === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={done}
                  onClick={() => setMatchLeftPicked(p.id)}
                  className="w-full p-3 rounded-xl border text-left text-xs font-semibold transition-colors disabled:opacity-55"
                  style={{
                    borderColor: done ? 'var(--status-ok)' : active ? profile.accentHex : 'var(--border-subtle)',
                    backgroundColor: done ? 'var(--status-ok-bg)' : active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  }}
                >
                  {done ? '✓ ' : ''}{p.left}
                </button>
              );
            })}
          </div>
          <div className="space-y-2">
            <p className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>2. Match Partner</p>
            {shuffledRight.map((r) => {
              const done = matchedIds.includes(r.id);
              return (
                <button
                  key={r.id}
                  type="button"
                  disabled={done || !matchLeftPicked}
                  onClick={() => handleMatchRightPick(r.id)}
                  className="w-full p-3 rounded-xl border text-left text-xs transition-colors disabled:opacity-55 hover:border-sky-400"
                  style={{
                    borderColor: done ? 'var(--status-ok)' : 'var(--border-subtle)',
                    backgroundColor: done ? 'var(--status-ok-bg)' : 'var(--bg-surface)',
                  }}
                >
                  {r.text}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* DRAG-AND-DROP / ORDERING CHALLENGE */}
      {currentChallenge.kind === 'order' && (
        <div className="space-y-2.5">
          {orderItems.map((item, idx) => (
            <div
              key={item.id}
              draggable={!answered}
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIdx !== null && dragIdx !== idx) moveOrderItem(dragIdx, idx);
                setDragIdx(null);
              }}
              className="p-3.5 rounded-xl border flex items-center justify-between gap-3 cursor-grab active:cursor-grabbing"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
            >
              <div className="flex items-center gap-3 text-xs min-w-0">
                <span className="font-mono-num font-bold w-5 shrink-0" style={{ color: profile.accentHex }}>{idx + 1}.</span>
                <span className="leading-snug">{item.text}</span>
              </div>
              {!answered && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveOrderItem(idx, idx - 1)}
                    className="p-1.5 rounded-lg border border-slate-700/50 disabled:opacity-35"
                    aria-label="Move step up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === orderItems.length - 1}
                    onClick={() => moveOrderItem(idx, idx + 1)}
                    className="p-1.5 rounded-lg border border-slate-700/50 disabled:opacity-35"
                    aria-label="Move step down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))}
          {!answered && (
            <button type="button" onClick={checkOrder} className="btn-primary px-5 py-2.5 rounded-xl text-xs">
              Check Order
            </button>
          )}
        </div>
      )}

      {/* MEMORY CHALLENGE */}
      {currentChallenge.kind === 'memory' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {memCards.map((card) => {
            const open = memFlipped.includes(card.uid) || memMatched.includes(card.pairId);
            const matched = memMatched.includes(card.pairId);
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => flipMemCard(card.uid, card.pairId)}
                className="min-h-[82px] p-3 rounded-xl border text-xs font-medium flex items-center justify-center text-center transition-all"
                style={{
                  borderColor: matched ? 'var(--status-ok)' : open ? profile.accentHex : 'var(--border-subtle)',
                  backgroundColor: matched ? 'var(--status-ok-bg)' : open ? 'var(--accent-soft)' : 'var(--bg-surface)',
                }}
              >
                {open ? card.text : '?'}
              </button>
            );
          })}
        </div>
      )}

      {/* Progressive Hint Panel */}
      {!answered && hintShownLevel > 0 && (
        <div className="p-3 rounded-xl border text-xs space-y-1" style={{ borderColor: 'var(--accent)', backgroundColor: 'var(--accent-soft)' }}>
          {currentChallenge.hints.slice(0, hintShownLevel).map((h, i) => (
            <p key={i}><strong>Hint {i + 1}:</strong> {h}</p>
          ))}
        </div>
      )}

      {/* Answer Feedback */}
      {answered && (
        <div
          className="p-4 rounded-xl border text-xs space-y-1"
          style={{
            borderColor: masteredConcepts.includes(currentChallenge.conceptLabel) ? 'var(--status-ok)' : 'var(--status-warn)',
            backgroundColor: masteredConcepts.includes(currentChallenge.conceptLabel) ? 'var(--status-ok-bg)' : 'var(--status-warn-bg)',
          }}
        >
          <p className="font-semibold">
            {masteredConcepts.includes(currentChallenge.conceptLabel) ? 'Great work!' : 'Review this concept:'}
          </p>
          <p>{currentChallenge.explanation}</p>
        </div>
      )}

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={answered || hintShownLevel >= currentChallenge.hints.length}
            onClick={() => {
              setHintShownLevel((h) => h + 1);
              setHintsUsed((u) => u + 1);
            }}
            className="btn-secondary px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 disabled:opacity-45"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            {hintShownLevel > 0 ? `Next Hint (${hintShownLevel}/${currentChallenge.hints.length})` : 'Hint'}
          </button>
          <button type="button" onClick={() => setPhase('landing')} className="btn-secondary px-3.5 py-2 rounded-xl text-xs">
            Exit Round
          </button>
        </div>

        {answered && (
          <button type="button" onClick={handleNext} className="btn-primary px-5 py-2.5 rounded-xl text-xs">
            {index + 1 >= challenges.length ? 'Finish & View Results →' : 'Next Challenge →'}
          </button>
        )}
      </div>
    </div>
  );
}

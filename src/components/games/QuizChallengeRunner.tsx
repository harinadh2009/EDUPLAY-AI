import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, LifeBuoy, RotateCcw, Volume2, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTopicById } from '../../data/syllabus';
import { GameId, QuestionItem } from '../../types/eduplay';
import { playTone } from '../../utils/audio';

interface Props {
  title: string;
  subtitle?: string;
  gameId: GameId | 'topic-lab' | 'rescue-mission';
  questions: QuestionItem[];
  onComplete?: (summary: { score: number; correct: number; total: number; hintsUsed: number; accuracy: number }) => void;
  teamOpponent?: boolean;
}

export function QuizChallengeRunner({ title, subtitle, gameId, questions, onComplete, teamOpponent = false }: Props) {
  const { recordEvent, recordSession, state, setRoute, showToast } = useApp();
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [hintsShown, setHintsShown] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalHints, setTotalHints] = useState(0);
  const [streak, setStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [questionStart, setQuestionStart] = useState(Date.now());
  const [finished, setFinished] = useState(false);
  const [triggeredRescueId, setTriggeredRescueId] = useState<string | null>(null);
  const [aiExplain, setAiExplain] = useState<string | null>(null);
  const [explainLoading, setExplainLoading] = useState(false);

  const q = questions[idx];
  const topicMeta = q ? getTopicById(q.topicId) : undefined;

  useEffect(() => {
    setIdx(0);
    setSelected(null);
    setHintsShown(0);
    setCorrectCount(0);
    setTotalHints(0);
    setStreak(0);
    setScore(0);
    setOpponentScore(0);
    setFinished(false);
    setTriggeredRescueId(null);
    setAiExplain(null);
    setQuestionStart(Date.now());
  }, [questions]);

  const speakPrompt = () => {
    if (!q) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showToast('Speech playback is not available in this browser.', 'info');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(
      `${q.prompt}. Options: ${q.options.map((o, i) => `${String.fromCharCode(65 + i)}, ${o}`).join('. ')}`,
    );
    utter.lang = state.preferences.language === 'te' ? 'te-IN' : 'en-IN';
    utter.rate = 0.98;
    window.speechSynthesis.speak(utter);
  };

  const handleAnswer = (choiceIdx: number) => {
    if (!q || selected !== null || choiceIdx < 0 || choiceIdx >= q.options.length) return;
    setSelected(choiceIdx);
    const isCorrect = choiceIdx === q.correctIndex;
    const elapsed = Math.max(2, Math.round((Date.now() - questionStart) / 1000));

    if (isCorrect) {
      playTone('correct', state.preferences.muted);
      const pts = 100 + streak * 25 - hintsShown * 15;
      setScore((s) => s + Math.max(40, pts));
      setCorrectCount((c) => c + 1);
      setStreak((st) => st + 1);
      if (teamOpponent) setOpponentScore((o) => o + (Math.random() > 0.35 ? 90 : 40));
    } else {
      playTone('wrong', state.preferences.muted);
      setStreak(0);
      if (teamOpponent) setOpponentScore((o) => o + 100);
    }

    const { triggeredRescue } = recordEvent({
      gameId,
      topicId: q.topicId,
      subject: q.subject,
      difficulty: q.difficulty,
      isCorrect,
      responseTimeSec: elapsed,
      attempts: 1,
      hintsUsed: hintsShown,
      selectedOption: q.options[choiceIdx],
      correctOption: q.options[q.correctIndex],
      prompt: q.prompt,
    });
    if (triggeredRescue) setTriggeredRescueId(triggeredRescue.id);
  };

  const revealHint = () => {
    if (hintsShown < 3 && selected === null) {
      setHintsShown((h) => h + 1);
      setTotalHints((t) => t + 1);
      playTone('hint', state.preferences.muted);
    }
  };

  const fetchAiExplanation = () => {
    if (!q || selected === null || aiExplain || explainLoading) return;
    setExplainLoading(true);
    const targeted = q.wrongOptionHints?.[selected];
    setAiExplain(
      targeted
        ? `${targeted} Correct answer: "${q.options[q.correctIndex]}". ${q.explanation}`
        : `You selected "${q.options[selected]}". The correct answer is "${q.options[q.correctIndex]}". ${q.explanation}`,
    );
    setExplainLoading(false);
  };

  // Keyboard shortcuts: 1-4 answer, H hint, Enter next
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || finished || !q) return;
      if (e.key >= '1' && e.key <= '4' && selected === null) {
        const choice = Number(e.key) - 1;
        if (choice < q.options.length) {
          e.preventDefault();
          handleAnswer(choice);
        }
      } else if ((e.key === 'h' || e.key === 'H') && selected === null && hintsShown < 3) {
        e.preventDefault();
        revealHint();
      } else if (e.key === 'Enter' && selected !== null) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!q) {
    return (
      <div className="surface-card p-8 text-center">
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>No questions available for this filter.</p>
      </div>
    );
  }

  const handleNext = () => {
    if (idx + 1 >= questions.length) {
      const accuracy = Math.round((correctCount / questions.length) * 100);
      setFinished(true);
      recordSession({
        gameId,
        topicId: q.topicId,
        subject: q.subject,
        score,
        maxScore: questions.length * 125,
        accuracy,
        hintsUsed: totalHints,
        xpEarned: Math.max(40, Math.round(score * 0.45)),
        completed: true,
        difficulty: q.difficulty,
        durationSec: 45 * questions.length,
      });
      onComplete?.({ score, correct: correctCount, total: questions.length, hintsUsed: totalHints, accuracy });
      return;
    }
    setIdx((i) => i + 1);
    setSelected(null);
    setHintsShown(0);
    setAiExplain(null);
    setQuestionStart(Date.now());
  };

  const restart = () => {
    setIdx(0);
    setSelected(null);
    setHintsShown(0);
    setCorrectCount(0);
    setTotalHints(0);
    setStreak(0);
    setScore(0);
    setOpponentScore(0);
    setFinished(false);
    setTriggeredRescueId(null);
    setAiExplain(null);
    setQuestionStart(Date.now());
  };

  if (finished) {
    const accuracy = Math.round((correctCount / questions.length) * 100);
    return (
      <div className="surface-card p-8 text-center space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-semibold" style={{ color: 'var(--status-ok)' }}>Session Complete</p>
          <h3 className="font-display text-3xl font-bold">{title}</h3>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Results recorded into your AI Learning Twin & Analytics.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
          <div className="surface-alt p-4">
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Score</p>
            <p className="font-mono-num text-2xl font-bold mt-1">{score}</p>
          </div>
          <div className="surface-alt p-4">
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Accuracy</p>
            <p className="font-mono-num text-2xl font-bold mt-1">{accuracy}%</p>
          </div>
          <div className="surface-alt p-4">
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Correct</p>
            <p className="font-mono-num text-2xl font-bold mt-1">{correctCount}/{questions.length}</p>
          </div>
          <div className="surface-alt p-4">
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Hints Used</p>
            <p className="font-mono-num text-2xl font-bold mt-1">{totalHints}</p>
          </div>
        </div>

        {teamOpponent && (
          <p className="text-sm font-medium" style={{ color: score >= opponentScore ? 'var(--status-ok)' : 'var(--status-warn)' }}>
            {score >= opponentScore ? 'Squad Victory!' : 'Close Match!'} Your Squad: {score} pts vs Rival Squad: {opponentScore} pts
          </p>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={restart} className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2">
            <RotateCcw className="w-4 h-4" />
            <span>Play Again</span>
          </button>
          {triggeredRescueId && (
            <button type="button" onClick={() => setRoute('rescue')} className="btn-secondary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2">
              <LifeBuoy className="w-4 h-4" />
              <span>Open AI Rescue Mission</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const isCorrect = selected !== null && selected === q.correctIndex;

  return (
    <div className="surface-card p-5 sm:p-7 space-y-5">
      {/* Progress Bar */}
      <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-surface-alt)' }}>
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${Math.round(((idx + (selected !== null ? 1 : 0)) / Math.max(1, questions.length)) * 100)}%`,
            background: 'linear-gradient(90deg, var(--accent), var(--accent-secondary))',
          }}
        />
      </div>

      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
        <div>
          <h3 className="font-display text-xl font-bold">{title}</h3>
          {subtitle && (
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{subtitle}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono-num">
          <span>Q {idx + 1}/{questions.length}</span>
          <span>Score: {score}</span>
          {teamOpponent && <span style={{ color: 'var(--accent-secondary)' }}>Rival: {opponentScore}</span>}
          {streak > 0 && <span style={{ color: 'var(--status-ok)' }}>Streak ×{streak}</span>}
          <button
            type="button"
            onClick={speakPrompt}
            className="btn-secondary px-2.5 py-1 rounded-lg text-[11px] font-sans font-medium flex items-center gap-1"
            aria-label="Read question aloud"
          >
            <Volume2 className="w-3.5 h-3.5" /> Read
          </button>
        </div>
      </div>

      {/* Prompt */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
          <span>{q.subject.toUpperCase()} · {q.difficulty} · {q.type === 'true-false' ? 'True / False' : 'Multiple Choice'}</span>
          <span className="hidden sm:inline text-[11px]">Keys: 1–4 Answer · H Hint · Enter Next</span>
        </div>
        <h4 className="text-lg font-semibold leading-snug">{q.prompt}</h4>
      </div>

      {/* Options */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {q.options.map((opt, oi) => {
          const isPicked = selected === oi;
          const isAnswer = oi === q.correctIndex;
          let bg = 'var(--bg-surface-alt)';
          let border = 'var(--border-subtle)';
          if (selected !== null) {
            if (isAnswer) {
              bg = 'var(--status-ok-bg)';
              border = 'var(--status-ok)';
            } else if (isPicked) {
              bg = 'var(--status-alert-bg)';
              border = 'var(--status-alert)';
            }
          }
          return (
            <button
              key={oi}
              type="button"
              disabled={selected !== null}
              onClick={() => handleAnswer(oi)}
              className="p-4 rounded-xl border text-left text-sm font-medium transition-colors flex items-center justify-between gap-3"
              style={{ backgroundColor: bg, borderColor: border }}
            >
              <span>
                <span className="font-mono-num mr-2" style={{ color: 'var(--text-muted)' }}>
                  {String.fromCharCode(65 + oi)}.
                </span>
                {opt}
              </span>
              {selected !== null && isAnswer && <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--status-ok)' }} />}
              {selected !== null && isPicked && !isAnswer && <XCircle className="w-4 h-4 shrink-0" style={{ color: 'var(--status-alert)' }} />}
            </button>
          );
        })}
      </div>

      {/* Progressive 4-Tier Hint Panel */}
      {selected === null && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={revealHint}
              disabled={hintsShown >= 3}
              className="btn-secondary px-3.5 py-2 rounded-lg text-xs flex items-center gap-1.5 disabled:opacity-45"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{hintsShown === 0 ? 'Need a Hint? (1/3)' : hintsShown < 3 ? `Next Hint (${hintsShown + 1}/3)` : 'All 3 Hints Shown'}</span>
            </button>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Progressive guidance: Clue → Concept → Approach → Full explanation after answering
            </span>
          </div>
          {hintsShown > 0 && (
            <div className="surface-alt p-4 space-y-1.5 text-xs">
              {q.hints.slice(0, hintsShown).map((h, hi) => (
                <p key={hi}>
                  <span className="font-semibold" style={{ color: 'var(--accent)' }}>
                    Hint {hi + 1} ({hi === 0 ? 'Clue' : hi === 1 ? 'Concept' : 'Guided step'}):{' '}
                  </span>
                  {h}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Explain My Mistake & Post-Answer Feedback */}
      {selected !== null && (
        <div
          className="rounded-xl p-4 border space-y-3"
          style={{
            backgroundColor: isCorrect ? 'var(--status-ok-bg)' : 'var(--status-alert-bg)',
            borderColor: isCorrect ? 'var(--status-ok)' : 'var(--status-alert)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">
              {isCorrect ? 'Correct! Great reasoning.' : 'Explain My Mistake'}
            </p>
            {!isCorrect && (
              <button
                type="button"
                onClick={fetchAiExplanation}
                className="btn-secondary px-3 py-1 rounded-lg text-xs"
              >
                {explainLoading ? 'Explaining...' : aiExplain ? 'Explanation Ready' : 'Deeper Breakdown'}
              </button>
            )}
          </div>
          {!isCorrect && (
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              You picked <strong>{q.options[selected]}</strong>. Correct concept: <strong>{q.options[q.correctIndex]}</strong>.
            </p>
          )}
          <p className="text-sm leading-relaxed">{aiExplain ?? q.explanation}</p>

          {triggeredRescueId && (
            <div className="pt-2 border-t flex flex-wrap items-center justify-between gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
              <span className="text-xs font-semibold" style={{ color: 'var(--status-warn)' }}>
                Repeated difficulty detected — AI Rescue Mission created for this topic.
              </span>
              <button type="button" onClick={() => setRoute('rescue')} className="btn-primary px-3 py-1.5 rounded-lg text-xs">
                Launch Rescue Mission
              </button>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button type="button" onClick={handleNext} className="btn-primary px-5 py-2 rounded-xl text-sm flex items-center gap-1.5">
              <span>{idx + 1 >= questions.length ? 'Finish Session' : 'Next Challenge'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

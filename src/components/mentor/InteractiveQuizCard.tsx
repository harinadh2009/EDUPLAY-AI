import React, { useState } from 'react';
import { CheckCircle2, RotateCcw, Sparkles, XCircle } from 'lucide-react';

export interface GeneratedQuizItem {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface Props {
  topicTitle: string;
  questions: GeneratedQuizItem[];
  onClose: () => void;
  onAskExplanation: (prompt: string) => void;
}

export function InteractiveQuizCard({
  topicTitle,
  questions,
  onClose,
  onAskExplanation,
}: Props) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.reduce(
    (sum, q) => sum + (answers[q.id] === q.correctIndex ? 1 : 0),
    0,
  );
  const accuracy = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  const reset = () => {
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <div
      className="surface-card p-5 space-y-4 border"
      style={{ borderColor: 'var(--accent)' }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
            <Sparkles className="w-3.5 h-3.5" />
            Interactive Topic Quiz · Built-In Syllabus Bank
          </p>
          <h3 className="font-display text-lg font-bold mt-0.5">{topicTitle}</h3>
        </div>
        <button type="button" onClick={onClose} className="btn-secondary px-3 py-1.5 rounded-lg text-xs">
          Close Quiz
        </button>
      </div>

      <div className="space-y-4">
        {questions.map((q, qi) => {
          const picked = answers[q.id];
          const isRight = submitted && picked === q.correctIndex;
          return (
            <div
              key={q.id}
              className="p-4 rounded-xl border space-y-3"
              style={{
                backgroundColor: 'var(--bg-surface-alt)',
                borderColor: submitted
                  ? isRight
                    ? 'var(--status-ok)'
                    : 'var(--status-warn)'
                  : 'var(--border-subtle)',
              }}
            >
              <p className="text-sm font-medium leading-snug">
                <span className="font-mono-num mr-1.5 font-bold" style={{ color: 'var(--accent)' }}>
                  Q{qi + 1}.
                </span>
                {q.prompt}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.options.map((opt, oi) => {
                  const selected = picked === oi;
                  const correctChoice = submitted && oi === q.correctIndex;
                  const wrongChoice = submitted && selected && oi !== q.correctIndex;
                  return (
                    <button
                      key={oi}
                      type="button"
                      disabled={submitted}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                      className="text-left px-3 py-2.5 rounded-xl border text-xs transition-colors flex items-start gap-2"
                      style={{
                        borderColor: correctChoice
                          ? 'var(--status-ok)'
                          : wrongChoice
                          ? 'var(--status-alert)'
                          : selected
                          ? 'var(--accent)'
                          : 'var(--border-subtle)',
                        backgroundColor: correctChoice
                          ? 'var(--status-ok-bg)'
                          : wrongChoice
                          ? 'rgba(244,63,94,0.12)'
                          : selected
                          ? 'var(--accent-soft)'
                          : 'var(--bg-surface)',
                      }}
                    >
                      <span className="font-mono-num font-bold shrink-0">
                        {String.fromCharCode(65 + oi)}.
                      </span>
                      <span className="leading-snug flex-1">{opt}</span>
                      {correctChoice && <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--status-ok)' }} />}
                      {wrongChoice && <XCircle className="w-4 h-4 shrink-0" style={{ color: 'var(--status-alert)' }} />}
                    </button>
                  );
                })}
              </div>

              {submitted && (
                <div className="text-xs leading-relaxed pt-1 space-y-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <p>
                    <strong style={{ color: isRight ? 'var(--status-ok)' : 'var(--status-warn)' }}>
                      {isRight ? 'Correct!' : 'Review:'}
                    </strong>{' '}
                    {q.explanation}
                  </p>
                  {!isRight && (
                    <button
                      type="button"
                      onClick={() =>
                        onAskExplanation(
                          `Explain why the answer to "${q.prompt}" is "${q.options[q.correctIndex]}" and not "${q.options[picked ?? 0] ?? 'another option'}".`,
                        )
                      }
                      className="font-semibold underline"
                      style={{ color: 'var(--accent)' }}
                    >
                      Ask AI Tutor to break this down →
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!submitted ? (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {answeredCount}/{questions.length} answered
          </span>
          <button
            type="button"
            disabled={answeredCount < questions.length}
            onClick={() => setSubmitted(true)}
            className="btn-primary px-5 py-2.5 rounded-xl text-xs disabled:opacity-45"
          >
            Submit Quiz & View Score
          </button>
        </div>
      ) : (
        <div
          className="p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{
            borderColor: accuracy >= 70 ? 'var(--status-ok)' : 'var(--status-warn)',
            backgroundColor: 'var(--bg-surface-alt)',
          }}
        >
          <div>
            <p className="font-display text-base font-bold">
              Score: {correctCount}/{questions.length} ({accuracy}%)
            </p>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {accuracy >= 80
                ? 'Strong mastery! Try a harder difficulty or jump into the Topic Game.'
                : accuracy >= 50
                ? 'Good foundation! Review the explanations above and retry.'
                : 'Keep practicing! Click "Ask AI Tutor" on any missed item for a step-by-step walkthrough.'}
            </p>
          </div>
          <button type="button" onClick={reset} className="btn-secondary px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 shrink-0">
            <RotateCcw className="w-3.5 h-3.5" /> Retake Quiz
          </button>
        </div>
      )}
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { Bot, CheckCircle2, Loader2, Sparkles, Wand2 } from 'lucide-react';
import { DifficultyLevel, QuestionItem, SyllabusTopic } from '../../types/eduplay';
import { QuizChallengeRunner } from '../games/QuizChallengeRunner';

interface Props {
  topic: SyllabusTopic;
  onPassQuiz: () => void;
  onOpenMentor: () => void;
  onGoToPlay: () => void;
}

const DIFF_LABELS: Record<'all' | DifficultyLevel, string> = {
  all: 'All Levels',
  beginner: 'Easy',
  intermediate: 'Medium',
  advanced: 'Hard',
};

export function TopicQuizSection({ topic, onPassQuiz, onOpenMentor, onGoToPlay }: Props) {
  const [difficulty, setDifficulty] = useState<'all' | DifficultyLevel>('all');
  const [aiQuestions, setAiQuestions] = useState<QuestionItem[]>([]);
  const [generating, setGenerating] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [runnerKey, setRunnerKey] = useState(0);

  const builtInTrueFalse: QuestionItem = useMemo(
    () => ({
      id: `${topic.id}-tf-check`,
      topicId: topic.id,
      subject: topic.subject,
      difficulty: 'beginner',
      type: 'true-false',
      prompt: `True or False: ${topic.misconception}`,
      options: ['True', 'False'],
      correctIndex: 1,
      hints: [
        `Compare this statement against ${topic.formula}.`,
        `Remember: ${topic.keyConcept.slice(0, 72)}`,
        'Most classic exam traps reverse a key condition.',
      ],
      explanation: `False. ${topic.keyConcept}`,
    }),
    [topic],
  );

  const quizQuestions = useMemo(() => {
    const combined = [...aiQuestions, ...topic.questions, builtInTrueFalse];
    if (difficulty === 'all') return combined;
    const filtered = combined.filter((q) => q.difficulty === difficulty);
    return filtered.length >= 2 ? filtered : combined;
  }, [aiQuestions, topic.questions, builtInTrueFalse, difficulty]);

  const handleGenerateAiQuestion = () => {
    setGenerating(true);
    setAiNotice(null);
    const reqDiff = difficulty === 'all' ? 'intermediate' : difficulty;
    const cleanTitle = topic.title.replace(/^\d+\s*/, '');
    const pool: QuestionItem[] = [
      {
        id: `local-q-${Date.now()}`,
        topicId: topic.id,
        subject: topic.subject,
        difficulty: reqDiff,
        type: 'mcq',
        prompt: `Which real-world scenario best demonstrates ${cleanTitle}?`,
        options: [
          topic.realWorldApp,
          'Storing dry books in a sealed cardboard box',
          'Alphabetizing a paper grocery list',
          'Counting wooden chairs in an empty room',
        ],
        correctIndex: 0,
        hints: [
          `Look for where ${topic.formula} governs real physical or mathematical behavior.`,
          `Think about the chapter: ${topic.category}.`,
          `Core idea: ${topic.keyConcept.slice(0, 68)}`,
        ],
        explanation: `${cleanTitle} is applied directly in ${topic.realWorldApp}.`,
      },
      {
        id: `local-q-${Date.now()}-b`,
        topicId: topic.id,
        subject: topic.subject,
        difficulty: reqDiff,
        type: 'mcq',
        prompt: `Which core relation or principle is central to ${cleanTitle}?`,
        options: [
          topic.formula,
          'Unrelated constant averaging',
          'Zero-gradient static equilibrium in every case',
          'Random linear substitution without units',
        ],
        correctIndex: 0,
        hints: [
          `Review the main formula card in Learn for ${cleanTitle}.`,
          `Chapter context: ${topic.category}.`,
          topic.keyConcept.slice(0, 72),
        ],
        explanation: `The core formula/principle for ${cleanTitle} is: ${topic.formula}. ${topic.keyConcept}`,
      },
    ];
    const nextQ = pool[aiQuestions.length % pool.length];
    setAiQuestions((prev) => [nextQ, ...prev]);
    setRunnerKey((k) => k + 1);
    setAiNotice('Added a fresh topic-specific practice question from the built-in syllabus.');
    setGenerating(false);
  };

  return (
    <div className="space-y-4">
      <div className="surface-alt p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold mr-1" style={{ color: 'var(--text-muted)' }}>Difficulty:</span>
          {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDifficulty(d);
                setRunnerKey((k) => k + 1);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors"
              style={{
                backgroundColor: difficulty === d ? 'var(--accent)' : 'var(--bg-surface)',
                color: difficulty === d ? 'var(--accent-contrast)' : 'var(--text-secondary)',
                borderColor: difficulty === d ? 'var(--accent)' : 'var(--border-subtle)',
              }}
            >
              {DIFF_LABELS[d]}
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={generating}
          onClick={handleGenerateAiQuestion}
          className="btn-secondary px-3.5 py-2 rounded-xl text-xs flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-60"
        >
          {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
          <span>{generating ? 'Generating…' : 'Generate AI Question'}</span>
        </button>
      </div>

      {aiNotice && (
        <div className="surface-alt px-4 py-2.5 text-xs flex items-center gap-2 border" style={{ borderColor: 'var(--accent)' }}>
          <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
          <span>{aiNotice}</span>
        </div>
      )}

      <QuizChallengeRunner
        key={`${topic.id}-${difficulty}-${runnerKey}`}
        title={`${topic.title.replace(/^\d+\s*/, '')} Practice Quiz`}
        subtitle="Includes MCQ & True/False questions with instant explanations, progressive hints, and mastery tracking. Score 50%+ to mark topic complete."
        gameId="topic-lab"
        questions={quizQuestions}
        onComplete={(summary) => {
          if (summary.accuracy >= 50) onPassQuiz();
        }}
      />

      <div className="surface-alt p-4 flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onOpenMentor} className="btn-secondary px-4 py-2 rounded-xl text-xs flex items-center gap-1.5">
          <Bot className="w-3.5 h-3.5" /> Ask AI Tutor to Explain Tricky Answers
        </button>
        <button type="button" onClick={onGoToPlay} className="btn-primary px-4 py-2 rounded-xl text-xs flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" /> Ready? Play Topic Game →
        </button>
      </div>
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { Wand2 } from 'lucide-react';
import { ALL_TOPICS } from '../data/syllabus';
import { generateDemoQuestions } from '../engine/learningEngine';
import { DifficultyLevel, QuestionItem } from '../types/eduplay';
import { QuizChallengeRunner } from '../components/games/QuizChallengeRunner';

export function QuestionGeneratorPage() {
  const [subject, setSubject] = useState<'all' | 'physics' | 'chemistry' | 'mathematics'>('mathematics');
  const [topicId, setTopicId] = useState<string>('all');
  const [difficulty, setDifficulty] = useState<DifficultyLevel | 'all'>('all');
  const [qType, setQType] = useState<'all' | 'mcq' | 'true-false'>('all');
  const [count, setCount] = useState<number>(3);
  const [generated, setGenerated] = useState<QuestionItem[] | null>(null);
  const [modeLabel, setModeLabel] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const topicOptions = useMemo(
    () => (subject === 'all' ? ALL_TOPICS : ALL_TOPICS.filter((t) => t.subject === subject)),
    [subject],
  );

  const handleGenerate = () => {
    setLoading(true);
    setModeLabel('');
    const demoSet = generateDemoQuestions({ subject, topicId, difficulty, type: qType, count });
    setGenerated(demoSet);
    setModeLabel('Generated from the built-in 107-topic syllabus question bank');
    setLoading(false);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <p className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>Adaptive Assessment Module</p>
        <h1 className="font-display text-3xl font-bold tracking-tight mt-1">AI Question Generator</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Generate custom questions across all 107 Physics, Chemistry, and Mathematics topics by difficulty and format.
        </p>
      </div>

      <div className="surface-card p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
        <label className="text-xs space-y-1.5">
          <span style={{ color: 'var(--text-muted)' }}>Subject</span>
          <select
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value as typeof subject);
              setTopicId('all');
            }}
            className="w-full px-3 py-2.5 rounded-xl border text-xs"
            style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
          >
            <option value="all">All Subjects</option>
            <option value="physics">Physics (38)</option>
            <option value="chemistry">Chemistry (37)</option>
            <option value="mathematics">Mathematics (32)</option>
          </select>
        </label>

        <label className="text-xs space-y-1.5 lg:col-span-2">
          <span style={{ color: 'var(--text-muted)' }}>Topic</span>
          <select
            value={topicId}
            onChange={(e) => setTopicId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border text-xs"
            style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
          >
            <option value="all">All Topics in Subject</option>
            {topicOptions.map((t) => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </select>
        </label>

        <label className="text-xs space-y-1.5">
          <span style={{ color: 'var(--text-muted)' }}>Difficulty</span>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
            className="w-full px-3 py-2.5 rounded-xl border text-xs"
            style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
          >
            <option value="all">Adaptive Mix</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </label>

        <label className="text-xs space-y-1.5">
          <span style={{ color: 'var(--text-muted)' }}>Format / Count</span>
          <div className="flex gap-2">
            <select
              value={qType}
              onChange={(e) => setQType(e.target.value as typeof qType)}
              className="flex-1 px-2 py-2.5 rounded-xl border text-xs"
              style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              <option value="all">Mix</option>
              <option value="mcq">MCQ</option>
              <option value="true-false">T/F</option>
            </select>
            <input
              type="number"
              min={1}
              max={10}
              value={count}
              onChange={(e) => setCount(Math.max(1, Math.min(10, Number(e.target.value))))}
              aria-label="Question count"
              className="w-16 px-2 py-2.5 rounded-xl border text-xs font-mono-num"
              style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            />
          </div>
        </label>

        <div className="sm:col-span-2 lg:col-span-5 flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {modeLabel || 'Generates practice sets directly from the built-in 107-topic syllabus bank.'}
          </p>
          <button type="button" disabled={loading} onClick={handleGenerate} className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2">
            <Wand2 className="w-4 h-4" />
            <span>{loading ? 'Generating...' : 'Generate Question Set'}</span>
          </button>
        </div>
      </div>

      {generated && (
        <QuizChallengeRunner
          title="Generated Practice Session"
          subtitle={modeLabel}
          gameId="topic-lab"
          questions={generated}
        />
      )}
    </div>
  );
}

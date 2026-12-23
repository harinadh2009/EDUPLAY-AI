import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Gamepad2,
  Play,
  Search,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ALL_TOPICS, SYLLABUS_COUNTS } from '../data/syllabus';
import { computeTopicMasteries } from '../engine/learningEngine';
import { getTopicGameProfile } from '../engine/topicGameEngine';
import { LearnVideoSection } from '../components/topic/LearnVideoSection';
import { TopicQuizSection } from '../components/topic/TopicQuizSection';
import { TopicGameEngine } from '../components/topic/TopicGameEngine';

type StageCard = 'learn' | 'practice' | 'play';

export function TopicExplorerPage() {
  const {
    state,
    currentUser,
    selectedTopicId,
    openGame,
    openAiTutor,
    markTopicCompleted,
    markTopicVideoWatched,
  } = useApp();

  const [subjectFilter, setSubjectFilter] = useState<'all' | 'physics' | 'chemistry' | 'mathematics'>('all');
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [sortMode, setSortMode] = useState<'syllabus' | 'weakest'>('syllabus');
  const [activeId, setActiveId] = useState<string>(selectedTopicId || ALL_TOPICS[0].id);
  const [activeStage, setActiveStage] = useState<StageCard>('learn');

  const userId = currentUser?.id ?? 'student-c';
  const completedIds = useMemo(() => state.completedTopics?.[userId] ?? [], [state.completedTopics, userId]);
  const watchedIds = useMemo(() => state.watchedTopicVideos?.[userId] ?? [], [state.watchedTopicVideos, userId]);
  const gameProgressMap = useMemo(() => state.topicGameProgress?.[userId] ?? {}, [state.topicGameProgress, userId]);

  const masteries = useMemo(
    () => computeTopicMasteries(state.events, userId),
    [state.events, userId],
  );

  const chapterOptions = useMemo(() => {
    const base = ALL_TOPICS.filter((t) => {
      if (!state.enabledSubjects[t.subject]) return false;
      if (subjectFilter !== 'all' && t.subject !== subjectFilter) return false;
      return true;
    });
    return Array.from(new Set(base.map((t) => t.category))).sort();
  }, [subjectFilter, state.enabledSubjects]);

  const filtered = useMemo(() => {
    const tokens = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = ALL_TOPICS.map((topic) => {
      if (!state.enabledSubjects[topic.subject]) return null;
      if (subjectFilter !== 'all' && topic.subject !== subjectFilter) return null;
      if (chapterFilter !== 'all' && topic.category !== chapterFilter) return null;
      if (tokens.length === 0) return { topic, score: 1 };
      const haystackTitle = `${topic.title} ${topic.teluguTitle} ${topic.formula}`.toLowerCase();
      const haystackBody = `${topic.category} ${topic.summary} ${topic.keyConcept} ${topic.misconception} ${topic.realWorldApp}`.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (haystackTitle.includes(tok)) score += 3;
        else if (haystackBody.includes(tok)) score += 1;
      }
      return score > 0 ? { topic, score } : null;
    }).filter((item): item is { topic: (typeof ALL_TOPICS)[number]; score: number } => item !== null);

    if (tokens.length > 0) {
      return list.sort((a, b) => b.score - a.score).map((x) => x.topic);
    }
    if (sortMode === 'weakest') {
      return list
        .sort((a, b) => {
          const ma = masteries.find((m) => m.topicId === a.topic.id)?.accuracy ?? 999;
          const mb = masteries.find((m) => m.topicId === b.topic.id)?.accuracy ?? 999;
          return ma - mb;
        })
        .map((x) => x.topic);
    }
    return list.map((x) => x.topic);
  }, [subjectFilter, chapterFilter, search, sortMode, state.enabledSubjects, masteries]);

  const activeTopic = ALL_TOPICS.find((t) => t.id === activeId) ?? filtered[0] ?? ALL_TOPICS[0];
  const activeMastery = masteries.find((m) => m.topicId === activeTopic.id);
  const activeGameProfile = useMemo(() => getTopicGameProfile(activeTopic), [activeTopic]);
  const activeGameRecord = gameProgressMap[activeTopic.id];
  const isCompleted = completedIds.includes(activeTopic.id);
  const isVideoWatched = watchedIds.includes(activeTopic.id);
  const lang = state.preferences.language;

  const selectSubject = (id: 'all' | 'physics' | 'chemistry' | 'mathematics') => {
    setSubjectFilter(id);
    setChapterFilter('all');
  };

  const selectTopic = (topicId: string) => {
    setActiveId(topicId);
    setActiveStage('learn');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
            Topic-Wise Learning Hub · {completedIds.length}/{SYLLABUS_COUNTS.total} Completed · {watchedIds.length} {watchedIds.length === 1 ? 'Video' : 'Videos'} Watched
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-1">
            Learn, Practice & Play Every Topic
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Every single topic in Physics ({SYLLABUS_COUNTS.physics}), Chemistry ({SYLLABUS_COUNTS.chemistry}), and Mathematics ({SYLLABUS_COUNTS.mathematics}) includes an interactive video lesson, adaptive quiz, and tailored multi-level game.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap shrink-0 items-center gap-1 p-1 rounded-xl border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
          {[
            { id: 'all', label: `All (${SYLLABUS_COUNTS.total})` },
            { id: 'physics', label: `Physics (${SYLLABUS_COUNTS.physics})` },
            { id: 'chemistry', label: `Chemistry (${SYLLABUS_COUNTS.chemistry})` },
            { id: 'mathematics', label: `Math (${SYLLABUS_COUNTS.mathematics})` },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => selectSubject(s.id as typeof subjectFilter)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0"
              style={{
                backgroundColor: subjectFilter === s.id ? 'var(--accent)' : 'transparent',
                color: subjectFilter === s.id ? 'var(--accent-contrast)' : 'var(--text-secondary)',
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Subject → Chapter → Topic Selector */}
        <div className="lg:col-span-4 surface-card p-4 space-y-3 lg:sticky lg:top-6 max-h-[82vh] flex flex-col">
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search topics, formulas, games..."
                aria-label="Search syllabus topics"
                className="w-full pl-9 pr-3 py-2 rounded-xl border text-sm"
                style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="chapter-filter-select" className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                Chapter / Unit
              </label>
              <select
                id="chapter-filter-select"
                value={chapterFilter}
                onChange={(e) => setChapterFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border text-xs"
                style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
              >
                <option value="all">All Chapters ({chapterOptions.length})</option>
                {chapterOptions.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <span style={{ color: 'var(--text-muted)' }}>{filtered.length} matching topics</span>
              <button
                type="button"
                onClick={() => setSortMode((s) => (s === 'syllabus' ? 'weakest' : 'syllabus'))}
                className="font-semibold"
                style={{ color: 'var(--accent)' }}
              >
                Sort: {sortMode === 'syllabus' ? 'Syllabus Order' : 'Weakest First'}
              </button>
            </div>
          </div>

          <div className="overflow-y-auto space-y-1 pr-1 flex-1">
            {filtered.map((topic) => {
              const m = masteries.find((x) => x.topicId === topic.id);
              const done = completedIds.includes(topic.id);
              const gp = gameProgressMap[topic.id];
              const isSelected = topic.id === activeTopic.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => selectTopic(topic.id)}
                  className="w-full text-left px-3 py-2.5 rounded-xl border transition-colors"
                  style={{
                    backgroundColor: isSelected ? 'var(--accent-soft)' : 'transparent',
                    borderColor: isSelected ? 'var(--accent)' : 'transparent',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] capitalize truncate" style={{ color: 'var(--text-muted)' }}>
                      {topic.subject} · {topic.category}
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {gp && (
                        <span className="font-mono-num text-[10px] font-semibold" style={{ color: 'var(--accent)' }}>
                          Lv{gp.unlockedLevel}
                        </span>
                      )}
                      {done && <CheckCircle2 className="w-3.5 h-3.5" style={{ color: 'var(--status-ok)' }} aria-label="Completed topic" />}
                      {m && (
                        <span
                          className="font-mono-num text-[11px] font-semibold"
                          style={{ color: m.accuracy >= 70 ? 'var(--status-ok)' : 'var(--status-warn)' }}
                        >
                          {m.accuracy}%
                        </span>
                      )}
                    </span>
                  </div>
                  <p className="text-sm font-medium mt-0.5 leading-snug">
                    {lang === 'te' ? topic.teluguTitle : topic.title}
                  </p>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="text-xs text-center py-6" style={{ color: 'var(--text-muted)' }}>
                No matching topics found. Try clearing the chapter or search filter.
              </p>
            )}
          </div>
        </div>

        {/* Right Integrated Topic Workspace: 3 Interactive Cards (LEARN → PRACTICE → PLAY) */}
        <div className="lg:col-span-8 space-y-5">
          <div className="surface-card p-6 space-y-5">
            {/* Topic Breadcrumb & Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <p className="text-xs font-semibold flex flex-wrap items-center gap-1.5 capitalize" style={{ color: 'var(--accent)' }}>
                  <span>{activeTopic.subject}</span>
                  <span style={{ color: 'var(--text-muted)' }}>→</span>
                  <span>{activeTopic.category}</span>
                  <span style={{ color: 'var(--text-muted)' }}>→</span>
                  <span>Topic #{activeTopic.order}</span>
                  {isCompleted && (
                    <span className="inline-flex items-center gap-1 ml-1" style={{ color: 'var(--status-ok)' }}>
                      · <CheckCircle2 className="w-3.5 h-3.5" /> Mastered
                    </span>
                  )}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold">{activeTopic.title}</h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{activeTopic.teluguTitle}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    openAiTutor({
                      topicId: activeTopic.id,
                      subject: activeTopic.subject,
                      chapter: activeTopic.category,
                      action: 'beginner',
                      prefill: `Explain "${activeTopic.title}" clearly with a worked example.`,
                    })
                  }
                  className="btn-secondary px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"
                >
                  <Bot className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                  Ask AI Tutor
                </button>
                {activeMastery && (
                  <div className="surface-alt px-4 py-2 text-right shrink-0">
                    <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Topic Mastery</p>
                    <p className="font-mono-num text-xl font-bold">{activeMastery.masteryScore}/100</p>
                  </div>
                )}
              </div>
            </div>

            {/* Contextual Dual-AI Quick Actions */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { label: 'Explain Topic', action: 'step-by-step' as const, prefill: `Explain "${activeTopic.title}" step by step.` },
                { label: 'Generate AI Quiz', action: 'quiz' as const, prefill: undefined },
                { label: 'Revision Notes', action: 'summarize' as const, prefill: `Create concise revision notes for "${activeTopic.title}".` },
                { label: 'Practice Qs', action: 'practice' as const, prefill: `Give me 3 practice questions for "${activeTopic.title}".` },
                { label: 'What Next?', action: 'next-step' as const, prefill: `Recommend what I should study next after "${activeTopic.title}".` },
              ].map((qa) => (
                <button
                  key={qa.label}
                  type="button"
                  onClick={() =>
                    openAiTutor({
                      topicId: activeTopic.id,
                      subject: activeTopic.subject,
                      chapter: activeTopic.category,
                      action: qa.action,
                      prefill: qa.prefill,
                    })
                  }
                  className="px-2.5 py-1 rounded-lg border text-[11px] font-medium hover:opacity-90 transition-opacity"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface-alt)', color: 'var(--text-secondary)' }}
                >
                  {qa.label}
                </button>
              ))}
            </div>

            {/* 3 Prominent Interactive Topic Cards: LEARN · PRACTICE · PLAY */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* CARD 1: LEARN */}
              <button
                type="button"
                onClick={() => setActiveStage('learn')}
                className="p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3"
                style={{
                  borderColor: activeStage === 'learn' ? 'var(--accent)' : 'var(--border-subtle)',
                  backgroundColor: activeStage === 'learn' ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--accent)' }}>
                    <Video className="w-4 h-4" /> CARD 1 · LEARN
                  </span>
                  {isVideoWatched && <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--status-ok)' }} />}
                </div>
                <div>
                  <p className="font-display text-base font-bold leading-snug">Watch & Understand</p>
                  <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Interactive video lesson, visual lab, formula & worked example.
                  </p>
                </div>
                <span className="text-[11px] font-semibold inline-flex items-center gap-1" style={{ color: isVideoWatched ? 'var(--status-ok)' : 'var(--accent)' }}>
                  <BookOpen className="w-3 h-3" /> {isVideoWatched ? 'Lesson Watched' : 'Open Lesson →'}
                </span>
              </button>

              {/* CARD 2: PRACTICE */}
              <button
                type="button"
                onClick={() => setActiveStage('practice')}
                className="p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3"
                style={{
                  borderColor: activeStage === 'practice' ? '#a78bfa' : 'var(--border-subtle)',
                  backgroundColor: activeStage === 'practice' ? 'rgba(167,139,250,0.14)' : 'var(--bg-surface-alt)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: '#a78bfa' }}>
                    <ClipboardCheck className="w-4 h-4" /> CARD 2 · PRACTICE
                  </span>
                  {activeMastery && (
                    <span className="font-mono-num text-xs font-bold" style={{ color: activeMastery.accuracy >= 60 ? 'var(--status-ok)' : 'var(--status-warn)' }}>
                      {activeMastery.accuracy}%
                    </span>
                  )}
                </div>
                <div>
                  <p className="font-display text-base font-bold leading-snug">Test Your Knowledge</p>
                  <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Easy / Medium / Hard MCQ & True-False with AI question refresh.
                  </p>
                </div>
                <span className="text-[11px] font-semibold" style={{ color: '#a78bfa' }}>
                  {activeTopic.questions.length + 1}+ Practice Questions →
                </span>
              </button>

              {/* CARD 3: PLAY (Visually distinct, exciting primary gaming card!) */}
              <button
                type="button"
                onClick={() => setActiveStage('play')}
                className="p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3"
                style={{
                  borderColor: activeStage === 'play' ? activeGameProfile.accentHex : `${activeGameProfile.accentHex}75`,
                  background: `linear-gradient(135deg, ${activeGameProfile.accentHex}26, ${activeGameProfile.secondaryHex}18)`,
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: activeGameProfile.accentHex }}>
                    <Gamepad2 className="w-4 h-4" /> CARD 3 · PLAY
                  </span>
                  <span className="font-mono-num text-[11px] font-bold" style={{ color: 'var(--text-primary)' }}>
                    Lv {activeGameRecord?.unlockedLevel ?? 1}/3
                  </span>
                </div>
                <div>
                  <p className="font-display text-base font-bold leading-snug">{activeGameProfile.title}</p>
                  <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    8 interactive modes · 3 progressive levels · Achievements & XP.
                  </p>
                </div>
                <span className="text-[11px] font-bold inline-flex items-center gap-1" style={{ color: activeGameProfile.accentHex }}>
                  <Play className="w-3 h-3" /> Launch Topic Game →
                </span>
              </button>
            </div>

            {/* Active Experience Body */}
            <div className="pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              {activeStage === 'learn' && (
                <LearnVideoSection
                  topic={activeTopic}
                  videoWatched={isVideoWatched}
                  topicCompleted={isCompleted}
                  onMarkVideoWatched={() => markTopicVideoWatched(activeTopic.id)}
                  onMarkTopicCompleted={() => markTopicCompleted(activeTopic.id)}
                  onGoToPractice={() => setActiveStage('practice')}
                  onGoToPlay={() => setActiveStage('play')}
                  onAskAiTutor={() =>
                    openAiTutor({
                      topicId: activeTopic.id,
                      subject: activeTopic.subject,
                      chapter: activeTopic.category,
                      action: 'beginner',
                      prefill: `I just watched the lesson on "${activeTopic.title}". Can you explain the key formula (${activeTopic.formula}) with a simple example?`,
                    })
                  }
                />
              )}
              {activeStage === 'practice' && (
                <TopicQuizSection
                  topic={activeTopic}
                  onPassQuiz={() => markTopicCompleted(activeTopic.id)}
                  onOpenMentor={() =>
                    openAiTutor({
                      topicId: activeTopic.id,
                      subject: activeTopic.subject,
                      chapter: activeTopic.category,
                      action: 'explain-mistake',
                      prefill: `Help me understand tricky mistakes in "${activeTopic.title}" (especially: ${activeTopic.misconception}).`,
                    })
                  }
                  onGoToPlay={() => setActiveStage('play')}
                />
              )}
              {activeStage === 'play' && (
                <TopicGameEngine
                  topic={activeTopic}
                  onReturnToTopic={() => setActiveStage('learn')}
                  onOpenArcadeGame={(gid, tid) => openGame(gid, tid)}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

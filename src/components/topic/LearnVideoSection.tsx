import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SyllabusTopic } from '../../types/eduplay';
import { TopicVisualizer } from '../TopicVisualizer';

interface Props {
  topic: SyllabusTopic;
  videoWatched: boolean;
  topicCompleted: boolean;
  onMarkVideoWatched: () => void;
  onMarkTopicCompleted: () => void;
  onGoToPractice: () => void;
  onGoToPlay: () => void;
  onAskAiTutor?: () => void;
}

export function LearnVideoSection({
  topic,
  videoWatched,
  topicCompleted,
  onMarkVideoWatched,
  onMarkTopicCompleted,
  onGoToPractice,
  onGoToPlay,
  onAskAiTutor,
}: Props) {
  const shortTitle = topic.title.replace(/^\d+\s*/, '');
  const slides = [
    {
      chapter: '01 · Concept Overview',
      title: `What is ${shortTitle}?`,
      body: topic.summary,
      callout: `${topic.subject.toUpperCase()} → ${topic.category}`,
      durationSec: 12,
    },
    {
      chapter: '02 · Core Formula & Definition',
      title: topic.formula,
      body: topic.keyConcept,
      callout: 'Important Definition',
      durationSec: 14,
    },
    {
      chapter: '03 · Watch Out for This Trap',
      title: 'Common Exam Misconception',
      body: topic.misconception,
      callout: 'Misconception Alert',
      durationSec: 12,
    },
    {
      chapter: '04 · Real-World Application',
      title: `${shortTitle} in Action`,
      body: topic.realWorldApp,
      callout: 'Practical Example',
      durationSec: 12,
    },
  ];

  const [slideIdx, setSlideIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [narrationOn, setNarrationOn] = useState(false);

  useEffect(() => {
    setSlideIdx(0);
    setPlaying(false);
    setProgress(0);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [topic.id]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          if (slideIdx < slides.length - 1) {
            setSlideIdx((s) => s + 1);
            return 0;
          }
          setPlaying(false);
          onMarkVideoWatched();
          return 100;
        }
        return prev + 4;
      });
    }, 260);
    return () => window.clearInterval(timer);
  }, [playing, slideIdx, slides.length, onMarkVideoWatched]);

  useEffect(() => {
    if (!narrationOn || !playing || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const s = slides[slideIdx];
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(`${s.title}. ${s.body}`);
    utter.rate = 0.98;
    window.speechSynthesis.speak(utter);
    return () => window.speechSynthesis.cancel();
  }, [slideIdx, narrationOn, playing]);

  const activeSlide = slides[slideIdx];
  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${topic.subject} ${shortTitle} explanation`,
  )}`;

  const togglePlay = () => {
    if (progress >= 100 && slideIdx === slides.length - 1) {
      setSlideIdx(0);
      setProgress(0);
    }
    setPlaying((p) => !p);
  };

  return (
    <div className="space-y-5">
      {/* Interactive Chaptered Video Lesson Player */}
      <div
        className="rounded-2xl overflow-hidden border"
        style={{ background: 'linear-gradient(145deg, rgba(11,22,52,0.96), rgba(8,14,34,0.98))', borderColor: 'var(--border-subtle)' }}
      >
        <div className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/50">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-sky-300">Interactive Video Lesson</span>
            <span className="text-slate-400">· {activeSlide.chapter}</span>
          </div>
          <div className="flex items-center gap-2">
            {videoWatched && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" /> Watched
              </span>
            )}
            <a
              href={youtubeSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-medium text-sky-300 hover:underline inline-flex items-center gap-1"
            >
              YouTube Lessons <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <div className="p-6 sm:p-8 min-h-[210px] flex flex-col justify-between gap-5 text-slate-100">
          <div className="space-y-2.5 max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">{activeSlide.callout}</p>
            <h3 className="font-display text-2xl sm:text-3xl font-bold leading-tight">{activeSlide.title}</h3>
            <p className="text-sm leading-relaxed text-slate-200">{activeSlide.body}</p>
          </div>

          <div className="space-y-3">
            {/* Progress Timeline */}
            <div className="flex items-center gap-1.5">
              {slides.map((s, i) => (
                <button
                  key={s.chapter}
                  type="button"
                  onClick={() => {
                    setSlideIdx(i);
                    setProgress(0);
                  }}
                  aria-label={`Jump to ${s.chapter}`}
                  className="h-1.5 flex-1 rounded-full overflow-hidden bg-slate-700/70"
                >
                  <div
                    className="h-full transition-all duration-200"
                    style={{
                      backgroundColor: '#38bdf8',
                      width: i < slideIdx ? '100%' : i === slideIdx ? `${progress}%` : '0%',
                    }}
                  />
                </button>
              ))}
            </div>

            {/* Playback Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"
                  style={{ backgroundColor: '#38bdf8', color: '#061024' }}
                >
                  {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {playing ? 'Pause Lesson' : slideIdx === slides.length - 1 && progress >= 100 ? 'Replay Lesson' : 'Play Lesson'}
                </button>
                <button
                  type="button"
                  disabled={slideIdx === 0}
                  onClick={() => {
                    setSlideIdx((s) => Math.max(0, s - 1));
                    setProgress(0);
                  }}
                  className="p-2 rounded-xl border border-slate-700 text-slate-200 disabled:opacity-40"
                  aria-label="Previous slide"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={slideIdx === slides.length - 1}
                  onClick={() => {
                    setSlideIdx((s) => Math.min(slides.length - 1, s + 1));
                    setProgress(0);
                  }}
                  className="p-2 rounded-xl border border-slate-700 text-slate-200 disabled:opacity-40"
                  aria-label="Next slide"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNarrationOn((n) => {
                      if (n && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                        window.speechSynthesis.cancel();
                      }
                      return !n;
                    });
                  }}
                  className="px-3 py-2 rounded-xl border border-slate-700 text-[11px] font-medium text-slate-200 flex items-center gap-1"
                >
                  {narrationOn ? <Volume2 className="w-3.5 h-3.5 text-sky-300" /> : <VolumeX className="w-3.5 h-3.5" />}
                  {narrationOn ? 'Audio On' : 'Read Aloud'}
                </button>
              </div>
              {!videoWatched && (
                <button
                  type="button"
                  onClick={onMarkVideoWatched}
                  className="px-3.5 py-2 rounded-xl border border-emerald-400/50 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/10"
                >
                  Mark Lesson Watched (+25 XP)
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Live Interactive Visual Model */}
      <TopicVisualizer topic={topic} />

      {/* Structured Concept Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="surface-alt p-4 space-y-1.5">
          <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
            <Compass className="w-3.5 h-3.5" /> Core Formula & Learning Objective
          </p>
          <p className="font-mono-num text-base font-bold">{topic.formula}</p>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Understand how each variable changes outcomes in {topic.category}.
          </p>
        </div>
        <div className="surface-alt p-4 space-y-1.5">
          <p className="text-xs font-semibold" style={{ color: 'var(--status-ok)' }}>Important Definition</p>
          <p className="text-xs leading-relaxed">{topic.keyConcept}</p>
        </div>
        <div className="surface-alt p-4 space-y-1.5">
          <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--status-warn)' }}>
            <AlertTriangle className="w-3.5 h-3.5" /> Common Misconception
          </p>
          <p className="text-xs leading-relaxed">{topic.misconception}</p>
        </div>
        <div className="surface-alt p-4 space-y-1.5">
          <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
            <Sparkles className="w-3.5 h-3.5" /> Real-World Example
          </p>
          <p className="text-xs leading-relaxed">{topic.realWorldApp}</p>
        </div>
      </div>

      {/* Worked Example Walkthrough */}
      {topic.questions[0] && (
        <div className="surface-alt p-4 space-y-1.5">
          <p className="text-xs font-semibold">Step-by-Step Worked Example</p>
          <p className="text-xs font-medium">{topic.questions[0].prompt}</p>
          <p className="text-xs font-semibold" style={{ color: 'var(--status-ok)' }}>
            Solution: {topic.questions[0].options[topic.questions[0].correctIndex]}
          </p>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {topic.questions[0].explanation}
          </p>
        </div>
      )}

      {/* Next Step Navigation Bar */}
      <div className="surface-alt p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border" style={{ borderColor: topicCompleted ? 'var(--status-ok)' : 'var(--border-subtle)' }}>
        <div className="space-y-0.5">
          <p className="text-xs font-semibold">Ready to lock in what you learned?</p>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Move smoothly to Practice quizzes or launch the tailored topic game.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onAskAiTutor && (
            <button type="button" onClick={onAskAiTutor} className="btn-secondary px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5">
              <Bot className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} /> Ask AI Tutor
            </button>
          )}
          {!topicCompleted && (
            <button type="button" onClick={onMarkTopicCompleted} className="btn-secondary px-3.5 py-2 rounded-xl text-xs">
              Complete Reading (+50 XP)
            </button>
          )}
          <button type="button" onClick={onGoToPractice} className="btn-secondary px-3.5 py-2 rounded-xl text-xs">
            2. Practice Quiz →
          </button>
          <button type="button" onClick={onGoToPlay} className="btn-primary px-4 py-2 rounded-xl text-xs">
            3. Play Topic Game →
          </button>
        </div>
      </div>
    </div>
  );
}

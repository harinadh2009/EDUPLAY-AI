import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  FileText,
  Globe,
  HelpCircle,
  History,
  Lightbulb,
  ListChecks,
  Mic,
  MicOff,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ALL_TOPICS } from '../data/syllabus';
import { computeTopicMasteries } from '../engine/learningEngine';
import {
  MentorConversation,
  MentorMessage,
  TutorActionId,
} from '../types/eduplay';
import { MarkdownMessage } from '../components/mentor/MarkdownMessage';
import {
  GeneratedQuizItem,
  InteractiveQuizCard,
} from '../components/mentor/InteractiveQuizCard';

type TopicItem = (typeof ALL_TOPICS)[number];

const MENTOR_AVATAR = '/src/assets/images/avatar_space_mentor_1797965559923.jpg';

const GRADE_OPTIONS = [
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11 · MPC',
  'Class 12 · MPC',
  'College / Engineering',
];

const LANGUAGE_OPTIONS = ['English', 'Telugu', 'Hindi', 'Tamil', 'Spanish', 'French'];

const SUBJECT_OPTIONS: Array<{ value: string; label: string; syllabus: boolean }> = [
  { value: 'all', label: 'All Subjects', syllabus: true },
  { value: 'physics', label: 'Physics', syllabus: true },
  { value: 'chemistry', label: 'Chemistry', syllabus: true },
  { value: 'mathematics', label: 'Mathematics', syllabus: true },
];

const DIFFICULTY_OPTIONS: Array<{ value: 'beginner' | 'intermediate' | 'advanced'; label: string }> = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

const FOLLOW_UP_CHIPS = [
  'Explain this simply',
  'Show key formula and steps',
  'Give me a hint',
  'Show real-life applications',
];

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function makeWelcomeMessage(): MentorMessage {
  return {
    id: makeId('welcome'),
    role: 'assistant',
    mode: 'demo-engine',
    content:
      'Welcome to **Space Mentor**! Everything here runs directly from EduPlay AI’s built-in 107-topic syllabus. Pick any topic above, ask a question, or tap one of the quick study actions.',
    timestamp: new Date().toISOString(),
  };
}

function findMatchingTopic(query: string, fallback: TopicItem | null): TopicItem | null {
  const q = query.toLowerCase();
  const byTitle = ALL_TOPICS.find((t) => q.includes(t.title.toLowerCase().replace(/^\d+\s*/, '')));
  if (byTitle) return byTitle;
  const words = q.split(/\W+/).filter((w) => w.length >= 5);
  if (words.length > 0) {
    const scored = ALL_TOPICS.map((t) => {
      const hay = `${t.title} ${t.category} ${t.keyConcept} ${t.realWorldApp}`.toLowerCase();
      const score = words.reduce((acc, w) => acc + (hay.includes(w) ? 1 : 0), 0);
      return { t, score };
    }).sort((a, b) => b.score - a.score);
    if (scored[0]?.score > 0) return scored[0].t;
  }
  return fallback;
}

function buildLocalReply(params: {
  query: string;
  action: Exclude<TutorActionId, 'quiz'>;
  topic: TopicItem | null;
  grade: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  hintStage: 'clue' | 'concept' | 'guided' | 'full';
  progressSummary: string;
}): string {
  const t = findMatchingTopic(params.query, params.topic) ?? ALL_TOPICS[0];
  const cleanTitle = t.title.replace(/^\d+\s*/, '');
  const q0 = t.questions[0];

  if (params.action === 'beginner') {
    return [
      `### ${cleanTitle} — Explained Simply`,
      `Think of **${cleanTitle}** (${params.grade} · ${t.category}) like this:`,
      `> ${t.keyConcept}`,
      `- **Core formula / rule:** \`${t.formula}\``,
      `- **Where you see it in real life:** ${t.realWorldApp}`,
      `Start by identifying the given quantities, match them with \`${t.formula}\`, and check your units at the end.`,
    ].join('\n\n');
  }

  if (params.action === 'step-by-step') {
    const steps = q0
      ? [
          `1. **Read the problem:** ${q0.prompt}`,
          `2. **Recall the principle:** \`${t.formula}\` — ${t.keyConcept}`,
          `3. **Apply the hint:** ${q0.hints[0] ?? 'Identify known and unknown values.'}`,
          `4. **Result:** **${q0.options[q0.correctIndex]}**`,
          `5. **Why it works:** ${q0.explanation}`,
        ]
      : [
          `1. **Identify knowns and unknowns** related to ${cleanTitle}.`,
          `2. **Select the core formula:** \`${t.formula}\``,
          `3. **Substitute carefully** with consistent SI units.`,
          `4. **Sanity check:** Does the magnitude match real-world behavior like ${t.realWorldApp}?`,
        ];
    return [`### Step-by-Step Walkthrough · ${cleanTitle}`, ...steps].join('\n\n');
  }

  if (params.action === 'hint') {
    const stageMap: Record<typeof params.hintStage, string> = {
      clue: q0?.hints[0] ?? `Focus on what stays constant in **${cleanTitle}**.`,
      concept: `Core principle for **${cleanTitle}**: ${t.keyConcept} Key relation: \`${t.formula}\`.`,
      guided: q0
        ? `Setup hint: For *"${q0.prompt}"*, apply \`${t.formula}\` and use: ${q0.hints[1] ?? q0.hints[0] ?? 'eliminate impossible units.'}`
        : `Write down the knowns, connect them via \`${t.formula}\`, and simplify before substituting numbers.`,
      full: q0
        ? `Full explanation for *"${q0.prompt}"*: Correct answer is **${q0.options[q0.correctIndex]}**. ${q0.explanation}`
        : `Core summary: ${t.keyConcept} Formula: \`${t.formula}\`. Example application: ${t.realWorldApp}.`,
    };
    return `### Stage ${['clue', 'concept', 'guided', 'full'].indexOf(params.hintStage) + 1} Hint (${params.hintStage})\n\n${stageMap[params.hintStage]}`;
  }

  if (params.action === 'real-life') {
    return [
      `### Real-World Applications · ${cleanTitle}`,
      `- **Primary application:** ${t.realWorldApp}`,
      `- **Underlying rule:** \`${t.formula}\``,
      `- **Concept link:** ${t.keyConcept}`,
      `Notice how the same ${t.subject} principle scales from textbook problems right into everyday engineering and observation.`,
    ].join('\n\n');
  }

  if (params.action === 'summarize') {
    return [
      `### Quick Revision Notes · ${cleanTitle}`,
      `- **Chapter:** ${t.category} (${t.subject})`,
      `- **Key Concept:** ${t.keyConcept}`,
      `- **Essential Formula:** \`${t.formula}\``,
      `- **Real-Life Link:** ${t.realWorldApp}`,
      q0 ? `- **Quick Check:** ${q0.prompt}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  if (params.action === 'practice') {
    const picked = t.questions.slice(0, 3);
    if (picked.length === 0) {
      return `Try explaining **${cleanTitle}** in your own words using \`${t.formula}\` and give one real-world example like *${t.realWorldApp}*.`;
    }
    const items = picked.map(
      (q, i) => `**${i + 1}.** ${q.prompt}\n` + q.options.map((o, oi) => `   - ${String.fromCharCode(65 + oi)}. ${o}`).join('\n'),
    );
    const key = picked.map((q, i) => `**${i + 1}.** ${String.fromCharCode(65 + q.correctIndex)} (${q.options[q.correctIndex]}) — ${q.explanation}`).join('\n');
    return [`### Practice Questions · ${cleanTitle} (${params.difficulty})`, ...items, `**Answer Key**\n\n${key}`].join('\n\n');
  }

  if (params.action === 'explain-mistake') {
    return [
      `### Mistake Review · ${cleanTitle}`,
      `Double-check the core rule first: **${t.keyConcept}**`,
      `- **Formula to keep handy:** \`${t.formula}\``,
      q0 ? `- **Remember:** ${q0.explanation}` : '',
      `- **Tip:** Write down units before plugging values in—most slips come from unit mismatches or sign errors.`,
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  if (params.action === 'next-step') {
    return [
      `### Recommended Next Step`,
      params.progressSummary,
      `- **Suggested Focus:** Review **${cleanTitle}** (\`${t.formula}\`), watch its topic video in **Subjects & Topics**, then run a **3-level Topic Game** to lock in mastery.`,
    ].join('\n\n');
  }

  // Default contextual response
  return [
    `### ${cleanTitle} (${t.subject} · ${t.category})`,
    t.keyConcept,
    `- **Core Formula / Rule:** \`${t.formula}\``,
    `- **Real-World Application:** ${t.realWorldApp}`,
    q0
      ? `**Sample check:** ${q0.prompt}\n\nTry answering or tap **Give Me a Hint** / **Step-by-Step Solver** / **Interactive Quiz** above.`
      : `Tap **Explain Simply**, **Practice Questions**, or **Interactive Quiz** above to explore further.`,
  ].join('\n\n');
}

export function SpaceMentorPage() {
  const {
    state,
    currentUser,
    selectedTopicId,
    tutorLaunchContext,
    clearTutorLaunchContext,
    saveMentorConversation,
    deleteMentorConversation,
    clearUserMentorConversations,
    showToast,
  } = useApp();

  const userId = currentUser?.id ?? 'student-c';
  const userConversations = useMemo(
    () => (state.mentorConversations ?? []).filter((c) => c.userId === userId),
    [state.mentorConversations, userId],
  );

  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [topicId, setTopicId] = useState<string>(selectedTopicId || 'math-quadratic');
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [grade, setGrade] = useState<string>(() => {
    const raw = (currentUser?.grade || 'Class 11 · MPC').replace(/^Grade\s+/i, 'Class ');
    return GRADE_OPTIONS.includes(raw) ? raw : 'Class 11 · MPC';
  });
  const [language, setLanguage] = useState<string>(state.preferences.language === 'te' ? 'Telugu' : 'English');
  const [hintStage, setHintStage] = useState<'clue' | 'concept' | 'guided' | 'full'>('clue');

  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [historySearch, setHistorySearch] = useState('');
  const [editingConvId, setEditingConvId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [activeConvId, setActiveConvId] = useState<string>(() => makeId('conv'));
  const [messages, setMessages] = useState<MentorMessage[]>(() => [makeWelcomeMessage()]);

  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState<{
    topicTitle: string;
    questions: GeneratedQuizItem[];
  } | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const handledNonceRef = useRef<number>(0);

  const selectedTopic = useMemo(
    () => ALL_TOPICS.find((t) => t.id === topicId) ?? ALL_TOPICS[0],
    [topicId],
  );

  const filteredTopics = useMemo(() => {
    if (subjectFilter === 'all') return ALL_TOPICS;
    return ALL_TOPICS.filter((t) => t.subject === subjectFilter);
  }, [subjectFilter]);

  const filteredConversations = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return userConversations;
    return userConversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        (c.subject ?? '').toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q)),
    );
  }, [userConversations, historySearch]);

  const progressSummary = useMemo(() => {
    const masteries = computeTopicMasteries(state.events, userId);
    const qualified = masteries.filter((m) => m.attempts >= 2);
    const completedCount = state.completedTopics?.[userId]?.length ?? 0;
    if (qualified.length === 0) {
      return `Completed ${completedCount} topic(s). Complete a few topic quizzes to unlock tailored weak-area suggestions.`;
    }
    const weakest = [...qualified].sort((a, b) => a.accuracy - b.accuracy).slice(0, 3).filter((w) => w.accuracy < 75);
    const strongest = [...qualified].sort((a, b) => b.accuracy - a.accuracy).slice(0, 2).filter((s) => s.accuracy >= 75);
    return [
      `Completed ${completedCount} topic(s).`,
      strongest.length ? `Strong areas: ${strongest.map((s) => `${s.topicTitle} (${s.accuracy}%)`).join(', ')}.` : '',
      weakest.length ? `Needs practice: ${weakest.map((w) => `${w.topicTitle} (${w.accuracy}%)`).join(', ')}.` : 'All practiced topics with 2+ attempts are at or above 75%.',
    ]
      .filter(Boolean)
      .join(' ');
  }, [state.events, state.completedTopics, userId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  const persistConversation = useCallback(
    (convId: string, nextMessages: MentorMessage[]) => {
      const firstUser = nextMessages.find((m) => m.role === 'user');
      if (!firstUser) return;
      const titleSource = firstUser.content.replace(/\s+/g, ' ').trim() || selectedTopic.title;
      const title = titleSource.length > 48 ? `${titleSource.slice(0, 48)}…` : titleSource;
      const existing = userConversations.find((c) => c.id === convId);
      const record: MentorConversation = {
        id: convId,
        userId,
        title: existing?.title ?? title,
        subject: subjectFilter !== 'all' ? subjectFilter : selectedTopic.subject,
        chapter: selectedTopic.category,
        topicId: selectedTopic.id,
        grade,
        difficulty,
        language,
        messages: nextMessages.slice(-40),
        createdAt: existing?.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      saveMentorConversation(record);
    },
    [userConversations, userId, subjectFilter, selectedTopic, grade, difficulty, language, saveMentorConversation],
  );

  const handleGenerateQuiz = useCallback(() => {
    const questions: GeneratedQuizItem[] = selectedTopic.questions.slice(0, 4).map((q, idx) => ({
      id: `${selectedTopic.id}-q-${idx}-${Date.now()}`,
      prompt: q.prompt,
      options: q.options.slice(0, 4),
      correctIndex: Math.max(0, Math.min(3, q.correctIndex)),
      explanation: q.explanation,
    }));
    if (questions.length === 0) {
      showToast('No built-in quiz questions found for this topic yet.', 'info');
      return;
    }
    setActiveQuiz({ topicTitle: selectedTopic.title, questions });
  }, [selectedTopic, showToast]);

  const sendMessage = useCallback(
    (opts?: { textOverride?: string; action?: Exclude<TutorActionId, 'quiz'>; isRetry?: boolean }) => {
      const rawText = (opts?.textOverride ?? input).trim();
      if (!rawText) return;
      const action = opts?.action ?? 'chat';
      if (!opts?.isRetry) setInput('');

      const userMsg: MentorMessage = {
        id: makeId('usr'),
        role: 'user',
        content: rawText,
        timestamp: new Date().toISOString(),
      };

      const replyContent = buildLocalReply({
        query: rawText,
        action,
        topic: selectedTopic,
        grade,
        difficulty,
        hintStage,
        progressSummary,
      });

      const assistantMsg: MentorMessage = {
        id: makeId('ast'),
        role: 'assistant',
        mode: 'demo-engine',
        content: replyContent,
        timestamp: new Date().toISOString(),
      };

      const base = opts?.isRetry ? messages : [...messages, userMsg];
      const nextMessages = [...base, assistantMsg];
      setMessages(nextMessages);
      persistConversation(activeConvId, nextMessages);
    },
    [input, selectedTopic, grade, difficulty, hintStage, progressSummary, messages, activeConvId, persistConversation],
  );

  useEffect(() => {
    if (!tutorLaunchContext || tutorLaunchContext.nonce === handledNonceRef.current) return;
    handledNonceRef.current = tutorLaunchContext.nonce;
    if (tutorLaunchContext.topicId) {
      setTopicId(tutorLaunchContext.topicId);
      const t = ALL_TOPICS.find((x) => x.id === tutorLaunchContext.topicId);
      if (t) setSubjectFilter(t.subject);
    }
    if (tutorLaunchContext.grade) setGrade(tutorLaunchContext.grade);
    const action = tutorLaunchContext.action;
    const prefill = tutorLaunchContext.prefill;
    clearTutorLaunchContext();
    if (action === 'quiz') {
      handleGenerateQuiz();
    } else if (prefill) {
      setInput(prefill);
    }
  }, [tutorLaunchContext, clearTutorLaunchContext, handleGenerateQuiz]);

  const startNewConversation = () => {
    setActiveConvId(makeId('conv'));
    setActiveQuiz(null);
    setMessages([makeWelcomeMessage()]);
  };

  const openConversation = (conv: MentorConversation) => {
    setActiveConvId(conv.id);
    if (conv.subject) {
      const normalized = conv.subject.trim().toLowerCase();
      setSubjectFilter(SUBJECT_OPTIONS.some((s) => s.value === normalized) ? normalized : 'all');
    } else {
      setSubjectFilter('all');
    }
    if (conv.topicId) setTopicId(conv.topicId);
    if (conv.difficulty) setDifficulty(conv.difficulty);
    if (conv.grade) setGrade(conv.grade);
    if (conv.language) setLanguage(conv.language);
    setMessages(conv.messages);
    setActiveQuiz(null);
  };

  const handleDeleteConversation = (id: string) => {
    deleteMentorConversation(id);
    if (editingConvId === id) {
      setEditingConvId(null);
      setEditingTitle('');
    }
    if (id === activeConvId) startNewConversation();
  };

  const handleRenameCommit = (conv: MentorConversation) => {
    const trimmed = editingTitle.trim();
    setEditingConvId(null);
    setEditingTitle('');
    if (!trimmed || trimmed === conv.title) return;
    saveMentorConversation({
      ...conv,
      title: trimmed.slice(0, 80),
      updatedAt: new Date().toISOString(),
    });
    showToast('Conversation renamed.', 'success');
  };

  const handleSmartTool = (action: TutorActionId) => {
    if (action === 'quiz') {
      handleGenerateQuiz();
      return;
    }
    const label = selectedTopic.title;
    const prompts: Record<Exclude<TutorActionId, 'quiz' | 'chat'>, string> = {
      beginner: `Explain "${label}" simply.`,
      'step-by-step': `Show a step-by-step worked example for "${label}".`,
      hint: `Give me a ${hintStage} hint for "${label}".`,
      practice: `Give me practice questions for "${label}".`,
      'real-life': `Show real-life applications of "${label}".`,
      summarize: `Summarize "${label}" for quick revision.`,
      'explain-mistake': `Review common mistakes in "${label}".`,
      'next-step': `What should I study next based on my progress?`,
    };
    sendMessage({ textOverride: prompts[action as Exclude<TutorActionId, 'quiz' | 'chat'>], action: action as Exclude<TutorActionId, 'quiz'> });
  };

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      showToast('Copy unavailable in this browser.', 'warn');
    }
  };

  const handleNotesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 200_000) {
      showToast('Please upload a text note smaller than 200 KB.', 'warn');
      return;
    }
    const text = (await file.text()).trim().slice(0, 1200);
    if (!text) return;
    const keyLines = text
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 5)
      .map((l) => `- ${l}`);
    const userMsg: MentorMessage = {
      id: makeId('usr'),
      role: 'user',
      content: `Summarize uploaded note: ${file.name}`,
      timestamp: new Date().toISOString(),
    };
    const replyMsg: MentorMessage = {
      id: makeId('ast'),
      role: 'assistant',
      mode: 'demo-engine',
      content: `### Quick Summary · ${file.name}\n\n${keyLines.join('\n')}\n\nPair these notes with **${selectedTopic.title}** (\`${selectedTopic.formula}\`) and try the **Interactive Quiz** above.`,
      timestamp: new Date().toISOString(),
    };
    const next = [...messages, userMsg, replyMsg];
    setMessages(next);
    persistConversation(activeConvId, next);
  };

  const toggleVoiceInput = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };
    const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Rec) {
      showToast('Voice dictation is not supported in this browser.', 'info');
      return;
    }
    const recognition = new Rec();
    recognition.lang = language === 'Telugu' ? 'te-IN' : language === 'Hindi' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = false;
    setListening(true);
    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript ?? '';
      if (spoken) setInput((prev) => `${prev} ${spoken}`.trim());
    };
    recognition.onerror = () => {
      setListening(false);
      showToast('Could not capture voice input. Try typing instead.', 'warn');
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showToast('Speech playback is unavailable in this browser.', 'info');
      return;
    }
    window.speechSynthesis.cancel();
    const clean = text.replace(/[#*`_$]/g, '');
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = language === 'Telugu' ? 'te-IN' : language === 'Hindi' ? 'hi-IN' : 'en-IN';
    window.speechSynthesis.speak(utter);
  };

  return (
    <div className="flex flex-col lg:flex-row gap-4 max-w-7xl mx-auto">
      {/* Conversation History Sidebar */}
      {sidebarOpen && (
        <aside className="lg:w-64 shrink-0 surface-card p-3.5 flex flex-col gap-3 max-h-[84vh]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              Study History
            </span>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="p-1 rounded-lg opacity-70 hover:opacity-100"
              aria-label="Hide study history"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={startNewConversation}
            className="btn-primary w-full px-3 py-2 rounded-xl text-xs flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> New Study Session
          </button>

          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none" />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search sessions…"
              aria-label="Search conversation history"
              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border text-xs"
              style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-1 pr-0.5 min-h-[120px]">
            {filteredConversations.length === 0 ? (
              <p className="text-[11px] text-center py-6 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {historySearch.trim()
                  ? 'No sessions match your search.'
                  : 'Your saved study sessions will appear here automatically.'}
              </p>
            ) : (
              filteredConversations.map((conv) => {
                const active = conv.id === activeConvId;
                const isEditing = editingConvId === conv.id;
                return (
                  <div
                    key={conv.id}
                    className="group flex items-center gap-1 px-2.5 py-2 rounded-xl border transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                      borderColor: active ? 'var(--accent)' : 'transparent',
                    }}
                  >
                    {isEditing ? (
                      <div className="flex items-center gap-1 flex-1 min-w-0">
                        <input
                          type="text"
                          value={editingTitle}
                          autoFocus
                          maxLength={80}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleRenameCommit(conv);
                            if (e.key === 'Escape') {
                              setEditingConvId(null);
                              setEditingTitle('');
                            }
                          }}
                          aria-label="Rename conversation title"
                          className="flex-1 min-w-0 px-2 py-1 rounded border text-xs"
                          style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--accent)', color: 'var(--text-primary)' }}
                        />
                        <button type="button" onClick={() => handleRenameCommit(conv)} className="p-1 rounded" aria-label="Save conversation title">
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingConvId(null);
                            setEditingTitle('');
                          }}
                          className="p-1 rounded opacity-60 hover:opacity-100"
                          aria-label="Cancel rename"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <button type="button" onClick={() => openConversation(conv)} className="flex-1 min-w-0 text-left">
                          <p className="text-xs font-medium truncate">{conv.title}</p>
                          <p className="text-[10px] truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                            {conv.messages.length} msgs
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingConvId(conv.id);
                            setEditingTitle(conv.title);
                          }}
                          className="p-1 rounded opacity-45 hover:opacity-100"
                          aria-label={`Rename conversation ${conv.title}`}
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteConversation(conv.id)}
                          className="p-1 rounded opacity-45 hover:opacity-100"
                          aria-label={`Delete conversation ${conv.title}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {userConversations.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearUserMentorConversations();
                startNewConversation();
              }}
              className="btn-secondary w-full px-3 py-1.5 rounded-lg text-[11px] flex items-center justify-center gap-1"
            >
              <Trash2 className="w-3 h-3" /> Clear All History
            </button>
          )}
        </aside>
      )}

      {/* Main Built-In Study Mentor Workspace */}
      <div className="flex-1 min-w-0 space-y-4">
        <div className="surface-card p-4 space-y-4">
          <div className="flex items-center gap-3">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="btn-secondary p-2 rounded-xl"
                aria-label="Show study history"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}
            <img
              src={MENTOR_AVATAR}
              alt="EduPlay Space Mentor emblem"
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-xl object-cover border shrink-0"
              style={{ borderColor: 'var(--border-subtle)' }}
            />
            <div>
              <p className="text-[11px] font-semibold" style={{ color: 'var(--accent)' }}>
                Built-In Syllabus Study Guide · Offline Ready
              </p>
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                Space Mentor
              </h1>
            </div>
          </div>

          {/* Academic Context Controls */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
            <select
              aria-label="Grade or class level"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="flex-1 sm:flex-none min-w-[130px] px-2.5 py-1.5 rounded-lg border text-xs"
              style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              {GRADE_OPTIONS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>

            <select
              aria-label="Subject filter"
              value={subjectFilter}
              onChange={(e) => {
                const nextSub = e.target.value;
                setSubjectFilter(nextSub);
                const firstMatch = nextSub === 'all' ? ALL_TOPICS[0] : ALL_TOPICS.find((t) => t.subject === nextSub);
                if (firstMatch) setTopicId(firstMatch.id);
              }}
              className="flex-1 sm:flex-none min-w-[130px] px-2.5 py-1.5 rounded-lg border text-xs"
              style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              {SUBJECT_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>

            <select
              aria-label="Active topic"
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
              className="flex-1 sm:flex-none min-w-[150px] px-2.5 py-1.5 rounded-lg border text-xs sm:max-w-[230px]"
              style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              {filteredTopics.map((t) => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>

            <select
              aria-label="Difficulty level"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
              className="flex-1 sm:flex-none min-w-[120px] px-2.5 py-1.5 rounded-lg border text-xs"
              style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              {DIFFICULTY_OPTIONS.map((d) => (
                <option key={d.value} value={d.value}>{d.label}</option>
              ))}
            </select>

            <select
              aria-label="Response language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="flex-1 sm:flex-none min-w-[110px] px-2.5 py-1.5 rounded-lg border text-xs"
              style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              {LANGUAGE_OPTIONS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>

            <div className="flex items-center gap-0.5 p-0.5 rounded-lg" style={{ backgroundColor: 'var(--bg-surface-alt)' }}>
              {(['clue', 'concept', 'guided', 'full'] as const).map((s, idx) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setHintStage(s)}
                  className="px-2 py-1 rounded text-[11px] font-medium capitalize"
                  style={{
                    backgroundColor: hintStage === s ? 'var(--accent)' : 'transparent',
                    color: hintStage === s ? 'var(--accent-contrast)' : 'var(--text-secondary)',
                  }}
                >
                  {idx + 1}. {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Smart Study Action Bar */}
        <div className="flex flex-wrap gap-2">
          {[
            { action: 'beginner' as const, label: 'Explain Simply', icon: Lightbulb },
            { action: 'step-by-step' as const, label: 'Step-by-Step Solver', icon: ListChecks },
            { action: 'hint' as const, label: 'Give Me a Hint', icon: HelpCircle },
            { action: 'practice' as const, label: 'Practice Questions', icon: BookOpen },
            { action: 'quiz' as const, label: 'Interactive Quiz', icon: Sparkles },
            { action: 'real-life' as const, label: 'Real-Life Examples', icon: Globe },
            { action: 'summarize' as const, label: 'Summarize Topic', icon: FileText },
            { action: 'next-step' as const, label: 'What Next?', icon: RefreshCw },
          ].map(({ action, label, icon: Icon }) => (
            <button
              key={action}
              type="button"
              onClick={() => handleSmartTool(action)}
              className="btn-secondary px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5"
            >
              <Icon className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {activeQuiz && (
          <InteractiveQuizCard
            topicTitle={activeQuiz.topicTitle}
            questions={activeQuiz.questions}
            onClose={() => setActiveQuiz(null)}
            onAskExplanation={(prompt) => {
              setActiveQuiz(null);
              sendMessage({ textOverride: prompt, action: 'explain-mistake' });
            }}
          />
        )}

        {/* Chat Thread */}
        <div className="surface-card p-4 sm:p-5 space-y-4 min-h-[340px] max-h-[54vh] overflow-y-auto">
          {messages.map((m, idx) => {
            const isUser = m.role === 'user';
            return (
              <div key={m.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                <div
                  className="max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3 border"
                  style={{
                    backgroundColor: isUser ? 'var(--accent)' : 'var(--bg-surface-alt)',
                    color: isUser ? 'var(--accent-contrast)' : 'var(--text-primary)',
                    borderColor: isUser ? 'var(--accent)' : 'var(--border-subtle)',
                  }}
                >
                  {isUser ? (
                    <p className="text-sm whitespace-pre-line leading-relaxed">{m.content}</p>
                  ) : (
                    <MarkdownMessage content={m.content} />
                  )}

                  {!isUser && m.content && (
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 pt-2 border-t border-slate-600/25 text-[10px]">
                      <span className="opacity-75">Built-In Syllabus Mentor</span>
                      <div className="flex items-center gap-3 opacity-80">
                        <button type="button" onClick={() => handleCopyMessage(m.id, m.content)} className="hover:opacity-100 flex items-center gap-1">
                          {copiedId === m.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          {copiedId === m.id ? 'Copied' : 'Copy'}
                        </button>
                        <button type="button" onClick={() => speakText(m.content)} className="hover:opacity-100 flex items-center gap-1">
                          <Volume2 className="w-3 h-3" /> Listen
                        </button>
                        {!m.id.startsWith('welcome-') && (
                          <button
                            type="button"
                            onClick={() => {
                              const prevUser = [...messages.slice(0, idx)].reverse().find((x) => x.role === 'user');
                              if (prevUser) sendMessage({ textOverride: prevUser.content, isRetry: true });
                            }}
                            className="hover:opacity-100 flex items-center gap-1"
                          >
                            <RefreshCw className="w-3 h-3" /> Regenerate
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <span className="text-[10px] mt-1 px-1" style={{ color: 'var(--text-muted)' }}>
                  {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Quick follow-ups */}
        <div className="flex flex-wrap gap-1.5">
          {FOLLOW_UP_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => sendMessage({ textOverride: chip })}
              className="px-3 py-1 rounded-lg border text-[11px] hover:opacity-90 transition-opacity"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Composer */}
        <div className="surface-card p-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex flex-col sm:flex-row sm:items-end gap-2"
          >
            <input ref={fileRef} type="file" accept=".txt,.md,.csv" onChange={handleNotesUpload} className="hidden" />

            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder={`Ask about ${selectedTopic.title} or any Physics, Chemistry, or Math topic…`}
              aria-label="Message Space Mentor"
              className="order-1 sm:order-2 flex-1 w-full px-3.5 py-2.5 rounded-xl border text-sm resize-none min-h-[46px] sm:min-h-[42px] sm:max-h-36"
              style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            />

            <div className="order-2 sm:order-1 flex items-center justify-between sm:justify-start gap-1.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  aria-label="Upload study notes"
                  title="Upload .txt, .md, or .csv study notes"
                  className="btn-secondary p-2.5 rounded-xl"
                >
                  <FileText className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  aria-label="Voice input"
                  title="Speak your question"
                  className="btn-secondary p-2.5 rounded-xl"
                  style={{
                    borderColor: listening ? 'var(--status-alert)' : 'var(--border-subtle)',
                    color: listening ? 'var(--status-alert)' : 'var(--text-primary)',
                  }}
                >
                  {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
              </div>
              <div className="sm:hidden">
                <button type="submit" disabled={!input.trim()} className="btn-primary px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 disabled:opacity-45">
                  <Send className="w-3.5 h-3.5" /> Send
                </button>
              </div>
            </div>

            <div className="hidden sm:block order-3 shrink-0">
              <button type="submit" disabled={!input.trim()} className="btn-primary px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 disabled:opacity-45">
                <Send className="w-3.5 h-3.5" /> Send
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

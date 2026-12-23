import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { GAMES } from '../data/games';
import { createInitialDemoState } from '../data/seedData';
import {
  calculateLevelFromXp,
  createRescueMissionForTopic,
  detectRescueTrigger,
} from '../engine/learningEngine';
import { evaluateLevelUnlock } from '../engine/topicGameEngine';
import {
  AppState,
  CustomMission,
  GameId,
  GameSession,
  GameplayEvent,
  MentorConversation,
  MentorMessage,
  PlatformSettings,
  RescueMission,
  RouteId,
  SubjectId,
  TopicGameMode,
  TopicGameProgressRecord,
  TutorLaunchContext,
  UserAccount,
  UserPreferences,
  UserRole,
} from '../types/eduplay';
import { playTone } from '../utils/audio';

const STORAGE_KEY = 'eduplay_ai_state_v1';

interface AppContextValue {
  state: AppState;
  currentUser: UserAccount | null;
  route: RouteId;
  activeGameId: GameId;
  selectedTopicId: string;
  hackathonStep: number;
  setRoute: (route: RouteId) => void;
  openGame: (gameId: GameId, topicId?: string) => void;
  openTopicLab: (topicId: string) => void;
  setHackathonStep: (step: number) => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  updatePlatformSettings: (patch: Partial<PlatformSettings>) => void;
  toggleSubjectEnabled: (subject: 'physics' | 'chemistry' | 'mathematics') => void;
  signInAsDemo: (userId: string) => void;
  loginWithEmail: (email: string, password: string) => { ok: boolean; error?: string };
  registerUser: (input: { name: string; email: string; password: string; role: UserRole; grade?: string }) => { ok: boolean; error?: string };
  signOut: () => void;
  recordEvent: (event: Omit<GameplayEvent, 'id' | 'timestamp' | 'userId'>) => { triggeredRescue: RescueMission | null };
  recordSession: (session: Omit<GameSession, 'id' | 'timestamp' | 'userId'>) => void;
  advanceRescueMission: (id: string, patch: Partial<RescueMission>) => void;
  launchRescueForTopic: (topicId: string, reason: string, beforeMastery: number) => RescueMission;
  addCustomMission: (mission: Omit<CustomMission, 'id' | 'createdAt' | 'status'>) => void;
  addMentorMessage: (msg: Omit<MentorMessage, 'id' | 'timestamp'>) => void;
  clearMentorHistory: () => void;
  tutorLaunchContext: TutorLaunchContext | null;
  openAiTutor: (ctx: Omit<TutorLaunchContext, 'nonce'>) => void;
  clearTutorLaunchContext: () => void;
  saveMentorConversation: (conv: MentorConversation) => void;
  deleteMentorConversation: (conversationId: string) => void;
  clearUserMentorConversations: () => void;
  addTeamScore: (teamId: string, delta: number) => void;
  deleteUser: (userId: string) => void;
  markTopicCompleted: (topicId: string) => void;
  markTopicVideoWatched: (topicId: string) => void;
  recordTopicGameResult: (input: {
    topicId: string;
    subject: SubjectId;
    mode: TopicGameMode;
    level: 1 | 2 | 3;
    score: number;
    maxScore: number;
    accuracy: number;
    hintsUsed: number;
    xpEarned: number;
    durationSec: number;
  }) => { unlockedNextLevel: (1 | 2 | 3) | null; newlyEarnedAchievements: string[]; record: TopicGameProgressRecord };
  resetDemoData: () => void;
  toast: { text: string; tone: 'info' | 'success' | 'warn' } | null;
  showToast: (text: string, tone?: 'info' | 'success' | 'warn') => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadLocalState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && Array.isArray(parsed.users) && parsed.preferences) {
        const defaultGames = Object.fromEntries(GAMES.map((g) => [g.id, true])) as AppState['platformSettings']['enabledGames'];
        return {
          ...parsed,
          platformSettings: {
            ...parsed.platformSettings,
            enabledGames: { ...defaultGames, ...(parsed.platformSettings?.enabledGames ?? {}) },
          },
          completedTopics: parsed.completedTopics ?? {},
          watchedTopicVideos: parsed.watchedTopicVideos ?? {},
          topicGameProgress: parsed.topicGameProgress ?? {},
          mentorConversations: parsed.mentorConversations ?? [],
        };
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return createInitialDemoState();
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadLocalState());
  const [route, setRouteRaw] = useState<RouteId>(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('autostart=1')) {
      return 'dashboard';
    }
    return 'landing';
  });
  const [activeGameId, setActiveGameId] = useState<GameId>('math-coding-quest');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('phy-kinematics');
  const [hackathonStep, setHackathonStep] = useState<number>(0);
  const [tutorLaunchContext, setTutorLaunchContext] = useState<TutorLaunchContext | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'success' | 'warn' } | null>(null);

  const showToast = useCallback((text: string, tone: 'info' | 'success' | 'warn' = 'info') => {
    setToast({ text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3400);
  }, []);

  // Apply theme, light/dark mode, language, and accessibility attributes to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', state.preferences.theme);
    root.setAttribute('data-text-size', state.preferences.textSize);
    root.setAttribute('data-contrast', state.preferences.highContrast ? 'high' : 'normal');
    root.setAttribute('data-reduced-motion', state.preferences.reducedMotion ? 'true' : 'false');
    root.setAttribute('lang', state.preferences.language);
    if (state.preferences.mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.preferences]);

  // Persist to localStorage & server quietly
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === state.currentUserId) ?? null,
    [state.users, state.currentUserId],
  );

  const setRoute = useCallback((next: RouteId) => {
    setRouteRaw(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openGame = useCallback((gameId: GameId, topicId?: string) => {
    setActiveGameId(gameId);
    if (topicId) setSelectedTopicId(topicId);
    setRouteRaw('game-play');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openTopicLab = useCallback((topicId: string) => {
    setSelectedTopicId(topicId);
    setRouteRaw('topics');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openAiTutor = useCallback((ctx: Omit<TutorLaunchContext, 'nonce'>) => {
    if (ctx.topicId) setSelectedTopicId(ctx.topicId);
    setTutorLaunchContext({ ...ctx, nonce: Date.now() });
    setRouteRaw('mentor');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const clearTutorLaunchContext = useCallback(() => {
    setTutorLaunchContext(null);
  }, []);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  }, []);

  const updatePlatformSettings = useCallback((patch: Partial<PlatformSettings>) => {
    setState((prev) => ({
      ...prev,
      platformSettings: { ...prev.platformSettings, ...patch },
    }));
    showToast('Platform settings saved.', 'success');
  }, [showToast]);

  const toggleSubjectEnabled = useCallback((subject: 'physics' | 'chemistry' | 'mathematics') => {
    setState((prev) => ({
      ...prev,
      enabledSubjects: { ...prev.enabledSubjects, [subject]: !prev.enabledSubjects[subject] },
    }));
  }, []);

  const signInAsDemo = useCallback(
    (userId: string) => {
      const target = state.users.find((u) => u.id === userId);
      if (!target) return;
      setState((prev) => ({ ...prev, currentUserId: userId }));
      playTone('correct', state.preferences.muted);
      showToast(`Signed in as ${target.name} (Demo account).`, 'success');
      if (target.role === 'teacher') setRoute('teacher');
      else if (target.role === 'admin') setRoute('admin');
      else setRoute('dashboard');
    },
    [state.users, state.preferences.muted, showToast, setRoute],
  );

  const loginWithEmail = useCallback(
    (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase();
      const found = state.users.find((u) => u.email.toLowerCase() === cleanEmail);
      if (!found) {
        return { ok: false, error: 'Account not found. Try a Demo account or register first.' };
      }
      if (found.password && found.password !== password) {
        return { ok: false, error: 'Incorrect password. Demo accounts use password "demo".' };
      }
      setState((prev) => ({ ...prev, currentUserId: found.id }));
      playTone('correct', state.preferences.muted);
      if (found.role === 'teacher') setRoute('teacher');
      else if (found.role === 'admin') setRoute('admin');
      else setRoute('dashboard');
      return { ok: true };
    },
    [state.users, state.preferences.muted, setRoute],
  );

  const registerUser = useCallback(
    (input: { name: string; email: string; password: string; role: UserRole; grade?: string }) => {
      const cleanEmail = input.email.trim().toLowerCase();
      if (!input.name.trim() || !cleanEmail.includes('@') || input.password.length < 4) {
        return { ok: false, error: 'Enter a valid name, email, and password (4+ characters).' };
      }
      if (state.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }
      const initials = input.name
        .trim()
        .split(/\s+/)
        .map((w) => w[0]?.toUpperCase() ?? '')
        .slice(0, 2)
        .join('');
      const newUser: UserAccount = {
        id: `user-${Date.now()}`,
        name: input.name.trim(),
        email: cleanEmail,
        password: input.password,
        role: input.role,
        grade: input.grade || (input.role === 'teacher' ? 'Faculty Member' : 'Grade 11 · STEM'),
        avatarInitials: initials || 'EU',
        xp: 120,
        level: 1,
        streak: 1,
        bestStreak: 1,
        completedMissions: 0,
        profileTag: input.role === 'student' ? 'New Explorer' : input.role === 'teacher' ? 'Educator' : 'Admin',
        isDemo: false,
        joinedAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        currentUserId: newUser.id,
      }));
      playTone('levelup', state.preferences.muted);
      showToast(`Welcome aboard, ${newUser.name}!`, 'success');
      if (newUser.role === 'teacher') setRoute('teacher');
      else if (newUser.role === 'admin') setRoute('admin');
      else setRoute('dashboard');
      return { ok: true };
    },
    [state.users, state.preferences.muted, showToast, setRoute],
  );

  const signOut = useCallback(() => {
    setState((prev) => ({ ...prev, currentUserId: null }));
    setRoute('landing');
    showToast('Signed out.', 'info');
  }, [setRoute, showToast]);

  const recordEvent = useCallback(
    (input: Omit<GameplayEvent, 'id' | 'timestamp' | 'userId'>) => {
      const uid = state.currentUserId ?? 'student-c';
      const newEvent: GameplayEvent = {
        ...input,
        id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        userId: uid,
        timestamp: new Date().toISOString(),
      };

      const xpGain = input.isCorrect ? (input.hintsUsed === 0 ? 35 : 20) : 5;
      let triggeredRescue: RescueMission | null = null;

      setState((prev) => {
        const nextEvents = [...prev.events, newEvent];
        const nextUsers = prev.users.map((u) => {
          if (u.id !== uid) return u;
          const nextXp = u.xp + xpGain;
          const lvl = calculateLevelFromXp(nextXp).level;
          return { ...u, xp: nextXp, level: lvl, lastActiveAt: new Date().toISOString() };
        });

        let nextRescues = prev.rescueMissions;
        const alreadyActive = prev.rescueMissions.some(
          (r) => r.userId === uid && r.topicId === input.topicId && r.status === 'active',
        );
        if (!input.isCorrect && !alreadyActive && input.gameId !== 'rescue-mission') {
          const check = detectRescueTrigger(
            nextEvents,
            uid,
            input.topicId,
            prev.platformSettings.rescueTriggerWrongCount,
            prev.platformSettings.rescueTriggerAccuracyPct,
          );
          if (check.shouldTrigger) {
            triggeredRescue = createRescueMissionForTopic(uid, input.topicId, check.reason, check.masteryScore);
            nextRescues = [triggeredRescue, ...prev.rescueMissions];
          }
        }

        return { ...prev, events: nextEvents, users: nextUsers, rescueMissions: nextRescues };
      });

      if (triggeredRescue) {
        showToast('AI Rescue Mission triggered for this topic! Open Rescue Mission to review.', 'warn');
      }
      return { triggeredRescue };
    },
    [state.currentUserId, showToast],
  );

  const recordSession = useCallback(
    (input: Omit<GameSession, 'id' | 'timestamp' | 'userId'>) => {
      const uid = state.currentUserId ?? 'student-c';
      const session: GameSession = {
        ...input,
        id: `sess-${Date.now()}`,
        userId: uid,
        timestamp: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        sessions: [session, ...prev.sessions],
        users: prev.users.map((u) => {
          if (u.id !== uid) return u;
          const nextXp = u.xp + input.xpEarned;
          const lvl = calculateLevelFromXp(nextXp).level;
          return {
            ...u,
            xp: nextXp,
            level: lvl,
            completedMissions: u.completedMissions + (input.completed ? 1 : 0),
            lastActiveAt: new Date().toISOString(),
          };
        }),
      }));
      playTone('levelup', state.preferences.muted);
    },
    [state.currentUserId, state.preferences.muted],
  );

  const launchRescueForTopic = useCallback(
    (topicId: string, reason: string, beforeMastery: number) => {
      const uid = state.currentUserId ?? 'student-c';
      const mission = createRescueMissionForTopic(uid, topicId, reason, beforeMastery);
      setState((prev) => ({
        ...prev,
        rescueMissions: [mission, ...prev.rescueMissions.filter((r) => !(r.userId === uid && r.topicId === topicId && r.status === 'active'))],
      }));
      return mission;
    },
    [state.currentUserId],
  );

  const advanceRescueMission = useCallback(
    (id: string, patch: Partial<RescueMission>) => {
      setState((prev) => ({
        ...prev,
        rescueMissions: prev.rescueMissions.map((r) => (r.id === id ? { ...r, ...patch } : r)),
        users:
          patch.status === 'completed'
            ? prev.users.map((u) =>
                u.id === prev.currentUserId
                  ? {
                      ...u,
                      xp: u.xp + 160,
                      level: calculateLevelFromXp(u.xp + 160).level,
                      completedMissions: u.completedMissions + 1,
                    }
                  : u,
              )
            : prev.users,
      }));
      if (patch.status === 'completed') {
        playTone('levelup', state.preferences.muted);
        showToast('AI Rescue Mission completed! +160 XP earned.', 'success');
      }
    },
    [state.preferences.muted, showToast],
  );

  const addCustomMission = useCallback(
    (mission: Omit<CustomMission, 'id' | 'createdAt' | 'status'>) => {
      const created: CustomMission = {
        ...mission,
        id: `cm-${Date.now()}`,
        createdAt: new Date().toISOString(),
        status: 'active',
      };
      setState((prev) => ({ ...prev, customMissions: [created, ...prev.customMissions] }));
      playTone('correct', state.preferences.muted);
      showToast(`Mission "${created.title}" assigned.`, 'success');
    },
    [state.preferences.muted, showToast],
  );

  const addMentorMessage = useCallback((msg: Omit<MentorMessage, 'id' | 'timestamp'>) => {
    const item: MentorMessage = {
      ...msg,
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, mentorHistory: [...prev.mentorHistory, item] }));
  }, []);

  const clearMentorHistory = useCallback(() => {
    setState((prev) => ({
      ...prev,
      mentorHistory: prev.mentorHistory.slice(0, 1),
    }));
  }, []);

  const saveMentorConversation = useCallback((conv: MentorConversation) => {
    setState((prev) => {
      const existing = prev.mentorConversations ?? [];
      const idx = existing.findIndex((c) => c.id === conv.id);
      const next =
        idx >= 0
          ? existing.map((c, i) => (i === idx ? conv : c))
          : [conv, ...existing];
      // Keep last 40 conversations sorted by updatedAt descending
      next.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
      return { ...prev, mentorConversations: next.slice(0, 40) };
    });
  }, []);

  const deleteMentorConversation = useCallback((conversationId: string) => {
    setState((prev) => ({
      ...prev,
      mentorConversations: (prev.mentorConversations ?? []).filter((c) => c.id !== conversationId),
    }));
  }, []);

  const clearUserMentorConversations = useCallback(() => {
    const uid = state.currentUserId ?? 'student-c';
    setState((prev) => ({
      ...prev,
      mentorConversations: (prev.mentorConversations ?? []).filter((c) => c.userId !== uid),
    }));
  }, [state.currentUserId]);

  const addTeamScore = useCallback((teamId: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      teams: prev.teams.map((t) =>
        t.id === teamId
          ? {
              ...t,
              score: Math.min(t.targetScore, t.score + delta),
              completedChallenges: Math.min(t.totalChallenges, t.completedChallenges + 1),
            }
          : t,
      ),
    }));
    showToast(`Team score increased by +${delta} pts!`, 'success');
  }, [showToast]);

  const deleteUser = useCallback(
    (userId: string) => {
      if (userId === state.currentUserId) {
        showToast('Cannot remove the currently active account.', 'warn');
        return;
      }
      setState((prev) => ({ ...prev, users: prev.users.filter((u) => u.id !== userId) }));
      showToast('Account removed.', 'info');
    },
    [state.currentUserId, showToast],
  );

  const markTopicCompleted = useCallback(
    (topicId: string) => {
      const uid = state.currentUserId ?? 'student-c';
      const existing = state.completedTopics?.[uid] ?? [];
      if (existing.includes(topicId)) {
        showToast('Topic already marked as completed.', 'info');
        return;
      }
      setState((prev) => {
        const list = prev.completedTopics?.[uid] ?? [];
        if (list.includes(topicId)) return prev;
        return {
          ...prev,
          completedTopics: {
            ...(prev.completedTopics ?? {}),
            [uid]: [...list, topicId],
          },
          users: prev.users.map((u) => {
            if (u.id !== uid) return u;
            const nextXp = u.xp + 50;
            return {
              ...u,
              xp: nextXp,
              level: calculateLevelFromXp(nextXp).level,
              completedMissions: u.completedMissions + 1,
              lastActiveAt: new Date().toISOString(),
            };
          }),
        };
      });
      playTone('levelup', state.preferences.muted);
      showToast('Topic completed! +50 Galactic XP earned.', 'success');
    },
    [state.currentUserId, state.completedTopics, state.preferences.muted, showToast],
  );

  const markTopicVideoWatched = useCallback(
    (topicId: string) => {
      const uid = state.currentUserId ?? 'student-c';
      const existing = state.watchedTopicVideos?.[uid] ?? [];
      if (existing.includes(topicId)) return;
      setState((prev) => {
        const list = prev.watchedTopicVideos?.[uid] ?? [];
        if (list.includes(topicId)) return prev;
        return {
          ...prev,
          watchedTopicVideos: {
            ...(prev.watchedTopicVideos ?? {}),
            [uid]: [...list, topicId],
          },
          users: prev.users.map((u) => {
            if (u.id !== uid) return u;
            const nextXp = u.xp + 25;
            return {
              ...u,
              xp: nextXp,
              level: calculateLevelFromXp(nextXp).level,
              lastActiveAt: new Date().toISOString(),
            };
          }),
        };
      });
      playTone('correct', state.preferences.muted);
      showToast('Concept video lesson completed! +25 Galactic XP earned.', 'success');
    },
    [state.currentUserId, state.watchedTopicVideos, state.preferences.muted, showToast],
  );

  const recordTopicGameResult = useCallback(
    (input: {
      topicId: string;
      subject: SubjectId;
      mode: TopicGameMode;
      level: 1 | 2 | 3;
      score: number;
      maxScore: number;
      accuracy: number;
      hintsUsed: number;
      xpEarned: number;
      durationSec: number;
    }) => {
      const uid = state.currentUserId ?? 'student-c';
      const userMap = state.topicGameProgress?.[uid] ?? {};
      const allTopicsCount = new Set([...Object.keys(userMap), input.topicId]).size;
      const evaluation = evaluateLevelUnlock(
        userMap[input.topicId],
        input.topicId,
        input.level,
        input.mode,
        input.score,
        input.accuracy,
        allTopicsCount,
      );

      const difficulty = input.level === 1 ? 'beginner' : input.level === 2 ? 'intermediate' : 'advanced';
      const session: GameSession = {
        id: `tsess-${Date.now()}`,
        userId: uid,
        gameId: 'topic-lab',
        topicId: input.topicId,
        subject: input.subject,
        score: input.score,
        maxScore: input.maxScore,
        accuracy: input.accuracy,
        hintsUsed: input.hintsUsed,
        xpEarned: input.xpEarned,
        completed: true,
        difficulty,
        durationSec: input.durationSec,
        timestamp: new Date().toISOString(),
      };

      setState((prev) => {
        const prevUserMap = prev.topicGameProgress?.[uid] ?? {};
        const prevCompleted = prev.completedTopics?.[uid] ?? [];
        const shouldMarkTopicDone = evaluation.updated.completedLevels.length >= 1 && !prevCompleted.includes(input.topicId);
        return {
          ...prev,
          sessions: [session, ...prev.sessions],
          topicGameProgress: {
            ...(prev.topicGameProgress ?? {}),
            [uid]: {
              ...prevUserMap,
              [input.topicId]: evaluation.updated,
            },
          },
          completedTopics: shouldMarkTopicDone
            ? { ...(prev.completedTopics ?? {}), [uid]: [...prevCompleted, input.topicId] }
            : prev.completedTopics,
          users: prev.users.map((u) => {
            if (u.id !== uid) return u;
            const nextXp = u.xp + input.xpEarned + (shouldMarkTopicDone ? 50 : 0);
            return {
              ...u,
              xp: nextXp,
              level: calculateLevelFromXp(nextXp).level,
              completedMissions: u.completedMissions + 1,
              lastActiveAt: new Date().toISOString(),
            };
          }),
        };
      });

      playTone('levelup', state.preferences.muted);
      if (evaluation.unlockedNextLevel) {
        showToast(`Level ${evaluation.unlockedNextLevel} unlocked for this topic! +${input.xpEarned} XP`, 'success');
      } else {
        showToast(`Topic game saved! ${input.accuracy}% accuracy · +${input.xpEarned} XP`, 'success');
      }

      return {
        unlockedNextLevel: evaluation.unlockedNextLevel,
        newlyEarnedAchievements: evaluation.newlyEarnedAchievements,
        record: evaluation.updated,
      };
    },
    [state.currentUserId, state.topicGameProgress, state.preferences.muted, showToast],
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialDemoState();
    setState(fresh);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    fetch('/api/state', { method: 'DELETE' }).catch(() => {});
    setHackathonStep(0);
    showToast('Demo data reset to initial state.', 'success');
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        state,
        currentUser,
        route,
        activeGameId,
        selectedTopicId,
        hackathonStep,
        setRoute,
        openGame,
        openTopicLab,
        setHackathonStep,
        updatePreferences,
        updatePlatformSettings,
        toggleSubjectEnabled,
        signInAsDemo,
        loginWithEmail,
        registerUser,
        signOut,
        recordEvent,
        recordSession,
        advanceRescueMission,
        launchRescueForTopic,
        addCustomMission,
        addMentorMessage,
        clearMentorHistory,
        tutorLaunchContext,
        openAiTutor,
        clearTutorLaunchContext,
        saveMentorConversation,
        deleteMentorConversation,
        clearUserMentorConversations,
        addTeamScore,
        deleteUser,
        markTopicCompleted,
        markTopicVideoWatched,
        recordTopicGameResult,
        resetDemoData,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

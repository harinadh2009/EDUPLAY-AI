import { ALL_TOPICS } from '../data/syllabus';
import {
  Achievement,
  DifficultyLevel,
  GameSession,
  GameplayEvent,
  QuestionItem,
  RescueMission,
  SubjectId,
  SupportCategory,
  TopicGameProgressRecord,
  TopicMastery,
  UserAccount,
} from '../types/eduplay';

export const XP_PER_LEVEL = 350;

export function calculateLevelFromXp(xp: number): { level: number; currentXp: number; nextLevelXp: number; progressPct: number } {
  const safeXp = Math.max(0, Math.round(xp));
  const level = Math.floor(safeXp / XP_PER_LEVEL) + 1;
  const currentXp = safeXp % XP_PER_LEVEL;
  const progressPct = Math.round((currentXp / XP_PER_LEVEL) * 100);
  return { level, currentXp, nextLevelXp: XP_PER_LEVEL, progressPct };
}

export function computeTopicMasteries(events: GameplayEvent[], userId: string): TopicMastery[] {
  const userEvents = events.filter((e) => e.userId === userId);
  const grouped = new Map<string, GameplayEvent[]>();

  for (const ev of userEvents) {
    const arr = grouped.get(ev.topicId) ?? [];
    arr.push(ev);
    grouped.set(ev.topicId, arr);
  }

  const results: TopicMastery[] = [];
  for (const [topicId, list] of grouped.entries()) {
    const sorted = [...list].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    const attempts = sorted.length;
    const correct = sorted.filter((e) => e.isCorrect).length;
    const wrong = attempts - correct;
    const hintsUsed = sorted.reduce((acc, e) => acc + e.hintsUsed, 0);
    const avgResponseSec =
      attempts > 0 ? Math.round((sorted.reduce((acc, e) => acc + e.responseTimeSec, 0) / attempts) * 10) / 10 : 0;
    const accuracy = attempts > 0 ? Math.round((correct / attempts) * 100) : 0;

    let recentStreakWrong = 0;
    for (let i = sorted.length - 1; i >= 0; i--) {
      if (!sorted[i].isCorrect) recentStreakWrong += 1;
      else break;
    }

    // Transparent rule-based mastery score (demo estimate):
    // blends accuracy (75%), attempt depth bonus (15%), and hint-independence (10%)
    const depthBonus = Math.min(1, attempts / 5) * 15;
    const hintPenalty = Math.min(15, (hintsUsed / Math.max(1, attempts)) * 6);
    const masteryScore = Math.max(0, Math.min(100, Math.round(accuracy * 0.85 + depthBonus - hintPenalty)));

    const topicInfo = ALL_TOPICS.find((t) => t.id === topicId);
    results.push({
      topicId,
      topicTitle: topicInfo?.title ?? topicId.replace(/-/g, ' '),
      subject: topicInfo?.subject ?? sorted[0].subject,
      attempts,
      correct,
      wrong,
      hintsUsed,
      accuracy,
      avgResponseSec,
      masteryScore,
      recentStreakWrong,
      lastPracticed: sorted[sorted.length - 1].timestamp,
    });
  }

  return results.sort((a, b) => b.attempts - a.attempts);
}

export function computeSubjectProgress(events: GameplayEvent[], userId: string): Array<{
  subject: 'physics' | 'chemistry' | 'mathematics' | 'coding' | 'logic';
  label: string;
  attempts: number;
  accuracy: number;
  mastery: number;
  topicsTouched: number;
  totalTopics: number;
}> {
  const masteries = computeTopicMasteries(events, userId);
  const subjects: Array<{ id: 'physics' | 'chemistry' | 'mathematics' | 'coding' | 'logic'; label: string; total: number }> = [
    { id: 'physics', label: 'Physics', total: ALL_TOPICS.filter((t) => t.subject === 'physics').length },
    { id: 'chemistry', label: 'Chemistry', total: ALL_TOPICS.filter((t) => t.subject === 'chemistry').length },
    { id: 'mathematics', label: 'Mathematics', total: ALL_TOPICS.filter((t) => t.subject === 'mathematics').length },
    { id: 'coding', label: 'Coding', total: 8 },
    { id: 'logic', label: 'Logic', total: 6 },
  ];

  return subjects.map((s) => {
    const subset = masteries.filter((m) => m.subject === s.id);
    const attempts = subset.reduce((a, b) => a + b.attempts, 0);
    const correct = subset.reduce((a, b) => a + b.correct, 0);
    const accuracy = attempts > 0 ? Math.round((correct / attempts) * 100) : 0;
    const avgMastery =
      subset.length > 0 ? Math.round(subset.reduce((a, b) => a + b.masteryScore, 0) / subset.length) : 0;
    return {
      subject: s.id,
      label: s.label,
      attempts,
      accuracy,
      mastery: avgMastery,
      topicsTouched: subset.length,
      totalTopics: s.total,
    };
  });
}

export function computeSupportCategory(events: GameplayEvent[], userId: string): {
  category: SupportCategory;
  accuracy: number;
  hintRate: number;
  evidence: string[];
  weakestTopic?: TopicMastery;
} {
  const userEvents = events.filter((e) => e.userId === userId);
  if (userEvents.length === 0) {
    return {
      category: 'Needs More Practice',
      accuracy: 0,
      hintRate: 0,
      evidence: ['No gameplay events recorded yet. Complete one mission to generate demo estimates.'],
    };
  }

  const correct = userEvents.filter((e) => e.isCorrect).length;
  const accuracy = Math.round((correct / userEvents.length) * 100);
  const totalHints = userEvents.reduce((a, b) => a + b.hintsUsed, 0);
  const hintRate = Math.round((totalHints / userEvents.length) * 10) / 10;
  const masteries = computeTopicMasteries(events, userId);
  const weakest = [...masteries].sort((a, b) => a.accuracy - b.accuracy)[0];

  const evidence: string[] = [];
  if (accuracy < 60) evidence.push(`Overall accuracy is ${accuracy}% across ${userEvents.length} recorded responses.`);
  if (hintRate >= 1.2) evidence.push(`High hint reliance (${hintRate} hints per question on average).`);
  if (weakest && weakest.accuracy < 65) {
    evidence.push(`Repeated difficulty in ${weakest.topicTitle} (${weakest.accuracy}% accuracy, ${weakest.wrong} incorrect).`);
  }
  if (weakest && weakest.recentStreakWrong >= 2) {
    evidence.push(`${weakest.recentStreakWrong} consecutive incorrect answers detected in ${weakest.topicTitle}.`);
  }

  let category: SupportCategory = 'On Track';
  if (accuracy < 58 || (weakest && weakest.recentStreakWrong >= 3)) {
    category = 'Additional Support Recommended';
  } else if (accuracy < 75 || hintRate >= 1.4 || (weakest && weakest.accuracy < 60)) {
    category = 'Needs More Practice';
  }

  if (evidence.length === 0) {
    evidence.push(`Consistent ${accuracy}% accuracy with ${hintRate} hints/question (demo estimate).`);
  }

  return { category, accuracy, hintRate, evidence, weakestTopic: weakest };
}

export function detectRescueTrigger(
  events: GameplayEvent[],
  userId: string,
  topicId: string,
  wrongStreakThreshold = 2,
  accuracyThreshold = 60,
): { shouldTrigger: boolean; reason: string; masteryScore: number } {
  const topicEvents = events
    .filter((e) => e.userId === userId && e.topicId === topicId)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

  if (topicEvents.length < 2) {
    return { shouldTrigger: false, reason: 'Collecting more attempts before adapting.', masteryScore: 0 };
  }

  const correct = topicEvents.filter((e) => e.isCorrect).length;
  const accuracy = Math.round((correct / topicEvents.length) * 100);
  let wrongStreak = 0;
  for (let i = topicEvents.length - 1; i >= 0; i--) {
    if (!topicEvents[i].isCorrect) wrongStreak += 1;
    else break;
  }

  const hints = topicEvents.reduce((a, b) => a + b.hintsUsed, 0);
  const masteryScore = Math.max(0, Math.min(100, Math.round(accuracy * 0.9 - Math.min(12, hints * 3))));

  if (wrongStreak >= wrongStreakThreshold) {
    return {
      shouldTrigger: true,
      reason: `${wrongStreak} consecutive incorrect answers detected in this topic.`,
      masteryScore,
    };
  }
  if (topicEvents.length >= 3 && accuracy < accuracyThreshold) {
    return {
      shouldTrigger: true,
      reason: `Topic accuracy dropped to ${accuracy}% across ${topicEvents.length} attempts.`,
      masteryScore,
    };
  }
  return { shouldTrigger: false, reason: 'Performance is currently stable.', masteryScore };
}

export function createRescueMissionForTopic(
  userId: string,
  topicId: string,
  reason: string,
  beforeMastery: number,
): RescueMission {
  const topic = ALL_TOPICS.find((t) => t.id === topicId);
  return {
    id: `rescue-${userId}-${topicId}-${Date.now()}`,
    userId,
    topicId,
    topicTitle: topic?.title ?? topicId,
    subject: topic?.subject ?? 'mathematics',
    reason,
    stage: 'detected',
    status: 'active',
    practiceScore: 0,
    reassessScore: 0,
    beforeMastery,
    createdAt: new Date().toISOString(),
  };
}

export function evaluateAchievements(
  user: UserAccount,
  events: GameplayEvent[],
  sessions: GameSession[],
  rescues: RescueMission[],
  topicGameMap?: Record<string, TopicGameProgressRecord>,
): Achievement[] {
  const userEvents = events.filter((e) => e.userId === user.id);
  const userSessions = sessions.filter((s) => s.userId === user.id);
  const mathCorrect = userEvents.filter((e) => e.subject === 'mathematics' && e.isCorrect).length;
  const scienceCorrect = userEvents.filter(
    (e) => (e.subject === 'physics' || e.subject === 'chemistry') && e.isCorrect,
  ).length;
  const codingSessions = userSessions.filter((s) => s.gameId === 'robot-coding-maze' || s.subject === 'coding').length;
  const logicCorrect = userEvents.filter((e) => e.subject === 'logic' && e.isCorrect).length;
  const rescuesDone = rescues.filter((r) => r.userId === user.id && r.status === 'completed').length;
  const gameRecords = Object.values(topicGameMap ?? {});
  const earnedIds = new Set(gameRecords.flatMap((r) => r.achievements));
  const completedTopicsViaGame = gameRecords.filter((r) => r.completedLevels.length >= 1).length;
  const maxUnlockedLvl = gameRecords.reduce((m, r) => Math.max(m, r.unlockedLevel), 1);

  return [
    {
      id: 'first-mission',
      title: 'First Mission Completed',
      teluguTitle: 'మొదటి మిషన్ పూర్తి',
      description: 'Complete your first learning session in EduPlay AI.',
      category: 'mission',
      xpBonus: 50,
      thresholdLabel: '1 session',
      unlocked: userSessions.length >= 1 || user.completedMissions >= 1,
    },
    {
      id: 'math-explorer',
      title: 'Mathematics Explorer',
      teluguTitle: 'గణిత అన్వేషకుడు',
      description: 'Answer 5 or more mathematics questions correctly.',
      category: 'math',
      xpBonus: 100,
      thresholdLabel: `${Math.min(mathCorrect, 5)}/5 correct`,
      unlocked: mathCorrect >= 5,
    },
    {
      id: 'science-adventurer',
      title: 'Science Adventurer',
      teluguTitle: 'సైన్స్ సాహసికుడు',
      description: 'Master 5 Physics or Chemistry concepts correctly.',
      category: 'science',
      xpBonus: 120,
      thresholdLabel: `${Math.min(scienceCorrect, 5)}/5 correct`,
      unlocked: scienceCorrect >= 5,
    },
    {
      id: 'coding-pioneer',
      title: 'Coding Pioneer',
      teluguTitle: 'కోడింగ్ మార్గదర్శకుడు',
      description: 'Complete a Robot Coding Maze or coding quest.',
      category: 'coding',
      xpBonus: 110,
      thresholdLabel: `${Math.min(codingSessions, 1)}/1 coding mission`,
      unlocked: codingSessions >= 1,
    },
    {
      id: 'logic-master',
      title: 'Logic Master',
      teluguTitle: 'లాజిక్ మాస్టర్',
      description: 'Solve 2 logical deduction challenges accurately.',
      category: 'mastery',
      xpBonus: 100,
      thresholdLabel: `${Math.min(logicCorrect, 2)}/2 solved`,
      unlocked: logicCorrect >= 2,
    },
    {
      id: 'consistency-champion',
      title: 'Consistency Champion',
      teluguTitle: 'నిలకడ ఛాంపియన్',
      description: 'Maintain a 5-day learning streak.',
      category: 'streak',
      xpBonus: 150,
      thresholdLabel: `${Math.min(user.streak, 5)}/5 days`,
      unlocked: user.streak >= 5,
    },
    {
      id: 'rescue-comeback',
      title: 'Comeback Navigator',
      teluguTitle: 'కమ్‌బ్యాక్ నావిగేటర్',
      description: 'Complete an AI Rescue Mission to turn a weak topic around.',
      category: 'mastery',
      xpBonus: 160,
      thresholdLabel: `${Math.min(rescuesDone, 1)}/1 rescue`,
      unlocked: rescuesDone >= 1,
    },
    {
      id: 'galaxy-champion',
      title: 'Galaxy Champion',
      teluguTitle: 'గెలాక్సీ ఛాంపియన్',
      description: 'Reach Level 5 with 1,400+ Galactic XP.',
      category: 'mastery',
      xpBonus: 250,
      thresholdLabel: `${user.xp}/1400 XP`,
      unlocked: user.xp >= 1400,
    },
    {
      id: 'first-victory',
      title: 'First Victory',
      teluguTitle: 'మొదటి విజయం',
      description: 'Win your first topic-specific interactive game level.',
      category: 'mission',
      xpBonus: 40,
      thresholdLabel: `${Math.min(completedTopicsViaGame, 1)}/1 topic game`,
      unlocked: earnedIds.has('first-victory') || completedTopicsViaGame >= 1,
    },
    {
      id: 'knowledge-explorer',
      title: 'Knowledge Explorer',
      teluguTitle: 'జ్ఞాన అన్వేషకుడు',
      description: 'Complete interactive games across 3 different topics.',
      category: 'mastery',
      xpBonus: 80,
      thresholdLabel: `${Math.min(completedTopicsViaGame, 3)}/3 topics`,
      unlocked: earnedIds.has('knowledge-explorer') || completedTopicsViaGame >= 3,
    },
    {
      id: 'problem-solver',
      title: 'Problem Solver',
      teluguTitle: 'సమస్య పరిష్కర్త',
      description: 'Clear Level 2 (Intermediate) in any topic game.',
      category: 'mastery',
      xpBonus: 90,
      thresholdLabel: `Unlocked Lv ${maxUnlockedLvl}`,
      unlocked: earnedIds.has('problem-solver') || gameRecords.some((r) => r.completedLevels.includes(2)),
    },
    {
      id: 'topic-master',
      title: 'Topic Master',
      teluguTitle: 'టాపిక్ మాస్టర్',
      description: 'Conquer Level 3 (Advanced) inside a topic game.',
      category: 'mastery',
      xpBonus: 140,
      thresholdLabel: `${gameRecords.filter((r) => r.completedLevels.includes(3)).length} mastered`,
      unlocked: earnedIds.has('topic-master') || gameRecords.some((r) => r.completedLevels.includes(3)),
    },
    {
      id: 'perfect-score',
      title: 'Perfect Score',
      teluguTitle: 'పరిపూర్ణ స్కోర్',
      description: 'Score 100% accuracy in any topic game round.',
      category: 'mastery',
      xpBonus: 120,
      thresholdLabel: earnedIds.has('perfect-score') ? '100% achieved' : 'Score 100%',
      unlocked: earnedIds.has('perfect-score') || gameRecords.some((r) => Object.values(r.bestAccuracy).includes(100)),
    },
  ];
}

export function recommendDailyMissions(events: GameplayEvent[], userId: string): Array<{
  id: string;
  title: string;
  subtitle: string;
  topicId?: string;
  gameId: string;
  xp: number;
  subject: SubjectId;
  tag: string;
}> {
  const masteries = computeTopicMasteries(events, userId);
  const weakest = [...masteries].sort((a, b) => a.accuracy - b.accuracy)[0];
  const missions: Array<{
    id: string;
    title: string;
    subtitle: string;
    topicId?: string;
    gameId: string;
    xp: number;
    subject: SubjectId;
    tag: string;
  }> = [];

  if (weakest && weakest.accuracy < 75) {
    missions.push({
      id: 'daily-weak',
      title: `Strengthen ${weakest.topicTitle}`,
      subtitle: `Current accuracy ${weakest.accuracy}% · Complete 2 guided questions`,
      topicId: weakest.topicId,
      gameId: 'rescue',
      xp: 120,
      subject: weakest.subject,
      tag: 'Priority',
    });
  } else {
    missions.push({
      id: 'daily-alg',
      title: 'Solve Quadratic Equations Lab',
      subtitle: 'Visual parabola explorer + 2 adaptive challenges',
      topicId: 'math-quadratic',
      gameId: 'math-coding-quest',
      xp: 100,
      subject: 'mathematics',
      tag: 'Daily Goal',
    });
  }

  missions.push(
    {
      id: 'daily-maze',
      title: 'Clear 1 Robot Coding Maze',
      subtitle: 'Use loops and conditional logic to reach the beacon',
      gameId: 'robot-coding-maze',
      xp: 110,
      subject: 'coding',
      tag: 'Coding',
    },
    {
      id: 'daily-sci',
      title: 'Run a Physics or Chemistry Lab',
      subtitle: 'Explore Kinematics or Chemical Equilibrium interactively',
      topicId: 'phy-kinematics',
      gameId: 'science-explorer',
      xp: 100,
      subject: 'physics',
      tag: 'Science',
    },
  );

  return missions;
}

export function suggestAdaptiveDifficulty(accuracy: number): DifficultyLevel {
  if (accuracy >= 82) return 'advanced';
  if (accuracy >= 58) return 'intermediate';
  return 'beginner';
}

export function generateDemoQuestions(params: {
  subject: 'physics' | 'chemistry' | 'mathematics' | 'all';
  topicId?: string;
  difficulty: DifficultyLevel | 'all';
  type: 'mcq' | 'true-false' | 'all';
  count: number;
}): QuestionItem[] {
  let pool: QuestionItem[] = [];
  for (const topic of ALL_TOPICS) {
    if (params.subject !== 'all' && topic.subject !== params.subject) continue;
    if (params.topicId && params.topicId !== 'all' && topic.id !== params.topicId) continue;
    for (const q of topic.questions) {
      if (params.difficulty !== 'all' && q.difficulty !== params.difficulty) continue;
      if (params.type !== 'all' && q.type !== params.type) continue;
      pool.push(q);
    }
  }
  if (pool.length === 0) {
    pool = ALL_TOPICS.filter((t) =>
      params.topicId && params.topicId !== 'all'
        ? t.id === params.topicId
        : params.subject === 'all' || t.subject === params.subject,
    ).flatMap((t) => t.questions);
  }
  return pool.slice(0, Math.max(1, Math.min(12, params.count)));
}

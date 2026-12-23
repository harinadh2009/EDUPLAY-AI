import test from 'node:test';
import assert from 'node:assert/strict';
import { SYLLABUS_COUNTS } from '../data/syllabus';
import {
  calculateLevelFromXp,
  computeSupportCategory,
  computeTopicMasteries,
  detectRescueTrigger,
  evaluateAchievements,
  suggestAdaptiveDifficulty,
} from './learningEngine';
import { GameplayEvent, UserAccount } from '../types/eduplay';

test('syllabus contains all exact Physics (38), Chemistry (37), and Mathematics (32) topics', () => {
  assert.equal(SYLLABUS_COUNTS.physics, 38);
  assert.equal(SYLLABUS_COUNTS.chemistry, 37);
  assert.equal(SYLLABUS_COUNTS.mathematics, 32);
  assert.equal(SYLLABUS_COUNTS.total, 107);
});

test('XP and level progression calculates cleanly', () => {
  const lvl1 = calculateLevelFromXp(0);
  assert.equal(lvl1.level, 1);
  assert.equal(lvl1.progressPct, 0);

  const lvl2 = calculateLevelFromXp(350);
  assert.equal(lvl2.level, 2);
  assert.equal(lvl2.currentXp, 0);

  const mid = calculateLevelFromXp(525);
  assert.equal(mid.level, 2);
  assert.equal(mid.progressPct, 50);
});

test('rescue trigger activates after consecutive wrong answers', () => {
  const events: GameplayEvent[] = [
    {
      id: 'e1',
      userId: 'u1',
      gameId: 'math-coding-quest',
      topicId: 'math-quadratic',
      subject: 'mathematics',
      difficulty: 'beginner',
      isCorrect: false,
      responseTimeSec: 18,
      attempts: 1,
      hintsUsed: 2,
      timestamp: '2026-12-20T10:00:00Z',
    },
    {
      id: 'e2',
      userId: 'u1',
      gameId: 'math-coding-quest',
      topicId: 'math-quadratic',
      subject: 'mathematics',
      difficulty: 'beginner',
      isCorrect: false,
      responseTimeSec: 22,
      attempts: 2,
      hintsUsed: 1,
      timestamp: '2026-12-20T10:02:00Z',
    },
  ];
  const res = detectRescueTrigger(events, 'u1', 'math-quadratic');
  assert.equal(res.shouldTrigger, true);

  const support = computeSupportCategory(events, 'u1');
  assert.equal(support.category, 'Additional Support Recommended');
  assert.equal(support.accuracy, 0);

  const masteries = computeTopicMasteries(events, 'u1');
  assert.equal(masteries.length, 1);
  assert.equal(masteries[0].wrong, 2);
});

test('adaptive difficulty and achievements respond to progress', () => {
  assert.equal(suggestAdaptiveDifficulty(90), 'advanced');
  assert.equal(suggestAdaptiveDifficulty(68), 'intermediate');
  assert.equal(suggestAdaptiveDifficulty(40), 'beginner');

  const user: UserAccount = {
    id: 'u1',
    name: 'Test Student',
    email: 'test@eduplay.ai',
    role: 'student',
    avatarInitials: 'TS',
    xp: 1500,
    level: 5,
    streak: 6,
    bestStreak: 6,
    completedMissions: 8,
    profileTag: 'Explorer',
    isDemo: true,
    joinedAt: '2026-12-01T00:00:00Z',
    lastActiveAt: '2026-12-20T00:00:00Z',
  };

  const achievements = evaluateAchievements(user, [], [], []);
  const champion = achievements.find((a) => a.id === 'galaxy-champion');
  const streak = achievements.find((a) => a.id === 'consistency-champion');
  assert.equal(champion?.unlocked, true);
  assert.equal(streak?.unlocked, true);
});

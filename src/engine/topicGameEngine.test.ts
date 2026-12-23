import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_TOPICS } from '../data/syllabus';
import {
  ALL_TOPIC_GAME_MODES,
  buildTopicGameChallenges,
  evaluateLevelUnlock,
  getTopicGameProfile,
  validateAiChallenges,
} from './topicGameEngine';

test('every one of the 107 topics maps to a tailored educational game profile', () => {
  assert.equal(ALL_TOPICS.length, 107);
  for (const topic of ALL_TOPICS) {
    const profile = getTopicGameProfile(topic);
    assert.ok(profile.title.length > 4, `missing title for ${topic.id}`);
    assert.ok(profile.objectives.length >= 2, `missing objectives for ${topic.id}`);
    assert.ok(ALL_TOPIC_GAME_MODES.some((m) => m.id === profile.primaryMode));
  }
});

test('all 8 game modes produce valid non-empty challenges across levels 1-3', () => {
  const sample = ALL_TOPICS.find((t) => t.id === 'phy-kinematics') ?? ALL_TOPICS[0];
  for (const modeInfo of ALL_TOPIC_GAME_MODES) {
    for (const lvl of [1, 2, 3] as const) {
      const list = buildTopicGameChallenges(sample, modeInfo.id, lvl);
      assert.ok(list.length >= 1, `empty challenges for ${modeInfo.id} level ${lvl}`);
      for (const c of list) {
        assert.ok(c.prompt.length > 5);
        assert.ok(c.explanation.length > 5);
        assert.ok(c.hints.length >= 1);
      }
    }
  }
});

test('level progression unlocks strictly by accuracy threshold and grants achievements', () => {
  const failRes = evaluateLevelUnlock(undefined, 'phy-kinematics', 1, 'simulation', 100, 40, 1);
  assert.equal(failRes.updated.unlockedLevel, 1);
  assert.equal(failRes.unlockedNextLevel, null);

  const passL1 = evaluateLevelUnlock(failRes.updated, 'phy-kinematics', 1, 'simulation', 300, 80, 1);
  assert.equal(passL1.updated.unlockedLevel, 2);
  assert.equal(passL1.unlockedNextLevel, 2);
  assert.ok(passL1.newlyEarnedAchievements.includes('first-victory'));

  const passL2 = evaluateLevelUnlock(passL1.updated, 'phy-kinematics', 2, 'puzzle', 420, 100, 3);
  assert.equal(passL2.updated.unlockedLevel, 3);
  assert.ok(passL2.newlyEarnedAchievements.includes('problem-solver'));
  assert.ok(passL2.newlyEarnedAchievements.includes('perfect-score'));
  assert.ok(passL2.newlyEarnedAchievements.includes('knowledge-explorer'));

  const passL3 = evaluateLevelUnlock(passL2.updated, 'phy-kinematics', 3, 'adventure', 500, 90, 3);
  assert.ok(passL3.newlyEarnedAchievements.includes('topic-master'));
});

test('AI challenge validator rejects malformed items and accepts valid structured challenges', () => {
  const topic = ALL_TOPICS[0];
  const out = validateAiChallenges(
    [
      { prompt: '', options: ['A', 'B'], correctIndex: 0, explanation: 'bad' },
      { prompt: 'Valid Q?', options: ['A', 'B', 'C', 'D'], correctIndex: 9, explanation: 'bad index' },
      { prompt: 'Which SI unit measures force?', options: ['Newton', 'Joule', 'Watt', 'Pascal'], correctIndex: 0, hints: ['F=ma'], explanation: '1 N = 1 kg·m/s².' },
    ],
    topic,
  );
  assert.equal(out.length, 1);
  assert.equal(out[0].correctIndex, 0);
});

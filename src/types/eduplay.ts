export type UserRole = 'student' | 'teacher' | 'admin';

export type SubjectId = 'physics' | 'chemistry' | 'mathematics' | 'coding' | 'logic' | 'general';

export type ThemeId = 'space' | 'cyber' | 'colorful' | 'premium';
export type AppearanceMode = 'dark' | 'light';
export type LanguageId = 'en' | 'te';
export type TextSizeId = 'normal' | 'large' | 'xl';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type SupportCategory = 'On Track' | 'Needs More Practice' | 'Additional Support Recommended';

export type GameId =
  | 'math-coding-quest'
  | 'robot-coding-maze'
  | 'mystery-mind'
  | 'treasure-hunt'
  | 'memory-master'
  | 'quiz-battle'
  | 'science-explorer'
  | 'build-your-city'
  | 'word-puzzle'
  | 'drag-drop'
  | 'time-challenge'
  | 'fill-blanks'
  | 'level-up';

export type RouteId =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'games'
  | 'game-play'
  | 'topics'
  | 'galaxy'
  | 'twin'
  | 'mentor'
  | 'rescue'
  | 'generator'
  | 'collaborative'
  | 'analytics'
  | 'achievements'
  | 'passport'
  | 'teacher'
  | 'students'
  | 'mission-builder'
  | 'parent'
  | 'reports'
  | 'admin'
  | 'settings'
  | 'about';

export type VisualKind =
  | 'units-scale'
  | 'vernier'
  | 'kinematics'
  | 'forces'
  | 'energy'
  | 'rotation'
  | 'shm'
  | 'gravitation'
  | 'fluid'
  | 'wave'
  | 'thermo'
  | 'electrostatics'
  | 'circuit'
  | 'magnetism'
  | 'optics'
  | 'atomic'
  | 'nuclear'
  | 'mole-gas'
  | 'bonding'
  | 'equilibrium'
  | 'electrochem'
  | 'kinetics'
  | 'lattice'
  | 'periodic'
  | 'organic-chain'
  | 'benzene'
  | 'biomolecule'
  | 'sets-fn'
  | 'complex'
  | 'quadratic'
  | 'sequence'
  | 'combinatorics'
  | 'matrix'
  | 'probability'
  | 'trig'
  | 'conic'
  | 'calculus-slope'
  | 'calculus-area'
  | 'vector-3d';

export interface QuestionItem {
  id: string;
  topicId: string;
  subject: 'physics' | 'chemistry' | 'mathematics' | 'coding' | 'logic' | 'general';
  difficulty: DifficultyLevel;
  type: 'mcq' | 'true-false' | 'numeric';
  prompt: string;
  teluguPrompt?: string;
  options: string[];
  correctIndex: number;
  hints: [string, string, string];
  explanation: string;
  wrongOptionHints?: Record<number, string>;
}

export interface SyllabusTopic {
  id: string;
  subject: 'physics' | 'chemistry' | 'mathematics';
  order: number;
  title: string;
  teluguTitle: string;
  category: string;
  visualKind: VisualKind;
  formula: string;
  summary: string;
  keyConcept: string;
  misconception: string;
  realWorldApp: string;
  recommendedGameId: GameId;
  simParams: {
    labelA: string;
    minA: number;
    maxA: number;
    defaultA: number;
    unitA: string;
    labelB: string;
    minB: number;
    maxB: number;
    defaultB: number;
    unitB: string;
  };
  questions: QuestionItem[];
}

export interface GameMeta {
  id: GameId;
  planetName: string;
  title: string;
  teluguTitle: string;
  subtitle: string;
  subjects: SubjectId[];
  xpReward: number;
  unlockLevel: number;
  unlockXp: number;
  color: string;
  ringColor: string;
  orbitRadius: number;
  planetRadius: number;
  hasRing: boolean;
  moonCount: number;
  difficultyLabel: string;
  description: string;
  controlsHint: string;
}

export interface GameplayEvent {
  id: string;
  userId: string;
  gameId: GameId | 'topic-lab' | 'rescue-mission';
  topicId: string;
  subject: SubjectId;
  difficulty: DifficultyLevel;
  isCorrect: boolean;
  responseTimeSec: number;
  attempts: number;
  hintsUsed: number;
  selectedOption?: string;
  correctOption?: string;
  prompt?: string;
  timestamp: string;
}

export interface GameSession {
  id: string;
  userId: string;
  gameId: GameId | 'topic-lab' | 'rescue-mission';
  topicId?: string;
  subject: SubjectId;
  score: number;
  maxScore: number;
  accuracy: number;
  hintsUsed: number;
  xpEarned: number;
  completed: boolean;
  difficulty: DifficultyLevel;
  durationSec: number;
  timestamp: string;
}

export interface TopicMastery {
  topicId: string;
  topicTitle: string;
  subject: SubjectId;
  attempts: number;
  correct: number;
  wrong: number;
  hintsUsed: number;
  accuracy: number;
  avgResponseSec: number;
  masteryScore: number;
  recentStreakWrong: number;
  lastPracticed: string;
}

export interface RescueMission {
  id: string;
  userId: string;
  topicId: string;
  topicTitle: string;
  subject: 'physics' | 'chemistry' | 'mathematics' | 'coding' | 'logic' | 'general';
  reason: string;
  stage: 'detected' | 'practice' | 'reassess' | 'completed';
  status: 'active' | 'completed';
  practiceScore: number;
  reassessScore: number;
  beforeMastery: number;
  afterMastery?: number;
  createdAt: string;
  completedAt?: string;
}

export interface Achievement {
  id: string;
  title: string;
  teluguTitle: string;
  description: string;
  category: 'mission' | 'math' | 'science' | 'coding' | 'streak' | 'mastery';
  xpBonus: number;
  thresholdLabel: string;
  unlocked: boolean;
  unlockedAt?: string;
}

export interface CustomMission {
  id: string;
  title: string;
  subject: 'physics' | 'chemistry' | 'mathematics' | 'coding';
  topicId: string;
  topicTitle: string;
  difficulty: DifficultyLevel;
  targetQuestions: number;
  assignedTo: string; // 'all' or userId
  createdBy: string;
  createdAt: string;
  customQuestions: Array<{
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
  status: 'active' | 'completed';
}

export interface UserPreferences {
  theme: ThemeId;
  mode: AppearanceMode;
  language: LanguageId;
  textSize: TextSizeId;
  highContrast: boolean;
  reducedMotion: boolean;
  muted: boolean;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  grade?: string;
  avatarInitials: string;
  xp: number;
  level: number;
  streak: number;
  bestStreak: number;
  completedMissions: number;
  profileTag: string;
  isDemo: boolean;
  joinedAt: string;
  lastActiveAt: string;
  favoriteSubject?: SubjectId;
  parentEmail?: string;
}

export type TutorActionId =
  | 'chat'
  | 'beginner'
  | 'step-by-step'
  | 'hint'
  | 'real-life'
  | 'summarize'
  | 'practice'
  | 'explain-mistake'
  | 'next-step'
  | 'quiz';

export interface MentorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mode?: 'demo-engine' | 'error';
  sources?: Array<{ title: string; uri: string }>;
}

export interface MentorConversation {
  id: string;
  userId: string;
  title: string;
  subject?: string;
  chapter?: string;
  topicId?: string;
  customTopic?: string;
  grade?: string;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  language: string;
  messages: MentorMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface TutorLaunchContext {
  topicId?: string;
  subject?: string;
  chapter?: string;
  grade?: string;
  action?: TutorActionId;
  prefill?: string;
  nonce: number;
}

export interface CollaborativeTeam {
  id: string;
  name: string;
  missionTitle: string;
  members: string[];
  score: number;
  targetScore: number;
  completedChallenges: number;
  totalChallenges: number;
  subjectFocus: SubjectId;
}

export interface PlatformSettings {
  platformName: string;
  demoModeEnabled: boolean;
  enabledGames: Record<GameId, boolean>;
  rescueTriggerWrongCount: number;
  rescueTriggerAccuracyPct: number;
  multilingualEnabled: boolean;
}

export type TopicGameMode =
  | 'puzzle'
  | 'matching'
  | 'drag-drop'
  | 'memory'
  | 'timed'
  | 'simulation'
  | 'adventure'
  | 'problem-solving';

export interface TopicGameProgressRecord {
  topicId: string;
  unlockedLevel: 1 | 2 | 3;
  completedLevels: Array<1 | 2 | 3>;
  bestScores: Partial<Record<1 | 2 | 3, number>>;
  bestAccuracy: Partial<Record<1 | 2 | 3, number>>;
  playsCount: number;
  lastMode: TopicGameMode;
  achievements: string[];
  lastPlayedAt: string;
}

export interface AppState {
  users: UserAccount[];
  currentUserId: string | null;
  events: GameplayEvent[];
  sessions: GameSession[];
  rescueMissions: RescueMission[];
  customMissions: CustomMission[];
  mentorHistory: MentorMessage[];
  mentorConversations?: MentorConversation[];
  teams: CollaborativeTeam[];
  preferences: UserPreferences;
  platformSettings: PlatformSettings;
  enabledSubjects: Record<'physics' | 'chemistry' | 'mathematics', boolean>;
  completedTopics?: Record<string, string[]>;
  watchedTopicVideos?: Record<string, string[]>;
  topicGameProgress?: Record<string, Record<string, TopicGameProgressRecord>>;
}

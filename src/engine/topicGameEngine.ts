import {
  DifficultyLevel,
  QuestionItem,
  SyllabusTopic,
  TopicGameMode,
  TopicGameProgressRecord,
} from '../types/eduplay';

export interface GameModeInfo {
  id: TopicGameMode;
  label: string;
  shortLabel: string;
  tagline: string;
  estimatedMinutes: number;
  instructions: string;
}

export const ALL_TOPIC_GAME_MODES: GameModeInfo[] = [
  {
    id: 'puzzle',
    label: 'Puzzle Challenge',
    shortLabel: 'Puzzle',
    tagline: 'Solve concept puzzles with progressive hints',
    estimatedMinutes: 4,
    instructions: 'Read each concept clue, use hints only when stuck, and choose the exact solution.',
  },
  {
    id: 'matching',
    label: 'Matching Challenge',
    shortLabel: 'Match',
    tagline: 'Pair terms, formulas, definitions & real-world uses',
    estimatedMinutes: 3,
    instructions: 'Select one card from the left column and match it with its exact partner on the right.',
  },
  {
    id: 'drag-drop',
    label: 'Drag-and-Drop',
    shortLabel: 'Order',
    tagline: 'Arrange problem-solving steps in exact logical order',
    estimatedMinutes: 4,
    instructions: 'Drag cards (or use Move Up / Move Down) to place the sequence in the correct order, then check.',
  },
  {
    id: 'memory',
    label: 'Memory Challenge',
    shortLabel: 'Memory',
    tagline: 'Flip and match concept-formula pairs from memory',
    estimatedMinutes: 4,
    instructions: 'Flip two tiles at a time to uncover matching concept and formula pairs with minimal misses.',
  },
  {
    id: 'timed',
    label: 'Timed Challenge',
    shortLabel: 'Timed',
    tagline: 'Optional countdown sprint with accuracy-first scoring',
    estimatedMinutes: 3,
    instructions: 'Answer accurately before the optional timer finishes. Accuracy matters more than speed alone.',
  },
  {
    id: 'simulation',
    label: 'Simulation Lab',
    shortLabel: 'Sim Lab',
    tagline: 'Experiment with the live interactive model & solve goals',
    estimatedMinutes: 5,
    instructions: 'Explore the live interactive visual lab, adjust parameters, and answer the observation challenges.',
  },
  {
    id: 'adventure',
    label: 'Level-Based Adventure',
    shortLabel: 'Adventure',
    tagline: 'Clear sequential checkpoint stages to reach the summit',
    estimatedMinutes: 5,
    instructions: 'Complete each mission checkpoint in sequence to unlock the final boss challenge of this topic.',
  },
  {
    id: 'problem-solving',
    label: 'Problem-Solving Challenge',
    shortLabel: 'Solve',
    tagline: 'Apply core laws to practical real-world scenarios',
    estimatedMinutes: 5,
    instructions: 'Analyze practical scenarios, review the governing formula, and apply step-by-step reasoning.',
  },
];

export const LEVEL_META: Record<1 | 2 | 3, {
  level: 1 | 2 | 3;
  difficulty: DifficultyLevel;
  title: string;
  badge: string;
  description: string;
  unlockAccuracy: number;
  xpMultiplier: number;
}> = {
  1: {
    level: 1,
    difficulty: 'beginner',
    title: 'Level 1 – Beginner',
    badge: 'Foundation',
    description: 'Core definitions, basic formulas, and guided concept introduction.',
    unlockAccuracy: 0,
    xpMultiplier: 1,
  },
  2: {
    level: 2,
    difficulty: 'intermediate',
    title: 'Level 2 – Intermediate',
    badge: 'Application',
    description: 'Conceptual reasoning, formula application, and moderate problem-solving.',
    unlockAccuracy: 60,
    xpMultiplier: 1.4,
  },
  3: {
    level: 3,
    difficulty: 'advanced',
    title: 'Level 3 – Advanced',
    badge: 'Mastery',
    description: 'Complex multi-step thinking, exam traps, and real-world applications.',
    unlockAccuracy: 65,
    xpMultiplier: 1.8,
  },
};

export interface TopicGameProfile {
  topicId: string;
  title: string;
  subtitle: string;
  primaryMode: TopicGameMode;
  estimatedMinutes: number;
  accentHex: string;
  secondaryHex: string;
  illustrationKind:
    | 'motion'
    | 'circuit'
    | 'force'
    | 'wave'
    | 'atom'
    | 'periodic'
    | 'reaction'
    | 'equation'
    | 'geometry'
    | 'trig'
    | 'calculus'
    | 'logic';
  objectives: string[];
  instructions: string;
}

export interface TopicMatchPair {
  id: string;
  left: string;
  right: string;
  explanation: string;
}

export interface TopicOrderStep {
  id: string;
  text: string;
}

export interface TopicGameChallenge {
  id: string;
  kind: 'choice' | 'match' | 'order' | 'memory' | 'simulation';
  conceptLabel: string;
  prompt: string;
  options?: string[];
  correctIndex?: number;
  hints: string[];
  explanation: string;
  pairs?: TopicMatchPair[];
  orderedSteps?: TopicOrderStep[];
  scenarioNote?: string;
}

export interface TopicAchievementDef {
  id: string;
  title: string;
  description: string;
  xpBonus: number;
}

export const TOPIC_ACHIEVEMENT_DEFS: TopicAchievementDef[] = [
  { id: 'first-victory', title: 'First Victory', description: 'Complete your first topic game level.', xpBonus: 40 },
  { id: 'knowledge-explorer', title: 'Knowledge Explorer', description: 'Play and finish games across 3+ different topics.', xpBonus: 80 },
  { id: 'problem-solver', title: 'Problem Solver', description: 'Complete Level 2 (Intermediate) in any topic game.', xpBonus: 90 },
  { id: 'topic-master', title: 'Topic Master', description: 'Clear Level 3 (Advanced) in a topic game.', xpBonus: 140 },
  { id: 'perfect-score', title: 'Perfect Score', description: 'Achieve 100% accuracy in a topic game round.', xpBonus: 120 },
];

export function getTopicGameProfile(topic: SyllabusTopic): TopicGameProfile {
  const vk = topic.visualKind;
  const subj = topic.subject;

  // Tailored mapping by visualKind so every one of the 107 topics receives a concept-matched game!
  if (vk === 'kinematics') {
    return {
      topicId: topic.id,
      title: 'Interactive Motion Laboratory',
      subtitle: `Launch projectiles, read velocity curves & conquer ${topic.title}`,
      primaryMode: 'simulation',
      estimatedMinutes: 5,
      accentHex: '#38bdf8',
      secondaryHex: '#818cf8',
      illustrationKind: 'motion',
      objectives: [
        'Predict how launch speed and angle affect range and peak height.',
        'Connect kinematic equations directly to motion graphs.',
        'Avoid mixing up average speed with instantaneous velocity.',
      ],
      instructions: 'Experiment with the live simulator, adjust parameters, and solve each checkpoint challenge.',
    };
  }
  if (vk === 'circuit' || vk === 'electrostatics' || vk === 'magnetism') {
    return {
      topicId: topic.id,
      title: vk === 'circuit' ? 'Virtual Circuit-Building Challenge' : 'Electromagnetic Field Lab',
      subtitle: `Master charge, potential & current in ${topic.title}`,
      primaryMode: 'simulation',
      estimatedMinutes: 5,
      accentHex: '#22d3ee',
      secondaryHex: '#3b82f6',
      illustrationKind: 'circuit',
      objectives: [
        `Apply ${topic.formula} to analyze circuit and field behavior.`,
        'Predict how changing resistance, charge, or field strength alters output.',
        'Spot common sign and unit errors before submitting.',
      ],
      instructions: 'Explore the live field/circuit model and complete progressive engineering challenges.',
    };
  }
  if (vk === 'forces' || vk === 'energy' || vk === 'rotation' || vk === 'gravitation' || vk === 'fluid') {
    return {
      topicId: topic.id,
      title: 'Force & Motion Simulation',
      subtitle: `Balance vectors, torque & energy across ${topic.title}`,
      primaryMode: 'problem-solving',
      estimatedMinutes: 5,
      accentHex: '#60a5fa',
      secondaryHex: '#a78bfa',
      illustrationKind: 'force',
      objectives: [
        `Resolve real-world scenarios using ${topic.formula}.`,
        'Distinguish net force from individual applied forces.',
        'Verify conservation principles under multi-step changes.',
      ],
      instructions: 'Analyze each force or energy scenario step-by-step and apply the governing law.',
    };
  }
  if (vk === 'wave' || vk === 'shm' || vk === 'optics' || vk === 'thermo') {
    return {
      topicId: topic.id,
      title: `${topic.title.replace(/^\d+\s*/, '')} Wave & Lab Quest`,
      subtitle: `Tune parameters & interpret physical laws interactively`,
      primaryMode: 'simulation',
      estimatedMinutes: 4,
      accentHex: '#2dd4bf',
      secondaryHex: '#38bdf8',
      illustrationKind: 'wave',
      objectives: [
        `Relate variables inside ${topic.formula} accurately.`,
        'Identify phase, frequency, or thermal equilibrium shifts.',
        'Connect lab observations to real-world instruments.',
      ],
      instructions: 'Use the interactive simulation sliders to build intuition, then clear all mission checkpoints.',
    };
  }
  if (vk === 'atomic' || vk === 'nuclear') {
    return {
      topicId: topic.id,
      title: 'Build an Atom & Quantum Lab',
      subtitle: `Explore shells, orbitals & transitions in ${topic.title}`,
      primaryMode: 'drag-drop',
      estimatedMinutes: 4,
      accentHex: '#34d399',
      secondaryHex: '#38bdf8',
      illustrationKind: 'atom',
      objectives: [
        'Sequence energy levels and particle rules in proper order.',
        `Compute key relations using ${topic.formula}.`,
        'Link atomic behavior to spectra and nuclear stability.',
      ],
      instructions: 'Arrange concepts in exact order and verify atomic principles across three difficulty tiers.',
    };
  }
  if (vk === 'periodic' || vk === 'lattice' || vk === 'bonding' || vk === 'biomolecule') {
    return {
      topicId: topic.id,
      title: vk === 'periodic' ? 'Element Discovery Challenge' : 'Molecular Pairing Quest',
      subtitle: `Match properties, trends & structures in ${topic.title}`,
      primaryMode: 'matching',
      estimatedMinutes: 4,
      accentHex: '#4ade80',
      secondaryHex: '#2dd4bf',
      illustrationKind: 'periodic',
      objectives: [
        `Recognize core definitions and trends in ${topic.category}.`,
        'Match chemical formulas and structures with their real properties.',
        'Distinguish subtle periodic or bonding exceptions.',
      ],
      instructions: 'Match each concept card on the left with its correct chemical partner on the right.',
    };
  }
  if (vk === 'equilibrium' || vk === 'kinetics' || vk === 'electrochem' || vk === 'mole-gas' || vk === 'organic-chain' || vk === 'benzene') {
    return {
      topicId: topic.id,
      title: vk === 'organic-chain' || vk === 'benzene' ? 'Reaction Pathway Builder' : 'Balance the Reaction Puzzle',
      subtitle: `Solve stoichiometry, rates & shifts in ${topic.title}`,
      primaryMode: 'puzzle',
      estimatedMinutes: 4,
      accentHex: '#10b981',
      secondaryHex: '#a78bfa',
      illustrationKind: 'reaction',
      objectives: [
        `Apply ${topic.formula} under changing lab conditions.`,
        'Predict reaction direction, rate, or product accurately.',
        'Avoid common exam misconceptions about chemical equilibrium.',
      ],
      instructions: 'Decode each chemical puzzle step by step using hints whenever you need a nudge.',
    };
  }
  if (vk === 'trig') {
    return {
      topicId: topic.id,
      title: 'Angle-Solving Challenge',
      subtitle: `Unlock ratios, identities & radian mastery in ${topic.title}`,
      primaryMode: 'adventure',
      estimatedMinutes: 4,
      accentHex: '#f59e0b',
      secondaryHex: '#a78bfa',
      illustrationKind: 'trig',
      objectives: [
        `Evaluate expressions with ${topic.formula}.`,
        'Select exact values across quadrants without sign errors.',
        'Progress from basic ratios to advanced identity proofs.',
      ],
      instructions: 'Clear every angle checkpoint in sequence to conquer the summit challenge.',
    };
  }
  if (vk === 'conic' || vk === 'vector-3d' || vk === 'matrix') {
    return {
      topicId: topic.id,
      title: vk === 'matrix' ? 'Matrix Transformation Puzzle' : 'Shape Construction Challenge',
      subtitle: `Visualize geometry, coordinates & transforms in ${topic.title}`,
      primaryMode: 'matching',
      estimatedMinutes: 4,
      accentHex: '#a78bfa',
      secondaryHex: '#38bdf8',
      illustrationKind: 'geometry',
      objectives: [
        `Connect algebraic forms (${topic.formula}) to geometric shapes.`,
        'Classify invariants, vertices, and transformations quickly.',
        'Solve applied coordinate and vector problems cleanly.',
      ],
      instructions: 'Match each algebraic form, property, or geometric result accurately.',
    };
  }
  if (vk === 'calculus-slope' || vk === 'calculus-area') {
    return {
      topicId: topic.id,
      title: 'Calculus Quest Arena',
      subtitle: `Master rates of change & areas in ${topic.title}`,
      primaryMode: 'problem-solving',
      estimatedMinutes: 5,
      accentHex: '#f472b6',
      secondaryHex: '#818cf8',
      illustrationKind: 'calculus',
      objectives: [
        `Compute slopes, limits, or integrals using ${topic.formula}.`,
        'Translate word problems into calculus expressions.',
        'Check boundary conditions and constant-of-integration traps.',
      ],
      instructions: 'Apply differentiation or integration rules to solve each progressive scenario.',
    };
  }
  if (subj === 'mathematics') {
    return {
      topicId: topic.id,
      title: 'Equation-Solving Battle',
      subtitle: `Crack patterns, roots & logic inside ${topic.title}`,
      primaryMode: vk === 'quadratic' ? 'puzzle' : 'adventure',
      estimatedMinutes: 4,
      accentHex: '#818cf8',
      secondaryHex: '#38bdf8',
      illustrationKind: 'equation',
      objectives: [
        `Solve expressions powered by ${topic.formula}.`,
        'Spot algebraic edge cases and domain restrictions.',
        'Build speed and accuracy across three escalating levels.',
      ],
      instructions: 'Solve every stage accurately to unlock the next difficulty tier.',
    };
  }

  return {
    topicId: topic.id,
    title: `${topic.title} Mission Challenge`,
    subtitle: `Interactive concept mastery across ${topic.category}`,
    primaryMode: 'adventure',
    estimatedMinutes: 4,
    accentHex: '#38bdf8',
    secondaryHex: '#a78bfa',
    illustrationKind: 'logic',
    objectives: [
      `Master ${topic.formula} and its core definition.`,
      'Avoid the most frequent exam misconception.',
      `Apply ${topic.title} to real-world situations.`,
    ],
    instructions: 'Complete each challenge accurately using hints if needed to unlock higher tiers.',
  };
}

function buildTopicPairs(topic: SyllabusTopic): TopicMatchPair[] {
  const shortTitle = topic.title.replace(/^\d+\s*/, '');
  const pairs: TopicMatchPair[] = [
    {
      id: `${topic.id}-p1`,
      left: `${shortTitle} Formula`,
      right: topic.formula,
      explanation: `The core governing expression for ${shortTitle} is ${topic.formula}.`,
    },
    {
      id: `${topic.id}-p2`,
      left: 'Key Principle',
      right: topic.keyConcept.length > 58 ? `${topic.keyConcept.slice(0, 55)}…` : topic.keyConcept,
      explanation: topic.keyConcept,
    },
    {
      id: `${topic.id}-p3`,
      left: 'Real-World Application',
      right: topic.realWorldApp.length > 58 ? `${topic.realWorldApp.slice(0, 55)}…` : topic.realWorldApp,
      explanation: `${shortTitle} powers real-world applications like ${topic.realWorldApp}.`,
    },
    {
      id: `${topic.id}-p4`,
      left: 'Unit / Chapter',
      right: `${topic.subject.charAt(0).toUpperCase() + topic.subject.slice(1)} · ${topic.category}`,
      explanation: `${shortTitle} belongs to the ${topic.category} chapter in ${topic.subject}.`,
    },
  ];
  return pairs;
}

function buildOrderedSteps(topic: SyllabusTopic, level: 1 | 2 | 3): TopicOrderStep[] {
  const shortTitle = topic.title.replace(/^\d+\s*/, '');
  if (level === 1) {
    return [
      { id: 's1', text: `Identify known values & units related to ${shortTitle}.` },
      { id: 's2', text: `Recall the governing formula: ${topic.formula}.` },
      { id: 's3', text: 'Substitute values carefully without sign or unit errors.' },
      { id: 's4', text: 'Verify the answer matches physical or mathematical intuition.' },
    ];
  }
  if (level === 2) {
    return [
      { id: 's1', text: `Read the problem carefully for constraints inside ${topic.category}.` },
      { id: 's2', text: `Check for the common trap: ${topic.misconception.slice(0, 56)}${topic.misconception.length > 56 ? '…' : ''}` },
      { id: 's3', text: `Rearrange ${topic.formula} to isolate the target unknown.` },
      { id: 's4', text: `Cross-check the final result against a real case (${topic.realWorldApp.slice(0, 36)}).` },
    ];
  }
  return [
    { id: 's1', text: `Break the complex ${shortTitle} scenario into linked sub-systems.` },
    { id: 's2', text: `Establish governing equations anchored in ${topic.formula}.` },
    { id: 's3', text: 'Eliminate intermediate variables while checking limiting cases.' },
    { id: 's4', text: 'Interpret the solution back in the real-world problem context.' },
  ];
}

function questionToChoiceChallenge(
  q: QuestionItem,
  topic: SyllabusTopic,
  prefix: string,
  scenario?: string,
): TopicGameChallenge {
  return {
    id: `${prefix}-${q.id}`,
    kind: 'choice',
    conceptLabel: topic.title.replace(/^\d+\s*/, ''),
    prompt: q.prompt,
    options: q.options,
    correctIndex: q.correctIndex,
    hints: q.hints,
    explanation: q.explanation,
    scenarioNote: scenario,
  };
}

function makeDerivedQuestions(topic: SyllabusTopic, level: 1 | 2 | 3): TopicGameChallenge[] {
  const shortTitle = topic.title.replace(/^\d+\s*/, '');
  const difficultyLabel = LEVEL_META[level].difficulty;

  const base: TopicGameChallenge[] = [
    {
      id: `${topic.id}-drv-formula-${level}`,
      kind: 'choice',
      conceptLabel: `${shortTitle} · Core Formula`,
      prompt: `Which expression is directly associated with ${shortTitle} (${topic.category})?`,
      options: [
        topic.formula,
        'E = mc² (Mass-Energy)',
        'PV = nRT (Ideal Gas)',
        'a² + b² = c² (Right Triangle)',
      ].filter((v, idx, arr) => arr.indexOf(v) === idx),
      correctIndex: 0,
      hints: [
        `Think about the key quantities measured in ${shortTitle}.`,
        `This topic belongs to ${topic.subject} → ${topic.category}.`,
        `Core concept: ${topic.keyConcept.slice(0, 72)}`,
      ],
      explanation: `${topic.formula} governs ${shortTitle}. ${topic.keyConcept}`,
    },
    {
      id: `${topic.id}-drv-app-${level}`,
      kind: 'choice',
      conceptLabel: `${shortTitle} · Application`,
      prompt: `Which real-world system directly relies on ${shortTitle}?`,
      options: [
        topic.realWorldApp,
        'Cooking pasta with table salt only',
        'Static paper bookmarking',
        'Manual candle wax cooling',
      ],
      correctIndex: 0,
      hints: [
        `Recall how ${topic.subject} engineers apply ${shortTitle}.`,
        `Formula clue: ${topic.formula}`,
        `It connects directly to ${topic.category}.`,
      ],
      explanation: `${shortTitle} is directly applied in ${topic.realWorldApp}.`,
    },
    {
      id: `${topic.id}-drv-trap-${level}`,
      kind: 'choice',
      conceptLabel: `${shortTitle} · Concept Check`,
      prompt: `True or False: "${topic.misconception}"`,
      options: [
        'False — that is a common misconception',
        'True — that statement is always exact',
      ],
      correctIndex: 0,
      hints: [
        `Pause and test this claim against ${topic.keyConcept.slice(0, 68)}.`,
        `Does ${topic.formula} actually support that claim?`,
        `Level: ${difficultyLabel} critical check.`,
      ],
      explanation: `False! That is a frequent misconception. Instead, remember: ${topic.keyConcept}`,
    },
  ];

  // Ensure correctIndex isn't always 0 by rotating option positions deterministically
  return base.map((item, idx) => {
    const opts = item.options ?? [];
    if (opts.length <= 2) {
      const swap = (idx + level) % 2 === 1;
      return swap
        ? { ...item, options: [opts[1], opts[0]], correctIndex: 1 }
        : item;
    }
    const shift = (idx + level) % opts.length;
    const rotated = opts.map((_, i) => opts[(i - shift + opts.length) % opts.length]);
    return { ...item, options: rotated, correctIndex: shift };
  });
}

export function buildTopicGameChallenges(
  topic: SyllabusTopic,
  mode: TopicGameMode,
  level: 1 | 2 | 3,
  aiChallenges?: TopicGameChallenge[],
): TopicGameChallenge[] {
  const shortTitle = topic.title.replace(/^\d+\s*/, '');
  const topicQs = topic.questions ?? [];
  const pairs = buildTopicPairs(topic);

  if (mode === 'matching') {
    return [
      {
        id: `${topic.id}-match-${level}`,
        kind: 'match',
        conceptLabel: `${shortTitle} · Matching`,
        prompt: `Match each ${shortTitle} component on the left with its accurate partner on the right.`,
        pairs: level === 1 ? pairs.slice(0, 3) : pairs,
        hints: [
          `Look closely at the formula ${topic.formula}.`,
          `Recall the chapter: ${topic.category}.`,
          `Watch out for the misconception: ${topic.misconception.slice(0, 70)}`,
        ],
        explanation: `Mastering how formula, principle, and application connect builds long-term recall in ${shortTitle}.`,
      },
      ...makeDerivedQuestions(topic, level).slice(0, 1),
    ];
  }

  if (mode === 'memory') {
    return [
      {
        id: `${topic.id}-mem-${level}`,
        kind: 'memory',
        conceptLabel: `${shortTitle} · Memory Grid`,
        prompt: `Flip and match all ${level === 1 ? 3 : 4} concept–definition pairs for ${shortTitle}.`,
        pairs: level === 1 ? pairs.slice(0, 3) : pairs,
        hints: [
          'Remember tile locations row by row.',
          `Formula anchor: ${topic.formula}`,
          `Key idea: ${topic.keyConcept.slice(0, 64)}`,
        ],
        explanation: `Linking each ${shortTitle} term visually to its formula strengthens exam memory.`,
      },
    ];
  }

  if (mode === 'drag-drop') {
    return [
      {
        id: `${topic.id}-order-${level}`,
        kind: 'order',
        conceptLabel: `${shortTitle} · Problem Sequence`,
        prompt: `Arrange these steps in the correct logical order to solve a Level ${level} ${shortTitle} problem.`,
        orderedSteps: buildOrderedSteps(topic, level),
        hints: [
          'Start by identifying given facts and constraints before plugging into formulas.',
          `Include the core relation ${topic.formula} in the middle step.`,
          'Always verify units, signs, and real-world sense at the end.',
        ],
        explanation: `Following a structured sequence prevents careless errors in ${shortTitle}.`,
      },
      ...makeDerivedQuestions(topic, level).slice(0, 1),
    ];
  }

  const baseQuestions: TopicGameChallenge[] = [
    ...(aiChallenges && aiChallenges.length > 0 ? aiChallenges : []),
    ...topicQs.map((q) =>
      questionToChoiceChallenge(
        q,
        topic,
        `${mode}-l${level}`,
        mode === 'problem-solving'
          ? `Real-World Context: ${topic.realWorldApp}`
          : mode === 'adventure'
          ? `Mission Checkpoint · ${LEVEL_META[level].badge} Tier`
          : undefined,
      ),
    ),
    ...makeDerivedQuestions(topic, level),
  ];

  // Deduplicate by prompt
  const seen = new Set<string>();
  const unique: TopicGameChallenge[] = [];
  for (const ch of baseQuestions) {
    const key = ch.prompt.trim().toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(ch);
    }
  }

  if (mode === 'simulation') {
    return [
      {
        id: `${topic.id}-sim-${level}`,
        kind: 'simulation',
        conceptLabel: `${shortTitle} · Interactive Lab`,
        prompt: `Experiment with the live ${shortTitle} model above, then answer: which relationship holds?`,
        options: [
          topic.formula,
          `Inverse constant unrelated to ${topic.simParams.labelA}`,
          `Zero dependence on ${topic.simParams.labelB}`,
          'Always constant regardless of input parameters',
        ],
        correctIndex: 0,
        hints: [
          `Drag ${topic.simParams.labelA} and observe how the curve updates.`,
          `Also adjust ${topic.simParams.labelB} to verify its effect.`,
          `Governing model: ${topic.formula}`,
        ],
        explanation: `Live lab observations match ${topic.formula}: ${topic.keyConcept}`,
      },
      ...unique.slice(0, 3),
    ];
  }

  const targetCount = level === 1 ? 3 : level === 2 ? 4 : 5;
  return unique.slice(0, Math.min(targetCount, Math.max(3, unique.length)));
}

export function evaluateLevelUnlock(
  existing: TopicGameProgressRecord | undefined,
  topicId: string,
  level: 1 | 2 | 3,
  mode: TopicGameMode,
  score: number,
  accuracy: number,
  allTopicsPlayedCount: number,
): {
  updated: TopicGameProgressRecord;
  unlockedNextLevel: (1 | 2 | 3) | null;
  newlyEarnedAchievements: string[];
} {
  const prevUnlocked = existing?.unlockedLevel ?? 1;
  const completedSet = new Set<1 | 2 | 3>(existing?.completedLevels ?? []);
  const passedLevel = accuracy >= (level === 1 ? 60 : level === 2 ? 65 : 50);

  if (passedLevel) {
    completedSet.add(level);
  }

  let nextUnlocked: 1 | 2 | 3 = prevUnlocked;
  let unlockedNextLevel: (1 | 2 | 3) | null = null;
  if (level === 1 && accuracy >= LEVEL_META[2].unlockAccuracy && prevUnlocked < 2) {
    nextUnlocked = 2;
    unlockedNextLevel = 2;
  } else if (level === 2 && accuracy >= LEVEL_META[3].unlockAccuracy && prevUnlocked < 3) {
    nextUnlocked = 3;
    unlockedNextLevel = 3;
  }

  const prevAch = new Set<string>(existing?.achievements ?? []);
  const newlyEarnedAchievements: string[] = [];
  const award = (id: string) => {
    if (!prevAch.has(id)) {
      prevAch.add(id);
      newlyEarnedAchievements.push(id);
    }
  };

  if (passedLevel) award('first-victory');
  if (allTopicsPlayedCount >= 3) award('knowledge-explorer');
  if (level >= 2 && passedLevel) award('problem-solver');
  if (level === 3 && passedLevel) award('topic-master');
  if (accuracy === 100) award('perfect-score');

  const bestScores = { ...(existing?.bestScores ?? {}) };
  const bestAccuracy = { ...(existing?.bestAccuracy ?? {}) };
  bestScores[level] = Math.max(bestScores[level] ?? 0, score);
  bestAccuracy[level] = Math.max(bestAccuracy[level] ?? 0, accuracy);

  const updated: TopicGameProgressRecord = {
    topicId,
    unlockedLevel: nextUnlocked,
    completedLevels: Array.from(completedSet).sort() as Array<1 | 2 | 3>,
    bestScores,
    bestAccuracy,
    playsCount: (existing?.playsCount ?? 0) + 1,
    lastMode: mode,
    achievements: Array.from(prevAch),
    lastPlayedAt: new Date().toISOString(),
  };

  return { updated, unlockedNextLevel, newlyEarnedAchievements };
}

export function validateAiChallenges(raw: unknown, topic: SyllabusTopic): TopicGameChallenge[] {
  if (!Array.isArray(raw)) return [];
  const valid: TopicGameChallenge[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i] as Record<string, unknown>;
    if (!item || typeof item !== 'object') continue;
    const prompt = typeof item.prompt === 'string' ? item.prompt.trim() : '';
    const options = Array.isArray(item.options)
      ? item.options.filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
      : [];
    const correctIndex = typeof item.correctIndex === 'number' ? Math.floor(item.correctIndex) : -1;
    const explanation = typeof item.explanation === 'string' ? item.explanation.trim() : '';
    const hints = Array.isArray(item.hints)
      ? item.hints.filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
      : [];

    if (!prompt || options.length < 2 || correctIndex < 0 || correctIndex >= options.length || !explanation) {
      continue;
    }

    valid.push({
      id: `ai-${topic.id}-${Date.now()}-${i}`,
      kind: 'choice',
      conceptLabel: `${topic.title.replace(/^\d+\s*/, '')} · AI Generated`,
      prompt,
      options,
      correctIndex,
      hints: hints.length > 0 ? hints : [`Recall ${topic.formula}`, topic.keyConcept.slice(0, 72)],
      explanation,
    });
  }
  return valid;
}

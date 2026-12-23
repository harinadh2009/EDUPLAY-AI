import { SyllabusTopic } from '../types/eduplay';
import { CHEMISTRY_TOPICS } from './syllabusChemistry';
import { MATH_TOPICS } from './syllabusMath';
import { PHYSICS_TOPICS } from './syllabusPhysics';

export const ALL_TOPICS: SyllabusTopic[] = [
  ...PHYSICS_TOPICS,
  ...CHEMISTRY_TOPICS,
  ...MATH_TOPICS,
];

export const SYLLABUS_COUNTS = {
  physics: PHYSICS_TOPICS.length,
  chemistry: CHEMISTRY_TOPICS.length,
  mathematics: MATH_TOPICS.length,
  total: ALL_TOPICS.length,
};

export function getTopicById(id: string): SyllabusTopic | undefined {
  return ALL_TOPICS.find((t) => t.id === id);
}

export function getTopicsBySubject(subject: 'physics' | 'chemistry' | 'mathematics'): SyllabusTopic[] {
  return ALL_TOPICS.filter((t) => t.subject === subject);
}

export { PHYSICS_TOPICS, CHEMISTRY_TOPICS, MATH_TOPICS };

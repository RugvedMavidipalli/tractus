import type { ThreadNode } from '@/types/chat';

const textMessage = (id: string, role: 'user' | 'assistant', text: string) => ({
  id, role, parts: [{ type: 'text' as const, text }],
});

/** A small, stable dataset for first-run and presentation states. */
export const presentationThreads: ThreadNode[] = [
  { id: 'resilience', parentId: null, highlightedText: 'How do complex systems stay resilient?', category: 'default', children: [], messages: [
    textMessage('seed-u1', 'user', 'How do complex systems stay resilient?'),
    textMessage('seed-a1', 'assistant', 'They combine feedback, diversity, redundancy, and graceful degradation.'),
  ] },
  { id: 'feedback', parentId: 'resilience', highlightedText: 'feedback loops', category: 'timeline', children: [], messages: [textMessage('seed-a2', 'assistant', 'Negative loops stabilize while positive loops amplify change.')] },
  { id: 'redundancy', parentId: 'resilience', highlightedText: 'redundancy without waste', category: 'glossary', children: [], messages: [textMessage('seed-a3', 'assistant', 'Redundancy preserves function when an individual component fails.')] },
  { id: 'circuit-breaker', parentId: 'feedback', highlightedText: 'circuit breaker pattern', category: 'code', children: [], messages: [textMessage('seed-a4', 'assistant', 'A circuit breaker stops repeated calls to a failing dependency.')] },
  { id: 'ecology', parentId: 'redundancy', highlightedText: 'ecological diversity', category: 'default', children: [], messages: [textMessage('seed-a5', 'assistant', 'Diverse responses reduce correlated failure.')] },
];

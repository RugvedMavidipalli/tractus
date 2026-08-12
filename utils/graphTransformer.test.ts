import { describe, expect, it } from 'vitest';
import type { ThreadNode } from '@/types/chat';
import { graphTransformer } from './graphTransformer';

const thread = (id: string, parentId: string | null): ThreadNode => ({ id, parentId, highlightedText: id, category: 'default', messages: [], children: [] });

describe('graphTransformer', () => {
  it('is deterministic and leaves no node rectangles overlapping', () => {
    const input = [thread('root', null), thread('a', 'root'), thread('a1', 'a'), thread('a2', 'a'), thread('b', 'root'), thread('b1', 'b')];
    const first = graphTransformer(input);
    expect(graphTransformer(input)).toEqual(first);
    for (let i = 0; i < first.nodes.length; i++) for (let j = i + 1; j < first.nodes.length; j++) {
      const a = first.nodes[i].position, b = first.nodes[j].position;
      expect(a.x + 224 <= b.x || b.x + 224 <= a.x || a.y + 92 <= b.y || b.y + 92 <= a.y).toBe(true);
    }
  });

  it('renders orphans and malformed cycles without recursing forever', () => {
    const result = graphTransformer([thread('orphan', 'missing'), thread('a', 'b'), thread('b', 'a')]);
    expect(result.nodes.map((node) => node.id).sort()).toEqual(['a', 'b', 'orphan']);
  });
});

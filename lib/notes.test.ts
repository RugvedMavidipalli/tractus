import { describe, expect, it } from 'vitest';
import { chunkSource, clampChunkRefs, formatChunksForPrompt } from './notes';

describe('chunkSource', () => {
  it('splits on blank lines into one chunk per paragraph', () => {
    expect(chunkSource('First paragraph.\n\nSecond paragraph.\n\nThird paragraph.')).toEqual([
      'First paragraph.',
      'Second paragraph.',
      'Third paragraph.',
    ]);
  });

  it('drops empty paragraphs and trims whitespace', () => {
    expect(chunkSource('  First.  \n\n\n\n  Second.  ')).toEqual(['First.', 'Second.']);
  });

  it('returns an empty array for blank input', () => {
    expect(chunkSource('   \n\n   ')).toEqual([]);
  });

  it('groups paragraphs together to stay within maxChunks', () => {
    const paragraphs = Array.from({ length: 10 }, (_, i) => `Paragraph ${i + 1}.`);
    const chunks = chunkSource(paragraphs.join('\n\n'), 3);
    expect(chunks).toHaveLength(3);
    expect(chunks[0]).toBe('Paragraph 1.\n\nParagraph 2.\n\nParagraph 3.\n\nParagraph 4.');
  });
});

describe('formatChunksForPrompt', () => {
  it('numbers chunks starting at 1', () => {
    expect(formatChunksForPrompt(['a', 'b'])).toBe('[1] a\n\n[2] b');
  });
});

describe('clampChunkRefs', () => {
  it('drops non-array input', () => {
    expect(clampChunkRefs(undefined, 5)).toEqual([]);
    expect(clampChunkRefs('nope', 5)).toEqual([]);
  });

  it('drops out-of-range and non-numeric entries', () => {
    expect(clampChunkRefs([0, 1, 2.9, 6, 'x', null], 5)).toEqual([1, 2]);
  });

  it('deduplicates and sorts ascending', () => {
    expect(clampChunkRefs([3, 1, 1, 2], 5)).toEqual([1, 2, 3]);
  });
});

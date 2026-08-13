import { describe, expect, it } from 'vitest';
import { clampQuestionCount, normalizeQuizQuestions, quizQuestionSchema } from './quizzes';
import { z } from 'zod';

describe('quizQuestionSchema (OpenAI strict-mode structured outputs)', () => {
  it('keeps every property — including optional ones — in `required`, using nullable instead of optional', () => {
    // @ai-sdk/openai-compatible sends this schema with `strict: true` whenever
    // supportsStructuredOutputs is on. OpenAI's strict mode rejects any schema where a key in
    // `properties` is missing from `required` — optional fields must be modeled as nullable.
    const jsonSchema = z.toJSONSchema(quizQuestionSchema) as { required: string[]; properties: Record<string, unknown> };
    expect(jsonSchema.required.sort()).toEqual(['answer', 'choices', 'question', 'type']);
    expect(Object.keys(jsonSchema.properties).sort()).toEqual(['answer', 'choices', 'question', 'type']);
  });
});

describe('normalizeQuizQuestions', () => {
  it('drops entries with an empty question or answer', () => {
    const result = normalizeQuizQuestions([
      { type: 'fill-blank', question: '  ', answer: 'x' },
      { type: 'fill-blank', question: 'x', answer: '  ' },
      { type: 'fill-blank', question: 'The sky is ___.', answer: 'blue' },
    ]);
    expect(result).toEqual([{ type: 'fill-blank', question: 'The sky is ___.', answer: 'blue' }]);
  });

  it('keeps a multiple-choice question when choices include the answer', () => {
    const result = normalizeQuizQuestions([
      { type: 'multiple-choice', question: 'Which planet is red?', answer: 'Mars', choices: ['Mars', 'Venus', 'Jupiter'] },
    ]);
    expect(result).toEqual([{ type: 'multiple-choice', question: 'Which planet is red?', answer: 'Mars', choices: ['Mars', 'Venus', 'Jupiter'] }]);
  });

  it('falls back to fill-blank when a multiple-choice question has fewer than two choices or the answer is not among them', () => {
    const result = normalizeQuizQuestions([
      { type: 'multiple-choice', question: 'Q1', answer: 'A', choices: ['A'] },
      { type: 'multiple-choice', question: 'Q2', answer: 'A', choices: ['B', 'C'] },
      { type: 'multiple-choice', question: 'Q3', answer: 'A', choices: null },
    ]);
    expect(result).toEqual([
      { type: 'fill-blank', question: 'Q1', answer: 'A' },
      { type: 'fill-blank', question: 'Q2', answer: 'A' },
      { type: 'fill-blank', question: 'Q3', answer: 'A' },
    ]);
  });

  it('trims whitespace from question, answer, and choices', () => {
    const result = normalizeQuizQuestions([{ type: 'fill-blank', question: '  Q  ', answer: '  A  ' }]);
    expect(result).toEqual([{ type: 'fill-blank', question: 'Q', answer: 'A' }]);
  });
});

describe('clampQuestionCount', () => {
  it('defaults when undefined or non-finite', () => {
    expect(clampQuestionCount(undefined)).toBe(8);
    expect(clampQuestionCount(NaN)).toBe(8);
  });
  it('clamps to the configured range', () => {
    expect(clampQuestionCount(1)).toBe(3);
    expect(clampQuestionCount(100)).toBe(15);
    expect(clampQuestionCount(10)).toBe(10);
  });
});

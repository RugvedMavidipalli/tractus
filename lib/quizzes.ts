import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { generateObject } from 'ai';
import { z } from 'zod';

export type QuizQuestionType = 'fill-blank' | 'multiple-choice';
export interface QuizQuestion { type: QuizQuestionType; question: string; answer: string; choices?: string[] }

export const DEFAULT_QUESTION_COUNT = 8;
export const MIN_QUESTION_COUNT = 3;
export const MAX_QUESTION_COUNT = 15;

export const QUIZ_SYSTEM_PROMPT = 'You write quiz questions that test recall of the key facts in a piece of educational source material. Generate a mix of questions, primarily fill-in-the-blank: a single sentence drawn from or based on the source with one key term, name, or number replaced by a blank written as exactly three underscores (___). Where a fact is naturally suited to it, you may instead write a multiple-choice question with 3-4 plausible choices, exactly one of which is correct. Every question must be answerable from the source text alone, be self-contained (no "according to the text" phrasing), and test a distinct fact — do not repeat the same fact twice. For fill-in-the-blank questions, the answer is the exact word or phrase that fills the blank, and choices must be left empty. For multiple-choice questions, the answer must exactly match one of the choices.';

// choices uses .nullable() rather than .optional(): OpenAI's Structured Outputs strict mode
// requires every property to appear in `required`, so an optional field breaks schema validation
// against real strict-mode endpoints — nullable-but-required is the correct way to model "no value".
export const quizQuestionSchema = z.object({
  type: z.enum(['fill-blank', 'multiple-choice']),
  question: z.string(),
  answer: z.string(),
  choices: z.array(z.string()).nullable(),
});
export const quizSchema = z.object({ questions: z.array(quizQuestionSchema) });

export function normalizeQuizQuestions(questions: Array<{ type: string; question: string; answer: string; choices?: string[] | null }>): QuizQuestion[] {
  const result: QuizQuestion[] = [];
  for (const q of questions) {
    const question = q.question?.trim();
    const answer = q.answer?.trim();
    if (!question || !answer) continue;
    if (q.type === 'multiple-choice') {
      const choices = (q.choices ?? []).map(c => c.trim()).filter(Boolean);
      const hasMatch = choices.some(c => c.toLocaleLowerCase() === answer.toLocaleLowerCase());
      if (choices.length >= 2 && hasMatch) {
        result.push({ type: 'multiple-choice', question, answer, choices });
        continue;
      }
    }
    result.push({ type: 'fill-blank', question, answer });
  }
  return result;
}

export function clampQuestionCount(count: number | undefined): number {
  if (count === undefined || !Number.isFinite(count)) return DEFAULT_QUESTION_COUNT;
  return Math.min(MAX_QUESTION_COUNT, Math.max(MIN_QUESTION_COUNT, Math.round(count)));
}

export async function generateQuizQuestions(text: string, key: string, count: number = DEFAULT_QUESTION_COUNT): Promise<QuizQuestion[] | null> {
  try {
    const provider = createOpenAICompatible({ name: 'tractus-provider', apiKey: key, baseURL: process.env.AI_BASE_URL || 'https://api.openai.com/v1', supportsStructuredOutputs: true });
    const { object } = await generateObject({
      model: provider(process.env.AI_MODEL || process.env.OPENAI_MODEL || 'gpt-4o-mini'),
      schema: quizSchema,
      system: QUIZ_SYSTEM_PROMPT,
      prompt: `Generate ${count} quiz questions from this source material:\n\n${text}`,
      abortSignal: AbortSignal.timeout(20000),
    });
    const questions = normalizeQuizQuestions(object.questions);
    return questions.length > 0 ? questions : null;
  } catch {
    return null;
  }
}

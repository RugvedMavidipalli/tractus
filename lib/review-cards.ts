import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { generateObject } from 'ai';
import { z } from 'zod';
import { renderMessages } from './study-guide';
import type { ChatNode } from './types';

const schema = z.object({ question: z.string().min(1), answer: z.string().min(1) });

export interface ReviewCardDraft { question: string; answer: string }

export function nodeToReviewContent(node: Pick<ChatNode, 'title' | 'excerpt' | 'messages'>): string {
  const lines = [`Branch: ${node.title}`];
  if (node.excerpt) lines.push(`Context: "${node.excerpt}"`);
  const messageLines = renderMessages(node.messages);
  if (messageLines.length) lines.push('', ...messageLines);
  return lines.join('\n');
}

export async function generateReviewCard(content: string, key: string): Promise<ReviewCardDraft | null> {
  try {
    const provider = createOpenAICompatible({ name: 'tractus-provider', apiKey: key, baseURL: process.env.AI_BASE_URL || 'https://api.openai.com/v1', supportsStructuredOutputs: true });
    const { object } = await generateObject({
      model: provider(process.env.AI_MODEL || process.env.OPENAI_MODEL || 'gpt-4o-mini'),
      schema,
      system: 'You write spaced-repetition flashcards from notes. Given the content of one branch, produce exactly one concise, self-contained question that tests recall of its single most important idea, and a concise answer. The question must make sense without seeing the source material. Keep the question and answer to one or two sentences each.',
      prompt: content,
      abortSignal: AbortSignal.timeout(8000),
    });
    return object;
  } catch {
    return null;
  }
}

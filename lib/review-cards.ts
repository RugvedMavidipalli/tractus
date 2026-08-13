import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { generateObject } from 'ai';
import { z } from 'zod';
import type { ChatMessage, ChatNode } from './types';

const schema = z.object({ question: z.string().min(1), answer: z.string().min(1) });

export interface ReviewCardDraft { question: string; answer: string }

const MAX_MESSAGES_FULL = 6;
const MAX_CONTENT_CHARS = 1200;
const MESSAGE_TRUNCATE = 400;

const truncate = (text: string, max: number) => {
  const clean = text.trim().replace(/\s+/g, ' ');
  return clean.length > max ? `${clean.slice(0, max).trim()}…` : clean;
};

const roleLabel = (role: ChatMessage['role']) => (role === 'user' ? 'User' : 'Assistant');

// Condenses a branch's conversation to fit an LLM prompt: verbatim (truncated
// per-message) when short, first/last message with an omission note when long.
export function renderMessages(messages: ChatMessage[]): string[] {
  if (messages.length === 0) return [];
  const totalChars = messages.reduce((sum, m) => sum + m.content.length, 0);
  const isLong = messages.length > MAX_MESSAGES_FULL || totalChars > MAX_CONTENT_CHARS;
  if (!isLong) {
    return messages.map(m => `**${roleLabel(m.role)}:** ${truncate(m.content, MESSAGE_TRUNCATE)}`);
  }
  const first = messages[0];
  const last = messages[messages.length - 1];
  const omitted = messages.length - 2;
  const lines = [`**${roleLabel(first.role)}:** ${truncate(first.content, MESSAGE_TRUNCATE)}`];
  if (omitted > 0) lines.push(`*…${omitted} more message${omitted === 1 ? '' : 's'} omitted…*`);
  if (last !== first) lines.push(`**${roleLabel(last.role)}:** ${truncate(last.content, MESSAGE_TRUNCATE)}`);
  return lines;
}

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

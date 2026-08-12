import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { generateObject } from 'ai';
import { z } from 'zod';
import { classifyText } from '../../../lib/classify';
import type { DynamicView } from '../../../lib/types';

const schema = z.object({ view: z.enum(['chat', 'glossary', 'code', 'timeline']) });

async function classifyWithLLM(text: string, key: string): Promise<DynamicView | null> {
  try {
    const provider = createOpenAICompatible({ name: 'tractus-provider', apiKey: key, baseURL: process.env.AI_BASE_URL || 'https://api.openai.com/v1', supportsStructuredOutputs: true });
    const { object } = await generateObject({
      model: provider(process.env.AI_MODEL || process.env.OPENAI_MODEL || 'gpt-4o-mini'),
      schema,
      system: 'Classify the highlighted text into exactly one lens: "code" for programming/API/technical content, "timeline" for historical/chronological content, "glossary" for definitions/terminology, or "chat" for anything else.',
      prompt: text,
      abortSignal: AbortSignal.timeout(2500),
    });
    return object.view;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return Response.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  const candidate = (body as { text?: unknown; highlightedText?: unknown }).text ?? (body as { highlightedText?: unknown }).highlightedText;
  if (typeof candidate !== 'string' || !candidate.trim()) return Response.json({ error: 'text must be a non-empty string.' }, { status: 400 });

  const key = process.env.AI_API_KEY || process.env.OPENAI_API_KEY;
  if (!key) return Response.json({ error: 'AI_API_KEY is not configured.' }, { status: 503 });

  const llmView = await classifyWithLLM(candidate, key);
  if (llmView) return Response.json({ view: llmView, source: 'llm' }, { headers: { 'Cache-Control': 'no-store' } });

  const view = classifyText(candidate);
  return Response.json({ view, source: 'regex' }, { headers: { 'Cache-Control': 'no-store' } });
}
